import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarDays, Check, CheckCircle2, ChevronDown,
  Circle, Clock3, Compass, Droplets, Flame, Flower2, Heart, Home, Layers, Leaf, Menu, Plus, RefreshCw,
  Search, Sparkles, Sprout, Sun, Target, Trash2, Users, Wallet, X, Images,
  Pencil, ChartNoAxesCombined, Activity, Moon, Footprints, ImageUp,
} from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ConnectionsPage from './ConnectionsPage'
import { OfflineBanner } from './AppStates'
import { getUserDisplayLabel, hasSyncConsent, readSession, subscribeSyncStatus, type LifeSyncSession, type SyncState } from './lib/supabase'
import IconToken, { iconChoices } from './components/IconToken'
import ProgressRing from './components/visuals/ProgressRing'
import WaterGlass from './components/visuals/WaterGlass'
import SavingsJar from './components/visuals/SavingsJar'
import MoodGlyph from './components/visuals/MoodGlyph'
import ReadingBookshelf from './components/visuals/ReadingBookshelf'
import RangeFilter, { type ChartRange } from './components/visuals/RangeFilter'
import GrowingWorldCard from './components/worlds/GrowingWorldCard'
import MobileBottomNav from './components/MobileBottomNav'
import PlansPage from './pages/PlansPage'
import AnalyticsPage from './pages/AnalyticsPage'
import WorldsPage from './pages/WorldsPage'
import { PAGE_ROUTES, ROUTE_TO_PAGE, getToday, nextId, readSaved, saveLocal, toDateKey } from './utils/storage'
import type {
  BookVerseBook,
  DailyReminder,
  GrowthNote,
  Habit,
  JournalPage,
  MoneyDraft,
  MoneyEntry,
  Mood,
  ReadingBook,
  Task,
  ThemePresetId,
  VisionCard,
  WellnessLog,
  WorldThemeId,
} from './types'
import './App.css'
import XpCard from './XpCard'
import './playful.css'
type PinterestStatus = { configured: boolean; connected: boolean }
type PinterestBoard = { id: string; name: string; pin_count?: number; media?: { image_cover_url?: string } }
type PinterestPin = { id: string; title?: string; description?: string; link?: string; media?: { images?: Record<string, { url?: string }> } }
type PinterestInspiration = { id: string; pinId: string; title: string; image: string; sourceUrl: string; boardName: string; modules: string[]; syncedAt: number }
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

