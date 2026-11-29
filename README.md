# PDFworks

Free, privacy-first file tools. 36 tools for PDFs, images and documents — **every one runs
entirely in the visitor's browser** (JavaScript + WebAssembly). No uploads, no accounts, no backend.

The app lives in [`pdfworks/`](pdfworks) (Next.js 14).

```bash
cd pdfworks
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Deploying to Vercel

1. Import the repo in Vercel.
2. **Settings -> General -> Root Directory = `pdfworks`** (the repo root has no `package.json`).
3. Framework preset: Next.js (auto-detected). No environment variables are required.

See [`pdfworks/README.md`](pdfworks/README.md) for the full tool list and architecture.
