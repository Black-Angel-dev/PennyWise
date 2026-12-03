import { useState, useMemo } from 'react'
import * as XLSX from 'xlsx'
import { motion } from 'framer-motion'
import { UploadCloud, Check, X, FileSpreadsheet } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.jsx'
import { supabase } from '../../lib/supabase'
import { formatNaira, guessCategoryFromText } from '../../lib/categories.js'

// Common header spellings across Nigerian bank statement exports —
// used to auto-guess column mapping so most files "just work",
// but the person can always override via the dropdowns below.
const GUESSES = {
  date: ['date', 'transaction date', 'value date', 'txn date'],
  description: ['description', 'narration', 'details', 'remarks', 'particulars'],
  debit: ['debit', 'withdrawal', 'debit amount', 'money out'],
  credit: ['credit', 'deposit', 'credit amount', 'money in'],
  amount: ['amount', 'value'],
}

function guessColumn(headers, keys) {
  const lower = headers.map((h) => String(h).toLowerCase().trim())
  for (const key of keys) {
    const idx = lower.indexOf(key)
    if (idx !== -1) return headers[idx]
  }
  return ''
}

export default function ImportStatement() {
  const { user } = useAuth()
  const [headers, setHeaders] = useState([])
  const [rows, setRows] = useState([])
  const [mapping, setMapping] = useState({ date: '', description: '', debit: '', credit: '', amount: '' })
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setResult(null)
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array', cellDates: true })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json(sheet, { defval: '' })
      if (json.length === 0) throw new Error('No rows found in that file.')
      const cols = Object.keys(json[0])
      setHeaders(cols)
      setRows(json)
      setMapping({
        date: guessColumn(cols, GUESSES.date),
        description: guessColumn(cols, GUESSES.description),
        debit: guessColumn(cols, GUESSES.debit),
        credit: guessColumn(cols, GUESSES.credit),
        amount: guessColumn(cols, GUESSES.amount),
      })
    } catch (err) {
      setError(err.message || 'Could not read that file — make sure it\'s a CSV or Excel export from your bank.')
    }
  }

  const parsedTransactions = useMemo(() => {
    if (!rows.length || !mapping.date || !mapping.description) return []
    return rows.map((r) => {
      let amount = 0
      let type = 'debit'
      if (mapping.debit && mapping.credit) {
        const d = Number(String(r[mapping.debit] ?? '').replace(/,/g, '')) || 0
        const c = Number(String(r[mapping.credit] ?? '').replace(/,/g, '')) || 0
        if (c > 0) { amount = c; type = 'credit' } else { amount = d; type = 'debit' }
      } else if (mapping.amount) {
        const raw = Number(String(r[mapping.amount] ?? '').replace(/,/g, '')) || 0
        amount = Math.abs(raw)
        type = raw >= 0 ? 'credit' : 'debit'
      }
      const rawDate = r[mapping.date]
      const date = rawDate instanceof Date
        ? rawDate.toISOString().slice(0, 10)
        : new Date(rawDate).toString() !== 'Invalid Date'
          ? new Date(rawDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10)
      const description = String(r[mapping.description] ?? 'Statement transaction')
      return { description, amount, type, date, category: guessCategoryFromText(description, type === 'credit') }
    }).filter((t) => t.amount > 0)
  }, [rows, mapping])

  async function handleImport() {
    if (!parsedTransactions.length) return
    setSaving(true)
    setError('')
    try {
      const expenses = parsedTransactions.filter((t) => t.type === 'debit').map((t) => ({
        user_id: user.id, description: t.description, amount: t.amount, category: t.category, date: t.date, source: 'statement_import',
      }))
      const income = parsedTransactions.filter((t) => t.type === 'credit').map((t) => ({
        user_id: user.id, description: t.description, amount: t.amount, category: t.category, date: t.date, source: 'statement_import',
      }))
      if (expenses.length) {
        const { error: e1 } = await supabase.from('expenses').insert(expenses)
        if (e1) throw e1
      }
      if (income.length) {
        const { error: e2 } = await supabase.from('income').insert(income)
        if (e2) throw e2
      }
      setResult({ expenses: expenses.length, income: income.length })
      setRows([])
      setHeaders([])
    } catch (err) {
      setError(err.message || 'Import failed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="space-y-5 max-w-3xl">
        <p className="text-sm opacity-70">
          Works with any bank, any country — download your statement as CSV or Excel from your banking app,
          upload it here. No API, no linking, no verification.
        </p>

        {!rows.length ? (
          <label className="glass-strong flex flex-col items-center justify-center gap-3 p-10 cursor-pointer hover:scale-[1.005] transition-transform">
            <UploadCloud size={26} style={{ color: 'var(--pw-emerald-500)' }} />
            <p className="text-sm font-medium">Upload statement (.csv or .xlsx)</p>
            <p className="text-xs opacity-50">Your bank's app → Statements → Download → CSV or Excel</p>
            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFile} className="hidden" />
          </label>
        ) : (
          <>
            <div className="glass-strong p-6 space-y-4">
              <p className="text-sm font-semibold flex items-center gap-2"><FileSpreadsheet size={16} /> Match your columns</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {['date', 'description', 'amount', 'debit', 'credit'].map((field) => (
                  <div key={field}>
                    <label className="text-xs opacity-60 capitalize block mb-1">{field} column {field === 'amount' && '(if single column)'} {['debit', 'credit'].includes(field) && '(if separate columns)'}</label>
                    <select
                      value={mapping[field]}
                      onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                      className="w-full glass px-3 py-2 text-sm bg-transparent outline-none"
                      style={{ borderRadius: 'var(--radius-sm)' }}
                    >
                      <option value="">— none —</option>
                      {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                ))}
              </div>
              <p className="text-xs opacity-50">Use either "Amount" (one column, negative = expense) OR "Debit" + "Credit" (two columns) — whichever matches your bank's export.</p>
            </div>

            {parsedTransactions.length > 0 && (
              <div className="glass-strong overflow-hidden">
                <div className="px-5 py-3 text-sm font-semibold border-b" style={{ borderColor: 'var(--glass-border)' }}>
                  {parsedTransactions.length} transactions found — preview
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {parsedTransactions.slice(0, 50).map((t, i) => (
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
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleImport}
                disabled={saving || !parsedTransactions.length}
                className="inline-flex items-center gap-2 text-white text-sm font-semibold px-6 py-3 rounded-full shadow-lg transition-transform hover:scale-105 disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
              >
                <Check size={16} /> {saving ? 'Importing…' : `Import ${parsedTransactions.length} transactions`}
              </button>
              <button onClick={() => { setRows([]); setHeaders([]) }} className="inline-flex items-center gap-2 glass-strong text-sm font-semibold px-5 py-3 rounded-full">
                <X size={15} /> Cancel
              </button>
            </div>
          </>
        )}

        {error && <p className="text-sm" style={{ color: 'var(--pw-coral-400)' }}>{error}</p>}

        {result && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass p-5 flex items-center gap-3">
            <Check size={18} style={{ color: 'var(--pw-emerald-500)' }} />
            <p className="text-sm">Imported {result.expenses} expenses and {result.income} income entries. Check your Overview.</p>
          </motion.div>
        )}
      </div>
    </>
  )
}
