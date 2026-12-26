import { useMemo, useRef, useState } from 'react'
import { Images, Link2, Sparkles, Upload, X } from 'lucide-react'
import { readSaved } from '../../utils/storage'
import { compressImageFile, getImageUrlIssue, isValidHttpUrl } from '../../utils/imageUtils'
import { STICKER_CATALOG } from '../vision/visionTypes'
import { VisionStickerSvg } from '../vision/VisionStickers'
import type { PinterestInspiration } from '../../pages/PinterestHubPage'
import type { NoteSticker } from '../../types'

type Props = {
  title?: string
  onSelect: (sticker: NoteSticker) => void
  onClose: () => void
}

export default function StickerPickerModal({ title = 'Add a sticker', onSelect, onClose }: Props) {
  const [tab, setTab] = useState<'builtin' | 'pinterest' | 'upload'>('builtin')
  const [cat, setCat] = useState<'all' | 'icons' | 'tapes' | 'badges'>('all')
  const [imageUrl, setImageUrl] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const [previewOk, setPreviewOk] = useState<'idle' | 'ok' | 'err'>('idle')
  const fileRef = useRef<HTMLInputElement>(null)

  const pins = useMemo<PinterestInspiration[]>(
    () => readSaved('lifesync-pinterest-inspirations', []),
    [],
  )

  const stickers =
    cat === 'all' ? STICKER_CATALOG : STICKER_CATALOG.filter(item => item.category === cat)

  async function handleFile(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose a PNG, WebP, or JPG image file.')
      return
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please pick a sticker image under 6 MB.')
      return
    }
    try {
      const dataUrl = await compressImageFile(file, 420, 0.84, true)
      onSelect({
        type: 'image',
        src: dataUrl,
        label: label.trim() || file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Sticker',
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load that image.')
    }
  }

  function submitUrl() {
    const clean = imageUrl.trim()
    const issue = getImageUrlIssue(clean)
    if (issue) {
      setError(issue)
      return
    }
    if (previewOk === 'err') {
      setError('That link blocked loading. Save the image and use Upload instead.')
      return
    }
    onSelect({
      type: 'image',
      src: clean,
      label: label.trim() || 'Pinterest sticker',
    })
    onClose()
  }

  return (
    <div
      className="jd-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div className="jd-modal" onClick={e => e.stopPropagation()}>
        <div className="jd-modal-head">
          <div>
            <span className="section-kicker">STICKERS & KEEPSAKES</span>
            <h3>{title}</h3>
          </div>
          <button type="button" className="jd-icon-btn" aria-label="Close sticker picker" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="jd-picker-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'builtin'}
            className={tab === 'builtin' ? 'is-active' : ''}
            onClick={() => { setTab('builtin'); setError('') }}
          >
            <Sparkles size={13} /> Built-in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pinterest'}
            className={tab === 'pinterest' ? 'is-active' : ''}
            onClick={() => { setTab('pinterest'); setError('') }}
          >
            <Images size={13} /> Pinterest Pins ({pins.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upload'}
            className={tab === 'upload' ? 'is-active' : ''}
            onClick={() => { setTab('upload'); setError('') }}
          >
            <Upload size={13} /> Upload / URL
          </button>
        </div>

        <div className="jd-modal-body">
          {tab === 'builtin' && (
            <>
              <div className="jd-mini-tabs">
                {(['all', 'icons', 'tapes', 'badges'] as const).map(item => (
                  <button
                    key={item}
                    type="button"
                    className={cat === item ? 'is-active' : ''}
                    onClick={() => setCat(item)}
                  >
                    {item === 'all' ? 'All' : item === 'icons' ? 'Icons' : item === 'tapes' ? 'Tapes' : 'Stamps'}
                  </button>
                ))}
              </div>
              <div className="jd-sticker-grid">
                {stickers.map(meta => (
                  <button
                    key={meta.id}
                    type="button"
                    className="jd-sticker-tile"
                    onClick={() => {
                      onSelect({
                        type: 'builtin',
                        id: meta.id,
                        color: meta.defaultColor,
                        accent: meta.defaultAccent,
                        label: meta.label,
                      })
                      onClose()
                    }}
                  >
                    <div className="jd-sticker-svg">
                      <VisionStickerSvg stickerId={meta.id} color={meta.defaultColor} accent={meta.defaultAccent} />
                    </div>
                    <span>{meta.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 'pinterest' && (
            pins.length ? (
              <div className="jd-pin-grid">
                {pins.map(pin => (
                  <button
                    key={pin.pinId}
                    type="button"
                    className="jd-pin-tile"
                    onClick={() => {
                      onSelect({
                        type: 'image',
                        src: pin.image,
                        label: pin.title,
                      })
                      onClose()
                    }}
                  >
                    <img src={pin.image} alt={pin.title} referrerPolicy="no-referrer" />
                    <span>{pin.title}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="jd-picker-empty">
                <Images size={20} strokeWidth={1.6} />
                <strong>No Pinterest Pins saved yet</strong>
                <small>Save images in Pinterest Hub, or switch to Upload / URL to import a sticker right now.</small>
                <button type="button" className="vs-secondary-btn" onClick={() => setTab('upload')}>
                  Upload sticker instead
                </button>
              </div>
            )
          )}

          {tab === 'upload' && (
            <div className="jd-upload-stack">
              <label className="jd-field">
                Sticker name (optional)
                <input
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                  placeholder="e.g. Cozy coffee, butterfly cutout"
                  maxLength={36}
                />
              </label>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={e => {
                  void handleFile(e.target.files?.[0])
                  e.currentTarget.value = ''
                }}
              />
              <button type="button" className="jd-upload-zone" onClick={() => fileRef.current?.click()}>
                <Upload size={19} strokeWidth={1.7} />
                <strong>Upload a PNG, WebP, or JPG sticker</strong>
                <small>Transparent PNGs work best · saved cleanly on this device</small>
              </button>

              <div className="jd-or-line"><span>or paste a direct image URL</span></div>

              <div className="jd-url-row">
                <Link2 size={14} />
                <input
                  type="url"
                  value={imageUrl}
                  onChange={e => {
                    setImageUrl(e.target.value)
                    setError('')
                    setPreviewOk('idle')
                  }}
                  placeholder="https://i.pinimg.com/..."
                />
                <button type="button" className="vs-primary-btn" onClick={submitUrl} disabled={!imageUrl.trim()}>
                  Use
                </button>
              </div>

              {!error && imageUrl.trim() && isValidHttpUrl(imageUrl.trim()) && !getImageUrlIssue(imageUrl) && (
                <div className="jd-url-preview">
                  <img
                    src={imageUrl.trim()}
                    alt="Sticker preview"
                    referrerPolicy="no-referrer"
                    onLoad={() => setPreviewOk('ok')}
                    onError={() => {
                      setPreviewOk('err')
                      setError('Preview could not load. Download the sticker image and upload it above.')
                    }}
                  />
                  <span>{previewOk === 'ok' ? 'Ready to use!' : 'Checking image…'}</span>
                </div>
              )}

              {error && <p className="jd-picker-error" role="alert">{error}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
