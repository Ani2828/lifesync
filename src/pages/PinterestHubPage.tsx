import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ExternalLink, ImagePlus, Images, Link2, Plus, RefreshCw, Trash2, Upload } from 'lucide-react'
import { readSaved, saveLocal } from '../utils/storage'
import { INSPIRATION_MODULES, compressImageFile, getImageUrlIssue, isValidHttpUrl } from '../utils/imageUtils'
import type { JournalPage } from '../types'

type PinterestStatus = { configured: boolean; connected: boolean }
type PinterestBoard = { id: string; name: string; pin_count?: number }
type PinterestPin = {
  id: string
  title?: string
  description?: string
  media?: { images?: Record<string, { url?: string }> }
}
export type PinterestInspiration = {
  id: string
  pinId: string
  title: string
  image: string
  sourceUrl: string
  boardName: string
  modules: string[]
  syncedAt: number
}

export default function PinterestHubPage({ setActive }: { setActive: (page: string) => void }) {
  const [status, setStatus] = useState<PinterestStatus>({ configured: false, connected: false })
  const [bridgeAvailable, setBridgeAvailable] = useState<'checking' | 'online' | 'offline'>('checking')
  const [boards, setBoards] = useState<PinterestBoard[]>([])
  const [selectedBoard, setSelectedBoard] = useState('')
  const [pins, setPins] = useState<PinterestInspiration[]>(() => readSaved('lifesync-pinterest-inspirations', []))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [messageTone, setMessageTone] = useState<'info' | 'success' | 'error'>('info')

  // Manual Pin creator (works live on Vercel with zero OAuth server required!)
  const [addMode, setAddMode] = useState<'url' | 'upload'>('url')
  const [pinTitle, setPinTitle] = useState('')
  const [pinImageUrl, setPinImageUrl] = useState('')
  const [pinSourceUrl, setPinSourceUrl] = useState('')
  const [pinBoard, setPinBoard] = useState('')
  const [selectedModules, setSelectedModules] = useState<string[]>(['Vision Board'])
  const [uploadedDataUrl, setUploadedDataUrl] = useState('')
  const [filterModule, setFilterModule] = useState<string>('All')
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({})
  const [urlPreviewStatus, setUrlPreviewStatus] = useState<'idle' | 'loaded' | 'error'>('idle')
  const [replacingPinId, setReplacingPinId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const replaceFileInputRef = useRef<HTMLInputElement>(null)

  const notify = (text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setMessage(text)
    setMessageTone(tone)
  }

  const persistPins = (next: PinterestInspiration[]) => {
    if (!saveLocal('lifesync-pinterest-inspirations', next)) {
      notify('Browser storage is full — remove an older uploaded Pin before saving another.', 'error')
      return false
    }
    setPins(next)
    return true
  }

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetch('/api/pinterest/status', { credentials: 'include' })
        const contentType = response.headers.get('content-type') || ''
        // On static hosts (like Vercel SPA fallback), /api/pinterest/status returns index.html instead of JSON.
        if (!response.ok || !contentType.includes('application/json')) {
          if (active) setBridgeAvailable('offline')
          return
        }
        const current = (await response.json()) as PinterestStatus
        if (!active) return
        setBridgeAvailable('online')
        setStatus(current)
        if (current.connected) {
          const boardResponse = await fetch('/api/pinterest/boards', { credentials: 'include' })
          const boardType = boardResponse.headers.get('content-type') || ''
          if (!boardResponse.ok || !boardType.includes('application/json')) {
            throw new Error('Could not load Pinterest boards.')
          }
          const data = (await boardResponse.json()) as { items?: PinterestBoard[]; error?: string }
          if (active) {
            const items = data.items || []
            setBoards(items)
            setSelectedBoard(value => value || items[0]?.id || '')
          }
        }
      } catch {
        if (active) setBridgeAvailable('offline')
      }
    }
    void load()
    return () => { active = false }
  }, [])

  async function syncBoard() {
    if (!selectedBoard) return
    setBusy(true)
    notify('Syncing Pins from your board…', 'info')
    try {
      const response = await fetch(`/api/pinterest/boards/${encodeURIComponent(selectedBoard)}/pins`, {
        credentials: 'include',
      })
      const data = (await response.json()) as { items?: PinterestPin[]; error?: string }
      if (!response.ok) throw new Error(data.error || 'Pinterest sync failed.')
      const board = boards.find(item => item.id === selectedBoard)
      const found: PinterestInspiration[] = (data.items || []).flatMap(pin => {
        const image =
          pin.media?.images?.['1200x']?.url ||
          pin.media?.images?.['600x']?.url ||
          pin.media?.images?.['400x300']?.url
        if (!image) return []
        return [
          {
            id: `pin-${pin.id}`,
            pinId: pin.id,
            title: pin.title?.trim() || pin.description?.trim().slice(0, 90) || 'Pinterest inspiration',
            image,
            sourceUrl: `https://www.pinterest.com/pin/${pin.id}/`,
            boardName: board?.name || 'Pinterest board',
            modules: [],
            syncedAt: Date.now(),
          },
        ]
      })
      const existing = new Map(pins.map(pin => [pin.pinId, pin]))
      for (const pin of found) {
        if (!existing.has(pin.pinId)) existing.set(pin.pinId, pin)
      }
      persistPins([...existing.values()])

      const journalPages = readSaved<JournalPage[]>('lifesync-journal-pages', [])
      const journalIds = new Set(journalPages.map(page => page.pinId).filter(Boolean))
      for (const pin of found) {
        if (!journalIds.has(pin.pinId)) {
          journalPages.unshift({
            id: pin.id,
            pinId: pin.pinId,
            name: pin.title,
            image: pin.image,
            sourceUrl: pin.sourceUrl,
            boardName: pin.boardName,
            addedAt: pin.syncedAt,
          })
        }
      }
      saveLocal('lifesync-journal-pages', journalPages)
      notify(
        found.length
          ? `${found.length} image Pins are ready. Assign each to any LifeSync module.`
          : 'No image Pins found on this board.',
        found.length ? 'success' : 'info',
      )
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Pinterest sync failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleFileSelect(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      notify('Please select an image file (JPG, PNG, or WebP).', 'error')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      notify('That image is over 8 MB. Choose a smaller file.', 'error')
      return
    }
    try {
      const compressed = await compressImageFile(file)
      setUploadedDataUrl(compressed)
      if (!pinTitle.trim()) {
        setPinTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80))
      }
      notify('Image ready — choose modules and click Save Pin.', 'info')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not load that image.', 'error')
    }
  }

  function toggleSelectedModule(mod: string) {
    setSelectedModules(current =>
      current.includes(mod) ? current.filter(item => item !== mod) : [...current, mod],
    )
  }

  const urlIssue = addMode === 'url' ? getImageUrlIssue(pinImageUrl) : null

  async function replacePinWithFile(pinId: string, file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file (JPG, PNG, or WebP).', 'error')
      return
    }
    try {
      const compressed = await compressImageFile(file)
      const next = pins.map(pin => (pin.pinId === pinId ? { ...pin, image: compressed } : pin))
      if (persistPins(next)) {
        setBrokenImages(prev => {
          const copy = { ...prev }
          delete copy[pinId]
          return copy
        })
        notify('Pin image updated.', 'success')
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not load that image.', 'error')
    } finally {
      setReplacingPinId(null)
    }
  }

  function saveManualPin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = pinTitle.trim() || 'Saved inspiration'
    const image = addMode === 'upload' ? uploadedDataUrl : pinImageUrl.trim()
    if (!image) {
      notify(addMode === 'upload' ? 'Choose an image file first.' : 'Paste an image URL (e.g. https://i.pinimg.com/...).', 'error')
      return
    }
    if (addMode === 'url') {
      const issue = getImageUrlIssue(image)
      if (issue) {
        notify(issue, 'error')
        return
      }
      if (urlPreviewStatus === 'error') {
        notify('That image URL could not load. Copy the direct image address or switch to Upload.', 'error')
        return
      }
    }
    const cleanSource = pinSourceUrl.trim()
    if (cleanSource && !isValidHttpUrl(cleanSource)) {
      notify('The optional Pin link must start with https://', 'error')
      return
    }

    const id = `manual-${Date.now()}`
    const newPin: PinterestInspiration = {
      id,
      pinId: id,
      title: cleanTitle.slice(0, 90),
      image,
      sourceUrl: cleanSource,
      boardName: pinBoard.trim().slice(0, 48) || (addMode === 'upload' ? 'Uploaded Pin' : 'Saved Pin'),
      modules: selectedModules,
      syncedAt: Date.now(),
    }

    if (persistPins([newPin, ...pins])) {
      setPinTitle('')
      setPinImageUrl('')
      setPinSourceUrl('')
      setPinBoard('')
      setUploadedDataUrl('')
      setUrlPreviewStatus('idle')
      notify(`Saved “${newPin.title}” to your inspiration library.`, 'success')
    }
  }

  function toggleModule(pinId: string, module: string) {
    const next = pins.map(pin =>
      pin.pinId === pinId
        ? {
            ...pin,
            modules: pin.modules.includes(module)
              ? pin.modules.filter(item => item !== module)
              : [...pin.modules, module],
          }
        : pin,
    )
    persistPins(next)
  }

  function removePin(pinId: string) {
    persistPins(pins.filter(item => item.pinId !== pinId))
  }

  async function disconnect() {
    try {
      await fetch('/api/pinterest/disconnect', { method: 'POST', credentials: 'include' })
    } catch { /* ignore */ }
    setStatus(current => ({ ...current, connected: false }))
    setBoards([])
    notify('Pinterest disconnected. Your saved Pins stay on this account.', 'info')
  }

  const visiblePins =
    filterModule === 'All' ? pins : pins.filter(pin => pin.modules.includes(filterModule))

  return (
    <section className="pinterest-hub">
      <div className="pinterest-hub-hero">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> PINTEREST
          </span>
          <h1>
            Pinterest inspiration hub<span className="title-period">.</span>
          </h1>
          <p>Save Pins by image upload or link, then attach them to any LifeSync module — syncs with your account.</p>
        </div>
        <span className="pinterest-hub-mark" aria-hidden="true">
          P
        </span>
      </div>

      {/* Always-working Manual Pin Importer (works live on Vercel & mobile) */}
      <section className="panel pin-add-panel">
        <div className="pin-add-head">
          <div>
            <span className="section-kicker">ADD A PIN</span>
            <h2>Save inspiration right now</h2>
            <p>Works everywhere — upload a saved Pin screenshot or paste its image address.</p>
          </div>
          <div className="world-tabs" role="tablist" aria-label="Pin import method">
            <button
              type="button"
              role="tab"
              aria-selected={addMode === 'url'}
              className={addMode === 'url' ? 'is-active' : ''}
              onClick={() => setAddMode('url')}
            >
              <Link2 size={13} /> Image URL
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={addMode === 'upload'}
              className={addMode === 'upload' ? 'is-active' : ''}
              onClick={() => setAddMode('upload')}
            >
              <Upload size={13} /> Upload
            </button>
          </div>
        </div>

        <form className="pin-add-form" onSubmit={saveManualPin}>
          <div className="pin-add-fields">
            <label>
              Title
              <input
                value={pinTitle}
                onChange={event => setPinTitle(event.target.value)}
                placeholder="Desk setup, morning routine, outfit inspo…"
                maxLength={90}
              />
            </label>
            <label>
              Board name (optional)
              <input
                value={pinBoard}
                onChange={event => setPinBoard(event.target.value)}
                placeholder="e.g. Dream Workspace"
                maxLength={48}
              />
            </label>

            {addMode === 'url' ? (
              <div className="pin-span-full pin-url-field">
                <label>
                  Image URL
                  <input
                    type="url"
                    value={pinImageUrl}
                    onChange={event => {
                      setPinImageUrl(event.target.value)
                      setUrlPreviewStatus('idle')
                    }}
                    placeholder="https://i.pinimg.com/..."
                    required
                  />
                  <small>On Pinterest, right-click the photo → Copy image address (not the page link from the address bar).</small>
                </label>

                {urlIssue && (
                  <div className="pin-url-warning" role="alert">
                    <span>{urlIssue}</span>
                    <button type="button" onClick={() => setAddMode('upload')}>
                      Switch to Upload
                    </button>
                  </div>
                )}

                {!urlIssue && pinImageUrl.trim() && isValidHttpUrl(pinImageUrl.trim()) && (
                  <div className="pin-url-preview-box">
                    {urlPreviewStatus === 'error' ? (
                      <div className="pin-url-warning" role="alert">
                        <span>Preview failed — this site may block direct links. Save the image and use Upload instead.</span>
                        <button type="button" onClick={() => setAddMode('upload')}>
                          Switch to Upload
                        </button>
                      </div>
                    ) : (
                      <img
                        src={pinImageUrl.trim()}
                        alt="Pin preview"
                        referrerPolicy="no-referrer"
                        className="pin-url-preview-img"
                        onLoad={() => setUrlPreviewStatus('loaded')}
                        onError={() => setUrlPreviewStatus('error')}
                      />
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="pin-span-full">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={event => {
                    void handleFileSelect(event.target.files?.[0])
                    event.currentTarget.value = ''
                  }}
                />
                <button
                  type="button"
                  className="pin-upload-drop"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadedDataUrl ? (
                    <>
                      <img src={uploadedDataUrl} alt="Selected Pin preview" className="pin-upload-preview" />
                      <span>Click to choose a different image</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus size={20} strokeWidth={1.75} />
                      <strong>Choose a saved Pin image from your device</strong>
                      <small>JPG, PNG, or WebP · auto-compressed for fast sync</small>
                    </>
                  )}
                </button>
              </div>
            )}

            <label className="pin-span-full">
              Pinterest Pin link (optional)
              <input
                type="url"
                value={pinSourceUrl}
                onChange={event => setPinSourceUrl(event.target.value)}
                placeholder="https://www.pinterest.com/pin/..."
              />
            </label>
          </div>

          <div className="pin-module-pick">
            <span className="section-kicker">SHOW IN MODULES</span>
            <div className="pin-module-chips">
              {INSPIRATION_MODULES.map(mod => {
                const active = selectedModules.includes(mod)
                return (
                  <button
                    key={mod}
                    type="button"
                    aria-pressed={active}
                    className={`pin-chip ${active ? 'is-active' : ''}`}
                    onClick={() => toggleSelectedModule(mod)}
                  >
                    {mod}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="pin-add-actions">
            <button type="submit" className="primary-action">
              <Plus size={15} /> Save Pin
            </button>
          </div>
        </form>

        {message && (
          <p className={`connection-status is-${messageTone}`} role={messageTone === 'error' ? 'alert' : 'status'}>
            {message}
          </p>
        )}
      </section>

      {/* Optional Pinterest OAuth Board Sync */}
      <section className="panel pinterest-hub-connect">
        <div>
          <span className="section-kicker">AUTO-SYNC (OPTIONAL)</span>
          <h2>
            {status.connected
              ? 'Your Pinterest boards are connected.'
              : bridgeAvailable === 'online'
                ? 'Connect your Pinterest boards.'
                : 'Manual Pin mode is active.'}
          </h2>
          <p>
            {status.connected
              ? 'Choose a board to pull image Pins into your inspiration library.'
              : bridgeAvailable === 'online'
                ? 'Read-only access lets LifeSync import boards and Pins.'
                : 'Pinterest automatic board sync needs a separate Pinterest Developer App server (local npm run dev:pinterest or hosted API routes). You can add Pins right above without any setup.'}
          </p>
        </div>

        {status.connected ? (
          <div className="pinterest-hub-controls">
            <label>
              Board
              <select value={selectedBoard} onChange={event => setSelectedBoard(event.target.value)}>
                <option value="">Choose a board</option>
                {boards.map(board => (
                  <option key={board.id} value={board.id}>
                    {board.name} · {board.pin_count ?? 0} Pins
                  </option>
                ))}
              </select>
            </label>
            <button className="primary-action" disabled={!selectedBoard || busy} onClick={() => void syncBoard()}>
              {busy ? 'Syncing…' : 'Sync this board'} <ArrowRight size={14} />
            </button>
            <button className="pinterest-disconnect" onClick={() => void disconnect()}>
              Disconnect
            </button>
          </div>
        ) : bridgeAvailable === 'online' ? (
          <div className="pinterest-hub-connect-action">
            <button
              className="primary-action"
              disabled={!status.configured}
              onClick={() => { window.location.href = '/auth/pinterest' }}
            >
              Connect Pinterest <ArrowRight size={14} />
            </button>
            <small>
              {status.configured
                ? 'Pinterest will ask for boards:read and pins:read.'
                : 'Add PINTEREST_CLIENT_ID & PINTEREST_CLIENT_SECRET to your local .env file.'}
            </small>
          </div>
        ) : null}
      </section>

      {/* Inspiration Library + Module Filters */}
      <div className="pinterest-library-heading">
        <div>
          <span className="section-kicker">SHARED INSPIRATION LIBRARY</span>
          <h2>
            {visiblePins.length} {filterModule === 'All' ? 'saved' : `in ${filterModule}`}{' '}
            {visiblePins.length === 1 ? 'Pin' : 'Pins'}
          </h2>
          <p>Assign any Pin to multiple LifeSync pages.</p>
        </div>
        <button className="health-secondary" onClick={() => setActive('Journal & Growth')}>
          Open scrapbook <ArrowRight size={13} />
        </button>
      </div>

      {pins.length > 0 && (
        <div className="pin-filter-bar" role="group" aria-label="Filter Pins by module">
          {['All', ...INSPIRATION_MODULES].map(mod => (
            <button
              key={mod}
              type="button"
              className={`pin-chip ${filterModule === mod ? 'is-active' : ''}`}
              onClick={() => setFilterModule(mod)}
            >
              {mod}
            </button>
          ))}
        </div>
      )}

      <input
        ref={replaceFileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={event => {
          const targetId = replacingPinId
          if (targetId) void replacePinWithFile(targetId, event.target.files?.[0])
          event.currentTarget.value = ''
        }}
      />

      {visiblePins.length ? (
        <div className="pinterest-library-grid">
          {visiblePins.map(pin => (
            <article className="panel pinterest-library-card" key={pin.pinId}>
              <div className="pinterest-library-image">
                {brokenImages[pin.pinId] ? (
                  <div className="pin-broken-img">
                    <Images size={20} strokeWidth={1.6} />
                    <span>Image unavailable</span>
                    <small>That link wasn’t a direct image or blocked loading.</small>
                    <button
                      type="button"
                      className="pin-replace-btn"
                      onClick={() => {
                        setReplacingPinId(pin.pinId)
                        replaceFileInputRef.current?.click()
                      }}
                    >
                      <RefreshCw size={11} /> Upload photo instead
                    </button>
                  </div>
                ) : (
                  <img
                    src={pin.image}
                    alt={pin.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages(prev => ({ ...prev, [pin.pinId]: true }))}
                  />
                )}
                {pin.sourceUrl && isValidHttpUrl(pin.sourceUrl) && (
                  <a href={pin.sourceUrl} target="_blank" rel="noreferrer" className="pin-ext-link">
                    <ExternalLink size={11} /> Open Pin
                  </a>
                )}
              </div>
              <div className="pinterest-library-copy">
                <strong>{pin.title}</strong>
                <small>From {pin.boardName}</small>
                <details>
                  <summary>
                    {pin.modules.length
                      ? `Used in ${pin.modules.length} ${pin.modules.length === 1 ? 'module' : 'modules'}`
                      : 'Choose modules'}
                  </summary>
                  <div className="pinterest-module-options">
                    {INSPIRATION_MODULES.map(module => (
                      <label key={module}>
                        <input
                          type="checkbox"
                          checked={pin.modules.includes(module)}
                          onChange={() => toggleModule(pin.pinId, module)}
                        />
                        {module}
                      </label>
                    ))}
                  </div>
                </details>
              </div>
              <button
                type="button"
                className="pinterest-library-remove"
                aria-label={`Remove ${pin.title}`}
                onClick={() => removePin(pin.pinId)}
              >
                <Trash2 size={14} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel pinterest-library-empty">
          <span className="empty-icon-badge">
            <Images size={18} strokeWidth={1.75} />
          </span>
          <h2>{filterModule === 'All' ? 'No Pins saved yet.' : `No Pins assigned to ${filterModule}.`}</h2>
          <p>
            {filterModule === 'All'
              ? 'Use Add a Pin above to paste an image URL or upload a screenshot from Pinterest.'
              : 'Assign a saved Pin to this module from the All view.'}
          </p>
        </div>
      )}
    </section>
  )
}
