import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BellRing, BookOpen, CalendarDays, Check, CheckCircle2, ChevronDown,
  Circle, Clock3, Download, Droplets, Flame, Flower2, Heart, Home, Layers, Menu, Plus, RefreshCw,
  Search, SlidersHorizontal, Sprout, Sun, Target, Trash2, Users, Wallet, X, Images,
  Pencil, ChartNoAxesCombined, Activity, Moon, ImageUp,
} from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ConnectionsPage from './ConnectionsPage'
import { OfflineBanner } from './AppStates'
import {
  databaseRequest,
  getUserDisplayLabel,
  hasDeclinedSyncConsent,
  hasOAuthError,
  hasSyncConsent,
  isSupabaseConfigured,
  readSession,
  respondToFriendRequest,
  subscribeSyncStatus,
  type FriendRequest,
  type LifeSyncProfile,
  type LifeSyncSession,
  type SyncState,
} from './lib/supabase'
import ProgressRing from './components/visuals/ProgressRing'
import WaterGlass from './components/visuals/WaterGlass'
import SavingsJar from './components/visuals/SavingsJar'
import MoodGlyph from './components/visuals/MoodGlyph'
import ReadingBookshelf from './components/visuals/ReadingBookshelf'
import DailyMetricChart from './components/visuals/DailyMetricChart'
import StepsCard from './components/visuals/StepsCard'
import {
  MoodPixelsCard,
  ReadingPixelsCard,
  SleepPixelsCard,
  SpendingPixelsCard,
  StepsPixelsCard,
  WaterPixelsCard,
} from './components/visuals/AnnualTrackersHub'
import RangeFilter, { type ChartRange } from './components/visuals/RangeFilter'
import GrowingWorldCard from './components/worlds/GrowingWorldCard'
import LevelUpCelebration, { type CelebrationEvent } from './components/worlds/LevelUpCelebration'
import WorldOnboardingModal from './components/worlds/WorldOnboardingModal'
import {
  CELEBRATED_KEY,
  WORLD_CHOSEN_KEY,
  getLeagueForLevel,
  getLevelFromXp,
} from './utils/tokenEconomy'
import MobileBottomNav from './components/MobileBottomNav'
import PlansPage from './pages/PlansPage'
import AnalyticsPage from './pages/AnalyticsPage'
import WorldsPage from './pages/WorldsPage'
import CalendarRemindersPage from './pages/CalendarRemindersPage'
import PinterestHubPage, { type PinterestInspiration } from './pages/PinterestHubPage'
import VisionBoardPage from './pages/VisionBoardPage'
import JournalGrowthPage from './pages/JournalGrowthPage'
import SettingsPage from './pages/SettingsPage'
import { useReminderAlerts } from './hooks/useReminderAlerts'
import { usePwaInstall } from './hooks/usePwaInstall'
import { ingestAndroidStepParams, useStepsTracker } from './hooks/useStepsTracker'
import { THEME_PRESETS, clampTextSize, isThemePresetId } from './utils/themes'
import { normalizeLegacyMood } from './utils/yearTrackers'
import { PAGE_ROUTES, ROUTE_TO_PAGE, getToday, nextId, readSaved, saveLocal, toDateKey } from './utils/storage'
import type {
  BookVerseBook,
  DailyReminder,
  Habit,
  MoneyDraft,
  MoneyEntry,
  Mood,
  ReadingBook,
  Task,
  ThemePresetId,
  WellnessLog,
  WorldThemeId,
} from './types'
import './App.css'
import XpCard, { XpTopbarPill, useXpLedger } from './XpCard'
import './playful.css'
type OcrEngine = { createWorker: (language: string, oem?: number, options?: { logger?: (event: { status?: string; progress?: number }) => void }) => Promise<{ recognize: (image: File) => Promise<{ data: { text: string } }>; terminate: () => Promise<void> }> }

function loadOcrEngine(): Promise<OcrEngine> {
  const current = (window as Window & { Tesseract?: OcrEngine }).Tesseract
  if (current) return Promise.resolve(current)
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-lifesync-ocr]')
    const script = existing ?? document.createElement('script')
    const fail = () => reject(new Error('The local OCR engine could not load. Check your internet connection and try again.'))
    script.addEventListener('load', () => {
      const loaded = (window as Window & { Tesseract?: OcrEngine }).Tesseract
      if (loaded) resolve(loaded)
      else fail()
    }, { once: true })
    script.addEventListener('error', fail, { once: true })
    if (!existing) {
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js'
      script.async = true
      script.dataset.lifesyncOcr = 'true'
      document.head.appendChild(script)
    }
  })
}

