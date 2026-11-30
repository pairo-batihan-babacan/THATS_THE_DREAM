/**
 * Flattening helpers shared by Flatten PDF, PDF Form Filler and Redact.
 *
 *  - removeDanglingAnnots: pdf-lib's form.flatten() deletes the form widgets but leaves their
 *    references in each page's /Annots list, which makes the saved file reference objects that
 *    no longer exist. Some viewers then warn that the file needs repair. This removes them.
 *  - flattenAnnotations: bakes comments, highlights, stamps and drawings (every annotation that
 *    has a visible appearance) into the page itself, then removes the annotation.
 */
import {
  PDFDocument, PDFName, PDFArray, PDFDict, PDFRef, PDFStream, PDFNumber, PDFPage,
  pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject,
} from 'pdf-lib'

const num = (v: unknown, fallback = 0): number => (v instanceof PDFNumber ? v.asNumber() : fallback)

function annotsOf(page: PDFPage): PDFArray | undefined {
  return page.node.lookupMaybe(PDFName.of('Annots'), PDFArray)
}

/** Drops /Annots entries that point at objects that no longer exist. Returns how many. */
export function removeDanglingAnnots(doc: PDFDocument): number {
  let removed = 0
  for (const page of doc.getPages()) {
    const annots = annotsOf(page)
    if (!annots) continue
    for (let i = annots.size() - 1; i >= 0; i--) {
      const entry = annots.get(i)
      if (entry instanceof PDFRef && !doc.context.lookup(entry)) {
        annots.remove(i)
        removed++
      }
    }
    if (annots.size() === 0) page.node.delete(PDFName.of('Annots'))
  }
  return removed
}

function normalAppearance(annot: PDFDict, doc: PDFDocument): PDFRef | null {
  const ap = annot.lookupMaybe(PDFName.of('AP'), PDFDict)
  if (!ap) return null
  const n = ap.get(PDFName.of('N'))
  if (!n) return null
  const target = n instanceof PDFRef ? doc.context.lookup(n) : n
  if (target instanceof PDFStream) return n instanceof PDFRef ? n : doc.context.register(target)
  if (target instanceof PDFDict) {
    // a set of states (checkbox on/off); pick the current one
    const as = annot.lookupMaybe(PDFName.of('AS'), PDFName)
    const stateRef = as ? target.get(as) : undefined
    if (stateRef instanceof PDFRef && doc.context.lookup(stateRef) instanceof PDFStream) return stateRef
  }
  return null
}

/** Annotation types that are interactive only (no visible content worth keeping as ink). */
const SKIP = new Set(['Link', 'Popup', 'Widget'])

/** Bakes visible annotations into page content. Returns how many were flattened. */
export function flattenAnnotations(doc: PDFDocument): number {
  let flattened = 0
  let counter = 0
  for (const page of doc.getPages()) {
    const annots = annotsOf(page)
    if (!annots) continue
    const keep: PDFRef[] = []
    const entries: unknown[] = []
    for (let i = 0; i < annots.size(); i++) entries.push(annots.get(i))

    for (const entry of entries) {
      const annot = entry instanceof PDFRef ? doc.context.lookup(entry, PDFDict) : undefined
      if (!annot) continue
      const st = annot.lookupMaybe(PDFName.of('Subtype'), PDFName)
      const subtype = st ? st.decodeText() : ''
      const flags = num(annot.get(PDFName.of('F')))
      const hidden = (flags & 2) !== 0 || (flags & 32) !== 0 // Hidden / NoView
      if (SKIP.has(subtype) || hidden) {
        if (entry instanceof PDFRef) keep.push(entry)
        continue
      }
      try {
        const apRef = normalAppearance(annot, doc)
        const rect = annot.lookupMaybe(PDFName.of('Rect'), PDFArray)
        const stream = apRef ? (doc.context.lookup(apRef) as PDFStream) : null
        if (!apRef || !rect || !stream) { if (entry instanceof PDFRef) keep.push(entry); continue }

        const r = [0, 1, 2, 3].map((i) => num(rect.get(i)))
        const x1 = Math.min(r[0], r[2]), y1 = Math.min(r[1], r[3])
        const x2 = Math.max(r[0], r[2]), y2 = Math.max(r[1], r[3])
        const bboxArr = stream.dict.lookupMaybe(PDFName.of('BBox'), PDFArray)
        const b = bboxArr ? [0, 1, 2, 3].map((i) => num(bboxArr.get(i))) : [0, 0, x2 - x1, y2 - y1]
        const mArr = stream.dict.lookupMaybe(PDFName.of('Matrix'), PDFArray)
        const m = mArr ? [0, 1, 2, 3, 4, 5].map((i) => num(mArr.get(i), i === 0 || i === 3 ? 1 : 0)) : [1, 0, 0, 1, 0, 0]
        // bounding box of the appearance after its own matrix
        const corners = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]])
        const tx1 = Math.min(...corners.map((c) => c[0])), tx2 = Math.max(...corners.map((c) => c[0]))
        const ty1 = Math.min(...corners.map((c) => c[1])), ty2 = Math.max(...corners.map((c) => c[1]))
        const sx = tx2 - tx1 === 0 ? 1 : (x2 - x1) / (tx2 - tx1)
        const sy = ty2 - ty1 === 0 ? 1 : (y2 - y1) / (ty2 - ty1)
        const name = page.node.newXObject(`FlatAnnot${counter++}`, apRef)
        page.pushOperators(
          pushGraphicsState(),
          concatTransformationMatrix(sx, 0, 0, sy, x1 - tx1 * sx, y1 - ty1 * sy),
          drawObject(name),
          popGraphicsState(),
        )
        flattened++
      } catch {
        if (entry instanceof PDFRef) keep.push(entry) // could not bake it, so leave it alone
      }
    }

    // rebuild the annotation list with only what was kept
    if (keep.length === 0) page.node.delete(PDFName.of('Annots'))
    else page.node.set(PDFName.of('Annots'), doc.context.obj(keep))
  }
  return flattened
}
