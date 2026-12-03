import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { motion } from 'framer-motion'
import Logo from '../ui/Logo.jsx'
import ThemeToggle from '../ui/ThemeToggle.jsx'

const LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#ask-penny', label: 'Ask Penny' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
]

export default function Nav() {
  const [open, setOpen] = useState(false)
  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="sticky top-4 z-50 mx-auto max-w-6xl px-4"
    >
      <nav className="glass-strong flex items-center justify-between px-5 py-3">
        <Logo />
        <div className="hidden md:flex items-center gap-7">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="text-sm font-medium opacity-80 hover:opacity-100 transition-opacity">
              {l.label}
            </a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          <Link to="/login" className="text-sm font-semibold px-4 py-2 rounded-full hover:opacity-70 transition-opacity">
            Log in
          </Link>
          <Link
            to="/register"
            className="text-sm font-semibold px-4 py-2 rounded-full text-white shadow-lg transition-transform hover:scale-105"
            style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
          >
            Get started
          </Link>
        </div>
        <button className="md:hidden p-2" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="glass-strong mt-2 flex flex-col gap-1 p-4 md:hidden"
        >
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="py-2 text-sm font-medium" onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <div className="flex items-center gap-3 pt-2">
            <ThemeToggle />
            <Link to="/login" className="text-sm font-semibold px-4 py-2">Log in</Link>
            <Link to="/register" className="text-sm font-semibold px-4 py-2 rounded-full text-white" style={{ background: 'var(--pw-emerald-600)' }}>
              Get started
            </Link>
          </div>
        </motion.div>
      )}
    </motion.header>
  )
}
