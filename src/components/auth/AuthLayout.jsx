import { motion } from 'framer-motion'
import Logo from '../ui/Logo.jsx'
import ThemeToggle from '../ui/ThemeToggle.jsx'

export default function AuthLayout({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 py-10 overflow-hidden">
      {/* Was a photo here too — same reasoning as DashboardLayout: a flat
          brand-color gradient reads reliably in both themes, a photo doesn't. */}
      <div
        className="absolute inset-0 -z-20"
        style={{ background: 'linear-gradient(160deg, var(--pw-teal-600), var(--pw-emerald-800) 55%, var(--pw-emerald-950))' }}
      />
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(1100px 700px at 15% 20%, rgba(143,233,196,0.22), transparent 60%),' +
            'radial-gradient(900px 600px at 85% 15%, rgba(212,175,106,0.18), transparent 55%)',
        }}
      />
      <svg className="absolute inset-0 -z-10 w-full h-full opacity-40" preserveAspectRatio="none">
        <defs>
          <pattern id="grain" width="3" height="3" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.5" fill="var(--pw-emerald-500)" opacity="0.15" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grain)" />
      </svg>

      {/* z-20 here matters: framer-motion applies a CSS transform to the
          card below for its enter animation, and a transform creates its
          own stacking context — without an explicit z-index the browser
          then falls back to DOM order, and the card (later in the markup)
          was painting on top of this badge on any viewport tall enough for
          them to overlap. */}
      <div className="absolute top-6 left-6 z-20 glass-strong px-3 py-2"><Logo /></div>
      <div className="absolute top-6 right-6 z-20"><ThemeToggle /></div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glass-strong w-full max-w-md p-8 md:p-9 relative z-10"
      >
        <div className="text-center mb-7">
          <img src="/coin.svg" width={40} height={40} alt="" className="mx-auto mb-4" />
          {eyebrow && <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--pw-emerald-500)' }}>{eyebrow}</p>}
          <h1 className="font-[var(--font-display)] text-3xl font-medium tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm opacity-60 mt-2">{subtitle}</p>}
        </div>
        {children}
        {footer && <div className="mt-6 text-center text-sm opacity-70">{footer}</div>}
      </motion.div>
    </div>
  )
}
