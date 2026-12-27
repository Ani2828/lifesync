import { useEffect, useState } from 'react'
import { Check, Copy, Mail, MessageCircle, Send, Share2, Smartphone, X } from 'lucide-react'

export type ShareInvitePayload =
  | { kind: 'app' }
  | { kind: 'activity'; title: string; date: string; done?: boolean }
  | { kind: 'goal'; title: string; progress: number; target: number; streak: number }

const LIVE_FALLBACK_URL = 'https://lifesync-ten-swart.vercel.app'

function getShareBaseUrl() {
  if (typeof window === 'undefined') return LIVE_FALLBACK_URL
  const host = window.location.hostname
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) {
    return LIVE_FALLBACK_URL
  }
  return window.location.origin
}

function buildShareCopy(payload: ShareInvitePayload, inviterHandle?: string) {
  const baseUrl = getShareBaseUrl()
  const inviteParams = new URLSearchParams({ invite: '1' })
  if (inviterHandle) inviteParams.set('from', inviterHandle)
  if (payload.kind === 'activity') inviteParams.set('type', 'activity')
  if (payload.kind === 'goal') inviteParams.set('type', 'goal')
  const url = `${baseUrl}/?${inviteParams.toString()}`
  const byline = inviterHandle ? ` (@${inviterHandle})` : ''

  if (payload.kind === 'activity') {
    const prettyDate = payload.date
      ? new Date(`${payload.date}T12:00:00`).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'soon'
    return {
      heading: 'Share group plan',
      subject: `Join me for "${payload.title}" on LifeSync`,
      url,
      text: `Hey! Join me for "${payload.title}" on ${prettyDate}${byline}.\n\nI’m tracking this on LifeSync — a free daily planner & habit app. New here? Sign up, add me${inviterHandle ? ` (@${inviterHandle})` : ''}, and we can plan & track together:\n${url}`,
    }
  }

  if (payload.kind === 'goal') {
    return {
      heading: 'Share group goal',
      subject: `Join my "${payload.title}" streak on LifeSync`,
      url,
      text: `Join my shared goal "${payload.title}" on LifeSync${byline}! (${payload.progress}/${payload.target} check-ins · ${payload.streak}d streak)\n\nDon’t have LifeSync yet? Join for free, add me${inviterHandle ? ` (@${inviterHandle})` : ''} in Family & Friends, and let’s keep the streak going:\n${url}`,
    }
  }

  return {
    heading: 'Invite friends to LifeSync',
    subject: 'Plan your day with me on LifeSync',
    url,
    text: `Hey! I’m using LifeSync to track my daily tasks, habits, XP worlds, and shared goals with friends${byline}.\n\nJoin me — it’s free on web & Android:\n${url}`,
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fallback below
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

export default function ShareInviteModal({
  payload,
  inviterHandle,
  onClose,
}: {
  payload: ShareInvitePayload | null
  inviterHandle?: string
  onClose: () => void
}) {
  const [copied, setCopied] = useState<'none' | 'message' | 'link'>('none')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!payload) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [payload, onClose])

  if (!payload) return null

  const { heading, subject, text, url } = buildShareCopy(payload, inviterHandle)
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text.replace(`\n${url}`, ''))}`
  const smsUrl = `sms:?body=${encodeURIComponent(text)}`
  const mailUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`

  async function handleCopy(mode: 'message' | 'link') {
    const ok = await copyToClipboard(mode === 'link' ? url : text)
    if (ok) {
      setCopied(mode)
      setNotice(mode === 'link' ? 'Invite link copied to clipboard.' : 'Invite message & link copied.')
      window.setTimeout(() => setCopied('none'), 2200)
    } else {
      setNotice('Could not copy automatically — select the text above and copy it.')
    }
  }

  async function handleInstagramShare() {
    const ok = await copyToClipboard(text)
    if (ok) {
      setNotice('Invite copied! Paste it into an Instagram DM, Bio, or Story link sticker.')
    } else {
      setNotice('Open Instagram and share the invite message shown above.')
    }
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer')
  }

  async function handleNativeShare() {
    try {
      await navigator.share({ title: subject, text, url })
      setNotice('Opened your device share sheet.')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      const ok = await copyToClipboard(text)
      if (ok) setNotice('Share sheet unavailable here — invite message copied instead.')
    }
  }

  return (
    <div
      className="modal-backdrop share-modal-backdrop"
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="task-modal share-modal" role="dialog" aria-modal="true" aria-labelledby="share-modal-title">
        <div className="modal-heading share-modal-heading">
          <div>
            <span className="section-kicker">
              <Share2 size={12} /> SHARE &amp; INVITE
            </span>
            <h2 id="share-modal-title">{heading}</h2>
          </div>
          <button type="button" aria-label="Close share dialog" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <p className="share-modal-sub">
          Send this to friends — even if they don’t have LifeSync yet. Only the text below is shared; your journal, health, and money stay private.
        </p>

        <div className="share-preview-box" aria-label="Invite message preview">
          <p>{text}</p>
        </div>

        <div className="share-channels-grid">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="share-channel-btn is-whatsapp"
          >
            <MessageCircle size={18} strokeWidth={1.9} />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            className="share-channel-btn is-instagram"
            onClick={() => void handleInstagramShare()}
          >
            <InstagramIcon />
            <span>Instagram</span>
          </button>

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="share-channel-btn is-telegram"
          >
            <Send size={17} strokeWidth={1.9} />
            <span>Telegram</span>
          </a>

          <a href={smsUrl} className="share-channel-btn is-sms">
            <Smartphone size={17} strokeWidth={1.9} />
            <span>SMS / Text</span>
          </a>

          <a href={mailUrl} className="share-channel-btn is-email">
            <Mail size={17} strokeWidth={1.9} />
            <span>Email</span>
          </a>

          {canNativeShare ? (
            <button type="button" className="share-channel-btn is-more" onClick={() => void handleNativeShare()}>
              <Share2 size={17} strokeWidth={1.9} />
              <span>More apps</span>
            </button>
          ) : (
            <button type="button" className="share-channel-btn is-more" onClick={() => void handleCopy('link')}>
              {copied === 'link' ? <Check size={17} strokeWidth={2.2} /> : <Copy size={17} strokeWidth={1.9} />}
              <span>{copied === 'link' ? 'Link copied' : 'Copy link'}</span>
            </button>
          )}
        </div>

        <div className="share-footer-row">
          <button type="button" className="primary-action share-copy-main" onClick={() => void handleCopy('message')}>
            {copied === 'message' ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied === 'message' ? 'Copied invite!' : 'Copy message & link'}</span>
          </button>
          <button type="button" className="cancel-button" onClick={onClose}>
            Done
          </button>
        </div>

        {notice && (
          <p className="share-notice" role="status" aria-live="polite">
            {notice}
          </p>
        )}
      </div>
    </div>
  )
}
