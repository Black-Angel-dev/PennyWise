import { useMemo, useState } from 'react'
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { Wallet, TrendingUp, PiggyBank, AlertTriangle } from 'lucide-react'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import StatCard from '../../components/dashboard/StatCard.jsx'
import { useTable } from '../../hooks/useTable.js'
import { formatNaira } from '../../lib/categories.js'

const PIE_COLORS = ['#159463', '#8fe9c4', '#d4af6a', '#0b3d2c', '#f2836b', '#c3f5df']
const PERIODS = [
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'This year' },
  { id: 'all', label: 'All time' },
]

function inPeriod(dateStr, period) {
  if (period === 'all') return true
  const d = new Date(dateStr)
  const now = new Date()
  if (period === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  if (period === 'year') return d.getFullYear() === now.getFullYear()
  return true
}

export default function Overview() {
  const [period, setPeriod] = useState('month')
  const { rows: allExpenses, loading: eLoading } = useTable('expenses')
  const { rows: allIncome, loading: iLoading } = useTable('income')
  const { rows: budgets } = useTable('budgets')

  const expenses = useMemo(() => allExpenses.filter((r) => inPeriod(r.date, period)), [allExpenses, period])
  const income = useMemo(() => allIncome.filter((r) => inPeriod(r.date, period)), [allIncome, period])

  const totalExpenses = useMemo(() => expenses.reduce((s, r) => s + Number(r.amount || 0), 0), [expenses])
  const totalIncome = useMemo(() => income.reduce((s, r) => s + Number(r.amount || 0), 0), [income])
  const net = totalIncome - totalExpenses

  const categoryData = useMemo(() => {
    const totals = {}
    expenses.forEach((r) => { totals[r.category] = (totals[r.category] || 0) + Number(r.amount || 0) })
    return Object.entries(totals).map(([name, value]) => ({ name, value }))
  }, [expenses])

  const trend = useMemo(() => {
    const days = {}
    ;[...expenses, ...income].forEach((r) => {
      const key = r.date
      days[key] = days[key] || { d: key, in: 0, out: 0 }
    })
    expenses.forEach((r) => { if (days[r.date]) days[r.date].out += Number(r.amount || 0) })
    income.forEach((r) => { if (days[r.date]) days[r.date].in += Number(r.amount || 0) })
    return Object.values(days).sort((a, b) => new Date(a.d) - new Date(b.d)).slice(-14)
      .map((d) => ({ ...d, net: d.in - d.out }))
  }, [expenses, income])

  const overBudget = useMemo(() => budgets.filter((b) => {
    const spent = expenses.filter((e) => e.category === b.category).reduce((s, e) => s + Number(e.amount), 0)
    return spent > Number(b.limit_amount)
  }), [budgets, expenses])

  // Burn rate & runway — average monthly spend, and how many months current
  // net cash lasts at that rate. A quick financial-health signal, not just
  // a list of past numbers.
  const burnRate = useMemo(() => {
    if (allExpenses.length === 0) return null
    const monthTotals = {}
    allExpenses.forEach((e) => {
      const key = e.date?.slice(0, 7) // YYYY-MM
      if (!key) return
      monthTotals[key] = (monthTotals[key] || 0) + Number(e.amount || 0)
    })
    const months = Object.values(monthTotals)
    if (months.length === 0) return null
    const avgMonthly = months.reduce((s, v) => s + v, 0) / months.length
    const allNet = allIncome.reduce((s, r) => s + Number(r.amount || 0), 0) - allExpenses.reduce((s, r) => s + Number(r.amount || 0), 0)
    const runwayMonths = avgMonthly > 0 ? allNet / avgMonthly : null
    return { avgMonthly, runwayMonths }
  }, [allExpenses, allIncome])

  const loading = eLoading || iLoading

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="font-[var(--font-display)] text-3xl font-medium">Overview</h1>
          <div className="glass flex p-1 text-xs font-semibold">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className="px-4 py-2 rounded-[10px] transition-colors"
                style={period === p.id ? { background: 'var(--pw-emerald-600)', color: 'white' } : {}}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {overBudget.length > 0 && (
          <div className="glass p-4 flex items-center gap-3" style={{ borderColor: 'var(--pw-coral-400)' }}>
            <AlertTriangle size={18} style={{ color: 'var(--pw-coral-400)' }} />
            <p className="text-sm">
              You're over budget on <strong>{overBudget.map((b) => b.category).join(', ')}</strong> this period.
            </p>
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          <StatCard label="Net income" value={formatNaira(net)} sub="Income − expenses" accent={net >= 0 ? 'var(--pw-emerald-500)' : 'var(--pw-coral-400)'} />
          <StatCard label="Total income" value={formatNaira(totalIncome)} accent="var(--pw-emerald-500)" />
          <StatCard label="Total expenses" value={formatNaira(totalExpenses)} accent="var(--pw-coral-400)" />
        </div>

        {burnRate?.runwayMonths != null && (
          <div className="glass-strong p-5 flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs opacity-60 mb-1">Estimated runway</p>
              <p className="ledger-num text-2xl font-bold" style={{ color: burnRate.runwayMonths < 2 ? 'var(--pw-coral-400)' : 'var(--pw-emerald-500)' }}>
                {burnRate.runwayMonths < 0 ? '0' : burnRate.runwayMonths.toFixed(1)} months
              </p>
              <p className="text-xs opacity-50 mt-1">At your average burn of {formatNaira(burnRate.avgMonthly)}/month</p>
            </div>
            {burnRate.runwayMonths < 2 && (
              <span className="text-xs px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5" style={{ background: 'var(--pw-coral-400)', color: 'white' }}>
                <AlertTriangle size={12} /> Tight — plan ahead
              </span>
            )}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="glass-strong p-6 lg:col-span-2">
            <p className="text-sm font-semibold mb-4">Cash flow — last 14 entries</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="net" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#159463" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#159463" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="d" tick={{ fontSize: 10, opacity: 0.5 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} formatter={(v) => formatNaira(v)} />
                  <Area type="monotone" dataKey="net" stroke="#159463" strokeWidth={2.5} fill="url(#net)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="glass-strong p-6">
            <p className="text-sm font-semibold mb-4">Spend by category</p>
            {categoryData.length === 0 ? (
              <p className="text-sm opacity-50 py-10 text-center">No expenses yet</p>
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={3}>
                      {categoryData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatNaira(v)} contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-2">
              {categoryData.map((c, i) => (
                <span key={c.name} className="text-[11px] flex items-center gap-1.5 opacity-70">
                  <span className="w-2 h-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} /> {c.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {loading && <p className="text-xs opacity-50">Loading your numbers…</p>}
      </div>
    </DashboardLayout>
  )
}
