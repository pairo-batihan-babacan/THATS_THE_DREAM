import Link from 'next/link'
import { LogoMark } from '@/components/LogoMark'

const toolCategories = [
  { label: 'PDF Tools', href: '/tools?cat=pdf' },
  { label: 'Convert Tools', href: '/tools?cat=convert' },
  { label: 'Image Tools', href: '/tools?cat=image' },
  { label: 'Document Tools', href: '/tools?cat=document' },
]

const quickLinks = [
  { label: 'All Tools', href: '/tools' },
  { label: 'Blog', href: '/blog' },
  { label: 'FAQ', href: '/faq' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Service', href: '/terms' },
]

const privacyPoints = [
  'No account required',
  'No tracking cookies',
  'Files never leave your device',
  '100% free forever',
]

export default function Footer() {
  return (
    <footer className="bg-sage dark:bg-gray-900 text-gray-700 dark:text-gray-300 pb-safe">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-20">
        <div className="pt-24 pb-16 grid grid-cols-1 md:grid-cols-12 gap-16">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-4 mb-6">
              <LogoMark />
              <span className="font-display text-3xl text-gray-900 dark:text-gray-50">PDFworks</span>
            </Link>
            <p className="text-base leading-8 max-w-sm">
              Free tools for your documents. No accounts, no tracking, and your files never leave
              your device.
            </p>
          </div>

          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-12">
            <div>
              <h3 className="text-sm font-semibold text-leaf dark:text-green-300 mb-6">Pages</h3>
              <ul className="space-y-3">
                {quickLinks.map(({ label, href }) => (
                  <li key={href}>
                    <Link href={href} className="text-base hover:text-leaf dark:hover:text-green-300 transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-leaf dark:text-green-300 mb-6">Tools</h3>
              <ul className="space-y-3">
                {toolCategories.map(({ label, href }) => (
                  <li key={href}>
                    <Link href={href} className="text-base hover:text-leaf dark:hover:text-green-300 transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-leaf dark:text-green-300 mb-6">Our promise</h3>
              <ul className="space-y-3">
                {privacyPoints.map((point) => (
                  <li key={point} className="text-base">{point}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="py-8 border-t border-gray-300 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-400">
          <p>&copy; 2026 PDFworks.io. Your files, your business.</p>
          <p>Supported by minimal, non-intrusive advertising.</p>
        </div>
      </div>
    </footer>
  )
}
