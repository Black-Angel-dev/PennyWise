import { useState, useMemo } from 'react'
import { Plus, Trash2, PiggyBank, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import EmptyState from '../../components/dashboard/EmptyState.jsx'
import FormField from '../../components/auth/FormField.jsx'
import { useTable } from '../../hooks/useTable.js'
import { formatNaira } from '../../lib/categories.js'
import { useCategories } from '../../hooks/useCategories.js'

const PERIODS = [
  { id: 'weekly', label: 'Week' },
  { id: 'monthly', label: 'Month' },
  { id: 'quarterly', label: 'Quarter' },
  { id: 'yearly', label: 'Year' },
]

// Budgets are expense-only, on purpose — a "budget" is a spending ceiling;
// income doesn't have a ceiling, it has a target, which is a different
// feature. This mirrors how every reference dashboard you sent handles it.
function periodStart(period, from = new Date()) {
  const d = new Date(from)
  if (period === 'weekly') {
    const day = (d.getDay() + 6) % 7 // Monday = 0
    d.setDate(d.getDate() - day)
  } else if (period === 'monthly') {
    d.setDate(1)
  } else if (period === 'quarterly') {
    d.setMonth(Math.floor(d.getMonth() / 3) * 3, 1)
  } else if (period === 'yearly') {
    d.setMonth(0, 1)
  }
  d.setHours(0, 0, 0, 0)
  return d
}

export default function Budgets() {
  const { categories } = useCategories('expense')
  const { rows: budgets, insert, remove } = useTable('budgets')
  const { rows: expenses } = useTable('expenses')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ category: '', period: 'monthly', limit_amount: '' })
  const [saving, setSaving] = useState(false)

  // The actual fix for "the label says monthly but it never resets": spend
  // is now filtered to the current period's start, not summed all-time.
  const withSpend = useMemo(() => budgets.map((b) => {
    const start = periodStart(b.period || 'monthly')
    const inWindow = expenses.filter((e) => new Date(e.date) >= start && (b.category ? e.category === b.category : true))
    const spent = inWindow.reduce((s, e) => s + Number(e.amount), 0)
    return { ...b, spent, pct: Math.min(100, (spent / Number(b.limit_amount || 1)) * 100), periodStart: start }
  }), [budgets, expenses])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await insert({ category: form.category || null, period: form.period, limit_amount: Number(form.limit_amount) })
      setOpen(false)
      setForm({ category: '', period: 'monthly', limit_amount: '' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="font-[var(--font-display)] text-3xl font-medium">Budgets</h1>
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 text-white text-sm font-semibold px-4 py-2.5 rounded-full shadow-lg transition-transform hover:scale-105"
            style={{ background: 'linear-gradient(135deg, var(--pw-teal-500), var(--pw-emerald-600))' }}
          >
            <Plus size={16} /> Set a budget
          </button>
        </div>

        {withSpend.length === 0 ? (
          <EmptyState icon={PiggyBank} title="No budgets set" description="Set a ceiling — for everything you spend, or per category — and get warned before you blow through it." />
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {withSpend.map((b) => (
              <div key={b.id} className="glass p-5">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-semibold text-sm">{b.category || 'General — all spending'}</p>
                    <p className="text-[11px] opacity-50 capitalize">Resets every {b.period}</p>
                  </div>
                  <button onClick={() => remove(b.id)} className="opacity-40 hover:opacity-100 shrink-0"><Trash2 size={14} /></button>
                </div>
                <p className="ledger-num text-sm opacity-70 mb-3">{formatNaira(b.spent)} of {formatNaira(b.limit_amount)}</p>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--glass-border)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${b.pct}%`, background: b.pct >= 100 ? 'var(--pw-coral-400)' : 'linear-gradient(90deg, var(--pw-teal-500), var(--pw-mint-300))' }}
                  />
                </div>
                {b.pct >= 100 && <p className="text-xs mt-2" style={{ color: 'var(--pw-coral-400)' }}>Over budget this {b.period.replace('ly', '')}</p>}
                {b.pct >= 80 && b.pct < 100 && <p className="text-xs mt-2 opacity-60">Approaching limit</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center p-4"
            style={{ background: 'rgba(6,18,13,0.5)', backdropFilter: 'blur(4px)' }}
            onClick={() => setOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}
              className="glass-strong w-full max-w-sm p-6"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-semibold text-lg">Set a budget</h3>
                <button type="button" onClick={() => setOpen(false)} className="opacity-60 hover:opacity-100"><X size={18} /></button>
              </div>
              <div className="space-y-3.5">
                <div className="glass px-4 py-3" style={{ borderRadius: 'var(--radius-sm)' }}>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full bg-transparent text-sm outline-none">
                    <option value="">General — all spending</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs opacity-60 pl-1">Resets every</label>
                  <div className="glass px-4 py-3 mt-1" style={{ borderRadius: 'var(--radius-sm)' }}>
                    <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="w-full bg-transparent text-sm outline-none">
                      {PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label === 'Week' ? 'Weekly' : p.label === 'Month' ? 'Monthly' : p.label === 'Quarter' ? 'Quarterly' : 'Yearly'}</option>)}
                    </select>
                  </div>
                </div>
                <FormField type="number" placeholder="Limit (₦)" value={form.limit_amount} onChange={(e) => setForm({ ...form, limit_amount: e.target.value })} required />
              </div>
              <button
                type="submit" disabled={saving}
                className="w-full mt-5 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, var(--pw-teal-500), var(--pw-emerald-600))' }}
              >
                {saving ? 'Saving…' : 'Set budget'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
