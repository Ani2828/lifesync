import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudRain,
  Images,
  Leaf,
  Moon,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  RotateCw,
  Sparkles,
  StickyNote,
  Sun,
  Trash2,
  Wind,
  X,
} from 'lucide-react'
import { getToday, readSaved, saveLocal } from '../utils/storage'
import { compressImageFile } from '../utils/imageUtils'
import { VisionStickerSvg } from '../components/vision/VisionStickers'
import { FONT_FAMILY_CSS, type VisionFontFamily } from '../components/vision/visionTypes'
import StickerPickerModal from '../components/journal/StickerPickerModal'
import { DreamsPixelsCard, GratitudePixelsCard } from '../components/visuals/AnnualTrackersHub'
import type {
  DiaryPlacedSticker,
  GrowthNote,
  JournalPage,
  NoteChecklistItem,
  NoteSticker,
} from '../types'

type ViewTab = 'diary' | 'notes' | 'scrapbook'
type PaperStyle = 'ruled' | 'dotted' | 'grid' | 'blank'
type WeatherId = 'sunny' | 'cloudy' | 'rainy' | 'breezy' | 'night'
type NoteFormat = NonNullable<GrowthNote['noteFormat']>
type TapeStyle = NonNullable<GrowthNote['tapeStyle']>

const WEATHER_OPTIONS: { id: WeatherId; label: string; icon: typeof Sun }[] = [
  { id: 'sunny', label: 'Sunny', icon: Sun },
  { id: 'cloudy', label: 'Cloudy', icon: Cloud },
  { id: 'rainy', label: 'Rainy', icon: CloudRain },
  { id: 'breezy', label: 'Breezy', icon: Wind },
  { id: 'night', label: 'Night', icon: Moon },
]

const PAPER_STYLES: { id: PaperStyle; label: string }[] = [
  { id: 'ruled', label: 'Ruled' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'grid', label: 'Grid' },
  { id: 'blank', label: 'Blank' },
]

const INK_SWATCHES = [
  { id: 'ink', label: 'Ink Black', color: '#241e1b' },
  { id: 'espresso', label: 'Espresso', color: '#4c3224' },
  { id: 'crimson', label: 'Crimson Ink', color: '#8f2429' },
  { id: 'olive', label: 'Forest Olive', color: '#394c2e' },
  { id: 'navy', label: 'Midnight', color: '#23324b' },
]

const DIARY_PROMPTS = [
  'One small moment today that made me pause and smile…',
  'What gave me energy today, and what quietly drained it?',
  'A thing I am proud of showing up for today:',
  'What would make tomorrow feel calm and meaningful?',
  'Three little things I want to remember about this season:',
  'If I were writing a kind note to myself tonight, I would say…',
]

const NOTE_FORMATS: { id: NoteFormat; label: string; desc: string }[] = [
  { id: 'sticky', label: 'Sticky', desc: 'Classic Post-it square' },
  { id: 'lined', label: 'Lined', desc: 'Ruled notepad strip' },
  { id: 'checklist', label: 'Checklist', desc: 'Checkable items' },
  { id: 'quote', label: 'Quote', desc: 'Editorial quote card' },
  { id: 'torn', label: 'Torn Paper', desc: 'Soft scrapbook edge' },
  { id: 'polaroid', label: 'Polaroid', desc: 'Sticker frame + note' },
  { id: 'index', label: 'Index Card', desc: 'Header rule + lines' },
]

const NOTE_TONES = [
  { id: 'cream', label: 'Warm Paper', swatch: '#fbf6ec' },
  { id: 'butter', label: 'Butter Yellow', swatch: '#f9eec4' },
  { id: 'rose', label: 'Dusty Rose', swatch: '#f6e1e2' },
  { id: 'sage', label: 'Soft Sage', swatch: '#e2ead9' },
  { id: 'plum', label: 'Berry Ink', swatch: '#5f313e' },
  { id: 'night', label: 'Midnight', swatch: '#221f22' },
]

const NOTE_CATEGORIES = [
  'Little joys',
  'Gratitude',
  'Daily reflection',
  'Dream',
  'Things I’m learning',
  'For later',
  'Words to keep',
]

const TAPE_OPTIONS: { id: TapeStyle; label: string }[] = [
  { id: 'washi', label: 'Washi Tape' },
  { id: 'pin', label: 'Pushpin' },
  { id: 'clip', label: 'Paperclip' },
  { id: 'none', label: 'None' },
]

const MOOD_TAGS = ['Calm', 'Grateful', 'Hopeful', 'Tired', 'Inspired', 'Reflective', 'Joyful']

function shiftDateKey(dateKey: string, deltaDays: number) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const next = new Date(y, (m || 1) - 1, (d || 1) + deltaDays)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
}

function formatDateHeading(dateKey: string) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  return {
    dayNum: String(date.getDate()).padStart(2, '0'),
    monthYear: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    weekday: date.toLocaleDateString('en-US', { weekday: 'long' }),
    short: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }
}

