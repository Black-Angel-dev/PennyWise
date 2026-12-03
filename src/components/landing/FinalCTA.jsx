import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import Logo from '../ui/Logo.jsx'

export default function FinalCTA() {
  return (
    <>
      <section className="max-w-5xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: "-120px" }}
          className="glass-strong p-12 text-center relative overflow-hidden"
        >
          <motion.img
            src="/coin.svg" width={44} height={44} alt=""
            animate={{ rotateY: [0, 360] }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            className="mx-auto mb-6"
          />
          <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight mb-4">Start today. Know by tonight.</h2>
          <p className="opacity-70 max-w-md mx-auto mb-8">No card required. Import your first week of expenses in under five minutes.</p>
          <Link to="/register" className="inline-block text-white px-8 py-3.5 rounded-full font-semibold shadow-xl transition-transform hover:scale-105"
            style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}>
            Create free account
          </Link>
        </motion.div>
      </section>
      <footer className="max-w-6xl mx-auto px-4 py-10 border-t" style={{ borderColor: 'var(--glass-border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Logo size={26} />
          <p className="text-xs opacity-50">© {new Date().getFullYear()} PennyWise. Built for small business.</p>
          <div className="flex gap-5 text-sm opacity-70">
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <Link to="/login">Log in</Link>
          </div>
        </div>
      </footer>
    </>
  )
}
