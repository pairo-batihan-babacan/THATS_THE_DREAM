import type { Metadata } from 'next'
import { totalToolCount } from '@/lib/tool-categories'

export const metadata: Metadata = {
  // absolute + template: this page keeps its own title, while tool pages below
  // still get the " | PDFworks.io" suffix (a plain string here would drop it).
  title: { absolute: 'All Tools — PDFworks.io', template: '%s | PDFworks.io' },
  description:
    `Browse all ${totalToolCount} free tools on PDFworks: compress, merge, split, convert, OCR, resize, and more — for PDFs, images, and documents. No account required.`,
  openGraph: {
    title: 'All Tools — PDFworks.io',
    description:
      `${totalToolCount} free file tools. No sign-up. No watermarks. No limits. PDFs, images, and documents — all in one place.`,
    type: 'website',
    url: 'https://pdfworks.io/tools',
    siteName: 'PDFworks.io',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'PDFworks.io Tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'All Tools — PDFworks.io',
    description:
      `${totalToolCount} free file tools. No sign-up. No watermarks. No limits. PDFs, images, and documents — all in one place.`,
    site: '@pdfworksio',
    images: ['/og-image.png'],
  },
  alternates: { canonical: 'https://pdfworks.io/tools' },
}

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
