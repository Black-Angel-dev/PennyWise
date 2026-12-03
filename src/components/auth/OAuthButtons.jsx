import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth.jsx'

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.5 12.3c0-.85-.08-1.66-.22-2.44H12v4.63h6.46a5.53 5.53 0 0 1-2.4 3.63v3h3.87c2.27-2.09 3.57-5.17 3.57-8.82z"/>
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.87-3c-1.08.72-2.46 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.96H1.24v3.1A12 12 0 0 0 12 24z"/>
      <path fill="#FBBC05" d="M5.25 14.29A7.2 7.2 0 0 1 4.87 12c0-.8.14-1.57.38-2.29v-3.1H1.24A12 12 0 0 0 0 12c0 1.93.46 3.76 1.24 5.39l4-3.1z"/>
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.24 6.61l4 3.1C6.2 6.87 8.86 4.75 12 4.75z"/>
    </svg>
  )
}
function FacebookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="#1877F2">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07c0 6.02 4.39 11.01 10.12 11.93v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.89v2.24h3.32l-.53 3.49h-2.79v8.44C19.61 23.08 24 18.09 24 12.07z"/>
    </svg>
  )
}

export default function OAuthButtons() {
  const { signInWithOAuth } = useAuth()
  const [busy, setBusy] = useState(null)

  const go = async (provider) => {
    setBusy(provider)
    try {
      await signInWithOAuth(provider)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={() => go('google')}
        disabled={busy}
        className="glass flex items-center justify-center gap-2 py-2.5 text-sm font-medium hover:scale-[1.02] transition-transform disabled:opacity-50"
      >
        <GoogleIcon /> Google
      </button>
      <button
        type="button"
        onClick={() => go('facebook')}
        disabled={busy}
        className="glass flex items-center justify-center gap-2 py-2.5 text-sm font-medium hover:scale-[1.02] transition-transform disabled:opacity-50"
      >
        <FacebookIcon /> Facebook
      </button>
    </div>
  )
}
