/**
 * The one place the PDF engine (pdf.js) is loaded.
 *
 * It uses pdf.js's "legacy" build, which supports older browsers (older Safari, Android
 * WebView) that the default build does not. The matching worker file is copied into /public by
 * scripts/sync-assets.mjs, so nothing is fetched from a CDN.
 */
export async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  return pdfjs
}
