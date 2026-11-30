import Link from 'next/link'
import { ArrowRight, Mail, Github } from 'lucide-react'
import { categories, totalToolCount } from '@/lib/tool-categories'
import { SUPPORT_EMAIL } from '@/lib/site'

const SECTION = 'max-w-[1280px] mx-auto px-6 lg:px-20'
const EYEBROW = 'text-base font-medium tracking-wide text-leaf dark:text-green-300 mb-6'
const H2 = 'font-display font-light text-4xl sm:text-5xl lg:text-6xl leading-[1.12] text-gray-900 dark:text-gray-50'
const BODY = 'text-lg leading-8 text-gray-700 dark:text-gray-300'

const PILLARS = [
  { label: 'Completely free', sub: 'No premium tiers or hidden costs' },
  { label: 'Fully anonymous', sub: 'No email or name ever required' },
  { label: 'Privacy-first', sub: 'Files never leave your device' },
  { label: 'No account needed', sub: 'Open the site and start working' },
]

const WONT_SEE = [
  'Pop-up ads that block your workflow',
  'Countdown timers forcing you to watch something',
  '"Upgrade to Premium" banners every 5 seconds',
  'Dark patterns designed to trick you into paying',
]

const STATS = [
  { value: `${totalToolCount}`, label: 'Tools', sub: 'PDFs, images and documents' },
  { value: `${categories.length}`, label: 'Categories', sub: 'Find what you need in seconds' },
  { value: '0', label: 'Accounts required', sub: 'No sign-up, no email' },
  { value: '0', label: 'Files uploaded', sub: 'Everything stays on your device' },
]

const VALUES = [
  {
    title: 'Privacy is a right, not a feature',
    body: 'We do not collect, store, or sell any user data. Your files are processed on your own device and never uploaded. We have no user database because we do not want one.',
  },
  {
    title: 'Free means free',
    body: 'No asterisks, no trial periods, no "free for 3 pages." Every tool works fully, every time, for everyone.',
  },
  {
    title: 'Respect your time',
    body: 'No mandatory sign-ups, no email verifications, no "create an account to download." Choose a file, process it, download. Done.',
  },
]

const TECH = ['Next.js 14', 'TypeScript', 'WebAssembly', 'Tailwind CSS', 'pdf-lib', 'pdf.js', 'Tesseract.js', 'framer-motion']

