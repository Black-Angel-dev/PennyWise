import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowRight } from 'lucide-react'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import FormField from '../../components/auth/FormField.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState({ loading: false, error: '', info: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus({ loading: true, error: '', info: '' })
    const { error } = await sendPasswordReset(email)
    if (error) return setStatus({ loading: false, error: error.message, info: '' })
    setStatus({ loading: false, error: '', info: 'Reset link sent — check your inbox.' })
  }

  return (
    <AuthLayout eyebrow="Reset password" title="Forgot your password?" subtitle="We'll email you a link to set a new one." footer={
      <>Remembered it? <Link to="/login" className="font-semibold" style={{ color: 'var(--pw-emerald-500)' }}>Back to login</Link></>
    }>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <button
          type="submit"
          disabled={status.loading}
          className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
        >
          {status.loading ? 'Sending…' : <>Send reset link <ArrowRight size={15} /></>}
        </button>
      </form>
      {status.error && <p className="text-xs text-center mt-3" style={{ color: 'var(--pw-coral-400)' }}>{status.error}</p>}
      {status.info && <p className="text-xs text-center mt-3 opacity-70">{status.info}</p>}
    </AuthLayout>
  )
}
