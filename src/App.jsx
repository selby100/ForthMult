import { useCallback, useEffect, useRef, useState } from 'react'
import { MapView } from './components/MapView.jsx'
import { MiddleEarthMap, WORLD_WIDTH, WORLD_HEIGHT } from './components/MiddleEarthMap.jsx'
import { LabelList } from './components/LabelList.jsx'
import { Icon } from './components/Icons.jsx'
import { defaultLabels } from './defaultLabels.js'

const STORAGE = { labels: 'me-map:labels', theme: 'me-map:theme', image: 'me-map:image' }

function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw != null ? JSON.parse(raw) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      if (value == null) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage full (e.g. a large custom map image): keep it for this session only.
    }
  }, [key, value])
  return [value, setValue]
}

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

export default function App() {
  const [theme, setTheme] = usePersistentState(STORAGE.theme, 'dark')
  const [labels, setLabels] = usePersistentState(STORAGE.labels, defaultLabels)
  const [customMap, setCustomMap] = usePersistentState(STORAGE.image, null) // { src, w, h }
  const [selectedId, setSelectedId] = useState(null)
  const [pointer, setPointer] = useState(null) // { id, nonce }
  const [placingId, setPlacingId] = useState(null)
  const [undo, setUndo] = useState(null) // { label, index }
  const [listOpen, setListOpen] = useState(true)
  const mapRef = useRef(null)
  const fileRef = useRef(null)

  // Theme applies to the UI chrome only; the map keeps its own colours.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  // The temporary pointer disappears after a few seconds.
  useEffect(() => {
    if (!pointer) return
    const t = setTimeout(() => setPointer(null), 4000)
    return () => clearTimeout(t)
  }, [pointer])

  useEffect(() => {
    if (!undo) return
    const t = setTimeout(() => setUndo(null), 6000)
    return () => clearTimeout(t)
  }, [undo])

  const showOnMap = useCallback(
    (id) => {
      const label = labels.find((l) => l.id === id)
      if (!label) return
      setSelectedId(id)
      if (label.x == null) {
        setPlacingId(id)
        return
      }
      setPlacingId(null)
      setPointer({ id, nonce: Date.now() })
      mapRef.current?.flyTo(label.x, label.y)
    },
    [labels],
  )

  const addLabel = (name) => {
    const id = newId()
    setLabels((ls) => [...ls, { id, name, x: null, y: null }])
    setSelectedId(id)
    setPlacingId(id)
  }

  const renameLabel = (id, name) => setLabels((ls) => ls.map((l) => (l.id === id ? { ...l, name } : l)))

  const deleteLabel = (id) => {
    const index = labels.findIndex((l) => l.id === id)
    if (index < 0) return
    setUndo({ label: labels[index], index })
    setLabels((ls) => ls.filter((l) => l.id !== id))
    if (selectedId === id) setSelectedId(null)
    if (placingId === id) setPlacingId(null)
    if (pointer?.id === id) setPointer(null)
  }

  const undoDelete = () => {
    if (!undo) return
    setLabels((ls) => {
      const next = [...ls]
      next.splice(Math.min(undo.index, next.length), 0, undo.label)
      return next
    })
    setUndo(null)
  }

  const placeLabel = (x, y) => {
    const id = placingId
    setLabels((ls) => ls.map((l) => (l.id === id ? { ...l, x, y } : l)))
    setPlacingId(null)
    setSelectedId(id)
    setPointer({ id, nonce: Date.now() })
  }

  const cancelPlace = useCallback(() => setPlacingId(null), [])

  const onPickImage = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => setCustomMap({ src: reader.result, w: WORLD_WIDTH, h: Math.round((WORLD_WIDTH * img.naturalHeight) / img.naturalWidth) })
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  const resetLabels = () => {
    if (confirm('Replace all labels with the starter set?')) {
      setLabels(defaultLabels)
      setSelectedId(null)
      setPlacingId(null)
      setPointer(null)
    }
  }

  const worldW = customMap?.w ?? WORLD_WIDTH
  const worldH = customMap?.h ?? WORLD_HEIGHT
  const placingLabel = labels.find((l) => l.id === placingId) ?? null

  return (
    <div className="flex h-full flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-800">
        <h1 className="font-serif text-lg tracking-wide">Middle-earthy</h1>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setListOpen((o) => !o)}
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm text-zinc-600 hover:bg-zinc-100 md:hidden dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-expanded={listOpen}
          >
            <Icon.List /> {listOpen ? 'Hide' : 'Labels'}
          </button>
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle colour theme"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? <Icon.Sun /> : <Icon.Moon />}
          </button>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Map */}
        <section className="relative min-h-0 flex-1">
          <MapView
            ref={mapRef}
            worldW={worldW}
            worldH={worldH}
            labels={labels}
            pointer={pointer}
            selectedId={selectedId}
            placingLabel={placingLabel}
            onPlace={placeLabel}
            onMarkerClick={showOnMap}
            onCancelPlace={cancelPlace}
          >
            {customMap ? (
              <img src={customMap.src} alt="Custom map" width={worldW} height={worldH} draggable={false} className="block h-full w-full" />
            ) : (
              <MiddleEarthMap />
            )}
          </MapView>
        </section>

        {/* Sidebar */}
        <aside
          className={`${listOpen ? 'flex' : 'hidden'} h-[42%] shrink-0 flex-col border-t border-zinc-200 md:flex md:h-auto md:w-80 md:border-l md:border-t-0 lg:w-96 dark:border-zinc-800`}
        >
          <div className="flex items-baseline justify-between px-4 pb-2 pt-4">
            <h2 className="text-base font-semibold">Labels</h2>
          </div>
          <LabelList
            labels={labels}
            selectedId={selectedId}
            placingId={placingId}
            onAdd={addLabel}
            onRename={renameLabel}
            onDelete={deleteLabel}
            onSelect={showOnMap}
            onStartPlace={(id) => { setSelectedId(id); setPlacingId((p) => (p === id ? null : id)) }}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-200 px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800">
            <button onClick={() => fileRef.current?.click()} className="flex items-center gap-1 hover:text-zinc-800 dark:hover:text-zinc-200">
              <Icon.Image width={13} height={13} /> Use my own map image
            </button>
            {customMap && (
              <button onClick={() => setCustomMap(null)} className="hover:text-zinc-800 dark:hover:text-zinc-200">
                Back to built-in map
              </button>
            )}
            <button onClick={resetLabels} className="ml-auto hover:text-zinc-800 dark:hover:text-zinc-200">
              Reset labels
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickImage} />
          </div>
        </aside>
      </main>

      {/* Undo toast */}
      {undo && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-4 rounded-lg bg-zinc-900 py-2 pl-4 pr-2 text-sm text-white shadow-xl dark:bg-zinc-100 dark:text-zinc-900">
          <span>Deleted “{undo.label.name}”</span>
          <button onClick={undoDelete} className="rounded px-2 py-1 font-medium text-rose-400 hover:bg-white/10 dark:text-rose-600 dark:hover:bg-black/5">
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
