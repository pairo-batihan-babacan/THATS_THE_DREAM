/**
 * Image processor — canvas-based, runs on the main thread.
 * Canvas operations are sub-second for typical images and drawing to a canvas
 * automatically strips all EXIF metadata.
 */

import { UserFacingError } from './validate'
export type ProgressFn = (pct: number, msg: string) => void

const MIME: Record<string, string> = {
  jpg:  'image/jpeg',
  jpeg: 'image/jpeg',
  png:  'image/png',
  webp: 'image/webp',
  bmp:  'image/bmp',
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload  = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new UserFacingError(`"${file.name}" could not be read as an image. It may be damaged or in a format your browser cannot open.`)) }
    img.src = url
  })
}

/**
 * Creates a canvas, or explains clearly why it can't be done. Browsers (especially phones)
 * refuse canvases above a device-specific number of pixels, which would otherwise surface as a
 * cryptic "Cannot read properties of null".
 */
function newCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const mp = Math.round((w * h) / 1e6)
  const tooBig = new UserFacingError(
    `This image is too large to process on your device (${w} × ${h} px, about ${mp} megapixels). ` +
    'Try resizing it first, or use a computer with more memory.',
  )
  if (!(w > 0 && h > 0) || w * h > 268_000_000) throw tooBig
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw tooBig
  return { canvas, ctx }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number, // 0–100
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image encoding failed'))),
      mimeType,
      quality / 100,
    ),
  )
}

/**
 * Browsers cannot encode BMP, so write it ourselves (24-bit, bottom-up, no compression).
 * Without this, choosing BMP silently produced a PNG.
 */
function canvasToBmp(canvas: HTMLCanvasElement): Blob {
  const w = canvas.width, h = canvas.height
  const src = canvas.getContext('2d')!.getImageData(0, 0, w, h).data
  const rowSize = Math.ceil((w * 3) / 4) * 4
  const dataSize = rowSize * h
  const buf = new ArrayBuffer(54 + dataSize)
  const v = new DataView(buf)
  v.setUint8(0, 0x42); v.setUint8(1, 0x4d)          // 'BM'
  v.setUint32(2, 54 + dataSize, true)
  v.setUint32(10, 54, true)                         // pixel data offset
  v.setUint32(14, 40, true)                         // DIB header size
  v.setInt32(18, w, true); v.setInt32(22, h, true)
  v.setUint16(26, 1, true); v.setUint16(28, 24, true)
  v.setUint32(34, dataSize, true)
  v.setInt32(38, 2835, true); v.setInt32(42, 2835, true)
  const out = new Uint8Array(buf)
  for (let y = 0; y < h; y++) {
    const rowStart = 54 + (h - 1 - y) * rowSize
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4, di = rowStart + x * 3
      out[di] = src[si + 2]; out[di + 1] = src[si + 1]; out[di + 2] = src[si]   // BGR
    }
  }
  return new Blob([buf], { type: 'image/bmp' })
}

// ─── 13. Compress Image ───────────────────────────────────────────────────────

export async function compressImage(
  file: File,
  quality: number,
  onProgress: ProgressFn,
): Promise<Blob> {
  onProgress(10, 'Loading image…')
  const img = await loadImage(file)

  onProgress(40, 'Applying compression…')
  const { canvas, ctx: cctx } = newCanvas(img.naturalWidth, img.naturalHeight)
  cctx.drawImage(img, 0, 0)

  onProgress(75, 'Encoding…')
  // Always encode as JPEG for maximum compression; fall back to PNG for transparency
  const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const blob = await canvasToBlob(canvas, mimeType, quality)
  onProgress(100, 'Done!')
  // Never return a result larger than the original
  return blob.size < file.size ? blob : file.slice(0, file.size, file.type)
}

// ─── 14. Resize Image ─────────────────────────────────────────────────────────

export async function resizeImage(
  file: File,
  targetWidth: number | null,
  targetHeight: number | null,
  onProgress: ProgressFn,
): Promise<Blob> {
  onProgress(10, 'Loading image…')
  const img = await loadImage(file)

  let w = targetWidth  ?? img.naturalWidth
  let h = targetHeight ?? img.naturalHeight

  // Maintain aspect ratio when only one dimension is given
  if (targetWidth && !targetHeight) {
    h = Math.round((img.naturalHeight / img.naturalWidth) * targetWidth)
  } else if (!targetWidth && targetHeight) {
    w = Math.round((img.naturalWidth / img.naturalHeight) * targetHeight)
  }

  if (w <= 0 || h <= 0) throw new UserFacingError('Invalid size: width and height must be positive numbers.')

  onProgress(40, `Resizing to ${w} × ${h} px…`)
  const { canvas, ctx } = newCanvas(w, h)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)

  onProgress(80, 'Encoding…')
  const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const blob = await canvasToBlob(canvas, mimeType, 92)
  onProgress(100, 'Done!')
  return blob
}

// ─── 15. Convert Image ────────────────────────────────────────────────────────

export async function convertImage(
  file: File,
  outputFormat: string,
  onProgress: ProgressFn,
): Promise<Blob> {
  onProgress(10, 'Loading image…')
  const img = await loadImage(file)

  onProgress(40, `Converting to ${outputFormat.toUpperCase()}…`)
  const { canvas, ctx } = newCanvas(img.naturalWidth, img.naturalHeight)

  // For JPEG output fill with white so transparent areas don't go black
  if (outputFormat === 'jpg' || outputFormat === 'jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(img, 0, 0)

  onProgress(75, 'Encoding…')
  const mime    = MIME[outputFormat] ?? 'image/jpeg'
  const quality = (mime === 'image/jpeg') ? 93 : 100
  const blob    = mime === 'image/bmp' ? canvasToBmp(canvas) : await canvasToBlob(canvas, mime, quality)
  if (blob.type !== mime) {
    throw new UserFacingError(`Your browser cannot create ${outputFormat.toUpperCase()} files. Choose JPG or PNG instead.`)
  }
  onProgress(100, 'Done!')
  return blob
}

// ─── 16. Strip EXIF ───────────────────────────────────────────────────────────
// Drawing to a canvas and re-encoding discards ALL EXIF/XMP/IPTC metadata.

export async function stripExif(file: File, onProgress: ProgressFn): Promise<Blob> {
  onProgress(10, 'Loading image…')
  const img = await loadImage(file)

  onProgress(50, 'Stripping metadata…')
  const { canvas, ctx: sctx } = newCanvas(img.naturalWidth, img.naturalHeight)
  sctx.drawImage(img, 0, 0)

  onProgress(80, 'Encoding clean image…')
  // Preserve the format where possible; TIFF → JPEG (canvas cannot encode TIFF)
  const srcMime  = file.type
  const outMime  = srcMime === 'image/png' ? 'image/png'
                 : srcMime === 'image/webp' ? 'image/webp'
                 : 'image/jpeg'
  const blob = await canvasToBlob(canvas, outMime, 95)
  onProgress(100, 'Done!')
  return blob
}
