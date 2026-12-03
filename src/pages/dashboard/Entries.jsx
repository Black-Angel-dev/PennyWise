import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { X } from 'lucide-react'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import MoneyTracker from '../../components/dashboard/MoneyTracker.jsx'
import { useCategories } from '../../hooks/useCategories.js'

// "Entries" — every expense and income log in one section, as named by your
// evaluators, instead of split across two separately-labelled pages.
export default function Entries() {
  const [searchParams, setSearchParams] = useSearchParams()
  // Lets a category badge elsewhere in the app (a receipt card, the table
  // itself) link straight here pre-filtered — e.g. /entries?type=expense&category=Clothing
  const filterCategory = searchParams.get('category')
  const [tab, setTab] = useState(searchParams.get('type') === 'income' ? 'income' : 'expense')
  const { categories: expenseCategories } = useCategories('expense')
  const { categories: incomeCategories } = useCategories('income')

  useEffect(() => {
    if (searchParams.get('type') === 'income') setTab('income')
  }, [searchParams])

  function clearFilter() {
    const next = new URLSearchParams(searchParams)
    next.delete('category')
    next.delete('type')
    setSearchParams(next)
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="font-[var(--font-display)] text-3xl font-medium">Entries</h1>
          <div className="glass flex p-1 text-xs font-semibold">
            {[{ id: 'expense', label: 'Expenses' }, { id: 'income', label: 'Income' }].map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); clearFilter() }}
                className="px-5 py-2 rounded-[10px] transition-colors"
                style={tab === t.id ? { background: 'var(--pw-emerald-600)', color: 'white' } : {}}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {filterCategory && (
          <button
            onClick={clearFilter}
            className="glass inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full hover:opacity-80"
            style={{ color: 'var(--pw-teal-600)' }}
          >
            Filtered: {filterCategory} <X size={12} />
          </button>
        )}

        {tab === 'expense'
          ? <MoneyTracker table="expenses" categories={expenseCategories} kind="expense" accent="var(--pw-coral-400)" hideTitle filterCategory={filterCategory} onCategoryClick={(c) => setSearchParams({ type: 'expense', category: c })} />
          : <MoneyTracker table="income" categories={incomeCategories} kind="income" accent="var(--pw-emerald-500)" hideTitle filterCategory={filterCategory} onCategoryClick={(c) => setSearchParams({ type: 'income', category: c })} />}
      </div>
    </DashboardLayout>
  )
}
