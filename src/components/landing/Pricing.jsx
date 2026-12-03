import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'

const PLANS = [
  { name: 'Starter', price: 'Free', d: 'For solo shop owners getting organized.', features: ['Unlimited expense & income logs', 'Basic budgets', 'Ask Penny (10 queries/day)'], cta: 'Start free' },
  { name: 'Growth', price: '₦4,500/mo', d: 'For teams that need one source of truth.', features: ['Everything in Starter', 'Receipt OCR scanning', 'Team accounts + audit trail', 'Cash flow forecasting'], cta: 'Start trial', featured: true },
  { name: 'Multi-branch', price: 'Custom', d: 'For multi-outlet businesses.', features: ['Everything in Growth', 'Consolidated multi-branch view', 'Priority support'], cta: 'Talk to us' },
]

export default function Pricing() {
  return (
    <section id="pricing" className="max-w-6xl mx-auto px-4 py-20">
      <p className="text-xs font-semibold uppercase tracking-widest mb-3 text-center" style={{ color: 'var(--pw-emerald-500)' }}>Pricing</p>
      <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight text-center mb-14">Simple, honest pricing.</h2>
      <div className="grid md:grid-cols-3 gap-6 items-stretch">
        {PLANS.map((p, i) => (
          <motion.div
            key={p.name}
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-120px" }} transition={{ delay: i * 0.1 }}
            className={p.featured ? 'glass-strong p-7 flex flex-col relative border-2' : 'glass p-7 flex flex-col'}
            style={p.featured ? { borderColor: 'var(--pw-emerald-500)' } : {}}
          >
            {p.featured && <span className="absolute -top-3 left-7 text-[11px] font-bold text-white px-3 py-1 rounded-full" style={{ background: 'var(--pw-gold-400)', color: '#0c2018' }}>Most popular</span>}
            <h3 className="font-semibold text-lg">{p.name}</h3>
            <p className="text-2xl font-bold mt-2 mb-1 ledger-num">{p.price}</p>
            <p className="text-sm opacity-60 mb-5">{p.d}</p>
            <ul className="space-y-2 mb-7 flex-1">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm opacity-80">
                  <Check size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--pw-emerald-500)' }} /> {f}
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className={`text-center text-sm font-semibold py-3 rounded-full transition-transform hover:scale-105 ${p.featured ? 'text-white' : 'glass-strong'}`}
              style={p.featured ? { background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' } : {}}
            >
              {p.cta}
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
