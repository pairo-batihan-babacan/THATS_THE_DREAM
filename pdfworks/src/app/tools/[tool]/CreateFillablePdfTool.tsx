'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { OutputNameField, resolveOutputName } from './outputName'
import { useToolDropzone } from './useToolDropzone'
import {
  Upload, Loader2, CheckCircle, Download, Copy, Trash2, ArrowLeft,
  Type, AlignLeft, CheckSquare, ChevronDownSquare, CalendarDays,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { loadPdfJs } from '@/lib/pdfjs'
import type { PDFField, PDFFont, PDFOperator, PDFTextField, PDFWidgetAnnotation } from 'pdf-lib'

// Turns an ordinary PDF into a fillable form: the user places text boxes,
// checkboxes and dropdowns over the page, and pdf-lib writes them as real
// AcroForm fields that work in Acrobat Reader, browsers, Preview and phones.

interface PageImg {
  src: string
  aspect: number // width / height as displayed
  wPt: number    // displayed width in PDF points
  hPt: number    // displayed height in PDF points
}

type FieldType = 'text' | 'multiline' | 'date' | 'checkbox' | 'dropdown'

interface Field {
  id: string
  type: FieldType
  name: string
  page: number   // 0-based
  x: number      // left, fraction of page width
  y: number      // top, fraction of page height
  w: number      // fraction of page width
  h: number      // fraction of page height
  required: boolean
  fontSize: number // 0 = auto
  options: string[] // dropdown choices
  hint: string      // faded text shown inside the box until it is filled
  nameTouched: boolean // false while the name still follows the hint
}

// Field types that show the hint as faded text inside the box
const HINT_IN_BOX: FieldType[] = ['text', 'multiline', 'date', 'dropdown']

/** Keep only characters the built-in Helvetica can draw (ş → s, ğ → g, ı → i, …) */
function drawable(s: string, encode: (t: string) => unknown): string {
  return Array.from(s).map((ch) => {
    try { encode(ch); return ch } catch { /* fall through */ }
    const plain = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').replace('ı', 'i')
    try { encode(plain); return plain } catch { return '' }
  }).join('')
}

type Corner = 'nw' | 'ne' | 'sw' | 'se'

const FIELD_TYPES: { type: FieldType; label: string; Icon: LucideIcon; wPt: number; hPt: number }[] = [
  { type: 'text',      label: 'Text field',  Icon: Type,              wPt: 200, hPt: 22 },
  { type: 'multiline', label: 'Text area',   Icon: AlignLeft,         wPt: 260, hPt: 70 },
  { type: 'date',      label: 'Date',        Icon: CalendarDays,      wPt: 110, hPt: 22 },
  { type: 'checkbox',  label: 'Checkbox',    Icon: CheckSquare,       wPt: 14,  hPt: 14 },
  { type: 'dropdown',  label: 'Dropdown',    Icon: ChevronDownSquare, wPt: 160, hPt: 22 },
]

const TYPE_LABEL: Record<FieldType, string> = {
  text: 'Text', multiline: 'Text area', date: 'Date', checkbox: 'Checkbox', dropdown: 'Dropdown',
}

const MIN_PT = 8
const uid = () => Math.random().toString(36).slice(2, 10)
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))

