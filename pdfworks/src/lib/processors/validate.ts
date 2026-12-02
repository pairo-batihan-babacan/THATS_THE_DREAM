/**
 * Input checks and friendly error messages shared by every tool.
 *
 * The goal: a damaged, empty, encrypted or wrong-type file always produces a clear
 * message instead of a silent "success" with a useless file, or a raw library error.
 */

/** An error whose message is already written for the end user. */
import { loadPdfJs } from '@/lib/pdfjs'
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserFacingError'
  }
}

const MB = 1024 * 1024

async function head(file: File, bytes: number): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, bytes).arrayBuffer())
}

function startsWith(buf: Uint8Array, sig: number[], offset = 0): boolean {
  return sig.every((b, i) => buf[offset + i] === b)
}

/** Empty files are never valid input. */
export function assertNotEmpty(file: File): void {
  if (file.size === 0) throw new UserFacingError(`"${file.name}" is empty (0 bytes), so there is nothing to process.`)
}

/**
 * Confirms a file really is a readable, unencrypted PDF and returns its page count.
 * Reads the structure only, so it is fast even for large files.
 */
export async function validatePdfFile(file: File, opts: { allowEncrypted?: boolean } = {}): Promise<number> {
  assertNotEmpty(file)
  const h = await head(file, 1024)
  const text = new TextDecoder('latin1').decode(h)
  if (!text.includes('%PDF-')) {
    throw new UserFacingError(`"${file.name}" doesn't look like a PDF. Choose a real PDF file.`)
  }
  const pdfjs = await loadPdfJs()
  let doc: Awaited<ReturnType<typeof pdfjs.getDocument>['promise']> | null = null
  // Read through a temporary blob URL so a big file is not copied into the JS heap just to count pages
  const url = URL.createObjectURL(file)
  try {
    doc = await pdfjs.getDocument({ url, disableAutoFetch: true }).promise
    const pages = doc.numPages
    if (!pages) throw new UserFacingError(`"${file.name}" has no pages.`)
    return pages
  } catch (e) {
    if (e instanceof UserFacingError) throw e
    const name = (e as { name?: string })?.name || ''
    if (name === 'PasswordException' || /password/i.test((e as Error)?.message || '')) {
      if (opts.allowEncrypted) return 0
      throw new UserFacingError(`"${file.name}" is password-protected. Use the Unlock PDF tool first, then come back.`)
    }
    throw new UserFacingError(`"${file.name}" could not be read. The PDF may be damaged or incomplete.`)
  } finally {
    doc?.loadingTask.destroy()
    URL.revokeObjectURL(url)
  }
}

/** Office files (.docx / .xlsx) are ZIP containers; old .xls files use the OLE signature. */
export async function validateOfficeFile(file: File, kind: 'docx' | 'xlsx' | 'pptx'): Promise<void> {
  assertNotEmpty(file)
  const h = await head(file, 8)
  const zip = startsWith(h, [0x50, 0x4b, 0x03, 0x04])
  const ole = startsWith(h, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
  if (kind === 'docx' && !zip) {
    throw new UserFacingError(`"${file.name}" isn't a valid .docx document. Older .doc files need to be re-saved as .docx first.`)
  }
  if (kind === 'pptx' && !zip) {
    throw new UserFacingError(`"${file.name}" isn't a valid .pptx presentation. Older .ppt files need to be re-saved as .pptx first.`)
  }
  if (kind === 'xlsx' && !zip && !ole && !/\.(csv|tsv)$/i.test(file.name)) {
    throw new UserFacingError(`"${file.name}" isn't a valid Excel spreadsheet (.xlsx or .xls).`)
  }
}

/** Images: the browser has to be able to decode them. */
export async function validateImageFile(file: File): Promise<void> {
  assertNotEmpty(file)
}

/** Largest canvas area browsers reliably support (iOS Safari is the tightest). */
export const MAX_SAFE_PIXELS = 16_000_000

export function formatMB(bytes: number): string {
  return `${(bytes / MB).toFixed(bytes > 10 * MB ? 0 : 1)} MB`
}

/** Turns raw library errors into something a person can act on. */
export function friendlyError(e: unknown): string {
  if (e instanceof UserFacingError) return e.message
  const raw = (e as Error)?.message || String(e || '')
  if (/incorrect password|wrong password|invalid password|bad password/i.test(raw)) return 'That password is not correct. Check it and try again.'
  if (/password|encrypted/i.test(raw)) return 'This file is password-protected. Unlock it first with the Unlock PDF tool.'
  if (/out of memory|allocation failed|array buffer allocation|invalid array length|too large|memory/i.test(raw)) {
    return 'Your device ran out of memory while handling this file. Try a smaller file, close other tabs, or split it into parts first.'
  }
  if (/attempting to read image|read image|failed to load image|decode|unsupported image/i.test(raw)) {
    return 'This image could not be read. It may be damaged or in a format your browser cannot open.'
  }
  if (/invalid pdf|pdf structure|no pdf header|bad xref|xref|failed to parse|missing pdf|invalidpdf|parse/i.test(raw)) {
    return 'This PDF could not be read. The file may be damaged or incomplete.'
  }
  if (/end of central directory|corrupted zip|not a valid zip|zip/i.test(raw)) {
    return "This file is damaged or isn't the type this tool expects."
  }
  return raw || 'Something went wrong while processing this file.'
}


// ─── Per-tool input checks ───────────────────────────────────────────────────

const PDF_INPUT_TOOLS = new Set([
  'compress-pdf', 'flatten-pdf', 'pdf-to-ppt', 'pdf-to-word', 'pdf-to-excel', 'pdf-to-jpg',
  'pdf-ocr', 'protect-pdf',
])

/** Runs the right check for the tool before any processing starts. Throws UserFacingError. */
export async function validateInputs(toolId: string, files: File[]): Promise<void> {
  if (files.length === 0) throw new UserFacingError('Choose a file first.')
  for (const f of files) {
    if (PDF_INPUT_TOOLS.has(toolId)) await validatePdfFile(f)
    else if (toolId === 'unlock-pdf') await validatePdfFile(f, { allowEncrypted: true })
    else if (toolId === 'word-to-pdf') await validateOfficeFile(f, 'docx')
    else if (toolId === 'ppt-to-pdf') await validateOfficeFile(f, 'pptx')
    else if (toolId === 'excel-to-pdf') await validateOfficeFile(f, 'xlsx')
    else if (toolId === 'csv-to-json') {
      assertNotEmpty(f)
      if (!(await f.text()).trim()) throw new UserFacingError(`"${f.name}" has no data in it.`)
    } else assertNotEmpty(f)
  }
}
