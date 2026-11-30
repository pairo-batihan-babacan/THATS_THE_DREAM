/**
 * PDF processor — client-side interface.
 *
 * Most operations are dispatched to a Web Worker (pdf.worker.ts) so they
 * never block the main thread. compress-pdf runs in the main thread because
 * it uses the DOM canvas API (OffscreenCanvas is not yet universal), but it
 * yields between pages with setTimeout(0) to keep the UI responsive.
 */

export type ProgressFn = (pct: number, msg: string) => void

// ─── Worker helpers ───────────────────────────────────────────────────────────

let _worker: Worker | null = null
let _inFlight = 0
let _idleTimer: ReturnType<typeof setTimeout> | null = null

function getWorker(): Worker {
  if (_idleTimer) { clearTimeout(_idleTimer); _idleTimer = null }
  if (!_worker) {
    _worker = new Worker(new URL('../../workers/pdf.worker.ts', import.meta.url))
    _worker.onerror = () => { _worker = null } // reset on fatal error
  }
  return _worker
}

/** Shuts the worker down shortly after the last job so no document stays in memory. */
function releaseWorkerWhenIdle() {
  _inFlight = Math.max(0, _inFlight - 1)
  if (_inFlight > 0 || _idleTimer) return
  _idleTimer = setTimeout(() => {
    _idleTimer = null
    if (_inFlight === 0 && _worker) { _worker.terminate(); _worker = null }
  }, 1500)
}

function callWorker(
  op: string,
  buffers: ArrayBuffer[],
  options: Record<string, unknown>,
  onProgress: ProgressFn,
): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const id = Math.random().toString(36).slice(2)
    const worker = getWorker()

    _inFlight++
    const handler = (e: MessageEvent) => {
      if (e.data?.id !== id) return
      if (e.data.type === 'progress') {
        onProgress(e.data.pct as number, e.data.msg as string)
      } else if (e.data.type === 'done') {
        worker.removeEventListener('message', handler)
        releaseWorkerWhenIdle()
        resolve(e.data.buffer as ArrayBuffer)
      } else if (e.data.type === 'error') {
        worker.removeEventListener('message', handler)
        releaseWorkerWhenIdle()
        reject(new Error(e.data.message as string))
      }
    }
    worker.addEventListener('message', handler)
    worker.postMessage({ id, op, buffers, options }, buffers)
  })
}

// ─── 1. Compress PDF ──────────────────────────────────────────────────────────
// Two-pass strategy:
//   Pass 1 (all levels) — lossless: strip metadata + enable object-stream compression
//   Pass 2 (low/medium) — raster:   re-render pages as JPEG for image-heavy / scanned PDFs
// The output is ALWAYS compared to the original; we only keep the result if it is
// strictly smaller, so this function can never make a file larger.