function LibraryPage() {
  const [books, setBooks] = useState<ReadingBook[]>(() => readSaved('lifesync-library-books', []))
  const [bookVerseBooks, setBookVerseBooks] = useState<BookVerseBook[]>(() => readSaved('lifesync-bookverse-books', []))
  const [syncStatus, setSyncStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const [filter, setFilter] = useState<'All' | ReadingBook['status']>('All')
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
  function addBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    setBooks(current => [{ id: Date.now(), title: title.trim(), author: author.trim() || 'Author not added', totalPages: Math.max(1, Number(pages) || 1), currentPage: 0, status: 'Want to read' }, ...current])
    setTitle(''); setAuthor(''); setPages(''); setAdding(false)
  }
  function updatePage(book: ReadingBook, page: number) {
    const currentPage = Math.max(0, Math.min(book.totalPages, page))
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
    <div className="library-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> READING LIST</span><h1>Your library<span className="title-period">.</span></h1><p>Track your books and reading progress.</p></div><button className="primary-action" onClick={() => setAdding(value => !value)}><Plus size={15} /> Add a book</button></div>
    <div className="bookverse-banner"><span className="bookverse-mark"><BookOpen size={22} /></span><span className="bookverse-copy"><small>YOUR READING SPACE</small><strong>Continue in BookVerse</strong><span>Open your reading workspace, notes, and study tools.</span></span><a className="bookverse-open" href={bookVerseUrl} target="_blank" rel="noreferrer">Open BookVerse <ArrowRight size={14} /></a><button className="bookverse-sync-button" onClick={syncBookVerse}><RefreshCw size={14} strokeWidth={1.75} /> Sync books</button></div>
    {syncStatus && <div className="bookverse-sync-status" role="status">{syncStatus}</div>}
    {bookVerseBooks.length > 0 && <><div className="bookverse-reading-preview"><div><span className="section-kicker">YOUR BOOKVERSE READING</span><h2>A little progress, page by page.</h2>{recentBook && <p>Last opened: <strong>{recentBook.title}</strong></p>}</div><div className="bookverse-preview-stats"><div><strong>{bookVerseBooks.length}</strong><span>books</span></div><div><strong>{readPages.toLocaleString()}</strong><span>pages read</span></div><div><strong>{finishedBooks}</strong><span>finished</span></div></div></div><section className="bookverse-shelf-section"><div className="bookverse-shelf-heading"><div><span className="section-kicker">YOUR BOOKVERSE SHELF</span><p>Hover a book to lift it from the shelf.</p></div><span>{bookVerseBooks.length} titles</span></div><div className="bookverse-shelf" aria-label="Books synced from BookVerse">{bookVerseBooks.map((book, index) => { const pageCount = Math.max(0, book.pageCount); const progress = pageCount ? Math.min(100, Math.round(Math.max(0, book.lastPage - 1) / pageCount * 100)) : 0; const colors = ['#9d6d75','#78866c','#b38c60','#81758c','#5e7d80','#a16f55']; return <article className="bookverse-shelf-book" key={book.id} tabIndex={0} aria-label={`${book.title} by ${book.author}, ${progress}% read`} style={{ '--book-color': colors[index % colors.length], '--book-tilt': `${index % 2 ? 2 : -2}deg` } as React.CSSProperties} title={`${book.title} — ${progress}% read`}><span className="bookverse-spine"><strong>{book.title}</strong><small>{book.author}</small></span><span className="bookverse-book-tooltip"><strong>{book.title}</strong><small>{book.author}</small><i><b style={{ width: `${progress}%` }} /></i><em>{progress}% read{pageCount ? ` · page ${Math.min(book.lastPage, pageCount)} of ${pageCount}` : ''}</em></span></article> })}</div></section></>}
    {adding && <form className="panel library-add-form" onSubmit={addBook}><div className="section-kicker">ADD TO YOUR READING LIST</div><div className="library-form-grid"><label>Book title<input value={title} onChange={event => setTitle(event.target.value)} required placeholder="What are you reading?" maxLength={90} autoFocus /></label><label>Author<input value={author} onChange={event => setAuthor(event.target.value)} placeholder="Author name" maxLength={70} /></label><label>Total pages<input type="number" min="1" value={pages} onChange={event => setPages(event.target.value)} placeholder="Optional" /></label></div><div className="library-form-actions"><button className="cancel-button" type="button" onClick={() => setAdding(false)}>Cancel</button><button className="save-button" type="submit">Add to library <ArrowRight size={14} /></button></div></form>}
    <ReadingBookshelf books={books} />
    <div className="library-toolbar"><div><span className="section-kicker">YOUR BOOKS</span><p>{books.length} {books.length === 1 ? 'book' : 'books'} in your reading life</p></div><div className="library-filters">{(['All','Reading','Want to read','Finished'] as const).map(item => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
    {visible.length ? <div className="library-grid">{visible.map((book, index) => <article className={`panel library-book book-tone-${index % 4}`} key={book.id}><div className="library-book-top"><span className="library-book-icon"><BookOpen size={18} /></span><button aria-label={`Remove ${book.title}`} onClick={() => setBooks(current => current.filter(item => item.id !== book.id))}><Trash2 size={14} /></button></div><span className="book-status">{book.status}</span><h2>{book.title}</h2><p>{book.author}</p><div className="book-progress-meta"><span>{book.currentPage} / {book.totalPages} pages</span><strong>{Math.round(book.currentPage / book.totalPages * 100)}%</strong></div><div className="health-progress-track"><span style={{ width: `${book.currentPage / book.totalPages * 100}%` }} /></div><label className="book-page-input">Current page<input type="number" min="0" max={book.totalPages} value={book.currentPage} onChange={event => updatePage(book, Number(event.target.value))} /></label></article>)}</div> : <div className="panel library-empty"><span className="empty-icon-badge"><BookOpen size={20} strokeWidth={1.75} /></span><h2>{filter === 'All' ? 'A little room for your next story.' : `No ${filter.toLowerCase()} books yet.`}</h2><p>Add a title to your list, or pick up where you left off in BookVerse.</p><button className="primary-action" onClick={() => setAdding(true)}><Plus size={14} /> Add your first book</button></div>}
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
  return <section className="money-page">
    <div className="money-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> FINANCE</span><h1>Your money<span className="title-period">.</span></h1><p>Track income, spending, and your monthly budget.</p></div><div className="money-hero-actions"><button className="money-import-button" onClick={() => screenshotInput.current?.click()}><ImageUp size={15} /> Import screenshot</button><input ref={screenshotInput} className="money-screenshot-input" type="file" accept="image/*" onChange={event => { void importScreenshot(event.target.files?.[0]); event.currentTarget.value = '' }} /><button className="primary-action" onClick={() => setAdding(value => !value)}><Plus size={15} /> Add transaction</button></div></div>
    <article className="panel piggy-card"><div className="piggy-copy"><span className="section-kicker">YOUR SAVINGS JAR</span><h2>{currency(trackedBalance)}</h2><p>Tracked from the income and expenses you add.</p><div className="piggy-meter"><span style={{ width: `${piggyFill}%` }} /></div><small>{budget > 0 ? `${Math.round(piggyFill)}% of your monthly budget in net entries` : 'Set a monthly budget to give your savings jar a goal.'}</small></div><SavingsJar percent={piggyFill} label={`Savings jar progress ${Math.round(piggyFill)} percent`} /></article>
    <section className="money-import panel"><div className="money-import-heading"><span className="money-import-icon"><ImageUp size={17} /></span><div><span className="section-kicker">OCR IMPORT</span><h3>Import a transaction screenshot</h3><p>Your image is processed in this browser; it isn’t uploaded. Review every detected row before saving.</p></div></div><div className="money-import-body"><button className="money-dropzone" type="button" onClick={() => screenshotInput.current?.click()} disabled={ocrBusy}><ImageUp size={19} /><strong>{screenshotUrl ? 'Choose a different screenshot' : 'Choose a bank or wallet screenshot'}</strong><small>PNG, JPG, or WebP · up to 12 MB</small></button>{screenshotUrl && <img className="money-screenshot-preview" src={screenshotUrl} alt="Selected transaction screenshot preview" />}</div>{ocrBusy && <div className="ocr-progress"><span className="ocr-spinner" /> {ocrStatus}</div>}{ocrStatus && !ocrBusy && <p className="ocr-status" role="status">{ocrStatus}</p>}{ocrText && !ocrBusy && <details className="ocr-text-details"><summary>Check or adjust the text read from your screenshot</summary><textarea aria-label="Text read from screenshot" value={ocrText} onChange={event => setOcrText(event.target.value)} rows={5} /><button className="health-secondary" type="button" onClick={parseAgain}>Parse text again</button></details>}{drafts.length > 0 && <div className="ocr-review"><div className="ocr-review-heading"><div><span className="section-kicker">PLEASE REVIEW BEFORE SAVING</span><p>{drafts.filter(draft => draft.selected).length} selected</p></div><button className="save-button" type="button" onClick={saveDetected}>Save selected entries <ArrowRight size={14} /></button></div><div className="ocr-draft-list">{drafts.map(draft => <div className="ocr-draft-row" key={draft.id}><input type="checkbox" checked={draft.selected} aria-label={`Include ${draft.label}`} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, selected: event.target.checked } : item))} /><input aria-label="Transaction description" value={draft.label} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, label: event.target.value } : item))} /><input aria-label="Transaction amount" type="number" min="1" value={draft.amount} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, amount: Number(event.target.value) } : item))} /><select aria-label="Transaction type" value={draft.kind} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, kind: event.target.value as MoneyEntry['kind'] } : item))}><option>Expense</option><option>Income</option></select><input aria-label="Transaction date" type="date" value={draft.date} onChange={event => setDrafts(current => current.map(item => item.id === draft.id ? { ...item, date: event.target.value } : item))} /></div>)}</div></div>}</section>
    <div className="money-summary-grid"><article className="panel money-stat"><span className="section-kicker">INCOME THIS MONTH</span><strong>{currency(income)}</strong><small>Money received</small><span className="money-stat-icon income-mark"><ArrowUpRight size={16} strokeWidth={1.8} /></span></article><article className="panel money-stat"><span className="section-kicker">SPENT THIS MONTH</span><strong>{currency(spent)}</strong><small>Recorded expenses</small><span className="money-stat-icon spend-mark"><ArrowDownRight size={16} strokeWidth={1.8} /></span></article><article className="panel money-stat"><span className="section-kicker">LEFT IN YOUR BUDGET</span><strong>{currency(remaining)}</strong><small>{budget ? `Of ${currency(budget)} monthly budget` : 'Set a monthly budget below'}</small><span className="money-stat-icon budget-mark"><Wallet size={15} strokeWidth={1.8} /></span></article></div>
    <div className="money-content-grid"><article className="panel budget-panel"><div className="panel-heading"><div><span className="section-kicker">MONTHLY BUDGET</span><h3>Your budget</h3><p>{budget ? `${currency(spent)} of ${currency(budget)} spent so far` : 'Choose a number that feels useful to you.'}</p></div><Wallet size={19} className="money-wallet-icon" /></div>{budget > 0 && <><div className="budget-progress-meta"><span>Spent</span><strong>{Math.min(100, Math.round(spent / budget * 100))}%</strong></div><div className="money-progress"><span style={{ width: `${Math.min(100, spent / budget * 100)}%` }} /></div><div className="budget-remaining-line"><span>{currency(remaining)} remaining</span><span>Resets monthly</span></div></>}<form className="budget-form" onSubmit={saveBudget}><label htmlFor="monthly-budget">Monthly budget (₹)</label><div><input id="monthly-budget" type="number" min="0" value={budgetDraft} onChange={event => setBudgetDraft(event.target.value)} placeholder={budget ? String(budget) : 'Set your monthly amount'} /><button className="health-primary" type="submit">{budget ? 'Update' : 'Set budget'}</button></div></form></article><article className="panel spending-panel"><div className="chart-panel-head"><div><span className="section-kicker">WHERE IT GOES</span><h3>Spending donut</h3><p>{spendingRange === 'week' ? 'Last 7 days' : spendingRange === 'month' ? 'Last 30 days' : 'Last 12 months'} recorded expenses</p></div><RangeFilter value={spendingRange} onChange={setSpendingRange} label="Spending chart range" /></div>{categoryTotals.length ? <div className="donut-layout"><div className="donut-chart-box"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryTotals} dataKey="amount" nameKey="name" innerRadius={54} outerRadius={80} paddingAngle={3} stroke="none">{categoryTotals.map(entry => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value) => [currency(Number(value)), 'Spent']} contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="donut-center-label"><strong>{currency(rangeSpentTotal)}</strong><small>total spent</small></div></div><div className="donut-legend">{categoryTotals.map(item => <div className="donut-legend-row" key={item.name}><span className="donut-legend-swatch" style={{ background: item.color }} /><span className="donut-legend-name">{item.name}</span><span className="donut-legend-val">{currency(item.amount)} ({Math.round(item.amount / Math.max(1, rangeSpentTotal) * 100)}%)</span></div>)}</div></div> : <div className="spending-empty"><span className="empty-icon-badge"><Wallet size={18} strokeWidth={1.75} /></span><p>Your spending donut will appear as you add expenses.</p></div>}</article></div>
    {adding && <form className="panel money-add-form" onSubmit={addEntry}><div className="section-kicker">ADD A TRANSACTION</div><div className="money-form-grid"><label>Description<input value={label} onChange={event => setLabel(event.target.value)} placeholder="What was it for?" required maxLength={80} autoFocus /></label><label>Amount (₹)<input type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} required placeholder="0" /></label><label>Type<select value={kind} onChange={event => setKind(event.target.value as MoneyEntry['kind'])}><option>Expense</option><option>Income</option></select></label><label>Category<select value={category} onChange={event => setCategory(event.target.value)}><option>Everyday</option><option>Food</option><option>Travel</option><option>Home</option><option>Wellbeing</option><option>Other</option></select></label></div><div className="library-form-actions"><button className="cancel-button" type="button" onClick={() => setAdding(false)}>Cancel</button><button className="save-button" type="submit">Save transaction <ArrowRight size={14} /></button></div></form>}
    <article className="panel transactions-panel"><div className="panel-heading"><div><span className="section-kicker">RECENT ACTIVITY</span><h3>Your transactions</h3><p>Private to this device</p></div><span className="transaction-count">{entries.length} total</span></div>{entries.length ? <div className="transaction-list">{entries.slice(0, 20).map(entry => <div className="transaction-row" key={entry.id}><span className={`transaction-symbol ${entry.kind === 'Income' ? 'income-mark' : 'spend-mark'}`}>{entry.kind === 'Income' ? <ArrowUpRight size={15} strokeWidth={1.8} /> : <ArrowDownRight size={15} strokeWidth={1.8} />}</span><div className="transaction-label"><strong>{entry.label}</strong><small>{entry.category} · {new Date(`${entry.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></div><strong className={entry.kind === 'Income' ? 'transaction-income' : ''}>{entry.kind === 'Income' ? '+' : '−'}{currency(entry.amount)}</strong><button aria-label={`Delete ${entry.label}`} onClick={() => setEntries(current => current.filter(item => item.id !== entry.id))}><Trash2 size={14} /></button></div>)}</div> : <div className="transactions-empty"><span className="empty-icon-badge"><Wallet size={18} strokeWidth={1.75} /></span><p>No transactions added yet. Start with one small entry.</p><button onClick={() => setAdding(true)}><Plus size={13} /> Add your first transaction</button></div>}</article>
  </section>
}

const navigation = [
  { name: 'Today', icon: Home }, { name: 'Plans', icon: CalendarDays },
  { name: 'Pinterest Hub', icon: Images },
  { name: 'Health', icon: Heart }, { name: 'Money', icon: Wallet },
  { name: 'Family & Friends', icon: Users }, { name: 'Library', icon: BookOpen },
  { name: 'Daily Reminders', icon: Bell }, { name: 'Journal & Growth', icon: Sprout }, { name: 'Vision Board', icon: Images },
  { name: 'XP Worlds', icon: Layers },
  { name: 'Analytics', icon: ChartNoAxesCombined },
]
const initialTasks: Task[] = [
  { id: 1, title: 'Review the week and set intentions', time: '09:00', date: getToday(), priority: 'High', done: false },
  { id: 2, title: 'Read 10 pages', time: '11:30', date: getToday(), priority: 'Medium', done: false },
  { id: 3, title: 'Take a mindful walk', time: '16:00', date: getToday(), priority: 'Low', done: false },
]
const initialHabits: Habit[] = [
  { id: 1, name: 'Drink water', description: 'A glass for every little reset', completedDates: [] },
  { id: 2, name: 'Read a little', description: 'Make room for a new idea', completedDates: [] },
  { id: 3, name: 'Move your body', description: 'A gentle 20 minute movement', completedDates: [] },
  { id: 4, name: 'Write it down', description: 'A few lines in your journal', completedDates: [] },
]
const moods: Mood[] = [
  { icon: 'low', label: 'Low' }, { icon: 'off', label: 'A little off' },
  { icon: 'okay', label: 'Okay' }, { icon: 'good', label: 'Good' }, { icon: 'great', label: 'Great' },
]
const starterVision: VisionCard[] = [
  { id: 1, title: 'A slower morning', area: 'Wellbeing', note: 'Begin the day with sunlight, a warm drink, and a little quiet.', symbol: 'sun' },
  { id: 2, title: 'Make something meaningful', area: 'Creative life', note: 'Keep learning, stay curious, and make work I’m proud of.', symbol: 'target' },
  { id: 3, title: 'See more of the world', area: 'Adventure', note: 'Collect small adventures and memories with my favorite people.', symbol: 'compass' },
]

function VisionBoardPage() {
  const [cards, setCards] = useState<VisionCard[]>(() => readSaved('lifesync-vision-board', starterVision))
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [area, setArea] = useState('Personal growth')
  const [note, setNote] = useState('')
  const [symbol, setSymbol] = useState('target')
  useEffect(() => localStorage.setItem('lifesync-vision-board', JSON.stringify(cards)), [cards])
  function saveVision(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    setCards(current => [...current, { id: Date.now(), title: title.trim(), area, note: note.trim(), symbol }])
    setTitle(''); setNote(''); setAdding(false)
  }
  return <section className="vision-page">
    <div className="vision-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> VISION BOARD</span><h1>Vision board<span className="title-period">.</span></h1><p>Pin long-term goals and personal direction.</p></div><span className="vision-hero-art" aria-hidden="true"><Compass size={26} strokeWidth={1.6} /></span></div>
    <div className="vision-toolbar"><div><span className="section-kicker">YOUR VISION BOARD</span><p>{cards.length} little reminders of where you’re heading</p></div><button className="primary-action" onClick={() => setAdding(value => !value)}><Plus size={15} /> Add a vision</button></div>
    {adding && <form className="vision-form panel" onSubmit={saveVision}><div className="vision-form-title"><div><span className="section-kicker">ADD SOMETHING TO LOOK FORWARD TO</span><h3>A vision for your life</h3></div><button type="button" aria-label="Close form" onClick={() => setAdding(false)}><X size={17} /></button></div><div className="vision-form-fields"><label>Title<input value={title} onChange={event => setTitle(event.target.value)} placeholder="What do you hope for?" required maxLength={60} /></label><label>Life area<select value={area} onChange={event => setArea(event.target.value)}><option>Personal growth</option><option>Wellbeing</option><option>Creative life</option><option>Adventure</option><option>Relationships</option><option>Work & purpose</option><option>Home</option></select></label><label className="vision-note-field">A few words<textarea value={note} onChange={event => setNote(event.target.value)} placeholder="How would this feel? What makes it matter?" rows={2} maxLength={180} /></label><label>Choose a little symbol<select value={symbol} onChange={event => setSymbol(event.target.value)}>{iconChoices.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></label></div><div className="vision-form-actions"><button type="button" className="cancel-button" onClick={() => setAdding(false)}>Cancel</button><button type="submit" className="save-button">Keep this vision <ArrowRight size={14} /></button></div></form>}
    <div className="vision-grid">{cards.map((card, index) => <article className={`vision-card vision-tone-${index % 4}`} key={card.id}><div className="vision-card-top"><span className="vision-symbol"><IconToken value={card.symbol} size={18} /></span><button onClick={() => setCards(current => current.filter(item => item.id !== card.id))} aria-label={`Remove ${card.title}`}><Trash2 size={14} /></button></div><span className="vision-area">{card.area}</span><h2>{card.title}</h2>{card.note && <p>{card.note}</p>}<div className="vision-card-footer"><span>PINNED</span><Compass size={13} strokeWidth={1.75} /></div></article>)}<button className="vision-add-card" onClick={() => setAdding(true)}><span><Plus size={18} strokeWidth={2} /></span><strong>Add a new vision</strong><small>Give a little space to what matters.</small></button></div>
    <div className="vision-footer"><Sparkles size={15} /><span>Dreams don’t need a deadline. Let this be a reminder, not another to-do list.</span></div>
  </section>
}

function HealthPage({ water, setWater, sleep, setSleep, movement, wellnessLogs, addMovement, mood, setActive }: {
  water: number; setWater: (update: (current: number) => number) => void
  sleep: number; setSleep: (value: number) => void; movement: number; wellnessLogs: WellnessLog[]
  addMovement: () => void; mood: string; setActive: (page: string) => void
}) {
  const [range, setRange] = useState<ChartRange>('week')
  const waterGoal = 8
  const movementGoal = 30
  const sleepGoal = 8
  const healthScore = Math.round(([Math.min(water / waterGoal, 1), Math.min(movement / movementGoal, 1), Math.min(sleep / sleepGoal, 1)].reduce((sum, value) => sum + value, 0) / 3) * 100)
  const chartData = useMemo(() => {
    const now = new Date()
    if (range === 'year') {
      return Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(now.getFullYear(), now.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        const rows = wellnessLogs.filter(log => log.date.startsWith(prefix))
        const avgSleep = rows.length ? Number((rows.reduce((sum, row) => sum + row.sleep, 0) / rows.length).toFixed(1)) : 0
        const totalMove = rows.reduce((sum, row) => sum + row.movement, 0)
        return { label: d.toLocaleDateString('en-US', { month: 'short' }), sleep: avgSleep, minutes: totalMove }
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
      }
    })
  }, [wellnessLogs, range])
  return <section className="health-page">
    <div className="health-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> HEALTH</span><h1>Your wellbeing<span className="title-period">.</span></h1><p>Small check-ins for your body and mind. Every day can look different.</p></div><ProgressRing percent={healthScore} size={86} stroke={8} from="#facc15" to="#facc15" label={`Today's care score: ${healthScore}%`}><span className="progress-ring-value" style={{ fontSize: 18 }}>{healthScore}%</span></ProgressRing></div>
    <div className="health-cards">
      <article className="panel health-card hydration-card"><div className="health-card-head"><span className="health-icon"><Droplets size={18} /></span><span className="section-kicker">HYDRATION</span></div><div className="water-main" style={{ padding: '4px 0' }}><WaterGlass count={water} goal={waterGoal} /><div><h2>A little more water?</h2><p>Small sips count toward your day.</p><div className="health-progress-meta"><strong>{water} <small>/ {waterGoal} glasses</small></strong><span>{water * 250} ml</span></div></div></div><div className="health-progress-track"><span style={{ width: `${Math.min(water / waterGoal, 1) * 100}%` }} /></div><div className="health-action-row"><button className="health-secondary" onClick={() => setWater(current => Math.max(0, current - 1))} disabled={water === 0}>− Remove</button><button className="health-primary" onClick={() => setWater(current => Math.min(waterGoal, current + 1))} disabled={water >= waterGoal}><Plus size={14} /> Add a glass</button></div></article>
      <article className="panel health-card rest-card"><div className="health-card-head"><span className="health-icon rest-icon"><Moon size={18} /></span><span className="section-kicker">REST & RESET</span></div><h2>How did you sleep?</h2><p>There’s no perfect number. Just notice.</p><div className="sleep-value"><strong>{sleep.toFixed(1)}</strong><span>hours<br />last night</span></div><input aria-label="Hours of sleep last night" className="sleep-slider" type="range" min="0" max="12" step="0.5" value={sleep} onChange={event => setSleep(Number(event.target.value))} /><div className="sleep-scale"><span>0 hrs</span><span>12 hrs</span></div><small className="health-footnote">A gentle guide: around {sleepGoal} hours</small></article>
      <article className="panel health-card movement-card"><div className="health-card-head"><span className="health-icon movement-icon"><Footprints size={18} /></span><span className="section-kicker">GENTLE MOVEMENT</span></div><h2>Move in a way you like.</h2><p>A walk, a stretch, a little dance. It all counts.</p><div className="movement-value"><strong>{movement}</strong><span>minutes<br />today</span><ProgressRing percent={Math.min(100, (movement / movementGoal) * 100)} size={54} stroke={6} from="#ef4444" to="#facc15" label={`Movement progress ${Math.min(100, Math.round((movement / movementGoal) * 100))}%`}><Activity size={18} /></ProgressRing></div><div className="health-progress-track"><span style={{ width: `${Math.min(movement / movementGoal, 1) * 100}%` }} /></div><div className="health-action-row"><span className="health-footnote">{movement >= movementGoal ? 'Daily goal reached' : `${movementGoal - movement} minutes to your gentle goal`}</span><button className="health-primary" onClick={addMovement}><Plus size={14} /> 10 min</button></div></article>
    </div>
    <div className="chart-panel-head" style={{ marginTop: 18 }}><div><span className="section-kicker">SLEEP & EXERCISE TRENDS</span><h3 style={{ margin: '4px 0 0', fontSize: 18, color: 'var(--ink)' }}>Your rhythm over time</h3></div><RangeFilter value={range} onChange={setRange} label="Health chart range" /></div>
    <div className="dual-health-charts">
      <article className="panel health-week-panel"><div className="panel-heading"><div><span className="section-kicker">REST</span><h3>Sleep hours</h3><p>{range === 'year' ? 'Monthly average hours' : 'Hours logged each night'}</p></div><span className="health-icon rest-icon"><Moon size={17} /></span></div><div className="health-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><defs><linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#facc15" stopOpacity={0.35} /><stop offset="100%" stopColor="#facc15" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} domain={[0, 12]} /><Tooltip contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} formatter={(value) => [`${value} hrs`, 'Sleep']} /><Area type="monotone" dataKey="sleep" stroke="#facc15" strokeWidth={2.5} fill="url(#sleepGrad)" /></AreaChart></ResponsiveContainer></div></article>
      <article className="panel health-week-panel"><div className="panel-heading"><div><span className="section-kicker">MOVEMENT</span><h3>Exercise minutes</h3><p>{range === 'year' ? 'Monthly total minutes' : 'Minutes logged each day'}</p></div><span className="health-icon movement-icon"><Activity size={17} /></span></div><div className="health-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} /><Tooltip contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} formatter={(value) => [`${value} min`, 'Exercise']} /><Bar dataKey="minutes" fill="#facc15" radius={[6, 6, 2, 2]} maxBarSize={26} /></BarChart></ResponsiveContainer></div></article>
    </div>
    <aside className="panel health-note" style={{ marginTop: 14 }}><span className="note-flower"><Heart size={18} strokeWidth={1.75} /></span><span className="section-kicker">WELLNESS NOTE</span><h3>Track trends, not single days.</h3><p>Log water, sleep, and movement consistently to see your real weekly and monthly patterns.</p><button onClick={() => setActive('Today')}>Back to your day <ArrowRight size={14} /></button><small>{mood ? `Today’s mood check-in: ${mood}` : 'A little check-in is waiting on your Today page.'}</small></aside>
  </section>
}

function GrowthPage({ mood, setActive }: { mood: string; setActive: (page: string) => void }) {
  const [notes, setNotes] = useState<GrowthNote[]>(() => readSaved('lifesync-growth-notes', []))
  const [pages, setPages] = useState<JournalPage[]>(() => readSaved('lifesync-journal-pages', []))
  const [pageError, setPageError] = useState('')
  const pageInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [reflection, setReflection] = useState('')
  const [addingNote, setAddingNote] = useState(false)
  const [noteTitle, setNoteTitle] = useState('')
  const [noteText, setNoteText] = useState('')
  const [category, setCategory] = useState('Little joys')
  const [symbol, setSymbol] = useState('target')
  const [tone, setTone] = useState('rose')
  useEffect(() => { saveLocal('lifesync-growth-notes', notes) }, [notes])
  useEffect(() => {
    if (!saveLocal('lifesync-journal-pages', pages)) {
      queueMicrotask(() => setPageError('Browser storage is full — remove an older image before adding another.'))
    }
  }, [pages])
  function importJournalPage(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) { setPageError('Choose an image file for your journal page.'); return }
    if (file.size > 1500000) { setPageError('That image is a little large. Please choose one under 1.5 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const id = Date.now()
        const name = file.name.replace(/\.[^.]+$/, '')
        const image = reader.result
        setPages(current => [{ id, name, image, addedAt: id }, ...current])
        setPageError('')
      }
    }
    reader.onerror = () => setPageError('This image could not be opened. Try saving it again and re-uploading.')
    reader.readAsDataURL(file)
  }
  function saveNote(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!noteTitle.trim() && !noteText.trim()) return; setNotes(current => [{ id: Date.now(), title: noteTitle.trim() || 'A little thought', text: noteText.trim(), category, symbol, tone, createdAt: Date.now() }, ...current]); setNoteTitle(''); setNoteText(''); setAddingNote(false) }
  function saveReflection(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!reflection.trim()) return; setNotes(current => [{ id: Date.now(), title: 'Today, I noticed…', text: reflection.trim(), category: 'Daily reflection', symbol: 'sun', tone: 'cream', createdAt: Date.now() }, ...current]); setReflection('') }
  return <section className="growth-page"><div className="growth-hero scrapbook-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> JOURNAL</span><h1>Journal & growth<span className="title-period">.</span></h1><p>Gather the moments, thoughts, and tiny reminders you want to keep close.</p></div><span className="growth-hero-art"><Leaf size={26} strokeWidth={1.6} /></span></div><div className="growth-layout"><form className="panel growth-compose" onSubmit={saveReflection}><span className="section-kicker">TODAY’S PAGE</span><h2>What’s on your mind?</h2><p>A private daily reflection, saved here on this device.</p><textarea value={reflection} onChange={event => setReflection(event.target.value)} rows={5} placeholder="Today, I noticed…" maxLength={1200} /><div className="growth-compose-foot"><small>{mood ? `Your check-in today: ${mood}` : 'A sentence or two is plenty.'}</small><button className="save-button" type="submit" disabled={!reflection.trim()}>Save today’s page <ArrowRight size={14} /></button></div></form><aside className="panel growth-prompt scrapbook-prompt"><span className="note-flower"><Leaf size={18} strokeWidth={1.75} /></span><span className="section-kicker">PRIVATE BY DEFAULT</span><h3>Saved on this device.</h3><p>Write reflections, save notes, or upload journal page images privately.</p></aside></div><div className="scrapbook-board-heading"><div><span className="section-kicker">YOUR PINNED THOUGHTS</span><h2>A board of little things</h2><p>Notes, keepsakes, and reminders to come back to.</p></div><div className="scrapbook-heading-actions"><button className="health-secondary" onClick={() => setActive('Pinterest Hub')}>Pinterest Hub <ArrowRight size={13} /></button><button className="primary-action" onClick={() => setAddingNote(value => !value)}><Plus size={15} /> Add a note</button></div></div>{addingNote && <form className="panel scrapbook-note-form" onSubmit={saveNote}><div className="scrapbook-form-heading"><div><span className="section-kicker">PIN SOMETHING HERE</span><h3>A note to keep</h3></div><button type="button" aria-label="Close note form" onClick={() => setAddingNote(false)}><X size={17} /></button></div><div className="scrapbook-form-grid"><label>Title<input value={noteTitle} onChange={event => setNoteTitle(event.target.value)} placeholder="A little thing to remember" maxLength={70} /></label><label>Collection<select value={category} onChange={event => setCategory(event.target.value)}><option>Little joys</option><option>Things I’m learning</option><option>For later</option><option>Daily reflection</option><option>Words to keep</option></select></label><label className="scrapbook-note-body">Your note<textarea value={noteText} onChange={event => setNoteText(event.target.value)} rows={4} placeholder="Write a thought, quote, idea, or reminder…" maxLength={500} /></label><label>Icon<select value={symbol} onChange={event => setSymbol(event.target.value)}>{iconChoices.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></label><label>Paper color<select value={tone} onChange={event => setTone(event.target.value)}><option value="rose">Dusty rose</option><option value="cream">Warm paper</option><option value="plum">Berry ink</option><option value="sage">Soft sage</option><option value="night">Midnight</option></select></label></div><div className="scrapbook-form-actions"><button type="button" className="cancel-button" onClick={() => setAddingNote(false)}>Maybe later</button><button className="save-button" type="submit">Pin this note <ArrowRight size={14} /></button></div></form>}<div className="journal-import-area"><input ref={pageInput} type="file" accept="image/*" hidden onChange={event => { importJournalPage(event.target.files?.[0]); event.currentTarget.value = '' }} /><div className={`journal-dropzone ${dragging ? 'journal-dropzone-active' : ''}`} role="button" tabIndex={0} onClick={() => pageInput.current?.click()} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pageInput.current?.click() } }} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); importJournalPage(event.dataTransfer.files[0]) }}><span className="journal-drop-icon"><Images size={17} /></span><strong>Drop in a journal page you love</strong><small>Drag an image saved from Pinterest here, or browse · under 1.5 MB</small></div>{pageError && <p className="journal-import-error" role="alert">{pageError}</p>}</div>{(pages.length > 0 || notes.length > 0) ? <div className="scrapbook-board">{pages.map(page => <article className="scrapbook-page-card" key={page.id}><img src={page.image} alt={`Journal page: ${page.name}`} /><div className="scrapbook-page-caption"><span>{page.name}{page.boardName && <small>From {page.boardName}</small>}</span>{page.sourceUrl && <a href={page.sourceUrl} target="_blank" rel="noreferrer">Open Pin</a>}<button aria-label={`Remove journal page ${page.name}`} onClick={() => setPages(current => current.filter(item => item.id !== page.id))}><Trash2 size={14} /></button></div><span className="scrapbook-tape" aria-hidden="true" /></article>)}{notes.map((note, index) => <article className={`scrapbook-card scrapbook-${note.tone} scrapbook-card-${index % 5}`} key={note.id}><span className="scrapbook-tape" aria-hidden="true" /><span className="scrapbook-symbol"><IconToken value={note.symbol} size={16} /></span><div className="scrapbook-card-top"><span>{note.category}</span><button aria-label={`Remove ${note.title}`} onClick={() => setNotes(current => current.filter(item => item.id !== note.id))}><Trash2 size={14} /></button></div><h3>{note.title}</h3>{note.text && <p>{note.text}</p>}<small>{new Date(note.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></article>)}<button className="scrapbook-add-card" onClick={() => setAddingNote(true)}><span><Plus size={18} strokeWidth={2} /></span><strong>Pin a new note</strong><small>Collect a thought before it drifts away.</small></button></div> : <div className="panel scrapbook-empty"><span className="empty-icon-badge"><Leaf size={18} strokeWidth={1.75} /></span><h2>No notes yet.</h2><p>Save a thought or drop in a page design you love.</p><button className="primary-action" onClick={() => setAddingNote(true)}><Plus size={14} /> Add your first note</button></div>}</section>
}

function DailyRemindersPage() {
  const [reminders, setReminders] = useState<DailyReminder[]>(() => readSaved('lifesync-daily-reminders', []))
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('09:00')
  const today = getToday()
  useEffect(() => localStorage.setItem('lifesync-daily-reminders', JSON.stringify(reminders)), [reminders])
  function addReminder(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!title.trim()) return; setReminders(current => [...current, { id: Date.now(), title: title.trim(), time, doneDate: '' }].sort((a,b) => a.time.localeCompare(b.time))); setTitle('') }
  function toggle(id: number) { setReminders(current => current.map(item => item.id === id ? { ...item, doneDate: item.doneDate === today ? '' : today } : item)) }
  const done = reminders.filter(item => item.doneDate === today).length
  return <section className="reminders-page"><div className="reminders-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> REMINDERS</span><h1>Daily reminders<span className="title-period">.</span></h1><p>Simple daily reminders with check-off tracking.</p></div><span className="reminders-hero-art"><Bell size={24} strokeWidth={1.75} /></span></div><div className="reminders-summary panel"><div><span className="section-kicker">TODAY</span><h2>{done} of {reminders.length} reminders tended</h2><div className="health-progress-track"><span style={{ width: `${reminders.length ? done / reminders.length * 100 : 0}%` }} /></div></div><span className="reminders-summary-mark"><CheckCircle2 size={18} strokeWidth={1.75} /></span></div><form className="panel reminder-add-form" onSubmit={addReminder}><label>What do you want to remember?<input value={title} onChange={event => setTitle(event.target.value)} placeholder="Take vitamins, water the plants…" required maxLength={90} /></label><label>Time<input type="time" value={time} onChange={event => setTime(event.target.value)} /></label><button className="primary-action" type="submit"><Plus size={15} /> Add reminder</button></form>{reminders.length ? <div className="daily-reminder-list">{reminders.map(reminder => { const complete = reminder.doneDate === today; return <article className={`panel daily-reminder ${complete ? 'daily-reminder-done' : ''}`} key={reminder.id}><button className="reminder-check" onClick={() => toggle(reminder.id)} aria-label={complete ? 'Mark reminder incomplete' : 'Mark reminder complete'}>{complete ? <Check size={14} /> : null}</button><span className="reminder-time">{reminder.time}</span><strong>{reminder.title}</strong><span className="reminder-status">{complete ? 'Done for today' : 'Today'}</span><button className="reminder-delete" aria-label={`Delete ${reminder.title}`} onClick={() => setReminders(current => current.filter(item => item.id !== reminder.id))}><Trash2 size={14} /></button></article>})}</div> : <div className="panel reminders-empty"><span className="empty-icon-badge"><Bell size={18} strokeWidth={1.75} /></span><h2>No reminders yet.</h2><p>Add a daily reminder and check it off as you go.</p></div>}</section>
}

const inspirationModules = ['Today', 'Plans', 'Health', 'Money', 'Family & Friends', 'Library', 'Journal & Growth', 'Vision Board', 'Daily Reminders', 'Analytics']

function PinterestHubPage({ setActive }: { setActive: (page: string) => void }) {
  const [status, setStatus] = useState<PinterestStatus>({ configured: false, connected: false })
  const [boards, setBoards] = useState<PinterestBoard[]>([])
  const [selectedBoard, setSelectedBoard] = useState('')
  const [pins, setPins] = useState<PinterestInspiration[]>(() => readSaved('lifesync-pinterest-inspirations', []))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetch('/api/pinterest/status', { credentials: 'include' })
        if (!response.ok) throw new Error('Pinterest bridge is not running yet.')
        const current = await response.json() as PinterestStatus
        if (!active) return
        setStatus(current)
        if (current.connected) {
          const boardResponse = await fetch('/api/pinterest/boards', { credentials: 'include' })
          const data = await boardResponse.json() as { items?: PinterestBoard[]; error?: string }
          if (!boardResponse.ok) throw new Error(data.error || 'Could not load boards.')
          if (active) { const items = data.items || []; setBoards(items); setSelectedBoard(value => value || items[0]?.id || '') }
        }
      } catch (error) { if (active) setMessage(error instanceof Error ? error.message : 'Pinterest is not ready.') }
    }
    void load()
    return () => { active = false }
  }, [])
  async function syncBoard() {
    if (!selectedBoard) return
    setBusy(true); setMessage('Syncing Pins from your board…')
    try {
      const response = await fetch(`/api/pinterest/boards/${encodeURIComponent(selectedBoard)}/pins`, { credentials: 'include' })
      const data = await response.json() as { items?: PinterestPin[]; error?: string }
      if (!response.ok) throw new Error(data.error || 'Pinterest sync failed.')
      const board = boards.find(item => item.id === selectedBoard)
      const found = (data.items || []).flatMap(pin => {
        const image = pin.media?.images?.['1200x']?.url || pin.media?.images?.['600x']?.url || pin.media?.images?.['400x300']?.url
        if (!image) return []
        return [{ id: `pin-${pin.id}`, pinId: pin.id, title: pin.title?.trim() || pin.description?.trim().slice(0, 90) || 'Pinterest inspiration', image, sourceUrl: `https://www.pinterest.com/pin/${pin.id}/`, boardName: board?.name || 'Pinterest board', modules: [], syncedAt: Date.now() }]
      })
      setPins(current => {
        const existing = new Map(current.map(pin => [pin.pinId, pin]))
        for (const pin of found) if (!existing.has(pin.pinId)) existing.set(pin.pinId, pin)
        const next = [...existing.values()]
        localStorage.setItem('lifesync-pinterest-inspirations', JSON.stringify(next))
        return next
      })
      const journalPages = readSaved<JournalPage[]>('lifesync-journal-pages', [])
      const journalIds = new Set(journalPages.map(page => page.pinId).filter(Boolean))
      for (const pin of found) if (!journalIds.has(pin.pinId)) journalPages.unshift({ id: pin.id, pinId: pin.pinId, name: pin.title, image: pin.image, sourceUrl: pin.sourceUrl, boardName: pin.boardName, addedAt: pin.syncedAt })
      localStorage.setItem('lifesync-journal-pages', JSON.stringify(journalPages))
      setMessage(found.length ? `${found.length} image Pins are ready. Assign each to any LifeSync module.` : 'No image Pins found on this board.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Pinterest sync failed.') }
    finally { setBusy(false) }
  }
  function toggleModule(pinId: string, module: string) {
    setPins(current => {
      const next = current.map(pin => pin.pinId === pinId ? { ...pin, modules: pin.modules.includes(module) ? pin.modules.filter(item => item !== module) : [...pin.modules, module] } : pin)
      localStorage.setItem('lifesync-pinterest-inspirations', JSON.stringify(next))
      return next
    })
  }
  async function disconnect() {
    await fetch('/api/pinterest/disconnect', { method: 'POST', credentials: 'include' })
    setStatus(current => ({ ...current, connected: false })); setBoards([]); setMessage('Pinterest disconnected. Your imported inspiration cards stay on this device.')
  }
  return <section className="pinterest-hub"><div className="pinterest-hub-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> PINTEREST</span><h1>Pinterest inspiration hub<span className="title-period">.</span></h1><p>Import image Pins from a board and attach them to any module.</p></div><span className="pinterest-hub-mark">P</span></div><section className="panel pinterest-hub-connect"><div><span className="section-kicker">YOUR PINTEREST CONNECTION</span><h2>{status.connected ? 'Your boards are connected.' : 'Connect your Pinterest boards.'}</h2><p>{status.connected ? 'Choose a board and bring its image Pins into your shared inspiration library.' : 'Read-only access lets LifeSync see your boards and Pins, so you can assign inspiration across modules.'}</p></div>{status.connected ? <div className="pinterest-hub-controls"><label>Board<select value={selectedBoard} onChange={event => setSelectedBoard(event.target.value)}><option value="">Choose a board</option>{boards.map(board => <option key={board.id} value={board.id}>{board.name} · {board.pin_count ?? 0} Pins</option>)}</select></label><button className="primary-action" disabled={!selectedBoard || busy} onClick={() => void syncBoard()}>{busy ? 'Syncing…' : 'Sync this board'} <ArrowRight size={14} /></button><button className="pinterest-disconnect" onClick={() => void disconnect()}>Disconnect</button></div> : <div className="pinterest-hub-connect-action"><button className="primary-action" disabled={!status.configured} onClick={() => { window.location.href = '/auth/pinterest' }}>Connect Pinterest <ArrowRight size={14} /></button><small>{status.configured ? 'Pinterest will ask you to approve boards:read and pins:read.' : 'Add your Pinterest app ID and secret to the private .env file to enable sign-in.'}</small></div>}{message && <p className="pinterest-sync-message" role="status">{message}</p>}</section><div className="pinterest-library-heading"><div><span className="section-kicker">SHARED INSPIRATION LIBRARY</span><h2>{pins.length} saved {pins.length === 1 ? 'Pin' : 'Pins'}</h2><p>Assign a Pin to as many modules as you like.</p></div><button className="health-secondary" onClick={() => setActive('Journal & Growth')}>Open scrapbook <ArrowRight size={13} /></button></div>{pins.length ? <div className="pinterest-library-grid">{pins.map(pin => <article className="panel pinterest-library-card" key={pin.pinId}><a className="pinterest-library-image" href={pin.sourceUrl} target="_blank" rel="noreferrer"><img src={pin.image} alt={pin.title} loading="lazy" /><span>Open on Pinterest</span></a><div className="pinterest-library-copy"><strong>{pin.title}</strong><small>From {pin.boardName}</small><details><summary>{pin.modules.length ? `Used in ${pin.modules.length} ${pin.modules.length === 1 ? 'module' : 'modules'}` : 'Choose modules'}</summary><div className="pinterest-module-options">{inspirationModules.map(module => <label key={module}><input type="checkbox" checked={pin.modules.includes(module)} onChange={() => toggleModule(pin.pinId, module)} />{module}</label>)}</div></details></div><button className="pinterest-library-remove" aria-label={`Remove ${pin.title}`} onClick={() => { const next = pins.filter(item => item.pinId !== pin.pinId); setPins(next); localStorage.setItem('lifesync-pinterest-inspirations', JSON.stringify(next)) }}><Trash2 size={14} /></button></article>)}</div> : <div className="panel pinterest-library-empty"><span className="empty-icon-badge"><Images size={18} strokeWidth={1.75} /></span><h2>No Pins imported yet.</h2><p>Connect Pinterest and sync a board. Then assign Pins to Plans, Health, Money, Library, Vision Board, and more.</p></div>}</section>
}

function PinterestModuleStrip({ module, setActive }: { module: string; setActive: (page: string) => void }) {
  const [pins, setPins] = useState<PinterestInspiration[]>(() => readSaved('lifesync-pinterest-inspirations', []))
  useEffect(() => {
    queueMicrotask(() => setPins(readSaved('lifesync-pinterest-inspirations', [])))
  }, [module])
  const relevant = pins.filter(pin => pin.modules.includes(module)).slice(0, 4)
  if (!relevant.length) return <aside className="pinterest-module-empty"><Sparkles size={14} strokeWidth={1.75} /><span>Attach Pins to {module}.</span><button onClick={() => setActive('Pinterest Hub')}>Choose Pins from your Pinterest hub <ArrowRight size={13} /></button></aside>
  return <aside className="pinterest-module-strip"><div className="pinterest-module-strip-head"><div><span className="section-kicker">FROM YOUR PINTEREST BOARD</span><h3>A little inspiration for {module}</h3></div><button onClick={() => setActive('Pinterest Hub')}>Manage Pins <ArrowRight size={13} /></button></div><div className="pinterest-module-strip-pins">{relevant.map(pin => <a key={pin.pinId} href={pin.sourceUrl} target="_blank" rel="noreferrer" title={pin.title}><img src={pin.image} alt="" loading="lazy" /><span>{pin.title}</span></a>)}</div></aside>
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
    const saved = readSaved<string>('lifesync-world-theme', 'lotus')
    return saved === 'anime' || saved === 'garage' || saved === 'lotus' ? saved : 'lotus'
  })
  useEffect(() => {
    saveLocal('lifesync-world-theme', worldTheme)
  }, [worldTheme])
  const [tasks, setTasks] = useState<Task[]>(() => readSaved('lifesync-tasks', initialTasks))
  const [habits, setHabits] = useState<Habit[]>(() => readSaved('lifesync-habits', initialHabits))
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLog[]>(() => readSaved('lifesync-wellness', []))
  const [waterCount, setWaterCount] = useState<number>(() => {
    const saved = readSaved<{ date: string; count: number }>('lifesync-water', { date: '', count: 0 })
    return saved.date === getToday() ? saved.count : 0
  })
  const [mood, setMood] = useState<string>(() => {
    const saved = readSaved<{ date: string; mood: string }>('lifesync-mood', { date: '', mood: '' })
    return saved.date === getToday() ? saved.mood : ''
  })
  const [moodHistory, setMoodHistory] = useState<Record<string, string>>(() => readSaved('lifesync-mood-history', {}))
  const [totalXp, setTotalXp] = useState(0)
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
    const syncSession = () => setAccountSession(readSession())
    window.addEventListener('lifesync:session-changed', syncSession)
    const unsubscribe = subscribeSyncStatus(setSyncState)
    return () => {
      window.removeEventListener('lifesync:session-changed', syncSession)
      unsubscribe()
    }
  }, [])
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
      return saved === 'espresso' || saved === 'linen' || saved === 'cherry' || saved === 'crimson' ? saved : 'crimson'
    } catch {
      return 'crimson'
    }
  })
  useEffect(() => {
    document.documentElement.dataset.preset = preset
    try { localStorage.setItem('ls-theme-preset', preset) } catch { /* ignore storage errors */ }
  }, [preset])

  useEffect(() => {
    if (!saveLocal('lifesync-tasks', tasks)) queueMicrotask(() => setStorageWarning('Your browser storage is full — recent task changes may not be saved.'))
  }, [tasks])
  useEffect(() => {
    if (!saveLocal('lifesync-habits', habits)) queueMicrotask(() => setStorageWarning('Your browser storage is full — recent habit changes may not be saved.'))
  }, [habits])
  useEffect(() => { saveLocal('lifesync-wellness', wellnessLogs) }, [wellnessLogs])
  useEffect(() => { saveLocal('lifesync-water', { date: getToday(), count: waterCount }) }, [waterCount])
  useEffect(() => {
    if (!mood) return
    const key = getToday()
    saveLocal('lifesync-mood', { date: key, mood })
    queueMicrotask(() => setMoodHistory(prev => {
      if (prev[key] === mood) return prev
      const next = { ...prev, [key]: mood }
      saveLocal('lifesync-mood-history', next)
      return next
    }))
  }, [mood])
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
    const cleanDesc = habitDescription.trim() || 'A little ritual for me'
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
  const pendingRemindersToday = readSaved<DailyReminder[]>('lifesync-daily-reminders', []).filter(item => item.doneDate !== today)
  const notifCount = pendingTasksToday.length + pendingRemindersToday.length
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
      <div className="brand"><span className="brand-mark"><Sparkles size={18} /></span><span>LifeSync</span><button className="close-menu" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={19} /></button></div>
      <div className="workspace-label">YOUR SPACE</div>
      <nav className="navigation" aria-label="Main navigation">{navigation.map(item => { const Icon = item.icon; return <button key={item.name} className={`nav-item ${active === item.name ? 'active' : ''}`} aria-current={active === item.name ? 'page' : undefined} onClick={() => { setActive(item.name); setMenuOpen(false) }}><Icon size={18} strokeWidth={1.8} /><span>{item.name}</span>{item.name === 'Today' && <span className="nav-dot" />}</button> })}</nav>
      <div className="sidebar-note"><span className="note-flower"><Target size={16} strokeWidth={1.75} /></span><p>Daily focus,<br /><strong>all in one place.</strong></p></div>
      <div className="sidebar-bottom"><button type="button" className="profile profile-button" onClick={() => { setActive('Family & Friends'); setMenuOpen(false) }} aria-label={accountSession ? `Account settings for ${accountName}` : 'Sign in with Google or email'}><div className="avatar">{accountInitial}</div><div><strong>{accountName}</strong><small>{accountSublabel}</small></div><ChevronDown size={15} /></button></div>
    </aside>

    <main id="main-content" className="main-content" tabIndex={-1}>
      <header className="topbar"><button type="button" className="menu-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><div className="breadcrumb">My space <span>/</span> <strong>{active}</strong></div><div className="top-actions"><div className="preset-picker" role="group" aria-label="Color theme">{([{ id: 'crimson', label: 'Crimson Noir', swatch: '#b8292f' }, { id: 'espresso', label: 'Espresso Cream', swatch: '#a8543d' }, { id: 'linen', label: 'Olive & Linen', swatch: '#526344' }, { id: 'cherry', label: 'Dusty Cherry', swatch: '#8e4252' }] as const).map(item => <button key={item.id} type="button" className={`preset-swatch ${preset === item.id ? 'is-active' : ''}`} style={{ background: item.swatch }} title={item.label} aria-label={`${item.label} theme`} aria-pressed={preset === item.id} onClick={() => setPreset(item.id)} />)}</div><button type="button" className="theme-toggle" onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} aria-pressed={theme === 'dark'}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}<span className="theme-toggle-label">{theme === 'dark' ? 'Light' : 'Dark'}</span></button><button type="button" className="icon-button" aria-label="Search (Ctrl+K)" onClick={() => { setNotifOpen(false); setSearchOpen(true) }}><Search size={18} /></button><div className="notif-wrap"><button type="button" className="icon-button notification-button" aria-label={`Notifications (${notifCount} pending today)`} aria-expanded={notifOpen} onClick={() => { setSearchOpen(false); setNotifOpen(open => !open) }}><Bell size={18} />{notifCount > 0 && <i />}</button>{notifOpen && <div className="notif-popover" role="region" aria-label="Today's notifications"><div className="notif-head"><strong>Today ({notifCount})</strong><button type="button" aria-label="Close notifications" onClick={() => setNotifOpen(false)}><X size={14} /></button></div>{notifCount === 0 ? <p className="notif-empty">All caught up for today.</p> : <div className="notif-list">{pendingTasksToday.slice(0, 4).map(task => <button key={`nt-${task.id}`} type="button" className="notif-item" onClick={() => { setNotifOpen(false); setActive('Today') }}><span>{task.title}</span><small>{task.time} · Task</small></button>)}{pendingRemindersToday.slice(0, 4).map(rem => <button key={`nr-${rem.id}`} type="button" className="notif-item" onClick={() => { setNotifOpen(false); setActive('Daily Reminders') }}><span>{rem.title}</span><small>{rem.time} · Reminder</small></button>)}</div>}</div>}</div><button type="button" className="top-avatar" onClick={() => setActive('Family & Friends')} title={accountName} aria-label={accountSession ? `Account: ${accountName}` : 'Sign in'} style={{ border: 0, cursor: 'pointer' }}>{accountInitial}</button></div></header>
      <OfflineBanner />
      <XpCard tasks={tasks} habits={habits} onXpChange={setTotalXp} />
      <div className="dashboard">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <section className="welcome-section"><div><div className="eyebrow"><span className="eyebrow-line" /> DASHBOARD</div><h1>{greeting}<span className="title-period">.</span></h1><p className="welcome-subtitle">Your tasks, habits, and daily check-ins in one view.</p></div><div className="date-chip"><CalendarDays size={16} /><span>{dateLabel}</span><ChevronDown size={14} /></div></section>

                <section className="quick-actions-bar" aria-label="Quick actions"><button type="button" className="primary-action" onClick={() => openAddTask()}><Plus size={15} /> New task</button><button type="button" className="cancel-button" onClick={openAddHabit}><Plus size={15} /> New habit</button><button type="button" className="cancel-button" onClick={() => setActive('Plans')}><CalendarDays size={15} /> Open planner</button><button type="button" className="cancel-button" onClick={() => setActive('Analytics')}><ChartNoAxesCombined size={15} /> View trends</button></section>

                <section className="stats-grid">
                  <article className="stat-card progress-stat"><div className="stat-top"><span>Today’s rhythm</span><span className="stat-icon blush-icon"><Target size={16} /></span></div><div className="stat-ring-layout"><ProgressRing percent={progress} size={66} stroke={7} from="#ef4444" to="#facc15" label={`Today's tasks: ${progress}% complete`} /><div className="stat-ring-copy"><strong>{completed} / {todayTasks.length}</strong><small>tasks done today</small><small className="stat-foot">Every check-in counts</small></div></div></article>
                  <article className="stat-card"><div className="stat-top"><span>Habit streak</span><span className="stat-icon peach-icon"><Flame size={16} /></span></div><div className="stat-value-row"><h2>{Math.max(0, ...habits.map(streak))}<small> days</small></h2><span className="streak-spark"><Flame size={15} strokeWidth={1.75} /></span></div><small className="stat-foot">Keep showing up for you</small><div className="mini-week" aria-label="Last 7 days habit activity">{Array.from({ length: 7 }, (_, index) => { const d = new Date(`${today}T12:00:00`); d.setDate(d.getDate() - 6 + index); const key = toDateKey(d); const label = d.toLocaleDateString('en-US', { weekday: 'narrow' }); const anyDone = habits.some(habit => habit.completedDates.includes(key)); return <span className={anyDone ? 'week-on' : ''} key={key} title={`${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}: ${anyDone ? 'habit completed' : 'no check-in'}`}>{label}</span> })}</div></article>
                  <article className="stat-card focus-stat"><div className="stat-top"><span>Little wins</span><span className="stat-icon green-icon"><Sprout size={16} /></span></div><div className="stat-ring-layout"><ProgressRing percent={habits.length ? Math.round(doneHabits / habits.length * 100) : 0} size={66} stroke={7} from="#facc15" to="#fde047" label={`Habits today: ${doneHabits} of ${habits.length}`} /><div className="stat-ring-copy"><strong>{doneHabits} / {habits.length}</strong><small>habits tended</small><small className="stat-foot">Small steps add up</small></div></div></article>
                </section>

                <section className="content-grid">
                  <article className="panel tasks-panel"><div className="panel-heading"><div><span className="section-kicker">TASKS</span><h3>Today’s plan</h3><p>{todayTasks.length === 0 ? 'A clear day is a lovely thing.' : `${todayTasks.length} little ${todayTasks.length === 1 ? 'thing' : 'things'} on your list`}</p></div><button type="button" className="add-button" onClick={() => openAddTask()} aria-label="Add task"><Plus size={18} /></button></div>
                    <div className="task-list">{todayTasks.length === 0 && <div className="empty-tasks"><span className="empty-icon-badge"><CheckCircle2 size={18} strokeWidth={1.75} /></span><p>No plans yet. Add one when you’re ready.</p></div>}{todayTasks.map(task => <div className={`task-item ${task.done ? 'task-done' : ''}`} key={task.id}><button type="button" className="task-check" onClick={() => toggleTask(task.id)} aria-label={task.done ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}>{task.done ? <CheckCircle2 size={19} /> : <Circle size={19} />}</button><div className="task-details"><strong>{task.title}</strong><small><Clock3 size={12} /> {task.time}<span className={`priority-dot ${task.priority.toLowerCase()}`} />{task.priority}</small></div><span className={`priority-pill ${task.priority.toLowerCase()}`}>{task.priority}</span><div className="task-actions"><button type="button" onClick={() => openEditTask(task)} aria-label={`Edit task ${task.title}`}><Pencil size={14} /></button><button type="button" onClick={() => deleteTask(task.id)} aria-label={`Delete task ${task.title}`}><Trash2 size={14} /></button></div></div>)}</div>
                    <button type="button" className="text-link" onClick={() => setActive('Plans')}>Open my planner <ArrowRight size={14} /></button>
                  </article>

                  <article className="panel mood-panel"><div className="panel-heading"><div><span className="section-kicker">CHECK-IN</span><h3>How are you feeling?</h3><p>Check in with yourself, just as you are.</p></div><Heart className="mood-heart" size={19} /></div><div className="mood-options">{moods.map(item => <button type="button" key={item.label} className={`mood-option ${mood === item.label ? 'selected' : ''}`} onClick={() => setMood(item.label)} aria-pressed={mood === item.label}><MoodGlyph mood={item.label} size={26} /><small>{item.label}</small></button>)}</div><div className={`mood-note ${mood ? 'has-mood' : ''}`}>{mood ? <><Check size={14} strokeWidth={2} /> Logged “{mood}” to your mood calendar.</> : <>Select a mood to log today’s check-in.</>}</div></article>

                  <article className="panel water-panel"><div className="panel-heading"><div><span className="section-kicker">HYDRATION</span><h3>Water break</h3><p>Daily hydration goal: 8 glasses</p></div><span className="water-drop-icon"><Droplets size={19} /></span></div><div className="water-main"><WaterGlass count={waterCount} goal={8} /><div className="water-count"><strong>{waterCount}<span> / 8</span></strong><small>glasses today</small><div className="water-buttons"><button type="button" onClick={() => setWaterCount(count => Math.max(0, count - 1))} disabled={waterCount === 0} aria-label="Remove a glass">−</button><button type="button" onClick={() => setWaterCount(count => Math.min(8, count + 1))} disabled={waterCount >= 8}><Plus size={15} /> Add a glass</button></div></div></div><div className="water-dots">{Array.from({ length: 8 }, (_, index) => <span key={index} className={index < waterCount ? 'filled' : ''} />)}<small>{waterCount * 250} ml</small></div></article>

                  <article className="panel activity-panel"><div className="chart-panel-head"><div><span className="section-kicker">PRODUCTIVITY</span><h3>Your moments in view</h3><p>{productivityRange === 'week' ? 'Last 7 days' : productivityRange === 'month' ? 'Last 30 days' : 'Last 12 months'} completion</p></div><RangeFilter value={productivityRange} onChange={setProductivityRange} label="Productivity chart range" /></div><div className="chart-container"><ResponsiveContainer width="100%" height="100%"><AreaChart data={productivitySeries} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}><defs><linearGradient id="progressGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef4444" stopOpacity={0.32} /><stop offset="100%" stopColor="#ef4444" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} dy={6} /><YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 9 }} /><Tooltip contentStyle={{ background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-ink)', fontSize: 12 }} formatter={(value) => [`${value}%`, 'Plans complete']} /><Area type="monotone" dataKey="progress" stroke="#ef4444" strokeWidth={2.5} fill="url(#progressGradient)" activeDot={{ r: 5, fill: '#ef4444', stroke: 'var(--surface)', strokeWidth: 2 }} /></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span><i /> Daily plans completed</span><span>Based on your activity</span></div></article>
                </section>

                <GrowingWorldCard
                  worldTheme={worldTheme}
                  onSelectWorld={setWorldTheme}
                  totalXp={totalXp}
                  habitsDone={doneHabits}
                  habitsTotal={habits.length}
                />

                <section className="panel habits-panel"><div className="panel-heading"><div><span className="section-kicker">HABITS</span><h3>Little rituals</h3><p>Build daily consistency with simple check-ins.</p></div><div className="habit-heading-actions"><button type="button" className="add-button" onClick={openAddHabit} aria-label="Add a habit"><Plus size={18} /></button><div className="habit-summary"><span className="habit-summary-flower"><Flower2 size={18} strokeWidth={1.75} /></span><strong>{doneHabits}<small> / {habits.length}</small></strong><span>tended today</span></div></div></div><div className="habit-list">{habits.length === 0 && <div className="empty-habits"><span className="empty-icon-badge"><Sprout size={18} strokeWidth={1.75} /></span><p>No habits yet. Start with one tiny ritual.</p><button type="button" className="text-link" onClick={openAddHabit}><Plus size={14} /> Add your first habit</button></div>}{habits.map(habit => { const isComplete = habit.completedDates.includes(today); const currentStreak = streak(habit); return <div key={habit.id} className={`habit-item ${isComplete ? 'habit-complete' : ''}`}><button type="button" className="habit-toggle" onClick={() => toggleHabit(habit.id)} aria-pressed={isComplete}><span className="habit-check">{isComplete ? <Check size={15} /> : <span />}</span><span className="habit-details"><strong>{habit.name}</strong><small>{habit.description}</small></span><span className="habit-week">{Array.from({ length: 7 }, (_, index) => { const d = new Date(); d.setDate(d.getDate() - 6 + index); return <i key={index} className={habit.completedDates.includes(toDateKey(d)) ? 'week-complete' : ''} /> })}</span><span className="habit-streak"><Flame size={14} /> {currentStreak} day{currentStreak === 1 ? '' : 's'}</span><span className="habit-today">{isComplete ? 'Done for today' : 'Mark done'}</span></button><div className="habit-actions"><button type="button" onClick={() => openEditHabit(habit)} aria-label={`Edit habit ${habit.name}`}><Pencil size={14} /></button><button type="button" onClick={() => deleteHabit(habit.id)} aria-label={`Delete habit ${habit.name}`}><Trash2 size={14} /></button></div></div> })}</div><div className="habit-footer"><span><Leaf size={14} /> Missed days never erase your XP.</span><button type="button" onClick={() => setActive('Journal & Growth')}>Visit Growth Studio <ArrowRight size={13} /></button></div></section>
              </>
            }
          />
          <Route path="/plans" element={<PlansPage tasks={tasks} habits={habits} toggleTask={toggleTask} toggleHabitDate={toggleHabitDate} openAddTask={openAddTask} openEditTask={openEditTask} deleteTask={deleteTask} onAddHabit={openAddHabit} openEditHabit={openEditHabit} deleteHabit={deleteHabit} />} />
          <Route path="/health" element={<HealthPage water={waterCount} setWater={setWaterCount} sleep={todayWellness.sleep} setSleep={sleep => updateWellness({ sleep })} movement={todayWellness.movement} wellnessLogs={wellnessLogs} addMovement={() => updateWellness({ movement: todayWellness.movement + 10 })} mood={mood} setActive={setActive} />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/money" element={<MoneyPage />} />
          <Route path="/vision" element={<VisionBoardPage />} />
          <Route path="/reminders" element={<DailyRemindersPage />} />
          <Route path="/journal" element={<GrowthPage mood={mood} setActive={setActive} />} />
          <Route path="/friends" element={<ConnectionsPage />} />
          <Route path="/pinterest" element={<PinterestHubPage setActive={setActive} />} />
          <Route path="/worlds" element={<WorldsPage worldTheme={worldTheme} onSelectWorld={setWorldTheme} totalXp={totalXp} habitsDone={doneHabits} habitsTotal={habits.length} />} />
          <Route path="/analytics" element={<AnalyticsPage tasks={tasks} habits={habits} movement={todayWellness.movement} entries={readSaved('lifesync-money-entries', [])} books={readSaved('lifesync-library-books', [])} moodHistory={moodHistory} todayKey={today} todayMood={mood} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {active !== 'Pinterest Hub' && <PinterestModuleStrip module={active} setActive={setActive} />}<footer>LifeSync — Personal dashboard</footer>
      </div>
    </main>

    <MobileBottomNav onOpenMenu={() => setMenuOpen(true)} />

    {storageWarning && <div className="storage-warning" role="alert"><span>{storageWarning}</span><button type="button" onClick={() => setStorageWarning('')} aria-label="Dismiss storage warning"><X size={14} /></button></div>}
    {undoItem && <div className="undo-toast" role="status" aria-live="polite"><span>Deleted {undoItem.kind === 'task' ? `“${undoItem.item.title}”` : `“${undoItem.item.name}”`}.</span><button type="button" className="undo-action" onClick={undoDelete}>Undo</button><button type="button" className="undo-dismiss" onClick={() => setUndoItem(null)} aria-label="Dismiss"><X size={14} /></button></div>}
    {modalOpen && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) setModalOpen(false) }}><form className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title" onSubmit={saveTask} noValidate><div className="modal-heading"><div><span className="section-kicker">MAKE A LITTLE PLAN</span><h2 id="task-modal-title">{editingId !== null ? 'Edit this plan' : 'Add to your day'}</h2></div><button type="button" aria-label="Close" onClick={() => setModalOpen(false)}><X size={19} /></button></div><label>What would you like to do?<input value={title} onChange={event => { setTitle(event.target.value); if (taskError) setTaskError('') }} placeholder="A small thing that matters…" maxLength={100} autoFocus /></label><div className="modal-fields"><label>Date<input type="date" value={date} onChange={event => { setDate(event.target.value); if (taskError) setTaskError('') }} /></label><label>Time<input type="time" value={time} onChange={event => { setTime(event.target.value); if (taskError) setTaskError('') }} /></label></div><label>Energy needed<select value={priority} onChange={event => setPriority(event.target.value as Task['priority'])}><option value="Low">Light lift</option><option value="Medium">A little focus</option><option value="High">Big focus</option></select></label>{taskError && <p className="modal-error" role="alert">{taskError}</p>}<div className="modal-buttons"><button type="button" className="cancel-button" onClick={() => setModalOpen(false)}>Maybe later</button><button type="submit" className="save-button">{editingId !== null ? 'Update plan' : 'Save my plan'} <ArrowRight size={15} /></button></div></form></div>}
    {habitModalOpen && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) setHabitModalOpen(false) }}><form className="task-modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title" onSubmit={saveHabit} noValidate><div className="modal-heading"><div><span className="section-kicker">HABITS</span><h2 id="habit-modal-title">{editingHabitId !== null ? 'Edit this ritual' : 'Add a little ritual'}</h2></div><button type="button" aria-label="Close" onClick={() => setHabitModalOpen(false)}><X size={19} /></button></div><label>What habit would you like to tend?<input value={habitName} onChange={event => { setHabitName(event.target.value); if (habitError) setHabitError('') }} placeholder="For example, stretch for five minutes" maxLength={60} autoFocus /></label><label>A gentle reminder (optional)<input value={habitDescription} onChange={event => setHabitDescription(event.target.value)} placeholder="A glass of water, a page, a pause…" maxLength={100} /></label>{habitError && <p className="modal-error" role="alert">{habitError}</p>}<div className="modal-buttons"><button type="button" className="cancel-button" onClick={() => setHabitModalOpen(false)}>Maybe later</button><button type="submit" className="save-button">{editingHabitId !== null ? 'Update habit' : 'Save this habit'} <ArrowRight size={15} /></button></div></form></div>}
    {searchOpen && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) setSearchOpen(false) }}><div className="task-modal search-modal" role="dialog" aria-modal="true" aria-labelledby="search-modal-title"><div className="modal-heading"><div><span className="section-kicker">QUICK JUMP</span><h2 id="search-modal-title">Search pages &amp; tasks</h2></div><button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={19} /></button></div><input type="search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Jump to Plans, Car Garage, Health, or a task…" aria-label="Search pages and tasks" autoFocus /><div className="search-results"><span className="section-kicker">PAGES</span>{matchedPages.length === 0 ? <p className="notif-empty">No matching pages.</p> : matchedPages.map(item => { const Icon = item.icon; return <button key={item.name} type="button" className="search-result-row" onClick={() => { setActive(item.name); setSearchOpen(false); setSearchQuery('') }}><Icon size={15} strokeWidth={1.75} /><span>{item.name}</span><ArrowRight size={13} /></button> })}{matchedTasks.length > 0 && <><span className="section-kicker" style={{ marginTop: 8 }}>TASKS</span>{matchedTasks.map(task => <button key={task.id} type="button" className="search-result-row" onClick={() => { setActive('Plans'); setSearchOpen(false); setSearchQuery('') }}><CheckCircle2 size={15} strokeWidth={1.75} /><span>{task.title}</span><small>{task.date}</small></button>)}</>}</div></div></div>}
  </div>
}

export default App