function parseOcrTransactions(text: string): MoneyDraft[] {
  const datePattern = /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})\b/i
  const currencyPattern = /(?:₹|Rs\.?|INR)\s*([\d,]+(?:\.\d{1,2})?)/gi
  const numericPattern = /(?<![\d/])((?:\d{1,3}(?:,\d{3})+|\d{3,})(?:\.\d{1,2})?)(?![\d/])/g
  const candidates: MoneyDraft[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/[|\u00a0]+/g, ' ').replace(/\s+/g, ' ').trim()
    if (line.length < 5) continue
    const dateMatch = line.match(datePattern)
    const currencyMatches = [...line.matchAll(currencyPattern)]
    const amountMatches = currencyMatches.length ? currencyMatches : [...line.matchAll(numericPattern)]
    if (!amountMatches.length) continue
    const amountMatch = amountMatches[amountMatches.length - 1]
    const rawAmount = amountMatch[1] ?? amountMatch[0].replace(/^(?:₹|Rs\.?|INR)\s*/i, '')
    const value = Number(rawAmount.replace(/,/g, ''))
    if (!Number.isFinite(value) || value <= 0 || value > 100000000) continue
    let date = getToday()
    if (dateMatch) {
      const value = dateMatch[0]
      const monthText = value.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{2,4})$/)
      if (monthText) {
        const parsed = new Date(`${monthText[2]} 1, ${monthText[3]}`)
        if (!Number.isNaN(parsed.getTime())) date = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${monthText[1].padStart(2, '0')}`
      } else {
        const [first, second, yearValue] = value.split(/[/-]/).map(Number)
        const year = yearValue < 100 ? 2000 + yearValue : yearValue
        const parsed = new Date(year, second - 1, first)
        if (parsed.getDate() === first && parsed.getMonth() === second - 1) date = toDateKey(parsed)
      }
    }
    const direction = /\b(?:credit|received|refund|salary|cashback|\bcr\b)\b/i.test(line) && !/\b(?:debit|\bdr\b)\b/i.test(line)
    const label = line.replace(datePattern, ' ').replace(amountMatch[0], ' ').replace(/\b(?:credit|debit|received|refund|salary|cashback|cr|dr|upi|inr)\b/gi, ' ').replace(/[₹|]/g, ' ').replace(/\s+/g, ' ').trim()
    if (!label || /^(?:date|amount|balance|transaction|statement)$/i.test(label)) continue
    candidates.push({ id: Date.now() + candidates.length, label: label.slice(0, 80), amount: value, kind: direction ? 'Income' : 'Expense', category: 'Everyday', date, selected: true })
  }
  return candidates
}
const bookVerseUrl = 'https://bookverse-alpha-henna.vercel.app/'

function LibraryPage({
  readingLogs,
  onRecordPages,
}: {
  readingLogs: Record<string, number>
  onRecordPages: (delta: number) => void
}) {
  const [books, setBooks] = useState<ReadingBook[]>(() => readSaved('lifesync-library-books', []))
  const [bookVerseBooks, setBookVerseBooks] = useState<BookVerseBook[]>(() => readSaved('lifesync-bookverse-books', []))
  const [syncStatus, setSyncStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const [filter, setFilter] = useState<'All' | ReadingBook['status']>('All')
  const [readingRange, setReadingRange] = useState<ChartRange>('week')
  useEffect(() => localStorage.setItem('lifesync-library-books', JSON.stringify(books)), [books])
  useEffect(() => localStorage.setItem('lifesync-bookverse-books', JSON.stringify(bookVerseBooks)), [bookVerseBooks])
  useEffect(() => {
    function receiveBookVerse(event: MessageEvent) {
      if (event.origin !== new URL(bookVerseUrl).origin || event.data?.type !== 'lifesync:bookverse-books' || !Array.isArray(event.data.books)) return
      const clean = event.data.books.filter((book: unknown): book is BookVerseBook => {
        if (!book || typeof book !== 'object') return false
        const item = book as Partial<BookVerseBook>
        return typeof item.id === 'string' && typeof item.title === 'string' && typeof item.author === 'string' && typeof item.pageCount === 'number' && typeof item.lastPage === 'number'
      }).map((book: BookVerseBook) => ({ ...book, pageCount: Math.max(0, book.pageCount), lastPage: Math.max(1, book.lastPage) }))
      setBookVerseBooks(clean)
      setSyncStatus(`Synced ${clean.length} ${clean.length === 1 ? 'book' : 'books'} from BookVerse.`)
    }
    window.addEventListener('message', receiveBookVerse)
    return () => window.removeEventListener('message', receiveBookVerse)
  }, [])
  const visible = books.filter(book => filter === 'All' || book.status === filter)
  const readingSeries = useMemo(() => {
    const base = new Date(`${getToday()}T12:00:00`)
    if (readingRange === 'year') {
      return Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(base.getFullYear(), base.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        const total = Object.entries(readingLogs).reduce((sum, [k, v]) => (k.startsWith(prefix) ? sum + v : sum), 0)
        return { label: d.toLocaleDateString('en-US', { month: 'short' }), value: total }
      })
    }
    const dayCount = readingRange === 'week' ? 7 : 30
    return Array.from({ length: dayCount }, (_, idx) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (dayCount - 1 - idx))
      const key = toDateKey(d)
      return {
        label: readingRange === 'week' ? d.toLocaleDateString('en-US', { weekday: 'short' }) : String(d.getDate()),
        value: readingLogs[key] ?? 0,
      }
    })
  }, [readingLogs, readingRange])
  const pagesInRange = readingSeries.reduce((sum, p) => sum + p.value, 0)
  function addBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    setBooks(current => [{ id: Date.now(), title: title.trim(), author: author.trim() || 'Author not added', totalPages: Math.max(1, Number(pages) || 1), currentPage: 0, status: 'Want to read' }, ...current])
    setTitle(''); setAuthor(''); setPages(''); setAdding(false)
  }
  function updatePage(book: ReadingBook, page: number) {
    const currentPage = Math.max(0, Math.min(book.totalPages, page))
    const delta = currentPage - book.currentPage
    if (delta !== 0) onRecordPages(delta)
    setBooks(current => current.map(item => item.id === book.id ? { ...item, currentPage, status: currentPage === item.totalPages ? 'Finished' : currentPage > 0 ? 'Reading' : item.status } : item))
  }
  function syncBookVerse() {
    const origin = window.location.origin
    window.open(`${bookVerseUrl}sync/lifesync?origin=${encodeURIComponent(origin)}`, 'bookverse-library-sync', 'popup,width=460,height=600')
    setSyncStatus('BookVerse opened. Confirm “Share bookshelf” there to sync your books here.')
  }
  const readPages = bookVerseBooks.reduce((sum, book) => sum + Math.max(0, Math.min(book.pageCount, book.lastPage - 1)), 0)
  const finishedBooks = bookVerseBooks.filter(book => book.pageCount > 0 && book.lastPage >= book.pageCount).length
  const recentBook = [...bookVerseBooks].filter(book => book.lastOpenedAt).sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0))[0]
  return <section className="library-page">
    <div className="library-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> LIBRARY</span><h1>Library<span className="title-period">.</span></h1></div><button className="primary-action" onClick={() => setAdding(value => !value)}><Plus size={15} /> Add book</button></div>
    <div className="bookverse-banner"><span className="bookverse-mark"><BookOpen size={22} /></span><span className="bookverse-copy"><small>BOOKVERSE</small><strong>Sync reading progress</strong></span><a className="bookverse-open" href={bookVerseUrl} target="_blank" rel="noreferrer">Open <ArrowRight size={14} /></a><button className="bookverse-sync-button" onClick={syncBookVerse}><RefreshCw size={14} strokeWidth={1.75} /> Sync</button></div>
    {syncStatus && <div className="bookverse-sync-status" role="status">{syncStatus}</div>}
    {bookVerseBooks.length > 0 && <><div className="bookverse-reading-preview"><div><span className="section-kicker">BOOKVERSE</span><h2>Synced books</h2>{recentBook && <p>Last opened: <strong>{recentBook.title}</strong></p>}</div><div className="bookverse-preview-stats"><div><strong>{bookVerseBooks.length}</strong><span>books</span></div><div><strong>{readPages.toLocaleString()}</strong><span>pages</span></div><div><strong>{finishedBooks}</strong><span>finished</span></div></div></div><section className="bookverse-shelf-section"><div className="bookverse-shelf-heading"><div><span className="section-kicker">SHELF</span></div><span>{bookVerseBooks.length} titles</span></div><div className="bookverse-shelf" aria-label="Books synced from BookVerse">{bookVerseBooks.map((book, index) => { const pageCount = Math.max(0, book.pageCount); const progress = pageCount ? Math.min(100, Math.round(Math.max(0, book.lastPage - 1) / pageCount * 100)) : 0; const colors = ['#9d6d75','#78866c','#b38c60','#81758c','#5e7d80','#a16f55']; return <article className="bookverse-shelf-book" key={book.id} tabIndex={0} aria-label={`${book.title} by ${book.author}, ${progress}% read`} style={{ '--book-color': colors[index % colors.length], '--book-tilt': `${index % 2 ? 2 : -2}deg` } as React.CSSProperties} title={`${book.title} — ${progress}% read`}><span className="bookverse-spine"><strong>{book.title}</strong><small>{book.author}</small></span><span className="bookverse-book-tooltip"><strong>{book.title}</strong><small>{book.author}</small><i><b style={{ width: `${progress}%` }} /></i><em>{progress}% read{pageCount ? ` · page ${Math.min(book.lastPage, pageCount)} of ${pageCount}` : ''}</em></span></article> })}</div></section></>}
    {adding && <form className="panel library-add-form" onSubmit={addBook}><div className="section-kicker">NEW BOOK</div><div className="library-form-grid"><label>Title<input value={title} onChange={event => setTitle(event.target.value)} required placeholder="Book title" maxLength={90} autoFocus /></label><label>Author<input value={author} onChange={event => setAuthor(event.target.value)} placeholder="Author" maxLength={70} /></label><label>Pages<input type="number" min="1" value={pages} onChange={event => setPages(event.target.value)} placeholder="Pages" /></label></div><div className="library-form-actions"><button className="cancel-button" type="button" onClick={() => setAdding(false)}>Cancel</button><button className="save-button" type="submit">Add book <ArrowRight size={14} /></button></div></form>}
    <div className="chart-panel-head" style={{ marginTop: 6 }}><div><span className="section-kicker">READING LOG</span><h3 style={{ margin: '4px 0 0', fontSize: 'calc(18px * var(--ls-text-scale, 1))', color: 'var(--ink)' }}>Daily pages</h3></div><RangeFilter value={readingRange} onChange={setReadingRange} label="Reading chart range" /></div>
    <DailyMetricChart kicker="PAGES READ" title="Pages read" stat={`${pagesInRange} pages`} data={readingSeries} color="#8b5cf6" unit="pages" seriesLabel="Pages" emptyLabel="Update a book page to track daily reading" />
    <ReadingPixelsCard readingLogs={readingLogs} />
    <ReadingBookshelf books={books} />
    <div className="library-toolbar"><div><span className="section-kicker">BOOKS · {books.length}</span></div><div className="library-filters">{(['All','Reading','Want to read','Finished'] as const).map(item => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
    {visible.length ? <div className="library-grid">{visible.map((book, index) => <article className={`panel library-book book-tone-${index % 4}`} key={book.id}><div className="library-book-top"><span className="library-book-icon"><BookOpen size={18} /></span><button aria-label={`Remove ${book.title}`} onClick={() => setBooks(current => current.filter(item => item.id !== book.id))}><Trash2 size={14} /></button></div><span className="book-status">{book.status}</span><h2>{book.title}</h2><p>{book.author}</p><div className="book-progress-meta"><span>{book.currentPage} / {book.totalPages} pages</span><strong>{Math.round(book.currentPage / book.totalPages * 100)}%</strong></div><div className="health-progress-track"><span style={{ width: `${book.currentPage / book.totalPages * 100}%` }} /></div><label className="book-page-input">Current page<input type="number" min="0" max={book.totalPages} value={book.currentPage} onChange={event => updatePage(book, Number(event.target.value))} /></label></article>)}</div> : <div className="panel library-empty"><span className="empty-icon-badge"><BookOpen size={20} strokeWidth={1.75} /></span><h2>{filter === 'All' ? 'No books yet' : `No ${filter.toLowerCase()} books`}</h2><button className="primary-action" onClick={() => setAdding(true)}><Plus size={14} /> Add book</button></div>}
  </section>
}

function MoneyPage() {
  const [entries, setEntries] = useState<MoneyEntry[]>(() => readSaved('lifesync-money-entries', []))
  const [budget, setBudget] = useState<number>(() => readSaved('lifesync-monthly-budget', 0))
  const [budgetDraft, setBudgetDraft] = useState('')
  const [adding, setAdding] = useState(false)
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [kind, setKind] = useState<MoneyEntry['kind']>('Expense')
  const [category, setCategory] = useState('Everyday')
  const screenshotInput = useRef<HTMLInputElement>(null)
  const [screenshotUrl, setScreenshotUrl] = useState('')
  const [ocrText, setOcrText] = useState('')
  const [drafts, setDrafts] = useState<MoneyDraft[]>([])
  const [ocrBusy, setOcrBusy] = useState(false)
  const [ocrStatus, setOcrStatus] = useState('')
  const [spendingRange, setSpendingRange] = useState<ChartRange>('month')
  useEffect(() => localStorage.setItem('lifesync-money-entries', JSON.stringify(entries)), [entries])
  useEffect(() => localStorage.setItem('lifesync-monthly-budget', JSON.stringify(budget)), [budget])
  useEffect(() => () => { if (screenshotUrl) URL.revokeObjectURL(screenshotUrl) }, [screenshotUrl])
  const todayStr = getToday()
  const month = todayStr.slice(0, 7)
  const thisMonth = entries.filter(entry => entry.date.startsWith(month))
  const rangeStart = (() => {
    const d = new Date(`${todayStr}T12:00:00`)
    d.setDate(d.getDate() - (spendingRange === 'week' ? 6 : spendingRange === 'month' ? 29 : 364))
    return toDateKey(d)
  })()
  const rangeExpenses = entries.filter(entry => entry.kind === 'Expense' && entry.date >= rangeStart && entry.date <= todayStr)
  const income = thisMonth.filter(entry => entry.kind === 'Income').reduce((sum, entry) => sum + entry.amount, 0)
  const spent = thisMonth.filter(entry => entry.kind === 'Expense').reduce((sum, entry) => sum + entry.amount, 0)
  const remaining = Math.max(0, budget - spent)
  const trackedBalance = entries.reduce((sum, entry) => sum + (entry.kind === 'Income' ? entry.amount : -entry.amount), 0)
  const piggyFill = budget > 0 ? Math.min(100, Math.max(0, trackedBalance / budget * 100)) : Math.min(100, Math.max(0, trackedBalance) / 10000 * 100)
  const currency = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
  function addEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!label.trim() || Number(amount) <= 0) return
    setEntries(current => [{ id: Date.now(), label: label.trim(), amount: Number(amount), kind, category, date: getToday() }, ...current])
    setLabel(''); setAmount(''); setAdding(false)
  }
  function saveBudget(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); setBudget(Math.max(0, Number(budgetDraft) || 0)); setBudgetDraft('') }
  async function importScreenshot(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) { setOcrStatus('Choose a screenshot image to continue.'); return }
    if (file.size > 12 * 1024 * 1024) { setOcrStatus('This image is too large. Choose one under 12 MB.'); return }
    if (screenshotUrl) URL.revokeObjectURL(screenshotUrl)
    setScreenshotUrl(URL.createObjectURL(file)); setOcrText(''); setDrafts([]); setOcrBusy(true); setOcrStatus('Starting private, on-device text recognition…')
    let worker: Awaited<ReturnType<OcrEngine['createWorker']>> | undefined
    try {
      const engine = await loadOcrEngine()
      worker = await engine.createWorker('eng', 1, { logger: event => setOcrStatus(event.status === 'recognizing text' ? `Reading screenshot… ${Math.round((event.progress ?? 0) * 100)}%` : 'Preparing local text recognition…') })
      const result = await worker.recognize(file)
      setOcrText(result.data.text)
      const found = parseOcrTransactions(result.data.text)
      setDrafts(found)
      setOcrStatus(found.length ? `Found ${found.length} possible ${found.length === 1 ? 'transaction' : 'transactions'}. Review them before saving.` : 'Text was read, but no transaction rows were clear enough. Edit the text below and parse it again.')
    } catch (error) {
      setOcrStatus(error instanceof Error ? error.message : 'Could not read this screenshot. Try a clearer image.')
    } finally {
      if (worker) await worker.terminate().catch(() => undefined)
      setOcrBusy(false)
    }
  }
  function parseAgain() {
    const found = parseOcrTransactions(ocrText)
    setDrafts(found)
    setOcrStatus(found.length ? `Found ${found.length} possible ${found.length === 1 ? 'transaction' : 'transactions'}. Review them before saving.` : 'No clear transaction rows found. You can still add entries manually.')
  }
  function saveDetected() {
    const selected = drafts.filter(draft => draft.selected && draft.label.trim() && draft.amount > 0)
    if (!selected.length) return
    setEntries(current => {
      const known = new Set(current.map(entry => `${entry.date}|${entry.kind}|${entry.amount}|${entry.label.toLowerCase()}`))
      const fresh = selected.filter(entry => !known.has(`${entry.date}|${entry.kind}|${entry.amount}|${entry.label.trim().toLowerCase()}`)).map((entry, index) => ({ id: Date.now() + index, label: entry.label.trim(), amount: entry.amount, kind: entry.kind, category: entry.category, date: entry.date }))
      return [...fresh, ...current]
    })
    setDrafts([]); setOcrStatus(`${selected.length} reviewed ${selected.length === 1 ? 'entry is' : 'entries are'} ready in your transactions.`)
  }
  const spendingColors = ['#ef4444', '#facc15', '#52525b', '#991b1b', '#ca8a04', '#a1a1aa']
  const categoryTotals = ['Everyday','Food','Travel','Home','Wellbeing','Other']
    .map((item, idx) => ({ name: item, amount: rangeExpenses.filter(entry => entry.category === item).reduce((sum, entry) => sum + entry.amount, 0), color: spendingColors[idx % spendingColors.length] }))
    .filter(item => item.amount > 0)
  const rangeSpentTotal = categoryTotals.reduce((sum, item) => sum + item.amount, 0)
  const moneySeries = useMemo(() => {
    const base = new Date(`${todayStr}T12:00:00`)
    if (spendingRange === 'year') {
      const spendPts = Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(base.getFullYear(), base.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        return {
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          value: entries.filter(e => e.kind === 'Expense' && e.date.startsWith(prefix)).reduce((s, e) => s + e.amount, 0),
        }
      })
      const incPts = Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(base.getFullYear(), base.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        return {
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          value: entries.filter(e => e.kind === 'Income' && e.date.startsWith(prefix)).reduce((s, e) => s + e.amount, 0),
        }
      })
      return { spendPts, incPts }
    }
    const dayCount = spendingRange === 'week' ? 7 : 30
    const spendPts = Array.from({ length: dayCount }, (_, idx) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (dayCount - 1 - idx))
      const key = toDateKey(d)
      return {
        label: spendingRange === 'week' ? d.toLocaleDateString('en-US', { weekday: 'short' }) : String(d.getDate()),
        value: entries.filter(e => e.kind === 'Expense' && e.date === key).reduce((s, e) => s + e.amount, 0),
      }
    })
    const incPts = Array.from({ length: dayCount }, (_, idx) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (dayCount - 1 - idx))
      const key = toDateKey(d)
      return {
        label: spendingRange === 'week' ? d.toLocaleDateString('en-US', { weekday: 'short' }) : String(d.getDate()),
        value: entries.filter(e => e.kind === 'Income' && e.date === key).reduce((s, e) => s + e.amount, 0),
      }
    })
    return { spendPts, incPts }
  }, [entries, spendingRange, todayStr])
  const rangeIncomeTotal = moneySeries.incPts.reduce((s, p) => s + p.value, 0)
  return <section className="money-page">
    <div className="money-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> FINANCE</span><h1>Money<span className="title-period">.</span></h1></div><div className="money-hero-actions"><button className="money-import-button" onClick={() => screenshotInput.current?.click()}><ImageUp size={15} /> Import screenshot</button><input ref={screenshotInput} className="money-screenshot-input" type="file" accept="image/*" onChange={event => { void importScreenshot(event.target.files?.[0]); event.currentTarget.value = '' }} /><button className="primary-action" onClick={() => setAdding(value => !value)}><Plus size={15} /> Add transaction</button></div></div>
    <article className="panel piggy-card"><div className="piggy-copy"><span className="section-kicker">BALANCE</span><h2>{currency(trackedBalance)}</h2><div className="piggy-meter"><span style={{ width: `${piggyFill}%` }} /></div>{budget > 0 && <small>{Math.round(piggyFill)}% of monthly budget</small>}</div><SavingsJar percent={piggyFill} label={`Savings jar progress ${Math.round(piggyFill)} percent`} /></article>
    <div className="module-charts-row">
      <DailyMetricChart kicker="DAILY SPENDING" title="Expenses" stat={currency(rangeSpentTotal)} data={moneySeries.spendPts} color="#ef4444" prefix="₹" seriesLabel="Spent" emptyLabel="No expenses recorded" />
      <DailyMetricChart kicker="DAILY INCOME" title="Income" stat={currency(rangeIncomeTotal)} data={moneySeries.incPts} color="#22c55e" prefix="₹" seriesLabel="Income" emptyLabel="No income recorded" />
    </div>
    <SpendingPixelsCard entries={entries} />
    <section className="money-import panel"><div className="money-import-heading"><span className="money-import-icon"><ImageUp size={17} /></span><div><span className="section-kicker">OCR IMPORT</span><h3>Screenshot import</h3></div></div><div className="money-import-body"><button className="money-dropzone" type="button" onClick={() => screenshotInput.current?.click()} disabled={ocrBusy}><ImageUp size={19} /><strong>{screenshotUrl ? 'Change screenshot' : 'Upload screenshot'}</strong><small>PNG · JPG · WebP</small></button>{screenshotUrl && <img className="money-screenshot-preview" src={screenshotUrl} alt="Selected transaction screenshot preview" />}</div>{ocrBusy && <div className="ocr-progress"><span className="ocr-spinner" /> {ocrStatus}</div>}{ocrStatus && !ocrBusy && <p className="ocr-status" role="status">{ocrStatus}</p>}{ocrText && !ocrBusy && <details className="ocr-text-details"><summary>Edit extracted text</summary><textarea aria-label="Text read from screenshot" value={ocrText} onChange={event => setOcrText(event.target.value)} rows={5} /><button className="health-secondary" type="button" onClick={parseAgain}>Parse again</button></details>}{drafts.length > 0 && <div className="ocr-review"><div className="ocr-review-heading"><div><span className="section-kicker">REVIEW</span><p>{drafts.filter(draft => draft.selected).length} selected</p></div><button className="save-button" type="button" onClick={saveDetected}>Save selected <ArrowRight size={14} /></button></div><div className="ocr-draft-list">{drafts.map(draft => <div className="ocr-draft-row" key={draft.id}><input type="checkbox" checked={draft.selected} aria-label={`Include ${draft.label}`} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, selected: event.target.checked } : item))} /><input aria-label="Transaction description" value={draft.label} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, label: event.target.value } : item))} /><input aria-label="Transaction amount" type="number" min="1" value={draft.amount} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, amount: Number(event.target.value) } : item))} /><select aria-label="Transaction type" value={draft.kind} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, kind: event.target.value as MoneyEntry['kind'] } : item))}><option>Expense</option><option>Income</option></select><input aria-label="Transaction date" type="date" value={draft.date} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, date: event.target.value } : item))} /></div>)}</div></div>}</section>
    <div className="money-summary-grid"><article className="panel money-stat"><span className="section-kicker">INCOME</span><strong>{currency(income)}</strong><small>This month</small><span className="money-stat-icon income-mark"><ArrowUpRight size={16} strokeWidth={1.8} /></span></article><article className="panel money-stat"><span className="section-kicker">SPENT</span><strong>{currency(spent)}</strong><small>This month</small><span className="money-stat-icon spend-mark"><ArrowDownRight size={16} strokeWidth={1.8} /></span></article><article className="panel money-stat"><span className="section-kicker">REMAINING</span><strong>{currency(remaining)}</strong><small>{budget ? `of ${currency(budget)}` : 'No budget set'}</small><span className="money-stat-icon budget-mark"><Wallet size={15} strokeWidth={1.8} /></span></article></div>
    <div className="money-content-grid"><article className="panel budget-panel"><div className="panel-heading"><div><span className="section-kicker">BUDGET</span><h3>Monthly limit</h3></div><Wallet size={19} className="money-wallet-icon" /></div>{budget > 0 && <><div className="budget-progress-meta"><span>Spent</span><strong>{Math.min(100, Math.round(spent / budget * 100))}%</strong></div><div className="money-progress"><span style={{ width: `${Math.min(100, spent / budget * 100)}%` }} /></div><div className="budget-remaining-line"><span>{currency(remaining)} left</span><span>Monthly</span></div></>}<form className="budget-form" onSubmit={saveBudget}><label htmlFor="monthly-budget">Budget (₹)</label><div><input id="monthly-budget" type="number" min="0" value={budgetDraft} onChange={event => setBudgetDraft(event.target.value)} placeholder={budget ? String(budget) : 'Amount'} /><button className="health-primary" type="submit">{budget ? 'Update' : 'Set'}</button></div></form></article><article className="panel spending-panel"><div className="chart-panel-head"><div><span className="section-kicker">CATEGORIES</span><h3>Spending</h3></div><RangeFilter value={spendingRange} onChange={setSpendingRange} label="Spending chart range" /></div>{categoryTotals.length ? <div className="donut-layout"><div className="donut-chart-box"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryTotals} dataKey="amount" nameKey="name" innerRadius={54} outerRadius={80} paddingAngle={3} stroke="none">{categoryTotals.map(entry => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value) => [currency(Number(value)), 'Spent']} contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="donut-center-label"><strong>{currency(rangeSpentTotal)}</strong><small>total</small></div></div><div className="donut-legend">{categoryTotals.map(item => <div className="donut-legend-row" key={item.name}><span className="donut-legend-swatch" style={{ background: item.color }} /><span className="donut-legend-name">{item.name}</span><span className="donut-legend-val">{currency(item.amount)} ({Math.round(item.amount / Math.max(1, rangeSpentTotal) * 100)}%)</span></div>)}</div></div> : <div className="spending-empty"><span className="empty-icon-badge"><Wallet size={18} strokeWidth={1.75} /></span><p>No expenses yet</p></div>}</article></div>
    {adding && <form className="panel money-add-form" onSubmit={addEntry}><div className="section-kicker">NEW TRANSACTION</div><div className="money-form-grid"><label>Description<input value={label} onChange={event => setLabel(event.target.value)} placeholder="Description" required maxLength={80} autoFocus /></label><label>Amount (₹)<input type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} required placeholder="0" /></label><label>Type<select value={kind} onChange={event => setKind(event.target.value as MoneyEntry['kind'])}><option>Expense</option><option>Income</option></select></label><label>Category<select value={category} onChange={event => setCategory(event.target.value)}><option>Everyday</option><option>Food</option><option>Travel</option><option>Home</option><option>Wellbeing</option><option>Other</option></select></label></div><div className="library-form-actions"><button className="cancel-button" type="button" onClick={() => setAdding(false)}>Cancel</button><button className="save-button" type="submit">Save <ArrowRight size={14} /></button></div></form>}
    <article className="panel transactions-panel"><div className="panel-heading"><div><span className="section-kicker">ACTIVITY</span><h3>Transactions</h3></div><span className="transaction-count">{entries.length}</span></div>{entries.length ? <div className="transaction-list">{entries.slice(0, 20).map(entry => <div className="transaction-row" key={entry.id}><span className={`transaction-symbol ${entry.kind === 'Income' ? 'income-mark' : 'spend-mark'}`}>{entry.kind === 'Income' ? <ArrowUpRight size={15} strokeWidth={1.8} /> : <ArrowDownRight size={15} strokeWidth={1.8} />}</span><div className="transaction-label"><strong>{entry.label}</strong><small>{entry.category} · {new Date(`${entry.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></div><strong className={entry.kind === 'Income' ? 'transaction-income' : ''}>{entry.kind === 'Income' ? '+' : '−'}{currency(entry.amount)}</strong><button aria-label={`Delete ${entry.label}`} onClick={() => setEntries(current => current.filter(item => item.id !== entry.id))}><Trash2 size={14} /></button></div>)}</div> : <div className="transactions-empty"><span className="empty-icon-badge"><Wallet size={18} strokeWidth={1.75} /></span><p>No transactions</p><button onClick={() => setAdding(true)}><Plus size={13} /> Add transaction</button></div>}</article>
  </section>
}

