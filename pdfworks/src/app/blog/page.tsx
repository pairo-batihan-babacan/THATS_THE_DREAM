import type { Metadata } from 'next'
import Link from 'next/link'
import { blogPosts, formatDate } from '@/lib/content'

export const metadata: Metadata = {
  title: 'Blog — PDF Tips, Guides & Tutorials',
  description:
    'The PDFworks blog: practical guides on PDF compression, conversion, security, accessibility, and more. Expert tips to get the most from your documents.',
  openGraph: {
    title: 'PDFworks Blog — PDF Tips, Guides & Tutorials',
    description:
      'Practical guides on PDF compression, conversion, security, and more.',
    type: 'website',
    url: 'https://pdfworks.io/blog',
    siteName: 'PDFworks.io',
  },
  alternates: { canonical: 'https://pdfworks.io/blog' },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: 'PDFworks Blog',
  url: 'https://pdfworks.io/blog',
  description:
    'Guides, tips, and tutorials on PDF tools, file conversion, and document management.',
}

export default function BlogIndexPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-20 py-16 sm:py-24 lg:py-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="mb-16 lg:mb-24">
        <h1 className="font-display font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50">
          PDFworks Blog
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-9 text-gray-700 dark:text-gray-400">
          Practical guides on PDF compression, conversion, security, and more —
          written to help you get the most from your documents.
        </p>
      </header>

      <div className="grid gap-6 lg:gap-8 sm:grid-cols-2">
        {blogPosts.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group flex flex-col rounded-[28px] bg-sage dark:bg-gray-900 p-8 lg:p-10 min-h-[280px] transition-colors hover:bg-mint dark:hover:bg-gray-800"
          >
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              <span aria-hidden="true">·</span>
              <span>{post.readingTime}</span>
            </div>
            <h2 className="mt-4 font-display text-3xl leading-tight text-gray-900 dark:text-gray-50">
              {post.title}
            </h2>
            <p className="mt-4 flex-1 text-base leading-7 text-gray-700 dark:text-gray-400">
              {post.description}
            </p>
            <span className="mt-8 text-base font-semibold text-leaf dark:text-green-300">
              Read article →
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
