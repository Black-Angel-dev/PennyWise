import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import FormField from '../auth/FormField.jsx'

export default function EntryModal({ open, onClose, onSubmit, categories, initial, kind = 'expense' }) {
  const [form, setForm] = useState({ description: '', amount: '', category: categories[0], date: new Date().toISOString().slice(0, 10), counterparty_name: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (initial) setForm({ description: initial.description, amount: initial.amount, category: initial.category, date: initial.date, counterparty_name: initial.counterparty_name || '' })
    else setForm({ description: '', amount: '', category: categories[0], date: new Date().toISOString().slice(0, 10), counterparty_name: '' })
  }, [initial, open, categories])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSubmit({ ...form, amount: Number(form.amount) })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center p-4"
          style={{ background: 'rgba(6,18,13,0.5)', backdropFilter: 'blur(4px)' }}
          onClick={onClose}
        >
          <motion.form
            initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="glass-strong w-full max-w-md p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-lg">{initial ? 'Edit' : 'Add'} {kind}</h3>
              <button type="button" onClick={onClose} className="opacity-60 hover:opacity-100"><X size={18} /></button>
            </div>
            <div className="space-y-3.5">
              <FormField placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
              <FormField type="number" step="0.01" placeholder="Amount (₦)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              <div className="glass px-4 py-3" style={{ borderRadius: 'var(--radius-sm)' }}>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full bg-transparent text-sm outline-none"
                >
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <FormField type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              <FormField placeholder="Who's this with? (optional)" value={form.counterparty_name} onChange={(e) => setForm({ ...form, counterparty_name: e.target.value })} />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full mt-5 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
            >
              {saving ? 'Saving…' : initial ? 'Save changes' : `Add ${kind}`}
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
