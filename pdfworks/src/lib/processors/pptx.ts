/**
 * PowerPoint (.pptx) → PDF, entirely in the browser.
 *
 * A .pptx is a zip of XML files. We read each slide's shapes, pictures and text
 * and draw them on a canvas, then save every slide as one PDF page. This is a
 * best-effort rendering: it handles text, solid fills, pictures, table text and
 * grouped shapes, but not charts, SmartArt, gradients, animations or custom fonts.
 */

import { UserFacingError } from './validate'

type ProgressFn = (pct: number, msg: string) => void

const EMU_PER_PX = 9525 // 96 dpi
const MAX_SLIDES = 200
const RENDER_W = 1600 // canvas width in px; height follows the slide's aspect ratio

interface Box { x: number; y: number; w: number; h: number }
type Zip = import('jszip')
type Rels = Record<string, { target: string; type: string }>

const parseXml = (s: string) => new DOMParser().parseFromString(s, 'application/xml')
const kids = (el: Element | null | undefined, name: string): Element[] =>
  el ? Array.from(el.children).filter((c) => c.localName === name) : []
const kid = (el: Element | null | undefined, name: string): Element | undefined => kids(el, name)[0]
const num = (v: string | null | undefined, d = 0) => (v == null || v === '' || isNaN(+v) ? d : +v)

async function readText(zip: Zip, path: string): Promise<string | null> {
  const f = zip.file(path)
  return f ? f.async('string') : null
}

/** Resolve a relationship target relative to the part that owns it. */
function resolvePath(owner: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1)
  const parts = owner.split('/').slice(0, -1)
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop()
    else if (seg && seg !== '.') parts.push(seg)
  }
  return parts.join('/')
}

async function readRels(zip: Zip, part: string): Promise<Rels> {
  const out: Rels = {}
  if (!part) return out
  const dir = part.split('/').slice(0, -1).join('/')
  const file = part.split('/').pop()
  const xml = await readText(zip, `${dir}/_rels/${file}.rels`)
  if (!xml) return out
  for (const r of Array.from(parseXml(xml).getElementsByTagName('Relationship'))) {
    out[r.getAttribute('Id') || ''] = {
      target: resolvePath(part, r.getAttribute('Target') || ''),
      type: r.getAttribute('Type') || '',
    }
  }
  return out
}

// ─── Colours ─────────────────────────────────────────────────────────────────

const SCHEME_FALLBACK: Record<string, string> = {
  dk1: '000000', lt1: 'FFFFFF', dk2: '44546A', lt2: 'E7E6E6',
  accent1: '4472C4', accent2: 'ED7D31', accent3: 'A5A5A5', accent4: 'FFC000', accent5: '5B9BD5', accent6: '70AD47',
  hlink: '0563C1', folHlink: '954F72', tx1: '000000', bg1: 'FFFFFF', tx2: '44546A', bg2: 'E7E6E6',
}

function parseTheme(xml: string | null): Record<string, string> {
  const map = { ...SCHEME_FALLBACK }
  if (!xml) return map
  const scheme = parseXml(xml).getElementsByTagName('a:clrScheme')[0]
  if (!scheme) return map
  for (const c of Array.from(scheme.children)) {
    const v = c.firstElementChild
    const hex = v?.getAttribute('val') || v?.getAttribute('lastClr')
    if (hex && hex.length === 6) map[c.localName] = hex
  }
  map.tx1 = map.dk1; map.bg1 = map.lt1; map.tx2 = map.dk2; map.bg2 = map.lt2
  return map
}

