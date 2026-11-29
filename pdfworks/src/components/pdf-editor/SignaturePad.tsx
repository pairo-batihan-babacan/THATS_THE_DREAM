'use client'
import { useRef, useEffect, useState, useCallback } from 'react'
import { X, Trash2, Check } from 'lucide-react'

type Pt = { x: number; y: number }
interface Props {
  onInsert: (dataUrl: string) => void
  onClose: () => void
  /** Shown in the header, e.g. "Edit signature" */
  title?: string
  /** Label of the confirm button */
  confirmLabel?: string
}

/**
 * Turns the pad canvas (ink on white) into a transparent PNG cropped to the ink,
 * so a placed signature has no white box and no empty margins.
 */
function extractSignature(cv: HTMLCanvasElement, inkHex: string): string {
  const w = cv.width, h = cv.height
  const src = cv.getContext('2d')!.getImageData(0, 0, w, h)
  const out = document.createElement('canvas')
  out.width = w; out.height = h
  const octx = out.getContext('2d')!
  const dst = octx.createImageData(w, h)
  const ink = [parseInt(inkHex.slice(1, 3), 16), parseInt(inkHex.slice(3, 5), 16), parseInt(inkHex.slice(5, 7), 16)]
  const inkLum = 0.2126 * ink[0] + 0.7152 * ink[1] + 0.0722 * ink[2]
  let minX = w, minY = h, maxX = -1, maxY = -1
  for (let i = 0; i < src.data.length; i += 4) {
    const lum = 0.2126 * src.data[i] + 0.7152 * src.data[i + 1] + 0.0722 * src.data[i + 2]
    let a = (255 - lum) / Math.max(255 - inkLum, 1)
    a = a < 0.25 ? 0 : Math.min(1, a)            // drops the faint baseline guide
    if (a > 0) {
      const px = (i / 4) % w, py = Math.floor(i / 4 / w)
      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py
    }
    dst.data[i] = ink[0]; dst.data[i + 1] = ink[1]; dst.data[i + 2] = ink[2]
    dst.data[i + 3] = Math.round(a * 255)
  }
  octx.putImageData(dst, 0, 0)
  if (maxX < 0) return out.toDataURL('image/png')
  const pad = 6
  const x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad)
  const x1 = Math.min(w, maxX + pad + 1), y1 = Math.min(h, maxY + pad + 1)
  const crop = document.createElement('canvas')
  crop.width = x1 - x0; crop.height = y1 - y0
  crop.getContext('2d')!.drawImage(out, x0, y0, crop.width, crop.height, 0, 0, crop.width, crop.height)
  return crop.toDataURL('image/png')
}

