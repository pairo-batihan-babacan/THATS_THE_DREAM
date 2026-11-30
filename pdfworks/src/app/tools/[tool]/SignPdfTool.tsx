'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { OutputNameField, resolveOutputName } from './outputName'
import { useToolDropzone } from './useToolDropzone'
import {
  Upload, Loader2, CheckCircle, Download, Pen, Plus, Copy, Trash2, ArrowLeft,
} from 'lucide-react'

const SignaturePad = dynamic(() => import('@/components/pdf-editor/SignaturePad'), { ssr: false })

interface PageImg { src: string; aspect: number } // aspect = width / height of the displayed page

interface Placement {
  id: string
  page: number          // 0-based page index
  x: number             // left edge, fraction of page width
  y: number             // top edge, fraction of page height
  w: number             // width, fraction of page width
  ar: number            // signature image height / width
  dataUrl: string
}

type PadState = null | { mode: 'new' } | { mode: 'edit'; id: string }
type Corner = 'nw' | 'ne' | 'sw' | 'se'

const MIN_W = 0.04
const MAX_W = 0.9
const uid = () => Math.random().toString(36).slice(2, 10)

function imageAspect(dataUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const im = new Image()
    im.onload = () => resolve(im.naturalHeight / Math.max(im.naturalWidth, 1))
    im.onerror = () => resolve(0.3)
    im.src = dataUrl
  })
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))

