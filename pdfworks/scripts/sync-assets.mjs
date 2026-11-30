// Copies the third-party runtime files the tools need into /public so the site serves
// them itself. Nothing is fetched from a CDN at run time, so file processing works
// entirely on the visitor's device. Runs automatically before `dev` and `build`.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const nm = (p) => resolve(root, 'node_modules', p)
const pub = (p) => resolve(root, 'public', p)

const files = [
  // PDF rendering worker (must match the installed pdfjs-dist version)
  ['pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'pdf.worker.min.mjs'],
  // OCR engine: worker, WebAssembly core variants (LSTM) and English language data
  ['tesseract.js/dist/worker.min.js', 'tesseract/worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract/core/tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract/core/tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract/core/tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'tesseract/lang/eng.traineddata.gz'],
]

let missing = 0
for (const [from, to] of files) {
  const src = nm(from)
  if (!existsSync(src)) { console.error(`sync-assets: missing ${from}`); missing++; continue }
  mkdirSync(dirname(pub(to)), { recursive: true })
  copyFileSync(src, pub(to))
}
if (missing) process.exit(1)
console.log(`sync-assets: copied ${files.length} files to public/`)
