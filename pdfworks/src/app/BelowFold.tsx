'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { categories, totalToolCount } from '@/lib/tool-categories'
import { getToolById } from '@/lib/tools-registry'

const POPULAR_IDS = [
  'compress-pdf',
  'merge-pdf',
  'split-pdf',
  'pdf-to-word',
  'word-to-pdf',
  'pdf-to-jpg',
  'rotate-pdf',
  'ocr-image-to-text',
]

const STEPS = [
  { n: '1', title: 'Open a file', body: 'Drop it on the page. Your browser reads it and nothing is sent anywhere.' },
  { n: '2', title: 'Choose a tool', body: 'Each tool runs locally, so there is no queue and no waiting on a server.' },
  { n: '3', title: 'Save the result', body: 'Download the finished file. Close the tab and nothing is left behind.' },
]

const SECTION = 'max-w-[1280px] mx-auto px-6 lg:px-20'
const EYEBROW = 'text-base font-medium tracking-wide text-leaf dark:text-green-300'
const H2 = 'font-display font-light text-4xl sm:text-5xl lg:text-6xl leading-[1.12] text-gray-900 dark:text-gray-50'

function Arrow() {
  return (
    <span className="w-14 h-14 rounded-full border border-gray-900/70 dark:border-gray-200/60 flex items-center justify-center flex-shrink-0 text-gray-900 dark:text-gray-100 group-hover:bg-forest group-hover:text-gray-50 group-hover:border-forest dark:group-hover:bg-mint dark:group-hover:text-gray-950 dark:group-hover:border-mint transition-colors">
      <ArrowRight className="w-6 h-6" />
    </span>
  )
}

function PopularSection() {
  const popular = POPULAR_IDS.map((id) => getToolById(id)).filter(
    (t): t is NonNullable<typeof t> => !!t && !t.comingSoon,
  )
  return (
    <section className="py-24 lg:py-40">
      <div className={`${SECTION} grid lg:grid-cols-12 gap-16 lg:gap-24 items-start`}>
        <div className="lg:col-span-4 lg:sticky lg:top-32">
          <p className={`${EYEBROW} mb-6`}>The essentials</p>
          <h2 className={`${H2} mb-8`}>The jobs people come for.</h2>
          <Link
            href="/tools"
            className="inline-flex items-center h-12 px-8 rounded-full border-2 border-forest dark:border-mint text-forest dark:text-mint font-semibold text-base hover:bg-forest hover:text-gray-50 dark:hover:bg-mint dark:hover:text-gray-950 transition-colors"
          >
            See all {totalToolCount} tools
          </Link>
        </div>
        <ul className="lg:col-span-8">
          {popular.map((tool) => (
            <li key={tool.id} className="border-t border-gray-300 dark:border-gray-700 last:border-b">
              <Link
                href={tool.route}
                className="group grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_1fr_auto] items-center gap-6 sm:gap-8 min-h-[104px] sm:min-h-[128px] px-2 sm:px-6 py-6 hover:bg-sage dark:hover:bg-gray-900 transition-colors"
              >
                <span className="font-display text-3xl leading-tight text-gray-900 dark:text-gray-50">{tool.name}</span>
                <span className="hidden sm:block text-base leading-6 text-gray-700 dark:text-gray-400">{tool.description}</span>
                <Arrow />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function CategoriesSection() {
  return (
    <section className="py-24 lg:py-40 bg-sage dark:bg-gray-900">
      <div className={SECTION}>
        <p className={`${EYEBROW} mb-6`}>Browse by kind</p>
        <h2 className={`${H2} mb-16 lg:mb-24 max-w-3xl`}>Everything lives in four places.</h2>
        <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              className="group flex flex-col justify-between gap-16 min-h-[300px] rounded-[32px] p-8 sm:p-10 bg-paper dark:bg-gray-950 hover:bg-mint dark:hover:bg-gray-800 transition-colors"
            >
              <span className="text-sm font-semibold tracking-wide text-leaf dark:text-green-300">
                {cat.toolCount} tools
              </span>
              <span className="flex items-end justify-between gap-6">
                <span>
                  <span className="block font-display text-4xl leading-tight text-gray-900 dark:text-gray-50 mb-3">{cat.name}</span>
                  <span className="block text-base leading-7 text-gray-700 dark:text-gray-400 max-w-md">{cat.description}</span>
                </span>
                <Arrow />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function StatementSection() {
  return (
    <section className="bg-forest dark:bg-gray-900 text-gray-50">
      <div className={`${SECTION} py-32 lg:py-48 text-center`}>
        <p className="font-display font-light text-4xl sm:text-5xl lg:text-7xl leading-[1.2] max-w-5xl mx-auto">
          There is no server waiting for your files,{' '}
          <em className="text-mint">so nothing can be kept.</em>
        </p>
      </div>
    </section>
  )
}

function HowItWorksSection() {
  return (
    <section className="py-24 lg:py-40">
      <div className={SECTION}>
        <p className={`${EYEBROW} text-center mb-6`}>How it works</p>
        <h2 className={`${H2} text-center mb-16 lg:mb-24`}>Three steps, no sign-up.</h2>
        <div className="grid md:grid-cols-3 gap-16 lg:gap-24">
          {STEPS.map((s) => (
            <div key={s.n}>
              <div className="w-14 h-14 rounded-full bg-mint text-forest flex items-center justify-center font-display text-3xl mb-8">
                {s.n}
              </div>
              <h3 className="font-display text-3xl leading-tight text-gray-900 dark:text-gray-50 mb-4">{s.title}</h3>
              <p className="text-lg leading-8 text-gray-700 dark:text-gray-400">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function SupportSection() {
  return (
    <section className="pb-24 lg:pb-40">
      <div className={`${SECTION} max-w-3xl text-center`}>
        <p className="text-lg leading-8 text-gray-700 dark:text-gray-400">
          PDFworks has no premium tier and never will. We cover the costs with minimal, unobtrusive
          advertising, and nothing on this site ever touches your files.{' '}
          <Link href="/about" className="text-leaf dark:text-green-300 font-semibold underline underline-offset-4 hover:no-underline">
            More about us
          </Link>
        </p>
      </div>
    </section>
  )
}

export default function BelowFold() {
  return (
    <>
      <PopularSection />
      <CategoriesSection />
      <StatementSection />
      <HowItWorksSection />
      <SupportSection />
    </>
  )
}
