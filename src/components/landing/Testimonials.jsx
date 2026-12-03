import { motion } from 'framer-motion'
import { Star } from 'lucide-react'

const QUOTES = [
  { n: 'Amara O.', r: 'Bakery owner, Lagos', q: 'I finally know my margin before month-end, not after.' },
  { n: 'Tunde A.', r: 'Boutique, Ibadan', q: 'My two staff log expenses on their own phones now — no more WhatsApp chaos.' },
  { n: 'Blessing E.', r: 'Salon, Ado-Ekiti', q: 'The receipt scanning alone saved me hours every week.' },
]

export default function Testimonials() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-20">
      <p className="text-xs font-semibold uppercase tracking-widest mb-3 text-center" style={{ color: 'var(--pw-emerald-500)' }}>Testimonials</p>
      <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight text-center mb-14">Small businesses, real numbers.</h2>
      <div className="grid md:grid-cols-3 gap-5">
        {QUOTES.map((t, i) => (
          <motion.div key={t.n} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-120px" }} transition={{ delay: i * 0.1 }} className="glass p-6">
            <div className="flex gap-0.5 mb-3">
              {Array.from({ length: 5 }).map((_, s) => <Star key={s} size={13} fill="var(--pw-gold-400)" color="var(--pw-gold-400)" />)}
            </div>
            <p className="text-sm opacity-80 mb-4">"{t.q}"</p>
            <p className="text-sm font-semibold">{t.n}</p>
            <p className="text-xs opacity-50">{t.r}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
