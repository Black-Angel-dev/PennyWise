import { useState } from 'react'
import { motion } from 'framer-motion'
import { Send, Sparkles } from 'lucide-react'

const DEMO = [
  { from: 'user', text: 'How much did I spend on transport in June?' },
  { from: 'penny', text: '₦38,400 across 14 entries — about 12% of June spend. That\'s ₦6k higher than May.' },
  { from: 'user', text: 'Show me everything over ₦10,000 this week' },
]

export default function AskPenny() {
  const [input, setInput] = useState('')
  return (
    <section id="ask-penny" className="max-w-6xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-10 items-center">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--pw-emerald-500)' }}>AI that acts, not just chats</p>
        <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight mb-5">Meet Ask Penny.</h2>
        <p className="opacity-70 max-w-md mb-6">
          Talk to your books in plain language. Ask Penny filters your real Reports view, flags anomalies
          before you notice them, and turns a scanned receipt into a categorized entry — automatically.
        </p>
        <ul className="space-y-2.5 text-sm">
          {['Natural-language search across every transaction', 'Proactive anomaly alerts ("3x last month\'s average")', 'Receipt OCR → auto-categorized entry'].map((t) => (
            <li key={t} className="flex items-start gap-2.5">
              <Sparkles size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--pw-gold-400)' }} />
              <span className="opacity-80">{t}</span>
            </li>
          ))}
        </ul>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-120px" }} className="glass-strong p-5 flex flex-col h-[420px]">
        <div className="flex items-center gap-2 pb-4 border-b" style={{ borderColor: 'var(--glass-border)' }}>
          <img src="/coin.svg" width={22} height={22} alt="" />
          <span className="font-semibold text-sm">Ask Penny</span>
          <span className="ml-auto text-[11px] px-2 py-0.5 rounded-full" style={{ background: 'var(--pw-mint-300)', color: '#0c2018' }}>online</span>
        </div>
        <div className="flex-1 overflow-y-auto py-4 space-y-3">
          {DEMO.map((m, i) => (
            <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm ${m.from === 'user' ? 'text-white' : 'glass'}`}
                style={m.from === 'user' ? { background: 'var(--pw-emerald-600)' } : {}}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 glass rounded-full px-2 py-1.5 mt-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your spending…"
            className="flex-1 bg-transparent text-sm px-2 outline-none"
          />
          <button className="w-8 h-8 rounded-full grid place-items-center text-white shrink-0" style={{ background: 'var(--pw-emerald-600)' }}>
            <Send size={13} />
          </button>
        </div>
      </motion.div>
    </section>
  )
}