export default function SignaturePad({ onInsert, onClose, title = 'Add signature', confirmLabel = 'Use signature' }: Props) {
  const cvRef    = useRef<HTMLCanvasElement>(null)
  const [tab,    setTab]    = useState<'draw' | 'type'>('draw')
  const [color,  setColor]  = useState('#14281D')
  const [lw,     setLw]     = useState(2.5)
  const [text,   setText]   = useState('Your Name')
  const [font,   setFont]   = useState('cursive')
  const [drawing, setDrawing] = useState(false)
  const [isEmpty, setIsEmpty] = useState(true)
  const lastPt = useRef<Pt | null>(null)

  const clearCanvas = useCallback(() => {
    const cv = cvRef.current; if (!cv) return
    const ctx = cv.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, cv.width, cv.height)
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(30, cv.height * 0.72)
    ctx.lineTo(cv.width - 30, cv.height * 0.72)
    ctx.stroke()
    setIsEmpty(true)
  }, [])

  useEffect(() => { clearCanvas() }, [tab, clearCanvas])

  // Type mode: re-render text reactively
  useEffect(() => {
    if (tab !== 'type') return
    const cv = cvRef.current; if (!cv) return
    clearCanvas()
    if (!text.trim()) return
    const ctx = cv.getContext('2d')!
    const fs = Math.min(72, (cv.width - 60) / Math.max(text.length, 1) * 1.4)
    ctx.font = `${fs}px ${font}`
    ctx.fillStyle = color
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(text, cv.width / 2, cv.height * 0.6)
    setIsEmpty(false)
  }, [text, font, color, tab, clearCanvas])

  // Escape closes
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const evtPos = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const r = cvRef.current!.getBoundingClientRect()
    return {
      x: (e.clientX - r.left) * (cvRef.current!.width / r.width),
      y: (e.clientY - r.top)  * (cvRef.current!.height / r.height),
    }
  }

  const onDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tab !== 'draw') return
    cvRef.current?.setPointerCapture(e.pointerId)
    lastPt.current = evtPos(e)
    // a single tap leaves a dot
    const ctx = cvRef.current!.getContext('2d')!
    ctx.beginPath(); ctx.fillStyle = color
    ctx.arc(lastPt.current.x, lastPt.current.y, lw / 2, 0, Math.PI * 2); ctx.fill()
    setDrawing(true); setIsEmpty(false)
  }, [tab, color, lw])

  const onMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !lastPt.current) return
    const cv = cvRef.current!; const ctx = cv.getContext('2d')!
    const pt = evtPos(e)
    ctx.beginPath()
    ctx.moveTo(lastPt.current.x, lastPt.current.y)
    ctx.lineTo(pt.x, pt.y)
    ctx.strokeStyle = color; ctx.lineWidth = lw
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.stroke()
    lastPt.current = pt
  }, [drawing, color, lw])

  const onUp = useCallback(() => { setDrawing(false); lastPt.current = null }, [])

  const confirm = () => {
    if (isEmpty || !cvRef.current) return
    onInsert(extractSignature(cvRef.current, color))
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-gray-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-paper dark:bg-gray-900 rounded-[28px] shadow-2xl w-full max-w-lg overflow-hidden">

        <div className="flex items-center justify-between px-6 py-4">
          <h2 className="font-display text-2xl text-gray-900 dark:text-gray-50">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="w-10 h-10 rounded-full flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-sage dark:hover:bg-gray-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2 px-6">
          {(['draw', 'type'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`h-10 px-5 rounded-full text-sm font-semibold transition-colors ${
                tab === t ? 'bg-forest text-gray-50 dark:bg-mint dark:text-gray-950' : 'bg-sage dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-mint dark:hover:bg-gray-700'
              }`}>
              {t === 'draw' ? 'Draw' : 'Type'}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-2xl overflow-hidden border-2 border-gray-300 dark:border-gray-700 bg-white">
            <canvas ref={cvRef} width={600} height={220}
              className="w-full block touch-none"
              style={{ cursor: tab === 'draw' ? 'crosshair' : 'default' }}
              onPointerDown={onDown} onPointerMove={onMove}
              onPointerUp={onUp} onPointerLeave={onUp} />
          </div>
          {tab === 'draw' && isEmpty && (
            <p className="text-sm text-gray-600 dark:text-gray-400 -mt-1">Draw your signature above with a mouse, finger or stylus.</p>
          )}

          {tab === 'draw' && (
            <div className="flex items-center gap-3">
              <label className="sr-only" htmlFor="sig-color">Ink color</label>
              <input id="sig-color" type="color" value={color} onChange={e => setColor(e.target.value)}
                className="w-10 h-10 rounded-full cursor-pointer bg-transparent border border-gray-300 dark:border-gray-700 flex-shrink-0 p-0.5" />
              <span className="text-xs text-gray-600 dark:text-gray-400 flex-shrink-0">Thin</span>
              <input type="range" min={1} max={8} step={0.5} value={lw} aria-label="Line thickness"
                onChange={e => setLw(+e.target.value)}
                className="flex-1 accent-forest" />
              <span className="text-xs text-gray-600 dark:text-gray-400 flex-shrink-0">Thick</span>
            </div>
          )}

          {tab === 'type' && (
            <div className="space-y-3">
              <input type="text" value={text} onChange={e => setText(e.target.value)} aria-label="Your name"
                className="w-full h-12 bg-sage dark:bg-gray-800 rounded-full px-5 text-gray-900 dark:text-white text-base focus:outline-none focus:ring-2 focus:ring-leaf"
                placeholder="Type your name…" />
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <select value={font} onChange={e => setFont(e.target.value)} aria-label="Signature style"
                  className="h-12 bg-sage dark:bg-gray-800 rounded-full px-5 text-gray-900 dark:text-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-leaf">
                  <option value="cursive">Cursive</option>
                  <option value="Georgia, serif">Serif</option>
                  <option value="Arial, sans-serif">Print</option>
                </select>
                <input type="color" value={color} onChange={e => setColor(e.target.value)} aria-label="Ink color"
                  className="w-12 h-12 rounded-full cursor-pointer bg-transparent border border-gray-300 dark:border-gray-700 p-0.5" />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button onClick={clearCanvas}
              className="flex-1 h-12 rounded-full border-2 border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-sage dark:hover:bg-gray-800 text-sm font-semibold transition-colors flex items-center justify-center gap-2">
              <Trash2 className="w-4 h-4" /> Clear
            </button>
            <button onClick={confirm}
              disabled={isEmpty}
              className="flex-[1.4] h-12 rounded-full bg-forest dark:bg-mint text-gray-50 dark:text-gray-950 hover:bg-leaf disabled:opacity-40 text-sm font-semibold transition-colors flex items-center justify-center gap-2">
              <Check className="w-4 h-4" /> {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
