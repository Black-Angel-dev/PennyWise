import { useState } from 'react'
import { ClipboardPaste, Check, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../hooks/useAuth.jsx'
import { supabase } from '../../lib/supabase'
import { formatNaira } from '../../lib/categories.js'

const EXAMPLE = 'Paste one alert (e.g. "Debit Alert: NGN 8,500.00 for FLOUR PURCHASE on 12-AUG-2026")\nOR paste a whole statement — copy the text out of the PDF your bank/wallet emailed you and drop it all in here. Works for Opay, PalmPay, Kuda, and banks that only send PDFs, not CSVs.'

export default function ImportAlertPanel() {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null)

  async function handleParse(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setTransactions([])
    setSaved(null)
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('parse-alert', { body: { alertText: text } })
      if (fnErr) throw fnErr
      if (!data.ok) throw new Error(data.error)
      setTransactions(data.transactions || [])
    } catch (err) {
      setError(err.message || 'Could not read that — try pasting more of the text.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveAll() {
    setSaving(true)
    try {
      const expenses = transactions.filter((t) => t.type === 'debit').map((t) => ({
        user_id: user.id, description: t.description, amount: Number(t.amount), category: t.category || 'Other', date: t.date, source: 'alert_parse',
      }))
      const income = transactions.filter((t) => t.type === 'credit').map((t) => ({
        user_id: user.id, description: t.description, amount: Number(t.amount), category: t.category || 'Other', date: t.date, source: 'alert_parse',
      }))
      if (expenses.length) { const { error: e1 } = await supabase.from('expenses').insert(expenses); if (e1) throw e1 }
      if (income.length) { const { error: e2 } = await supabase.from('income').insert(income); if (e2) throw e2 }
      setSaved({ expenses: expenses.length, income: income.length })
      setTransactions([])
      setText('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm opacity-70">
        No bank API, no linking, no verification — paste one alert or a whole statement, and Penny logs every transaction she finds.
      </p>

      <form onSubmit={handleParse} className="glass-strong p-6 space-y-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={EXAMPLE}
          rows={6}
          className="w-full glass px-4 py-3 text-sm bg-transparent outline-none resize-none"
          style={{ borderRadius: 'var(--radius-sm)' }}
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg transition-transform hover:scale-105 disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
        >
          <ClipboardPaste size={16} /> {loading ? 'Reading…' : 'Read it'}
        </button>
        {error && <p className="text-xs" style={{ color: 'var(--pw-coral-400)' }}>{error}</p>}
      </form>

      {transactions.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-strong overflow-hidden">
          <div className="px-5 py-3 text-sm font-semibold border-b flex items-center gap-1.5" style={{ borderColor: 'var(--glass-border)' }}>
            <Sparkles size={14} style={{ color: 'var(--pw-gold-400)' }} /> {transactions.length} transaction{transactions.length > 1 ? 's' : ''} found
          </div>
          <div className="max-h-72 overflow-y-auto">
            {transactions.map((t, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-2.5 text-sm border-b" style={{ borderColor: 'var(--glass-border)' }}>
                <div className="min-w-0">
                  <p className="font-medium truncate">{t.description}</p>
                  <p className="text-xs opacity-50">{t.category} · {t.date}</p>
                </div>
                <p className="ledger-num font-semibold shrink-0 ml-3" style={{ color: t.type === 'credit' ? 'var(--pw-emerald-500)' : 'var(--pw-coral-400)' }}>
                  {t.type === 'credit' ? '+' : '−'}{formatNaira(t.amount)}
                </p>
              </div>
            ))}
          </div>
          <div className="p-4">
            <button
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg transition-transform hover:scale-105 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
            >
              <Check size={15} /> {saving ? 'Saving…' : `Save all ${transactions.length}`}
            </button>
          </div>
        </motion.div>
      )}

      {saved && <p className="text-sm opacity-70">Saved {saved.expenses} expenses and {saved.income} income entries.</p>}
    </div>
  )
}