export default function AboutPage() {
  return (
    <div className="bg-paper dark:bg-gray-950">
      {/* Hero */}
      <section className="py-24 lg:py-40 text-center">
        <div className={SECTION}>
          <p className={EYEBROW}>About PDFworks</p>
          <h1 className="font-display font-light text-[3rem] sm:text-6xl lg:text-8xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50 max-w-5xl mx-auto mb-10">
            PDF tools should not cost money{' '}
            <em className="text-leaf dark:text-green-300">or your privacy.</em>
          </h1>
          <p className="text-xl lg:text-2xl leading-9 text-gray-700 dark:text-gray-300 max-w-2xl mx-auto">
            A complete suite of free tools built on one principle: basic utilities should be private,
            instant, and available to everyone, with no asterisks.
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="pb-24 lg:pb-40">
        <div className={`${SECTION} grid lg:grid-cols-12 gap-16 lg:gap-24 items-start`}>
          <div className="lg:col-span-4 lg:sticky lg:top-32">
            <p className={EYEBROW}>Our story</p>
            <h2 className={H2}>
              Born out of <em className="text-leaf dark:text-green-300">frustration.</em>
            </h2>
          </div>
          <div className="lg:col-span-8 space-y-8">
            <p className="font-display text-3xl leading-[1.4] text-gray-900 dark:text-gray-50">
              Every time we needed to compress a PDF or merge a few documents, we would land on a site that
              demanded an email, pushed a $12/month subscription, or plastered the screen with aggressive
              pop-ups. We thought: this is absurd.
            </p>
            <p className={BODY}>
              PDF manipulation is not rocket science. These are basic utilities that everyone needs:
              students, freelancers, small business owners, teachers, developers. Why should anyone pay a
              premium or hand over personal data for something so fundamental?
            </p>
            <p className={`${BODY} font-semibold`}>So we built PDFworks.</p>
            <div className="grid sm:grid-cols-2 gap-6 pt-8">
              {PILLARS.map((p) => (
                <div key={p.label} className="rounded-[24px] bg-sage dark:bg-gray-900 p-8">
                  <p className="font-display text-2xl text-gray-900 dark:text-gray-50">{p.label}</p>
                  <p className="mt-2 text-base text-gray-700 dark:text-gray-400">{p.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sustain */}
      <section className="py-24 lg:py-40 bg-sage dark:bg-gray-900">
        <div className={SECTION}>
          <div className="text-center mb-16 lg:mb-24">
            <p className={EYEBROW}>How we sustain this</p>
            <h2 className={`${H2} max-w-4xl mx-auto mb-8`}>
              We keep the lights on with ads. <em className="text-leaf dark:text-green-300">Small ones.</em>
            </h2>
            <p className={`${BODY} max-w-2xl mx-auto`}>
              We are transparent about how we cover our costs: minimal, non-intrusive advertising. You came
              here to get work done, not to be a product.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            <div className="rounded-[32px] bg-paper dark:bg-gray-950 p-10">
              <h3 className="font-display text-3xl text-gray-900 dark:text-gray-50 mb-8">You will not see</h3>
              <ul className="space-y-5">
                {WONT_SEE.map((item) => (
                  <li key={item} className="text-base leading-7 text-gray-700 dark:text-gray-400 line-through decoration-gray-400">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[32px] bg-forest text-gray-50 p-10 flex flex-col">
              <h3 className="font-display text-3xl mb-8">You will see</h3>
              <p className="text-lg leading-8 text-mint">
                A small, clearly labeled ad banner, usually at the bottom of the page.
                <br />
                <br />
                That is it. Seriously.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-24 lg:py-40">
        <div className={SECTION}>
          <div className="text-center mb-16 lg:mb-24">
            <p className={EYEBROW}>What we offer</p>
            <h2 className={H2}>
              Everything you need. <em className="text-leaf dark:text-green-300">Nothing you don&apos;t.</em>
            </h2>
          </div>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-gray-300 dark:border-gray-700">
            {STATS.map((s) => (
              <div key={s.label} className="py-10 pr-8 border-b lg:border-b-0 lg:border-r last:border-r-0 border-gray-300 dark:border-gray-700 lg:pl-8 first:pl-0">
                <dd className="font-display font-light text-7xl leading-none text-forest dark:text-mint">{s.value}</dd>
                <dt className="mt-4 text-base font-semibold text-gray-900 dark:text-gray-50">{s.label}</dt>
                <p className="mt-1 text-sm text-gray-700 dark:text-gray-400">{s.sub}</p>
              </div>
            ))}
          </dl>
          <div className="grid sm:grid-cols-2 gap-6 mt-16">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                className="group flex items-center justify-between gap-6 rounded-[24px] bg-sage dark:bg-gray-900 hover:bg-mint dark:hover:bg-gray-800 p-8 transition-colors"
              >
                <span>
                  <span className="block font-display text-2xl text-gray-900 dark:text-gray-50">{cat.name}</span>
                  <span className="block text-sm text-gray-700 dark:text-gray-400 mt-1">{cat.toolCount} tools</span>
                </span>
                <ArrowRight className="w-6 h-6 text-gray-900 dark:text-gray-100 group-hover:translate-x-1 transition-transform" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 lg:py-40 bg-sage dark:bg-gray-900">
        <div className={SECTION}>
          <div className="text-center mb-16 lg:mb-24">
            <p className={EYEBROW}>Our values</p>
            <h2 className={H2}>What we actually believe in.</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-16 lg:gap-24">
            {VALUES.map((v, i) => (
              <div key={v.title}>
                <div className="w-14 h-14 rounded-full bg-mint text-forest flex items-center justify-center font-display text-3xl mb-8">
                  {i + 1}
                </div>
                <h3 className="font-display text-3xl leading-tight text-gray-900 dark:text-gray-50 mb-4">{v.title}</h3>
                <p className="text-base leading-7 text-gray-700 dark:text-gray-400">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech */}
      <section className="py-24 lg:py-40">
        <div className={`${SECTION} max-w-5xl`}>
          <div className="text-center mb-16">
            <p className={EYEBROW}>Under the hood</p>
            <h2 className={H2}>Built with the modern web.</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6 lg:gap-8 mb-8">
            <div className="rounded-[32px] bg-sage dark:bg-gray-900 p-10">
              <h3 className="font-display text-3xl text-gray-900 dark:text-gray-50 mb-4">In your browser</h3>
              <p className="text-base leading-7 text-gray-700 dark:text-gray-400">
                Every operation runs directly in your browser using WebAssembly and JavaScript, so your files
                never leave your device. Zero network exposure, zero server involvement.
              </p>
            </div>
            <div className="rounded-[32px] bg-sage dark:bg-gray-900 p-10">
              <h3 className="font-display text-3xl text-gray-900 dark:text-gray-50 mb-4">Nothing on our servers</h3>
              <p className="text-base leading-7 text-gray-700 dark:text-gray-400">
                We have no file-processing servers. There is nothing to upload, store or delete. Close the tab
                and your files are gone from memory.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {TECH.map((t) => (
              <span key={t} className="text-sm font-semibold px-5 py-2 rounded-full bg-mint text-forest dark:bg-gray-800 dark:text-mint">
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-24 lg:py-40 bg-forest text-gray-50 text-center">
        <div className={`${SECTION} max-w-3xl`}>
          <p className="text-base font-medium tracking-wide text-mint mb-6">Get in touch</p>
          <h2 className="font-display font-light text-5xl lg:text-6xl leading-[1.12] mb-6">We&apos;d love to hear from you.</h2>
          <p className="text-lg leading-8 text-mint mb-12">
            Have feedback, feature requests, or found a bug? We read every message.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center justify-center gap-3 h-14 px-8 rounded-full bg-mint text-forest font-semibold hover:bg-white transition-colors w-full sm:w-auto"
            >
              <Mail className="w-5 h-5" />
              {SUPPORT_EMAIL}
            </a>
            <a
              href="https://github.com/batihub"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-3 h-14 px-8 rounded-full border-2 border-mint text-mint font-semibold hover:bg-mint hover:text-forest transition-colors w-full sm:w-auto"
            >
              <Github className="w-5 h-5" />
              GitHub
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
