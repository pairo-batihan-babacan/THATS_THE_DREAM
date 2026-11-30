/**
 * Browser-side converters. Everything here runs on the visitor's device — no
 * upload, no server — so the whole site can be hosted as a static/Next app.
 *
 * Heavy libraries are loaded with dynamic import() so they only download when
 * the matching tool is actually used.
 */

import { UserFacingError } from './validate'
export type ProgressFn = (pct: number, msg: string) => void

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const MAX_PDF_PAGES = 300

const tick = () => new Promise<void>((r) => setTimeout(r, 0))

// ─── pdf.js helpers ──────────────────────────────────────────────────────────

async function openPdfJs(file: File) {
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'
  const data = new Uint8Array(await file.arrayBuffer())
  let doc
  try {
    doc = await pdfjsLib.getDocument({ isEvalSupported: false, data }).promise
  } catch (e) {
    if ((e as { name?: string }).name === 'PasswordException') {
      throw new Error('This PDF is password-protected. Unlock it first with the Unlock PDF tool.')
    }
    throw new Error('Could not read this PDF — the file may be damaged.')
  }
  if (doc.numPages > MAX_PDF_PAGES) {
    throw new Error(`This PDF has more than ${MAX_PDF_PAGES} pages — please split it first.`)
  }
  return doc
}

interface TextLine {
  y: number
  size: number
  parts: { x: number; w: number; str: string }[]
}

/** Group a page's text items into visual lines (top → bottom, left → right). */
async function extractLines(
  page: Awaited<ReturnType<Awaited<ReturnType<typeof openPdfJs>>['getPage']>>,
): Promise<TextLine[]> {
  const tc = await page.getTextContent()
  const lines: TextLine[] = []
  for (const it of tc.items) {
    if (!('str' in it) || !it.str.trim()) continue
    const [a, b, , , e, f] = it.transform as number[]
    const size = Math.hypot(a, b) || it.height || 10
    const line = lines.find((l) => Math.abs(l.y - f) < size * 0.4)
    const part = { x: e, w: it.width, str: it.str }
    if (line) {
      line.parts.push(part)
      line.size = Math.max(line.size, size)
    } else {
      lines.push({ y: f, size, parts: [part] })
    }
  }
  lines.sort((p, q) => q.y - p.y)
  for (const l of lines) l.parts.sort((p, q) => p.x - q.x)
  return lines
}

function lineText(l: TextLine): string {
  let out = ''
  let prevEnd = -Infinity
  for (const p of l.parts) {
    const gap = p.x - prevEnd
    if (out && gap > l.size * 0.15 && !out.endsWith(' ') && !p.str.startsWith(' ')) out += ' '
    out += p.str
    prevEnd = p.x + p.w
  }
  return out.trim()
}

/** Split a line into table cells wherever there is a wide horizontal gap. */
function lineCells(l: TextLine): string[] {
  const cells: string[] = []
  let cur = ''
  let prevEnd = -Infinity
  for (const p of l.parts) {
    const gap = p.x - prevEnd
    if (cur && gap > l.size * 1.4) {
      cells.push(cur.trim())
      cur = ''
    } else if (cur && gap > l.size * 0.15 && !cur.endsWith(' ') && !p.str.startsWith(' ')) {
      cur += ' '
    }
    cur += p.str
    prevEnd = p.x + p.w
  }
  if (cur.trim()) cells.push(cur.trim())
  return cells
}

