'use client'

import React, { useEffect, useState } from 'react'
import { useDropzone, type DropzoneOptions, type FileRejection } from 'react-dropzone'
import { AlertCircle, X } from 'lucide-react'

const REJECT_EVENT = 'pdfworks:file-rejected'

function acceptedList(accept: DropzoneOptions['accept']): string {
  if (!accept) return ''
  const exts = Object.values(accept).flat().filter(Boolean)
  return exts.length ? exts.join(', ') : ''
}

function describe(rejections: FileRejection[], opts: DropzoneOptions): string {
  const codes = new Set(rejections.flatMap((r) => r.errors.map((e) => e.code)))
  const first = rejections[0]?.file?.name || 'That file'
  if (codes.has('too-many-files')) return `You can add up to ${opts.maxFiles ?? 1} file${(opts.maxFiles ?? 1) === 1 ? '' : 's'} at once here.`
  if (codes.has('file-too-large')) return `"${first}" is too large for this tool.`
  const list = acceptedList(opts.accept)
  return list
    ? `"${first}" isn't a file this tool can use. It accepts: ${list}.`
    : `"${first}" isn't a file this tool can use.`
}

/** react-dropzone that tells the user why a dropped file was turned away (instead of doing nothing). */
export function useToolDropzone(opts: DropzoneOptions) {
  return useDropzone({
    ...opts,
    onDropRejected: (rejections, event) => {
      opts.onDropRejected?.(rejections, event)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(REJECT_EVENT, { detail: describe(rejections, opts) }))
      }
    },
  })
}

/** Renders the message from useToolDropzone. Mount once per tool page. */
export function RejectToast() {
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onReject = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail)
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => setMsg(''), 7000)
    }
    window.addEventListener(REJECT_EVENT, onReject)
    return () => {
      window.removeEventListener(REJECT_EVENT, onReject)
      if (timer) clearTimeout(timer)
    }
  }, [])

  if (!msg) return null
  return (
    <div
      role="alert"
      className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[130] max-w-[min(92vw,34rem)] flex items-start gap-3 rounded-2xl bg-forest text-gray-50 dark:bg-mint dark:text-gray-950 shadow-2xl px-5 py-4"
    >
      <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
      <p className="text-sm leading-6 flex-1">{msg}</p>
      <button onClick={() => setMsg('')} aria-label="Dismiss" className="flex-shrink-0 opacity-80 hover:opacity-100">
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
