import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, ArrowRight } from 'lucide-react'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import FormField from '../../components/auth/FormField.jsx'
import OAuthButtons from '../../components/auth/OAuthButtons.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'

const TABS = [
  { id: 'password', label: 'Password' },
  { id: 'magic', label: 'Magic link' },
]

export default function Login() {
  const navigate = useNavigate()
  const { signInWithEmail, signInWithMagicLink } = useAuth()
  const [tab, setTab] = useState('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState({ loading: false, error: '', info: '' })

  async function handlePasswordLogin(e) {
    e.preventDefault()
    setStatus({ loading: true, error: '', info: '' })
    const { error } = await signInWithEmail(email, password)
    if (error) return setStatus({ loading: false, error: error.message, info: '' })
    navigate('/dashboard')
  }

  async function handleMagicLink(e) {
    e.preventDefault()
    setStatus({ loading: true, error: '', info: '' })
    const { error } = await signInWithMagicLink(email)
    setStatus({ loading: false, error: error?.message || '', info: error ? '' : 'Check your email for the sign-in link.' })
  }

  return (
    <AuthLayout eyebrow="Welcome back" title="Step back in." subtitle="Log in to see where your money went — and where it's going." footer={
      <>No account? <Link to="/register" className="font-semibold" style={{ color: 'var(--pw-emerald-500)' }}>Create one free</Link></>
    }>
      <div className="glass flex p-1 mb-6 text-xs font-semibold">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setStatus({ loading: false, error: '', info: '' }) }}
            className="flex-1 py-2 rounded-[10px] transition-colors"
            style={tab === t.id ? { background: 'var(--pw-emerald-600)', color: 'white' } : {}}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'password' && (
        <form onSubmit={handlePasswordLogin} className="space-y-3.5">
          <FormField icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <FormField icon={Lock} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <div className="text-right -mt-1">
            <Link to="/forgot-password" className="text-xs font-medium opacity-70 hover:opacity-100">Forgot password?</Link>
          </div>
          <SubmitButton loading={status.loading}>Sign in</SubmitButton>
        </form>
      )}

      {tab === 'magic' && (
        <form onSubmit={handleMagicLink} className="space-y-3.5">
          <FormField icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <SubmitButton loading={status.loading}>Send magic link</SubmitButton>
        </form>
      )}

      {status.error && <p className="text-xs text-center mt-3" style={{ color: 'var(--pw-coral-400)' }}>{status.error}</p>}
      {status.info && <p className="text-xs text-center mt-3 opacity-70">{status.info}</p>}

      <div className="flex items-center gap-3 my-6">
        <div className="h-px flex-1" style={{ background: 'var(--glass-border)' }} />
        <span className="text-xs opacity-50">or continue with</span>
        <div className="h-px flex-1" style={{ background: 'var(--glass-border)' }} />
      </div>
      <OAuthButtons />
    </AuthLayout>
  )
}

function SubmitButton({ children, loading }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
      style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
    >
      {loading ? 'Please wait…' : <>{children} <ArrowRight size={15} /></>}
    </button>
  )
}