function median(nums: number[]): number {
  if (!nums.length) return 0
  const s = [...nums].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

// ─── PDF → Word ──────────────────────────────────────────────────────────────

export async function pdfToWord(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(3, 'Loading PDF…')
  const [doc, docx] = await Promise.all([openPdfJs(file), import('docx')])
  const { Document, Packer, Paragraph, TextRun, PageBreak } = docx

  const pages: TextLine[][] = []
  for (let i = 1; i <= doc.numPages; i++) {
    onProgress(5 + ((i - 1) / doc.numPages) * 80, `Reading page ${i} of ${doc.numPages}…`)
    pages.push(await extractLines(await doc.getPage(i)))
    if (i % 5 === 0) await tick()
  }

  const allSizes = pages.flat().map((l) => l.size)
  if (!allSizes.length) {
    throw new Error('No selectable text found — this looks like a scanned PDF. Run it through PDF OCR first.')
  }
  const bodySize = median(allSizes)

  onProgress(88, 'Building Word document…')
  const children: InstanceType<typeof Paragraph>[] = []
  pages.forEach((lines, pi) => {
    let buf: string[] = []
    let bufSize = 0
    let lastY = 0
    const flush = () => {
      if (!buf.length) return
      const isHeading = bufSize >= bodySize * 1.25 && buf.join(' ').length < 140
      children.push(
        new Paragraph({
          spacing: { after: isHeading ? 160 : 120 },
          children: [
            new TextRun({
              text: buf.join(' '),
              bold: isHeading,
              size: Math.max(16, Math.min(72, Math.round((isHeading ? bufSize : bodySize) * 2))),
            }),
          ],
        }),
      )
      buf = []
    }
    for (const l of lines) {
      const t = lineText(l)
      if (!t) continue
      const newPara =
        buf.length > 0 &&
        (lastY - l.y > l.size * 1.7 || Math.abs(l.size - bufSize) / bufSize > 0.15)
      if (newPara) flush()
      buf.push(t)
      bufSize = buf.length === 1 ? l.size : Math.max(bufSize, l.size)
      lastY = l.y
    }
    flush()
    if (pi < pages.length - 1) children.push(new Paragraph({ children: [new PageBreak()] }))
  })

  const out = new Document({ sections: [{ children }] })
  const blob = await Packer.toBlob(out)
  onProgress(100, 'Done!')
  return new Blob([blob], { type: DOCX_MIME })
}

// ─── PDF → Excel ─────────────────────────────────────────────────────────────

export async function pdfToExcel(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(3, 'Loading PDF…')
  const [doc, XLSX] = await Promise.all([openPdfJs(file), import('xlsx')])
  const wb = XLSX.utils.book_new()
  let anyText = false

  for (let i = 1; i <= doc.numPages; i++) {
    onProgress(5 + ((i - 1) / doc.numPages) * 85, `Reading page ${i} of ${doc.numPages}…`)
    const lines = await extractLines(await doc.getPage(i))
    const rows = lines.map(lineCells).filter((r) => r.length)
    if (rows.length) anyText = true
    const ws = XLSX.utils.aoa_to_sheet(rows.length ? rows : [['(no text on this page)']])
    XLSX.utils.book_append_sheet(wb, ws, `Page ${i}`)
    if (i % 5 === 0) await tick()
  }
  if (!anyText) {
    throw new Error('No selectable text found — this looks like a scanned PDF. Run it through PDF OCR first.')
  }

  onProgress(95, 'Writing spreadsheet…')
  const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
  onProgress(100, 'Done!')
  return new Blob([bytes], { type: XLSX_MIME })
}

// ─── PDF → JPG ───────────────────────────────────────────────────────────────

export async function pdfToJpg(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(3, 'Loading PDF…')
  const doc = await openPdfJs(file)
  const total = doc.numPages
  const base = file.name.replace(/\.pdf$/i, '') || 'page'
  const images: { name: string; blob: Blob }[] = []

  for (let i = 1; i <= total; i++) {
    onProgress(5 + ((i - 1) / total) * 85, `Rendering page ${i} of ${total}…`)
    const page = await doc.getPage(i)
    const vp0 = page.getViewport({ scale: 1 })
    // ~150 DPI, but never more than 4000 px on the long edge.
    const scale = Math.min(150 / 72, 4000 / Math.max(vp0.width, vp0.height))
    const vp = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(vp.width)
    canvas.height = Math.floor(vp.height)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport: vp }).promise
    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Image export failed'))), 'image/jpeg', 0.9),
    )
    canvas.width = canvas.height = 0
    images.push({ name: `${base}-page-${String(i).padStart(3, '0')}.jpg`, blob })
    await tick()
  }

  if (images.length === 1) {
    onProgress(100, 'Done!')
    return images[0].blob
  }
  onProgress(93, 'Zipping images…')
  const JSZip = (await import('jszip')).default
  const zip = new JSZip()
  for (const im of images) zip.file(im.name, im.blob)
  const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  onProgress(100, 'Done!')
  return new Blob([out], { type: 'application/zip' })
}

