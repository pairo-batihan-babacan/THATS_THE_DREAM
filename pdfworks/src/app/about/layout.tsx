import type { Metadata } from 'next'
import { totalToolCount } from '@/lib/tool-categories'

export const metadata: Metadata = {
  title: { absolute: 'About PDFworks.io — Free, Private, No Accounts. Ever.' },
  description:
    `PDFworks is a fully free, privacy-first file tool suite. No accounts, no upsells, and your files never leave your device — just ${totalToolCount} tools for PDFs, images, and documents. Learn who built it and why.`,
  openGraph: {
    title: 'About PDFworks.io — Free, Private, No Accounts. Ever.',
    description:
      `No sign-up. No premium tier. Files never uploaded. PDFworks gives you ${totalToolCount} powerful file tools completely free, with every file processed privately in your browser.`,
    type: 'website',
    url: 'https://pdfworks.io/about',
    siteName: 'PDFworks.io',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'PDFworks.io' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About PDFworks.io — Free, Private, No Accounts. Ever.',
    description:
      `No sign-up. No premium tier. Files never uploaded. PDFworks gives you ${totalToolCount} powerful file tools completely free, with every file processed privately in your browser.`,
    site: '@pdfworksio',
    images: ['/og-image.png'],
  },
  alternates: { canonical: 'https://pdfworks.io/about' },
}

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