const navigation = [
  { name: 'Today', icon: Home }, { name: 'Plans', icon: CalendarDays },
  { name: 'Pinterest Hub', icon: Images },
  { name: 'Health', icon: Heart }, { name: 'Money', icon: Wallet },
  { name: 'Family & Friends', icon: Users }, { name: 'Library', icon: BookOpen },
  { name: 'Calendar & Reminders', icon: BellRing }, { name: 'Journal & Growth', icon: Sprout }, { name: 'Vision Board', icon: Images },
  { name: 'XP Worlds', icon: Layers },
  { name: 'Analytics', icon: ChartNoAxesCombined },
  { name: 'Settings', icon: SlidersHorizontal },
]
const initialTasks: Task[] = [
  { id: 1, title: 'Review the week and set intentions', time: '09:00', date: getToday(), priority: 'High', done: false },
  { id: 2, title: 'Read 10 pages', time: '11:30', date: getToday(), priority: 'Medium', done: false },
  { id: 3, title: 'Take a mindful walk', time: '16:00', date: getToday(), priority: 'Low', done: false },
]
const initialHabits: Habit[] = [
  { id: 1, name: 'Drink water', description: '8 glasses daily', completedDates: [] },
  { id: 2, name: 'Read 10 pages', description: 'Daily reading', completedDates: [] },
  { id: 3, name: 'Exercise', description: '20 min daily', completedDates: [] },
  { id: 4, name: 'Journal', description: 'Daily entry', completedDates: [] },
]
const moods: Mood[] = [
  { icon: 'joyful', label: 'Joyful' },
  { icon: 'calm', label: 'Calm' },
  { icon: 'excited', label: 'Excited' },
  { icon: 'tired', label: 'Tired' },
  { icon: 'anxious', label: 'Anxious' },
  { icon: 'sad', label: 'Sad' },
  { icon: 'angry', label: 'Angry' },
]
function HealthPage({ water, setWater, sleep, setSleep, movement, wellnessLogs, addMovement, mood, setActive }: {
  water: number; setWater: (update: (current: number) => number) => void
  sleep: number; setSleep: (value: number) => void; movement: number; wellnessLogs: WellnessLog[]
  addMovement: () => void; mood: string; setActive: (page: string) => void
}) {
  const [range, setRange] = useState<ChartRange>('week')
  const { map: stepsMap, goal: stepGoal, setGoal: setStepGoal, todaySteps, addTodaySteps, setDaySteps, todayKey, sensorStatus } = useStepsTracker()
  const waterGoal = 8
  const movementGoal = 30
  const sleepGoal = 8
  const healthScore = Math.round(([Math.min(water / waterGoal, 1), Math.min(movement / movementGoal, 1), Math.min(sleep / sleepGoal, 1), Math.min(todaySteps / Math.max(1, stepGoal), 1)].reduce((sum, value) => sum + value, 0) / 4) * 100)
  const chartData = useMemo(() => {
    const now = new Date()
    if (range === 'year') {
      return Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(now.getFullYear(), now.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        const rows = wellnessLogs.filter(log => log.date.startsWith(prefix))
        const avgSleep = rows.length ? Number((rows.reduce((sum, row) => sum + row.sleep, 0) / rows.length).toFixed(1)) : 0
        const totalMove = rows.reduce((sum, row) => sum + row.movement, 0)
        const avgWater = rows.length ? Number((rows.reduce((sum, row) => sum + (row.water ?? 0), 0) / rows.length).toFixed(1)) : 0
        const totalSteps = Object.entries(stepsMap).reduce((sum, [k, v]) => (k.startsWith(prefix) ? sum + (v?.value ?? 0) : sum), 0)
        return { label: d.toLocaleDateString('en-US', { month: 'short' }), sleep: avgSleep, minutes: totalMove, water: avgWater, steps: totalSteps }
      })
    }
    const dayCount = range === 'week' ? 7 : 30
    return Array.from({ length: dayCount }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayCount - 1 - idx))
      const key = toDateKey(d)
      const log = wellnessLogs.find(item => item.date === key)
      return {
        label: range === 'week' ? d.toLocaleDateString('en-US', { weekday: 'short' }) : String(d.getDate()),
        sleep: log?.sleep ?? 0,
        minutes: log?.movement ?? 0,
        water: log?.water ?? (key === getToday() ? water : 0),
        steps: stepsMap[key]?.value ?? 0,
      }
    })
  }, [wellnessLogs, range, water, stepsMap])
  const waterSeries = chartData.map(pt => ({ label: pt.label, value: pt.water }))
  const stepsSeries = chartData.map(pt => ({ label: pt.label, value: pt.steps }))
  return <section className="health-page">
    <div className="health-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> HEALTH</span><h1>Health<span className="title-period">.</span></h1></div><ProgressRing percent={healthScore} size={86} stroke={8} from="#facc15" to="#facc15" label={`Today's care score: ${healthScore}%`}><span className="progress-ring-value" style={{ fontSize: 18 }}>{healthScore}%</span></ProgressRing></div>
    <div className="health-cards is-quad">
      <StepsCard steps={todaySteps} goal={stepGoal} sensorStatus={sensorStatus} onAdd={addTodaySteps} onSet={value => setDaySteps(todayKey, value)} onSetGoal={setStepGoal} />
      <article className="panel health-card hydration-card"><div className="health-card-head"><span className="health-icon"><Droplets size={18} /></span><span className="section-kicker">HYDRATION</span></div><div className="water-main" style={{ padding: '4px 0' }}><WaterGlass count={water} goal={waterGoal} /><div><h2>Water</h2><div className="health-progress-meta"><strong>{water} <small>/ {waterGoal}</small></strong><span>{water * 250} ml</span></div></div></div><div className="health-progress-track"><span style={{ width: `${Math.min(water / waterGoal, 1) * 100}%` }} /></div><div className="health-action-row"><button className="health-secondary" onClick={() => setWater(current => Math.max(0, current - 1))} disabled={water === 0}>−</button><button className="health-primary" onClick={() => setWater(current => Math.min(waterGoal, current + 1))} disabled={water >= waterGoal}><Plus size={14} /> Glass</button></div></article>
      <article className="panel health-card rest-card"><div className="health-card-head"><span className="health-icon rest-icon"><Moon size={18} /></span><span className="section-kicker">SLEEP</span></div><h2>Sleep</h2><div className="sleep-value"><strong>{sleep.toFixed(1)}</strong><span>hrs</span></div><input aria-label="Hours of sleep last night" className="sleep-slider" type="range" min="0" max="12" step="0.5" value={sleep} onChange={event => setSleep(Number(event.target.value))} /><div className="sleep-scale"><span>0h</span><span>12h</span></div><small className="health-footnote">Target: {sleepGoal}h</small></article>
      <article className="panel health-card movement-card"><div className="health-card-head"><span className="health-icon movement-icon"><Activity size={18} /></span><span className="section-kicker">ACTIVITY</span></div><h2>Movement</h2><div className="movement-value"><strong>{movement}</strong><span>min</span><ProgressRing percent={Math.min(100, (movement / movementGoal) * 100)} size={54} stroke={6} from="#ef4444" to="#facc15" label={`Movement progress ${Math.min(100, Math.round((movement / movementGoal) * 100))}%`}><Activity size={18} /></ProgressRing></div><div className="health-progress-track"><span style={{ width: `${Math.min(movement / movementGoal, 1) * 100}%` }} /></div><div className="health-action-row"><span className="health-footnote">{movement >= movementGoal ? 'Goal reached' : `${movementGoal - movement}m left`}</span><button className="health-primary" onClick={addMovement}><Plus size={14} /> 10 min</button></div></article>
    </div>
    <div className="chart-panel-head" style={{ marginTop: 18 }}><div><span className="section-kicker">TRENDS</span><h3 style={{ margin: '4px 0 0', fontSize: 'calc(18px * var(--ls-text-scale, 1))', color: 'var(--ink)' }}>Steps, water, sleep &amp; exercise</h3></div><RangeFilter value={range} onChange={setRange} label="Health chart range" /></div>
    <div className="dual-health-charts is-quad">
      <DailyMetricChart kicker="STEPS" title="Steps" stat={`${todaySteps.toLocaleString('en-IN')} today`} data={stepsSeries} color="#38bdf8" unit="steps" seriesLabel="Steps" emptyLabel="No steps logged" />
      <DailyMetricChart kicker="HYDRATION" title="Water" stat={`${water}/8 today`} data={waterSeries} color="#0ea5e9" unit="glasses" seriesLabel="Water" domainMax={8} emptyLabel="No water logs" />
      <article className="panel health-week-panel"><div className="panel-heading"><div><span className="section-kicker">SLEEP</span><h3>Hours</h3></div><span className="health-icon rest-icon"><Moon size={17} /></span></div><div className="health-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><defs><linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#facc15" stopOpacity={0.35} /><stop offset="100%" stopColor="#facc15" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} domain={[0, 12]} /><Tooltip contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} formatter={(value) => [`${value} hrs`, 'Sleep']} /><Area type="monotone" dataKey="sleep" stroke="#facc15" strokeWidth={2.5} fill="url(#sleepGrad)" /></AreaChart></ResponsiveContainer></div></article>
      <article className="panel health-week-panel"><div className="panel-heading"><div><span className="section-kicker">EXERCISE</span><h3>Minutes</h3></div><span className="health-icon movement-icon"><Activity size={17} /></span></div><div className="health-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} /><Tooltip contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} formatter={(value) => [`${value} min`, 'Exercise']} /><Bar dataKey="minutes" fill="#facc15" radius={[6, 6, 2, 2]} maxBarSize={26} /></BarChart></ResponsiveContainer></div></article>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
      <StepsPixelsCard />
      <WaterPixelsCard wellnessLogs={wellnessLogs} />
      <SleepPixelsCard wellnessLogs={wellnessLogs} />
    </div>
    {mood && <aside className="panel health-note" style={{ marginTop: 14 }}><span className="note-flower"><Heart size={18} strokeWidth={1.75} /></span><span className="section-kicker">MOOD</span><h3>{mood}</h3><button onClick={() => setActive('Today')}>Today <ArrowRight size={14} /></button></aside>}
  </section>
}

