'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

/** Copies the address to the clipboard, for people who do not use a mail app. */
export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: the address is still on screen to copy by hand */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-2 h-12 px-6 rounded-full border-2 border-forest dark:border-mint text-forest dark:text-mint font-semibold text-base hover:bg-forest hover:text-gray-50 dark:hover:bg-mint dark:hover:text-gray-950 transition-colors"
    >
      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      {copied ? 'Copied' : 'Copy address'}
    </button>
  )
}
