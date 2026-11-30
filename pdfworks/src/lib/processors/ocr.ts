/**
 * OCR processor — Tesseract.js running entirely on the visitor's device.
 *
 * The OCR engine (worker + WebAssembly core) and the English language data are served from
 * this site's own /tesseract folder (see scripts/sync-assets.mjs), so nothing is downloaded from
 * a third party and nothing is cached in the browser afterwards. One worker handles a whole
 * document and is terminated when the job ends, whether it succeeds, fails or is cancelled.
 */
import { UserFacingError, validatePdfFile, assertNotEmpty, friendlyError } from './validate'

export type ProgressFn = (pct: number, msg: string) => void

type TesseractLogger = { status: string; progress: number }

async function createLocalWorker(logger: (m: TesseractLogger) => void) {
  const Tesseract = (await import('tesseract.js')).default
  const base = window.location.origin
  return Tesseract.createWorker('eng', 1, {
    workerPath: `${base}/tesseract/worker.min.js`,
    corePath: `${base}/tesseract/core`,
    langPath: `${base}/tesseract/lang`,
    gzip: true,
    cacheMethod: 'none', // keep nothing in the browser between runs
    logger,
  })
}

// Pages are rendered to at most this many pixels wide before recognition.
const OCR_MAX_WIDTH = 2400

// ─── 11. PDF OCR ─────────────────────────────────────────────────────────────

export async function ocrPdf(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(2, 'Checking your PDF…')
  await validatePdfFile(file)

  onProgress(4, 'Loading PDF renderer…')
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'

  const pdfDoc = await pdfjsLib.getDocument({ isEvalSupported: false, data: new Uint8Array(await file.arrayBuffer()) }).promise
  const numPages = pdfDoc.numPages

  let currentPage = 1
  let pageBasePct = 8
  const span = 88

  onProgress(6, 'Starting the OCR engine on your device…')
  const worker = await createLocalWorker((m) => {
    if (m.status === 'recognizing text') {
      onProgress(
        pageBasePct + (m.progress * span) / numPages,
        `Reading page ${currentPage} of ${numPages}: ${Math.round(m.progress * 100)}%`,
      )
    }
  })

  try {
    const pageTexts: string[] = []
    for (let i = 1; i <= numPages; i++) {
      currentPage = i
      pageBasePct = 8 + ((i - 1) / numPages) * span
      onProgress(pageBasePct, `Rendering page ${i} of ${numPages}…`)

      const page = await pdfDoc.getPage(i)
      const natural = page.getViewport({ scale: 1 })
      const scale = Math.min(2.0, OCR_MAX_WIDTH / natural.width) // higher scale = better OCR, capped for memory
      const viewport = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise
      page.cleanup()

      const result = await worker.recognize(canvas)
      pageTexts.push(`=== Page ${i} ===\n${result.data.text.trim()}`)

      // release the page bitmap right away
      canvas.width = 0
      canvas.height = 0

      // Yield between pages so the UI can update
      await new Promise<void>((r) => setTimeout(r, 0))
    }

    onProgress(97, 'Compiling text…')
    const blob = new Blob([pageTexts.join('\n\n')], { type: 'text/plain' })
    onProgress(100, 'Done!')
    return blob
  } finally {
    await worker.terminate().catch(() => {})
    pdfDoc.destroy()
  }
}

// ─── 12. OCR: Image to Text ──────────────────────────────────────────────────

export async function ocrImage(file: File, onProgress: ProgressFn): Promise<Blob> {
  assertNotEmpty(file)
  onProgress(5, 'Starting the OCR engine on your device…')

  const worker = await createLocalWorker((m) => {
    if (m.status === 'recognizing text') {
      onProgress(10 + m.progress * 85, `Reading text… ${Math.round(m.progress * 100)}%`)
    }
  })

  try {
    let result
    try {
      result = await worker.recognize(file)
    } catch (e) {
      throw new UserFacingError(friendlyError(e))
    }
    onProgress(97, 'Building text file…')
    const text = result.data.text
    if (!text.trim()) {
      throw new UserFacingError('No readable text was found in this image. Try a sharper, higher-contrast picture.')
    }
    const blob = new Blob([text], { type: 'text/plain' })
    onProgress(100, 'Done!')
    return blob
  } finally {
    await worker.terminate().catch(() => {})
  }
}
