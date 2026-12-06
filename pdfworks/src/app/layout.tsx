import type { Metadata, Viewport } from 'next'
import { Instrument_Sans, Newsreader } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { SUPPORT_EMAIL } from '@/lib/site'

const sans = Instrument_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const display = Newsreader({ subsets: ['latin'], variable: '--font-display', display: 'swap', style: ['normal', 'italic'] })

export const metadata: Metadata = {
  metadataBase: new URL('https://pdfworks.io'),
  title: {
    default: 'PDFworks.io — Free PDF & File Tools. No Signup. Files Stay on Your Device.',
    template: '%s | PDFworks.io',
  },
  description:
    'Convert, compress, merge, split, edit, sign, and secure PDFs — plus image and document tools. 100% free. No account needed. Files never leave your device. Built for privacy.',
  keywords: [
    'PDF tools',
    'free PDF converter',
    'compress PDF',
    'merge PDF',
    'image converter',
    'no signup',
    'privacy',
  ],
  openGraph: {
    title: 'PDFworks.io — Free PDF & File Tools. No Signup. Files Stay on Your Device.',
    description:
      'Powerful file tools that respect your privacy. Convert, compress, and edit PDFs, images, and documents — completely free.',
    type: 'website',
    url: 'https://pdfworks.io',
    siteName: 'PDFworks.io',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDFworks.io — Free PDF & File Tools. No Signup. Files Stay on Your Device.',
    description:
      'Powerful file tools that respect your privacy. Convert, compress, and edit PDFs, images, and documents — completely free.',
    site: '@pdfworksio',
  },
  robots: { index: true, follow: true },
  alternates: { canonical: 'https://pdfworks.io' },

  verification: {
    google: '2npBw1OeXJcL8cX_pnWpWhZhdOh8NRHM4qDPHd79sU0',
  },
  // Added this as a bulletproof backup for the AdSense bot
  other: {
    'google-adsense-account': 'ca-pub-9871526890369173',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0C1A12' },
    { media: '(prefers-color-scheme: light)', color: '#F3F6EF' },
  ],
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://pdfworks.io/#website',
      url: 'https://pdfworks.io',
      name: 'PDFworks',
      alternateName: ['PDFworks.io', 'PDF Works', 'pdfworks.io'],
      description: 'Free PDF & file tools. No signup. Files stay on your device.',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: 'https://pdfworks.io/tools?q={search_term_string}' },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': 'https://pdfworks.io/#organization',
      name: 'PDFworks.io',
      url: 'https://pdfworks.io',
      logo: {
        '@type': 'ImageObject',
        url: 'https://pdfworks.io/icon.svg',
      },
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: SUPPORT_EMAIL },
      sameAs: ['https://twitter.com/pdfworksio', 'https://github.com/batihub'],
    },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Raw script tag forces it into the initial HTML so the bot can't miss it */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9871526890369173"
          crossOrigin="anonymous"
        ></script>
      </head>
      <body className={`${sans.variable} ${display.variable} font-sans antialiased min-h-screen flex flex-col`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ThemeProvider>
          <Navbar />
          <main className="flex-grow">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}