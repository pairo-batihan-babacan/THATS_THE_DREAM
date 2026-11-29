import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: '/tools/convert-pdf',    destination: '/tools/pdf-converter',    permanent: true  },
      // Legacy / externally-linked routes that had no matching page
      { source: '/pdf',                  destination: '/tools/pdf',              permanent: true  },
      // Category shortcuts the old Jinja site served at the root, still linked
      // from the ported blog posts.
      { source: '/image',                destination: '/tools/image',            permanent: true  },
      { source: '/document',             destination: '/tools/document',         permanent: true  },
      // Tool slugs that differ between the two frontends.
      { source: '/tools/compress-image',     destination: '/tools/image-compress',    permanent: false },
      { source: '/tools/convert-image',      destination: '/tools/image-convert',     permanent: false },
      { source: '/tools/ocr',                destination: '/tools/ocr-image-to-text', permanent: false },
      { source: '/tools/pdf-to-images',      destination: '/tools/pdf-to-jpg',        permanent: false },
      { source: '/tools/strip-pdf-metadata', destination: '/tools/strip-metadata',    permanent: false },
      { source: '/tools/pdf-scanner',    destination: '/tools/pdf-ocr',          permanent: false },
      { source: '/tools/crop-pdf',       destination: '/tools',                  permanent: false },
      { source: '/tools/edit-pdf',       destination: '/tools',                  permanent: false },
      { source: '/tools/pdf-annotator',  destination: '/tools',                  permanent: false },
      { source: '/tools/pdf-reader',     destination: '/tools',                  permanent: false },
      { source: '/tools/image-cropper',  destination: '/tools/image-convert',    permanent: false },
      { source: '/tools/text-to-pdf',    destination: '/tools/markdown-to-pdf',  permanent: false },
    ]
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // qpdf-wasm / pptxgenjs reference Node built-ins that don't exist in the browser.
      config.resolve.fallback = { ...config.resolve.fallback, fs: false, path: false, process: false }
    }
    // pdfjs-dist optionally requires 'canvas' (Node.js native module) for
    // server-side rendering. In the browser / worker context we shim it with
    // an empty object so webpack doesn't throw "module not found".
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas:   path.resolve(__dirname, 'src/lib/canvas-shim.js'),
      encoding: false,
    }
    return config
  },
}

export default nextConfig
