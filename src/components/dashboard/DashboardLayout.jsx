import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Wallet, PiggyBank, FileBarChart,
  FileUp, MessageCircleHeart, User, LogOut, Tag, Users, CreditCard,
  Menu, X,
} from 'lucide-react'
import Logo from '../ui/Logo.jsx'
import ThemeToggle from '../ui/ThemeToggle.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useTheme } from '../../hooks/useTheme.jsx'

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/entries', label: 'Entries', icon: Wallet },
  { to: '/categories', label: 'Categories', icon: Tag },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/import', label: 'Import', icon: FileUp },
  { to: '/ai-chat', label: 'Ask Penny', icon: MessageCircleHeart },
  { to: '/billing', label: 'Billing', icon: CreditCard },
]

function NavList({ onNavigate }) {
  return (
    <>
      <div className="mb-6 px-1"><Logo /></div>
      <nav className="flex-1 space-y-1 overflow-y-auto">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-sm font-medium transition-colors ${
                isActive ? 'text-white' : 'opacity-70 hover:opacity-100'
              }`
            }
            style={({ isActive }) => (isActive ? { background: 'var(--pw-emerald-600)' } : {})}
          >
            <item.icon size={17} /> {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="pt-3 mt-3 border-t" style={{ borderColor: 'var(--glass-border)' }}>
        <NavLink
          to="/profile"
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-sm font-medium transition-colors ${
              isActive ? 'text-white' : 'opacity-70 hover:opacity-100'
            }`
          }
          style={({ isActive }) => (isActive ? { background: 'var(--pw-emerald-600)' } : {})}
        >
          <User size={17} /> Profile & settings
        </NavLink>
      </div>
    </>
  )
}

export default function DashboardLayout({ children }) {
  const { user } = useAuth()
  const { theme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen flex relative">
      {/* Was a blurred stock photo here — removed. That single background was
          the root cause of three separate contrast bugs earlier in this
          project (invisible placeholders, invisible page titles, dark logo
          text): a busy, unpredictably-dark photo under dark --ink text can
          never guarantee legibility no matter how much the overlay opacity
          gets tuned. The flat gradient in tokens.css (body background)
          replaces it — same brand colors, permanently readable, and lighter
          to render (no backdrop-filter blur cost on every glass panel). */}

      {/* Desktop sidebar */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4 }}
        className="hidden md:flex flex-col w-64 shrink-0 p-4 gap-4"
      >
        <div className="glass-strong p-4 flex-1 flex flex-col">
          <NavList />
        </div>
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 md:hidden" style={{ background: 'rgba(6,18,13,0.5)' }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'tween', duration: 0.25 }}
              className="fixed left-0 top-0 bottom-0 w-72 z-50 p-4 md:hidden"
            >
              <div className="glass-strong p-4 h-full flex flex-col">
                <button onClick={() => setMobileOpen(false)} className="self-end mb-2 opacity-60"><X size={18} /></button>
                <NavList onNavigate={() => setMobileOpen(false)} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 p-4 pb-0">
          <div className="glass-strong flex items-center justify-between px-4 sm:px-5 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setMobileOpen(true)} className="md:hidden p-1.5 -ml-1 shrink-0" aria-label="Open menu">
                <Menu size={20} />
              </button>
              <p className="text-sm font-medium opacity-70 truncate">
                {user?.user_metadata?.full_name ? `Welcome back, ${user.user_metadata.full_name.split(' ')[0]}` : 'Welcome back'}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <ThemeToggle />
              <Link to="/profile" className="w-9 h-9 rounded-full grid place-items-center text-white text-xs font-bold overflow-hidden transition-transform hover:scale-105" style={{ background: 'var(--pw-emerald-600)' }} aria-label="Profile & settings">
                {user?.user_metadata?.logo_url
                  ? <img src={user.user_metadata.logo_url} alt="" className="w-full h-full object-cover" />
                  : (user?.user_metadata?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
              </Link>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4">{children}</main>
      </div>
    </div>
  )
}
