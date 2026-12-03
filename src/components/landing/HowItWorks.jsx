import { motion } from 'framer-motion'

const STEPS = [
  { n: '01', t: 'Log an expense or income', d: 'Type it, scan a receipt, or ask Penny to do it for you.' },
  { n: '02', t: 'It sorts itself', d: 'Categorized automatically, matched against your budgets in real time.' },
  { n: '03', t: 'See the whole picture', d: 'Cash flow, category breakdowns, and a forecast — always current.' },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="max-w-6xl mx-auto px-4 py-20">
      <p className="text-xs font-semibold uppercase tracking-widest mb-3 text-center" style={{ color: 'var(--pw-emerald-500)' }}>How it works</p>
      <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight text-center mb-14">Three steps. No bookkeeping degree required.</h2>
      <div className="grid md:grid-cols-3 gap-6 relative">
        {STEPS.map((s, i) => (
          <motion.div
            key={s.n}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ delay: i * 0.15, duration: 0.5 }}
            className="glass p-7 relative"
          >
            <span className="font-[var(--font-display)] text-5xl opacity-15">{s.n}</span>
            <h3 className="font-semibold text-lg mt-3 mb-2">{s.t}</h3>
            <p className="text-sm opacity-70">{s.d}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
