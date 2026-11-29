import type { Metadata } from 'next'
import { readFaq } from '@/lib/content'

export const metadata: Metadata = {
  title: 'FAQ — Frequently Asked Questions',
  description:
    'Answers to the most common questions about PDFworks: file privacy, deletion policy, supported formats, PDF passwords, and pricing.',
  openGraph: {
    title: 'PDFworks FAQ — Frequently Asked Questions',
    description:
      'File privacy, deletion policy, supported formats, PDF passwords, and pricing — answered.',
    type: 'website',
    url: 'https://pdfworks.io/faq',
    siteName: 'PDFworks.io',
  },
  alternates: { canonical: 'https://pdfworks.io/faq' },
}

/** Schema.org wants the answer as text, and the stored answers are HTML. */
function toText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function FaqPage() {
  const categories = readFaq()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: categories.flatMap((c) =>
      c.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: toText(item.a) },
      })),
    ),
  }

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="mb-16">
        <h1 className="font-display font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50">
          Frequently Asked Questions
        </h1>
        <p className="mt-6 text-xl leading-9 text-gray-700 dark:text-gray-400">
          Everything about privacy, file limits, formats, and how the tools work.
        </p>
      </header>

      <div className="space-y-16">
        {categories.map((cat) => (
          <section key={cat.category}>
            <h2 className="text-base font-medium tracking-wide text-leaf dark:text-green-300 mb-4">
              {cat.category}
            </h2>
            <div className="divide-y divide-gray-300 dark:divide-gray-700 border-y border-gray-300 dark:border-gray-700">
              {cat.items.map((item) => (
                <details key={item.q} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-5 text-left font-display text-2xl leading-snug text-gray-900 dark:text-gray-50 marker:content-none">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="mt-2 shrink-0 text-xs text-leaf transition-transform duration-200 group-open:rotate-180"
                    >
                      ▼
                    </span>
                  </summary>
                  <div
                    className="prose pb-4"
                    dangerouslySetInnerHTML={{ __html: item.a }}
                  />
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
