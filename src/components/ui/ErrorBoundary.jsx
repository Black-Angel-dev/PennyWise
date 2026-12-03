import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

// Catches render-time crashes anywhere below it in the tree so a bug in one
// screen shows a recoverable card instead of a blank white page in
// production. It does NOT catch errors inside async code (a failed fetch,
// a rejected promise) — those are handled locally, page by page, with their
// own try/catch and status.error state, same pattern already used in
// Login/Register/Profile.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Swap for a real logger (Sentry, LogRocket, etc.) before launch —
    // console.error alone won't tell you about crashes once this is deployed.
    console.error('PennyWise crashed:', error, info)
  }

  handleReload = () => {
    this.setState({ hasError: false })
    window.location.href = '/dashboard'
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="min-h-screen grid place-items-center p-6" style={{ background: 'var(--pw-bg, #0c1310)' }}>
        <div className="glass-strong max-w-sm w-full p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full grid place-items-center mx-auto" style={{ background: 'var(--pw-coral-400)' }}>
            <AlertTriangle size={22} className="text-white" />
          </div>
          <h1 className="font-semibold text-lg">Something went wrong</h1>
          <p className="text-sm opacity-70">
            This screen hit an unexpected error. Your data is safe — nothing was lost.
            Try going back to your dashboard.
          </p>
          <button
            onClick={this.handleReload}
            className="inline-flex items-center gap-2 text-white text-sm font-semibold px-4 py-2.5 rounded-full transition-transform hover:scale-105"
            style={{ background: 'var(--pw-emerald-600)' }}
          >
            <RefreshCw size={14} /> Back to dashboard
          </button>
        </div>
      </div>
    )
  }
}
