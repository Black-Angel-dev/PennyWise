import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, ArrowRight } from 'lucide-react'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import FormField from '../../components/auth/FormField.jsx'
import OAuthButtons from '../../components/auth/OAuthButtons.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'

export default function Register() {
  const navigate = useNavigate()
  const { signUpWithEmail } = useAuth()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [status, setStatus] = useState({ loading: false, error: '', info: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus({ loading: true, error: '', info: '' })
    const { error } = await signUpWithEmail(form.email, form.password, form.fullName)
    if (error) return setStatus({ loading: false, error: error.message, info: '' })
    setStatus({ loading: false, error: '', info: 'Account created — check your email for a 6-digit code.' })
    setTimeout(() => navigate('/verify-email', { state: { email: form.email } }), 1200)
  }

  return (
    <AuthLayout eyebrow="Get started" title="Create your account" subtitle="Free to start. No card needed." footer={
      <>Already have an account? <Link to="/login" className="font-semibold" style={{ color: 'var(--pw-emerald-500)' }}>Log in</Link></>
    }>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField icon={User} type="text" placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
        <FormField icon={Mail} type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <FormField icon={Lock} type="password" placeholder="Password (min. 8 characters)" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button
          type="submit"
          disabled={status.loading}
          className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
        >
          {status.loading ? 'Creating account…' : <>Create account <ArrowRight size={15} /></>}
        </button>
      </form>

      {status.error && <p className="text-xs text-center mt-3" style={{ color: 'var(--pw-coral-400)' }}>{status.error}</p>}
      {status.info && <p className="text-xs text-center mt-3 opacity-70">{status.info}</p>}

      <div className="flex items-center gap-3 my-6">
        <div className="h-px flex-1" style={{ background: 'var(--glass-border)' }} />
        <span className="text-xs opacity-50">or sign up with</span>
        <div className="h-px flex-1" style={{ background: 'var(--glass-border)' }} />
      </div>
      <OAuthButtons />

      <p className="text-[11px] text-center opacity-50 mt-6">
        By creating an account you agree to PennyWise's Terms and Privacy Policy.
      </p>
    </AuthLayout>
  )
}
