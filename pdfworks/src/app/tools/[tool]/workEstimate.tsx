'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Clock, AlertTriangle } from 'lucide-react'

// ─── Formatting ──────────────────────────────────────────────────────────────

/** "about 40 seconds", "about 3 minutes", "about 1 hour" */
export function formatDuration(sec: number): string {
  if (sec < 10) return 'a few seconds'
  if (sec < 50) return `about ${Math.round(sec / 5) * 5} seconds`
  if (sec < 90) return 'about a minute'
  if (sec < 3300) return `about ${Math.round(sec / 60)} minutes`
  return `about ${Math.round(sec / 360) / 10} hours`
}

function clock(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

// ─── Before starting: how long will this take? ───────────────────────────────

/**
 * Rough cost of each tool, measured on a typical laptop:
 *   seconds ≈ base + perMB × file size + perPage × page count
 * It is an estimate and is worded as one. A slower device simply takes longer.
 */
interface Profile { base: number; perMB: number; perPage: number; note?: string }

const PROFILES: Record<string, Profile> = {
  // measured on a mid-range laptop with 30-400 page files; page-image tools scale with pages
  'compress-pdf':      { base: 1,   perMB: 0.1,  perPage: 0.15 },
  'flatten-pdf':       { base: 1,   perMB: 0.1,  perPage: 0.005 },
  'pdf-to-word':       { base: 1,   perMB: 0.1,  perPage: 0.03 },
  'pdf-to-excel':      { base: 1,   perMB: 0.1,  perPage: 0.03 },
  'pdf-to-ppt':        { base: 2,   perMB: 0.08, perPage: 0.2 },
  'pdf-to-jpg':        { base: 1,   perMB: 0.1,  perPage: 0.25 },
  'pdf-ocr':           { base: 4,   perMB: 0,    perPage: 4 },        // about 3-5 s per full A4 page
  'ocr-image-to-text': { base: 5,   perMB: 1,    perPage: 0 },
  // documents drawn page by page: time follows the amount of content, roughly with file size
  'word-to-pdf':       { base: 2,   perMB: 500,  perPage: 0 },        // .docx files are small but expand a lot
  'ppt-to-pdf':        { base: 3,   perMB: 2,    perPage: 0 },
  'excel-to-pdf':      { base: 2,   perMB: 150,  perPage: 0 },
  'html-to-pdf':       { base: 2,   perMB: 170,  perPage: 0 },
  'markdown-to-pdf':   { base: 2,   perMB: 170,  perPage: 0 },
  'image-compress':    { base: 0.5, perMB: 0.1,  perPage: 0 },
  'image-resize':      { base: 0.5, perMB: 0.1,  perPage: 0 },
  'image-convert':     { base: 0.5, perMB: 0.1,  perPage: 0 },
  'png-to-jpg':        { base: 0.5, perMB: 0.1,  perPage: 0 },
  'heic-to-jpg':       { base: 1,   perMB: 0.5,  perPage: 0 },
  'jpg-to-pdf':        { base: 0.5, perMB: 0.1,  perPage: 0 },
  'protect-pdf':       { base: 1,   perMB: 0.05, perPage: 0 },
  'unlock-pdf':        { base: 1,   perMB: 0.05, perPage: 0 },
  'csv-to-json':       { base: 0.3, perMB: 0.3,  perPage: 0 },
}
const DEFAULT_PROFILE: Profile = { base: 1, perMB: 0.1, perPage: 0.02 }

/** Notes that matter to the user before they start (the output is a picture, etc.). */
const TOOL_NOTES: Record<string, string> = {
  'word-to-pdf': 'The pages are drawn as images, so the text in the PDF cannot be selected or searched.',
  'ppt-to-pdf': 'Slides are drawn as pictures, so the text in the PDF cannot be selected. Charts, SmartArt and special fonts may not look exactly like PowerPoint.',
  'excel-to-pdf': 'The pages are drawn as images, so the text in the PDF cannot be selected or searched.',
  'html-to-pdf': 'The pages are drawn as images, so the text in the PDF cannot be selected or searched.',
  'markdown-to-pdf': 'The pages are drawn as images, so the text in the PDF cannot be selected or searched.',
  'pdf-to-ppt': 'Each page becomes a slide picture, so the slides are not editable text.',
  'pdf-ocr': 'Reading scanned pages is the slowest job here. It takes a few seconds per page.',
}

export function estimateSeconds(toolId: string, files: { size: number }[], pages?: number): number {
  const p = PROFILES[toolId] ?? DEFAULT_PROFILE
  const mb = files.reduce((n, f) => n + f.size, 0) / (1024 * 1024)
  return p.base + p.perMB * mb + p.perPage * (pages ?? 0)
}

/** Most pages a tool can take in one go (the tools say so themselves if exceeded). */
const PAGE_LIMITS: Record<string, number> = {
  'pdf-to-word': 300,
  'pdf-to-excel': 300,
  'pdf-to-ppt': 200,
}

export interface Advice {
  seconds: number
  /** the job cannot run as it is (e.g. too many pages), and why */
  blocked?: string
  /** show nothing / a calm hint / a warning */
  level: 'none' | 'info' | 'warn'
  text: string
}

const GB = 1024 * 1024 * 1024
const MB = 1024 * 1024

export function adviceFor(toolId: string, files: { size: number; name?: string }[], pages?: number): Advice {
  const seconds = estimateSeconds(toolId, files, pages)
  const total = files.reduce((n, f) => n + f.size, 0)
  const note = TOOL_NOTES[toolId]
  const sizeText = total >= GB ? `${(total / GB).toFixed(1)} GB` : total < MB ? `${Math.max(1, Math.round(total / 1024))} KB` : `${Math.round(total / MB)} MB`
  const pageText = pages ? `, ${pages} page${pages === 1 ? '' : 's'}` : ''

  const limit = PAGE_LIMITS[toolId]
  if (limit && pages && pages > limit) {
    return {
      seconds,
      level: 'warn',
      blocked: `This PDF has ${pages} pages, and this tool handles up to ${limit} at a time. Use Split PDF to cut it into smaller parts, then convert each part.`,
      text: `This PDF has ${pages} pages, and this tool handles up to ${limit} at a time. Use Split PDF to cut it into smaller parts, then convert each part.`,
    }
  }

  const veryLarge = total > 250 * MB || (pages ?? 0) > 600
  if (veryLarge) {
    return {
      seconds,
      level: 'warn',
      text: `This is a very large file (${sizeText}${pageText}). Expect ${formatDuration(seconds)}, and phones or older computers may run out of memory. Keep this tab open until it finishes. If it fails, split the file into parts first.`,
    }
  }
  if (seconds >= 20 || total > 60 * MB) {
    const what = total > 60 * MB ? `Large file (${sizeText}${pageText})` : `This job (${sizeText}${pageText})`
    return {
      seconds,
      level: 'info',
      text: `${what} will take ${formatDuration(seconds)}. Keep this tab open until it finishes. ${note ?? ''}`.trim(),
    }
  }
  if (note) return { seconds, level: 'info', text: note }
  return { seconds, level: 'none', text: '' }
}

/** Calm note shown before the job starts. Renders nothing for small, quick jobs. */
export function WorkEstimate({ toolId, files, pages, className = '' }: {
  toolId: string
  files: { size: number; name?: string }[]
  pages?: number
  className?: string
}) {
  const a = adviceFor(toolId, files, pages)
  if (a.level === 'none') return null
  const warn = a.level === 'warn'
  return (
    <div
      role={warn ? 'alert' : 'note'}
      className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-sm leading-6 ${
        warn
          ? 'bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200'
          : 'bg-sage text-gray-800 dark:bg-gray-800/60 dark:text-gray-300'
      } ${className}`}
    >
      {warn ? <AlertTriangle className="w-4 h-4 mt-1 flex-shrink-0" /> : <Clock className="w-4 h-4 mt-1 flex-shrink-0 text-leaf dark:text-green-300" />}
      <p>{a.text}</p>
    </div>
  )
}

// ─── While running: elapsed time and time left ───────────────────────────────

/**
 * Time left, worked out from how fast the job is actually moving. Needs a few seconds of
 * progress before it commits to a number, and says so honestly when progress stalls
 * (one big page can take a while without moving the bar).
 */
export function useEta(progress: number, active: boolean) {
  const start = useRef<number>(0)
  const samples = useRef<{ t: number; p: number }[]>([])
  const [, force] = useState(0)

  useEffect(() => {
    if (!active) return
    start.current = Date.now()
    samples.current = []
    const id = setInterval(() => force((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [active])

  const now = Date.now()
  const elapsed = active && start.current ? (now - start.current) / 1000 : 0

  const last = samples.current[samples.current.length - 1]
  if (active && (!last || last.p !== progress)) {
    samples.current.push({ t: now, p: progress })
    if (samples.current.length > 30) samples.current.shift()
  }

  let remaining: number | null = null
  let stalled = false
  if (active && elapsed >= 2 && progress >= 3 && progress < 99) {
    // speed over the recent window, falling back to the whole run
    const win = samples.current.filter((s) => now - s.t < 15000)
    const a = win.length >= 2 ? win[0] : { t: start.current, p: 0 }
    const dp = progress - a.p
    const dt = (now - a.t) / 1000
    const rate = dt > 0 ? dp / dt : 0
    const overall = progress / Math.max(elapsed, 0.1)
    const useRate = rate > 0 ? 0.6 * rate + 0.4 * overall : overall
    if (useRate > 0) remaining = (100 - progress) / useRate
    const sinceMove = last ? (now - last.t) / 1000 : 0
    stalled = sinceMove > 10
  }
  return { elapsed, remaining, stalled }
}

/** "0:42 elapsed · about 30 seconds left" */
export function ProcessingTime({ progress, active, className = '' }: { progress: number; active: boolean; className?: string }) {
  const { elapsed, remaining, stalled } = useEta(progress, active)
  let right: string
  if (stalled) right = 'still working on a big page, this can take a moment'
  else if (remaining === null) right = 'estimating time…'
  else if (remaining < 4) right = 'almost done'
  else right = `${formatDuration(remaining)} left`
  return (
    <p className={`text-xs text-gray-600 dark:text-gray-400 tabular-nums ${className}`} aria-live="off">
      {clock(elapsed)} elapsed · {right}
    </p>
  )
}
