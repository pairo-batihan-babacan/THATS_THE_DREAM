'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { OutputNameField, resolveOutputName } from './outputName'
import { useToolDropzone } from './useToolDropzone'
import { Upload, Loader2, CheckCircle, Download, AlertTriangle, ArrowLeft } from 'lucide-react'
import { loadPdfJs } from '@/lib/pdfjs'
import { removeDanglingAnnots } from '@/lib/processors/flatten'

// Fills an interactive PDF form right on the page: every field is an HTML
// control placed exactly over its box, and the hint stored in the PDF (the
// field's tooltip, /TU) shows inside the box until it is filled.

type Kind = 'text' | 'checkbox' | 'radio' | 'dropdown'

interface Widget {
  key: string
  name: string        // field name (several widgets can share one, e.g. radio buttons)
  kind: Kind
  page: number
  x: number; y: number; w: number; h: number // fractions of the displayed page
  hPt: number         // height in PDF points, for font sizing
  multiline: boolean
  hint: string
  required: boolean
  exportValue?: string // checkbox / radio: the value this widget stands for
  options?: string[]   // dropdown
  maxLen?: number
}

interface PageImg { src: string; aspect: number; wPt: number }

export default function PdfFormFillerTool({
  header,
  footer,
}: {
  header: React.ReactNode
  footer?: React.ReactNode
}) {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<PageImg[]>([])
  const [widgets, setWidgets] = useState<Widget[]>([])
  const [values, setValues] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [loadInfo, setLoadInfo] = useState({ done: 0, total: 0 })
  const [noFields, setNoFields] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [outputUrl, setOutputUrl] = useState('')
  useEffect(() => () => { if (outputUrl) URL.revokeObjectURL(outputUrl) }, [outputUrl])
  const [outputName, setOutputName] = useState('')
  const [customName, setCustomName] = useState('')
  const finalName = resolveOutputName(customName, outputName)

  const setValue = (name: string, v: string) => setValues((prev) => ({ ...prev, [name]: v }))

  const startOver = useCallback(() => {
    setFile(null); setPages([]); setWidgets([]); setValues({})
    setDone(false); setNoFields(false); setError('')
    setOutputUrl(''); setOutputName('')
  }, [])

  // ── Loading ─────────────────────────────────────────────────────────────────
  const onDrop = useCallback(async (accepted: File[]) => {
    const f = accepted[0]
    if (!f) return
    setFile(f)
    setLoading(true)
    setPages([]); setWidgets([]); setValues({})
    setDone(false); setNoFields(false); setError('')
    try {
      const buf = await f.arrayBuffer()

      // Current values from pdf-lib (the same library that writes them back)
      const { PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFName, PDFString, PDFHexString } = await import('pdf-lib')
      const libDoc = await PDFDocument.load(buf.slice(0))
      const libFields = libDoc.getForm().getFields()
      if (libFields.length === 0) { setNoFields(true); setLoading(false); return }
      const init: Record<string, string> = {}
      const dropdownOptions: Record<string, string[]> = {}
      const tooltips: Record<string, string> = {}
      for (const lf of libFields) {
        const name = lf.getName()
        // The hint lives in the field's tooltip (/TU), usually on the field rather than its widget
        const tu = lf.acroField.dict.lookup(PDFName.of('TU'))
        if (tu instanceof PDFString || tu instanceof PDFHexString) tooltips[name] = tu.decodeText()
        if (lf instanceof PDFTextField) init[name] = lf.getText() ?? ''
        else if (lf instanceof PDFCheckBox) init[name] = lf.isChecked() ? 'true' : 'false'
        else if (lf instanceof PDFDropdown) { init[name] = lf.getSelected()[0] ?? ''; dropdownOptions[name] = lf.getOptions() }
        else if (lf instanceof PDFRadioGroup) init[name] = lf.getSelected() ?? ''
      }

      // Page images (without the form widgets, which we draw ourselves) + widget boxes from pdf.js
      const pdfjsLib = await loadPdfJs()
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise
      setLoadInfo({ done: 0, total: doc.numPages })
      const imgs: PageImg[] = []
      const found: Widget[] = []
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p)
        const vp1 = page.getViewport({ scale: 1 })
        const scale = Math.min(2, 1600 / vp1.width)
        const vp = page.getViewport({ scale })
        const cv = document.createElement('canvas')
        cv.width = vp.width; cv.height = vp.height
        await page.render({ canvas: cv, viewport: vp, annotationMode: pdfjsLib.AnnotationMode.ENABLE_FORMS }).promise
        imgs.push({ src: cv.toDataURL('image/jpeg', 0.9), aspect: vp1.width / vp1.height, wPt: vp1.width })

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const annots = (await page.getAnnotations()) as any[]
        for (const a of annots) {
          if (a.subtype !== 'Widget' || !a.fieldName || a.hidden) continue
          if (!(a.fieldName in init)) continue // signature fields, buttons, etc.
          // Mapping both corners through the viewport handles page rotation and the crop box
          const [x1, y1] = vp1.convertToViewportPoint(a.rect[0], a.rect[1])
          const [x2, y2] = vp1.convertToViewportPoint(a.rect[2], a.rect[3])
          const left = Math.min(x1, x2), top = Math.min(y1, y2)
          const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1)
          let kind: Kind = 'text'
          if (a.checkBox) kind = 'checkbox'
          else if (a.radioButton) kind = 'radio'
          else if (a.fieldType === 'Ch') kind = 'dropdown'
          else if (a.fieldType !== 'Tx') continue
          found.push({
            key: `${p}-${a.id}`,
            name: a.fieldName,
            kind,
            page: p - 1,
            x: left / vp1.width, y: top / vp1.height, w: w / vp1.width, h: h / vp1.height,
            hPt: h, // displayed height, already corrected for page rotation
            multiline: !!a.multiLine,
            hint: tooltips[a.fieldName] || (typeof a.alternativeText === 'string' ? a.alternativeText : ''),
            required: !!a.required,
            exportValue: kind === 'radio' ? a.buttonValue : kind === 'checkbox' ? a.exportValue : undefined,
            options: kind === 'dropdown'
              ? (dropdownOptions[a.fieldName] ?? (a.options ?? []).map((o: { displayValue: string }) => o.displayValue))
              : undefined,
            maxLen: a.maxLen || undefined,
          })
        }
        page.cleanup()
        setLoadInfo({ done: p, total: doc.numPages })
      }
      doc.loadingTask.destroy()

      if (found.length === 0) { setNoFields(true); setLoading(false); return }
      // Reading order, so Tab moves through the form top to bottom, left to right
      found.sort((a, b) => a.page - b.page || (Math.abs(a.y - b.y) < 0.008 ? a.x - b.x : a.y - b.y))
      setValues(init)
      setPages(imgs)
      setWidgets(found)
    } catch {
      setError('This PDF could not be opened. It may be damaged or password protected.')
    }
    setLoading(false)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useToolDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop,
  })

  // ── Progress ────────────────────────────────────────────────────────────────
  const names = Array.from(new Set(widgets.map((w) => w.name)))
  const kindOf = (name: string) => widgets.find((w) => w.name === name)?.kind
  const isFilled = (name: string) => {
    const v = values[name] ?? ''
    return kindOf(name) === 'checkbox' ? v === 'true' : v.trim() !== ''
  }
  const filledCount = names.filter(isFilled).length
  const missingRequired = names.filter((n) => widgets.some((w) => w.name === n && w.required) && !isFilled(n))

  // ── Saving ──────────────────────────────────────────────────────────────────
  const save = async () => {
    if (!file) return
    setSaving(true)
    setError('')
    try {
      const { PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup } = await import('pdf-lib')
      const pdfDoc = await PDFDocument.load(await file.arrayBuffer())
      const form = pdfDoc.getForm()
      for (const f of form.getFields()) {
        const name = f.getName()
        if (!(name in values)) continue
        const val = values[name] ?? ''
        try {
          if (f instanceof PDFTextField) {
            // "Auto" size (0 Tf) makes pdf-lib blow multi-line text up to fill the box; use a normal size instead
            const da = f.acroField.getDefaultAppearance() ?? ''
            if (f.isMultiline() && (!/\sTf/.test(da) || /(^|\s)0(\.0+)?\s+Tf/.test(da))) f.setFontSize(10)
            f.setText(val)
          }
          else if (f instanceof PDFCheckBox) { if (val === 'true') f.check(); else f.uncheck() }
          else if (f instanceof PDFDropdown) { if (val) f.select(val); else f.clear() }
          else if (f instanceof PDFRadioGroup) { if (val) f.select(val); else f.clear() }
        } catch { /* a field pdf-lib cannot set is left as it was */ }
      }
      form.flatten()
      removeDanglingAnnots(pdfDoc)
      const bytes = await pdfDoc.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      if (outputUrl) URL.revokeObjectURL(outputUrl)
      setOutputUrl(URL.createObjectURL(blob))
      setOutputName(file.name.replace(/\.pdf$/i, '') + '_filled.pdf')
      setDone(true)
    } catch {
      setError('The filled PDF could not be saved. Characters outside the Latin alphabet (for example ş, ğ or Cyrillic) are not supported yet; please check your answers and try again.')
    }
    setSaving(false)
  }

  // ── Views ───────────────────────────────────────────────────────────────────
  const shell = 'min-h-screen bg-paper dark:bg-gray-950 flex flex-col'
  const btnPrimary = 'inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-forest dark:bg-mint text-gray-50 dark:text-gray-950 font-semibold text-sm hover:bg-leaf dark:hover:bg-green-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'
  const btnGhost = 'inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-sage dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-semibold text-sm hover:bg-mint dark:hover:bg-gray-700 transition-colors'

  if (!file) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-xl">
            <div className="mb-10">
              <h1 className="font-display font-light text-5xl text-gray-900 dark:text-gray-50 mb-3">PDF Form Filler</h1>
              <p className="text-lg text-gray-700 dark:text-gray-400">
                Fill in a PDF form right on the page: click a box and type, tick the checkboxes, pick from the
                dropdowns, then download the completed PDF.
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
              <p className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">{isDragActive ? 'Drop your PDF here' : 'Drop a PDF form or click to browse'}</p>
              <p className="text-sm text-gray-700 dark:text-gray-400">Your answers stay in your browser. Nothing is uploaded.</p>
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
              {loadInfo.total > 0 ? `Preparing page ${Math.min(loadInfo.done + 1, loadInfo.total)} of ${loadInfo.total}…` : 'Reading form fields…'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (noFields || (error && widgets.length === 0)) {
    return (
      <div className={shell}>
        {header}
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="font-display font-light text-3xl text-gray-900 dark:text-gray-50 mb-2">
              {error ? 'This PDF could not be opened' : 'No fillable fields found'}
            </h2>
            <p className="text-gray-700 dark:text-gray-400 mb-6">
              {error || 'This PDF has no form fields to type into. You can add them yourself with Create Fillable PDF, then come back to fill it in.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {!error && <Link href="/tools/create-fillable-pdf" className={btnPrimary}>Make it fillable</Link>}
              <button onClick={startOver} className={btnGhost}>Try another PDF</button>
            </div>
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
            <h2 className="font-display font-light text-4xl text-gray-900 dark:text-gray-50 mb-3">Form filled</h2>
            <p className="text-gray-700 dark:text-gray-400 mb-8">Your completed PDF is ready. The answers are now part of the page, so they look the same in every PDF reader.</p>
            <OutputNameField defaultName={outputName} value={customName} onChange={setCustomName} />
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href={outputUrl} download={finalName} className={btnPrimary}>
                <Download className="w-4 h-4" /> Download filled PDF
              </a>
              <button onClick={() => setDone(false)} className={btnGhost}>
                <ArrowLeft className="w-4 h-4" /> Keep editing
              </button>
              <button onClick={startOver} className={btnGhost}>Fill another</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Field text scales with the page: 1cqw = 1% of the page's displayed width
  const cq = (pt: number, pageWPt: number) => `${(pt / pageWPt) * 100}cqw`
  const fieldCls = 'absolute rounded-[2px] border border-blue-400/70 bg-blue-50/80 text-gray-950 placeholder:text-gray-500/70 placeholder:italic hover:border-blue-600 focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/40 focus:bg-white transition-colors'

  return (
    <div className={shell}>
      {header}

      <div className="sticky top-16 z-30 bg-paper/95 dark:bg-gray-950/95 backdrop-blur border-b border-gray-300 dark:border-gray-800">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3">
          <div className="min-w-0 mr-auto">
            <p className="font-display text-xl text-gray-900 dark:text-gray-50 truncate">{file.name}</p>
            <p className="text-xs text-gray-700 dark:text-gray-400">
              {filledCount} of {names.length} field{names.length !== 1 ? 's' : ''} filled
              {missingRequired.length > 0 && <span className="text-amber-700 dark:text-amber-400"> · {missingRequired.length} required still empty</span>}
            </p>
          </div>
          <button onClick={startOver} className="text-sm font-semibold text-gray-700 dark:text-gray-300 hover:underline">Change file</button>
          <button onClick={save} disabled={saving} className={btnPrimary}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Fill & download'}
          </button>
        </div>
        <p className="max-w-5xl mx-auto w-full px-4 sm:px-6 pb-2.5 text-sm text-gray-700 dark:text-gray-300">
          Click a highlighted box on the page and type. Press Tab to jump to the next box.
        </p>
      </div>

      {error && <p className="max-w-5xl mx-auto w-full px-4 sm:px-6 pt-4 text-sm text-red-600">{error}</p>}

      <div className="max-w-5xl mx-auto w-full px-2 sm:px-6 py-8 space-y-8">
        {pages.map((pg, pageIdx) => (
          <div key={pageIdx}>
            <p className="text-xs text-gray-700 dark:text-gray-400 mb-2 font-medium px-2 sm:px-0">Page {pageIdx + 1}</p>
            <div
              className="relative w-full rounded-lg shadow-md bg-white overflow-hidden"
              style={{ aspectRatio: String(pg.aspect), containerType: 'inline-size' }}
            >
              <img src={pg.src} alt={`Page ${pageIdx + 1}`} className="absolute inset-0 w-full h-full block select-none" draggable={false} />
              {widgets.filter((w) => w.page === pageIdx).map((w) => {
                const pos: React.CSSProperties = {
                  left: `${w.x * 100}%`, top: `${w.y * 100}%`, width: `${w.w * 100}%`, height: `${w.h * 100}%`,
                }
                const label = w.hint || w.name
                const reqCls = w.required && !isFilled(w.name) ? ' border-amber-500' : ''
                const val = values[w.name] ?? ''

                if (w.kind === 'checkbox' || w.kind === 'radio') {
                  const on = w.kind === 'checkbox' ? val === 'true' : !!w.exportValue && val === w.exportValue
                  return (
                    <button
                      key={w.key}
                      type="button"
                      role={w.kind}
                      aria-checked={on}
                      aria-label={label}
                      title={label}
                      onClick={() => {
                        if (w.kind === 'checkbox') setValue(w.name, on ? 'false' : 'true')
                        else setValue(w.name, on ? '' : (w.exportValue ?? ''))
                      }}
                      className={`${fieldCls}${reqCls} flex items-center justify-center p-0 leading-none font-bold ${w.kind === 'radio' ? 'rounded-full' : ''}`}
                      style={{ ...pos, fontSize: cq(Math.min(w.hPt * 0.85, 16), pg.wPt) }}
                    >
                      {on ? (w.kind === 'radio' ? '●' : '✓') : ''}
                    </button>
                  )
                }

                if (w.kind === 'dropdown') {
                  return (
                    <select
                      key={w.key}
                      aria-label={label}
                      title={label}
                      value={val}
                      onChange={(e) => setValue(w.name, e.target.value)}
                      className={`${fieldCls}${reqCls} px-[0.4cqw] py-0 ${val ? '' : 'text-gray-500 italic'}`}
                      style={{ ...pos, fontSize: cq(Math.min(Math.max(w.hPt * 0.55, 7), 14), pg.wPt) }}
                    >
                      <option value="">{w.hint || 'Choose…'}</option>
                      {(w.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  )
                }

                const common = {
                  'aria-label': label,
                  title: label,
                  placeholder: w.hint,
                  value: val,
                  maxLength: w.maxLen,
                  required: w.required,
                  className: `${fieldCls}${reqCls} px-[0.4cqw] m-0`,
                }
                return w.multiline ? (
                  <textarea
                    key={w.key}
                    {...common}
                    onChange={(e) => setValue(w.name, e.target.value)}
                    className={`${common.className} resize-none py-[0.2cqw] leading-tight`}
                    style={{ ...pos, fontSize: cq(Math.min(11, Math.max(w.hPt * 0.4, 7)), pg.wPt) }}
                  />
                ) : (
                  <input
                    key={w.key}
                    type="text"
                    {...common}
                    onChange={(e) => setValue(w.name, e.target.value)}
                    className={`${common.className} py-0`}
                    style={{ ...pos, fontSize: cq(Math.min(Math.max(w.hPt * 0.6, 6), 14), pg.wPt) }}
                  />
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
