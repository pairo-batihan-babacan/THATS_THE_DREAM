'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, SlidersHorizontal } from 'lucide-react'
import { categories, totalToolCount } from '@/lib/tool-categories'
import { tools } from '@/lib/tools-registry'
import { ToolIcon } from '@/components/ToolIcon'

// ─── Tool card ───────────────────────────────────────────────────────────────

function ToolCard({ tool }: { tool: (typeof tools)[number] }) {
  return (
    <Link
      href={tool.comingSoon ? '#' : tool.route}
      className={`block h-full group ${tool.comingSoon ? 'cursor-default' : 'cursor-pointer'}`}
      onClick={tool.comingSoon ? (e) => e.preventDefault() : undefined}
    >
      <div
        className={`h-full rounded-[28px] p-7 flex flex-col justify-between gap-10 min-h-[216px] transition-colors duration-200 ${
          tool.comingSoon
            ? 'bg-sage/60 dark:bg-gray-900/60 opacity-60'
            : 'bg-sage dark:bg-gray-900 group-hover:bg-mint dark:group-hover:bg-gray-800'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="w-12 h-12 rounded-full bg-mint dark:bg-gray-800 text-forest dark:text-mint group-hover:bg-forest group-hover:text-gray-50 dark:group-hover:bg-mint dark:group-hover:text-gray-950 flex items-center justify-center flex-shrink-0 transition-colors">
            <ToolIcon name={tool.icon} className="w-5 h-5" />
          </div>
          {tool.comingSoon && (
            <span className="flex-shrink-0 text-xs font-semibold px-3 py-1 rounded-full bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
              Soon
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-display text-2xl leading-tight text-gray-900 dark:text-gray-50">{tool.name}</h3>
          <p className="text-sm leading-6 text-gray-700 dark:text-gray-400 line-clamp-2 min-h-[3rem]">{tool.description}</p>
        </div>
      </div>
    </Link>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AllToolsPage() {
  const [query, setQuery]         = useState('')
  const [activeCat, setActiveCat] = useState('all')

  // Pre-select category / query from URL params (e.g. links from homepage/navbar)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const cat = params.get('cat')
    const q   = params.get('q')
    if (cat && categories.some((c) => c.id === cat)) setActiveCat(cat)
    if (q) setQuery(q)
  }, [])

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tools.filter((t) => {
      const matchesCat = activeCat === 'all' || t.category === activeCat
      const matchesQ =
        !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      return matchesCat && matchesQ
    })
  }, [query, activeCat])

  const availableCount  = filteredTools.filter((t) => !t.comingSoon).length
  const comingSoonCount = filteredTools.filter((t) => t.comingSoon).length

  return (
    <div className="min-h-screen bg-paper dark:bg-gray-950">
      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div className="max-w-[1280px] mx-auto px-6 lg:px-20 pt-16 lg:pt-24 pb-12 lg:pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-base font-medium tracking-wide text-leaf dark:text-green-300 mb-6">
            {totalToolCount} tools · 100% free
          </p>
          <h1 className="font-display font-light text-6xl sm:text-7xl lg:text-8xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50 mb-8">
            What would you like to do?
          </h1>
          <p className="text-xl leading-9 text-gray-700 dark:text-gray-400 max-w-xl">
            Everything you need for PDFs, images and documents. Free, no account, and your files
            never leave your device.
          </p>
        </motion.div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 lg:px-20 pb-24 lg:pb-40">

        {/* ── Search bar ─────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="relative mb-8 max-w-xl"
        >
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-forest dark:text-mint pointer-events-none" />
          <input
            type="text"
            inputMode="search"
            autoComplete="off"
            placeholder={`Search ${totalToolCount} tools by name or description…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search tools" className="w-full h-14 pl-14 pr-14 bg-sage dark:bg-gray-900 rounded-full text-gray-900 dark:text-gray-50 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-leaf text-base"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </motion.div>

        {/* ── Category filter pills ───────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.18 }}
          className="relative mb-12"
        >
        {/* Right-edge fade hint — indicates more pills to scroll to on mobile */}
        <div className="pointer-events-none absolute right-0 inset-y-0 w-12 bg-gradient-to-l from-paper dark:from-gray-950 to-transparent z-10 lg:hidden" />
        <div
          className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 lg:mx-0 lg:px-0 scrollbar-hide"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* "All" pill */}
          <button
            onClick={() => setActiveCat('all')}
            className={`flex-shrink-0 inline-flex items-center gap-2 h-12 px-6 rounded-full text-base font-semibold transition-colors ${
              activeCat === 'all'
                ? 'bg-forest text-gray-50 dark:bg-mint dark:text-gray-950'
                : 'bg-sage dark:bg-gray-800 text-gray-900 dark:text-gray-200 hover:bg-mint dark:hover:bg-gray-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            All
            <span
              className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${
                activeCat === 'all' ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              {totalToolCount}
            </span>
          </button>

          {/* Category pills */}
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id)}
              className={`flex-shrink-0 inline-flex items-center gap-2 h-12 px-6 rounded-full text-base font-semibold transition-colors ${
                activeCat === cat.id
                  ? 'bg-forest text-gray-50 dark:bg-mint dark:text-gray-950'
                  : 'bg-sage dark:bg-gray-800 text-gray-900 dark:text-gray-200 hover:bg-mint dark:hover:bg-gray-700'
              }`}
            >
              <ToolIcon name={cat.icon} className="w-3.5 h-3.5" />
              {cat.name}
              <span
                className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${
                  activeCat === cat.id ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                {cat.toolCount}
              </span>
            </button>
          ))}
        </div>
        </motion.div>

        {/* ── Result summary ─────────────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-gray-500">
            {query || activeCat !== 'all' ? (
              <>
                <span className="text-gray-800 dark:text-gray-300 font-semibold">{filteredTools.length}</span>
                {' '}tool{filteredTools.length !== 1 ? 's' : ''} found
                {query && (
                  <>
                    {' '}for{' '}
                    <span className="text-gray-800 dark:text-gray-300 font-semibold">&ldquo;{query}&rdquo;</span>
                  </>
                )}
              </>
            ) : (
              <>
                <span className="text-gray-800 dark:text-gray-300 font-semibold">{availableCount}</span> available
                {comingSoonCount > 0 && (
                  <> · <span className="text-gray-500 dark:text-gray-600">{comingSoonCount} coming soon</span></>
                )}
              </>
            )}
          </p>

          {(query || activeCat !== 'all') && (
            <button
              onClick={() => { setQuery(''); setActiveCat('all') }}
              className="text-xs font-medium text-leaf dark:text-green-300 hover:underline transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* ── Tools grid ─────────────────────────────────────────────────── */}
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredTools.map((tool) => (
              <motion.div
                key={tool.id}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.18 }}
                className="h-full"
              >
                <ToolCard tool={tool} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {/* ── No results ─────────────────────────────────────────────────── */}
        {filteredTools.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24"
          >
            <div className="w-16 h-16 rounded-full bg-sage dark:bg-gray-900 flex items-center justify-center mx-auto mb-5 shadow-sm dark:shadow-none">
              <Search className="w-7 h-7 text-gray-400 dark:text-gray-700" />
            </div>
            <p className="text-gray-600 dark:text-gray-400 font-medium mb-1">
              No tools match &ldquo;<span className="text-gray-900 dark:text-gray-200">{query}</span>&rdquo;
            </p>
            <p className="text-gray-500 dark:text-gray-600 text-sm mb-5">Try a different keyword or clear the search.</p>
            <button
              onClick={() => { setQuery(''); setActiveCat('all') }}
              className="text-sm font-semibold text-leaf dark:text-green-300 hover:underline transition-colors"
            >
              Show all tools
            </button>
          </motion.div>
        )}
      </div>
    </div>
  )
}