function PinterestModuleStrip({ module, setActive }: { module: string; setActive: (page: string) => void }) {
  const [pins, setPins] = useState<PinterestInspiration[]>(() => readSaved('lifesync-pinterest-inspirations', []))
  const [broken, setBroken] = useState<Record<string, boolean>>({})
  useEffect(() => {
    queueMicrotask(() => setPins(readSaved('lifesync-pinterest-inspirations', [])))
  }, [module])
  const relevant = pins.filter(pin => pin.modules.includes(module)).slice(0, 4)
  if (!relevant.length) return null
  return (
    <aside className="pinterest-module-strip">
      <div className="pinterest-module-strip-head">
        <div>
          <span className="section-kicker">PINTEREST</span>
          <h3>{module}</h3>
        </div>
        <button onClick={() => setActive('Pinterest Hub')}>Manage <ArrowRight size={13} /></button>
      </div>
      <div className="pinterest-module-strip-pins">
        {relevant.map(pin => {
          const inner = (
            <>
              {broken[pin.pinId] ? (
                <div className="pin-strip-broken">
                  <Images size={15} strokeWidth={1.6} />
                  <small>Unavailable</small>
                </div>
              ) : (
                <img
                  src={pin.image}
                  alt={pin.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setBroken(prev => ({ ...prev, [pin.pinId]: true }))}
                />
              )}
              <span>{pin.title}</span>
            </>
          )
          return pin.sourceUrl ? (
            <a key={pin.pinId} href={pin.sourceUrl} target="_blank" rel="noreferrer" title={pin.title}>
              {inner}
            </a>
          ) : (
            <a key={pin.pinId} href="#pinterest" onClick={event => { event.preventDefault(); setActive('Pinterest Hub') }} title={pin.title}>
              {inner}
            </a>
          )
        })}
      </div>
    </aside>
  )
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const active = ROUTE_TO_PAGE[location.pathname] ?? 'Today'
  const setActive = (page: string) => navigate(PAGE_ROUTES[page] ?? '/')
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.has('pinterest')) {
      navigate('/pinterest', { replace: true })
    }
  }, [location.search, navigate])
  const [worldTheme, setWorldTheme] = useState<WorldThemeId>(() => {
    const saved = readSaved<string>('lifesync-world-theme', 'dressup')
    return saved === 'dressup' || saved === 'creatures' || saved === 'anime' || saved === 'garage' || saved === 'lotus'
      ? saved
      : 'dressup'
  })
  const [worldChooserOpen, setWorldChooserOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WORLD_CHOSEN_KEY) !== 'true'
    } catch {
      return false
    }
  })
  const selectWorld = (next: WorldThemeId) => {
    setWorldTheme(next)
    saveLocal('lifesync-world-theme', next)
    try {
      localStorage.setItem(WORLD_CHOSEN_KEY, 'true')
    } catch {
      /* ignore */
    }
    setWorldChooserOpen(false)
  }
  useEffect(() => {
    saveLocal('lifesync-world-theme', worldTheme)
    document.documentElement.dataset.worldTheme = worldTheme
  }, [worldTheme])
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null)
  const [friendAlerts, setFriendAlerts] = useState<Array<FriendRequest & { profile?: LifeSyncProfile }>>([])
  const [tasks, setTasks] = useState<Task[]>(() => readSaved('lifesync-tasks', initialTasks))
  const [reminders, setReminders] = useState<DailyReminder[]>(() => readSaved('lifesync-daily-reminders', []))
  useEffect(() => { saveLocal('lifesync-daily-reminders', reminders) }, [reminders])
  const { permission: alertPermission, enableAlerts, activeAlert, dismissAlert } = useReminderAlerts(tasks, reminders)
  const { canPrompt: canInstallApp, install: installApp } = usePwaInstall()
  const addReminder = (titleText: string, remTime: string) => {
    setReminders(current =>
      [...current, { id: nextId(current), title: titleText, time: remTime, doneDate: '' }].sort((a, b) =>
        a.time.localeCompare(b.time),
      ),
    )
  }
  const toggleReminder = (id: number) => {
    const todayKey = getToday()
    setReminders(current =>
      current.map(item => (item.id === id ? { ...item, doneDate: item.doneDate === todayKey ? '' : todayKey } : item)),
    )
  }
  const deleteReminder = (id: number) => {
    setReminders(current => current.filter(item => item.id !== id))
  }
  const [habits, setHabits] = useState<Habit[]>(() => readSaved('lifesync-habits', initialHabits))
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLog[]>(() => readSaved('lifesync-wellness', []))
  const [readingLogs, setReadingLogs] = useState<Record<string, number>>(() => readSaved('lifesync-reading-logs', {}))
  const [waterCount, setWaterCount] = useState<number>(() => {
    const saved = readSaved<{ date: string; count: number }>('lifesync-water', { date: '', count: 0 })
    return saved.date === getToday() ? saved.count : 0
  })
  const [mood, setMood] = useState<string>(() => {
    const saved = readSaved<{ date: string; mood: string }>('lifesync-mood', { date: '', mood: '' })
    return saved.date === getToday() && saved.mood ? normalizeLegacyMood(saved.mood) : ''
  })
  const [moodHistory, setMoodHistory] = useState<Record<string, string>>(() => {
    const raw = readSaved<Record<string, string>>('lifesync-mood-history', {})
    const normalized: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw)) {
      if (v) normalized[k] = normalizeLegacyMood(v)
    }
    return normalized
  })
  const setMoodForDate = (dateKey: string, moodLabel: string) => {
    const nextMood = moodLabel ? normalizeLegacyMood(moodLabel) : ''
    setMoodHistory(prev => {
      const next = { ...prev }
      if (nextMood) next[dateKey] = nextMood
      else delete next[dateKey]
      saveLocal('lifesync-mood-history', next)
      return next
    })
    if (dateKey === getToday()) {
      setMood(nextMood)
      saveLocal('lifesync-mood', { date: dateKey, mood: nextMood })
    }
  }
  const [totalXp, setTotalXp] = useState(0)
  const { xp: ledgerXp, gain: xpGain } = useXpLedger(tasks, habits, setTotalXp)
  const [productivityRange, setProductivityRange] = useState<ChartRange>('week')
  const [menuOpen, setMenuOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(getToday())
  const [time, setTime] = useState('09:00')
  const [priority, setPriority] = useState<Task['priority']>('Medium')
  const [taskError, setTaskError] = useState('')
  const [habitModalOpen, setHabitModalOpen] = useState(false)
  const [editingHabitId, setEditingHabitId] = useState<number | null>(null)
  const [habitName, setHabitName] = useState('')
  const [habitDescription, setHabitDescription] = useState('')
  const [habitError, setHabitError] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [accountSession, setAccountSession] = useState<LifeSyncSession | null>(() => readSession())
  const [syncState, setSyncState] = useState<SyncState>('local')
  useEffect(() => {
    const routeAuthIfNeeded = (next: LifeSyncSession | null) => {
      if (hasOAuthError()) {
        navigate('/settings', { replace: true })
        return
      }
      if (
        next &&
        isSupabaseConfigured() &&
        !hasSyncConsent(next.user.id) &&
        !hasDeclinedSyncConsent(next.user.id) &&
        window.location.pathname === '/friends'
      ) {
        navigate('/settings', { replace: true })
      }
    }
    const syncSession = () => {
      const next = readSession()
      setAccountSession(next)
      routeAuthIfNeeded(next)
    }
    routeAuthIfNeeded(readSession())
    ingestAndroidStepParams()
    window.addEventListener('lifesync:session-changed', syncSession)
    const unsubscribe = subscribeSyncStatus(setSyncState)
    return () => {
      window.removeEventListener('lifesync:session-changed', syncSession)
      unsubscribe()
    }
  }, [navigate])
  useEffect(() => {
    if (!notifOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifOpen(false)
    }
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (target && !target.closest('.notif-wrap')) setNotifOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onPointerDown)
    }
  }, [notifOpen])
  useEffect(() => {
    const level = getLevelFromXp(totalXp)
    const league = getLeagueForLevel(level)
    try {
      const raw = localStorage.getItem(CELEBRATED_KEY)
      if (!raw) {
        localStorage.setItem(CELEBRATED_KEY, JSON.stringify({ level, leagueId: league.id }))
        return
      }
      const prev = JSON.parse(raw) as { level?: number; leagueId?: string }
      const prevLevel = prev.level ?? 1
      const prevLeagueId = prev.leagueId ?? 'bronze'
      if (level > prevLevel) {
        const promotedLeague = league.id !== prevLeagueId
        localStorage.setItem(CELEBRATED_KEY, JSON.stringify({ level, leagueId: league.id }))
        queueMicrotask(() =>
          setCelebration({
            kind: promotedLeague ? 'league' : 'level',
            level,
            league,
            bonusTokens: (level - prevLevel) * 50,
          }),
        )
      }
    } catch {
      /* ignore */
    }
  }, [totalXp])
  useEffect(() => {
    const uid = accountSession?.user.id
    if (!uid || !isSupabaseConfigured()) {
      queueMicrotask(() => setFriendAlerts([]))
      return
    }
    let active = true
    const loadFriendAlerts = async () => {
      try {
        const rows = await databaseRequest<FriendRequest[]>(
          `friend_requests?recipient_id=eq.${uid}&status=eq.pending&select=id,sender_id,recipient_id,status,created_at&order=created_at.desc`,
        )
        const senderIds = [...new Set(rows.map(r => r.sender_id))]
        const profiles = senderIds.length
          ? await databaseRequest<LifeSyncProfile[]>(
              `profiles?id=in.(${senderIds.join(',')})&select=id,username,display_name`,
            )
          : []
        if (!active) return
        setFriendAlerts(
          rows.map(req => ({ ...req, profile: profiles.find(p => p.id === req.sender_id) })),
        )
      } catch {
        /* ignore offline/transient errors */
      }
    }
    void loadFriendAlerts()
    const timer = window.setInterval(() => void loadFriendAlerts(), 30_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [accountSession?.user.id])
  const answerFriendAlert = async (reqId: string, response: 'accepted' | 'declined') => {
    try {
      await respondToFriendRequest(reqId, response)
      setFriendAlerts(prev => prev.filter(item => item.id !== reqId))
    } catch {
      /* handled on Friends page */
    }
  }
  const [undoItem, setUndoItem] = useState<
    | { kind: 'task'; item: Task; index: number }
    | { kind: 'habit'; item: Habit; index: number }
    | null
  >(null)
  const [storageWarning, setStorageWarning] = useState('')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('ls-theme')
      if (saved === 'dark' || saved === 'light') return saved
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('ls-theme', theme) } catch { /* ignore storage errors */ }
  }, [theme])
  const [preset, setPreset] = useState<ThemePresetId>(() => {
    try {
      const saved = localStorage.getItem('ls-theme-preset')
      return isThemePresetId(saved) ? saved : 'crimson'
    } catch {
      return 'crimson'
    }
  })
  useEffect(() => {
    document.documentElement.dataset.preset = preset
    try { localStorage.setItem('ls-theme-preset', preset) } catch { /* ignore storage errors */ }
  }, [preset])

  const [textSize, setTextSize] = useState<number>(() => {
    try {
      return clampTextSize(localStorage.getItem('ls-text-size') ?? 100)
    } catch {
      return 100
    }
  })
  useEffect(() => {
    const clean = clampTextSize(textSize)
    document.documentElement.style.setProperty('--ls-text-scale', String(clean / 100))
    document.documentElement.dataset.textScaled = clean === 100 ? 'false' : 'true'
    try { localStorage.setItem('ls-text-size', String(clean)) } catch { /* ignore storage errors */ }
  }, [textSize])

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ls-reduced-motion') === 'true'
    } catch {
      return false
    }
  })
  useEffect(() => {
    if (reducedMotion) document.documentElement.dataset.motion = 'reduced'
    else delete document.documentElement.dataset.motion
    try { localStorage.setItem('ls-reduced-motion', String(reducedMotion)) } catch { /* ignore storage errors */ }
  }, [reducedMotion])

  useEffect(() => {
    if (!saveLocal('lifesync-tasks', tasks)) queueMicrotask(() => setStorageWarning('Your browser storage is full — recent task changes may not be saved.'))
  }, [tasks])
  useEffect(() => {
    if (!saveLocal('lifesync-habits', habits)) queueMicrotask(() => setStorageWarning('Your browser storage is full — recent habit changes may not be saved.'))
  }, [habits])
  useEffect(() => { saveLocal('lifesync-wellness', wellnessLogs) }, [wellnessLogs])
  useEffect(() => { saveLocal('lifesync-reading-logs', readingLogs) }, [readingLogs])
  useEffect(() => {
    const key = getToday()
    saveLocal('lifesync-water', { date: key, count: waterCount })
    queueMicrotask(() => setWellnessLogs(current => {
      const existing = current.find(log => log.date === key)
      if (existing && existing.water === waterCount) return current
      if (existing) return current.map(log => log.date === key ? { ...log, water: waterCount } : log)
      if (waterCount === 0) return current
      return [...current, { date: key, sleep: 0, movement: 0, water: waterCount }]
    }))
  }, [waterCount])
  useEffect(() => {
    if (!undoItem) return
    const timer = window.setTimeout(() => setUndoItem(null), 6000)
    return () => window.clearTimeout(timer)
  }, [undoItem])
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setNotifOpen(false)
        setSearchOpen(open => !open)
        return
      }
      if (event.key !== 'Escape') return
      setModalOpen(false)
      setHabitModalOpen(false)
      setSearchOpen(false)
      setNotifOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const today = getToday()
  const todayWellness = wellnessLogs.find(log => log.date === today) ?? { date: today, sleep: 0, movement: 0 }
  const todayTasks = tasks.filter(task => task.date === today).sort((a, b) => a.time.localeCompare(b.time))
  const completed = todayTasks.filter(task => task.done).length
  const progress = todayTasks.length ? Math.round(completed / todayTasks.length * 100) : 0
  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'
  const productivitySeries = useMemo(() => {
    const now = new Date()
    if (productivityRange === 'year') {
      return Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(now.getFullYear(), now.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        const dated = tasks.filter(task => task.date.startsWith(prefix))
        const done = dated.filter(task => task.done).length
        return { day: d.toLocaleDateString('en-US', { month: 'short' }), progress: dated.length ? Math.round(done / dated.length * 100) : 0 }
      })
    }
    const dayCount = productivityRange === 'week' ? 7 : 30
    return Array.from({ length: dayCount }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayCount - 1 - i))
      const key = toDateKey(d)
      const dayTasks = tasks.filter(task => task.date === key)
      const done = dayTasks.filter(task => task.done).length
      return {
        day: productivityRange === 'week' ? d.toLocaleDateString('en-US', { weekday: 'short' }) : String(d.getDate()),
        progress: dayTasks.length ? Math.round(done / dayTasks.length * 100) : 0,
      }
    })
  }, [tasks, productivityRange])
  const doneHabits = habits.filter(habit => habit.completedDates.includes(today)).length
  const streak = (habit: Habit) => {
    let count = 0
    const cursor = new Date(`${today}T12:00:00`)
    if (!habit.completedDates.includes(today)) cursor.setDate(cursor.getDate() - 1)
    while (habit.completedDates.includes(toDateKey(cursor))) { count++; cursor.setDate(cursor.getDate() - 1) }
    return count
  }

  function toggleTask(id: number) { setTasks(current => current.map(task => task.id === id ? { ...task, done: !task.done } : task)) }
  function deleteTask(id: number) {
    const index = tasks.findIndex(task => task.id === id)
    if (index === -1) return
    const item = tasks[index]
    setTasks(current => current.filter(task => task.id !== id))
    setUndoItem({ kind: 'task', item, index })
  }
  function toggleHabitDate(id: number, dateKey: string) {
    setHabits(current => current.map(habit => habit.id !== id ? habit : {
      ...habit,
      completedDates: habit.completedDates.includes(dateKey)
        ? habit.completedDates.filter(day => day !== dateKey)
        : [...habit.completedDates, dateKey],
    }))
  }
  function toggleHabit(id: number) {
    toggleHabitDate(id, today)
  }
  function updateWellness(update: Partial<Pick<WellnessLog, 'sleep' | 'movement'>>) {
    setWellnessLogs(current => current.some(log => log.date === today)
      ? current.map(log => log.date === today ? { ...log, ...update } : log)
      : [...current, { date: today, sleep: 0, movement: 0, ...update }])
  }
  function openAddHabit() {
    setEditingHabitId(null); setHabitName(''); setHabitDescription(''); setHabitError(''); setHabitModalOpen(true)
  }
  function openEditHabit(habit: Habit) {
    setEditingHabitId(habit.id); setHabitName(habit.name); setHabitDescription(habit.description); setHabitError(''); setHabitModalOpen(true)
  }
  function deleteHabit(id: number) {
    const index = habits.findIndex(habit => habit.id === id)
    if (index === -1) return
    const item = habits[index]
    setHabits(current => current.filter(habit => habit.id !== id))
    setUndoItem({ kind: 'habit', item, index })
  }
  function saveHabit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = habitName.trim()
    if (!cleanName) { setHabitError('Please enter a name for your habit.'); return }
    const cleanDesc = habitDescription.trim()
    if (editingHabitId !== null) {
      setHabits(current => current.map(habit => habit.id === editingHabitId ? { ...habit, name: cleanName, description: cleanDesc } : habit))
    } else {
      setHabits(current => [...current, { id: nextId(current), name: cleanName, description: cleanDesc, completedDates: [] }])
    }
    setHabitError(''); setEditingHabitId(null); setHabitModalOpen(false)
  }
  function openAddTask(dateOverride?: string) {
    setEditingId(null); setTitle(''); setDate(dateOverride ?? today); setTime('09:00'); setPriority('Medium'); setTaskError(''); setModalOpen(true)
  }
  function openEditTask(task: Task) {
    setEditingId(task.id); setTitle(task.title); setDate(task.date); setTime(task.time); setPriority(task.priority); setTaskError(''); setModalOpen(true)
  }
  function saveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) { setTaskError('Please enter a title for your plan.'); return }
    if (!date) { setTaskError('Please choose a date.'); return }
    if (!time) { setTaskError('Please choose a time.'); return }
    if (editingId !== null) setTasks(current => current.map(task => task.id === editingId ? { ...task, title: cleanTitle, date, time, priority } : task))
    else setTasks(current => [...current, { id: nextId(current), title: cleanTitle, date, time, priority, done: false }])
    setTaskError(''); setEditingId(null); setModalOpen(false)
  }
  function undoDelete() {
    if (!undoItem) return
    if (undoItem.kind === 'task') {
      setTasks(current => {
        if (current.some(item => item.id === undoItem.item.id)) return current
        const next = [...current]
        next.splice(Math.min(undoItem.index, next.length), 0, undoItem.item)
        return next
      })
    } else {
      setHabits(current => {
        if (current.some(item => item.id === undoItem.item.id)) return current
        const next = [...current]
        next.splice(Math.min(undoItem.index, next.length), 0, undoItem.item)
        return next
      })
    }
    setUndoItem(null)
  }

  const pendingTasksToday = todayTasks.filter(task => !task.done)
  const pendingRemindersToday = reminders.filter(item => item.doneDate !== today)
  const notifCount = pendingTasksToday.length + pendingRemindersToday.length + friendAlerts.length
  const totalNotifications = notifCount
  const searchNeedle = searchQuery.trim().toLowerCase()
  const matchedPages = navigation.filter(item => !searchNeedle || item.name.toLowerCase().includes(searchNeedle))
  const matchedTasks = searchNeedle ? tasks.filter(task => task.title.toLowerCase().includes(searchNeedle)).slice(0, 6) : []

  const accountName = accountSession ? getUserDisplayLabel(accountSession.user) : 'Sign in'
  const accountInitial = accountSession ? accountName.slice(0, 1).toUpperCase() : 'L'
  const syncActive = Boolean(accountSession && hasSyncConsent(accountSession.user.id))
  const accountSublabel = !accountSession
    ? 'Google or email · Save progress'
    : !syncActive
      ? 'Local only · Enable sync'
      : syncState === 'syncing'
        ? 'Saving progress…'
        : syncState === 'offline'
          ? 'Offline · Will sync'
          : syncState === 'error'
            ? 'Sync retrying…'
            : 'Progress synced'

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to main content</a>
    {menuOpen && <button className="mobile-overlay" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark" style={{ padding: 0, overflow: 'hidden', background: '#f5b584' }}><img src="/icon-192.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></span><span>LifeSync</span><button className="close-menu" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={19} /></button></div>
      <div className="workspace-label">YOUR SPACE</div>
      <nav className="navigation" aria-label="Main navigation">{navigation.map(item => { const Icon = item.icon; return <button key={item.name} className={`nav-item ${active === item.name ? 'active' : ''}`} aria-current={active === item.name ? 'page' : undefined} onClick={() => { setActive(item.name); setMenuOpen(false) }}><Icon size={18} strokeWidth={1.8} /><span>{item.name}</span>{item.name === 'Today' && <span className="nav-dot" />}</button> })}</nav>
      <div className="sidebar-bottom">{canInstallApp && <button type="button" className="install-app-btn" onClick={() => void installApp()}><Download size={14} /><span>Install app</span></button>}<button type="button" className="profile profile-button" onClick={() => { setActive('Settings'); setMenuOpen(false) }} aria-label={accountSession ? `Account settings for ${accountName}` : 'Sign in with Google or email in Settings'}><div className="avatar">{accountInitial}</div><div><strong>{accountName}</strong><small>{accountSublabel}</small></div><ChevronDown size={15} /></button></div>
    </aside>

    <main id="main-content" className="main-content" tabIndex={-1}>
      <header className="topbar"><button type="button" className="menu-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><div className="breadcrumb">My space <span>/</span> <strong>{active}</strong></div><div className="top-actions"><div className="preset-picker" role="group" aria-label="Quick color themes">{THEME_PRESETS.filter((item, idx) => idx < 5 || item.id === preset).map(item => <button key={item.id} type="button" className={`preset-swatch ${preset === item.id ? 'is-active' : ''}`} style={{ background: item.swatch }} title={item.name} aria-label={`${item.name} theme`} aria-pressed={preset === item.id} onClick={() => setPreset(item.id)} />)}<button type="button" className="preset-more-btn" title="Settings" aria-label="All themes and text size settings" onClick={() => setActive('Settings')}><SlidersHorizontal size={12} strokeWidth={2.2} /></button></div><button type="button" className="theme-toggle" onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} aria-pressed={theme === 'dark'}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}<span className="theme-toggle-label">{theme === 'dark' ? 'Light' : 'Dark'}</span></button><button type="button" className="icon-button" aria-label="Search (Ctrl+K)" onClick={() => { setNotifOpen(false); setSearchOpen(true) }}><Search size={18} /></button>{active !== 'Today' && <XpTopbarPill xp={ledgerXp} onClick={() => navigate('/analytics#trophies')} />}<div className="notif-wrap"><button type="button" className="icon-button notification-button" aria-label={`Notifications (${totalNotifications} pending)`} aria-expanded={notifOpen} onClick={() => { setSearchOpen(false); setNotifOpen(open => !open) }}><Bell size={18} />{totalNotifications > 0 && <i />}</button>{notifOpen && <div className="notif-popover" role="region" aria-label="Notifications"><div className="notif-head"><strong>Alerts ({totalNotifications})</strong><button type="button" aria-label="Close notifications" onClick={() => setNotifOpen(false)}><X size={14} /></button></div>{totalNotifications === 0 ? <p className="notif-empty">No notifications</p> : <div className="notif-list">{friendAlerts.map(req => <div key={`fr-${req.id}`} className="notif-friend-row"><button type="button" className="notif-friend-info" onClick={() => { setNotifOpen(false); setActive('Family & Friends') }}><span>{req.profile?.display_name || `@${req.profile?.username || 'member'}`}</span><small>Friend request</small></button><div className="notif-friend-actions"><button type="button" className="notif-fr-accept" onClick={() => void answerFriendAlert(req.id, 'accepted')}>Accept</button><button type="button" className="notif-fr-decline" aria-label="Decline friend request" onClick={() => void answerFriendAlert(req.id, 'declined')}>×</button></div></div>)}{pendingTasksToday.slice(0, 4).map(task => <button key={`nt-${task.id}`} type="button" className="notif-item" onClick={() => { setNotifOpen(false); setActive('Today') }}><span>{task.title}</span><small>{task.time} · Task</small></button>)}{pendingRemindersToday.slice(0, 4).map(rem => <button key={`nr-${rem.id}`} type="button" className="notif-item" onClick={() => { setNotifOpen(false); setActive('Calendar & Reminders') }}><span>{rem.title}</span><small>{rem.time} · Reminder</small></button>)}</div>}</div>}</div><button type="button" className="top-avatar" onClick={() => setActive('Settings')} title={accountName} aria-label={accountSession ? `Account settings: ${accountName}` : 'Sign in in Settings'} style={{ border: 0, cursor: 'pointer' }}>{accountInitial}</button></div></header>
      <OfflineBanner />
      <div className="dashboard">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <section className="welcome-section"><div><div className="eyebrow"><span className="eyebrow-line" /> TODAY</div><h1>{greeting}<span className="title-period">.</span></h1></div><div className="date-chip"><CalendarDays size={16} /><span>{dateLabel}</span><ChevronDown size={14} /></div></section>
                <XpCard xp={ledgerXp} gain={xpGain} onOpenTrophies={() => navigate('/analytics#trophies')} className="xp-card-inline" />

                <section className="quick-actions-bar" aria-label="Quick actions"><button type="button" className="primary-action" onClick={() => openAddTask()}><Plus size={15} /> New task</button><button type="button" className="cancel-button" onClick={openAddHabit}><Plus size={15} /> New habit</button><button type="button" className="cancel-button" onClick={() => setActive('Plans')}><CalendarDays size={15} /> Planner</button><button type="button" className="cancel-button" onClick={() => setActive('Analytics')}><ChartNoAxesCombined size={15} /> Analytics</button></section>

                <section className="stats-grid">
                  <article className="stat-card progress-stat"><div className="stat-top"><span>Tasks</span><span className="stat-icon blush-icon"><Target size={16} /></span></div><div className="stat-ring-layout"><ProgressRing percent={progress} size={66} stroke={7} from="#ef4444" to="#facc15" label={`Today's tasks: ${progress}% complete`} /><div className="stat-ring-copy"><strong>{completed} / {todayTasks.length}</strong><small>completed</small></div></div></article>
                  <article className="stat-card"><div className="stat-top"><span>Streak</span><span className="stat-icon peach-icon"><Flame size={16} /></span></div><div className="stat-value-row"><h2>{Math.max(0, ...habits.map(streak))}<small> d</small></h2><span className="streak-spark"><Flame size={15} strokeWidth={1.75} /></span></div><div className="mini-week" aria-label="Last 7 days habit activity">{Array.from({ length: 7 }, (_, index) => { const d = new Date(`${today}T12:00:00`); d.setDate(d.getDate() - 6 + index); const key = toDateKey(d); const label = d.toLocaleDateString('en-US', { weekday: 'narrow' }); const anyDone = habits.some(habit => habit.completedDates.includes(key)); return <span className={anyDone ? 'week-on' : ''} key={key} title={`${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}: ${anyDone ? 'habit completed' : 'no check-in'}`}>{label}</span> })}</div></article>
                  <article className="stat-card focus-stat"><div className="stat-top"><span>Habits</span><span className="stat-icon green-icon"><Sprout size={16} /></span></div><div className="stat-ring-layout"><ProgressRing percent={habits.length ? Math.round(doneHabits / habits.length * 100) : 0} size={66} stroke={7} from="#facc15" to="#fde047" label={`Habits today: ${doneHabits} of ${habits.length}`} /><div className="stat-ring-copy"><strong>{doneHabits} / {habits.length}</strong><small>completed</small></div></div></article>
                </section>

                <section className="content-grid">
                  <article className="panel tasks-panel"><div className="panel-heading"><div><span className="section-kicker">TASKS</span><h3>Today</h3></div><button type="button" className="add-button" onClick={() => openAddTask()} aria-label="Add task"><Plus size={18} /></button></div>
                    <div className="task-list">{todayTasks.length === 0 && <div className="empty-tasks"><span className="empty-icon-badge"><CheckCircle2 size={18} strokeWidth={1.75} /></span><p>No tasks for today</p></div>}{todayTasks.map(task => <div className={`task-item ${task.done ? 'task-done' : ''}`} key={task.id}><button type="button" className="task-check" onClick={() => toggleTask(task.id)} aria-label={task.done ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}>{task.done ? <CheckCircle2 size={19} /> : <Circle size={19} />}</button><div className="task-details"><strong>{task.title}</strong><small><Clock3 size={12} /> {task.time}<span className={`priority-dot ${task.priority.toLowerCase()}`} />{task.priority}</small></div><span className={`priority-pill ${task.priority.toLowerCase()}`}>{task.priority}</span><div className="task-actions"><button type="button" onClick={() => openEditTask(task)} aria-label={`Edit task ${task.title}`}><Pencil size={14} /></button><button type="button" onClick={() => deleteTask(task.id)} aria-label={`Delete task ${task.title}`}><Trash2 size={14} /></button></div></div>)}</div>
                    <button type="button" className="text-link" onClick={() => setActive('Plans')}>Planner <ArrowRight size={14} /></button>
                  </article>

                  <article className="panel mood-panel"><div className="panel-heading"><div><span className="section-kicker">MOOD</span><h3>Check-in</h3></div><Heart className="mood-heart" size={19} /></div><div className="mood-options">{moods.map(item => <button type="button" key={item.label} className={`mood-option ${mood === item.label ? 'selected' : ''}`} onClick={() => setMoodForDate(today, mood === item.label ? '' : item.label)} aria-pressed={mood === item.label}><MoodGlyph mood={item.label} size={26} /><small>{item.label}</small></button>)}</div></article>

                  <article className="panel water-panel"><div className="panel-heading"><div><span className="section-kicker">HYDRATION</span><h3>Water</h3></div><span className="water-drop-icon"><Droplets size={19} /></span></div><div className="water-main"><WaterGlass count={waterCount} goal={8} /><div className="water-count"><strong>{waterCount}<span> / 8</span></strong><small>{waterCount * 250} ml</small><div className="water-buttons"><button type="button" onClick={() => setWaterCount(count => Math.max(0, count - 1))} disabled={waterCount === 0} aria-label="Remove a glass">−</button><button type="button" onClick={() => setWaterCount(count => Math.min(8, count + 1))} disabled={waterCount >= 8}><Plus size={15} /> Glass</button></div></div></div><div className="water-dots">{Array.from({ length: 8 }, (_, index) => <span key={index} className={index < waterCount ? 'filled' : ''} />)}<small>{waterCount * 250} ml</small></div></article>

                  <article className="panel activity-panel"><div className="chart-panel-head"><div><span className="section-kicker">PRODUCTIVITY</span><h3>Completion</h3></div><RangeFilter value={productivityRange} onChange={setProductivityRange} label="Productivity chart range" /></div><div className="chart-container"><ResponsiveContainer width="100%" height="100%"><AreaChart data={productivitySeries} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}><defs><linearGradient id="progressGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef4444" stopOpacity={0.32} /><stop offset="100%" stopColor="#ef4444" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} dy={6} /><YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 9 }} /><Tooltip contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} formatter={(value) => [`${value}%`, 'Plans complete']} /><Area type="monotone" dataKey="progress" stroke="#ef4444" strokeWidth={2.5} fill="url(#progressGradient)" activeDot={{ r: 5, fill: '#ef4444', stroke: 'var(--surface)', strokeWidth: 2 }} /></AreaChart></ResponsiveContainer></div></article>
                </section>

                <GrowingWorldCard
                  worldTheme={worldTheme}
                  onSelectWorld={selectWorld}
                  totalXp={totalXp}
                  habitsDone={doneHabits}
                  habitsTotal={habits.length}
                  onOpenWorlds={() => setActive('XP Worlds')}
                  onOpenSwitcher={() => setWorldChooserOpen(true)}
                />

                <section className="panel habits-panel"><div className="panel-heading"><div><span className="section-kicker">HABITS</span><h3>Daily habits</h3></div><div className="habit-heading-actions"><button type="button" className="add-button" onClick={openAddHabit} aria-label="Add a habit"><Plus size={18} /></button><div className="habit-summary"><span className="habit-summary-flower"><Flower2 size={18} strokeWidth={1.75} /></span><strong>{doneHabits}<small> / {habits.length}</small></strong></div></div></div><div className="habit-list">{habits.length === 0 && <div className="empty-habits"><span className="empty-icon-badge"><Sprout size={18} strokeWidth={1.75} /></span><p>No habits yet</p><button type="button" className="text-link" onClick={openAddHabit}><Plus size={14} /> Add habit</button></div>}{habits.map(habit => { const isComplete = habit.completedDates.includes(today); const currentStreak = streak(habit); return <div key={habit.id} className={`habit-item ${isComplete ? 'habit-complete' : ''}`}><button type="button" className="habit-toggle" onClick={() => toggleHabit(habit.id)} aria-pressed={isComplete}><span className="habit-check">{isComplete ? <Check size={15} /> : <span />}</span><span className="habit-details"><strong>{habit.name}</strong>{habit.description && <small>{habit.description}</small>}</span><span className="habit-week">{Array.from({ length: 7 }, (_, index) => { const d = new Date(); d.setDate(d.getDate() - 6 + index); return <i key={index} className={habit.completedDates.includes(toDateKey(d)) ? 'week-complete' : ''} /> })}</span><span className="habit-streak"><Flame size={14} /> {currentStreak}d</span><span className="habit-today">{isComplete ? 'Done' : 'Mark done'}</span></button><div className="habit-actions"><button type="button" onClick={() => openEditHabit(habit)} aria-label={`Edit habit ${habit.name}`}><Pencil size={14} /></button><button type="button" onClick={() => deleteHabit(habit.id)} aria-label={`Delete habit ${habit.name}`}><Trash2 size={14} /></button></div></div> })}</div></section>
                <MoodPixelsCard moodHistory={moodHistory} todayKey={today} todayMood={mood} onSetMoodForDate={setMoodForDate} />
              </>
            }
          />
          <Route path="/plans" element={<PlansPage tasks={tasks} habits={habits} toggleTask={toggleTask} toggleHabitDate={toggleHabitDate} openAddTask={openAddTask} openEditTask={openEditTask} deleteTask={deleteTask} onAddHabit={openAddHabit} openEditHabit={openEditHabit} deleteHabit={deleteHabit} />} />
          <Route path="/health" element={<HealthPage water={waterCount} setWater={setWaterCount} sleep={todayWellness.sleep} setSleep={sleep => updateWellness({ sleep })} movement={todayWellness.movement} wellnessLogs={wellnessLogs} addMovement={() => updateWellness({ movement: todayWellness.movement + 10 })} mood={mood} setActive={setActive} />} />
          <Route
            path="/library"
            element={
              <LibraryPage
                readingLogs={readingLogs}
                onRecordPages={delta =>
                  setReadingLogs(prev => {
                    const key = getToday()
                    return { ...prev, [key]: Math.max(0, (prev[key] ?? 0) + delta) }
                  })
                }
              />
            }
          />
          <Route path="/money" element={<MoneyPage />} />
          <Route path="/vision" element={<VisionBoardPage />} />
          <Route
            path="/reminders"
            element={
              <CalendarRemindersPage
                tasks={tasks}
                habits={habits}
                reminders={reminders}
                toggleTask={toggleTask}
                openAddTask={openAddTask}
                openEditTask={openEditTask}
                deleteTask={deleteTask}
                addReminder={addReminder}
                toggleReminder={toggleReminder}
                deleteReminder={deleteReminder}
                permission={alertPermission}
                onEnableAlerts={enableAlerts}
              />
            }
          />
          <Route path="/calendar" element={<Navigate to="/reminders" replace />} />
          <Route path="/journal" element={<JournalGrowthPage mood={mood} setActive={setActive} />} />
          <Route path="/friends" element={<ConnectionsPage setActive={setActive} />} />
          <Route path="/pinterest" element={<PinterestHubPage setActive={setActive} />} />
          <Route path="/worlds" element={<WorldsPage worldTheme={worldTheme} onSelectWorld={selectWorld} totalXp={totalXp} habitsDone={doneHabits} habitsTotal={habits.length} />} />
          <Route path="/analytics" element={<AnalyticsPage tasks={tasks} habits={habits} movement={todayWellness.movement} wellnessLogs={wellnessLogs} entries={readSaved('lifesync-money-entries', [])} books={readSaved('lifesync-library-books', [])} readingLogs={readingLogs} moodHistory={moodHistory} todayKey={today} todayMood={mood} totalXp={ledgerXp} xpGain={xpGain} onToggleHabitDate={toggleHabitDate} onSetMoodForDate={setMoodForDate} />} />
          <Route
            path="/settings"
            element={
              <SettingsPage
                theme={theme}
                setTheme={setTheme}
                preset={preset}
                setPreset={setPreset}
                textSize={textSize}
                setTextSize={setTextSize}
                reducedMotion={reducedMotion}
                setReducedMotion={setReducedMotion}
                worldTheme={worldTheme}
                setWorldTheme={setWorldTheme}
                setActive={setActive}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {active !== 'Pinterest Hub' && <PinterestModuleStrip module={active} setActive={setActive} />}<footer>LifeSync</footer>
      </div>
    </main>

    <MobileBottomNav onOpenMenu={() => setMenuOpen(true)} />

    {activeAlert && (
      <div className="reminder-alert-toast" role="alert" aria-live="assertive">
        <span className="reminder-alert-icon"><BellRing size={16} strokeWidth={2} /></span>
        <div className="reminder-alert-copy">
          <strong>{activeAlert.title}</strong>
          <small>{activeAlert.time} · {activeAlert.kind === 'task' ? 'Task due' : 'Reminder'}</small>
        </div>
        <div className="reminder-alert-actions">
          <button
            type="button"
            className="reminder-alert-done"
            onClick={() => {
              if (activeAlert.kind === 'task') toggleTask(activeAlert.id)
              else toggleReminder(activeAlert.id)
              dismissAlert()
            }}
          >
            Done
          </button>
          <button type="button" className="reminder-alert-close" onClick={dismissAlert} aria-label="Dismiss alert">
            <X size={15} />
          </button>
        </div>
      </div>
    )}
    {storageWarning && <div className="storage-warning" role="alert"><span>{storageWarning}</span><button type="button" onClick={() => setStorageWarning('')} aria-label="Dismiss storage warning"><X size={14} /></button></div>}
    {undoItem && <div className="undo-toast" role="status" aria-live="polite"><span>Deleted {undoItem.kind === 'task' ? `“${undoItem.item.title}”` : `“${undoItem.item.name}”`}.</span><button type="button" className="undo-action" onClick={undoDelete}>Undo</button><button type="button" className="undo-dismiss" onClick={() => setUndoItem(null)} aria-label="Dismiss"><X size={14} /></button></div>}
    {modalOpen && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) setModalOpen(false) }}><form className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title" onSubmit={saveTask} noValidate><div className="modal-heading"><div><span className="section-kicker">TASK</span><h2 id="task-modal-title">{editingId !== null ? 'Edit task' : 'New task'}</h2></div><button type="button" aria-label="Close" onClick={() => setModalOpen(false)}><X size={19} /></button></div><label>Title<input value={title} onChange={event => { setTitle(event.target.value); if (taskError) setTaskError('') }} placeholder="Task title" maxLength={100} autoFocus /></label><div className="modal-fields"><label>Date<input type="date" value={date} onChange={event => { setDate(event.target.value); if (taskError) setTaskError('') }} /></label><label>Time<input type="time" value={time} onChange={event => { setTime(event.target.value); if (taskError) setTaskError('') }} /></label></div><label>Priority<select value={priority} onChange={event => setPriority(event.target.value as Task['priority'])}><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option></select></label>{taskError && <p className="modal-error" role="alert">{taskError}</p>}<div className="modal-buttons"><button type="button" className="cancel-button" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="save-button">{editingId !== null ? 'Save changes' : 'Add task'} <ArrowRight size={15} /></button></div></form></div>}
    {habitModalOpen && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) setHabitModalOpen(false) }}><form className="task-modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title" onSubmit={saveHabit} noValidate><div className="modal-heading"><div><span className="section-kicker">HABIT</span><h2 id="habit-modal-title">{editingHabitId !== null ? 'Edit habit' : 'New habit'}</h2></div><button type="button" aria-label="Close" onClick={() => setHabitModalOpen(false)}><X size={19} /></button></div><label>Name<input value={habitName} onChange={event => { setHabitName(event.target.value); if (habitError) setHabitError('') }} placeholder="Habit name" maxLength={60} autoFocus /></label><label>Note (optional)<input value={habitDescription} onChange={event => setHabitDescription(event.target.value)} placeholder="Optional note" maxLength={100} /></label>{habitError && <p className="modal-error" role="alert">{habitError}</p>}<div className="modal-buttons"><button type="button" className="cancel-button" onClick={() => setHabitModalOpen(false)}>Cancel</button><button type="submit" className="save-button">{editingHabitId !== null ? 'Save changes' : 'Add habit'} <ArrowRight size={15} /></button></div></form></div>}
    {searchOpen && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) setSearchOpen(false) }}><div className="task-modal search-modal" role="dialog" aria-modal="true" aria-labelledby="search-modal-title"><div className="modal-heading"><div><span className="section-kicker">SEARCH</span><h2 id="search-modal-title">Pages &amp; tasks</h2></div><button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={19} /></button></div><input type="search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Search…" aria-label="Search pages and tasks" autoFocus /><div className="search-results"><span className="section-kicker">PAGES</span>{matchedPages.length === 0 ? <p className="notif-empty">No matches</p> : matchedPages.map(item => { const Icon = item.icon; return <button key={item.name} type="button" className="search-result-row" onClick={() => { setActive(item.name); setSearchOpen(false); setSearchQuery('') }}><Icon size={15} strokeWidth={1.75} /><span>{item.name}</span><ArrowRight size={13} /></button> })}{matchedTasks.length > 0 && <><span className="section-kicker" style={{ marginTop: 8 }}>TASKS</span>{matchedTasks.map(task => <button key={task.id} type="button" className="search-result-row" onClick={() => { setActive('Plans'); setSearchOpen(false); setSearchQuery('') }}><CheckCircle2 size={15} strokeWidth={1.75} /><span>{task.title}</span><small>{task.date}</small></button>)}</>}</div></div></div>}
    {worldChooserOpen && (
      <WorldOnboardingModal
        currentWorld={worldTheme}
        allowClose={readSaved<boolean>(WORLD_CHOSEN_KEY, false) === true}
        onSelect={selectWorld}
        onClose={() => setWorldChooserOpen(false)}
      />
    )}
    {celebration && (
      <LevelUpCelebration event={celebration} onClose={() => setCelebration(null)} />
    )}
  </div>
}

export default App