export async function compressPdf(
  file: File,
  level: 'low' | 'medium' | 'high',
  onProgress: ProgressFn,
): Promise<Blob> {
  onProgress(3, 'Loading PDF…')

  const [pdfjsLib, { PDFDocument }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdf-lib'),
  ])

  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'

  const originalBuffer = await file.arrayBuffer()
  // bestU8 starts as the original — output can never exceed this size
  let bestU8 = new Uint8Array(originalBuffer)

  // ── Pass 1: Lossless structural optimisation ─────────────────────────────
  // Strips all metadata fields and rewrites using PDF object streams (flate-compressed
  // cross-reference table). Reliably shrinks most vector/text PDFs by 5–30 %.
  onProgress(10, 'Applying lossless optimisation…')
  try {
    const pdfDoc = await PDFDocument.load(bestU8, { ignoreEncryption: true })
    pdfDoc.setTitle('')
    pdfDoc.setAuthor('')
    pdfDoc.setSubject('')
    pdfDoc.setKeywords([])
    pdfDoc.setProducer('')
    pdfDoc.setCreator('')
    const losslessU8 = await pdfDoc.save({ useObjectStreams: true })
    if (losslessU8.byteLength < bestU8.byteLength) {
      const copy = new Uint8Array(losslessU8.byteLength)
      copy.set(losslessU8)
      bestU8 = copy
    }
  } catch { /* pdf-lib failed — keep original */ }

  // ── Pass 2: Raster re-encoding (low / medium quality only) ──────────────
  // Renders each page to canvas and re-encodes as JPEG.
  // Only useful for scanned / image-heavy PDFs where images dominate file size.
  // For text/vector PDFs this typically produces a LARGER file, which is why we
  // compare against bestU8 and discard the result if it does not help.
  if (level !== 'high') {
    // JPEG quality: lower = smaller file (more compression)
    const jpegQuality  = level === 'low' ? 0.30 : 0.52
    // Max page width in pixels — cap prevents huge canvas on large-format PDFs
    const maxPageWidth = level === 'low' ? 900 : 1200

    onProgress(22, 'Scanning page dimensions…')
    try {
      const srcDoc   = await pdfjsLib.getDocument({ isEvalSupported: false, data: new Uint8Array(originalBuffer) }).promise
      const numPages = srcDoc.numPages
      const outDoc   = await PDFDocument.create()

      for (let i = 1; i <= numPages; i++) {
        onProgress(22 + ((i - 1) / numPages) * 62, `Re-encoding page ${i} / ${numPages}…`)

        const page      = await srcDoc.getPage(i)
        const naturalW  = page.getViewport({ scale: 1 }).width
        // Never upscale; only downscale if page is wider than maxPageWidth
        const scale     = Math.min(1.0, maxPageWidth / naturalW)
        const viewport  = page.getViewport({ scale })

        const canvas    = document.createElement('canvas')
        canvas.width    = Math.floor(viewport.width)
        canvas.height   = Math.floor(viewport.height)
        const ctx       = canvas.getContext('2d')!

        await page.render({ canvasContext: ctx, viewport }).promise
        await new Promise<void>((r) => setTimeout(r, 0))

        const jpgBlob = await new Promise<Blob>((res, rej) =>
          canvas.toBlob(
            (b) => (b ? res(b) : rej(new Error('Canvas JPEG export failed'))),
            'image/jpeg',
            jpegQuality,
          ),
        )

        const jpgU8  = new Uint8Array(await jpgBlob.arrayBuffer())
        const img    = await outDoc.embedJpg(jpgU8)
        const pg     = outDoc.addPage([canvas.width, canvas.height])
        pg.drawImage(img, { x: 0, y: 0, width: canvas.width, height: canvas.height })
      }

      onProgress(87, 'Comparing sizes…')
      const rasterU8 = await outDoc.save()
      if (rasterU8.byteLength < bestU8.byteLength) {
        const copy = new Uint8Array(rasterU8.byteLength)
        copy.set(rasterU8)
        bestU8 = copy
      }
    } catch { /* raster pass failed — keep lossless result */ }
  }

  onProgress(96, 'Saving…')
  return new Blob([bestU8], { type: 'application/pdf' })
}

// ─── 2. Merge PDF ─────────────────────────────────────────────────────────────

