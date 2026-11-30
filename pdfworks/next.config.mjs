import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
// Basic hardening headers, sent with every response.
//  - X-Frame-Options: other websites cannot put PDFworks inside a frame (clickjacking).
//  - X-Content-Type-Options: browsers must trust the declared file type, not guess it.
//  - Referrer-Policy: other sites only learn the domain, never which tool page you came from.
//  - Permissions-Policy: the page cannot ask for the camera, microphone, location and the like,
//    which no tool here needs, so a rogue script could not either.
// A Content-Security-Policy is deliberately not set yet: the Google ad scripts need a long
// allow-list, and a strict policy is best decided together with whether tool pages carry ads.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()',
  },
]

const nextConfig = {
  poweredByHeader: false, // do not advertise the framework in every response
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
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
