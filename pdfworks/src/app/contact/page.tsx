import type { Metadata } from 'next'
import Link from 'next/link'
import { readContactCards, readHtml } from '@/lib/content'

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    "Get in touch with the PDFworks team. We're here to help with questions, bug reports, feature requests, and business enquiries.",
  openGraph: {
    title: 'Contact PDFworks.io',
    description:
      'Support, bug reports, business enquiries, and privacy requests.',
    type: 'website',
    url: 'https://pdfworks.io/contact',
    siteName: 'PDFworks.io',
  },
  alternates: { canonical: 'https://pdfworks.io/contact' },
}

export default function ContactPage() {
  const cards = readContactCards()
  const body = readHtml('contact')

  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400"
      >
        <Link href="/" className="hover:text-purple-600 dark:hover:text-purple-400">
          Home
        </Link>
        <span aria-hidden="true">›</span>
        <span className="text-gray-700 dark:text-gray-300">Contact</span>
      </nav>

      <h1 className="mt-8 font-display font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50">
        Contact Us
      </h1>
      <p className="mt-6 text-xl leading-9 text-gray-700 dark:text-gray-400">
        Pick the address that fits — it reaches the right person faster.
      </p>

      <div className="mt-16 grid gap-6 sm:grid-cols-2">
        {cards.map((card) => (
          <div
            key={card.email}
            className="rounded-[24px] bg-sage dark:bg-gray-900 p-8"
          >
            <h2 className="font-display text-2xl text-gray-900 dark:text-gray-50">
              {card.title}
            </h2>
            <p className="mt-3 text-base leading-7 text-gray-700 dark:text-gray-400">
              {card.note}
            </p>
            <a
              href={`mailto:${card.email}`}
              className="mt-5 inline-block text-base font-semibold text-leaf dark:text-green-300 hover:underline break-all"
            >
              {card.email}
            </a>
          </div>
        ))}
      </div>

      <hr className="my-16 border-gray-300 dark:border-gray-700" />

      <div className="prose" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  )
}
