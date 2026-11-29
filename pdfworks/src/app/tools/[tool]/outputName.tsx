'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Pencil } from 'lucide-react'

/** Splits "report_processed.pdf" into { base: "report_processed", ext: "pdf" }. */
export function splitExt(name: string): { base: string; ext: string } {
  const i = name.lastIndexOf('.')
  if (i <= 0 || i === name.length - 1) return { base: name, ext: '' }
  return { base: name.slice(0, i), ext: name.slice(i + 1) }
}

const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f]/g

/**
 * The final download name: what the user typed (without extension) or, when they typed
 * nothing, the tool's default. The extension is always the tool's own, so a rename can
 * never turn a PDF into something that is not one.
 */
export function resolveOutputName(custom: string, defaultName: string): string {
  const { ext } = splitExt(defaultName)
  let base = (custom || '').replace(FORBIDDEN, '').trim().replace(/[. ]+$/, '')
  if (!base) return defaultName
  if (ext && base.toLowerCase().endsWith('.' + ext.toLowerCase())) base = base.slice(0, -(ext.length + 1))
  if (!base) return defaultName
  return ext ? `${base}.${ext}` : base
}

interface Props {
  /** The name the tool would use on its own, e.g. "report_processed.pdf" */
  defaultName: string
  /** What the user typed (base name only). Empty means "use the default". */
  value: string
  onChange: (value: string) => void
  /** Left-aligned, smaller variant for list rows */
  compact?: boolean
  className?: string
}

/**
 * A quiet "Save as  name .pdf" line. The default name is shown as real text; nothing has to be
 * done, and clicking it simply puts the cursor in the existing name so it can be edited.
 */
export function OutputNameField({ defaultName, value, onChange, compact = false, className = '' }: Props) {
  const { base: defBase, ext } = splitExt(defaultName)
  const inputRef = useRef<HTMLInputElement>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  // Leaving the screen (e.g. "Process another") forgets the custom name
  useEffect(() => () => onChangeRef.current(''), [])

  // null = untouched, so the field follows the tool's default name
  const [draft, setDraft] = useState<string | null>(value || null)
  const shown = draft ?? defBase
  const update = (v: string | null) => {
    setDraft(v)
    onChange(v ?? '')
  }

  return (
    <div className={`${compact ? '' : 'flex justify-center mb-5'} ${className}`}>
      <label
        className={`group inline-flex items-center gap-2 max-w-full cursor-text ${
          compact ? 'text-xs' : 'text-sm'
        } text-gray-600 dark:text-gray-400`}
      >
        <span className="shrink-0">Save as</span>
        <span
          className="relative inline-flex items-baseline min-w-[6ch] max-w-[min(62vw,28rem)] border-b border-dashed border-gray-400 dark:border-gray-600 group-hover:border-forest dark:group-hover:border-mint group-focus-within:border-solid group-focus-within:border-forest dark:group-focus-within:border-mint transition-colors duration-200"
        >
          {/* invisible mirror so the field grows and shrinks with its text */}
          <span aria-hidden className="invisible whitespace-pre px-0.5 font-medium">{shown || defBase}</span>
          <input
            ref={inputRef}
            type="text"
            value={shown}
            placeholder={defBase}
            aria-label="Name of the downloaded file"
            maxLength={120}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => update(e.target.value.replace(FORBIDDEN, ''))}
            onBlur={() => { if (!(draft ?? '').trim()) update(null) }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') { update(null); e.currentTarget.blur() }
            }}
            className="absolute inset-0 w-full bg-transparent px-0.5 font-medium text-gray-900 dark:text-gray-100 placeholder:text-gray-500 outline-none truncate"
          />
        </span>
        {ext && <span className="shrink-0 -ml-1.5 text-gray-500 dark:text-gray-500">.{ext}</span>}
        <Pencil
          aria-hidden
          className="shrink-0 w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-focus-within:opacity-0 transition-opacity duration-200"
        />
      </label>
    </div>
  )
}