export default function SignPdfTool({ header }: { header: React.ReactNode }) {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<PageImg[]>([])
  const [loading, setLoading] = useState(false)
  const [loadInfo, setLoadInfo] = useState({ done: 0, total: 0 })
  const [loadError, setLoadError] = useState('')
  const [sigs, setSigs] = useState<string[]>([])
  const [placements, setPlacements] = useState<Placement[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pad, setPad] = useState<PadState>(null)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [outputUrl, setOutputUrl] = useState('')
  useEffect(() => () => { if (outputUrl) URL.revokeObjectURL(outputUrl) }, [outputUrl])
  const [outputName, setOutputName] = useState('')
  const [customName, setCustomName] = useState('')
  const finalName = resolveOutputName(customName, outputName)

  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const sigRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const drag = useRef<null | {
    kind: 'move' | 'resize'
    id: string
    offX: number; offY: number        // pointer offset inside the signature (px)
    corner?: Corner
    anchorX?: number; anchorY?: number // opposite corner in page px (resize)
    page: number
  }>(null)
  const placementsRef = useRef<Placement[]>([])
  placementsRef.current = placements
  const pagesRef = useRef<PageImg[]>([])
  pagesRef.current = pages

  const selected = placements.find((p) => p.id === selectedId) || null

  // ── Loading the PDF ─────────────────────────────────────────────────────────
  const onDrop = useCallback(async (files: File[]) => {
    if (!files[0]) return
    setFile(files[0])
    setLoading(true)
    setLoadError('')
    setPages([])
    setPlacements([])
    setSelectedId(null)
    setDone(false)
    try {
      const pdfjsLib = await import('pdfjs-dist')
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'
      const buf = await files[0].arrayBuffer()
      const doc = await pdfjsLib.getDocument({ isEvalSupported: false, data: new Uint8Array(buf) }).promise
      const out: PageImg[] = []
      setLoadInfo({ done: 0, total: doc.numPages })
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const vp = page.getViewport({ scale: 1 })
        const scale = Math.min(1.6, 1000 / vp.width)
        const svp = page.getViewport({ scale })
        const cv = document.createElement('canvas')
        cv.width = svp.width; cv.height = svp.height
        await page.render({ canvasContext: cv.getContext('2d')!, viewport: svp }).promise
        out.push({ src: cv.toDataURL('image/jpeg', 0.92), aspect: svp.width / svp.height })
        page.cleanup()
        setLoadInfo({ done: i, total: doc.numPages })
      }
      setPages(out)
      doc.destroy()
    } catch {
      setLoadError('This PDF could not be opened. It may be damaged or password protected.')
    }
    setLoading(false)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useToolDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop,
  })

  // ── Placement helpers ───────────────────────────────────────────────────────
  const heightFrac = (p: Placement) => p.w * p.ar * (pagesRef.current[p.page]?.aspect ?? 0.7)

  /** The page that is most visible, so new signatures land where the user is looking */
  const visiblePage = () => {
    const mid = window.innerHeight / 2
    let best = 0, bestD = Infinity
    pageRefs.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      const d = mid >= r.top && mid <= r.bottom ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid))
      if (d < bestD) { bestD = d; best = i }
    })
    return best
  }

  const placeSignature = async (dataUrl: string) => {
    const ar = await imageAspect(dataUrl)
    const page = visiblePage()
    const aspect = pagesRef.current[page]?.aspect ?? 0.7
    const w = 0.3
    const h = w * ar * aspect
    // put it at the vertical centre of what the user is looking at, so it is always on screen
    const el = pageRefs.current[page]
    let cy = 0.5
    if (el) {
      const r = el.getBoundingClientRect()
      cy = clamp((window.innerHeight / 2 - r.top) / Math.max(r.height, 1), 0.08, 0.92)
    }
    const placement: Placement = {
      id: uid(), page, x: 0.5 - w / 2, y: clamp(cy - h / 2, 0, 1 - h), w, ar, dataUrl,
    }
    setPlacements((prev) => [...prev, placement])
    setSelectedId(placement.id)
  }

  const handlePadInsert = async (dataUrl: string) => {
    const state = pad
    setPad(null)
    if (state?.mode === 'edit') {
      const ar = await imageAspect(dataUrl)
      setSigs((s) => (s.includes(dataUrl) ? s : [...s, dataUrl]))
      setPlacements((prev) => prev.map((p) => (p.id === state.id ? { ...p, dataUrl, ar } : p)))
      return
    }
    setSigs((s) => (s.includes(dataUrl) ? s : [...s, dataUrl]))
    await placeSignature(dataUrl)
  }

  const removeSelected = () => {
    if (!selectedId) return
    setPlacements((prev) => prev.filter((p) => p.id !== selectedId))
    setSelectedId(null)
  }

  const duplicateSelected = () => {
    if (!selected) return
    const h = heightFrac(selected)
    const copy: Placement = {
      ...selected,
      id: uid(),
      x: clamp(selected.x + 0.04, 0, 1 - selected.w),
      y: clamp(selected.y + 0.04, 0, 1 - h),
    }
    setPlacements((prev) => [...prev, copy])
    setSelectedId(copy.id)
  }

  const setSelectedWidth = (w: number) => {
    if (!selectedId) return
    setPlacements((prev) => prev.map((p) => {
      if (p.id !== selectedId) return p
      const aspect = pagesRef.current[p.page]?.aspect ?? 0.7
      const h = w * p.ar * aspect
      return { ...p, w, x: clamp(p.x, 0, 1 - w), y: clamp(p.y, 0, 1 - h) }
    }))
  }

  // ── Pointer interaction (move / resize) ─────────────────────────────────────
  const onPointerMove = useCallback((e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    e.preventDefault()
    const p = placementsRef.current.find((q) => q.id === d.id)
    if (!p) return

    if (d.kind === 'move') {
      // which page is the pointer over? (lets a signature be dragged to another page)
      let target = d.page
      for (let i = 0; i < pageRefs.current.length; i++) {
        const el = pageRefs.current[i]
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (e.clientY >= r.top && e.clientY <= r.bottom) { target = i; break }
      }
      d.page = target
      const el = pageRefs.current[target]
      if (!el) return
      const r = el.getBoundingClientRect()
      const aspect = pagesRef.current[target]?.aspect ?? 0.7
      const h = p.w * p.ar * aspect
      const x = clamp((e.clientX - d.offX - r.left) / r.width, 0, 1 - p.w)
      const y = clamp((e.clientY - d.offY - r.top) / r.height, 0, 1 - h)
      setPlacements((prev) => prev.map((q) => (q.id === d.id ? { ...q, page: target, x, y } : q)))
    } else {
      const el = pageRefs.current[p.page]
      if (!el) return
      const r = el.getBoundingClientRect()
      const aspect = pagesRef.current[p.page]?.aspect ?? 0.7
      const px = e.clientX - r.left
      const py = e.clientY - r.top
      const ax = d.anchorX!, ay = d.anchorY!
      // width from the larger of the horizontal / vertical drag, aspect ratio locked
      const wPx = Math.max(Math.abs(px - ax), Math.abs(py - ay) / Math.max(p.ar, 0.01))
      const w = clamp(wPx / r.width, MIN_W, MAX_W)
      const h = w * p.ar * aspect
      const left = d.corner === 'ne' || d.corner === 'se' ? ax / r.width : ax / r.width - w
      const top = d.corner === 'sw' || d.corner === 'se' ? ay / r.height : ay / r.height - h
      const x = clamp(left, 0, 1 - w)
      const y = clamp(top, 0, 1 - h)
      setPlacements((prev) => prev.map((q) => (q.id === d.id ? { ...q, x, y, w } : q)))
    }
  }, [])

  const endDrag = useCallback(() => {
    drag.current = null
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', endDrag)
    window.removeEventListener('pointercancel', endDrag)
  }, [onPointerMove])

  useEffect(() => () => endDrag(), [endDrag])

  const beginMove = (e: React.PointerEvent, p: Placement) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.preventDefault()
    e.stopPropagation()
    setSelectedId(p.id)
    const el = sigRefs.current[p.id]
    el?.focus({ preventScroll: true })
    const r = (el as HTMLElement).getBoundingClientRect()
    drag.current = { kind: 'move', id: p.id, offX: e.clientX - r.left, offY: e.clientY - r.top, page: p.page }
    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
  }

  const beginResize = (e: React.PointerEvent, p: Placement, corner: Corner) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedId(p.id)
    const pageEl = pageRefs.current[p.page]
    if (!pageEl) return
    const pr = pageEl.getBoundingClientRect()
    const h = heightFrac(p)
    const l = p.x * pr.width, t = p.y * pr.height
    const rgt = (p.x + p.w) * pr.width, btm = (p.y + h) * pr.height
    const anchorX = corner === 'nw' || corner === 'sw' ? rgt : l
    const anchorY = corner === 'nw' || corner === 'ne' ? btm : t
    drag.current = { kind: 'resize', id: p.id, offX: 0, offY: 0, corner, anchorX, anchorY, page: p.page }
    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
  }

  const onSigKeyDown = (e: React.KeyboardEvent, p: Placement) => {
    const step = e.shiftKey ? 0.02 : 0.005
    const aspect = pagesRef.current[p.page]?.aspect ?? 0.7
    const h = p.w * p.ar * aspect
    let nx = p.x, ny = p.y
    switch (e.key) {
      case 'ArrowLeft': nx -= step; break
      case 'ArrowRight': nx += step; break
      case 'ArrowUp': ny -= step; break
      case 'ArrowDown': ny += step; break
      case 'Delete':
      case 'Backspace':
        e.preventDefault(); removeSelected(); return
      case 'Escape': setSelectedId(null); return
      default: return
    }
    e.preventDefault()
    setPlacements((prev) => prev.map((q) => (q.id === p.id ? { ...q, x: clamp(nx, 0, 1 - p.w), y: clamp(ny, 0, 1 - h) } : q)))
  }

  // ── Saving ──────────────────────────────────────────────────────────────────
  const applyAndDownload = async () => {
    if (!file || placements.length === 0) return
    setSaving(true)
    try {
      const { PDFDocument, degrees } = await import('pdf-lib')
      const pdfDoc = await PDFDocument.load(await file.arrayBuffer())
      const docPages = pdfDoc.getPages()
      const cache = new Map<string, Awaited<ReturnType<typeof pdfDoc.embedPng>>>()

      for (const pl of placements) {
        const page = docPages[pl.page]
        if (!page) continue
        let img = cache.get(pl.dataUrl)
        if (!img) {
          img = await pdfDoc.embedPng(await fetch(pl.dataUrl).then((r) => r.arrayBuffer()))
          cache.set(pl.dataUrl, img)
        }
        const { width: pw, height: ph } = page.getSize()
        const rot = ((page.getRotation().angle % 360) + 360) % 360
        // size of the page as displayed (swapped for sideways pages)
        const Wd = rot === 90 || rot === 270 ? ph : pw
        const Hd = rot === 90 || rot === 270 ? pw : ph
        const w = pl.w * Wd
        const h = w * pl.ar
        const dx = pl.x * Wd
        const dy = pl.y * Hd
        if (rot === 0) page.drawImage(img, { x: dx, y: ph - dy - h, width: w, height: h })
        else if (rot === 90) page.drawImage(img, { x: dy + h, y: dx, width: w, height: h, rotate: degrees(90) })
        else if (rot === 180) page.drawImage(img, { x: pw - dx, y: dy + h, width: w, height: h, rotate: degrees(180) })
        else page.drawImage(img, { x: pw - dy - h, y: ph - dx, width: w, height: h, rotate: degrees(270) })
      }

      const bytes = await pdfDoc.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      if (outputUrl) URL.revokeObjectURL(outputUrl)
      setOutputUrl(URL.createObjectURL(blob))
      setOutputName(file.name.replace(/\.pdf$/i, '') + '_signed.pdf')
      setDone(true)
    } catch {
      setLoadError('Something went wrong while saving. Please try again.')
    }
    setSaving(false)
  }

  const startOver = () => {
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setFile(null); setPages([]); setPlacements([]); setSelectedId(null)
    setDone(false); setOutputUrl(''); setLoadError('')
  }

  // ── Views ───────────────────────────────────────────────────────────────────
  const shell = 'min-h-screen bg-paper dark:bg-gray-950 flex flex-col'
  const btnPrimary = 'inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-forest dark:bg-mint text-gray-50 dark:text-gray-950 font-semibold text-sm hover:bg-leaf dark:hover:bg-green-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'
  const btnGhost = 'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full bg-sage dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-semibold text-sm hover:bg-mint dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'

  if (!file) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-xl">
            <div className="mb-10">
              <h1 className="font-display font-light text-5xl text-gray-900 dark:text-gray-50 mb-3">Sign PDF</h1>
              <p className="text-lg text-gray-700 dark:text-gray-400">
                Draw or type your signature, then drag it anywhere on the page. You can move, resize,
                edit or delete it until you are happy.
              </p>
            </div>
            <div
              {...getRootProps()}
              className={`rounded-[28px] border-2 border-dashed p-14 text-center cursor-pointer transition-colors ${
                isDragActive ? 'border-forest bg-mint' : 'border-gray-400 dark:border-gray-600 bg-sage dark:bg-gray-900 hover:bg-mint dark:hover:bg-gray-800'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-8 h-8 mx-auto mb-3 text-forest dark:text-mint" />
              <p className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">{isDragActive ? 'Drop your PDF here' : 'Drop a PDF or click to browse'}</p>
              <p className="text-sm text-gray-700 dark:text-gray-400">Signing happens in your browser. The file is never uploaded.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-forest dark:text-mint mx-auto mb-3" />
            <p className="text-gray-700 dark:text-gray-400 text-sm">
              {loadInfo.total > 0 ? `Preparing page ${Math.min(loadInfo.done + 1, loadInfo.total)} of ${loadInfo.total}…` : 'Loading PDF…'}
            </p>
            {loadInfo.total > 30 && (
              <p className="text-gray-600 dark:text-gray-500 text-xs mt-1">Long documents take a little while. Everything stays on your device.</p>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (loadError && pages.length === 0) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <p className="text-gray-900 dark:text-gray-100 font-semibold mb-2">{loadError}</p>
            <button onClick={startOver} className={`${btnPrimary} mt-4`}>Try another PDF</button>
          </div>
        </div>
      </div>
    )
  }

  if (done) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="text-center max-w-md">
            <CheckCircle className="w-14 h-14 text-leaf dark:text-green-300 mx-auto mb-5" />
            <h2 className="font-display font-light text-4xl text-gray-900 dark:text-gray-50 mb-3">Signed</h2>
            <p className="text-gray-700 dark:text-gray-400 mb-8">Your signature has been applied. Spotted a mistake? You can go back and adjust it.</p>
            <OutputNameField defaultName={outputName} value={customName} onChange={setCustomName} />
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href={outputUrl} download={finalName} className={btnPrimary}>
                <Download className="w-4 h-4" /> Download signed PDF
              </a>
              <button onClick={() => setDone(false)} className={`${btnGhost} h-12 px-6`}>
                <ArrowLeft className="w-4 h-4" /> Keep editing
              </button>
              <button onClick={startOver} className={`${btnGhost} h-12 px-6`}>Sign another</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const corners: { c: Corner; cls: string; cursor: string }[] = [
    { c: 'nw', cls: '-top-2.5 -left-2.5', cursor: 'nwse-resize' },
    { c: 'ne', cls: '-top-2.5 -right-2.5', cursor: 'nesw-resize' },
    { c: 'sw', cls: '-bottom-2.5 -left-2.5', cursor: 'nesw-resize' },
    { c: 'se', cls: '-bottom-2.5 -right-2.5', cursor: 'nwse-resize' },
  ]

  return (
    <div className={shell}>
      {header}

      {/* Sticky toolbar */}
      <div className="sticky top-16 z-30 bg-paper/95 dark:bg-gray-950/95 backdrop-blur border-b border-gray-300 dark:border-gray-800">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3">
          <div className="min-w-0 mr-auto">
            <p className="font-display text-xl text-gray-900 dark:text-gray-50 truncate">{file.name}</p>
            <p className="text-xs text-gray-700 dark:text-gray-400">
              {pages.length} page{pages.length !== 1 ? 's' : ''} · {placements.length} signature{placements.length !== 1 ? 's' : ''} placed
            </p>
          </div>

          {sigs.length > 0 && (
            <div className="flex items-center gap-2" aria-label="Your signatures">
              <span className="text-xs text-gray-700 dark:text-gray-400 hidden sm:inline">Add again:</span>
              {sigs.map((s, i) => (
                <button
                  key={i}
                  onClick={() => placeSignature(s)}
                  title="Place another copy of this signature"
                  className="h-10 w-20 rounded-lg bg-white border border-gray-300 dark:border-gray-600 hover:border-forest p-1 transition-colors"
                >
                  <img src={s} alt={`Signature ${i + 1}`} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}

          <button onClick={() => setPad({ mode: 'new' })} className={btnGhost}>
            {sigs.length === 0 ? <Pen className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {sigs.length === 0 ? 'Create signature' : 'New signature'}
          </button>
          <button onClick={applyAndDownload} disabled={saving || placements.length === 0} className={btnPrimary}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Apply & download'}
          </button>
        </div>

        {/* Selected signature controls */}
        {selected ? (
          <div className="border-t border-gray-300 dark:border-gray-800 bg-sage dark:bg-gray-900">
            <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Selected signature</span>
              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                Size
                <input
                  type="range" min={MIN_W * 100} max={60} step={1}
                  value={Math.round(selected.w * 100)}
                  onChange={(e) => setSelectedWidth(+e.target.value / 100)}
                  aria-label="Signature size"
                  className="w-32 accent-forest"
                />
              </label>
              <button onClick={() => setPad({ mode: 'edit', id: selected.id })} className={btnGhost}><Pen className="w-4 h-4" /> Redraw</button>
              <button onClick={duplicateSelected} className={btnGhost}><Copy className="w-4 h-4" /> Duplicate</button>
              <button onClick={removeSelected} className={btnGhost}><Trash2 className="w-4 h-4" /> Delete</button>
              <button onClick={() => setSelectedId(null)} className="text-sm font-semibold text-gray-700 dark:text-gray-300 hover:underline ml-auto">Done</button>
            </div>
          </div>
        ) : (
          <div className="border-t border-gray-300 dark:border-gray-800 bg-sage dark:bg-gray-900">
            <p className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-2.5 text-sm text-gray-700 dark:text-gray-300">
              {placements.length === 0
                ? 'Create a signature to place it on the page. You can then drag it, resize it from the corners, redraw it or delete it.'
                : 'Click a signature to select it. Drag to move, drag the corners to resize, or use the arrow keys for fine adjustments.'}
            </p>
          </div>
        )}
      </div>

      {loadError && <p className="max-w-5xl mx-auto w-full px-4 sm:px-6 pt-4 text-sm text-red-600">{loadError}</p>}

      {/* Pages */}
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8" onPointerDown={() => setSelectedId(null)}>
        {pages.map((pg, pageIdx) => (
          <div key={pageIdx}>
            <p className="text-xs text-gray-700 dark:text-gray-400 mb-2 font-medium">Page {pageIdx + 1}</p>
            <div
              ref={(el) => { pageRefs.current[pageIdx] = el }}
              className="relative w-full rounded-lg shadow-md select-none bg-white"
              style={{ aspectRatio: String(pg.aspect) }}
            >
              <img src={pg.src} alt={`Page ${pageIdx + 1}`} className="absolute inset-0 w-full h-full block rounded-lg" draggable={false} />
              {placements.filter((p) => p.page === pageIdx).map((pl) => {
                const isSel = pl.id === selectedId
                const h = pl.w * pl.ar * pg.aspect
                return (
                  <div
                    key={pl.id}
                    ref={(el) => { sigRefs.current[pl.id] = el }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Signature on page ${pageIdx + 1}. Drag to move, arrow keys to nudge, Delete to remove.`}
                    onPointerDown={(e) => beginMove(e, pl)}
                    onKeyDown={(e) => onSigKeyDown(e, pl)}
                    onFocus={() => setSelectedId(pl.id)}
                    className={`absolute outline-none touch-none cursor-grab active:cursor-grabbing ${
                      isSel ? 'ring-2 ring-forest dark:ring-mint bg-forest/5' : 'hover:ring-2 hover:ring-leaf/60 hover:ring-dashed'
                    }`}
                    style={{ left: `${pl.x * 100}%`, top: `${pl.y * 100}%`, width: `${pl.w * 100}%`, height: `${h * 100}%` }}
                  >
                    <img src={pl.dataUrl} alt="" className="w-full h-full object-contain pointer-events-none" draggable={false} />
                    {isSel && corners.map(({ c, cls, cursor }) => (
                      <span
                        key={c}
                        onPointerDown={(e) => beginResize(e, pl, c)}
                        style={{ cursor }}
                        className={`absolute ${cls} w-5 h-5 rounded-full bg-white border-2 border-forest dark:border-mint shadow touch-none`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {pad && (
        <SignaturePad
          title={pad.mode === 'edit' ? 'Redraw signature' : 'Create signature'}
          confirmLabel={pad.mode === 'edit' ? 'Update signature' : 'Place on page'}
          onInsert={handlePadInsert}
          onClose={() => setPad(null)}
        />
      )}
    </div>
  )
}
