import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail } from 'lucide-react'
import { SUPPORT_EMAIL } from '@/lib/site'
import CopyEmail from './CopyEmail'

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Questions, bug reports or feedback about PDFworks? Email us and we will get back to you.',
  openGraph: {
    title: 'Contact PDFworks.io',
    description: 'Questions, bug reports or feedback about PDFworks? Email us.',
    type: 'website',
    url: 'https://pdfworks.io/contact',
    siteName: 'PDFworks.io',
  },
  alternates: { canonical: 'https://pdfworks.io/contact' },
}

const INCLUDE = [
  'Which tool you were using',
  'What you expected, and what happened instead',
  'The type and rough size of the file (for example "PDF, 12 MB, 40 pages")',
  'Your browser and device (for example "Safari on an iPhone")',
]

export default function ContactPage() {
  return (
    <div className="bg-paper dark:bg-gray-950 min-h-screen">
      <div className="max-w-3xl mx-auto px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400"
        >
          <Link href="/" className="hover:text-leaf dark:hover:text-green-300">Home</Link>
          <span aria-hidden="true">›</span>
          <span className="text-gray-800 dark:text-gray-300">Contact</span>
        </nav>

        <h1 className="mt-8 font-display font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50">
          Write to us.
        </h1>
        <p className="mt-6 text-xl leading-9 text-gray-700 dark:text-gray-400">
          One address for everything: questions, bug reports, feedback, privacy requests or anything else.
        </p>

        {/* The address */}
        <div className="mt-12 rounded-[32px] bg-sage dark:bg-gray-900 p-8 sm:p-10">
          <p className="text-base font-medium tracking-wide text-leaf dark:text-green-300 mb-3">Email</p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-display text-3xl sm:text-5xl text-gray-900 dark:text-gray-50 break-all hover:text-leaf dark:hover:text-green-300 transition-colors"
          >
            {SUPPORT_EMAIL}
          </a>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-forest dark:bg-mint text-gray-50 dark:text-gray-950 font-semibold text-base hover:bg-leaf dark:hover:bg-green-300 transition-colors"
            >
              <Mail className="w-4 h-4" />
              Open in your mail app
            </a>
            <CopyEmail email={SUPPORT_EMAIL} />
          </div>
        </div>

        {/* What helps */}
        <h2 className="mt-16 font-display text-3xl text-gray-900 dark:text-gray-50">If something went wrong, include</h2>
        <ul className="mt-6 space-y-3">
          {INCLUDE.map((item) => (
            <li key={item} className="flex gap-3 text-lg leading-8 text-gray-700 dark:text-gray-300">
              <span aria-hidden="true" className="mt-3 w-2 h-2 rounded-full bg-leaf dark:bg-green-300 flex-shrink-0" />
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-base leading-7 text-gray-700 dark:text-gray-400">
          Please do not attach your documents. Your files never reach us when you use the tools, and a
          description is almost always enough.
        </p>

        <h2 className="mt-16 font-display text-3xl text-gray-900 dark:text-gray-50">Before you write</h2>
        <p className="mt-4 text-lg leading-8 text-gray-700 dark:text-gray-300">
          Many questions are already answered in the{' '}
          <Link href="/faq" className="text-leaf dark:text-green-300 font-semibold underline underline-offset-4 hover:no-underline">
            FAQ
          </Link>
          , including supported formats, how privacy works and what each tool can and cannot do.
        </p>

        <h2 className="mt-16 font-display text-3xl text-gray-900 dark:text-gray-50">What we cannot help with</h2>
        <ul className="mt-6 space-y-3 text-lg leading-8 text-gray-700 dark:text-gray-300">
          <li className="flex gap-3">
            <span aria-hidden="true" className="mt-3 w-2 h-2 rounded-full bg-leaf dark:bg-green-300 flex-shrink-0" />
            Opening or recovering files that belong to someone else, or whose password you have lost.
          </li>
          <li className="flex gap-3">
            <span aria-hidden="true" className="mt-3 w-2 h-2 rounded-full bg-leaf dark:bg-green-300 flex-shrink-0" />
            Legal advice about copyright or data protection.
          </li>
        </ul>

        <p className="mt-16 text-base leading-7 text-gray-600 dark:text-gray-400">
          We read every message and reply as soon as we can.
        </p>
      </div>
    </div>
  )
}
