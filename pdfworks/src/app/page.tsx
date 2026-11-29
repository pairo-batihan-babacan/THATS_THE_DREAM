'use client'

import React, { useState, useRef, useMemo, useEffect } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import {
  FileArchive,
  FilePlus,
  Scissors,
  FileOutput,
  PenLine,
  ArrowRight,
  LayoutGrid,
  Search,
  X,
} from 'lucide-react'
import { tools } from '@/lib/tools-registry'
import { totalToolCount } from '@/lib/tool-categories'
import { ToolIcon } from '@/components/ToolIcon'

// Below-fold sections are code-split into a separate bundle
const BelowFold = dynamic(() => import('./BelowFold'), {
  ssr: false,
  loading: () => <div className="min-h-[200vh]" aria-hidden />,
})

const QUICK_TOOLS: { label: string; href: string; Icon: LucideIcon }[] = [
  { label: 'Compress', href: '/tools/compress-pdf', Icon: FileArchive },
  { label: 'Merge',    href: '/tools/merge-pdf',    Icon: FilePlus    },
  { label: 'Convert',  href: '/tools/pdf-converter', Icon: FileOutput  },
  { label: 'Split',    href: '/tools/split-pdf',    Icon: Scissors    },
  { label: 'Sign',     href: '/tools/sign-pdf',     Icon: PenLine     },
]

const FACTS: [string, string][] = [
  ['Private', 'Files are read by your browser and go nowhere else.'],
  ['Free', 'No account, no paid tier, no watermark.'],
  [`${totalToolCount} tools`, 'PDF, conversion, image and document utilities.'],
]

// ─────────────────────────────────────────────────────────────────────────────
// HERO
// ─────────────────────────────────────────────────────────────────────────────

function HeroSection() {
  const router      = useRouter()
  const [query, setQuery]       = useState('')
  const [open, setOpen]         = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const inputRef    = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return tools
      .filter(t => !t.comingSoon && (
        t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      ))
      .slice(0, 6)
  }, [query])

  const showDropdown = open && results.length > 0

  useEffect(() => {
    const handler = (e: PointerEvent) => {
      if (
        !inputRef.current?.contains(e.target as Node) &&
        !dropdownRef.current?.contains(e.target as Node)
      ) setOpen(false)
    }
    document.addEventListener('pointerdown', handler)
    return () => document.removeEventListener('pointerdown', handler)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (showDropdown) setActiveIdx(i => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx(i => Math.max(i - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeIdx >= 0 && results[activeIdx]) {
        router.push(results[activeIdx].route)
        setOpen(false)
      } else if (query.trim()) {
        router.push(`/tools?q=${encodeURIComponent(query.trim())}`)
        setOpen(false)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <section
      data-section="hero"
      className="relative bg-paper dark:bg-gray-950 px-6 lg:px-20 pt-20 pb-24 lg:pt-32 lg:pb-40"
    >
      <div className="max-w-[1280px] mx-auto text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' as const }}
          className="text-base font-medium tracking-wide text-leaf dark:text-green-300 mb-8 lg:mb-10"
        >
          Free PDF tools that run on your device
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: 'easeOut' as const }}
          className="font-display font-light text-[3.5rem] sm:text-7xl lg:text-[7rem] leading-[1.02] tracking-[-0.03em] text-gray-900 dark:text-gray-50 max-w-4xl mx-auto mb-10 lg:mb-12"
        >
          Handle your PDFs <em className="text-leaf dark:text-green-300">quietly.</em>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16, ease: 'easeOut' as const }}
          className="text-xl lg:text-2xl leading-9 lg:leading-10 text-gray-700 dark:text-gray-300 max-w-2xl mx-auto mb-16 lg:mb-20"
        >
          Compress, merge, split and edit without uploading anything. Your files stay in this tab,
          and nobody else gets to see them.
        </motion.p>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.24, ease: 'easeOut' as const }}
          className="relative max-w-2xl mx-auto mb-12"
        >
          <div className="relative">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-forest dark:text-mint pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              autoComplete="off"
              aria-label="Search tools"
              placeholder={`Search ${totalToolCount} tools…`}
              value={query}
              onChange={e => { setQuery(e.target.value); setActiveIdx(-1); setOpen(true) }}
              onFocus={() => setOpen(true)}
              onKeyDown={handleKeyDown}
              className="w-full h-16 pl-14 pr-14 rounded-full bg-sage dark:bg-gray-900 text-gray-900 dark:text-gray-50 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-leaf text-base"
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); setActiveIdx(-1); inputRef.current?.focus() }}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full text-gray-500 hover:text-gray-900 dark:hover:text-gray-100"
                aria-label="Clear search"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {showDropdown && (
            <div
              ref={dropdownRef}
              className="absolute top-full left-0 right-0 mt-3 bg-paper dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-3xl shadow-xl overflow-hidden z-50 text-left"
            >
              {results.map((tool, i) => (
                <Link
                  key={tool.id}
                  href={tool.route}
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => setActiveIdx(i)}
                  className={`flex items-center gap-4 px-6 py-4 transition-colors ${
                    i === activeIdx ? 'bg-sage dark:bg-gray-800' : 'hover:bg-sage dark:hover:bg-gray-800'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-mint text-forest flex items-center justify-center flex-shrink-0">
                    <ToolIcon name={tool.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-base text-gray-900 dark:text-gray-50 truncate">{tool.name}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 truncate">{tool.description}</div>
                  </div>
                </Link>
              ))}
              <Link
                href={`/tools?q=${encodeURIComponent(query.trim())}`}
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 px-6 py-4 text-sm font-semibold text-leaf dark:text-green-300 border-t border-gray-300 dark:border-gray-700 hover:bg-sage dark:hover:bg-gray-800"
              >
                See all results
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </motion.div>

        {/* Quick links */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-3"
        >
          {QUICK_TOOLS.map(({ label, href, Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full text-base font-medium bg-mint text-forest hover:bg-forest hover:text-gray-50 dark:bg-gray-800 dark:text-mint dark:hover:bg-mint dark:hover:text-gray-950 transition-colors"
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </motion.div>

        {/* Facts */}
        <dl className="grid sm:grid-cols-3 gap-12 max-w-4xl mx-auto mt-24 lg:mt-32 text-left">
          {FACTS.map(([t, d]) => (
            <div key={t}>
              <dt className="font-display text-3xl text-forest dark:text-mint">{t}</dt>
              <dd className="mt-2 text-base leading-6 text-gray-700 dark:text-gray-400">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// STICKY BROWSE BAR (mobile / tablet only — hidden on lg+)
// Appears only after the hero section has fully scrolled out of the viewport.
// ─────────────────────────────────────────────────────────────────────────────

function StickyBrowseBar() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const check = () => {
      const hero = document.querySelector<HTMLElement>('[data-section="hero"]')
      if (!hero) return
      setVisible(hero.getBoundingClientRect().bottom <= 0)
    }

    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="sticky-browse-bar"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="fixed bottom-0 left-0 right-0 z-40 lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="mx-4 mb-4">
            <Link
              href="/tools"
              className="flex items-center justify-center gap-2 w-full h-14 rounded-full text-base font-semibold text-gray-50 dark:text-gray-950 shadow-lg bg-forest dark:bg-mint hover:bg-leaf transition-colors"
            >
              <LayoutGrid className="w-4 h-4" />
              Browse All Tools
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      <HeroSection />
      {/* pb-20 reserves space for the fixed sticky bar on mobile/tablet */}
      <div className="pb-20 lg:pb-0">
        <BelowFold />
      </div>
      <StickyBrowseBar />
    </>
  )
}
