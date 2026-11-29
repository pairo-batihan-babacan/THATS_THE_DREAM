import type { Metadata } from 'next'
import Link from 'next/link'
import { readHtml } from '@/lib/content'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'PDFworks Terms of Service. Read our terms before using our free online PDF and file conversion tools.',
  openGraph: {
    title: 'Terms of Service — PDFworks.io',
    description:
      'The terms that apply when you use the PDFworks file tools.',
    type: 'website',
    url: 'https://pdfworks.io/terms',
    siteName: 'PDFworks.io',
  },
  alternates: { canonical: 'https://pdfworks.io/terms' },
}

export default function TermsPage() {
  const body = readHtml('terms')

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400"
      >
        <Link href="/" className="hover:text-purple-600 dark:hover:text-purple-400">
          Home
        </Link>
        <span aria-hidden="true">›</span>
        <span className="text-gray-700 dark:text-gray-300">Terms of Service</span>
      </nav>

      <h1 className="mt-8 font-display font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50">
        Terms of Service
      </h1>

      <hr className="my-12 border-gray-300 dark:border-gray-700" />

      <div className="prose" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  )
}
