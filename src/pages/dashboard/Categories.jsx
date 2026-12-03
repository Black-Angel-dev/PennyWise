import { useState } from 'react'
import { Plus, X, Tag } from 'lucide-react'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import { useCategories } from '../../hooks/useCategories.js'

export default function Categories() {
  const [tab, setTab] = useState('expense')
  const { categories, customCategories, addCategory, removeCategory } = useCategories(tab)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  async function handleAdd(e) {
    e.preventDefault()
    if (!name.trim()) return
    setError('')
    try {
      await addCategory(name)
      setName('')
    } catch (err) {
      setError(err.message || "Couldn't save that — check Supabase is connected.")
    }
  }

  const defaults = categories.filter((c) => !customCategories.some((cc) => cc.name === c))

  return (
    <DashboardLayout>
      <div className="space-y-5 max-w-2xl">
        <h1 className="font-[var(--font-display)] text-3xl font-medium">Categories</h1>
        <p className="text-sm opacity-70 -mt-2">How every expense and income entry gets sorted — in Overview, Budgets, and Reports.</p>

        <div className="glass flex p-1 w-fit text-sm font-semibold">
          {['expense', 'income'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className="px-5 py-2 rounded-[10px] capitalize transition-colors" style={tab === t ? { background: 'var(--pw-emerald-600)', color: 'white' } : {}}>
              {t}
            </button>
          ))}
        </div>

        <div className="glass-strong p-6">
          <p className="text-xs font-semibold uppercase tracking-widest mb-3 opacity-60">Built in — always available</p>
          <div className="flex flex-wrap gap-2 mb-6">
            {defaults.map((c) => (
              <span key={c} className="text-xs px-3 py-1.5 rounded-full" style={{ background: 'var(--pw-mint-300)', color: '#0c2018' }}>{c}</span>
            ))}
          </div>

          <p className="text-xs font-semibold uppercase tracking-widest mb-3 opacity-60">Yours — add or remove anytime</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {customCategories.map((c) => (
              <span key={c.id} className="text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5" style={{ background: 'var(--pw-gold-400)', color: '#0c2018' }}>
                {c.name}
                <button onClick={() => removeCategory(c.id)} className="opacity-60 hover:opacity-100"><X size={11} /></button>
              </span>
            ))}
            {customCategories.length === 0 && <span className="text-xs opacity-40">No custom {tab} categories yet</span>}
          </div>

          <form onSubmit={handleAdd} className="flex gap-2 max-w-sm">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`New ${tab} category`} className="flex-1 glass px-4 py-2.5 text-sm bg-transparent outline-none" style={{ borderRadius: 'var(--radius-sm)' }} />
            <button type="submit" className="glass-strong px-4 py-2.5 text-sm font-semibold flex items-center gap-1.5"><Plus size={15} /> Add</button>
          </form>
          {error && <p className="text-xs mt-2" style={{ color: 'var(--pw-coral-400)' }}>{error}</p>}
        </div>
      </div>
    </DashboardLayout>
  )
}
