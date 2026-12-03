import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'

const CODE_LENGTH = 6
const RESEND_COOLDOWN = 30 // seconds

export default function VerifyEmail() {
  const { verifySignupOtp, resendSignupOtp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const email = location.state?.email || ''

  const [digits, setDigits] = useState(Array(CODE_LENGTH).fill(''))
  const [status, setStatus] = useState({ loading: false, error: '', info: '' })
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN)
  const inputRefs = useRef([])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  // No email in state means someone landed here directly (refresh, bookmark,
  // shared link) — send them back to register rather than showing a dead form.
  if (!email) {
    return (
      <AuthLayout eyebrow="Verify email" title="No email to verify" subtitle="Start by creating an account." footer={
        <>Have an account already? <Link to="/login" className="font-semibold" style={{ color: 'var(--pw-emerald-500)' }}>Log in</Link></>
      }>
        <Link to="/register" className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02]" style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}>
          Go to sign up <ArrowRight size={15} />
        </Link>
      </AuthLayout>
    )
  }

  function handleChange(i, val) {
    const clean = val.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[i] = clean
    setDigits(next)
    if (clean && i < CODE_LENGTH - 1) inputRefs.current[i + 1]?.focus()
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) inputRefs.current[i - 1]?.focus()
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH)
    if (!text) return
    e.preventDefault()
    setDigits(Array.from({ length: CODE_LENGTH }, (_, i) => text[i] || ''))
    inputRefs.current[Math.min(text.length, CODE_LENGTH - 1)]?.focus()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const code = digits.join('')
    if (code.length !== CODE_LENGTH) {
      setStatus({ loading: false, error: `Enter all ${CODE_LENGTH} digits.`, info: '' })
      return
    }
    setStatus({ loading: true, error: '', info: '' })
    const { error } = await verifySignupOtp(email, code)
    if (error) {
      setStatus({ loading: false, error: error.message, info: '' })
      return
    }
    setStatus({ loading: false, error: '', info: 'Verified! Taking you in…' })
    setTimeout(() => navigate('/dashboard'), 800)
  }

  async function handleResend() {
    if (cooldown > 0) return
    setStatus({ loading: false, error: '', info: '' })
    const { error } = await resendSignupOtp(email)
    if (error) {
      setStatus({ loading: false, error: error.message, info: '' })
      return
    }
    setStatus({ loading: false, error: '', info: 'New code sent.' })
    setCooldown(RESEND_COOLDOWN)
  }

  return (
    <AuthLayout
      eyebrow="Verify email"
      title="Enter your code"
      subtitle={`We sent a ${CODE_LENGTH}-digit code to ${email}. It expires in 1 hour.`}
      footer={<>Wrong email? <Link to="/register" className="font-semibold" style={{ color: 'var(--pw-emerald-500)' }}>Start over</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex justify-center gap-2" onPaste={handlePaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputRefs.current[i] = el)}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              inputMode="numeric"
              maxLength={1}
              className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold rounded-[12px] glass focus:outline-none focus:ring-2"
              style={{ ringColor: 'var(--pw-emerald-500)' }}
            />
          ))}
        </div>
        <button
          type="submit"
          disabled={status.loading}
          className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
        >
          {status.loading ? 'Verifying…' : <>Verify <ShieldCheck size={15} /></>}
        </button>
      </form>

      {status.error && <p className="text-xs text-center mt-3" style={{ color: 'var(--pw-coral-400)' }}>{status.error}</p>}
      {status.info && <p className="text-xs text-center mt-3 opacity-70">{status.info}</p>}

      <button
        onClick={handleResend}
        disabled={cooldown > 0}
        className="w-full text-xs text-center mt-4 opacity-70 hover:opacity-100 disabled:opacity-40"
      >
        {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
      </button>
    </AuthLayout>
  )
}
