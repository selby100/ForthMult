import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons.jsx'

export function LabelList({ labels, selectedId, placingId, onAdd, onRename, onDelete, onSelect, onStartPlace }) {
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')

  const q = query.trim().toLowerCase()
  const visible = q ? labels.filter((l) => l.name.toLowerCase().includes(q)) : labels
  const unplaced = labels.filter((l) => l.x == null).length

  const submitAdd = (e) => {
    e.preventDefault()
    const name = draft.trim()
    if (!name) return
    onAdd(name)
    setDraft('')
    setAdding(false)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Add + search */}
      <div className="space-y-2 border-b border-zinc-200 px-4 pb-3 dark:border-zinc-800">
        {adding ? (
          <form onSubmit={submitAdd} className="rounded-lg border border-zinc-300 p-2 dark:border-zinc-700">
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setAdding(false), setDraft(''))}
              placeholder="Label name, e.g. Edoras"
              className="w-full bg-transparent px-1 py-1 text-sm outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
            />
            <p className="px-1 pb-2 text-xs text-zinc-500">You'll click the map to place it next.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setAdding(false); setDraft('') }} className="rounded-md px-3 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
                Cancel
              </button>
              <button type="submit" disabled={!draft.trim()} className="rounded-md bg-rose-600 px-3 py-1 text-xs font-medium text-white hover:bg-rose-500 disabled:opacity-40">
                Add &amp; place
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full text-rose-600 group-hover:bg-rose-600 group-hover:text-white dark:text-rose-400">
              <Icon.Plus width={14} height={14} />
            </span>
            Add label
          </button>
        )}
        <label className="flex items-center gap-2 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-sm dark:bg-zinc-800/70">
          <Icon.Search className="shrink-0 text-zinc-400" width={14} height={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search labels"
            className="w-full bg-transparent outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
          />
        </label>
        <p className="px-1 text-xs text-zinc-500">
          {labels.length} label{labels.length === 1 ? '' : 's'}
          {unplaced > 0 && <span className="text-amber-600 dark:text-amber-400"> · {unplaced} not placed</span>}
        </p>
      </div>

      {/* List */}
      <ul className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {visible.map((l) => (
          <LabelRow
            key={l.id}
            label={l}
            selected={l.id === selectedId}
            placing={l.id === placingId}
            onSelect={() => onSelect(l.id)}
            onRename={(name) => onRename(l.id, name)}
            onDelete={() => onDelete(l.id)}
            onStartPlace={() => onStartPlace(l.id)}
          />
        ))}
        {visible.length === 0 && (
          <li className="px-3 py-8 text-center text-sm text-zinc-500">
            {labels.length === 0 ? 'No labels yet. Add one above.' : 'No labels match your search.'}
          </li>
        )}
      </ul>
    </div>
  )
}

function LabelRow({ label, selected, placing, onSelect, onRename, onDelete, onStartPlace }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(label.name)
  const rowRef = useRef(null)
  const placed = label.x != null

  useEffect(() => {
    if (selected) rowRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selected])

  const startEdit = () => {
    setValue(label.name)
    setEditing(true)
  }
  const commit = () => {
    const name = value.trim()
    if (name && name !== label.name) onRename(name)
    setEditing(false)
  }

  return (
    <li
      ref={rowRef}
      className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 transition ${
        selected ? 'bg-rose-50 dark:bg-rose-500/10' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
      } ${placing ? 'ring-2 ring-rose-500' : ''}`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${placed ? (selected ? 'bg-rose-500' : 'bg-zinc-400 dark:bg-zinc-500') : 'border border-amber-500'}`} />

      {editing ? (
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') { e.stopPropagation(); setEditing(false) }
          }}
          className="min-w-0 flex-1 rounded border border-zinc-300 bg-white px-1.5 py-0.5 text-sm outline-none focus:border-rose-500 dark:border-zinc-600 dark:bg-zinc-900"
        />
      ) : (
        <button
          onClick={onSelect}
          onDoubleClick={startEdit}
          title={placed ? 'Show on map (double-click to rename)' : 'Place on map (double-click to rename)'}
          className="min-w-0 flex-1 truncate py-0.5 text-left text-sm"
        >
          {label.name}
          {!placed && <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">not placed</span>}
        </button>
      )}

      {!editing && (
        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <RowButton label={placed ? 'Move point' : 'Place on map'} onClick={onStartPlace} active={placing}><Icon.Pin width={15} height={15} /></RowButton>
          <RowButton label="Rename" onClick={startEdit}><Icon.Edit width={15} height={15} /></RowButton>
          <RowButton label="Delete" onClick={onDelete} danger><Icon.Trash width={15} height={15} /></RowButton>
        </div>
      )}
    </li>
  )
}

function RowButton({ label, onClick, children, danger, active }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
        active
          ? 'bg-rose-600 text-white'
          : danger
            ? 'text-zinc-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/15'
            : 'text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-100'
      }`}
    >
      {children}
    </button>
  )
}
