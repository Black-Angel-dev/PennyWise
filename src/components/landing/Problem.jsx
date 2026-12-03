import { motion } from 'framer-motion'

const PAINS = [
  { t: 'Five WhatsApp messages', d: 'Staff logging expenses across chats instead of one source of truth.' },
  { t: 'Month-end surprises', d: "You find out you're short on the 28th, not the 8th." },
  { t: 'The shoebox of receipts', d: 'No structured record when a bank or grant program asks for one.' },
]

export default function Problem() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-20">
      <div className="max-w-xl mb-12">
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--pw-emerald-500)' }}>The problem</p>
        <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight">
          "Where did the money go?" shouldn't need a memory test.
        </h2>
      </div>
      <div className="grid md:grid-cols-3 gap-5">
        {PAINS.map((p, i) => (
          <motion.div
            key={p.t}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="glass p-6"
          >
            <p className="ledger-num text-xs opacity-40 mb-3">0{i + 1}</p>
            <h3 className="font-semibold text-lg mb-2">{p.t}</h3>
            <p className="text-sm opacity-70">{p.d}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