/** Colour from an element whose first child is srgbClr / schemeClr (e.g. a:solidFill). */
function colorOf(fill: Element | null | undefined, theme: Record<string, string>): string | null {
  const c = fill?.firstElementChild
  if (!c) return null
  let hex: string | null = null
  if (c.localName === 'srgbClr') hex = c.getAttribute('val')
  else if (c.localName === 'schemeClr') hex = theme[c.getAttribute('val') || ''] ?? null
  else if (c.localName === 'sysClr') hex = c.getAttribute('lastClr') || '000000'
  if (!hex || hex.length !== 6) return null
  const mod = num(kid(c, 'lumMod')?.getAttribute('val'), 100000) / 100000
  const off = num(kid(c, 'lumOff')?.getAttribute('val'), 0) / 100000
  const alpha = num(kid(c, 'alpha')?.getAttribute('val'), 100000) / 100000
  const n = parseInt(hex, 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(Math.min(1, Math.max(0, (v / 255) * mod + off)) * 255),
  )
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`
}

// ─── Geometry ────────────────────────────────────────────────────────────────

function boxFromXfrm(xf: Element | undefined): Box | null {
  const off = kid(xf, 'off'), ext = kid(xf, 'ext')
  if (!off || !ext) return null
  return {
    x: num(off.getAttribute('x')) / EMU_PER_PX, y: num(off.getAttribute('y')) / EMU_PER_PX,
    w: num(ext.getAttribute('cx')) / EMU_PER_PX, h: num(ext.getAttribute('cy')) / EMU_PER_PX,
  }
}

interface Placeholder { type: string; idx: string | null }
function placeholderOf(shape: Element): Placeholder | null {
  const ph = shape.getElementsByTagName('p:ph')[0]
  return ph ? { type: ph.getAttribute('type') || 'body', idx: ph.getAttribute('idx') } : null
}

/** Find a placeholder's box in a layout or master, matching by idx then type. */
function inheritedBox(root: Document | null, ph: Placeholder): Box | null {
  if (!root) return null
  for (const sp of Array.from(root.getElementsByTagName('p:sp'))) {
    const p = placeholderOf(sp)
    if (!p) continue
    const same = ph.idx ? p.idx === ph.idx : p.type === ph.type
    if (same) { const b = boxFromXfrm(kid(kid(sp, 'spPr'), 'xfrm')); if (b) return b }
  }
  return null
}

// ─── Rendering ───────────────────────────────────────────────────────────────

interface Ctx {
  zip: Zip
  theme: Record<string, string>
  rels: Rels
  layout: Document | null
  master: Document | null
  images: Map<string, ImageBitmap | null>
}

async function loadImage(c: Ctx, path: string): Promise<ImageBitmap | null> {
  if (c.images.has(path)) return c.images.get(path)!
  let bmp: ImageBitmap | null = null
  const f = c.zip.file(path)
  if (f && /\.(png|jpe?g|gif|bmp|webp)$/i.test(path)) {
    try {
      const mime = /png$/i.test(path) ? 'image/png' : /gif$/i.test(path) ? 'image/gif' : /bmp$/i.test(path) ? 'image/bmp' : /webp$/i.test(path) ? 'image/webp' : 'image/jpeg'
      bmp = await createImageBitmap(new Blob([(await f.async('uint8array')) as BlobPart], { type: mime }))
    } catch { bmp = null }
  }
  c.images.set(path, bmp)
  return bmp
}

function drawShapeBody(g: CanvasRenderingContext2D, spPr: Element | undefined, b: Box, c: Ctx, style?: Element) {
  const geom = kid(spPr, 'prstGeom')?.getAttribute('prst') || 'rect'
  let fill = colorOf(kid(spPr, 'solidFill'), c.theme)
  if (!fill && !kid(spPr, 'noFill') && style) fill = colorOf(kid(style, 'fillRef'), c.theme)
  const ln = kid(spPr, 'ln')
  let stroke = ln && !kid(ln, 'noFill') ? colorOf(kid(ln, 'solidFill'), c.theme) : null
  if (!stroke && !ln && style) stroke = colorOf(kid(style, 'lnRef'), c.theme)
  const lw = Math.max(1, num(ln?.getAttribute('w'), 12700) / EMU_PER_PX)
  const isLine = geom === 'line' || geom === 'straightConnector1'
  if (!fill && !stroke) return
  g.beginPath()
  if (geom === 'ellipse') g.ellipse(b.x + b.w / 2, b.y + b.h / 2, Math.abs(b.w / 2), Math.abs(b.h / 2), 0, 0, Math.PI * 2)
  else if (geom === 'roundRect') g.roundRect(b.x, b.y, b.w, b.h, Math.min(b.w, b.h) * 0.16)
  else if (isLine) { g.moveTo(b.x, b.y); g.lineTo(b.x + b.w, b.y + b.h) }
  else g.rect(b.x, b.y, b.w, b.h)
  if (fill && !isLine) { g.fillStyle = fill; g.fill() }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() }
}

interface Run { text: string; size: number; bold: boolean; italic: boolean; color: string }
interface Line { runs: Run[]; width: number; height: number; align: string; bullet: boolean }

const fontOf = (r: Run) => `${r.italic ? 'italic ' : ''}${r.bold ? 'bold ' : ''}${r.size * 1.333}px Arial, Helvetica, sans-serif`

function drawText(g: CanvasRenderingContext2D, txBody: Element, b: Box, c: Ctx, ph: Placeholder | null) {
  const bodyPr = kid(txBody, 'bodyPr')
  const padL = num(bodyPr?.getAttribute('lIns'), 91440) / EMU_PER_PX
  const padR = num(bodyPr?.getAttribute('rIns'), 91440) / EMU_PER_PX
  const padT = num(bodyPr?.getAttribute('tIns'), 45720) / EMU_PER_PX
  const padB = num(bodyPr?.getAttribute('bIns'), 45720) / EMU_PER_PX
  const isTitle = !!ph && /title|ctrTitle/i.test(ph.type)
  const anchor = bodyPr?.getAttribute('anchor') || (isTitle ? 'ctr' : 't')
  const fontScale = num(kid(bodyPr, 'normAutofit')?.getAttribute('fontScale'), 100000) / 100000
  const defaultSize = isTitle ? 44 : 18
  const maxW = Math.max(10, b.w - padL - padR)

  const lines: Line[] = []
  for (const p of kids(txBody, 'p')) {
    const pPr = kid(p, 'pPr')
    const centred = ph?.type === 'ctrTitle' || ph?.type === 'subTitle'
    const align = pPr?.getAttribute('algn') || (centred ? 'ctr' : 'l')
    const bullet = !!pPr && !kid(pPr, 'buNone') && (!!kid(pPr, 'buChar') || !!kid(pPr, 'buAutoNum'))
    const indent = bullet ? 28 : 0
    const endSize = (num(kid(p, 'endParaRPr')?.getAttribute('sz'), defaultSize * 100) / 100) * fontScale
    const emptyH = endSize * 1.2 * 1.333
    let cur: Line = { runs: [], width: 0, height: emptyH, align, bullet }
    const flush = () => { lines.push(cur); cur = { runs: [], width: 0, height: emptyH, align, bullet: false } }
    for (const r of Array.from(p.children)) {
      if (r.localName === 'br') { flush(); continue }
      if (r.localName !== 'r' && r.localName !== 'fld') continue
      const rPr = kid(r, 'rPr')
      const run: Run = {
        text: kid(r, 't')?.textContent ?? '',
        size: (num(rPr?.getAttribute('sz'), defaultSize * 100) / 100) * fontScale,
        bold: rPr?.getAttribute('b') === '1',
        italic: rPr?.getAttribute('i') === '1',
        color: colorOf(kid(rPr, 'solidFill'), c.theme) || '#111111',
      }
      g.font = fontOf(run)
      for (const word of run.text.split(/(\s+)/)) {
        if (!word) continue
        const w = g.measureText(word).width
        if (cur.width + indent + w > maxW && cur.runs.length && word.trim()) flush()
        cur.runs.push({ ...run, text: word })
        cur.width += w
        cur.height = Math.max(cur.height, run.size * 1.333 * 1.2)
      }
    }
    lines.push(cur)
  }

  const total = lines.reduce((n, l) => n + l.height, 0)
  let y = b.y + padT
  if (anchor === 'ctr') y = b.y + (b.h - total) / 2
  else if (anchor === 'b') y = b.y + b.h - padB - total

  g.save()
  g.textBaseline = 'alphabetic'
  for (const l of lines) {
    const indent = l.bullet ? 28 : 0
    let x = b.x + padL + indent
    if (l.align === 'ctr') x = b.x + (b.w - l.width) / 2
    else if (l.align === 'r') x = b.x + b.w - padR - l.width
    if (l.bullet && l.runs[0]) {
      g.fillStyle = l.runs[0].color
      g.font = fontOf({ ...l.runs[0], bold: false, italic: false })
      g.fillText('•', b.x + padL + 6, y + l.height * 0.8)
    }
    for (const r of l.runs) {
      g.font = fontOf(r)
      g.fillStyle = r.color
      g.fillText(r.text, x, y + l.height * 0.8)
      x += g.measureText(r.text).width
    }
    y += l.height
  }
  g.restore()
}

async function drawTree(g: CanvasRenderingContext2D, tree: Element, c: Ctx, tf: (b: Box) => Box) {
  for (const el of Array.from(tree.children)) {
    const name = el.localName
    if (name === 'grpSp') {
      const xf = kid(kid(el, 'grpSpPr'), 'xfrm')
      const off = kid(xf, 'off'), ext = kid(xf, 'ext'), cho = kid(xf, 'chOff'), che = kid(xf, 'chExt')
      if (off && ext && cho && che) {
        const gx = num(off.getAttribute('x')), gy = num(off.getAttribute('y'))
        const gw = num(ext.getAttribute('cx')), gh = num(ext.getAttribute('cy'))
        const cx = num(cho.getAttribute('x')), cy = num(cho.getAttribute('y'))
        const cw = num(che.getAttribute('cx')) || 1, ch = num(che.getAttribute('cy')) || 1
        const sx = gw / cw, sy = gh / ch
        await drawTree(g, el, c, (b) => tf({
          x: (gx + (b.x * EMU_PER_PX - cx) * sx) / EMU_PER_PX,
          y: (gy + (b.y * EMU_PER_PX - cy) * sy) / EMU_PER_PX,
          w: b.w * sx,
          h: b.h * sy,
        }))
      } else await drawTree(g, el, c, tf)
      continue
    }
    if (name !== 'sp' && name !== 'pic' && name !== 'cxnSp' && name !== 'graphicFrame') continue

    const spPr = kid(el, 'spPr')
    const ph = name === 'sp' ? placeholderOf(el) : null
    const xfrm = name === 'graphicFrame' ? kid(el, 'xfrm') : kid(spPr, 'xfrm')
    let box = boxFromXfrm(xfrm)
    if (!box && ph) box = inheritedBox(c.layout, ph) ?? inheritedBox(c.master, ph)
    if (!box) continue
    const b = tf(box)
    const rot = num(xfrm?.getAttribute('rot')) / 60000
    const flipH = xfrm?.getAttribute('flipH') === '1', flipV = xfrm?.getAttribute('flipV') === '1'

    g.save()
    if (rot || flipH || flipV) {
      g.translate(b.x + b.w / 2, b.y + b.h / 2)
      if (rot) g.rotate((rot * Math.PI) / 180)
      g.scale(flipH ? -1 : 1, flipV ? -1 : 1)
      g.translate(-(b.x + b.w / 2), -(b.y + b.h / 2))
    }
    if (name === 'pic') {
      const embed = el.getElementsByTagName('a:blip')[0]?.getAttribute('r:embed')
      const rel = embed ? c.rels[embed] : null
      const img = rel ? await loadImage(c, rel.target) : null
      if (img) {
        const src = kid(kid(el, 'blipFill'), 'srcRect')
        const l = num(src?.getAttribute('l')) / 100000, t = num(src?.getAttribute('t')) / 100000
        const r = num(src?.getAttribute('r')) / 100000, bt = num(src?.getAttribute('b')) / 100000
        g.drawImage(img, img.width * l, img.height * t, img.width * (1 - l - r), img.height * (1 - t - bt), b.x, b.y, b.w, b.h)
      }
    } else if (name === 'graphicFrame') {
      // Tables: a plain grid with each cell's text. Charts and SmartArt are skipped.
      const tbl = el.getElementsByTagName('a:tbl')[0]
      if (tbl) {
        const kx = b.w / (box.w || 1), ky = b.h / (box.h || 1)
        const cols = kids(kid(tbl, 'tblGrid'), 'gridCol').map((x) => (num(x.getAttribute('w')) / EMU_PER_PX) * kx)
        let y = b.y
        for (const tr of kids(tbl, 'tr')) {
          const h = (num(tr.getAttribute('h')) / EMU_PER_PX) * ky
          let x = b.x
          kids(tr, 'tc').forEach((tc, i) => {
            const w = cols[i] ?? 100
            g.strokeStyle = '#bbbbbb'; g.lineWidth = 1; g.strokeRect(x, y, w, h)
            const tx = kid(tc, 'txBody')
            if (tx) drawText(g, tx, { x, y, w, h }, c, null)
            x += w
          })
          y += h
        }
      }
    } else {
      drawShapeBody(g, spPr, b, c, kid(el, 'style'))
      const tx = kid(el, 'txBody')
      if (tx && tx.getElementsByTagName('a:t').length) drawText(g, tx, b, c, ph)
    }
    g.restore()
  }
}

function backgroundOf(doc: Document | null, theme: Record<string, string>): string | null {
  const bg = doc?.getElementsByTagName('p:bg')[0]
  return colorOf(kid(kid(bg, 'bgPr'), 'solidFill'), theme)
}

// ─── Entry point ─────────────────────────────────────────────────────────────

export async function pptxToPdf(file: File, onProgress: ProgressFn): Promise<Blob> {
  if (!/\.pptx$/i.test(file.name)) {
    throw new UserFacingError('Only .pptx files are supported. Re-save older .ppt files as .pptx in PowerPoint first.')
  }
  onProgress(3, 'Reading presentation…')
  const [{ default: JSZip }, { PDFDocument }] = await Promise.all([import('jszip'), import('pdf-lib')])
  let zip: Zip
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer())
  } catch {
    throw new UserFacingError(`"${file.name}" isn't a valid .pptx file.`)
  }
  const presXml = await readText(zip, 'ppt/presentation.xml')
  if (!presXml) throw new UserFacingError(`"${file.name}" isn't a valid .pptx file.`)
  const pres = parseXml(presXml)
  const sz = pres.getElementsByTagName('p:sldSz')[0]
  const slideW = num(sz?.getAttribute('cx'), 9144000) / EMU_PER_PX
  const slideH = num(sz?.getAttribute('cy'), 5143500) / EMU_PER_PX
  const scale = RENDER_W / slideW
  const presRels = await readRels(zip, 'ppt/presentation.xml')
  const slidePaths = Array.from(pres.getElementsByTagName('p:sldId'))
    .map((s) => presRels[s.getAttribute('r:id') || '']?.target)
    .filter(Boolean)
  if (!slidePaths.length) throw new UserFacingError('This presentation has no slides.')
  if (slidePaths.length > MAX_SLIDES) {
    throw new UserFacingError(`This presentation has ${slidePaths.length} slides, which is more than can be converted in the browser (${MAX_SLIDES}). Split it first.`)
  }

  const theme = parseTheme(await readText(zip, 'ppt/theme/theme1.xml'))
  const out = await PDFDocument.create()
  const images = new Map<string, ImageBitmap | null>()
  const canvas = document.createElement('canvas')
  canvas.width = RENDER_W
  canvas.height = Math.round(slideH * scale)

  try {
    for (let i = 0; i < slidePaths.length; i++) {
      const path = slidePaths[i]
      onProgress(5 + (i / slidePaths.length) * 90, `Drawing slide ${i + 1} of ${slidePaths.length}…`)
      const rels = await readRels(zip, path)
      const layoutPath = Object.values(rels).find((r) => /slideLayout$/.test(r.type))?.target
      const layoutXml = layoutPath ? await readText(zip, layoutPath) : null
      const layout = layoutXml ? parseXml(layoutXml) : null
      const layoutRels = layoutPath ? await readRels(zip, layoutPath) : {}
      const masterPath = Object.values(layoutRels).find((r) => /slideMaster$/.test(r.type))?.target
      const masterXml = masterPath ? await readText(zip, masterPath) : null
      const master = masterXml ? parseXml(masterXml) : null
      const masterRels = masterPath ? await readRels(zip, masterPath) : {}
      const slide = parseXml((await readText(zip, path)) || '<x/>')

      const g = canvas.getContext('2d')!
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.fillStyle = backgroundOf(slide, theme) || backgroundOf(layout, theme) || backgroundOf(master, theme) || '#ffffff'
      g.fillRect(0, 0, canvas.width, canvas.height)
      g.scale(scale, scale)

      const ctx = (rl: Rels): Ctx => ({ zip, theme, rels: rl, layout, master, images })
      // Master and layout artwork first (non-placeholder shapes only), then the slide itself
      for (const [doc, rl] of [[master, masterRels], [layout, layoutRels]] as const) {
        const tree = doc?.getElementsByTagName('p:spTree')[0]
        if (!tree) continue
        const art = tree.cloneNode(true) as Element
        Array.from(art.children).forEach((n) => { if (n.getElementsByTagName('p:ph').length) n.remove() })
        await drawTree(g, art, ctx(rl), (b) => b)
      }
      const tree = slide.getElementsByTagName('p:spTree')[0]
      if (tree) await drawTree(g, tree, ctx(rels), (b) => b)

      const jpg = await new Promise<Blob>((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error('Render failed'))), 'image/jpeg', 0.9),
      )
      const img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()))
      // PDF pages are in points (1 px = 0.75 pt)
      const page = out.addPage([slideW * 0.75, slideH * 0.75])
      page.drawImage(img, { x: 0, y: 0, width: slideW * 0.75, height: slideH * 0.75 })
      await new Promise<void>((r) => setTimeout(r, 0))
    }
  } finally {
    images.forEach((b) => b?.close())
  }
  onProgress(97, 'Saving…')
  const bytes = await out.save()
  onProgress(100, 'Done!')
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' })
}
