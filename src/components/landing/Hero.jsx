import { motion } from 'framer-motion'
import { ArrowRight, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Hero() {
  return (
    <section className="relative max-w-6xl mx-auto px-4 pt-20 pb-24 grid md:grid-cols-2 gap-10 items-center">
      <div>
        <motion.p
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 glass px-3 py-1.5 text-xs font-semibold mb-6"
        >
          <TrendingUp size={13} /> Built for Nigerian SMEs
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
          className="font-[var(--font-display)] text-5xl md:text-6xl leading-[1.05] font-medium tracking-tight"
        >
          Know where your money <span className="italic" style={{ color: 'var(--pw-emerald-500)' }}>went</span> —
          and where it's <span className="italic" style={{ color: 'var(--pw-gold-400)' }}>going.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 text-lg max-w-md opacity-80"
        >
          PennyWise turns receipts, bank alerts, and gut feeling into a single glass-clear ledger —
          so you know today, not at month-end, if you can afford it.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-9 flex flex-wrap gap-4"
        >
          <Link to="/register" className="group inline-flex items-center gap-2 text-white px-6 py-3.5 rounded-full font-semibold shadow-xl transition-transform hover:scale-105"
            style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}>
            Start tracking free <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <a href="#how-it-works" className="glass-strong px-6 py-3.5 rounded-full font-semibold hover:scale-105 transition-transform">
            See how it works
          </a>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.92, rotate: -2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.7, delay: 0.2 }}
        className="glass-strong p-6 relative"
      >
        <div className="flex items-center justify-between mb-5">
          <span className="text-xs font-semibold opacity-60">This month</span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: 'var(--pw-mint-300)', color: 'var(--pw-emerald-950)' }}>+18% net</span>
        </div>
        <p className="ledger-num text-4xl font-bold">₦482,300</p>
        <p className="text-sm opacity-60 mt-1">Net income after expenses</p>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[{ l: 'Ingredients', v: 42 }, { l: 'Rent', v: 18 }, { l: 'Logistics', v: 12 }].map((c) => (
            <div key={c.l} className="glass p-3">
              <p className="ledger-num text-lg font-bold" style={{ color: 'var(--pw-emerald-500)' }}>{c.v}%</p>
              <p className="text-[11px] opacity-60 mt-0.5">{c.l}</p>
            </div>
          ))}
        </div>
        <motion.div
          animate={{ y: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-5 -top-5 glass-strong px-3 py-2 flex items-center gap-2"
        >
          <img src="/coin.svg" width={20} height={20} alt="" />
          <span className="text-xs font-semibold">Synced with Ask Penny</span>
        </motion.div>
      </motion.div>
    </section>
  )
}
