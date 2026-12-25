import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Icons.jsx'

const PAN_STEP = 140 // px per arrow press
const ZOOM_STEP = 1.4

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/**
 * Pan/zoom viewport. The map is drawn in world units (worldW x worldH) and
 * shown with transform: translate(x, y) scale(s). Markers sit in an
 * untransformed layer so their text stays crisp at every zoom level.
 */
export const MapView = forwardRef(function MapView(
  { worldW, worldH, children, labels, pointer, selectedId, placingLabel, onPlace, onMarkerClick, onCancelPlace },
  ref,
) {
  const viewportRef = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState({ x: 0, y: 0, s: 1 })
  const viewRef = useRef(view)
  viewRef.current = view
  const animRef = useRef(0)
  const fittedRef = useRef(false)

  const fitScale = size.w && size.h ? Math.min(size.w / worldW, size.h / worldH) : 1
  const minScale = fitScale * 0.6
  const maxScale = Math.max(fitScale * 14, 5)

  // Keep at least part of the map on screen.
  const constrain = useCallback(
    (v) => {
      const s = clamp(v.s, minScale, maxScale)
      const margin = 80
      return {
        s,
        x: clamp(v.x, margin - worldW * s, size.w - margin),
        y: clamp(v.y, margin - worldH * s, size.h - margin),
      }
    },
    [minScale, maxScale, worldW, worldH, size.w, size.h],
  )

  const setViewNow = useCallback(
    (next) => {
      cancelAnimationFrame(animRef.current)
      setView((prev) => constrain(typeof next === 'function' ? next(prev) : next))
    },
    [constrain],
  )

  const animateTo = useCallback(
    (target, duration = 450) => {
      cancelAnimationFrame(animRef.current)
      const from = viewRef.current
      const to = constrain(target)
      const start = performance.now()
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration)
        const k = easeInOut(t)
        setView({
          x: from.x + (to.x - from.x) * k,
          y: from.y + (to.y - from.y) * k,
          s: from.s + (to.s - from.s) * k,
        })
        if (t < 1) animRef.current = requestAnimationFrame(step)
      }
      animRef.current = requestAnimationFrame(step)
    },
    [constrain],
  )

  const fitView = useCallback(() => {
    const s = fitScale
    return { s, x: (size.w - worldW * s) / 2, y: (size.h - worldH * s) / 2 }
  }, [fitScale, size.w, size.h, worldW, worldH])

  // Zoom keeping the screen point (cx, cy) fixed.
  const zoomAt = useCallback(
    (factor, cx, cy, animate = false) => {
      const v = viewRef.current
      const s = clamp(v.s * factor, minScale, maxScale)
      const k = s / v.s
      const next = { s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }
      animate ? animateTo(next, 250) : setViewNow(next)
    },
    [minScale, maxScale, animateTo, setViewNow],
  )

  const pan = useCallback((dx, dy) => {
    const v = viewRef.current
    animateTo({ ...v, x: v.x + dx, y: v.y + dy }, 220)
  }, [animateTo])

  const zoomCenter = useCallback((factor) => zoomAt(factor, size.w / 2, size.h / 2, true), [zoomAt, size])
  const reset = useCallback(() => animateTo(fitView()), [animateTo, fitView])

  useImperativeHandle(ref, () => ({
    // Center the view on a world point, zooming in a bit if we're far out.
    flyTo(wx, wy) {
      const v = viewRef.current
      const s = Math.max(v.s, fitScale * 2.2)
      animateTo({ s, x: size.w / 2 - wx * s, y: size.h / 2 - wy * s })
    },
  }), [animateTo, fitScale, size])

  // Track viewport size.
  useLayoutEffect(() => {
    const el = viewportRef.current
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ w: width, h: height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Fit the map on first layout and whenever the map's dimensions change.
  useEffect(() => {
    fittedRef.current = false
  }, [worldW, worldH])
  useEffect(() => {
    if (!size.w || !size.h) return
    if (!fittedRef.current) {
      fittedRef.current = true
      setView(fitView())
    } else {
      setView((v) => constrain(v))
    }
  }, [size, fitView, constrain])

  // Mouse wheel / trackpad zoom (needs a non-passive listener).
  useEffect(() => {
    const el = viewportRef.current
    const onWheel = (e) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const delta = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY
      zoomAt(Math.exp(-delta * 0.0015), e.clientX - rect.left, e.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  // Keyboard: arrows pan, +/- zoom, 0 resets, Esc cancels placing.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onCancelPlace?.()
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const actions = {
        ArrowLeft: () => pan(PAN_STEP, 0),
        ArrowRight: () => pan(-PAN_STEP, 0),
        ArrowUp: () => pan(0, PAN_STEP),
        ArrowDown: () => pan(0, -PAN_STEP),
        '+': () => zoomCenter(ZOOM_STEP),
        '=': () => zoomCenter(ZOOM_STEP),
        '-': () => zoomCenter(1 / ZOOM_STEP),
        '0': reset,
      }
      if (actions[e.key]) {
        e.preventDefault()
        actions[e.key]()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pan, zoomCenter, reset, onCancelPlace])

  // Pointer handling: drag to pan, pinch to zoom, tap to place/select.
  const pointers = useRef(new Map())
  const gesture = useRef(null)

  const local = (e) => {
    const rect = viewportRef.current.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    viewportRef.current.setPointerCapture(e.pointerId)
    cancelAnimationFrame(animRef.current)
    pointers.current.set(e.pointerId, local(e))
    if (pointers.current.size === 1) {
      const markerId = e.target.closest?.('[data-label-id]')?.dataset.labelId ?? null
      gesture.current = { start: local(e), moved: false, markerId }
    } else if (gesture.current) {
      gesture.current.moved = true // multi-touch is never a tap
    }
  }

  const onPointerMove = (e) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const cur = local(e)
    const pts = [...pointers.current.entries()]
    if (pointers.current.size === 1) {
      const g = gesture.current
      if (g && !g.moved && Math.hypot(cur.x - g.start.x, cur.y - g.start.y) > 4) g.moved = true
      if (g?.moved) setViewNow((v) => ({ ...v, x: v.x + cur.x - prev.x, y: v.y + cur.y - prev.y }))
    } else if (pointers.current.size === 2) {
      const other = pts.find(([id]) => id !== e.pointerId)[1]
      const prevMid = { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 }
      const mid = { x: (cur.x + other.x) / 2, y: (cur.y + other.y) / 2 }
      const prevDist = Math.hypot(prev.x - other.x, prev.y - other.y) || 1
      const dist = Math.hypot(cur.x - other.x, cur.y - other.y)
      setViewNow((v) => {
        const s = clamp(v.s * (dist / prevDist), minScale, maxScale)
        const k = s / v.s
        return { s, x: mid.x - (prevMid.x - v.x) * k, y: mid.y - (prevMid.y - v.y) * k }
      })
    }
    pointers.current.set(e.pointerId, cur)
  }

  const onPointerUp = (e) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    if (pointers.current.size === 0) {
      gesture.current = null
      if (g && !g.moved && e.type === 'pointerup') {
        const p = local(e)
        const v = viewRef.current
        const wx = (p.x - v.x) / v.s
        const wy = (p.y - v.y) / v.s
        if (placingLabel) {
          if (wx >= 0 && wy >= 0 && wx <= worldW && wy <= worldH) onPlace(Math.round(wx), Math.round(wy))
        } else if (g.markerId) {
          onMarkerClick(g.markerId)
        }
      }
    }
  }

  const zoomPercent = fitScale ? Math.round((view.s / fitScale) * 100) : 100
  const showText = view.s / fitScale > 1.15 || size.w > 900
  const pointerLabel = pointer && labels.find((l) => l.id === pointer.id && l.x != null)

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#2a3434]">
      <div
        ref={viewportRef}
        className={`absolute inset-0 touch-none select-none ${placingLabel ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => {
          if (placingLabel) return
          const p = local(e)
          zoomAt(e.shiftKey ? 1 / 2 : 2, p.x, p.y, true)
        }}
      >
        {/* Map layer */}
        <div
          className="absolute left-0 top-0 origin-top-left shadow-2xl"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, width: worldW, height: worldH }}
        >
          {children}
        </div>

        {/* Marker layer */}
        {labels.map((l) => {
          if (l.x == null) return null
          const left = l.x * view.s + view.x
          const top = l.y * view.s + view.y
          if (left < -200 || top < -50 || left > size.w + 200 || top > size.h + 50) return null
          const active = l.id === selectedId
          return (
            <div
              key={l.id}
              data-label-id={l.id}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center"
              style={{ left, top, zIndex: active ? 20 : 10 }}
            >
              <span
                className={`block rounded-full border-2 border-white shadow ${active ? 'h-3.5 w-3.5 bg-rose-500' : 'h-2.5 w-2.5 bg-stone-800'}`}
              />
              {(showText || active) && (
                <span
                  className={`pointer-events-none absolute top-3 whitespace-nowrap rounded px-1.5 py-0.5 font-serif text-[11px] leading-tight shadow-sm ${active ? 'bg-rose-600 text-white' : 'bg-[#f6ecd2]/90 text-stone-900'}`}
                >
                  {l.name}
                </span>
              )}
            </div>
          )
        })}

        {/* Temporary pointer */}
        {pointerLabel && (
          <div
            key={pointer.nonce}
            className="pin-life pointer-events-none absolute z-30"
            style={{ left: pointerLabel.x * view.s + view.x, top: pointerLabel.y * view.s + view.y }}
          >
            <span className="pin-ring absolute left-0 top-0 h-12 w-12 rounded-full border-4 border-rose-500" />
            <svg className="pin-drop absolute left-0 top-0 h-11 w-9 drop-shadow-lg" viewBox="0 0 24 32">
              <path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 32 12 32s12-11.5 12-20.3C24 5.2 18.6 0 12 0z" fill="#e11d48" stroke="#fff" strokeWidth="1.5" />
              <circle cx="12" cy="11.5" r="4.2" fill="#fff" />
            </svg>
          </div>
        )}
      </div>

      {/* Placement banner */}
      {placingLabel && (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-40 flex justify-center px-3">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-zinc-900/90 py-1.5 pl-4 pr-1.5 text-sm text-white shadow-lg backdrop-blur">
            <span>
              Click the map to place <strong className="font-semibold">{placingLabel.name}</strong>
            </span>
            <button onClick={onCancelPlace} className="rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-2 right-2 z-40 flex origin-bottom-right scale-[0.8] flex-col items-end gap-2 sm:bottom-4 sm:right-4 sm:scale-100">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-900/80 p-1.5 shadow-lg backdrop-blur">
          <span />
          <CtlButton label="Pan up" onClick={() => pan(0, PAN_STEP)}><Icon.Up /></CtlButton>
          <span />
          <CtlButton label="Pan left" onClick={() => pan(PAN_STEP, 0)}><Icon.Left /></CtlButton>
          <CtlButton label="Fit map" onClick={reset}><Icon.Fit /></CtlButton>
          <CtlButton label="Pan right" onClick={() => pan(-PAN_STEP, 0)}><Icon.Right /></CtlButton>
          <span />
          <CtlButton label="Pan down" onClick={() => pan(0, -PAN_STEP)}><Icon.Down /></CtlButton>
          <span />
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-zinc-900/80 p-1.5 shadow-lg backdrop-blur">
          <CtlButton label="Zoom out" onClick={() => zoomCenter(1 / ZOOM_STEP)}><Icon.Minus /></CtlButton>
          <span className="w-12 text-center text-xs tabular-nums text-zinc-300">{zoomPercent}%</span>
          <CtlButton label="Zoom in" onClick={() => zoomCenter(ZOOM_STEP)}><Icon.Plus /></CtlButton>
        </div>
      </div>
    </div>
  )
})

function CtlButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-200 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
    >
      {children}
    </button>
  )
}
