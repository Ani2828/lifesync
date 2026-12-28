import { useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import { getToday } from '../../utils/storage'
import type { PixelCategory, PixelCellEntry, YearPixelMap } from '../../utils/yearTrackers'
import './year-pixels.css'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

const makeDateKey = (year: number, monthIndex: number, day: number) =>
  `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

const isValidDay = (year: number, monthIndex: number, day: number) =>
  day <= new Date(year, monthIndex + 1, 0).getDate()

const formatPrettyDate = (key: string) =>
  new Date(`${key}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

export default function YearInPixelsGrid({
  kicker,
  title,
  icon,
  categories,
  data,
  onSaveCell,
  onClearCell,
  valueLabel,
  notePlaceholder,
  initialYear,
  readOnly = false,
  formatValue,
}: {
  kicker: string
  title: string
  icon: ReactNode
  categories: PixelCategory[]
  data: YearPixelMap
  onSaveCell?: (dateKey: string, entry: PixelCellEntry) => void
  onClearCell?: (dateKey: string) => void
  valueLabel?: string
  notePlaceholder?: string
  initialYear?: number
  readOnly?: boolean
  formatValue?: (val: number) => string
}) {
  const today = getToday()
  const [year, setYear] = useState(() => initialYear ?? Number(today.slice(0, 4)))
  const [filterCat, setFilterCat] = useState<string | null>(null)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const [draftCat, setDraftCat] = useState(categories[0]?.id ?? '')
  const [draftValue, setDraftValue] = useState('')
  const [draftNote, setDraftNote] = useState('')

  const catMap = useMemo(() => {
    const m = new Map<string, PixelCategory>()
    for (const c of categories) m.set(c.id, c)
    return m
  }, [categories])

  const yearPrefix = `${year}-`
  const stats = useMemo(() => {
    const counts: Record<string, number> = {}
    let total = 0
    for (const [key, entry] of Object.entries(data)) {
      if (!key.startsWith(yearPrefix) || !entry?.categoryId) continue
      counts[entry.categoryId] = (counts[entry.categoryId] ?? 0) + 1
      total++
    }
    let topId = ''
    let topCount = 0
    for (const [id, c] of Object.entries(counts)) {
      if (c > topCount) {
        topId = id
        topCount = c
      }
    }
    return { counts, total, topCategory: topId ? catMap.get(topId) : undefined }
  }, [data, yearPrefix, catMap])

  const openEditor = (key: string) => {
    const existing = data[key]
    setSelectedKey(key)
    setDraftCat(existing?.categoryId || categories[0]?.id || '')
    setDraftValue(existing?.value !== undefined ? String(existing.value) : '')
    setDraftNote(existing?.note || '')
  }

  const handleSave = () => {
    if (!selectedKey || !onSaveCell) return
    const numVal = valueLabel && draftValue.trim() !== '' ? Number(draftValue) : undefined
    onSaveCell(selectedKey, {
      categoryId: draftCat,
      ...(numVal !== undefined && Number.isFinite(numVal) && numVal >= 0 ? { value: numVal } : {}),
      ...(draftNote.trim() ? { note: draftNote.trim() } : {}),
    })
    setSelectedKey(null)
  }

  const handleClear = () => {
    if (!selectedKey || !onClearCell) return
    onClearCell(selectedKey)
    setSelectedKey(null)
  }

  const activeReadoutKey = hoveredKey || selectedKey
  const activeEntry = activeReadoutKey ? data[activeReadoutKey] : undefined
  const activeCat = activeEntry ? catMap.get(activeEntry.categoryId) : undefined

  return (
    <article className="yp-card" aria-label={`${title} ${year}`}>
      <div className="yp-head">
        <div className="yp-title-wrap">
          <span className="yp-icon" aria-hidden="true">
            {icon}
          </span>
          <div>
            <span className="section-kicker">{kicker}</span>
            <h3>{title}</h3>
          </div>
        </div>

        <div className="yp-controls">
          <span className="yp-stat-pill">{stats.total} days</span>
          {stats.topCategory && (
            <span className="yp-stat-pill">
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: 2,
                  background: stats.topCategory.color,
                  marginRight: 5,
                  verticalAlign: 'middle',
                }}
              />
              {stats.topCategory.label}
            </span>
          )}
          <div className="yp-year-nav" role="group" aria-label="Select year">
            <button type="button" aria-label="Previous year" onClick={() => { setYear(y => y - 1); setSelectedKey(null) }}>
              <ChevronLeft size={14} />
            </button>
            <strong>{year}</strong>
            <button type="button" aria-label="Next year" onClick={() => { setYear(y => y + 1); setSelectedKey(null) }}>
              <ChevronRight size={14} />
            </button>
          </div>
          {year !== 2027 && (
            <button type="button" className="yp-stat-pill" style={{ cursor: 'pointer' }} onClick={() => setYear(2027)}>
              2027
            </button>
          )}
        </div>
      </div>

      {/* Color-Coded Interactive Legend */}
      <div className="yp-legend" role="group" aria-label={`${title} legend`}>
        {categories.map(cat => {
          const count = stats.counts[cat.id] ?? 0
          const active = filterCat === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              className={`yp-legend-btn ${active ? 'is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setFilterCat(prev => (prev === cat.id ? null : cat.id))}
            >
              <i style={{ background: cat.color }} />
              <span>{cat.label}</span>
              <em>{count}</em>
            </button>
          )
        })}
      </div>

      {/* Live Cell Readout */}
      <div className="yp-readout" aria-live="polite">
        {activeReadoutKey ? (
          <>
            {activeCat && <span className="yp-readout-dot" style={{ background: activeCat.color }} />}
            <strong>{formatPrettyDate(activeReadoutKey)}</strong>
            <span>
              {activeCat ? activeCat.label : 'Unlogged'}
              {activeEntry?.value !== undefined
                ? ` · ${formatValue ? formatValue(activeEntry.value) : activeEntry.value}`
                : ''}
              {activeEntry?.note ? ` · ${activeEntry.note}` : ''}
            </span>
          </>
        ) : (
          <span>{readOnly ? 'Hover a day' : 'Click any day to log'}</span>
        )}
      </div>

      {/* 12 × 31 Annual Grid */}
      <div className="yp-grid-scroll">
        <table className="yp-grid-table" role="grid" aria-label={`${title} ${year} grid`}>
          <thead>
            <tr>
              <th className="yp-day-col" aria-label="Day" />
              {MONTHS.map(m => (
                <th key={m}>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map(day => (
              <tr key={day}>
                <td className="yp-day-label">{day}</td>
                {MONTHS.map((mName, mIdx) => {
                  if (!isValidDay(year, mIdx, day)) {
                    return (
                      <td key={`${mName}-${day}`}>
                        <div className="yp-cell-invalid" aria-hidden="true" />
                      </td>
                    )
                  }
                  const key = makeDateKey(year, mIdx, day)
                  const entry = data[key]
                  const cat = entry ? catMap.get(entry.categoryId) : undefined
                  const dimmed = Boolean(filterCat && (!entry || entry.categoryId !== filterCat))
                  const isToday = key === today
                  const isSelected = key === selectedKey
                  const tip = `${key}${cat ? ` · ${cat.label}` : ''}${
                    entry?.value !== undefined ? ` (${formatValue ? formatValue(entry.value) : entry.value})` : ''
                  }${entry?.note ? ` — ${entry.note}` : ''}`
                  return (
                    <td key={key}>
                      <button
                        type="button"
                        className={`yp-cell-btn ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${dimmed ? 'is-dim' : ''} ${readOnly ? 'is-readonly' : ''}`}
                        style={cat ? { backgroundColor: cat.color, borderColor: 'rgba(0,0,0,0.12)' } : undefined}
                        title={tip}
                        aria-label={tip}
                        onMouseEnter={() => setHoveredKey(key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        onFocus={() => setHoveredKey(key)}
                        onClick={() => {
                          if (!readOnly && onSaveCell) openEditor(key)
                          else setSelectedKey(prev => (prev === key ? null : key))
                        }}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Inline Editor Popover */}
      {selectedKey && !readOnly && onSaveCell && (
        <div className="yp-editor" role="dialog" aria-label={`Edit ${selectedKey}`}>
          <div className="yp-editor-head">
            <strong>{formatPrettyDate(selectedKey)}</strong>
            <button type="button" aria-label="Close editor" onClick={() => setSelectedKey(null)}>
              <X size={16} />
            </button>
          </div>

          <div className="yp-cat-picker">
            {categories.map(cat => (
              <button
                key={cat.id}
                type="button"
                className={`yp-cat-chip ${draftCat === cat.id ? 'is-picked' : ''}`}
                onClick={() => setDraftCat(cat.id)}
              >
                <i style={{ background: cat.color }} />
                {cat.label}
              </button>
            ))}
          </div>

          {(valueLabel || notePlaceholder) && (
            <div className="yp-editor-fields">
              {valueLabel && (
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={draftValue}
                  onChange={e => setDraftValue(e.target.value)}
                  placeholder={valueLabel}
                  aria-label={valueLabel}
                />
              )}
              {notePlaceholder && (
                <input
                  type="text"
                  maxLength={180}
                  value={draftNote}
                  onChange={e => setDraftNote(e.target.value)}
                  placeholder={notePlaceholder}
                  aria-label={notePlaceholder}
                />
              )}
            </div>
          )}

          <div className="yp-editor-actions">
            {data[selectedKey] && onClearCell && (
              <button type="button" className="cancel-button" onClick={handleClear}>
                <Trash2 size={13} /> Clear
              </button>
            )}
            <button type="button" className="cancel-button" onClick={() => setSelectedKey(null)}>
              Cancel
            </button>
            <button type="button" className="save-button" onClick={handleSave}>
              Save
            </button>
          </div>
        </div>
      )}

      {/* Yearly Distribution Bar */}
      {stats.total > 0 && (
        <div className="yp-dist-bar" aria-label="Yearly category distribution">
          {categories.map(cat => {
            const count = stats.counts[cat.id] ?? 0
            if (!count) return null
            const pct = (count / stats.total) * 100
            return (
              <div
                key={cat.id}
                className="yp-dist-seg"
                style={{ width: `${pct}%`, background: cat.color }}
                title={`${cat.label}: ${count} (${Math.round(pct)}%)`}
              />
            )
          })}
        </div>
      )}
    </article>
  )
}
