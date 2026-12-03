import { useState } from 'react'
import { Link2, Landmark, ShieldCheck, Check, RefreshCw } from 'lucide-react'
import { motion } from 'framer-motion'
import EmptyState from '../../components/dashboard/EmptyState.jsx'
import { openBankLink, isBankLinkConfigured } from '../../lib/bankLink.js'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useTable } from '../../hooks/useTable.js'
import { formatNaira } from '../../lib/categories.js'
import { supabase } from '../../lib/supabase'

export default function ConnectBank() {
  const { user } = useAuth()
  const { rows: linkedAccounts, insert: insertLinkedAccount, refresh: refreshAccounts } = useTable('linked_accounts')
  const { rows: expenses } = useTable('expenses')
  const { rows: income } = useTable('income')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Transactions the webhook has synced in (tagged source: 'bank_sync')
  const syncedEntries = [...expenses, ...income]
    .filter((r) => r.source === 'bank_sync')
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8)

  async function handleConnect() {
    setError('')
    setBusy(true)
    try {
      await openBankLink({
        onSuccess: async (result) => {
          try {
            // Persist the link so the stitch-webhook Edge Function knows which
            // PennyWise user a future transaction event belongs to.
            await insertLinkedAccount({
              provider: 'stitch',
              external_account_id: result?.account?.id || result?.accountId || `demo-${Date.now()}`,
              institution_name: result?.institution?.name || 'Connected bank',
              status: 'active',
            })
          } finally {
            setBusy(false)
          }
        },
        onExit: () => setBusy(false),
      })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <>
      <div className="space-y-5 max-w-2xl">
        <p className="text-sm opacity-70">
          Link a real account and transactions sync in on their own — no manual typing.
          Powered by Stitch (Sandbox now, verified business later).
        </p>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-strong p-8 text-center">
          <div className="w-14 h-14 rounded-2xl grid place-items-center mx-auto mb-5" style={{ background: 'var(--pw-mint-300)' }}>
            <Landmark size={24} color="#0c2018" />
          </div>

          {linkedAccounts.length > 0 ? (
            <>
              <p className="font-semibold text-lg flex items-center justify-center gap-2 mb-1">
                <Check size={18} style={{ color: 'var(--pw-emerald-500)' }} /> {linkedAccounts[0].institution_name} connected
              </p>
              <p className="text-sm opacity-60 mb-4">New transactions land in Expenses/Income automatically, tagged "bank sync".</p>
              <button onClick={refreshAccounts} className="inline-flex items-center gap-1.5 text-xs font-medium opacity-60 hover:opacity-100">
                <RefreshCw size={12} /> Refresh status
              </button>
            </>
          ) : (
            <>
              <p className="font-semibold text-lg mb-2">No bank connected yet</p>
              <p className="text-sm opacity-60 mb-6 max-w-sm mx-auto">
                Securely link your business account. PennyWise never sees or stores your banking password.
              </p>
              <button
                onClick={handleConnect}
                disabled={busy || !isBankLinkConfigured}
                className="inline-flex items-center gap-2 text-white text-sm font-semibold px-6 py-3 rounded-full shadow-lg transition-transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                style={{ background: 'linear-gradient(135deg, var(--pw-emerald-500), var(--pw-emerald-800))' }}
              >
                <Link2 size={16} /> {busy ? 'Opening…' : isBankLinkConfigured ? 'Connect your bank' : 'Coming soon'}
              </button>
              {!isBankLinkConfigured && (
                <p className="text-xs mt-4 opacity-50">
                  Not available yet — this will turn on once bank verification is complete. Use Import statement or Import alert in the meantime.
                </p>
              )}
              {error && <p className="text-xs mt-4" style={{ color: 'var(--pw-coral-400)' }}>{error}</p>}
            </>
          )}
        </motion.div>

        <div>
          <p className="text-sm font-semibold mb-3">Recently synced from your bank</p>
          {syncedEntries.length === 0 ? (
            <EmptyState icon={RefreshCw} title="Nothing synced yet" description="Once an account is linked and the webhook is deployed, transactions show up here automatically." />
          ) : (
            <div className="glass-strong divide-y" style={{ borderColor: 'var(--glass-border)' }}>
              {syncedEntries.map((r) => (
                <div key={r.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <div>
                    <p className="font-medium">{r.description}</p>
                    <p className="text-xs opacity-50">{r.category} · {r.date}</p>
                  </div>
                  <p className="ledger-num font-semibold">{formatNaira(r.amount)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass p-5 flex items-start gap-3">
          <ShieldCheck size={18} className="mt-0.5 shrink-0" style={{ color: 'var(--pw-emerald-500)' }} />
          <p className="text-sm opacity-70">
            To activate the sync: deploy <code>supabase/functions/stitch-webhook</code>, then paste its URL into
            Stitch → Webhooks in your dashboard. Full steps are in the README.
          </p>
        </div>
      </div>
    </>
  )
}
