import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Plus, Trash2, Pencil, Inbox } from 'lucide-react'
import { useTable } from '../../hooks/useTable.js'
import { useAuth } from '../../hooks/useAuth.jsx'
import { supabase } from '../../lib/supabase'
import { formatNaira } from '../../lib/categories.js'
import StatCard from './StatCard.jsx'
import EmptyState from './EmptyState.jsx'
import EntryModal from './EntryModal.jsx'

export default function MoneyTracker({ table, categories, kind, accent, hideTitle, filterCategory, onCategoryClick }) {
  const { user } = useAuth()
  const { rows, loading, insert, update, remove } = useTable(table)
  const { rows: budgets } = useTable('budgets')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const total = useMemo(() => rows.reduce((s, r) => s + Number(r.amount || 0), 0), [rows])
  const thisMonth = useMemo(() => {
    const now = new Date()
    return rows
      .filter((r) => { const d = new Date(r.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() })
      .reduce((s, r) => s + Number(r.amount || 0), 0)
  }, [rows])
  const topCategory = useMemo(() => {
    const totals = {}
    rows.forEach((r) => { totals[r.category] = (totals[r.category] || 0) + Number(r.amount || 0) })
    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1])
    return sorted[0]?.[0] || '—'
  }, [rows])

  // Fires a real email the moment a budget CROSSES its limit — not every
  // time you add another expense while already over (that would spam).
  // Checks both a category-specific budget and a general "all spending"
  // one (category: null), and now respects each budget's own reset period
  // instead of summing all-time — matching how the Budgets page itself
  // calculates spend.
  function periodStart(period) {
    const d = new Date()
    if (period === 'weekly') { const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day) }
    else if (period === 'monthly') d.setDate(1)
    else if (period === 'quarterly') d.setMonth(Math.floor(d.getMonth() / 3) * 3, 1)
    else if (period === 'yearly') d.setMonth(0, 1)
    d.setHours(0, 0, 0, 0)
    return d
  }

  async function checkOneBudget(budget, values) {
    const start = periodStart(budget.period || 'monthly')
    const inWindow = rows.filter((r) => new Date(r.date) >= start && (budget.category ? r.category === values.category : true))
    const spentBefore = inWindow.reduce((s, r) => s + Number(r.amount), 0)
    const spentAfter = spentBefore + Number(values.amount)
    const limit = Number(budget.limit_amount)
    const justCrossed = spentBefore < limit && spentAfter >= limit
    if (!justCrossed || !user?.email) return

    // toEmail is no longer sent — the function derives it server-side from
    // the caller's own authenticated session, so a stray/forged address in
    // this body can't be used to send mail to someone else.
    supabase.functions.invoke('send-budget-alert', {
      body: {
        businessName: user.user_metadata?.business_name,
        category: budget.category || 'your overall spending',
        spent: spentAfter,
        limit,
      },
    }).catch(() => {
      // Non-blocking — the expense already saved either way; email is a bonus.
    })
  }

  async function maybeSendBudgetAlert(values) {
    if (kind !== 'expense') return
    if (user?.user_metadata?.notify_budget_alerts === false) return
    const categoryBudget = budgets.find((b) => b.category === values.category)
    const generalBudget = budgets.find((b) => !b.category)
    if (categoryBudget) await checkOneBudget(categoryBudget, values)
    if (generalBudget) await checkOneBudget(generalBudget, values)
  }

  async function handleSubmit(values) {
    if (editing) {
      await update(editing.id, values)
    } else {
      await insert(values)
      await maybeSendBudgetAlert(values)
    }
  }

  // Applied on top of `rows` for display only — totals/topCategory above
  // still reflect everything, so the stat cards never lie just because a
  // filter chip happens to be active.
  const displayRows = filterCategory ? rows.filter((r) => r.category === filterCategory) : rows

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        {!hideTitle && <h1 className="font-[var(--font-display)] text-3xl font-medium capitalize">{kind}</h1>}
        <button
          onClick={() => { setEditing(null); setModalOpen(true) }}
          className={`inline-flex items-center gap-2 text-white text-sm font-semibold px-4 py-2.5 rounded-full shadow-lg transition-transform hover:scale-105 ${hideTitle ? 'ml-auto' : ''}`}
          style={{ background: `linear-gradient(135deg, ${accent}, var(--pw-emerald-800))` }}
        >
          <Plus size={16} /> Add {kind}
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label={`Total ${kind}`} value={formatNaira(total)} accent={accent} />
        <StatCard label="This month" value={formatNaira(thisMonth)} />
        <StatCard label="Top category" value={topCategory} />
      </div>

      {loading ? (
        <div className="glass p-12 text-center text-sm opacity-60">Loading…</div>
      ) : displayRows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={filterCategory ? `No ${kind} in ${filterCategory} yet` : `No ${kind} logged yet`}
          description={`Add your first ${kind} entry — it takes about ten seconds.`}
          action={
            <button onClick={() => setModalOpen(true)} className="glass-strong px-5 py-2.5 text-sm font-semibold rounded-full hover:scale-105 transition-transform">
              Add {kind}
            </button>
          }
        />
      ) : (
        <div className="glass-strong overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide" style={{ background: 'var(--glass-border)' }}>
                <th className="px-5 py-3.5 font-semibold opacity-70">Description</th>
                <th className="px-5 py-3.5 font-semibold opacity-70">Category</th>
                <th className="px-5 py-3.5 font-semibold opacity-70">Date</th>
                <th className="px-5 py-3.5 font-semibold opacity-70 text-right">Amount</th>
                <th className="px-5 py-3.5"></th>
              </tr>
            </thead>
            <tbody>
              {displayRows.map((r, i) => (
                <motion.tr
                  key={r.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.02, 0.3) }}
                  className="border-t group transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  style={{ borderColor: 'var(--glass-border)' }}
                >
                  <td className="px-5 py-3.5 font-medium">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span>{r.description}</span>
                      {r.source === 'bank_sync' && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--pw-gold-400)', color: '#0c2018' }}>synced</span>
                      )}
                      {r.source === 'alert_parse' && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--pw-mint-300)', color: '#0c2018' }}>from alert</span>
                      )}
                      {r.source === 'statement_import' && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--pw-mint-200)', color: '#0c2018' }}>statement</span>
                      )}
                      {r.source === 'receipt_scan' && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--pw-teal-300)', color: '#0c2018' }}>receipt</span>
                      )}
                    </div>
                    {(r.counterparty_name || r.reference_id) && (
                      <div className="text-xs opacity-50 font-normal mt-0.5 truncate max-w-[280px]">
                        {r.counterparty_name}{r.counterparty_name && r.reference_id ? ' · ' : ''}{r.reference_id && `Ref: ${r.reference_id}`}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => onCategoryClick?.(r.category)}
                      className="text-xs font-medium px-2.5 py-1 rounded-full hover:opacity-75 transition-opacity cursor-pointer whitespace-nowrap"
                      style={{ background: 'var(--pw-mint-300)', color: '#0c2018' }}
                      title={`Filter by ${r.category}`}
                    >
                      {r.category}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 opacity-60 whitespace-nowrap">{r.date}</td>
                  <td className="px-5 py-3.5 text-right ledger-num font-semibold whitespace-nowrap" style={{ color: kind === 'income' ? 'var(--pw-emerald-600)' : 'inherit' }}>
                    {kind === 'income' ? '+' : ''}{formatNaira(r.amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => { setEditing(r); setModalOpen(true) }} className="p-1.5 opacity-60 hover:opacity-100" title="Edit"><Pencil size={14} /></button>
                      <button
                        onClick={() => { if (confirm(`Delete "${r.description}"? This can't be undone.`)) remove(r.id) }}
                        className="p-1.5 opacity-60 hover:opacity-100"
                        style={{ color: 'var(--pw-coral-400)' }}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EntryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        categories={categories}
        initial={editing}
        kind={kind}
      />
    </div>
  )
}