// ─── JPG / images → PDF ──────────────────────────────────────────────────────

async function imageToPng(file: File): Promise<Uint8Array> {
  const bmp = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bmp.width
  canvas.height = bmp.height
  canvas.getContext('2d')!.drawImage(bmp, 0, 0)
  bmp.close()
  const blob = await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Image conversion failed'))), 'image/png'),
  )
  return new Uint8Array(await blob.arrayBuffer())
}

export async function imagesToPdf(files: File[], onProgress: ProgressFn): Promise<Blob> {
  if (!files.length) throw new Error('Add at least one image.')
  const { PDFDocument } = await import('pdf-lib')
  const out = await PDFDocument.create()

  for (let i = 0; i < files.length; i++) {
    const f = files[i]
    onProgress(5 + (i / files.length) * 88, `Adding image ${i + 1} of ${files.length}…`)
    let img
    try {
      const isJpg = /jpe?g$/i.test(f.name) || f.type === 'image/jpeg'
      const isPng = /png$/i.test(f.name) || f.type === 'image/png'
      if (isJpg) img = await out.embedJpg(new Uint8Array(await f.arrayBuffer()))
      else if (isPng) img = await out.embedPng(new Uint8Array(await f.arrayBuffer()))
      else img = await out.embedPng(await imageToPng(f)) // WebP / GIF / BMP / TIFF via canvas
    } catch {
      throw new Error(`Could not read "${f.name}" as an image.`)
    }
    // 72 dpi points, shrunk to fit within an A4-sized page if larger.
    let w = img.width * 0.75
    let h = img.height * 0.75
    const fit = Math.min(1, 842 / Math.max(w, h))
    w *= fit
    h *= fit
    out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h })
    await tick()
  }
  onProgress(96, 'Saving…')
  const bytes = await out.save()
  onProgress(100, 'Done!')
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' })
}

// ─── HTML / Markdown / Word / Excel → PDF ────────────────────────────────────
// Content is laid out in a hidden, sanitised container, rasterised page by page
// with html2canvas and assembled into a PDF. Output pages are images (text is
// not selectable) but layout, fonts, images and tables are preserved.

async function sanitiseHtml(html: string): Promise<string> {
  const DOMPurify = (await import('dompurify')).default
  return DOMPurify.sanitize(html, {
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'link', 'meta'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick'],
  })
}

