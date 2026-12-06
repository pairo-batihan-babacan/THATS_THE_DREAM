import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: { absolute: 'Privacy Policy — PDFworks.io' },
  description:
    'PDFworks.io collects no personal data. Files are processed entirely in your browser and never uploaded, and nothing is ever tracked or sold. Read our full privacy policy.',
  alternates: { canonical: 'https://pdfworks.io/privacy' },
  openGraph: {
    title: 'Privacy Policy — PDFworks.io',
    description:
      'No personal data collected. Files never leave your device. Nothing tracked, nothing sold.',
    url: 'https://pdfworks.io/privacy',
    type: 'website',
    siteName: 'PDFworks.io',
  },
  twitter: {
    card: 'summary',
    title: 'Privacy Policy — PDFworks.io',
    description: 'No personal data collected. Files never leave your device.',
    site: '@pdfworksio',
  },
}

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
