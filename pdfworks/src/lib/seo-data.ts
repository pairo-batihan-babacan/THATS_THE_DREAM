/**
 * Per-tool SEO metadata.
 * - metaDescription: unique 150-160 char description for <meta name="description"> and OG
 * - keywords: search terms people actually type
 * - faqs: 2-3 Q&As rendered as FAQPage JSON-LD (Google FAQ rich results in SERPs)
 * - howToAction: the middle step for HowTo structured data (step 1 = upload, step 3 = download)
 */

export interface ToolSeo {
  /** Keyword-led <title> (without the " | PDFworks.io" suffix). Falls back to "<name> — Free Online Tool". */
  title?: string
  metaDescription: string
  keywords: string[]
  faqs: { question: string; answer: string }[]
  howToAction: string
  /** Tool ids shown under "Related tools" instead of the first four in the category */
  related?: string[]
  /** In-depth blog guide linked from the tool page */
  guide?: { href: string; title: string }
}

const data: Record<string, ToolSeo> = {
  // ── PDF Tools ──────────────────────────────────────────────────────────────

  'compress-pdf': {
    title: 'Compress PDF – Reduce PDF File Size Online for Free',
    metaDescription:
      'Reduce, shrink or downsize a PDF file in seconds. Free PDF compressor with a no-quality-loss option. Runs in your browser: no signup, nothing uploaded.',
    keywords: [
      'compress pdf', 'reduce pdf size', 'reduce pdf file size', 'shrink pdf', 'shrink pdf file size',
      'pdf compressor online', 'make pdf smaller', 'make pdf file size smaller', 'pdf file size reducer',
      'compress pdf free', 'downsize pdf', 'downsize pdf file size', 'minimise pdf file size',
      'minimize pdf file size', 'decrease pdf file size', 'how to reduce pdf file size',
      'compress pdf without losing quality',
    ],
    faqs: [
      {
        question: 'How do I reduce the size of a PDF?',
        answer: 'Open Compress PDF, drop in your file, pick a level and click Compress. Low gives the smallest file, Medium balances size and sharpness, and High keeps the pages exactly as they are. Download the smaller PDF when it is done. Nothing is uploaded: the work happens in your browser.',
      },
      {
        question: 'Can I compress a PDF without losing quality?',
        answer: 'Yes. Choose High. It rewrites the file and removes wasted space without touching images or text, so the pages look identical and text stays selectable. It saves less than Low or Medium, which shrink images to get a much smaller file.',
      },
      {
        question: 'How much can I reduce my PDF file size?',
        answer: 'Results vary by content. PDFs with many images can shrink 60-80%. Text-heavy PDFs typically compress 10-30%. PDFworks never makes a file larger — if compression doesn\'t help, the original is returned.',
      },
      {
        question: 'Does compressing a PDF reduce image quality?',
        answer: 'Yes, at Low and Medium. When it saves space, pages are re-drawn as compressed pictures, which also means the text on those pages can no longer be selected or searched. High keeps everything as it is and only tidies the file structure, so there is no visible change (it usually saves less).',
      },
      {
        question: 'Is my PDF uploaded to your servers?',
        answer: 'No. PDFworks compresses PDFs entirely in your browser using JavaScript. Your file never leaves your device, and nothing is sent to any server.',
      },
    ],
    howToAction: 'Select your compression level (Low, Medium, or High) and click Compress',
    related: ['strip-metadata', 'split-pdf', 'flatten-pdf', 'image-compress'],
    guide: { href: '/blog/reduce-pdf-file-size', title: 'How to Reduce PDF File Size: 7 Proven Methods' },
  },

  'pdf-converter': {
    metaDescription:
      'Convert Word, PowerPoint, and Excel files to and from PDF online — free, no account required. Batch conversion supported. Runs in your browser — files never leave your device.',
    keywords: [
      'pdf converter', 'convert to pdf', 'pdf conversion online', 'convert pdf free',
      'pdf to word converter', 'pdf to excel converter', 'pdf to powerpoint',
    ],
    faqs: [
      {
        question: 'Which file formats can I convert to and from PDF?',
        answer: 'PDFworks converts PDF to Word, Excel, PowerPoint and JPG, and Word (.docx), Excel (.xlsx, .xls), HTML, Markdown and images to PDF. Open the tool for the direction you need. Older .doc files and PowerPoint-to-PDF are not supported.',
      },
      {
        question: 'Is the converted file formatting preserved?',
        answer: 'Text, tables and images are carried over as closely as possible. Complex layouts or unusual fonts may need some cleanup afterwards.',
      },
    ],
    howToAction: 'Choose the target format and upload your file',
  },

  'pdf-ocr': {
    metaDescription:
      'Make scanned PDFs and images searchable with free OCR. Extract text from scans, photos, and image-based PDFs — no account, instant results, supports 40+ languages.',
    keywords: [
      'pdf ocr', 'ocr pdf online', 'scanned pdf to text', 'make pdf searchable',
      'optical character recognition pdf', 'recognize text in pdf', 'ocr free online',
    ],
    faqs: [
      {
        question: 'What is PDF OCR?',
        answer: 'OCR (Optical Character Recognition) reads the text in scanned pages and gives it back to you as a plain text file (.txt) that you can search, copy and edit. Your original PDF is not changed.',
      },
      {
        question: 'Which languages does the OCR support?',
        answer: 'Currently English. More languages are planned.',
      },
      {
        question: 'Can I OCR a PDF that already has some text?',
        answer: 'The tool reads every page as an image, including pages that already contain text, and gives you one text file. If your PDF already has selectable text, you do not need OCR.',
      },
    ],
    howToAction: 'Select your document language and click Run OCR',
  },

  'merge-pdf': {
    guide: { href: '/blog/how-to-merge-pdf-files', title: 'How to Merge PDF Files: Step-by-Step Guide' },
    metaDescription:
      'Combine multiple PDF files into one — free online PDF merger with drag-and-drop reordering and page thumbnails. No account required, files never leave your device.',
    keywords: [
      'merge pdf', 'combine pdf files', 'join pdf', 'pdf merger online free',
      'merge multiple pdfs into one', 'combine pdf online', 'pdf joiner',
    ],
    faqs: [
      {
        question: 'How many PDFs can I merge at once?',
        answer: 'You can merge as many PDF files as you need. Simply add them all to the upload area and drag to reorder before merging.',
      },
      {
        question: 'Will the merged PDF keep bookmarks and links?',
        answer: 'Pages are copied across with their content, but bookmarks (the outline) and links between documents are not carried over.',
      },
      {
        question: 'Does merging PDFs reduce quality?',
        answer: 'No. PDFworks copies pages from each source document without re-rendering or re-compressing any content. The merged PDF is identical quality to the originals.',
      },
    ],
    howToAction: 'Drag files to reorder them, then click Merge PDF',
  },

  'split-pdf': {
    metaDescription:
      'Split a PDF by page range or extract specific pages into a new file — free, instant, runs in your browser. Enter page numbers like "1-5, 8, 12-15". No signup needed.',
    keywords: [
      'split pdf', 'split pdf pages', 'extract pages from pdf', 'pdf splitter online',
      'divide pdf', 'separate pdf pages', 'split pdf by page range free',
    ],
    faqs: [
      {
        question: 'How do I specify which pages to extract?',
        answer: 'Open your PDF and click the pages you want in the visual page view. Then choose whether to get them as one PDF or as separate PDF files in a ZIP.',
      },
      {
        question: 'Can I split a PDF into multiple individual pages?',
        answer: 'Yes. Keep all pages selected and choose Separate files (ZIP). Every page becomes its own PDF.',
      },
    ],
    howToAction: 'Select the pages to extract using the visual canvas or by typing page ranges',
  },

  'rotate-pdf': {
    title: 'Rotate PDF – Rotate PDF Pages Online and Save, Free',
    metaDescription:
      'Rotate PDF pages 90° or 180° — fix sideways or upside-down documents instantly. Rotate all pages or pick specific ones. Free, no account, runs in your browser.',
    keywords: [
      'rotate pdf', 'pdf rotate', 'pdf rotator', 'rotate pdf and save', 'rotate pdf pages', 'rotate pdf online free', 'fix sideways pdf',
      'rotate all pages pdf', 'turn pdf page', 'pdf page rotation',
    ],
    faqs: [
      {
        question: 'Can I rotate only specific pages in a PDF?',
        answer: 'Yes. Use the visual page canvas to rotate individual pages independently — click the rotate buttons on each page card to set 90°, 180°, or 270° rotation.',
      },
      {
        question: 'Does rotating a PDF reduce quality?',
        answer: 'No. PDFworks rotates using the PDF rotation metadata flag, not by re-rendering. There is zero quality loss.',
      },
    ],
    howToAction: 'Click the rotate arrows on each page to set the desired orientation',
    related: ['organize-pdf', 'delete-pages', 'split-pdf', 'merge-pdf'],
  },

  'delete-pages': {
    metaDescription:
      'Remove unwanted pages from a PDF instantly — preview all pages, click to mark for deletion, and download the cleaned result. Free, no account, runs in browser.',
    keywords: [
      'delete pdf pages', 'remove pages from pdf', 'delete page from pdf online',
      'pdf page remover', 'remove pages pdf free', 'delete pdf page online',
    ],
    faqs: [
      {
        question: 'Is there a minimum number of pages I must keep?',
        answer: 'A PDF must have at least one page, so you cannot delete all pages. The tool will warn you if you try.',
      },
      {
        question: 'Can I preview pages before deleting?',
        answer: 'Yes. PDFworks renders thumbnails of every page so you can see exactly what you\'re removing before clicking Download.',
      },
    ],
    howToAction: 'Click page thumbnails to mark them for deletion, then click Delete Pages',
  },

  'extract-pages': {
    metaDescription:
      'Extract specific pages from a PDF into a new document — pick by number or range. Great for pulling chapters or sections. Free, instant, no account required.',
    keywords: [
      'extract pdf pages', 'extract pages from pdf free', 'pdf page extractor',
      'save specific pages pdf', 'pull pages from pdf', 'copy pdf pages',
    ],
    faqs: [
      {
        question: 'What is the difference between Extract and Split?',
        answer: 'Extract Pages keeps only the pages you pick, together in one new PDF. Split PDF can also give you every page as its own PDF inside a ZIP.',
      },
      {
        question: 'Does the extracted PDF keep the original quality?',
        answer: 'Yes. Pages are copied directly from the source — no re-rendering, no quality loss.',
      },
    ],
    howToAction: 'Click page thumbnails to select the pages you want to keep',
  },

  'organize-pdf': {
    metaDescription:
      'Rearrange, delete, rotate, and reorder PDF pages with a drag-and-drop canvas. Full visual control over your document structure. Free, no account required.',
    keywords: [
      'organize pdf pages', 'rearrange pdf pages', 'reorder pdf pages online',
      'pdf page organizer', 'drag and drop pdf pages', 'reorganize pdf free',
    ],
    faqs: [
      {
        question: 'Can I rotate individual pages while organizing?',
        answer: 'Yes. Each page card has rotate buttons so you can fix orientation while rearranging. All changes are applied together when you click Apply & Download.',
      },
      {
        question: 'Can I add pages from another PDF while organizing?',
        answer: 'Not in this tool — use Merge PDF first to combine files, then use Organize PDF to rearrange the result.',
      },
    ],
    howToAction: 'Drag page thumbnails to reorder, use rotate/delete controls on each card, then click Save',
  },


  'redact-pdf': {
    metaDescription:
      'Permanently black out sensitive text, names, and images in PDF files. True content destruction — not just a cover layer. GDPR, HIPAA, and legal compliance ready. Free, no account.',
    keywords: [
      'redact pdf', 'pdf redaction online free', 'black out text in pdf',
      'remove sensitive information pdf', 'permanently delete text from pdf',
      'pdf black box redaction', 'censor pdf online', 'pdf sanitization tool',
      'redact names in pdf', 'redact ssn in pdf free', 'legal pdf redaction',
      'gdpr pdf redaction', 'hipaa pdf redaction', 'remove pii from pdf',
    ],
    faqs: [
      {
        question: 'Is the redaction truly permanent, or just a cover layer?',
        answer: 'Yes. The covered content is removed from the file, not just hidden under a black box: redacted pages are re-drawn with the black boxes burned in, so text, images and vector data beneath them cannot be recovered or copied. The side effect is that those pages become pictures, so the rest of their text can no longer be selected.',
      },
      {
        question: 'Can redacted content be recovered using PDF tools?',
        answer: 'No. PDFworks performs content-level removal, not cosmetic masking. Many low-quality "redaction" tools simply draw a black box on top of text that remains selectable underneath — PDFworks does not. After redaction, no PDF editor, search engine, or forensic tool can recover the removed content.',
      },
      {
        question: 'What should I redact in a PDF before sharing?',
        answer: 'Common items to redact include: Social Security Numbers (SSNs), passport or ID numbers, bank account or credit card numbers, personal addresses and phone numbers, medical diagnoses or prescription information (HIPAA), names and identifying details in legal filings, internal reference codes and pricing, and email addresses or login credentials embedded in documents.',
      },
      {
        question: 'Should I combine redaction with flattening?',
        answer: 'Yes, for maximum security. After redacting, use Flatten PDF to merge all remaining annotations and form layers into the static page. This eliminates any possibility of metadata or annotation data revealing information about what was redacted.',
      },
      {
        question: 'Does PDFworks redaction comply with GDPR or HIPAA?',
        answer: 'PDFworks removes the covered content from the file, which is what permanent redaction technically requires. It is not legal advice or a compliance certification, so check your obligations with your compliance team.',
      },
    ],
    howToAction: 'Draw black-box redaction areas over sensitive content by clicking and dragging, then click Apply Redactions to permanently destroy the covered content',
  },

  'watermark-pdf': {
    metaDescription:
      'Add a custom text watermark to every page of your PDF. Choose from 8 positions, 4 rotations, custom color, and opacity. Free, instant preview, no account required.',
    keywords: [
      'watermark pdf', 'add watermark to pdf', 'pdf watermark online free',
      'stamp pdf', 'watermark pdf pages', 'confidential watermark pdf',
    ],
    faqs: [
      {
        question: 'Can I control where the watermark appears?',
        answer: 'Yes. Pick one of 9 positions on a grid, or drag the text on the preview, and set the size, opacity (5-80%), rotation and colour.',
      },
      {
        question: 'Can I use a custom color for the watermark?',
        answer: 'Yes. Choose from 5 preset colors or enter any hex color code for a fully custom color.',
      },
      {
        question: 'Can I add an image watermark instead of text?',
        answer: 'Currently only text watermarks are supported. Image watermarking (logo stamps) is on the roadmap.',
      },
    ],
    howToAction: 'Enter your watermark text, adjust position and appearance, then click Add Watermark',
  },

  'number-pages': {
    metaDescription:
      'Add page numbers to PDF with full control — choose from 9 positions, 4 number formats, custom starting number, and font size. Free, instant preview, no signup.',
    keywords: [
      'number pdf pages', 'add page numbers to pdf', 'insert page numbers pdf',
      'pdf page numbering online free', 'add numbers to pdf pages',
    ],
    faqs: [
      {
        question: 'Which position options are available for page numbers?',
        answer: 'You can place page numbers in any of 9 positions: top-left, top-center, top-right, middle-left, middle-center, middle-right, bottom-left, bottom-center, or bottom-right.',
      },
      {
        question: 'What number formats are supported?',
        answer: 'Four formats: plain number (1, 2, 3), "Page N" (Page 1, Page 2), "N / Total" (1/10, 2/10), and "Page N of Total" (Page 1 of 10).',
      },
      {
        question: 'Can I start numbering from a page other than 1?',
        answer: 'Yes. Set any starting number — useful when your document is part of a larger report where page numbering continues from a previous section.',
      },
    ],
    howToAction: 'Choose position, format, and starting number, then click Add Page Numbers',
  },

  'flatten-pdf': {
    metaDescription:
      'Permanently merge form fields, annotations, and interactive layers into static PDF content. Lock down documents before sharing — irreversible, no account, runs in your browser.',
    keywords: [
      'flatten pdf', 'flatten pdf form fields', 'make pdf uneditable', 'lock pdf form',
      'bake annotations into pdf', 'pdf flatten online free', 'merge pdf annotations',
      'remove interactive fields pdf', 'finalize pdf form', 'lock fillable pdf',
      'convert fillable pdf to static', 'flatten acrobat form free',
    ],
    faqs: [
      {
        question: 'What exactly does flattening a PDF do?',
        answer: 'Flattening permanently merges all interactive layers — form fields, checkboxes, dropdown menus, signature fields, and PDF annotations — into the static page graphics. After flattening, the document looks exactly the same on screen and in print, but no PDF editor can modify or extract the form data. It is a one-way, irreversible operation.',
      },
      {
        question: 'Can I unflatten a PDF after flattening?',
        answer: 'No. Flattening is permanently irreversible by design. Once form fields and annotations are merged into the page graphics, they cannot be separated or restored — not by PDFworks, not by Adobe Acrobat, not by any software. Always keep an editable copy of your original before flattening.',
      },
      {
        question: 'When should I flatten a PDF?',
        answer: 'Flatten when you need to: (1) prevent recipients from modifying or clearing form answers before submitting, (2) ensure a filled-out form looks identical in every PDF viewer, (3) archive a signed document so no further edits are possible, or (4) prepare a file for professional printing where interactive layers can interfere with print workflows.',
      },
      {
        question: 'Does flattening reduce PDF file size?',
        answer: 'It depends. Removing the interactive form data structure often shrinks the file slightly (5–20%). However, if your document has many complex annotations, the flattened graphics can occasionally be slightly larger. Use Compress PDF afterwards if file size is a priority.',
      },
      {
        question: 'Should I flatten before or after adding a password?',
        answer: 'Flatten first, then protect with a password using Protect PDF. Flattening locks the content; password protection restricts access. Combining both gives you maximum security for sensitive documents.',
      },
    ],
    howToAction: 'Upload your PDF and click Flatten — the operation completes in seconds with no configuration needed',
  },

  'protect-pdf': {
    guide: { href: '/blog/pdf-security-encryption-guide', title: 'PDF Security and Encryption: A Complete Guide' },
    metaDescription:
      'Password-protect your PDF with AES-256 encryption. Restrict unauthorized viewing, copying, and printing. Free online PDF protection tool, no account required.',
    keywords: [
      'protect pdf', 'password protect pdf', 'encrypt pdf online free',
      'add password to pdf', 'lock pdf with password', 'secure pdf free',
    ],
    faqs: [
      {
        question: 'What encryption is used to protect the PDF?',
        answer: 'PDFworks applies AES-256 encryption — the same standard used in banking and government systems. The PDF cannot be opened without the correct password.',
      },
      {
        question: 'Can I restrict printing and copying even with a password?',
        answer: 'Yes. The protection also restricts copying, modifying, and annotating. Recipients can view the document with the password but cannot copy text or make changes.',
      },
      {
        question: 'Will I be able to remove the password later?',
        answer: 'Yes — use the Unlock PDF tool with the same password to remove protection at any time.',
      },
    ],
    howToAction: 'Enter a strong password and click Protect PDF',
  },

  'unlock-pdf': {
    guide: { href: '/blog/pdf-security-encryption-guide', title: 'PDF Security and Encryption: A Complete Guide' },
    metaDescription:
      'Remove password protection from PDF files you own — instantly unlock PDFs so you can edit and share them freely. Free, no account, runs in your browser.',
    keywords: [
      'unlock pdf', 'remove pdf password', 'decrypt pdf online', 'unlock pdf free',
      'remove password from pdf', 'pdf password remover', 'unsecure pdf',
    ],
    faqs: [
      {
        question: 'Do I need the original password to unlock a PDF?',
        answer: 'Yes. PDFworks requires the document password to decrypt and save the unlocked version. This tool is designed for unlocking files you own and have authorized access to.',
      },
      {
        question: 'Is my PDF safe when I unlock it?',
        answer: 'Unlocking runs entirely in your browser — your file is never sent to any server. The unlocked PDF is only saved to your device.',
      },
    ],
    howToAction: 'Enter the document password and click Unlock PDF',
  },

  'sign-pdf': {
    metaDescription:
      'Draw or type your signature and place it anywhere on a PDF. Free electronic signature tool — no plugins, no account, works in any browser on desktop or mobile.',
    keywords: [
      'sign pdf online', 'electronic signature pdf', 'e-sign pdf free', 'draw signature pdf',
      'digital signature pdf online', 'sign pdf free no account', 'esign pdf',
    ],
    faqs: [
      {
        question: 'Is an electronic signature legally valid?',
        answer: 'Electronic signatures are legally recognized in most countries under laws like the US ESIGN Act and EU eIDAS. For contracts requiring qualified electronic signatures (QES), a dedicated legally-certified service may be needed.',
      },
      {
        question: 'Can I save my signature for future use?',
        answer: 'No. Your signature exists only while the page is open and is never saved or sent anywhere. Close the tab and it is gone, so you will draw it again next time. While the page is open you can reuse it as often as you like.',
      },
      {
        question: 'Can multiple people sign the same document?',
        answer: 'Yes — download the signed PDF and send it to the next signer, who can add their signature using the same tool.',
      },
    ],
    howToAction: 'Draw or type your signature, then click on the page to place it',
  },



  'create-fillable-pdf': {
    title: 'Create Fillable PDF Form – Make a PDF Fillable Online, Free',
    metaDescription:
      'Make any PDF fillable for free. Add text fields, checkboxes, dates and dropdowns, then download an editable PDF form. No Acrobat, no signup, nothing uploaded.',
    keywords: [
      'create fillable pdf', 'make pdf fillable', 'how to make a pdf form fillable', 'fillable pdf form',
      'create fillable pdf form free', 'pdf form creator', 'editable pdf form', 'make a fillable pdf',
      'add text field to pdf', 'add checkbox to pdf', 'pdf fillable forms', 'create fillable forms',
      'fillable pdf without acrobat',
    ],
    faqs: [
      {
        question: 'How do I make a PDF form fillable for free?',
        answer: 'Upload the PDF to Create Fillable PDF, scroll to a page and pick a field type: text field, text area, date, checkbox or dropdown. Drag each field over the blank line or box it belongs to and resize it from the corners. Click Create fillable PDF and download the file. It works in Adobe Reader, Chrome, Edge, Firefox, macOS Preview and most phone PDF apps.',
      },
      {
        question: 'Do I need Adobe Acrobat to create a fillable PDF?',
        answer: 'No. PDFworks writes standard AcroForm fields, the same kind Acrobat creates, so the form opens and fills in any modern PDF reader. You do not need an Acrobat subscription or an account.',
      },
      {
        question: 'Can I make a scanned paper form fillable?',
        answer: 'Yes. A scan is just a picture of the page, so draw a field over each blank line or box. The scan stays the background and people type on top of it.',
      },
      {
        question: 'Will the existing fields in my PDF be kept?',
        answer: 'Yes. Fields already in the file stay as they are, and new fields get names that do not clash with them.',
      },
      {
        question: 'Is my PDF uploaded?',
        answer: 'No. The form is built inside your browser with JavaScript. The file never leaves your device.',
      },
    ],
    howToAction: 'Add text fields, checkboxes, dates and dropdowns, place them on the page, then click Create fillable PDF',
    related: ['pdf-form-filler', 'sign-pdf', 'flatten-pdf', 'protect-pdf'],
    guide: { href: '/blog/create-fillable-pdf-forms', title: 'How to Create Fillable PDF Forms (Free, No Acrobat)' },
  },

  'pdf-form-filler': {
    metaDescription:
      'Fill out interactive PDF forms online without Adobe Acrobat. Enter text, check boxes, select dropdowns, and sign — download the completed form. Free, no account.',
    keywords: [
      'fill pdf form online', 'pdf form filler free', 'fill out pdf online',
      'complete pdf form', 'editable pdf filler', 'fill pdf online free',
    ],
    faqs: [
      {
        question: 'Can I fill any PDF form, or only digital forms?',
        answer: 'Interactive PDF forms (with clickable fields) are supported. For scanned paper forms without digital fields, use Sign PDF to place your signature, or print and fill them in by hand.',
      },
      {
        question: 'Does the form data stay on my device?',
        answer: 'Yes. Form filling runs in your browser — no data is sent to any server.',
      },
      {
        question: 'My PDF has no fields to click. How do I make it fillable?',
        answer: 'Use Create Fillable PDF first. Place text fields, checkboxes and dropdowns over the blank lines, download the new file, then fill it in here or in any PDF reader.',
      },
    ],
    howToAction: 'Click on form fields to fill them in, then click Download',
    related: ['create-fillable-pdf', 'sign-pdf', 'flatten-pdf', 'merge-pdf'],
    guide: { href: '/blog/create-fillable-pdf-forms', title: 'How to Create Fillable PDF Forms' },
  },

  'strip-metadata': {
    metaDescription:
      'See and permanently remove hidden author name, creation date, software, GPS, and revision history from PDFs before sharing. One click to clean — free, no account required.',
    keywords: [
      'strip pdf metadata', 'remove pdf metadata', 'clean pdf metadata online free',
      'remove author from pdf', 'delete pdf document properties', 'hide pdf author name',
      'pdf metadata remover free', 'anonymize pdf online', 'pdf privacy cleaner',
      'how to remove metadata from pdf before sending', 'remove personal info from pdf',
      'remove creation date from pdf', 'pdf document properties remover',
      'scrub pdf metadata', 'clean pdf before sharing',
    ],
    faqs: [
      {
        question: 'What personal data is hidden inside a PDF?',
        answer: 'PDFs routinely carry: your full name and organization (embedded automatically by Word, Excel, and Acrobat when you save), creation and last-modified timestamps, the software and version that created the file (e.g. "Microsoft Word 16.0" or "Adobe Acrobat Pro 2023"), GPS coordinates if scanned from a mobile device, revision history including previous author names, and any custom document properties set by your organization\'s IT templates. None of this is visible when you read the PDF, but anyone can see it by opening Document Properties.',
      },
      {
        question: 'Why strip metadata before sending a PDF?',
        answer: 'Real-world reasons include: (1) A freelancer submitting a proposal doesn\'t want the client seeing the internal document filename or company name of the agency behind the work. (2) A journalist protecting a source strips the author field before publishing leaked documents. (3) A legal team removes draft timestamps that could reveal when a contract was actually written. (4) A business strips software information to avoid revealing IT infrastructure to competitors. Metadata removal takes under a second — it is a basic privacy hygiene step before any external share.',
      },
      {
        question: 'Does removing metadata affect the PDF content or formatting?',
        answer: 'No. Metadata is stored in a separate section of the PDF file, completely independent of the visual content. Stripping it removes only the hidden property fields — all text, images, links, bookmarks, fonts, and page layout remain byte-for-byte identical.',
      },
      {
        question: 'Is this different from using a PDF app to "save as"?',
        answer: '"Save as" in most PDF editors preserves all existing metadata and may even add new fields (such as the editor\'s software name and current date). Dedicated metadata stripping using PDFworks performs a deliberate wipe of all XMP, DocInfo, and custom metadata streams — something "save as" does not do.',
      },
    ],
    howToAction: 'Upload your PDF to see all hidden metadata fields, review what will be removed, then click Strip All Metadata to clean the file',
  },

  // ── Convert Tools ──────────────────────────────────────────────────────────

  'pdf-to-word': {
    title: 'PDF to Word – Convert PDF to Editable DOCX Online, Free',
    metaDescription:
      'Convert PDF to editable Word document (.docx) while preserving formatting, tables, and images. Free online PDF to Word converter — no email, no account required.',
    keywords: [
      'pdf to word', 'convert pdf to word', 'pdf to docx free', 'pdf to word online',
      'pdf to word converter free', 'extract word from pdf', 'pdf to doc',
    ],
    faqs: [
      {
        question: 'Will the Word document look exactly like my PDF?',
        answer: 'Formatting is preserved as closely as possible, including fonts, tables, columns, and images. Complex multi-column layouts or unusual fonts may need minor manual adjustments.',
      },
      {
        question: 'Can I convert a scanned PDF to Word?',
        answer: 'Not directly. A scanned PDF is just pictures of pages, so there is no text to carry over, and the tool tells you so. Use PDF OCR to read the text from it as a .txt file.',
      },
    ],
    howToAction: 'Upload your PDF and click Convert to Word',
    guide: { href: '/blog/pdf-to-word-guide', title: 'PDF to Word Conversion: The Complete Guide' },
  },

  'word-to-pdf': {
    guide: { href: '/blog/pdf-vs-docx', title: 'PDF vs DOCX: Key Differences Explained' },
    metaDescription:
      'Convert Word documents (.doc/.docx) to PDF online — maintains fonts, formatting, images, and tables exactly. Free Word to PDF converter, no account, instant download.',
    keywords: [
      'word to pdf', 'convert word to pdf', 'docx to pdf free', 'word to pdf online',
      'doc to pdf converter', 'microsoft word to pdf', 'word file to pdf',
    ],
    faqs: [
      {
        question: 'Does Word to PDF preserve all fonts?',
        answer: 'The layout is kept: pages are drawn the way your document looks and saved as images. That also means the text in the PDF is not selectable and fonts are not embedded.',
      },
      {
        question: 'Can I convert DOCX and older .doc files?',
        answer: 'Only .docx (Word 2007 and newer). Re-save older .doc files as .docx in Word first.',
      },
    ],
    howToAction: 'Upload your Word file and click Convert to PDF',
  },

  'ppt-to-pdf': {
    metaDescription:
      'Convert PowerPoint presentations (.pptx) to PDF online — one PDF page per slide. Free PPT to PDF converter that runs in your browser: no upload, no signup.',
    keywords: [
      'ppt to pdf', 'pptx to pdf', 'convert powerpoint to pdf', 'powerpoint to pdf free',
      'ppt to pdf online', 'presentation to pdf',
    ],
    faqs: [
      {
        question: 'Will the PDF look exactly like my slides?',
        answer: 'Close for most decks: text, shapes, pictures, tables and backgrounds are drawn for you. Charts, SmartArt, gradients, animations and fonts that are not on your device may look different. For a pixel-perfect result, use Save as PDF in PowerPoint.',
      },
      {
        question: 'Is my presentation uploaded to a server?',
        answer: 'No. The conversion runs entirely in your browser, so your file never leaves your device.',
      },
      {
        question: 'Can I convert older .ppt files?',
        answer: 'Only .pptx (PowerPoint 2007 and newer). Re-save older .ppt files as .pptx in PowerPoint first.',
      },
    ],
    howToAction: 'Upload your PowerPoint file and click Convert to PDF',
  },

  'pdf-to-ppt': {
    metaDescription:
      'Convert PDF to a PowerPoint presentation (.pptx) — one slide per page, layout preserved exactly. Free PDF to PowerPoint converter that runs in your browser: no upload, no signup.',
    keywords: [
      'pdf to powerpoint', 'pdf to ppt free', 'convert pdf to pptx', 'pdf to presentation',
      'pdf to powerpoint online', 'pdf to ppt converter free',
    ],
    faqs: [
      {
        question: 'Can I edit the slides after converting from PDF?',
        answer: 'You get a real .pptx file that opens in PowerPoint, Keynote, or Google Slides, with one slide per PDF page. Each page is placed as a high-quality image so the layout is preserved exactly; the page text is added to the speaker notes so you can copy it. Text is not live-editable on the slide itself.',
      },
      {
        question: 'Is my PDF uploaded to a server?',
        answer: 'No. The conversion runs entirely in your browser, so your file never leaves your device.',
      },
      {
        question: 'Is there a page limit?',
        answer: 'PDFs up to 200 pages are supported. For larger files, split the PDF first.',
      },
    ],
    howToAction: 'Upload your PDF and click Convert to PowerPoint',
  },

  'pdf-to-excel': {
    metaDescription:
      'Extract tables from PDF and convert to editable Excel spreadsheet (.xlsx). Free PDF to Excel converter that handles complex tables — no account, instant download.',
    keywords: [
      'pdf to excel', 'convert pdf to excel', 'pdf to xlsx free', 'extract table from pdf',
      'pdf to spreadsheet', 'pdf table to excel online', 'pdf to excel converter free',
    ],
    faqs: [
      {
        question: 'Can it extract tables from scanned PDFs?',
        answer: 'No. A scanned PDF has no text to read, so the tool tells you so. Use PDF OCR to read the text from it as a .txt file.',
      },
      {
        question: 'What if my PDF has multiple tables on one page?',
        answer: 'Each page becomes its own sheet. Lines of text are split into columns wherever there is a wide gap, which works best for clearly laid-out tables.',
      },
    ],
    howToAction: 'Upload your PDF and click Convert to Excel',
  },

  'excel-to-pdf': {
    metaDescription:
      'Convert Excel spreadsheets (.xls/.xlsx) to PDF with formatting, formulas-as-values, and print area preserved. Free online Excel to PDF converter, no account.',
    keywords: [
      'excel to pdf', 'convert excel to pdf', 'xlsx to pdf free', 'spreadsheet to pdf',
      'excel to pdf online', 'xls to pdf converter', 'excel to pdf free',
    ],
    faqs: [
      {
        question: 'Are formulas preserved when converting Excel to PDF?',
        answer: 'Calculated values are preserved, but formulas themselves are not — the PDF shows the result, not the formula.',
      },
    ],
    howToAction: 'Upload your Excel file and click Convert to PDF',
  },

  'pdf-to-jpg': {
    guide: { href: '/blog/extract-images-from-pdf', title: 'How to Extract Images from PDF Files' },
    metaDescription:
      'Convert PDF pages to high-quality JPG images — each page becomes a separate image file. Free PDF to JPG converter, choose DPI quality, no account required.',
    keywords: [
      'pdf to jpg', 'convert pdf to jpg', 'pdf to image free', 'pdf to jpeg online',
      'export pdf pages as images', 'pdf to jpg converter free', 'pdf to png online',
    ],
    faqs: [
      {
        question: 'How do I convert a multi-page PDF to separate images?',
        answer: 'Upload your PDF and every page becomes its own JPG. All of them come together in one ZIP file.',
      },
      {
        question: 'Can I control the image resolution (DPI)?',
        answer: 'Pages are rendered at about 150 DPI (never more than 4000 pixels on the longest side), a good balance for screens and most printing.',
      },
    ],
    howToAction: 'Choose image quality and click Convert to JPG',
  },

  'jpg-to-pdf': {
    metaDescription:
      'Turn JPG, PNG, BMP, GIF, and TIFF images into a single PDF document. Arrange multiple photos into a PDF. Free, no account, instant — works on any device.',
    keywords: [
      'jpg to pdf', 'image to pdf', 'convert jpg to pdf free', 'photos to pdf',
      'multiple images to pdf', 'jpg to pdf online', 'png to pdf converter free',
    ],
    faqs: [
      {
        question: 'Can I combine multiple images into one PDF?',
        answer: 'Yes. Add several images and each one becomes a page, in the order you added them.',
      },
      {
        question: 'Which image formats are supported?',
        answer: 'JPG, PNG, WebP, GIF and BMP.',
      },
    ],
    howToAction: 'Upload your images, drag to reorder, then click Convert to PDF',
  },

  'html-to-pdf': {
    metaDescription:
      'Convert any web page or HTML file to a PDF document. Preserve styling, images, and layout. Free HTML to PDF converter — paste a URL or upload an HTML file.',
    keywords: [
      'html to pdf', 'convert html to pdf', 'web page to pdf', 'url to pdf online free',
      'html file to pdf', 'save webpage as pdf', 'html to pdf converter free',
    ],
    faqs: [
      {
        question: 'Can I convert a live website URL to PDF?',
        answer: 'No. Upload an .html file instead. Pages are never fetched from the web, which keeps everything on your device.',
      },
      {
        question: 'Are JavaScript-rendered pages supported?',
        answer: 'The file is drawn as it is: HTML and CSS are supported, scripts are not run, and the pages are saved as images (the text is not selectable).',
      },
    ],
    howToAction: 'Enter a URL or upload an HTML file and click Convert to PDF',
  },

  'markdown-to-pdf': {
    metaDescription:
      'Convert Markdown (.md) files to formatted PDF documents. Preview your Markdown as a styled PDF instantly. Free, no account, runs in browser.',
    keywords: [
      'markdown to pdf', 'convert markdown to pdf', 'md to pdf free', 'markdown pdf export',
      'markdown to pdf online', 'render markdown as pdf',
    ],
    faqs: [
      {
        question: 'Which Markdown features are supported?',
        answer: 'Standard Markdown (headings, bold, italic, lists, tables, code blocks, blockquotes, links and images) plus GitHub extensions such as task lists and strikethrough. The pages are saved as images, so the text in the PDF is not selectable.',
      },
    ],
    howToAction: 'Paste or upload your Markdown content and click Convert to PDF',
  },

  // ── Image Tools ────────────────────────────────────────────────────────────

  'image-compress': {
    metaDescription:
      'Compress JPG, PNG, WebP, and GIF images online — reduce file size by 50-90% without visible quality loss. Free bulk image compressor, no account required.',
    keywords: [
      'compress image', 'compress jpg online', 'compress png free', 'image compressor online',
      'reduce image size', 'shrink image file', 'image optimizer free',
    ],
    faqs: [
      {
        question: 'How much can images be compressed?',
        answer: 'Photos (JPG) typically shrink 50-80% with little visible loss. PNG files are not recompressed with loss, so their size may not change. Convert them to JPG or WebP first for bigger savings.',
      },
      {
        question: 'Is there a file size limit?',
        answer: 'It runs in your browser, so the limit is your device\'s memory. Very large images (roughly over 100 megapixels) may not fit, and the tool tells you so instead of crashing.',
      },
    ],
    howToAction: 'Upload your images and click Compress — adjust quality slider if needed',
  },

  'heic-to-jpg': {
    metaDescription:
      'Convert iPhone HEIC/HEIF photos to JPG or PNG format online — no software needed. Upload and download instantly. Free HEIC to JPG converter, no account required.',
    keywords: [
      'heic to jpg', 'convert heic to jpg free', 'heic to jpeg online', 'iphone photo to jpg',
      'heif to jpg converter', 'open heic file online', 'heic converter free',
    ],
    faqs: [
      {
        question: 'Why can\'t I open HEIC files on Windows or older devices?',
        answer: 'HEIC is Apple\'s photo format used in iPhones running iOS 11+. Windows and Android do not natively support it. Converting to JPG makes photos universally compatible.',
      },
      {
        question: 'Is quality preserved when converting HEIC to JPG?',
        answer: 'Yes. The conversion uses high-quality settings that preserve the visual quality of your iPhone photos.',
      },
    ],
    howToAction: 'Upload your HEIC photos and click Convert to JPG',
  },

  'image-resize': {
    metaDescription:
      'Resize images to any exact dimension or percentage — maintains aspect ratio automatically. Supports JPG, PNG, WebP, GIF. Free online image resizer, no signup needed.',
    keywords: [
      'resize image', 'resize image online free', 'change image size', 'image resizer online',
      'resize photo free', 'scale image online', 'reduce image dimensions',
    ],
    faqs: [
      {
        question: 'Can I resize images to an exact pixel size?',
        answer: 'Yes. Enter a width, a height, or both, in pixels. If you enter only one, the other is worked out to keep the proportions. There is no percentage option.',
      },
      {
        question: 'Does resizing reduce image quality?',
        answer: 'Reducing size (downscaling) maintains quality. Enlarging images (upscaling) can reduce sharpness — for best results, avoid upscaling more than 2x.',
      },
    ],
    howToAction: 'Set the target dimensions or percentage and click Resize',
  },

  'strip-exif': {
    guide: { href: '/blog/how-to-remove-exif-data-from-photos', title: 'How to Remove EXIF Data from Photos' },
    metaDescription:
      'See the GPS location, camera model, and timestamps hidden in your photos — then remove them in one click. Free EXIF cleaner, supports JPG, PNG, WebP, HEIC. No account.',
    keywords: [
      'strip exif', 'remove exif data', 'delete metadata from photo', 'remove gps from photo',
      'exif remover online', 'strip image metadata free', 'clean photo metadata',
      'remove location from photo before posting', 'delete camera info from image',
      'photo privacy tool', 'remove gps data from jpg', 'exif data cleaner free',
      'how to remove exif data from photo', 'strip metadata from image online',
    ],
    faqs: [
      {
        question: 'What EXIF data is removed?',
        answer: 'All EXIF metadata is stripped: GPS coordinates (latitude, longitude, altitude), camera make and model, lens model, shutter speed, aperture, ISO, focal length, date and time taken, software used, and the artist or copyright field — which often contains your real name.',
      },
      {
        question: 'Why should I strip EXIF data before sharing photos?',
        answer: 'Photos taken with a smartphone embed precise GPS coordinates by default. Anyone who downloads the file can see the exact address where it was taken — including your home, workplace, or daily routine. Social platforms strip EXIF on upload, but direct file shares (email, WhatsApp, Discord) do not.',
      },
      {
        question: 'Does stripping EXIF data affect image quality or appearance?',
        answer: 'The image is re-saved at high quality, so it looks the same, but it is not a byte-for-byte copy. The visible picture is unchanged; only the hidden data is gone.',
      },
    ],
    howToAction: 'Review the EXIF data found in your photo, then click Strip All Metadata',
  },

  'image-convert': {
    guide: { href: '/blog/jpeg-vs-png-vs-webp', title: 'JPEG vs PNG vs WebP: Which Image Format Should You Use?' },
    metaDescription:
      'Convert images between PNG, JPG, WebP, BMP, GIF, and more. Batch conversion supported. Free online image converter — no account, instant, runs in your browser.',
    keywords: [
      'image converter', 'convert image format', 'png to webp', 'jpg to png online free',
      'convert image online', 'webp to jpg', 'image format converter free',
    ],
    faqs: [
      {
        question: 'Which image formats can I convert between?',
        answer: 'Output can be JPG, PNG, WebP or BMP. JPG, PNG, WebP, GIF and BMP files can be used as input.',
      },
      {
        question: 'Can I batch convert multiple images at once?',
        answer: 'Yes. Use batch mode to convert several images in one go.',
      },
    ],
    howToAction: 'Upload your images, select the target format, and click Convert',
  },

  'png-to-jpg': {
    metaDescription:
      'Convert PNG images to JPG to reduce file size for the web. Adjustable quality setting. Free PNG to JPG converter — instant, no account, runs in your browser.',
    keywords: [
      'png to jpg', 'convert png to jpg', 'png to jpeg free', 'png to jpg online',
      'png to jpg converter', 'change png to jpg', 'save png as jpg',
    ],
    faqs: [
      {
        question: 'Will I lose transparency when converting PNG to JPG?',
        answer: 'Yes. JPG does not support transparency. Transparent areas in PNG files are converted to white (or a specified background color) in the JPG output.',
      },
      {
        question: 'Why convert PNG to JPG?',
        answer: 'JPG files are typically 60-80% smaller than equivalent PNGs, making them better for photos and web images where transparency is not needed.',
      },
    ],
    howToAction: 'Upload your PNG files, adjust quality, and click Convert to JPG',
  },

  // ── Document Tools ─────────────────────────────────────────────────────────

  'ocr-image-to-text': {
    guide: { href: '/blog/how-to-extract-text-from-image-ocr', title: 'How to Extract Text from an Image (Free OCR Guide)' },
    metaDescription:
      'Extract text from photos, screenshots, and scanned images using OCR. Supports 40+ languages. Free image-to-text converter — no account, instant, runs in browser.',
    keywords: [
      'image to text', 'ocr online free', 'extract text from image', 'photo to text',
      'screenshot to text', 'ocr image online', 'optical character recognition free',
    ],
    faqs: [
      {
        question: 'What image formats does OCR support?',
        answer: 'JPG, PNG, WebP and TIFF.',
      },
      {
        question: 'How accurate is the OCR?',
        answer: 'Clean, printed text in a sharp, high-resolution image is usually read very accurately. Blurry photos, unusual fonts and handwriting are much less reliable.',
      },
    ],
    howToAction: 'Upload your image, select the language, and click Extract Text',
  },

  'csv-to-json': {
    metaDescription:
      'Convert CSV files to JSON and JSON to CSV online. Choose array or object output format. Free CSV↔JSON converter, instant preview, no account required.',
    keywords: [
      'csv to json', 'convert csv to json free', 'json to csv online', 'csv json converter',
      'parse csv to json', 'csv to json online tool', 'json to csv converter free',
    ],
    faqs: [
      {
        question: 'Can I convert JSON back to CSV?',
        answer: 'No, this tool only converts CSV to JSON.',
      },
      {
        question: 'How are CSV headers handled in the JSON output?',
        answer: 'The first row is always used as the column names, and they become the keys in the JSON output.',
      },
    ],
    howToAction: 'Paste or upload your CSV/JSON, then click Convert',
  },

  'markdown-editor': {
    metaDescription:
      'Write and preview Markdown in real time. Export to HTML or PDF. Full-featured online Markdown editor with syntax highlighting and live preview. Free, no account.',
    keywords: [
      'markdown editor online', 'markdown previewer', 'online markdown editor free',
      'write markdown online', 'markdown to html editor', 'markdown live preview',
    ],
    faqs: [
      {
        question: 'Which Markdown syntax is supported?',
        answer: 'GitHub Flavored Markdown: headings, lists, tables, task lists, strikethrough, links, images and code blocks are all drawn in the Preview tab.',
      },
      {
        question: 'Can I export my Markdown as a PDF?',
        answer: 'Yes. Click Export PDF to save the rendered document as a PDF (the pages are saved as images).',
      },
    ],
    howToAction: 'Write Markdown in the left pane — the preview updates in real time on the right',
  },
}

export function getToolSeo(toolId: string): ToolSeo | null {
  return data[toolId] ?? null
}
