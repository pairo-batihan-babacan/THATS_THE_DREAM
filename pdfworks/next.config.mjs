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

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  agentRules: false, // do not generate an AGENTS.md file in the project // do not advertise the framework in every response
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
  // Turbopack (the default bundler since Next 16).
  //  - 'canvas': pdf.js optionally requires this Node-only module; in the browser it is an empty stub.
  //  - fs / path / process: qpdf-wasm and pptxgenjs mention Node built-ins that do not exist in the browser.
  turbopack: {
    resolveAlias: {
      canvas: './src/lib/canvas-shim.js',
      fs: { browser: './src/lib/canvas-shim.js' },
      path: { browser: './src/lib/canvas-shim.js' },
      process: { browser: './src/lib/canvas-shim.js' },
    },
  },
}

export default nextConfig
