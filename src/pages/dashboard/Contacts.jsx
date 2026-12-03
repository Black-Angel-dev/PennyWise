import { useState } from 'react'
import { Users, Phone, Mail, StickyNote, Plus, X, Pencil, Trash2, ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import EmptyState from '../../components/dashboard/EmptyState.jsx'
import FormField from '../../components/auth/FormField.jsx'
import { useContacts } from '../../hooks/useContacts.js'
import { formatNaira } from '../../lib/categories.js'

export default function Contacts() {
  const { contacts, saveContact, removeContact, loading } = useContacts()
  const [addOpen, setAddOpen] = useState(false)
  const [expanded, setExpanded] = useState(null)

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-[var(--font-display)] text-3xl font-medium">Contacts</h1>
            <p className="text-sm opacity-70 mt-1">Everyone you've paid or been paid by — pulled automatically from receipts and manual entries, with totals per person.</p>
          </div>
          <button onClick={() => setAddOpen(true)} className="text-white text-sm font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shrink-0 hover:scale-105 transition-transform" style={{ background: 'var(--pw-emerald-600)' }}>
            <Plus size={15} /> Add contact
          </button>
        </div>

        {!loading && contacts.length === 0 ? (
          <EmptyState icon={Users} title="No contacts yet" description="Names from your scanned receipts and manual entries will show up here automatically — or add one yourself." />
        ) : (
          <div className="space-y-3">
            {contacts.map((c) => (
              <ContactCard
                key={c.name}
                contact={c}
                expanded={expanded === c.name}
                onToggle={() => setExpanded(expanded === c.name ? null : c.name)}
                onSave={(fields) => saveContact(c.name, fields)}
                onRemove={c.contactId ? () => removeContact(c.contactId) : null}
              />
            ))}
          </div>
        )}
      </div>

      <AddContactModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={(name, fields) => saveContact(name, fields)} />
    </DashboardLayout>
  )
}

function ContactCard({ contact, expanded, onToggle, onSave, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ phone: contact.phone, email: contact.email, notes: contact.notes })
  const [saving, setSaving] = useState(false)
  const net = contact.totalIncome - contact.totalExpense

  async function handleSave() {
    setSaving(true)
    try {
      await onSave(form)
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="glass-strong p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="font-semibold">{contact.name}</p>
          <div className="flex items-center gap-3 text-xs opacity-60 mt-1 flex-wrap">
            {contact.phone && <span className="flex items-center gap-1"><Phone size={11} /> {contact.phone}</span>}
            {contact.email && <span className="flex items-center gap-1"><Mail size={11} /> {contact.email}</span>}
            {!contact.phone && !contact.email && <span>No contact info saved</span>}
          </div>
          {contact.notes && !editing && (
            <p className="text-xs opacity-60 mt-2 flex items-start gap-1.5"><StickyNote size={12} className="mt-0.5 shrink-0" /> {contact.notes}</p>
          )}
        </div>
        <div className="text-right shrink-0">
          <p className="ledger-num font-semibold text-sm" style={{ color: net >= 0 ? 'var(--pw-emerald-600)' : 'var(--pw-coral-400)' }}>
            {net >= 0 ? '+' : ''}{formatNaira(net)}
          </p>
          <p className="text-[11px] opacity-50">{contact.transactions.length} transaction{contact.transactions.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {editing ? (
        <div className="mt-4 pt-4 border-t space-y-2.5" style={{ borderColor: 'var(--glass-border)' }}>
          <FormField placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <FormField placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <FormField placeholder="Notes (payment terms, what they supply, etc.)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={saving} className="text-white text-xs font-semibold px-4 py-2 rounded-full hover:scale-105 transition-transform disabled:opacity-60" style={{ background: 'var(--pw-emerald-600)' }}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button onClick={() => setEditing(false)} className="glass text-xs font-semibold px-4 py-2 rounded-full">Cancel</button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 mt-3 text-xs">
          <button onClick={() => setEditing(true)} className="opacity-60 hover:opacity-100 flex items-center gap-1"><Pencil size={12} /> Edit info</button>
          {contact.transactions.length > 0 && (
            <button onClick={onToggle} className="opacity-60 hover:opacity-100 flex items-center gap-1">
              <ChevronDown size={12} className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} /> {expanded ? 'Hide' : 'Show'} transactions
            </button>
          )}
          {onRemove && (
            <button onClick={onRemove} className="opacity-60 hover:opacity-100 flex items-center gap-1 ml-auto" style={{ color: 'var(--pw-coral-400)' }}><Trash2 size={12} /> Remove</button>
          )}
        </div>
      )}

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--glass-border)' }}>
              {contact.transactions.map((t) => (
                <div key={`${t.kind}-${t.id}`} className="flex items-center justify-between text-xs">
                  <span className="opacity-70 truncate">{t.description} · {t.date}</span>
                  <span className="ledger-num font-medium shrink-0 ml-2" style={{ color: t.kind === 'income' ? 'var(--pw-emerald-600)' : 'var(--pw-coral-400)' }}>
                    {t.kind === 'income' ? '+' : '-'}{formatNaira(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function AddContactModal({ open, onClose, onSubmit }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', notes: '' })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSubmit(form.name, { phone: form.phone, email: form.email, notes: form.notes })
      setForm({ name: '', phone: '', email: '', notes: '' })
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
              <h3 className="font-semibold text-lg">Add contact</h3>
              <button type="button" onClick={onClose} className="opacity-60 hover:opacity-100"><X size={18} /></button>
            </div>
            <div className="space-y-3.5">
              <FormField placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <FormField placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <FormField placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <FormField placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <button
              type="submit"
              disabled={saving || !form.name.trim()}
              className="w-full mt-5 text-white font-semibold py-3 rounded-[12px] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
            >
              {saving ? 'Saving…' : 'Add contact'}
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