const PRINT_CSS = `
  .pw-root { font-family: -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; color:#111; line-height:1.55; font-size:14px; background:#fff; box-sizing:border-box; }
  .pw-root * { box-sizing: border-box; max-width:100%; }
  .pw-root h1, .pw-root h2, .pw-root h3, .pw-root h4, .pw-root h5, .pw-root h6 { font-weight:700; line-height:1.25 }
  .pw-root ul { list-style:disc outside; padding-left:26px; margin:.5em 0 } .pw-root ol { list-style:decimal outside; padding-left:26px; margin:.5em 0 }
  .pw-root li { margin:.2em 0; display:list-item } .pw-root hr { border:0; border-top:1px solid #ccc; margin:1em 0 }
  .pw-root a { color:#1a56c4; text-decoration:underline } .pw-root em, .pw-root i { font-style:italic } .pw-root b, .pw-root strong { font-weight:700 }
  .pw-root h1 { font-size:2em; margin:.6em 0 .4em } .pw-root h2 { font-size:1.5em; margin:.6em 0 .4em }
  .pw-root h3 { font-size:1.2em; margin:.6em 0 .3em } .pw-root p { margin:.5em 0 }
  .pw-root img { max-width:100%; height:auto }
  .pw-root table { border-collapse:collapse; margin:.6em 0; font-size:12px }
  .pw-root td, .pw-root th { border:1px solid #bbb; padding:4px 8px; vertical-align:top }
  .pw-root th { background:#f0f0f0 }
  .pw-root pre, .pw-root code { font-family: Consolas, 'Courier New', monospace; background:#f4f4f4; border-radius:3px }
  .pw-root pre { padding:10px; white-space:pre-wrap; word-break:break-word } .pw-root code { padding:1px 4px }
  .pw-root blockquote { margin:.6em 0; padding-left:12px; border-left:3px solid #ccc; color:#444 }
`

