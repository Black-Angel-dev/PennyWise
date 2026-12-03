import { Link } from 'react-router-dom'

export default function Logo({ size = 32, showText = true, className = '' }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 ${className}`}>
      <img src="/coin.svg" width={size} height={size} alt="PennyWise" className="drop-shadow-sm" />
      {showText && (
        <span className="font-[var(--font-display)] text-xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
          Penny<span style={{ color: 'var(--pw-emerald-500, #159463)' }}>Wise</span>
        </span>
      )}
    </Link>
  )
}
