import { useMemo } from 'react'
import { useTable } from './useTable.js'

// A "contact" here is anyone whose name has shown up as a counterparty on a
// transaction (from a scanned receipt or typed in manually), merged with
// any phone/email/notes you've saved for that name in the contacts table.
// Matching is by exact name (case-insensitive) rather than a foreign key on
// every transaction — this way every receipt already scanned, past or
// future, shows up under the right person automatically.
export function useContacts() {
  const { rows: contactRows, insert, update, remove, loading: contactsLoading } = useTable('contacts')
  const { rows: expenses, loading: expLoading } = useTable('expenses')
  const { rows: income, loading: incLoading } = useTable('income')

  const contacts = useMemo(() => {
    const byKey = new Map()

    const key = (name) => name.trim().toLowerCase()

    // Seed with everyone who has a saved contact card, even with zero transactions.
    contactRows.forEach((c) => {
      byKey.set(key(c.name), {
        name: c.name,
        phone: c.phone || '',
        email: c.email || '',
        notes: c.notes || '',
        contactId: c.id,
        transactions: [],
        totalExpense: 0,
        totalIncome: 0,
      })
    })

    function fold(rows, kind) {
      rows.forEach((r) => {
        if (!r.counterparty_name || !r.counterparty_name.trim()) return
        const k = key(r.counterparty_name)
        if (!byKey.has(k)) {
          byKey.set(k, { name: r.counterparty_name, phone: '', email: '', notes: '', contactId: null, transactions: [], totalExpense: 0, totalIncome: 0 })
        }
        const entry = byKey.get(k)
        entry.transactions.push({ ...r, kind })
        if (kind === 'expense') entry.totalExpense += Number(r.amount || 0)
        else entry.totalIncome += Number(r.amount || 0)
      })
    }
    fold(expenses, 'expense')
    fold(income, 'income')

    return Array.from(byKey.values())
      .map((c) => ({ ...c, transactions: c.transactions.sort((a, b) => new Date(b.date) - new Date(a.date)) }))
      .sort((a, b) => (b.totalExpense + b.totalIncome) - (a.totalExpense + a.totalIncome))
  }, [contactRows, expenses, income])

  // Upsert-by-name: if a contact card with this name already exists, update
  // it; otherwise create one. Lets you save a phone/note for someone who
  // already has transactions without creating a duplicate entry.
  async function saveContact(name, fields) {
    const existing = contactRows.find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase())
    if (existing) return update(existing.id, fields)
    return insert({ name: name.trim(), ...fields })
  }

  return {
    contacts,
    saveContact,
    removeContact: remove,
    loading: contactsLoading || expLoading || incLoading,
  }
}
