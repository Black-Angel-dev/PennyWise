import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, ArrowRight } from 'lucide-react'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import FormField from '../../components/auth/FormField.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'

export default function ResetPassword() {
  const { updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [status, setStatus] = useState({ loading: false, error: '', info: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    if (password !== confirm) {
      return setStatus({ loading: false, error: "Passwords don't match.", info: '' })
    }
    setStatus({ loading: true, error: '', info: '' })
    const { error } = await updatePassword(password)
    if (error) return setStatus({ loading: false, error: error.message, info: '' })
    setStatus({ loading: false, error: '', info: 'Password updated — redirecting to your dashboard.' })
    setTimeout(() => navigate('/dashboard'), 1500)
  }

  return (
    <AuthLayout eyebrow="Almost there" title="Set a new password" subtitle="Reached from your reset-password email link.">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField icon={Lock} type="password" placeholder="New password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        <FormField icon={Lock} type="password" placeholder="Confirm new password" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        <button
          type="submit"
          disabled={status.loading}
          className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
        >
          {status.loading ? 'Updating…' : <>Update password <ArrowRight size={15} /></>}
        </button>
      </form>
      {status.error && <p className="text-xs text-center mt-3" style={{ color: 'var(--pw-coral-400)' }}>{status.error}</p>}
      {status.info && <p className="text-xs text-center mt-3 opacity-70">{status.info}</p>}
    </AuthLayout>
  )
}
