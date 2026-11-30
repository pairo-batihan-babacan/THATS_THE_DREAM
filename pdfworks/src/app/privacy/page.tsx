'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { SUPPORT_EMAIL } from '@/lib/site'
import { ShieldCheck, Trash2, Lock, Eye, Server, Mail } from 'lucide-react'

const sections = [
  {
    icon: ShieldCheck,
    title: 'What we collect',
    body: `PDFworks has no accounts and asks for no personal information. The files you choose are processed entirely inside your browser and are never uploaded to our servers.`,
  },
  {
    icon: Trash2,
    title: 'File handling',
    body: `Because processing happens on your device, we never receive, store, archive or copy your files, and no one on our team has access to their contents. Closing the tab releases them from memory.`,
  },
  {
    icon: Lock,
    title: 'Security',
    body: `The site is served over HTTPS/TLS. Since your files never leave your device, there is no file transfer to intercept. The only third-party scripts on the site are Google's advertising scripts. They are not sent your files, but they do run on the same page as the tools.`,
  },
  {
    icon: Eye,
    title: 'No selling, no profiles',
    body: `We do not sell, share or rent any data, we do not create accounts or user profiles, and we run no analytics of our own. Our advertising partner, Google AdSense, may collect information about your visit under its own privacy policy.`,
  },
  {
    icon: Server,
    title: 'Cookies',
    body: `Our own site only remembers your light or dark theme in your browser. The ads are served by Google, which may use cookies or similar technology to show and measure ads. You can manage ad personalisation at adssettings.google.com.`,
  },
  {
    icon: Mail,
    title: 'Contact',
    body: `If you have questions about this policy, or want to ask about your data, email ${SUPPORT_EMAIL}.`,
  },
]

export default function PrivacyPage() {
  return (
    <div className="bg-paper dark:bg-gray-950">
      {/* Hero */}
      <div className="">
        <div className="max-w-3xl mx-auto px-6 lg:px-8 pt-16 sm:pt-24 lg:pt-32 pb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-14 h-14 rounded-full bg-mint dark:bg-gray-800 flex items-center justify-center mb-8">
              <ShieldCheck className="w-7 h-7 text-forest dark:text-mint" />
            </div>
            <h1 className="font-display font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50 mb-6">
              Privacy Policy
            </h1>
            <p className="text-xl leading-9 text-gray-700 dark:text-gray-400 max-w-xl">
              Your files are yours. We process them, never store or share them.
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-500 mt-6">Last updated: November 2026</p>
          </motion.div>
        </div>
      </div>

      {/* Sections */}
      <div className="max-w-3xl mx-auto px-6 lg:px-8 pb-24 lg:pb-32 pt-8 space-y-6">
        {sections.map((s, i) => (
          <motion.div
            key={s.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
            className="bg-sage dark:bg-gray-900 rounded-[24px] p-8"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-mint dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                <s.icon className="w-5 h-5 text-forest dark:text-mint" />
              </div>
              <h2 className="font-display text-2xl text-gray-900 dark:text-gray-50">{s.title}</h2>
            </div>
            <p className="text-gray-700 dark:text-gray-400 text-base leading-7">{s.body}</p>
          </motion.div>
        ))}

        <div className="text-center pt-4">
          <Link
            href="/"
            className="text-base text-leaf dark:text-green-300 hover:underline transition-colors"
          >
            ← Back to tools
          </Link>
        </div>
      </div>
    </div>
  )
}