async function htmlToPdfBlob(
  html: string,
  onProgress: ProgressFn,
  opts: { landscape?: boolean } = {},
): Promise<Blob> {
  onProgress(5, 'Preparing document…')
  const [clean, html2canvas, { PDFDocument }] = await Promise.all([
    sanitiseHtml(html),
    import('html2canvas').then((m) => m.default),
    import('pdf-lib'),
  ])

  // A4 at 96 dpi
  const PAGE_W = opts.landscape ? 1123 : 794
  const PAGE_H = opts.landscape ? 794 : 1123
  const PDF_W = opts.landscape ? 842 : 595
  const PDF_H = opts.landscape ? 595 : 842
  const PAD = 48
  const CONTENT_H = PAGE_H - PAD * 2

  // 1. Lay the whole document out once, off-screen, so every block can be measured.
  const host = document.createElement('div')
  host.style.cssText = `position:fixed;left:-100000px;top:0;width:${PAGE_W}px;pointer-events:none;`
  host.innerHTML = `<style>${PRINT_CSS}</style><div class="pw-root" style="width:${PAGE_W}px;padding:${PAD}px;">${clean}</div>`
  document.body.appendChild(host)

  const cleanups: HTMLElement[] = [host]
  try {
    const root = host.querySelector('.pw-root') as HTMLElement
    await Promise.all(
      Array.from(root.querySelectorAll('img')).map((im) =>
        im.complete ? Promise.resolve() : new Promise<void>((r) => { im.onload = im.onerror = () => r() }),
      ),
    )

    // Bare text at the top level becomes a block of its own
    for (const n of Array.from(root.childNodes)) {
      if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) {
        const d = document.createElement('div')
        d.textContent = n.textContent
        root.replaceChild(d, n)
      }
    }

    const blockHeight = (el: HTMLElement) => {
      const cs = getComputedStyle(el)
      return el.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0)
    }
    const styleTags = Array.from(root.children).filter((c) => c.tagName === 'STYLE').map((c) => c.outerHTML).join('')

    interface Block { el: HTMLElement; h: number }
    const blocks: Block[] = []

    // Tables taller than a page are cut between rows, and the header row repeats on each page
    const splitTable = (table: HTMLTableElement) => {
      const total = blockHeight(table)
      if (total <= CONTENT_H) { blocks.push({ el: table, h: total }); return }
      const thead = table.tHead
      const headH = thead ? thead.getBoundingClientRect().height : 0
      const rows = Array.from(table.rows).filter((r) => r.parentElement !== thead)
      let chunk: HTMLTableRowElement[] = []
      let used = headH
      const flush = () => {
        if (!chunk.length) return
        const t = table.cloneNode(false) as HTMLTableElement
        if (thead) t.appendChild(thead.cloneNode(true))
        const tb = document.createElement('tbody')
        chunk.forEach((r) => tb.appendChild(r.cloneNode(true)))
        t.appendChild(tb)
        blocks.push({ el: t, h: used + 12 })
        chunk = []
        used = headH
      }
      for (const r of rows) {
        const rh = r.getBoundingClientRect().height
        if (used + rh > CONTENT_H - 12 && chunk.length) flush()
        chunk.push(r)
        used += rh
      }
      flush()
    }

    for (const child of Array.from(root.children) as HTMLElement[]) {
      if (child.tagName === 'STYLE') continue
      if (child.tagName === 'TABLE') splitTable(child as HTMLTableElement)
      else blocks.push({ el: child, h: blockHeight(child) })
    }
    if (blocks.length === 0) throw new UserFacingError('There is nothing to convert: the document appears to be empty.')

    // 2. Fill pages block by block (a heading is never left alone at the bottom of a page)
    type PageSpec = { blocks: Block[]; tall?: boolean }
    const pages: PageSpec[] = []
    let cur: Block[] = []
    let used = 0
    const isHeading = (b: Block) => /^H[1-6]$/.test(b.el.tagName)
    const flushPage = (carry?: Block) => {
      if (cur.length) pages.push({ blocks: cur })
      cur = carry ? [carry] : []
      used = carry ? carry.h : 0
    }
    for (const b of blocks) {
      if (b.h > CONTENT_H) {            // one block taller than a page: sliced further down
        flushPage()
        pages.push({ blocks: [b], tall: true })
        continue
      }
      if (used + b.h > CONTENT_H && cur.length) {
        const last = cur[cur.length - 1]
        if (isHeading(last) && cur.length > 1) { cur.pop(); flushPage(last) } else flushPage()
      }
      cur.push(b)
      used += b.h
    }
    flushPage()

    // The full-size layout copy has done its job. Keep it out of the document from here on:
    // html2canvas clones the whole page for every shot, and cloning this copy each time is what
    // made big spreadsheets take minutes. (The measured blocks stay usable while detached.)
    host.remove()
    cleanups.splice(cleanups.indexOf(host), 1)

    const pageCount = pages.reduce((n, p) => n + (p.tall ? Math.max(1, Math.ceil(p.blocks[0].h / CONTENT_H)) : 1), 0)
    if (pageCount > 200) {
      throw new UserFacingError(`This document would be ${pageCount} pages, which is more than can be converted in the browser (200 pages). Split it into smaller parts first.`)
    }

    // 3. Draw each page from only its own content, so the cost grows with the page, not the document
    const out = await PDFDocument.create()
    let done = 0
    const addCanvas = async (canvas: HTMLCanvasElement) => {
      const jpg = await new Promise<Blob>((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error('Render failed'))), 'image/jpeg', 0.88),
      )
      const img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()))
      out.addPage([PDF_W, PDF_H]).drawImage(img, { x: 0, y: 0, width: PDF_W, height: PDF_H })
      canvas.width = canvas.height = 0
      done++
      onProgress(10 + (done / pageCount) * 84, `Rendering page ${done} of ${pageCount}…`)
      await tick()
    }
    const pageHost = (els: HTMLElement[]) => {
      const h = document.createElement('div')
      h.setAttribute('data-pw-host', '1')
      h.style.cssText = `position:fixed;left:-100000px;top:0;width:${PAGE_W}px;pointer-events:none;`
      h.innerHTML = `<style>${PRINT_CSS}</style>${styleTags}<div class="pw-root" style="width:${PAGE_W}px;min-height:${PAGE_H}px;padding:${PAD}px;"></div>`
      const r = h.querySelector('.pw-root') as HTMLElement
      els.forEach((e) => r.appendChild(e.cloneNode(true)))
      document.body.appendChild(h)
      cleanups.push(h)
      return { h, r }
    }
    const shot = (r: HTMLElement, y: number) => html2canvas(r, {
      scale: 1.5, backgroundColor: '#ffffff', useCORS: true, x: 0, y, width: PAGE_W, height: PAGE_H, windowWidth: PAGE_W, logging: false,
      // draw from a clone that contains only this page, not the rest of the app and its stylesheets
      onclone: (doc) => {
        doc.querySelectorAll('link[rel="stylesheet"], style').forEach((n) => { if (!n.closest('[data-pw-host]')) n.remove() })
        Array.from(doc.body.children).forEach((c) => { if (!c.hasAttribute('data-pw-host')) c.remove() })
      },
    })

    for (const pg of pages) {
      const { h, r } = pageHost(pg.blocks.map((b) => b.el))
      if (pg.tall) {
        const slices = Math.max(1, Math.ceil(pg.blocks[0].h / CONTENT_H))
        for (let k = 0; k < slices; k++) await addCanvas(await shot(r, k * CONTENT_H))
      } else {
        await addCanvas(await shot(r, 0))
      }
      h.remove()
      cleanups.splice(cleanups.indexOf(h), 1)
    }

    onProgress(96, 'Saving…')
    const bytes = await out.save()
    onProgress(100, 'Done!')
    return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' })
  } finally {
    cleanups.forEach((el) => el.remove())
  }
}