export async function mergePdf(files: File[], onProgress: ProgressFn): Promise<Blob> {
  const buffers = await Promise.all(files.map((f) => f.arrayBuffer()))
  const result  = await callWorker('merge', buffers, {}, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 3. Split PDF ─────────────────────────────────────────────────────────────

export async function splitPdf(
  file: File,
  pageRange: string,
  onProgress: ProgressFn,
): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('split', [buffer], { pageRange }, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 4. Rotate PDF ────────────────────────────────────────────────────────────

export async function rotatePdf(
  file: File,
  pageRange: string,
  rotation: number,
  onProgress: ProgressFn,
): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('rotate', [buffer], { pageRange, rotation }, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 5. Delete Pages ──────────────────────────────────────────────────────────

export async function deletePagesPdf(
  file: File,
  pageRange: string,
  onProgress: ProgressFn,
): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('delete', [buffer], { pageRange }, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 6. Extract Pages ─────────────────────────────────────────────────────────

export async function extractPagesPdf(
  file: File,
  pageRange: string,
  onProgress: ProgressFn,
): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('extract', [buffer], { pageRange }, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 7. Number Pages ──────────────────────────────────────────────────────────

export interface NumberPagesOpts {
  position?: string   // 'TL'|'TC'|'TR'|'ML'|'MC'|'MR'|'BL'|'BC'|'BR'
  startFrom?: number
  fontSize?: number
  format?: string     // 'number'|'page-n'|'n-of-total'|'page-n-of-total'
}

export async function numberPagesPdf(file: File, opts: NumberPagesOpts, onProgress: ProgressFn): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('number', [buffer], {
    numberPosition:  opts.position,
    numberStartFrom: opts.startFrom,
    numberFontSize:  opts.fontSize,
    numberFormat:    opts.format,
  }, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 8. Protect PDF ───────────────────────────────────────────────────────────

export async function protectPdf(
  file: File,
  password: string,
  onProgress: ProgressFn,
): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('protect', [buffer], { password }, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 9. Watermark PDF ─────────────────────────────────────────────────────────

export interface WatermarkOpts {
  text?: string
  xPct?: number        // 0-1 horizontal position (0=left, 1=right)
  yPct?: number        // 0-1 vertical screen-space position (0=top, 1=bottom)
  fontSizePct?: number // font size as % of min(pageW, pageH)
  opacity?: number     // 0-100 percentage
  rotation?: number    // clockwise screen degrees
  colorHex?: string    // e.g. '#999999'
}

export async function watermarkPdf(
  file: File,
  opts: WatermarkOpts,
  onProgress: ProgressFn,
): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('watermark', [buffer], {
    watermarkText:     opts.text,
    watermarkOpacity:  opts.opacity,
    watermarkRotation: opts.rotation,
    watermarkColorHex: opts.colorHex,
    wmXPct:            opts.xPct,
    wmYPct:            opts.yPct,
    wmFontSizePct:     opts.fontSizePct,
  }, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 10. Flatten PDF ──────────────────────────────────────────────────────────

export async function flattenPdf(file: File, onProgress: ProgressFn): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const result = await callWorker('flatten', [buffer], {}, onProgress)
  return new Blob([result], { type: 'application/pdf' })
}

// ─── 11. PDF → PowerPoint ─────────────────────────────────────────────────────
// Runs fully in the browser (no server, so it works on static hosts like Vercel).
// Each PDF page is rendered with pdf.js to a JPEG and placed full-bleed on a
// slide whose size matches the page, so layout and look are preserved exactly.
// The page's extracted text is attached as speaker notes so it can be copied.

export async function pdfToPptx(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(3, 'Loading PDF…')

  const [pdfjsLib, pptxMod] = await Promise.all([
    import('pdfjs-dist'),
    // Package entry: its "browser" field stubs the Node-only fs/https imports.
    import('pptxgenjs'),
  ])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let PptxGenJS: any = pptxMod
  for (let i = 0; i < 3 && typeof PptxGenJS !== 'function'; i++) PptxGenJS = PptxGenJS?.default
  if (typeof PptxGenJS !== 'function') throw new Error('Could not load the PowerPoint builder.')

  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'

  const buf = new Uint8Array(await file.arrayBuffer())
  const doc = await pdfjsLib.getDocument({ isEvalSupported: false, data: buf }).promise
  const numPages = doc.numPages
  if (numPages > 200) throw new Error('This PDF has more than 200 pages — please split it first.')

  const pptx = new PptxGenJS()
  const MAX_PX = 1600 // longest edge of the rendered page image

  for (let i = 1; i <= numPages; i++) {
    onProgress(5 + ((i - 1) / numPages) * 88, `Converting page ${i} of ${numPages}…`)

    const page = await doc.getPage(i)
    const base = page.getViewport({ scale: 1 })
    const scale = Math.min(2, MAX_PX / Math.max(base.width, base.height))
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport }).promise

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    // Free the canvas bitmap immediately — important for long documents.
    canvas.width = canvas.height = 0

    // Slide size is global in PowerPoint; use the first page's size (inches at 72 pt/in).
    if (i === 1) {
      pptx.defineLayout({ name: 'PDFPAGE', width: base.width / 72, height: base.height / 72 })
      pptx.layout = 'PDFPAGE'
    }
    const slideW = (pptx.presLayout as { width: number }).width  // eslint-disable-line @typescript-eslint/no-explicit-any
    const slideH = (pptx.presLayout as { height: number }).height // eslint-disable-line @typescript-eslint/no-explicit-any
    // Fit this page inside the slide (handles PDFs whose pages differ in size).
    const fit = Math.min(slideW / (base.width / 72), slideH / (base.height / 72))
    const w = (base.width / 72) * fit
    const h = (base.height / 72) * fit

    const slide = pptx.addSlide()
    slide.addImage({ data: dataUrl, x: (slideW - w) / 2, y: (slideH - h) / 2, w, h })

    try {
      const tc = await page.getTextContent()
      const text = tc.items.map((it) => ('str' in it ? it.str : '')).join(' ').replace(/\s+/g, ' ').trim()
      if (text) slide.addNotes(text)
    } catch { /* text extraction is best-effort */ }

    await new Promise<void>((r) => setTimeout(r, 0)) // keep the UI responsive
  }

  onProgress(95, 'Building PowerPoint file…')
  const out = (await pptx.write({ outputType: 'blob' })) as Blob
  onProgress(100, 'Done!')
  return new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  })
}
