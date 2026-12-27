import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { RefreshCw, TriangleAlert, WifiOff } from 'lucide-react'

type BoundaryState = { hasError: boolean; message: string }

export class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error?.message || 'Something unexpected happened.' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('LifeSync UI error:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="state-screen">
        <div className="state-card error-state-card" role="alert">
          <span className="state-icon-badge is-coral" aria-hidden="true">
            <TriangleAlert size={28} />
          </span>
          <span className="section-kicker">ERROR</span>
          <h1>Something went wrong</h1>
          <p>Your saved data remains on this device.</p>
          <small className="state-detail">{this.state.message}</small>
          <button
            type="button"
            className="primary-action"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={15} /> Reload
          </button>
        </div>
      </div>
    )
  }
}

export function OfflineBanner() {
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )

  useEffect(() => {
    const goOffline = () => setOffline(true)
    const goOnline = () => setOffline(false)
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [])

  if (!offline) return null

  return (
    <div className="app-offline-banner" role="status" aria-live="polite">
      <WifiOff size={15} aria-hidden="true" />
      <span>
        <strong>Offline.</strong> Changes save locally and sync when reconnected.
      </span>
    </div>
  )
}

export function LoadingScreen() {
  return (
    <div className="state-screen" aria-busy="true" aria-label="Loading LifeSync">
      <div className="loading-shell">
        <div className="loading-brand">
          <span className="loading-dot is-coral" />
          <span className="loading-dot is-mango" />
          <span className="loading-dot is-turquoise" />
          <strong>LifeSync</strong>
        </div>
        <div className="loading-skeleton hero-skel" />
        <div className="loading-skel-row">
          <div className="loading-skeleton card-skel" />
          <div className="loading-skeleton card-skel" />
          <div className="loading-skeleton card-skel" />
        </div>
      </div>
    </div>
  )
}