export async function htmlFileToPdf(file: File, onProgress: ProgressFn): Promise<Blob> {
  const text = await file.text()
  // Keep only <body> content (and inline <style>) so page chrome doesn't leak in.
  const doc = new DOMParser().parseFromString(text, 'text/html')
  const styles = Array.from(doc.querySelectorAll('style')).map((s) => s.outerHTML).join('')
  return htmlToPdfBlob(styles + doc.body.innerHTML, onProgress)
}

export async function markdownFileToPdf(file: File, onProgress: ProgressFn): Promise<Blob> {
  const { marked } = await import('marked')
  const html = await marked.parse(await file.text(), { gfm: true })
  return htmlToPdfBlob(html, onProgress)
}

export async function wordToPdf(file: File, onProgress: ProgressFn): Promise<Blob> {
  if (!/\.docx$/i.test(file.name)) {
    throw new Error('Only .docx files are supported. Re-save older .doc files as .docx in Word first.')
  }
  onProgress(3, 'Reading Word document…')
  const mammoth = await import('mammoth')
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
  return htmlToPdfBlob(value, onProgress)
}

export async function excelToPdf(file: File, onProgress: ProgressFn): Promise<Blob> {
  if (!/\.xlsx?$/i.test(file.name)) throw new Error('Please choose an .xlsx or .xls file.')
  onProgress(3, 'Reading spreadsheet…')
  const XLSX = await import('xlsx')
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  const html = wb.SheetNames.map(
    (n) => `<h2>${n.replace(/[<>&]/g, '')}</h2>${XLSX.utils.sheet_to_html(wb.Sheets[n], { header: '', footer: '' })}`,
  ).join('')
  return htmlToPdfBlob(html, onProgress, { landscape: true })
}

// ─── CSV → JSON ──────────────────────────────────────────────────────────────

export async function csvToJson(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(10, 'Reading CSV…')
  const XLSX = await import('xlsx')
  // raw:true keeps every cell as the original text (no date/number guessing)
  const wb = XLSX.read(await file.text(), { type: 'string', raw: true })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  if (!sheet) throw new Error('The CSV file is empty.')
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true })
  onProgress(100, 'Done!')
  return new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' })
}

// ─── Images ──────────────────────────────────────────────────────────────────

export async function heicToJpg(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(10, 'Loading HEIC decoder…')
  const heic2any = (await import('heic2any')).default
  onProgress(35, 'Converting…')
  let res
  try {
    res = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 })
  } catch {
    throw new Error('Could not decode this HEIC file.')
  }
  onProgress(100, 'Done!')
  return Array.isArray(res) ? res[0] : res
}

// ─── PDF security (qpdf compiled to WebAssembly) ─────────────────────────────