function StickerBadge({ sticker }: { sticker: NoteSticker }) {
  if (sticker.type === 'image' && sticker.src) {
    return (
      <img
        src={sticker.src}
        alt={sticker.label || 'Note sticker'}
        referrerPolicy="no-referrer"
        className="jd-note-sticker-img"
      />
    )
  }
  return (
    <VisionStickerSvg
      stickerId={sticker.id || 'sparkle'}
      color={sticker.color}
      accent={sticker.accent}
    />
  )
}

function NoteFastener({ style }: { style: TapeStyle }) {
  if (style === 'none') return null
  if (style === 'pin') {
    return (
      <span className="jd-fastener jd-fastener-pin" aria-hidden="true">
        <Pin size={13} strokeWidth={2} />
      </span>
    )
  }
  if (style === 'clip') {
    return (
      <span className="jd-fastener jd-fastener-clip" aria-hidden="true">
        <Paperclip size={15} strokeWidth={1.9} />
      </span>
    )
  }
  return <span className="jd-fastener jd-fastener-washi" aria-hidden="true" />
}

export default function JournalGrowthPage({
  mood,
  setActive,
}: {
  mood: string
  setActive: (page: string) => void
}) {
  const [notes, setNotes] = useState<GrowthNote[]>(() => readSaved('lifesync-growth-notes', []))
  const [pages, setPages] = useState<JournalPage[]>(() => readSaved('lifesync-journal-pages', []))
  const [view, setView] = useState<ViewTab>('diary')
  const [pageError, setPageError] = useState('')
  const [draggingFile, setDraggingFile] = useState(false)
  const pageInput = useRef<HTMLInputElement>(null)

  // Diary state (keyed by date inside lifesync-growth-notes with kind === 'diary')
  const today = getToday()
  const [diaryDate, setDiaryDate] = useState(today)
  const [paperStyle, setPaperStyle] = useState<PaperStyle>('ruled')
  const [diaryFont, setDiaryFont] = useState<VisionFontFamily>('serif')
  const [inkColor, setInkColor] = useState('#241e1b')
  const [promptIndex, setPromptIndex] = useState(0)
  const [diarySavedMsg, setDiarySavedMsg] = useState('')
  const [selectedStickerUid, setSelectedStickerUid] = useState<string | null>(null)
  const [pickerTarget, setPickerTarget] = useState<null | 'diary' | 'note'>(null)
  const diaryPageRef = useRef<HTMLDivElement>(null)
  const dragStickerRef = useRef<{
    uid: string
    startX: number
    startY: number
    origX: number
    origY: number
  } | null>(null)

  // Sticky Note Composer state
  const [composerOpen, setComposerOpen] = useState(false)
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null)
  const [noteTitle, setNoteTitle] = useState('')
  const [noteText, setNoteText] = useState('')
  const [noteCategory, setNoteCategory] = useState('Little joys')
  const [noteTone, setNoteTone] = useState('butter')
  const [noteFormat, setNoteFormat] = useState<NoteFormat>('sticky')
  const [noteTape, setNoteTape] = useState<TapeStyle>('washi')
  const [noteFont, setNoteFont] = useState<VisionFontFamily>('serif')
  const [noteSticker, setNoteSticker] = useState<NoteSticker | null>(null)
  const [checklist, setChecklist] = useState<NoteChecklistItem[]>([
    { id: 1, text: '', done: false },
  ])
  const [newCheckText, setNewCheckText] = useState('')
  const [noteFilter, setNoteFilter] = useState('All')

  useEffect(() => {
    saveLocal('lifesync-growth-notes', notes)
  }, [notes])

  useEffect(() => {
    if (!saveLocal('lifesync-journal-pages', pages)) {
      queueMicrotask(() =>
        setPageError('Browser storage is full — remove an older image before adding another.'),
      )
    }
  }, [pages])

  const diaryEntries = useMemo(
    () =>
      notes
        .filter(n => n.kind === 'diary' && n.entryDate)
        .sort((a, b) => (b.entryDate || '').localeCompare(a.entryDate || '')),
    [notes],
  )

  const stickyNotes = useMemo(
    () => notes.filter(n => n.kind !== 'diary'),
    [notes],
  )

  const filteredNotes = useMemo(
    () =>
      noteFilter === 'All'
        ? stickyNotes
        : stickyNotes.filter(n => n.category === noteFilter),
    [stickyNotes, noteFilter],
  )

  const currentDiary = useMemo(
    () => diaryEntries.find(item => item.entryDate === diaryDate) ?? null,
    [diaryEntries, diaryDate],
  )

  const [draftTitle, setDraftTitle] = useState('')
  const [draftText, setDraftText] = useState('')
  const [draftWeather, setDraftWeather] = useState<WeatherId>('sunny')
  const [draftMood, setDraftMood] = useState(mood || 'Calm')
  const [draftStickers, setDraftStickers] = useState<DiaryPlacedSticker[]>([])

  // Load selected day's diary entry whenever date changes
  useEffect(() => {
    const existing = diaryEntries.find(item => item.entryDate === diaryDate)
    queueMicrotask(() => {
      if (existing) {
        setDraftTitle(existing.title || '')
        setDraftText(existing.text || '')
        setDraftWeather(existing.weather || 'sunny')
        setDraftMood(existing.moodTag || mood || 'Calm')
        setDraftStickers(existing.diaryStickers || [])
        if (existing.paperStyle) setPaperStyle(existing.paperStyle)
        if (existing.fontFamily) setDiaryFont(existing.fontFamily)
        if (existing.inkColor) setInkColor(existing.inkColor)
      } else {
        setDraftTitle('')
        setDraftText('')
        setDraftWeather('sunny')
        setDraftMood(mood || 'Calm')
        setDraftStickers([])
      }
      setSelectedStickerUid(null)
    })
  }, [diaryDate, diaryEntries, mood])

  function saveDiaryPage(silent = false) {
    if (!draftTitle.trim() && !draftText.trim() && draftStickers.length === 0) {
      if (!silent) setDiarySavedMsg('Write a few words or add a sticker first.')
      return
    }
    const existing = notes.find(n => n.kind === 'diary' && n.entryDate === diaryDate)
    const entry: GrowthNote = {
      id: existing?.id ?? Date.now(),
      kind: 'diary',
      entryDate: diaryDate,
      title: draftTitle.trim() || `Dear Diary · ${formatDateHeading(diaryDate).short}`,
      text: draftText,
      category: 'Daily reflection',
      symbol: 'sun',
      tone: 'cream',
      createdAt: existing?.createdAt ?? Date.now(),
      weather: draftWeather,
      moodTag: draftMood,
      paperStyle,
      inkColor,
      fontFamily: diaryFont,
      diaryStickers: draftStickers,
    }
    setNotes(prev => {
      if (existing) return prev.map(item => (item.id === existing.id ? entry : item))
      return [entry, ...prev]
    })
    setDiarySavedMsg('Saved to your diary')
    window.setTimeout(() => setDiarySavedMsg(''), 2400)
  }

  function deleteDiaryEntry() {
    if (!currentDiary) {
      setDraftTitle('')
      setDraftText('')
      setDraftStickers([])
      return
    }
    setNotes(prev => prev.filter(item => item.id !== currentDiary.id))
    setDraftTitle('')
    setDraftText('')
    setDraftStickers([])
    setDiarySavedMsg('Page cleared')
    window.setTimeout(() => setDiarySavedMsg(''), 2000)
  }

  // Drag stickers on the open diary right page
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = dragStickerRef.current
      const box = diaryPageRef.current
      if (!drag || !box) return
      const dxPct = ((event.clientX - drag.startX) / Math.max(1, box.clientWidth)) * 100
      const dyPct = ((event.clientY - drag.startY) / Math.max(1, box.clientHeight)) * 100
      const nx = Math.max(4, Math.min(86, drag.origX + dxPct))
      const ny = Math.max(4, Math.min(86, drag.origY + dyPct))
      setDraftStickers(prev =>
        prev.map(st => (st.uid === drag.uid ? { ...st, x: nx, y: ny } : st)),
      )
    }
    const onUp = () => {
      dragStickerRef.current = null
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  function handleStickerPicked(sticker: NoteSticker) {
    if (pickerTarget === 'diary') {
      const placed: DiaryPlacedSticker = {
        ...sticker,
        uid: `ds-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: 68 - Math.random() * 14,
        y: 12 + Math.random() * 24,
        size: sticker.type === 'image' ? 88 : 68,
        rotation: Math.round((Math.random() - 0.5) * 14),
      }
      setDraftStickers(prev => [...prev, placed])
      setSelectedStickerUid(placed.uid)
    } else if (pickerTarget === 'note') {
      setNoteSticker(sticker)
    }
    setPickerTarget(null)
  }

  function openNewNoteComposer() {
    setEditingNoteId(null)
    setNoteTitle('')
    setNoteText('')
    setNoteCategory('Little joys')
    setNoteTone('butter')
    setNoteFormat('sticky')
    setNoteTape('washi')
    setNoteFont('serif')
    setNoteSticker(null)
    setChecklist([{ id: 1, text: '', done: false }])
    setComposerOpen(true)
    setView('notes')
  }

  function openEditNote(note: GrowthNote) {
    setEditingNoteId(note.id)
    setNoteTitle(note.title || '')
    setNoteText(note.text || '')
    setNoteCategory(note.category || 'Little joys')
    setNoteTone(note.tone || 'cream')
    setNoteFormat(note.noteFormat || 'sticky')
    setNoteTape(note.tapeStyle || 'washi')
    setNoteFont(note.fontFamily || 'serif')
    setNoteSticker(note.sticker || null)
    setChecklist(note.checklist?.length ? note.checklist : [{ id: 1, text: '', done: false }])
    setComposerOpen(true)
    setView('notes')
  }

  function addChecklistLine() {
    const clean = newCheckText.trim()
    if (!clean) return
    setChecklist(prev => [
      ...prev.filter(item => item.text.trim() !== ''),
      { id: Date.now(), text: clean, done: false },
    ])
    setNewCheckText('')
  }

  function saveStickyNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanChecks = checklist.filter(item => item.text.trim().length > 0)
    if (!noteTitle.trim() && !noteText.trim() && !noteSticker && cleanChecks.length === 0) return

    const saved: GrowthNote = {
      id: editingNoteId ?? Date.now(),
      kind: 'note',
      title: noteTitle.trim() || (noteFormat === 'quote' ? '' : 'Little note'),
      text: noteText.trim(),
      category: noteCategory,
      symbol: 'target',
      tone: noteTone,
      createdAt: editingNoteId
        ? notes.find(n => n.id === editingNoteId)?.createdAt ?? Date.now()
        : Date.now(),
      noteFormat,
      tapeStyle: noteTape,
      fontFamily: noteFont,
      sticker: noteSticker,
      checklist: noteFormat === 'checklist' ? cleanChecks : undefined,
    }

    setNotes(prev =>
      editingNoteId ? prev.map(item => (item.id === editingNoteId ? saved : item)) : [saved, ...prev],
    )
    setComposerOpen(false)
    setEditingNoteId(null)
  }

  function toggleBoardCheck(noteId: number, itemId: number) {
    setNotes(prev =>
      prev.map(note => {
        if (note.id !== noteId || !note.checklist) return note
        return {
          ...note,
          checklist: note.checklist.map(item =>
            item.id === itemId ? { ...item, done: !item.done } : item,
          ),
        }
      }),
    )
  }

  async function importJournalPage(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPageError('Choose an image file for your scrapbook page.')
      return
    }
    if (file.size > 6 * 1024 * 1024) {
      setPageError('That image is over 6 MB. Choose a smaller image.')
      return
    }
    try {
      const compressed = await compressImageFile(file, 960, 0.8)
      const id = Date.now()
      const name = file.name.replace(/\.[^.]+$/, '')
      setPages(current => [{ id, name, image: compressed, addedAt: id }, ...current])
      setPageError('')
    } catch {
      setPageError('This image could not be opened. Try saving it again and re-uploading.')
    }
  }

  const dateInfo = formatDateHeading(diaryDate)
  const previewNote: GrowthNote = {
    id: 0,
    title: noteTitle || (noteFormat === 'quote' ? '' : 'Note'),
    text:
      noteText ||
      (noteFormat === 'quote'
        ? 'Collect quiet mornings and things that feel like home.'
        : 'Your note will look right like this on the board.'),
    category: noteCategory,
    symbol: 'target',
    tone: noteTone,
    createdAt: 0,
    noteFormat,
    tapeStyle: noteTape,
    fontFamily: noteFont,
    sticker: noteSticker,
    checklist:
      noteFormat === 'checklist'
        ? checklist.filter(i => i.text.trim()).length
          ? checklist.filter(i => i.text.trim())
          : [
              { id: 1, text: 'Morning tea in peace', done: true },
              { id: 2, text: 'Write 3 lines in diary', done: false },
            ]
        : undefined,
  }

  function renderStyledNote(note: GrowthNote, index = 0, isPreview = false) {
    const fmt = note.noteFormat || 'sticky'
    const tape = note.tapeStyle || 'washi'
    const fam = FONT_FAMILY_CSS[note.fontFamily || (fmt === 'quote' ? 'serif' : 'sans')]
    const tiltClass = isPreview ? '' : `jd-tilt-${index % 5}`
    return (
      <article
        key={isPreview ? 'preview' : note.id}
        className={`jd-note jd-note-${fmt} jd-tone-${note.tone || 'cream'} ${tiltClass}`}
      >
        <NoteFastener style={tape} />

        {note.sticker && fmt !== 'polaroid' && (
          <span className="jd-note-sticker" aria-hidden="true">
            <StickerBadge sticker={note.sticker} />
          </span>
        )}

        <div className="jd-note-head">
          <span className="jd-note-cat">{note.category}</span>
          {!isPreview && (
            <div className="jd-note-acts">
              <button
                type="button"
                aria-label={`Edit ${note.title || 'note'}`}
                onClick={() => openEditNote(note)}
              >
                <Pencil size={12} />
              </button>
              <button
                type="button"
                aria-label={`Remove ${note.title || 'note'}`}
                onClick={() => setNotes(prev => prev.filter(item => item.id !== note.id))}
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}
        </div>

        {fmt === 'polaroid' && (
          <div className="jd-polaroid-well">
            {note.sticker ? (
              <StickerBadge sticker={note.sticker} />
            ) : (
              <div className="jd-polaroid-placeholder">
                <Sparkles size={18} strokeWidth={1.6} />
                <span>Add a Pinterest or SVG sticker</span>
              </div>
            )}
          </div>
        )}

        {fmt === 'quote' && <span className="jd-quote-glyph" aria-hidden="true">“</span>}

        {note.title && (
          <h3 style={{ fontFamily: fmt === 'quote' ? FONT_FAMILY_CSS.serif : fam }}>
            {note.title}
          </h3>
        )}

        {fmt === 'checklist' && note.checklist?.length ? (
          <ul className="jd-checklist">
            {note.checklist.map(item => (
              <li key={item.id} className={item.done ? 'is-done' : ''}>
                <button
                  type="button"
                  disabled={isPreview}
                  aria-label={item.done ? `Uncheck ${item.text}` : `Check ${item.text}`}
                  onClick={() => toggleBoardCheck(note.id, item.id)}
                >
                  {item.done && <Check size={10} strokeWidth={3} />}
                </button>
                <span style={{ fontFamily: fam }}>{item.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          note.text && <p style={{ fontFamily: fam }}>{note.text}</p>
        )}

        {!isPreview && (
          <small className="jd-note-date">
            {new Date(note.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </small>
        )}
      </article>
    )
  }

  return (
    <section className="jd-page">
      {/* Header + Mode Switcher */}
      <div className="growth-hero scrapbook-hero">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> JOURNAL & GROWTH
          </span>
          <h1>
            Journal<span className="title-period">.</span>
          </h1>
        </div>
        <span className="growth-hero-art" aria-hidden="true">
          <BookOpen size={26} strokeWidth={1.6} />
        </span>
      </div>

      <div className="jd-mode-bar">
        <div className="jd-mode-tabs" role="tablist" aria-label="Journal workspace view">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'diary'}
            className={view === 'diary' ? 'is-active' : ''}
            onClick={() => setView('diary')}
          >
            <BookOpen size={14} /> Open Diary
            <span className="jd-tab-count">{diaryEntries.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'notes'}
            className={view === 'notes' ? 'is-active' : ''}
            onClick={() => setView('notes')}
          >
            <StickyNote size={14} /> Sticky Notes
            <span className="jd-tab-count">{stickyNotes.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'scrapbook'}
            className={view === 'scrapbook' ? 'is-active' : ''}
            onClick={() => setView('scrapbook')}
          >
            <Images size={14} /> Scrapbook
            <span className="jd-tab-count">{pages.length}</span>
          </button>
        </div>

        <div className="jd-mode-actions">
          <button type="button" className="health-secondary" onClick={() => setActive('Pinterest Hub')}>
            Pinterest Hub <ArrowRight size={13} />
          </button>
          <button type="button" className="primary-action" onClick={openNewNoteComposer}>
            <Plus size={14} /> New Sticky Note
          </button>
        </div>
      </div>

      {/* TAB 1: OPEN-BOOK DIARY */}
      {view === 'diary' && (
        <div className="jd-diary-wrap">
          <div className="jd-diary-toolbar">
            <div className="jd-tool-group">
              <span className="section-kicker">PAPER</span>
              {PAPER_STYLES.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className={paperStyle === p.id ? 'is-active' : ''}
                  onClick={() => setPaperStyle(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="jd-tool-group">
              <span className="section-kicker">INK</span>
              <select
                aria-label="Diary font"
                value={diaryFont}
                onChange={e => setDiaryFont(e.target.value as VisionFontFamily)}
              >
                <option value="serif">Editorial Serif</option>
                <option value="script">Handwritten</option>
                <option value="sans">Clean Sans</option>
                <option value="mono">Typewriter</option>
              </select>
              <div className="jd-ink-dots">
                {INK_SWATCHES.map(swatch => (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={swatch.label}
                    title={swatch.label}
                    className={inkColor === swatch.color ? 'is-active' : ''}
                    style={{ background: swatch.color }}
                    onClick={() => setInkColor(swatch.color)}
                  />
                ))}
              </div>
            </div>

            <div className="jd-tool-group">
              <button
                type="button"
                className="jd-sticker-btn"
                onClick={() => setPickerTarget('diary')}
              >
                <Sparkles size={13} /> Add Sticker
              </button>
              <button
                type="button"
                className="primary-action"
                onClick={() => saveDiaryPage(false)}
              >
                Save page <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Open Hardcover Book Spread */}
          <div className="jd-book-cover">
            <span className="jd-ribbon" aria-hidden="true" />
            <div className="jd-book-spread">
              {/* LEFT PAGE — Date, Weather, Mood, Prompt, Archive */}
              <aside className="jd-page-left">
                <div className="jd-date-nav">
                  <button
                    type="button"
                    aria-label="Previous day"
                    onClick={() => setDiaryDate(prev => shiftDateKey(prev, -1))}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <input
                    type="date"
                    aria-label="Pick diary date"
                    value={diaryDate}
                    onChange={e => e.target.value && setDiaryDate(e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label="Next day"
                    onClick={() => setDiaryDate(prev => shiftDateKey(prev, 1))}
                  >
                    <ChevronRight size={15} />
                  </button>
                  {diaryDate !== today && (
                    <button
                      type="button"
                      className="jd-today-pill"
                      onClick={() => setDiaryDate(today)}
                    >
                      Today
                    </button>
                  )}
                </div>

                <div className="jd-date-hero">
                  <span className="jd-date-num">{dateInfo.dayNum}</span>
                  <div>
                    <strong>{dateInfo.monthYear}</strong>
                    <small>{dateInfo.weekday}</small>
                  </div>
                </div>

                <div className="jd-left-section">
                  <span className="section-kicker">WEATHER</span>
                  <div className="jd-weather-row">
                    {WEATHER_OPTIONS.map(opt => {
                      const Icon = opt.icon
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.label}
                          aria-label={opt.label}
                          className={draftWeather === opt.id ? 'is-active' : ''}
                          onClick={() => setDraftWeather(opt.id)}
                        >
                          <Icon size={15} strokeWidth={1.75} />
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="jd-left-section">
                  <span className="section-kicker">FEELING</span>
                  <div className="jd-mood-chips">
                    {MOOD_TAGS.map(tag => (
                      <button
                        key={tag}
                        type="button"
                        className={draftMood === tag ? 'is-active' : ''}
                        onClick={() => setDraftMood(tag)}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="jd-prompt-card">
                  <span className="section-kicker">WRITING PROMPT</span>
                  <p>{DIARY_PROMPTS[promptIndex]}</p>
                  <div className="jd-prompt-btns">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftText(prev =>
                          prev ? `${prev}\n\n${DIARY_PROMPTS[promptIndex]}\n` : `${DIARY_PROMPTS[promptIndex]}\n`,
                        )
                      }
                    >
                      Insert prompt
                    </button>
                    <button
                      type="button"
                      aria-label="Next prompt"
                      onClick={() => setPromptIndex(i => (i + 1) % DIARY_PROMPTS.length)}
                    >
                      <RotateCw size={12} /> Another
                    </button>
                  </div>
                </div>

                <div className="jd-left-section jd-archive-box">
                  <span className="section-kicker">RECENT PAGES ({diaryEntries.length})</span>
                  {diaryEntries.length ? (
                    <div className="jd-archive-list">
                      {diaryEntries.slice(0, 6).map(entry => (
                        <button
                          key={entry.id}
                          type="button"
                          className={entry.entryDate === diaryDate ? 'is-active' : ''}
                          onClick={() => entry.entryDate && setDiaryDate(entry.entryDate)}
                        >
                          <span>{entry.entryDate ? formatDateHeading(entry.entryDate).short : 'Page'}</span>
                          <strong>{entry.title}</strong>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <small className="jd-muted-small">Your written days will appear here so you can flip back anytime.</small>
                  )}
                </div>
              </aside>

              {/* Center Binding Spine Shadow */}
              <div className="jd-spine" aria-hidden="true" />

              {/* RIGHT PAGE — Actual Writing Sheet */}
              <div
                ref={diaryPageRef}
                className={`jd-page-right paper-${paperStyle}`}
                onPointerDown={() => setSelectedStickerUid(null)}
              >
                <div className="jd-margin-line" aria-hidden="true" />

                <input
                  className="jd-entry-title"
                  value={draftTitle}
                  onChange={e => setDraftTitle(e.target.value)}
                  placeholder="Dear Diary…"
                  maxLength={90}
                  style={{ fontFamily: FONT_FAMILY_CSS[diaryFont], color: inkColor }}
                />

                <textarea
                  className="jd-entry-body"
                  value={draftText}
                  onChange={e => setDraftText(e.target.value)}
                  placeholder="Write freely here — private by default, stored on your device and synced only when you sign in…"
                  style={{ fontFamily: FONT_FAMILY_CSS[diaryFont], color: inkColor }}
                  maxLength={6000}
                />

                {/* Placed Draggable Stickers on the Diary Page */}
                {draftStickers.map(st => {
                  const selected = selectedStickerUid === st.uid
                  return (
                    <div
                      key={st.uid}
                      className={`jd-placed-sticker ${selected ? 'is-selected' : ''}`}
                      style={{
                        left: `${st.x}%`,
                        top: `${st.y}%`,
                        width: st.size,
                        height: st.size,
                        transform: `rotate(${st.rotation}deg)`,
                      }}
                      onPointerDown={event => {
                        event.stopPropagation()
                        setSelectedStickerUid(st.uid)
                        dragStickerRef.current = {
                          uid: st.uid,
                          startX: event.clientX,
                          startY: event.clientY,
                          origX: st.x,
                          origY: st.y,
                        }
                      }}
                    >
                      <StickerBadge sticker={st} />
                      {selected && (
                        <div className="jd-placed-acts" onPointerDown={e => e.stopPropagation()}>
                          <button
                            type="button"
                            aria-label="Smaller sticker"
                            onClick={() =>
                              setDraftStickers(prev =>
                                prev.map(item =>
                                  item.uid === st.uid ? { ...item, size: Math.max(40, item.size - 12) } : item,
                                ),
                              )
                            }
                          >
                            −
                          </button>
                          <button
                            type="button"
                            aria-label="Larger sticker"
                            onClick={() =>
                              setDraftStickers(prev =>
                                prev.map(item =>
                                  item.uid === st.uid ? { ...item, size: Math.min(160, item.size + 12) } : item,
                                ),
                              )
                            }
                          >
                            +
                          </button>
                          <button
                            type="button"
                            aria-label="Rotate sticker"
                            onClick={() =>
                              setDraftStickers(prev =>
                                prev.map(item =>
                                  item.uid === st.uid ? { ...item, rotation: (item.rotation + 15) % 360 } : item,
                                ),
                              )
                            }
                          >
                            <RotateCw size={10} />
                          </button>
                          <button
                            type="button"
                            aria-label="Remove sticker"
                            onClick={() =>
                              setDraftStickers(prev => prev.filter(item => item.uid !== st.uid))
                            }
                          >
                            <X size={10} />
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}

                <div className="jd-page-foot">
                  <small>
                    {diarySavedMsg
                      ? diarySavedMsg
                      : currentDiary
                        ? 'Saved entry · edit anytime'
                        : 'Unsaved blank page'}
                    {' · '}
                    {draftText.trim() ? `${draftText.trim().split(/\s+/).length} words` : '0 words'}
                  </small>
                  <button type="button" className="jd-clear-link" onClick={deleteDiaryEntry}>
                    <Trash2 size={12} /> {currentDiary ? 'Delete page' : 'Clear'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM STICKY NOTES */}
      {view === 'notes' && (
        <div className="jd-notes-wrap">
          {composerOpen && (
            <form className="panel jd-composer" onSubmit={saveStickyNote}>
              <div className="jd-composer-head">
                <div>
                  <span className="section-kicker">{editingNoteId ? 'EDIT NOTE' : 'CREATE STICKY NOTE'}</span>
                  <h3>Pick your format, paper & sticker</h3>
                </div>
                <button
                  type="button"
                  className="jd-icon-btn"
                  aria-label="Close note composer"
                  onClick={() => setComposerOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="jd-composer-grid">
                <div className="jd-composer-controls">
                  {/* Note Format Picker */}
                  <div className="jd-field-block">
                    <span className="section-kicker">NOTE FORMAT</span>
                    <div className="jd-format-pills">
                      {NOTE_FORMATS.map(fmt => (
                        <button
                          key={fmt.id}
                          type="button"
                          className={noteFormat === fmt.id ? 'is-active' : ''}
                          onClick={() => setNoteFormat(fmt.id)}
                          title={fmt.desc}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="jd-row-2">
                    <label className="jd-field">
                      Title {noteFormat === 'quote' ? '(optional)' : ''}
                      <input
                        value={noteTitle}
                        onChange={e => setNoteTitle(e.target.value)}
                        placeholder={noteFormat === 'checklist' ? 'Today’s cozy list' : 'A note to keep'}
                        maxLength={70}
                      />
                    </label>
                    <label className="jd-field">
                      Collection
                      <select value={noteCategory} onChange={e => setNoteCategory(e.target.value)}>
                        {NOTE_CATEGORIES.map(c => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {noteFormat === 'checklist' ? (
                    <div className="jd-field-block">
                      <span className="section-kicker">CHECKLIST ITEMS</span>
                      <div className="jd-check-editor">
                        {checklist.filter(i => i.text.trim()).map(item => (
                          <div key={item.id} className="jd-check-edit-row">
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={() =>
                                setChecklist(prev =>
                                  prev.map(x => (x.id === item.id ? { ...x, done: !x.done } : x)),
                                )
                              }
                            />
                            <span>{item.text}</span>
                            <button
                              type="button"
                              aria-label="Remove item"
                              onClick={() => setChecklist(prev => prev.filter(x => x.id !== item.id))}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                        <div className="jd-check-add">
                          <input
                            value={newCheckText}
                            onChange={e => setNewCheckText(e.target.value)}
                            placeholder="Add a checklist item…"
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                addChecklistLine()
                              }
                            }}
                          />
                          <button type="button" className="vs-small-primary" onClick={addChecklistLine}>
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="jd-field">
                      Your note
                      <textarea
                        rows={4}
                        value={noteText}
                        onChange={e => setNoteText(e.target.value)}
                        placeholder={
                          noteFormat === 'quote'
                            ? 'Write a quote or affirmation you love…'
                            : 'Write a thought, idea, or reminder…'
                        }
                        maxLength={600}
                      />
                    </label>
                  )}

                  <div className="jd-row-2">
                    <div className="jd-field-block">
                      <span className="section-kicker">PAPER COLOR</span>
                      <div className="jd-tone-swatches">
                        {NOTE_TONES.map(t => (
                          <button
                            key={t.id}
                            type="button"
                            title={t.label}
                            aria-label={t.label}
                            className={noteTone === t.id ? 'is-active' : ''}
                            style={{ background: t.swatch }}
                            onClick={() => setNoteTone(t.id)}
                          />
                        ))}
                      </div>
                    </div>
                    <label className="jd-field">
                      Font style
                      <select
                        value={noteFont}
                        onChange={e => setNoteFont(e.target.value as VisionFontFamily)}
                      >
                        <option value="serif">Editorial Serif</option>
                        <option value="script">Handwritten</option>
                        <option value="sans">Clean Sans</option>
                        <option value="mono">Typewriter</option>
                      </select>
                    </label>
                  </div>

                  <div className="jd-row-2">
                    <div className="jd-field-block">
                      <span className="section-kicker">FASTENER</span>
                      <div className="jd-mini-pills">
                        {TAPE_OPTIONS.map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            className={noteTape === opt.id ? 'is-active' : ''}
                            onClick={() => setNoteTape(opt.id)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="jd-field-block">
                      <span className="section-kicker">STICKER (SVG / PINTEREST)</span>
                      <div className="jd-sticker-pick-row">
                        <button
                          type="button"
                          className="jd-sticker-btn"
                          onClick={() => setPickerTarget('note')}
                        >
                          <Sparkles size={13} /> {noteSticker ? 'Change sticker' : 'Add sticker'}
                        </button>
                        {noteSticker && (
                          <button
                            type="button"
                            className="jd-clear-link"
                            onClick={() => setNoteSticker(null)}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Preview */}
                <div className="jd-composer-preview">
                  <span className="section-kicker">LIVE PREVIEW</span>
                  <div className="jd-preview-stage">{renderStyledNote(previewNote, 0, true)}</div>
                  <div className="jd-composer-actions">
                    <button type="button" className="cancel-button" onClick={() => setComposerOpen(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="save-button">
                      {editingNoteId ? 'Save changes' : 'Pin this note'} <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* Filter pills */}
          <div className="pin-filter-bar" role="group" aria-label="Filter sticky notes">
            {['All', ...NOTE_CATEGORIES].map(cat => (
              <button
                key={cat}
                type="button"
                className={`pin-chip ${noteFilter === cat ? 'is-active' : ''}`}
                onClick={() => setNoteFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredNotes.length ? (
            <div className="jd-notes-wall">
              {filteredNotes.map((note, idx) => renderStyledNote(note, idx))}
              <button type="button" className="scrapbook-add-card" onClick={openNewNoteComposer}>
                <span>
                  <Plus size={18} strokeWidth={2} />
                </span>
                <strong>Pin a new note</strong>
                <small>Choose format, paper color & Pinterest sticker.</small>
              </button>
            </div>
          ) : (
            <div className="panel scrapbook-empty">
              <span className="empty-icon-badge">
                <Leaf size={18} strokeWidth={1.75} />
              </span>
              <h2>No sticky notes yet.</h2>
              <p>Create a Post-it, ruled note, checklist, quote card, or Polaroid with Pinterest stickers.</p>
              <button type="button" className="primary-action" onClick={openNewNoteComposer}>
                <Plus size={14} /> Add your first note
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SCRAPBOOK PAGES */}
      {view === 'scrapbook' && (
        <div className="jd-scrap-wrap">
          <div className="journal-import-area">
            <input
              ref={pageInput}
              type="file"
              accept="image/*"
              hidden
              onChange={event => {
                void importJournalPage(event.target.files?.[0])
                event.currentTarget.value = ''
              }}
            />
            <div
              className={`journal-dropzone ${draggingFile ? 'journal-dropzone-active' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => pageInput.current?.click()}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  pageInput.current?.click()
                }
              }}
              onDragOver={event => {
                event.preventDefault()
                setDraggingFile(true)
              }}
              onDragLeave={() => setDraggingFile(false)}
              onDrop={event => {
                event.preventDefault()
                setDraggingFile(false)
                void importJournalPage(event.dataTransfer.files[0])
              }}
            >
              <span className="journal-drop-icon">
                <Images size={17} />
              </span>
              <strong>Drop in a journal spread or Pinterest page</strong>
              <small>Drag an image here, or browse · auto-compressed for fast sync</small>
            </div>
            {pageError && (
              <p className="journal-import-error" role="alert">
                {pageError}
              </p>
            )}
          </div>

          {pages.length ? (
            <div className="scrapbook-board">
              {pages.map(page => (
                <article className="scrapbook-page-card" key={page.id}>
                  <img src={page.image} alt={`Journal page: ${page.name}`} referrerPolicy="no-referrer" />
                  <div className="scrapbook-page-caption">
                    <span>
                      {page.name}
                      {page.boardName && <small>From {page.boardName}</small>}
                    </span>
                    {page.sourceUrl && (
                      <a href={page.sourceUrl} target="_blank" rel="noreferrer">
                        Open Pin
                      </a>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove journal page ${page.name}`}
                      onClick={() => setPages(current => current.filter(item => item.id !== page.id))}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <span className="scrapbook-tape" aria-hidden="true" />
                </article>
              ))}
            </div>
          ) : (
            <div className="panel scrapbook-empty">
              <span className="empty-icon-badge">
                <Images size={18} strokeWidth={1.75} />
              </span>
              <h2>No scrapbook pages yet.</h2>
              <p>Upload spreads from Pinterest or photos you want to keep private.</p>
            </div>
          )}
        </div>
      )}

      <div className="analytics-all-charts" style={{ marginTop: 18 }}>
        <GratitudePixelsCard notes={notes} />
        <DreamsPixelsCard notes={notes} />
      </div>

      {pickerTarget && (
        <StickerPickerModal
          title={pickerTarget === 'diary' ? 'Decorate your diary page' : 'Pick a sticker for this note'}
          onSelect={handleStickerPicked}
          onClose={() => setPickerTarget(null)}
        />
      )}
    </section>
  )
}
