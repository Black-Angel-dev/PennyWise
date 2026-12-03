import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Moon, Sun, Lock, LogOut, Building2, Tag, Download, Trash2, X, Plus, Camera,
  Bell, HelpCircle, Mail, Pencil, Check,
} from 'lucide-react'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import FormField from '../../components/auth/FormField.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useTheme } from '../../hooks/useTheme.jsx'
import { useCategories } from '../../hooks/useCategories.js'
import { useTable } from '../../hooks/useTable.js'
import { supabase } from '../../lib/supabase'

const INDUSTRIES = ['Retail / shop', 'Food & beverage', 'Salon / beauty', 'Fashion', 'Logistics', 'Services', 'Market stall', 'Other']

export default function Profile() {
  const { user, updatePassword, updateEmail, updateProfile, signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  return (
    <DashboardLayout>
      <div className="space-y-4 max-w-2xl">
        <h1 className="font-[var(--font-display)] text-3xl font-medium">Profile & settings</h1>
        <AccountCard user={user} navigate={navigate} signOut={signOut} updateEmail={updateEmail} />
        <BusinessCard user={user} updateProfile={updateProfile} />
        <AppearanceCard theme={theme} setTheme={setTheme} />
        <CategoriesCard />
        <NotificationsCard user={user} updateProfile={updateProfile} />
        <PasswordCard updatePassword={updatePassword} />
        <DataCard />
        <HelpCard />
        <DangerZone navigate={navigate} signOut={signOut} />
      </div>
    </DashboardLayout>
  )
}

function Section({ icon: Icon, title, children }) {
  return (
    <div className="glass-strong p-5">
      <p className="font-semibold text-sm mb-4 flex items-center gap-2"><Icon size={15} /> {title}</p>
      {children}
    </div>
  )
}

function AccountCard({ user, navigate, signOut, updateEmail }) {
  const [editingEmail, setEditingEmail] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [status, setStatus] = useState({ loading: false, error: '', info: '' })

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  async function handleEmailSubmit(e) {
    e.preventDefault()
    setStatus({ loading: true, error: '', info: '' })
    const { error } = await updateEmail(newEmail)
    if (error) {
      setStatus({ loading: false, error: error.message, info: '' })
      return
    }
    // Supabase doesn't switch the email over immediately — it sends a
    // confirmation link to the new address first (and often the old one
    // too, depending on your project's settings). Nothing changes here
    // until that link is clicked.
    setStatus({ loading: false, error: '', info: 'Check your new inbox to confirm the change.' })
    setEditingEmail(false)
  }

  return (
    <Section icon={Camera} title="Account">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full grid place-items-center text-white text-base font-bold shrink-0 overflow-hidden" style={{ background: 'var(--pw-emerald-600)' }}>
            {user?.user_metadata?.logo_url
              ? <img src={user.user_metadata.logo_url} alt="" className="w-full h-full object-cover" />
              : (user?.user_metadata?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm truncate">{user?.user_metadata?.full_name || 'PennyWise user'}</p>
            {!editingEmail && (
              <button onClick={() => { setEditingEmail(true); setNewEmail(user?.email || ''); setStatus({ loading: false, error: '', info: '' }) }} className="text-xs opacity-60 hover:opacity-100 truncate flex items-center gap-1">
                {user?.email || user?.phone} <Pencil size={10} className="shrink-0" />
              </button>
            )}
          </div>
        </div>
        <button onClick={handleSignOut} className="glass text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shrink-0 hover:scale-105 transition-transform">
          <LogOut size={13} /> Sign out
        </button>
      </div>

      {editingEmail && (
        <form onSubmit={handleEmailSubmit} className="mt-4 pt-4 border-t space-y-2" style={{ borderColor: 'var(--glass-border)' }}>
          <p className="text-xs font-semibold opacity-70 flex items-center gap-1.5"><Mail size={12} /> Change email</p>
          <FormField type="email" placeholder="New email address" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
          <div className="flex gap-2">
            <button type="submit" disabled={status.loading} className="text-white text-xs font-semibold px-4 py-2 rounded-full transition-transform hover:scale-105 disabled:opacity-60 flex items-center gap-1.5" style={{ background: 'var(--pw-emerald-600)' }}>
              <Check size={12} /> {status.loading ? 'Sending…' : 'Send confirmation'}
            </button>
            <button type="button" onClick={() => setEditingEmail(false)} className="glass text-xs font-semibold px-4 py-2 rounded-full">Cancel</button>
          </div>
        </form>
      )}
      {status.error && <p className="text-xs mt-2" style={{ color: 'var(--pw-coral-400)' }}>{status.error}</p>}
      {status.info && <p className="text-xs mt-2 opacity-70">{status.info}</p>}
    </Section>
  )
}

function BusinessCard({ user, updateProfile }) {
  const meta = user?.user_metadata || {}
  const [form, setForm] = useState({
    business_name: meta.business_name || '',
    industry: meta.industry || INDUSTRIES[0],
    registration_number: meta.registration_number || '',
    address: meta.address || '',
    phone: meta.phone || '',
    website: meta.website || '',
    description: meta.description || '',
  })
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function set(field, value) { setForm((f) => ({ ...f, [field]: value })) }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const path = `${user.id}/logo-${Date.now()}-${file.name}`
      const { error: upErr } = await supabase.storage.from('branding').upload(path, file, { upsert: true })
      if (upErr) throw upErr
      const { data: pub } = supabase.storage.from('branding').getPublicUrl(path)
      const { error: profileErr } = await updateProfile({ logo_url: pub.publicUrl })
      if (profileErr) throw profileErr
    } catch (err) {
      // This used to fail silently — the button would just stop spinning
      // with no explanation, which is what made it look "broken" with no
      // way to tell why. Now the actual reason shows up right under it.
      setUploadError(err.message || 'Logo upload failed.')
    } finally {
      setUploading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    await updateProfile(form)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  return (
    <Section icon={Building2} title="Business profile">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl overflow-hidden grid place-items-center shrink-0" style={{ background: 'var(--glass-border)' }}>
            {user?.user_metadata?.logo_url ? <img src={user.user_metadata.logo_url} alt="Logo" className="w-full h-full object-cover" /> : <Building2 size={18} className="opacity-40" />}
          </div>
          <label className="glass text-xs font-medium px-3 py-2 cursor-pointer" style={{ borderRadius: 'var(--radius-sm)' }}>
            {uploading ? 'Uploading…' : 'Upload logo'}
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploading} />
          </label>
        </div>
        {uploadError && <p className="text-xs" style={{ color: 'var(--pw-coral-400)' }}>{uploadError}</p>}

        <FormField placeholder="Business name" value={form.business_name} onChange={(e) => set('business_name', e.target.value)} />

        <div className="glass px-4 py-3" style={{ borderRadius: 'var(--radius-sm)' }}>
          <select value={form.industry} onChange={(e) => set('industry', e.target.value)} className="w-full bg-transparent text-sm outline-none">
            {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField placeholder="CAC / TIN (optional)" value={form.registration_number} onChange={(e) => set('registration_number', e.target.value)} />
          <FormField placeholder="Phone number" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <FormField placeholder="Business address" value={form.address} onChange={(e) => set('address', e.target.value)} />
        <FormField placeholder="Website (optional)" value={form.website} onChange={(e) => set('website', e.target.value)} />
        <textarea
          placeholder="Short description of the business"
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          rows={2}
          className="w-full glass px-4 py-3 text-sm bg-transparent outline-none resize-none"
          style={{ borderRadius: 'var(--radius-sm)' }}
        />

        <div className="glass px-4 py-3 flex items-center justify-between" style={{ borderRadius: 'var(--radius-sm)' }}>
          <span className="text-sm opacity-70">Currency</span>
          <span className="text-sm font-semibold">₦ Nigerian Naira</span>
        </div>

        <button
          onClick={handleSave} disabled={saving}
          className="text-white text-xs font-semibold px-4 py-2 rounded-full transition-transform hover:scale-105 disabled:opacity-60"
          style={{ background: 'var(--pw-emerald-600)' }}
        >
          {saving ? 'Saving…' : saved ? 'Saved ✓' : 'Save business info'}
        </button>
      </div>
    </Section>
  )
}

function AppearanceCard({ theme, setTheme }) {
  return (
    <Section icon={Sun} title="Appearance">
      <div className="flex gap-3">
        <button onClick={() => setTheme('light')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[12px] text-sm font-medium ${theme === 'light' ? 'text-white' : 'glass'}`} style={theme === 'light' ? { background: 'var(--pw-emerald-600)' } : {}}>
          <Sun size={15} /> Light
        </button>
        <button onClick={() => setTheme('dark')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[12px] text-sm font-medium ${theme === 'dark' ? 'text-white' : 'glass'}`} style={theme === 'dark' ? { background: 'var(--pw-emerald-600)' } : {}}>
          <Moon size={15} /> Dark
        </button>
      </div>
    </Section>
  )
}

function CategoriesCard() {
  const [tab, setTab] = useState('expense')
  const { customCategories, addCategory, removeCategory } = useCategories(tab)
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

  return (
    <Section icon={Tag} title="Categories">
      <div className="glass flex p-1 mb-3 text-xs font-semibold w-fit">
        {['expense', 'income'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className="px-4 py-1.5 rounded-[8px] capitalize transition-colors" style={tab === t ? { background: 'var(--pw-emerald-600)', color: 'white' } : {}}>
            {t}
          </button>
        ))}
      </div>
      <p className="text-xs opacity-50 mb-2">Defaults can't be removed — anything you add here can be. Full list lives on the Categories page.</p>
      <div className="flex flex-wrap gap-2 mb-3">
        {customCategories.map((c) => (
          <span key={c.id} className="text-xs glass px-2.5 py-1.5 flex items-center gap-1.5">
            {c.name}
            <button onClick={() => removeCategory(c.id)} className="opacity-50 hover:opacity-100"><X size={11} /></button>
          </span>
        ))}
        {customCategories.length === 0 && <span className="text-xs opacity-40">No custom {tab} categories yet</span>}
      </div>
      <form onSubmit={handleAdd} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`New ${tab} category`} className="flex-1 glass px-3 py-2 text-sm bg-transparent outline-none" style={{ borderRadius: 'var(--radius-sm)' }} />
        <button type="submit" className="glass-strong px-3 py-2 text-sm"><Plus size={14} /></button>
      </form>
      {error && <p className="text-xs mt-2" style={{ color: 'var(--pw-coral-400)' }}>{error}</p>}
    </Section>
  )
}

function NotificationsCard({ user, updateProfile }) {
  const meta = user?.user_metadata || {}
  const [budgetAlerts, setBudgetAlerts] = useState(meta.notify_budget_alerts !== false) // default on
  const [saving, setSaving] = useState(false)

  async function toggle() {
    const next = !budgetAlerts
    setBudgetAlerts(next)
    setSaving(true)
    await updateProfile({ notify_budget_alerts: next })
    setSaving(false)
  }

  return (
    <Section icon={Bell} title="Notifications">
      <div className="flex items-center justify-between">
        <div className="flex items-start gap-2.5 pr-4">
          <Mail size={15} className="mt-0.5 opacity-50 shrink-0" />
          <div>
            <p className="text-sm font-medium">Budget alert emails</p>
            <p className="text-xs opacity-60">Get an email the moment a category goes over its budget.</p>
          </div>
        </div>
        <button
          onClick={toggle}
          disabled={saving}
          className="w-11 h-6 rounded-full relative shrink-0 transition-colors"
          style={{ background: budgetAlerts ? 'var(--pw-emerald-600)' : 'var(--glass-border)' }}
        >
          <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all" style={{ left: budgetAlerts ? '22px' : '2px' }} />
        </button>
      </div>
    </Section>
  )
}

function PasswordCard({ updatePassword }) {
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState({ loading: false, info: '', error: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus({ loading: true, info: '', error: '' })
    const { error } = await updatePassword(password)
    if (error) return setStatus({ loading: false, error: error.message, info: '' })
    setStatus({ loading: false, error: '', info: 'Password updated.' })
    setPassword('')
  }

  return (
    <Section icon={Lock} title="Change password">
      <form onSubmit={handleSubmit} className="space-y-2">
        <FormField type="password" placeholder="New password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" disabled={status.loading} className="text-white text-xs font-semibold px-4 py-2 rounded-full transition-transform hover:scale-105 disabled:opacity-60" style={{ background: 'var(--pw-emerald-600)' }}>
          {status.loading ? 'Updating…' : 'Update password'}
        </button>
        {status.error && <p className="text-xs" style={{ color: 'var(--pw-coral-400)' }}>{status.error}</p>}
        {status.info && <p className="text-xs opacity-70">{status.info}</p>}
      </form>
    </Section>
  )
}

function DataCard() {
  const { rows: expenses, remove: removeExpense } = useTable('expenses')
  const { rows: income, remove: removeIncome } = useTable('income')
  const { rows: budgets } = useTable('budgets')
  const { rows: receipts } = useTable('receipts')
  const [confirming, setConfirming] = useState(false)
  const [clearing, setClearing] = useState(false)

  function handleExport() {
    const payload = { exportedAt: new Date().toISOString(), expenses, income, budgets, receipts }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'pennywise-data-export.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleClearTransactions() {
    setClearing(true)
    for (const e of expenses) await removeExpense(e.id)
    for (const i of income) await removeIncome(i.id)
    setClearing(false)
    setConfirming(false)
  }

  return (
    <Section icon={Download} title="Data & privacy">
      <p className="text-xs opacity-60 mb-3">Everything you've logged — expenses, income, budgets, receipts — in one file.</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={handleExport} className="glass-strong text-xs font-semibold px-4 py-2 rounded-full transition-transform hover:scale-105">
          Export all data (JSON)
        </button>
        {!confirming ? (
          <button onClick={() => setConfirming(true)} className="glass text-xs font-semibold px-4 py-2 rounded-full opacity-80 hover:opacity-100">
            Delete all transactions
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button onClick={handleClearTransactions} disabled={clearing} className="text-xs font-semibold px-4 py-2 rounded-full text-white disabled:opacity-60" style={{ background: 'var(--pw-coral-400)' }}>
              {clearing ? 'Clearing…' : 'Confirm — delete all'}
            </button>
            <button onClick={() => setConfirming(false)} className="glass text-xs font-semibold px-4 py-2 rounded-full">Cancel</button>
          </div>
        )}
      </div>
    </Section>
  )
}

function HelpCard() {
  return (
    <Section icon={HelpCircle} title="Help & support">
      <p className="text-xs opacity-60 mb-3">Something not working, or an idea for what PennyWise should do next?</p>
      <a href="mailto:support@pennywise.app" className="glass-strong text-xs font-semibold px-4 py-2 rounded-full inline-flex items-center gap-1.5 transition-transform hover:scale-105">
        <Mail size={13} /> Contact support
      </a>
    </Section>
  )
}

function DangerZone({ navigate, signOut }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setDeleting(true)
    setError('')
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const { data, error: fnErr } = await supabase.functions.invoke('delete-account', {
        headers: { Authorization: `Bearer ${sessionData.session?.access_token}` },
      })
      if (fnErr || !data?.ok) throw new Error(data?.error || fnErr?.message || 'Could not delete account.')
      await signOut()
      navigate('/')
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <div className="glass-strong p-5" style={{ borderColor: 'var(--pw-coral-400)' }}>
      <p className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--pw-coral-400)' }}><Trash2 size={15} /> Danger zone</p>
      {!confirming ? (
        <button onClick={() => setConfirming(true)} className="text-xs font-semibold px-4 py-2 rounded-full" style={{ background: 'var(--pw-coral-400)', color: 'white' }}>
          Delete account
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-xs opacity-70">This permanently deletes your account and every record in it. There's no undo.</p>
          <div className="flex gap-2">
            <button onClick={handleDelete} disabled={deleting} className="text-xs font-semibold px-4 py-2 rounded-full disabled:opacity-60" style={{ background: 'var(--pw-coral-400)', color: 'white' }}>
              {deleting ? 'Deleting…' : 'Yes, delete everything'}
            </button>
            <button onClick={() => setConfirming(false)} className="glass text-xs font-semibold px-4 py-2 rounded-full">Cancel</button>
          </div>
          {error && <p className="text-xs" style={{ color: 'var(--pw-coral-400)' }}>{error}</p>}
        </div>
      )}
    </div>
  )
}