async function runQpdf(
  input: Uint8Array,
  args: (inPath: string, outPath: string) => string[],
): Promise<Uint8Array> {
  const createModule = (await import('@neslinesli93/qpdf-wasm')).default
  let stderr = '' // qpdf may report on either stream, so collect both
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const qpdf: any = await (createModule as any)({
    locateFile: () => '/qpdf.wasm',
    noInitialRun: true,
    print: (s: string) => { stderr += s + '\n' },
    printErr: (s: string) => { stderr += s + '\n' },
  })
  qpdf.FS.writeFile('/in.pdf', input)
  let code = 0
  try {
    code = qpdf.callMain(args('/in.pdf', '/out.pdf'))
  } catch (e) {
    const status = (e as { status?: number }).status
    code = typeof status === 'number' ? status : 2
  }
  // qpdf exit code 3 = completed with warnings (output is still written)
  if (code !== 0 && code !== 3) {
    if (/password/i.test(stderr)) throw new Error('Incorrect password.')
    throw new Error(stderr.trim().split('\n')[0] || 'The PDF could not be processed.')
  }
  return qpdf.FS.readFile('/out.pdf') as Uint8Array
}

export async function protectPdfAes(file: File, password: string, onProgress: ProgressFn): Promise<Blob> {
  if (!password.trim()) throw new Error('Please enter a password to protect the PDF.')
  onProgress(10, 'Loading encryption engine…')
  const input = new Uint8Array(await file.arrayBuffer())
  // Random owner password: the user password opens the file but cannot lift the restrictions.
  const owner = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  onProgress(40, 'Encrypting with AES-256…')
  const out = await runQpdf(input, (i, o) => [
    i, '--encrypt', password, owner, '256',
    '--print=full', '--modify=none', '--extract=n', '--annotate=n', '--',
    o,
  ])
  onProgress(100, 'Done!')
  return new Blob([out as unknown as BlobPart], { type: 'application/pdf' })
}

export async function unlockPdf(file: File, password: string, onProgress: ProgressFn): Promise<Blob> {
  onProgress(10, 'Loading decryption engine…')
  const input = new Uint8Array(await file.arrayBuffer())

  // Check the password with pdf.js first: it reports wrong passwords reliably.
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'
  try {
    const probe = await pdfjsLib.getDocument({ isEvalSupported: false, data: input.slice(), password }).promise
    await probe.destroy()
  } catch (e) {
    const err = e as { name?: string; code?: number }
    if (err.name === 'PasswordException') {
      throw new Error(err.code === 2 ? 'Incorrect password.' : 'This PDF needs a password — enter it above.')
    }
    throw new Error('Could not read this PDF — the file may be damaged.')
  }

  onProgress(40, 'Removing password…')
  const out = await runQpdf(input, (i, o) => [`--password=${password}`, '--decrypt', i, o])
  onProgress(100, 'Done!')
  return new Blob([out as unknown as BlobPart], { type: 'application/pdf' })
}

// ─── Strip PDF metadata ──────────────────────────────────────────────────────

export async function stripPdfMetadata(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(10, 'Loading PDF…')
  const { PDFDocument, PDFName, PDFDict } = await import('pdf-lib')
  const doc = await PDFDocument.load(await file.arrayBuffer(), {
    ignoreEncryption: true,
    updateMetadata: false, // don't stamp our own producer/dates
  })
  onProgress(50, 'Removing metadata…')
  const infoRef = doc.context.trailerInfo.Info
  if (infoRef) {
    const info = doc.context.lookup(infoRef, PDFDict)
    for (const key of info.keys()) info.delete(key)
  }
  doc.catalog.delete(PDFName.of('Metadata')) // XMP packet
  doc.catalog.delete(PDFName.of('PieceInfo'))
  const bytes = await doc.save({ useObjectStreams: false })
  onProgress(100, 'Done!')
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' })
}