export default function CreateFillablePdfTool({
  header,
  footer,
}: {
  header: React.ReactNode
  footer?: React.ReactNode
}) {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<PageImg[]>([])
  const [existingNames, setExistingNames] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [loadInfo, setLoadInfo] = useState({ done: 0, total: 0 })
  const [error, setError] = useState('')
  const [fields, setFields] = useState<Field[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null) // box whose hint is being typed in place
  const [highlight, setHighlight] = useState(true)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [outputUrl, setOutputUrl] = useState('')
  useEffect(() => () => { if (outputUrl) URL.revokeObjectURL(outputUrl) }, [outputUrl])
  const [outputName, setOutputName] = useState('')
  const [customName, setCustomName] = useState('')
  const finalName = resolveOutputName(customName, outputName)

  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const fieldRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const counters = useRef<Record<FieldType, number>>({ text: 0, multiline: 0, date: 0, checkbox: 0, dropdown: 0 })
  const drag = useRef<null | {
    kind: 'move' | 'resize'
    id: string
    offX: number; offY: number
    corner?: Corner
    anchorX?: number; anchorY?: number
    page: number
  }>(null)
  const fieldsRef = useRef<Field[]>([])
  fieldsRef.current = fields
  const pagesRef = useRef<PageImg[]>([])
  pagesRef.current = pages

  const selected = fields.find((f) => f.id === selectedId) || null

  // ── Loading ─────────────────────────────────────────────────────────────────
  const onDrop = useCallback(async (files: File[]) => {
    if (!files[0]) return
    setFile(files[0])
    setLoading(true)
    setError('')
    setPages([])
    setFields([])
    setSelectedId(null)
    setDone(false)
    counters.current = { text: 0, multiline: 0, date: 0, checkbox: 0, dropdown: 0 }
    try {
      const buf = await files[0].arrayBuffer()
      // Field names already in the file, so new ones never collide with them
      try {
        const { PDFDocument } = await import('pdf-lib')
        const doc = await PDFDocument.load(buf.slice(0), { ignoreEncryption: true })
        setExistingNames(doc.getForm().getFields().map((f) => f.getName()))
      } catch { setExistingNames([]) }

      const pdfjsLib = await loadPdfJs()
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise
      const out: PageImg[] = []
      setLoadInfo({ done: 0, total: doc.numPages })
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const vp = page.getViewport({ scale: 1 })
        const scale = Math.min(1.6, 1000 / vp.width)
        const svp = page.getViewport({ scale })
        const cv = document.createElement('canvas')
        cv.width = svp.width; cv.height = svp.height
        // Draw the page without its existing form widgets' interactivity; they still show as printed
        await page.render({ canvas: cv, viewport: svp }).promise
        out.push({ src: cv.toDataURL('image/jpeg', 0.92), aspect: svp.width / svp.height, wPt: vp.width, hPt: vp.height })
        page.cleanup()
        setLoadInfo({ done: i, total: doc.numPages })
      }
      setPages(out)
      doc.loadingTask.destroy()
    } catch {
      setError('This PDF could not be opened. It may be damaged or password protected. If it is locked, remove the password with Unlock PDF first.')
    }
    setLoading(false)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useToolDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop,
  })

  // ── Adding fields ───────────────────────────────────────────────────────────
  const visiblePage = () => {
    const mid = window.innerHeight / 2
    let best = 0, bestD = Infinity
    pageRefs.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      const d = mid >= r.top && mid <= r.bottom ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid))
      if (d < bestD) { bestD = d; best = i }
    })
    return best
  }

  const nextName = (type: FieldType) => {
    const taken = new Set([...existingNames, ...fieldsRef.current.map((f) => f.name)])
    let n = counters.current[type]
    let name = ''
    do { n += 1; name = `${TYPE_LABEL[type]} ${n}` } while (taken.has(name))
    counters.current[type] = n
    return name
  }

  const addField = (type: FieldType) => {
    const spec = FIELD_TYPES.find((t) => t.type === type)!
    const page = visiblePage()
    const pg = pagesRef.current[page]
    if (!pg) return
    const w = clamp(spec.wPt / pg.wPt, 0.02, 0.9)
    const h = clamp(spec.hPt / pg.hPt, 0.01, 0.5)
    const el = pageRefs.current[page]
    let cy = 0.5
    if (el) {
      const r = el.getBoundingClientRect()
      cy = clamp((window.innerHeight / 2 - r.top) / Math.max(r.height, 1), 0.05, 0.95)
    }
    // Stagger new fields a little so several added in a row do not stack exactly
    const offset = (fieldsRef.current.filter((f) => f.page === page).length % 6) * 0.03
    const field: Field = {
      id: uid(),
      type,
      name: nextName(type),
      page,
      x: clamp(0.5 - w / 2 + offset, 0, 1 - w),
      y: clamp(cy - h / 2 + offset, 0, 1 - h),
      w, h,
      required: false,
      fontSize: 0,
      options: type === 'dropdown' ? ['Option 1', 'Option 2', 'Option 3'] : [],
      hint: type === 'date' ? 'mm/dd/yyyy' : '',
      nameTouched: false,
    }
    setFields((prev) => [...prev, field])
    setSelectedId(field.id)
    // Text-like boxes open straight into "type the hint" mode
    if (type === 'checkbox') requestAnimationFrame(() => fieldRefs.current[field.id]?.focus({ preventScroll: true }))
    else setEditingId(field.id)
  }

  /** Change the hint; the field name follows it until the user renames the field */
  const setHint = (f: Field, hint: string) =>
    update(f.id, f.nameTouched || !hint.trim() ? { hint } : { hint, name: hint.trim().slice(0, 60) })

  const update = (id: string, patch: Partial<Field>) =>
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))

  const removeSelected = () => {
    if (!selectedId) return
    setFields((prev) => prev.filter((f) => f.id !== selectedId))
    setSelectedId(null)
  }

  const duplicateSelected = () => {
    if (!selected) return
    const copy: Field = {
      ...selected,
      id: uid(),
      name: nextName(selected.type),
      nameTouched: true,
      y: clamp(selected.y + selected.h + 0.01, 0, 1 - selected.h),
      options: [...selected.options],
    }
    setFields((prev) => [...prev, copy])
    setSelectedId(copy.id)
  }

  // ── Pointer interaction ─────────────────────────────────────────────────────
  const onPointerMove = useCallback((e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    e.preventDefault()
    const f = fieldsRef.current.find((q) => q.id === d.id)
    if (!f) return

    if (d.kind === 'move') {
      let target = d.page
      for (let i = 0; i < pageRefs.current.length; i++) {
        const el = pageRefs.current[i]
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (e.clientY >= r.top && e.clientY <= r.bottom) { target = i; break }
      }
      d.page = target
      const el = pageRefs.current[target]
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = clamp((e.clientX - d.offX - r.left) / r.width, 0, 1 - f.w)
      const y = clamp((e.clientY - d.offY - r.top) / r.height, 0, 1 - f.h)
      setFields((prev) => prev.map((q) => (q.id === d.id ? { ...q, page: target, x, y } : q)))
    } else {
      const el = pageRefs.current[f.page]
      const pg = pagesRef.current[f.page]
      if (!el || !pg) return
      const r = el.getBoundingClientRect()
      const px = clamp(e.clientX - r.left, 0, r.width)
      const py = clamp(e.clientY - r.top, 0, r.height)
      const ax = d.anchorX!, ay = d.anchorY!
      const minW = (MIN_PT / pg.wPt) * r.width
      const minH = (MIN_PT / pg.hPt) * r.height
      const wPx = Math.max(Math.abs(px - ax), minW)
      const hPx = Math.max(Math.abs(py - ay), minH)
      const left = px < ax ? ax - wPx : ax
      const top = py < ay ? ay - hPx : ay
      const w = wPx / r.width, h = hPx / r.height
      setFields((prev) => prev.map((q) => (q.id === d.id
        ? { ...q, w, h, x: clamp(left / r.width, 0, 1 - w), y: clamp(top / r.height, 0, 1 - h) }
        : q)))
    }
  }, [])

  const endDrag = useCallback(() => {
    drag.current = null
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', endDrag)
    window.removeEventListener('pointercancel', endDrag)
  }, [onPointerMove])

  useEffect(() => () => endDrag(), [endDrag])

  const listen = () => {
    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
  }

  const beginMove = (e: React.PointerEvent, f: Field) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.preventDefault()
    e.stopPropagation()
    setSelectedId(f.id)
    const el = fieldRefs.current[f.id]
    el?.focus({ preventScroll: true })
    const r = (el as HTMLElement).getBoundingClientRect()
    drag.current = { kind: 'move', id: f.id, offX: e.clientX - r.left, offY: e.clientY - r.top, page: f.page }
    listen()
  }

  const beginResize = (e: React.PointerEvent, f: Field, corner: Corner) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedId(f.id)
    const pageEl = pageRefs.current[f.page]
    if (!pageEl) return
    const pr = pageEl.getBoundingClientRect()
    const l = f.x * pr.width, t = f.y * pr.height
    const rgt = (f.x + f.w) * pr.width, btm = (f.y + f.h) * pr.height
    const anchorX = corner === 'nw' || corner === 'sw' ? rgt : l
    const anchorY = corner === 'nw' || corner === 'ne' ? btm : t
    drag.current = { kind: 'resize', id: f.id, offX: 0, offY: 0, corner, anchorX, anchorY, page: f.page }
    listen()
  }

  const onFieldKeyDown = (e: React.KeyboardEvent, f: Field) => {
    const step = e.shiftKey ? 0.02 : 0.004
    let nx = f.x, ny = f.y
    switch (e.key) {
      case 'ArrowLeft': nx -= step; break
      case 'ArrowRight': nx += step; break
      case 'ArrowUp': ny -= step; break
      case 'ArrowDown': ny += step; break
      case 'Delete':
      case 'Backspace':
        e.preventDefault(); removeSelected(); return
      case 'Escape': setSelectedId(null); return
      case 'Enter':
        if (f.type !== 'checkbox') { e.preventDefault(); setEditingId(f.id) }
        return
      default: return
    }
    e.preventDefault()
    update(f.id, { x: clamp(nx, 0, 1 - f.w), y: clamp(ny, 0, 1 - f.h) })
  }

  // ── Saving ──────────────────────────────────────────────────────────────────
  const save = async () => {
    if (!file || fields.length === 0) return
    setSaving(true)
    setError('')
    try {
      const L = await import('pdf-lib')
      const { PDFDocument, PDFName, PDFHexString, rgb, degrees } = L
      const pdfDoc = await PDFDocument.load(await file.arrayBuffer())
      const form = pdfDoc.getForm()
      const font = form.getDefaultFont()

      // Appearance = pdf-lib's normal empty box + the hint in light grey. Viewers show this
      // until the field is filled; typing replaces it with the real value.
      const hintAppearance = (hint: string, fixedSize: number, multiline: boolean) =>
        (field: PDFTextField, widget: PDFWidgetAnnotation, f: PDFFont) => {
          const base = L.defaultTextFieldAppearanceProvider(field, widget, f)
          const baseOps = Array.isArray(base) ? base : (base as { normal: PDFOperator[] }).normal
          const rect = widget.getRectangle()
          const rotation = L.reduceRotation(widget.getAppearanceCharacteristics()?.getRotation())
          const { width, height } = L.adjustDimsForRotation(rect, rotation)
          const text = drawable(hint, (t) => f.encodeText(t))
          if (!text.trim()) return baseOps
          let size = fixedSize || (multiline ? 10 : Math.min(Math.max(height * 0.6, 6), 12))
          while (size > 5 && f.widthOfTextAtSize(text, size) > width - 6) size -= 0.5
          const y = multiline ? height - 3 - size : (height - size) / 2 + size * 0.22
          return [
            L.pushGraphicsState(), ...baseOps, L.popGraphicsState(),
            L.pushGraphicsState(),
            ...L.rotateInPlace({ ...rect, rotation }),
            L.beginText(),
            L.setFillingRgbColor(0.56, 0.6, 0.66),
            L.setFontAndSize(f.name, size),
            L.moveText(3, y),
            L.showText(f.encodeText(text)),
            L.endText(),
            L.popGraphicsState(),
          ]
        }

      /** Acrobat / Reader: show the hint in grey while the field is empty, black text once typing starts */
      const setActions = (tf: PDFTextField, hint: string, isDate: boolean) => {
        const date = (fn: string) => (isDate ? ` ${fn}("mm/dd/yyyy");` : '')
        const format = hint
          ? `if (event.value == "") { event.value = ${JSON.stringify(hint)}; event.target.textColor = color.ltGray; } else { event.target.textColor = color.black;${date('AFDate_FormatEx')} }`
          : date('AFDate_FormatEx').trim()
        const keystroke = hint ? `event.target.textColor = color.black;${date('AFDate_KeystrokeEx')}` : date('AFDate_KeystrokeEx').trim()
        if (!format && !keystroke) return
        tf.acroField.dict.set(PDFName.of('AA'), pdfDoc.context.obj({
          F: { S: 'JavaScript', JS: PDFHexString.fromText(format) },
          K: { S: 'JavaScript', JS: PDFHexString.fromText(keystroke) },
        }))
      }
      const docPages = pdfDoc.getPages()
      const used = new Set(form.getFields().map((f) => f.getName()))
      const uniqueName = (raw: string) => {
        // '.' separates parent/child in AcroForm names, so keep names flat
        const base = (raw.trim() || 'Field').replace(/\./g, '_')
        let name = base, n = 2
        while (used.has(name)) name = `${base} (${n++})`
        used.add(name)
        return name
      }

      for (const f of fields) {
        const page = docPages[f.page]
        if (!page) continue
        // pdf.js shows the crop box, so measure from it rather than the media box
        const crop = page.getCropBox()
        const pw = crop.width, ph = crop.height
        const rot = ((page.getRotation().angle % 360) + 360) % 360
        const Wd = rot === 90 || rot === 270 ? ph : pw
        const Hd = rot === 90 || rot === 270 ? pw : ph
        const w = f.w * Wd, h = f.h * Hd
        const dx = f.x * Wd, dy = f.y * Hd
        // Origin for pdf-lib's rotated widget rectangle (see rotateRectangle in pdf-lib)
        let x: number, y: number
        if (rot === 0) { x = dx; y = ph - dy - h }
        else if (rot === 90) { x = dy + h; y = dx }
        else if (rot === 180) { x = pw - dx; y = dy + h }
        else { x = pw - dy - h; y = ph - dx }
        const look = {
          x: x + crop.x, y: y + crop.y, width: w, height: h,
          rotate: degrees(rot),
          borderWidth: 1,
          borderColor: rgb(0.45, 0.5, 0.6),
          ...(highlight ? { backgroundColor: rgb(0.9, 0.94, 1) } : {}),
        }
        const name = uniqueName(f.name)
        const hint = f.hint.trim()

        let created: PDFField
        if (f.type === 'checkbox') {
          const cb = form.createCheckBox(name)
          cb.addToPage(page, look)
          created = cb
        } else if (f.type === 'dropdown') {
          const dd = form.createDropdown(name)
          const opts = f.options.map((o) => o.trim()).filter(Boolean)
          dd.addOptions(opts.length ? opts : ['Option 1'])
          dd.addToPage(page, look)
          if (f.fontSize) dd.setFontSize(f.fontSize)
          created = dd
        } else {
          const tf = form.createTextField(name)
          if (f.type === 'multiline') tf.enableMultiline()
          // Date fields get Acrobat date formatting (Reader shows a date picker; other viewers accept plain text)
          setActions(tf, hint, f.type === 'date')
          tf.addToPage(page, look)
          // Multi-line "Auto" would let viewers blow the text up to fill the box; 10 pt reads like a normal form
          if (f.fontSize || f.type === 'multiline') tf.setFontSize(f.fontSize || 10)
          if (hint) tf.updateAppearances(font, hintAppearance(hint, f.fontSize, f.type === 'multiline'))
          created = tf
        }
        if (f.required) created.enableRequired()
        // The hint is also the field's tooltip (/TU): shown on hover and read aloud by screen readers
        if (hint) created.acroField.dict.set(PDFName.of('TU'), PDFHexString.fromText(hint))
      }

      const bytes = await pdfDoc.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      if (outputUrl) URL.revokeObjectURL(outputUrl)
      setOutputUrl(URL.createObjectURL(blob))
      setOutputName(file.name.replace(/\.pdf$/i, '') + '_fillable.pdf')
      setDone(true)
    } catch {
      setError('Something went wrong while creating the form. If the PDF is password protected, unlock it first and try again.')
    }
    setSaving(false)
  }

  const startOver = () => {
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setFile(null); setPages([]); setFields([]); setSelectedId(null)
    setDone(false); setOutputUrl(''); setError('')
  }

  // ── Views ───────────────────────────────────────────────────────────────────
  const shell = 'min-h-screen bg-paper dark:bg-gray-950 flex flex-col'
  const btnPrimary = 'inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-forest dark:bg-mint text-gray-50 dark:text-gray-950 font-semibold text-sm hover:bg-leaf dark:hover:bg-green-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'
  const btnGhost = 'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full bg-sage dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-semibold text-sm hover:bg-mint dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'
  const input = 'h-9 px-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest dark:focus:ring-mint'

  if (!file) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-xl">
            <div className="mb-10">
              <h1 className="font-display font-light text-5xl text-gray-900 dark:text-gray-50 mb-3">Create Fillable PDF Form</h1>
              <p className="text-lg text-gray-700 dark:text-gray-400">
                Make any PDF fillable for free. Add text fields, text areas, date boxes, checkboxes and
                dropdowns, then download a form anyone can fill in with Adobe Reader, a browser or a phone.
              </p>
            </div>
            <div
              {...getRootProps()}
              className={`rounded-[28px] border-2 border-dashed p-14 text-center cursor-pointer transition-colors ${
                isDragActive ? 'border-forest bg-mint' : 'border-gray-400 dark:border-gray-600 bg-sage dark:bg-gray-900 hover:bg-mint dark:hover:bg-gray-800'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-8 h-8 mx-auto mb-3 text-forest dark:text-mint" />
              <p className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">{isDragActive ? 'Drop your PDF here' : 'Drop a PDF or click to browse'}</p>
              <p className="text-sm text-gray-700 dark:text-gray-400">The form is built in your browser. The file is never uploaded.</p>
            </div>
          </div>
        </div>
        {footer}
      </div>
    )
  }

  if (loading) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-forest dark:text-mint mx-auto mb-3" />
            <p className="text-gray-700 dark:text-gray-400 text-sm">
              {loadInfo.total > 0 ? `Preparing page ${Math.min(loadInfo.done + 1, loadInfo.total)} of ${loadInfo.total}…` : 'Loading PDF…'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (error && pages.length === 0) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <p className="text-gray-900 dark:text-gray-100 font-semibold mb-2">{error}</p>
            <button onClick={startOver} className={`${btnPrimary} mt-4`}>Try another PDF</button>
          </div>
        </div>
      </div>
    )
  }

  if (done) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="text-center max-w-md">
            <CheckCircle className="w-14 h-14 text-leaf dark:text-green-300 mx-auto mb-5" />
            <h2 className="font-display font-light text-4xl text-gray-900 dark:text-gray-50 mb-3">Your form is fillable</h2>
            <p className="text-gray-700 dark:text-gray-400 mb-8">
              {fields.length} field{fields.length !== 1 ? 's' : ''} added. Open the file in any PDF reader to fill it in, or
              try it straight away with our <Link href="/tools/pdf-form-filler" className="underline font-semibold">PDF Form Filler</Link>.
            </p>
            <OutputNameField defaultName={outputName} value={customName} onChange={setCustomName} />
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href={outputUrl} download={finalName} className={btnPrimary}>
                <Download className="w-4 h-4" /> Download fillable PDF
              </a>
              <button onClick={() => setDone(false)} className={`${btnGhost} h-12 px-6`}>
                <ArrowLeft className="w-4 h-4" /> Keep editing
              </button>
              <button onClick={startOver} className={`${btnGhost} h-12 px-6`}>New form</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const corners: { c: Corner; cls: string; cursor: string }[] = [
    { c: 'nw', cls: '-top-2 -left-2', cursor: 'nwse-resize' },
    { c: 'ne', cls: '-top-2 -right-2', cursor: 'nesw-resize' },
    { c: 'sw', cls: '-bottom-2 -left-2', cursor: 'nesw-resize' },
    { c: 'se', cls: '-bottom-2 -right-2', cursor: 'nwse-resize' },
  ]

  return (
    <div className={shell}>
      {header}

      <div className="sticky top-16 z-30 bg-paper/95 dark:bg-gray-950/95 backdrop-blur border-b border-gray-300 dark:border-gray-800">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-3 flex flex-wrap items-center gap-2">
          <div className="min-w-0 mr-auto">
            <p className="font-display text-xl text-gray-900 dark:text-gray-50 truncate">{file.name}</p>
            <p className="text-xs text-gray-700 dark:text-gray-400">
              {pages.length} page{pages.length !== 1 ? 's' : ''} · {fields.length} field{fields.length !== 1 ? 's' : ''}
              {existingNames.length > 0 && ` · ${existingNames.length} already in the file (kept)`}
            </p>
          </div>
          <button onClick={save} disabled={saving || fields.length === 0} className={btnPrimary}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {saving ? 'Creating…' : 'Create fillable PDF'}
          </button>
        </div>

        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 pb-3 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Add a form field">
          <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 mr-1">Add:</span>
          {FIELD_TYPES.map(({ type, label, Icon }) => (
            <button key={type} onClick={() => addField(type)} className={btnGhost}>
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
            <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} className="accent-forest" />
            Shade fields light blue
          </label>
        </div>

        {selected ? (
          <div className="border-t border-gray-300 dark:border-gray-800 bg-sage dark:bg-gray-900">
            <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{TYPE_LABEL[selected.type]}</span>
              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                {HINT_IN_BOX.includes(selected.type) ? 'Hint in box' : 'Tooltip'}
                <input
                  value={selected.hint}
                  onChange={(e) => setHint(selected, e.target.value)}
                  placeholder={selected.type === 'checkbox' ? 'e.g. I agree to the terms' : 'e.g. Full name'}
                  className={`${input} w-48`}
                  aria-label={HINT_IN_BOX.includes(selected.type) ? 'Hint text shown inside the box until it is filled' : 'Tooltip for this checkbox'}
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                Name
                <input
                  value={selected.name}
                  onChange={(e) => update(selected.id, { name: e.target.value, nameTouched: true })}
                  className={`${input} w-36`}
                  aria-label="Field name"
                />
              </label>
              {selected.type !== 'checkbox' && (
                <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                  Text size
                  <select
                    value={selected.fontSize}
                    onChange={(e) => update(selected.id, { fontSize: +e.target.value })}
                    className={input}
                  >
                    <option value={0}>Auto</option>
                    {[8, 9, 10, 11, 12, 14, 16, 18].map((s) => <option key={s} value={s}>{s} pt</option>)}
                  </select>
                </label>
              )}
              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={selected.required}
                  onChange={(e) => update(selected.id, { required: e.target.checked })}
                  className="accent-forest"
                />
                Required
              </label>
              <button onClick={duplicateSelected} className={btnGhost}><Copy className="w-4 h-4" /> Duplicate</button>
              <button onClick={removeSelected} className={btnGhost}><Trash2 className="w-4 h-4" /> Delete</button>
              <button onClick={() => setSelectedId(null)} className="text-sm font-semibold text-gray-700 dark:text-gray-300 hover:underline ml-auto">Done</button>
            </div>
            {selected.type === 'dropdown' && (
              <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 pb-3">
                <label className="block text-xs text-gray-700 dark:text-gray-300">
                  Choices (one per line)
                  <textarea
                    value={selected.options.join('\n')}
                    onChange={(e) => update(selected.id, { options: e.target.value.split('\n') })}
                    rows={3}
                    className="mt-1 block w-full max-w-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest dark:focus:ring-mint"
                  />
                </label>
              </div>
            )}
          </div>
        ) : (
          <div className="border-t border-gray-300 dark:border-gray-800 bg-sage dark:bg-gray-900">
            <p className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-2.5 text-sm text-gray-700 dark:text-gray-300">
              {fields.length === 0
                ? 'Scroll to the page you want, then pick a field type above. Type what should go in the box (for example "Full name"), drag it over the blank line, and pull the corners to size it.'
                : 'Double-click a box to change its hint text. Drag to move, drag the corners to resize, arrow keys to nudge.'}
            </p>
          </div>
        )}
      </div>

      {error && <p className="max-w-5xl mx-auto w-full px-4 sm:px-6 pt-4 text-sm text-red-600">{error}</p>}

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8" onPointerDown={() => setSelectedId(null)}>
        {pages.map((pg, pageIdx) => (
          <div key={pageIdx}>
            <p className="text-xs text-gray-700 dark:text-gray-400 mb-2 font-medium">Page {pageIdx + 1}</p>
            <div
              ref={(el) => { pageRefs.current[pageIdx] = el }}
              className="relative w-full rounded-lg shadow-md select-none bg-white"
              style={{ aspectRatio: String(pg.aspect), containerType: 'inline-size' }}
            >
              <img src={pg.src} alt={`Page ${pageIdx + 1}`} className="absolute inset-0 w-full h-full block rounded-lg" draggable={false} />
              {fields.filter((f) => f.page === pageIdx).map((f) => {
                const isSel = f.id === selectedId
                return (
                  <div
                    key={f.id}
                    ref={(el) => { fieldRefs.current[f.id] = el }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${TYPE_LABEL[f.type]} field "${f.name}" on page ${pageIdx + 1}. Drag to move, arrow keys to nudge, Delete to remove.`}
                    onPointerDown={(e) => { if (editingId !== f.id) beginMove(e, f) }}
                    onDoubleClick={() => { if (f.type !== 'checkbox') setEditingId(f.id) }}
                    onKeyDown={(e) => { if (editingId !== f.id) onFieldKeyDown(e, f) }}
                    onFocus={() => setSelectedId(f.id)}
                    className={`absolute outline-none touch-none border flex overflow-visible ${
                      f.type === 'multiline' ? 'items-start' : 'items-center'
                    } ${editingId === f.id ? 'cursor-text' : 'cursor-grab active:cursor-grabbing'} ${
                      isSel ? 'border-forest ring-2 ring-forest/60' : 'border-blue-500/70 hover:border-forest'
                    } ${highlight ? 'bg-blue-100/70' : 'bg-blue-50/30'}`}
                    style={{
                      left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%`,
                      // hint text scales with the page, like it will in the PDF (1cqw = 1% of page width)
                      fontSize: `${(Math.min(f.fontSize || (f.type === 'multiline' ? 10 : Math.max(f.h * pg.hPt * 0.6, 6)), 12) / pg.wPt) * 100}cqw`,
                    }}
                  >
                    {editingId === f.id ? (
                      <input
                        autoFocus
                        value={f.hint}
                        placeholder="Type what goes here…"
                        aria-label="Hint text shown inside the box"
                        onChange={(e) => setHint(f, e.target.value)}
                        onPointerDown={(e) => e.stopPropagation()}
                        onBlur={() => setEditingId(null)}
                        onKeyDown={(e) => {
                          e.stopPropagation()
                          if (e.key === 'Enter' || e.key === 'Escape') {
                            e.preventDefault()
                            setEditingId(null)
                            fieldRefs.current[f.id]?.focus({ preventScroll: true })
                          }
                        }}
                        className="w-full h-full min-w-0 bg-white/90 px-[0.4cqw] text-gray-700 italic outline-none placeholder:text-gray-400"
                        style={{ fontSize: 'inherit' }}
                      />
                    ) : f.type !== 'checkbox' && (
                      <span className={`pointer-events-none px-[0.4cqw] leading-tight truncate ${
                        f.hint ? 'text-gray-500 italic' : 'text-blue-900/60 text-[10px]'
                      }`}>
                        {f.hint || f.name}{f.required ? ' *' : ''}{f.type === 'dropdown' ? ' ▾' : ''}
                      </span>
                    )}
                    {isSel && corners.map(({ c, cls, cursor }) => (
                      <span
                        key={c}
                        onPointerDown={(e) => beginResize(e, f, c)}
                        style={{ cursor }}
                        className={`absolute ${cls} w-4 h-4 rounded-full bg-white border-2 border-forest shadow touch-none`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
