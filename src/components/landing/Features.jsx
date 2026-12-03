import { motion } from 'framer-motion'
import { MessageCircleHeart, ScanLine, Wallet, LineChart, ShieldCheck, Bell } from 'lucide-react'

const FEATURES = [
  { icon: Wallet, t: 'Expenses & income', d: 'Log every naira in or out, categorized in seconds, not spreadsheets.' },
  { icon: ScanLine, t: 'Receipt scanning', d: 'Snap a receipt — OCR reads it and Ask Penny sorts it into the right category.' },
  { icon: MessageCircleHeart, t: 'Ask Penny', d: 'A real chat with your books: "how much did I spend on transport in June?"' },
  { icon: LineChart, t: 'Cash flow forecasting', d: 'A simple projection so you know if next month is tight or fine — before it happens.' },
  { icon: Bell, t: 'Budget alerts', d: 'Get warned before you blow through a category ceiling, not after.' },
  { icon: ShieldCheck, t: 'Audit trail', d: 'Every entry logged with who, when — a single source of truth for the whole team.' },
]

export default function Features() {
  return (
    <section id="features" className="max-w-6xl mx-auto px-4 py-20">
      <div className="max-w-xl mb-12">
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--pw-emerald-500)' }}>Features</p>
        <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight">Everything a shop owner actually glances at between customers.</h2>
      </div>
      <div className="grid md:grid-cols-3 gap-5">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.t}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.5, delay: (i % 3) * 0.08 }}
            whileHover={{ y: -4 }}
            className="glass p-6"
          >
            <div className="w-11 h-11 rounded-2xl grid place-items-center mb-4" style={{ background: 'var(--pw-mint-300)' }}>
              <f.icon size={19} color="#0c2018" />
            </div>
            <h3 className="font-semibold mb-1.5">{f.t}</h3>
            <p className="text-sm opacity-70">{f.d}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
