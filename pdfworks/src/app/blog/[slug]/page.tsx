import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  blogPosts,
  formatDate,
  getPost,
  readBlogBody,
} from '@/lib/content'

type Params = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return blogPosts.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}

  const url = `https://pdfworks.io/blog/${post.slug}`
  return {
    title: post.title,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: 'article',
      publishedTime: post.date,
      ...(post.updated ? { modifiedTime: post.updated } : {}),
      url,
      siteName: 'PDFworks.io',
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
    },
    alternates: { canonical: url },
  }
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const body = readBlogBody(post.slug)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    description: post.description,
    author: { '@type': 'Organization', name: 'PDFworks' },
    publisher: {
      '@type': 'Organization',
      name: 'PDFworks',
      url: 'https://pdfworks.io',
    },
    mainEntityOfPage: `https://pdfworks.io/blog/${post.slug}`,
  }

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400"
      >
        <Link href="/" className="hover:text-purple-600 dark:hover:text-purple-400">
          Home
        </Link>
        <span aria-hidden="true">›</span>
        <Link href="/blog" className="hover:text-purple-600 dark:hover:text-purple-400">
          Blog
        </Link>
        <span aria-hidden="true">›</span>
        <span className="text-gray-700 dark:text-gray-300">{post.title}</span>
      </nav>

      <article className="mt-8">
        <header>
          <h1 className="font-display font-light text-4xl sm:text-5xl lg:text-6xl leading-[1.1] tracking-[-0.02em] text-gray-900 dark:text-gray-50">
            {post.title}
          </h1>
          <div className="mt-6 flex items-center gap-2 text-base text-gray-600 dark:text-gray-400">
            {post.updated ? (
              <span>Updated <time dateTime={post.updated}>{formatDate(post.updated)}</time></span>
            ) : (
              <time dateTime={post.date}>{formatDate(post.date)}</time>
            )}
            <span aria-hidden="true">·</span>
            <span>{post.readingTime}</span>
          </div>
        </header>

        <hr className="my-12 border-gray-300 dark:border-gray-700" />

        <div className="prose" dangerouslySetInnerHTML={{ __html: body }} />
      </article>

      <div className="mt-24 border-t border-gray-300 dark:border-gray-700 pt-8">
        <Link
          href="/blog"
          className="text-base font-semibold text-leaf dark:text-green-300 hover:underline"
        >
          ← All articles
        </Link>
      </div>
    </div>
  )
}
