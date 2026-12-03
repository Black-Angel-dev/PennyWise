import { useState } from 'react'
import { FileUp, ClipboardPaste, Receipt as ReceiptIcon, Link2 } from 'lucide-react'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import ImportStatementPanel from './ImportStatement.jsx'
import ImportAlertPanel from './ImportAlert.jsx'
import ReceiptsPanel from './Receipts.jsx'
import ConnectBankPanel from './ConnectBank.jsx'

const TABS = [
  { id: 'statement', label: 'Statement (CSV/Excel)', icon: FileUp },
  { id: 'alert', label: 'Alert or Email', icon: ClipboardPaste },
  { id: 'receipt', label: 'Receipt scan', icon: ReceiptIcon },
  { id: 'bank', label: 'Connect bank', icon: Link2 },
]

// One "Import" section covering every way to get transactions in without
// typing them by hand — kept as one page so the sidebar doesn't balloon
// into a dozen near-identical entries.
export default function Import() {
  const [tab, setTab] = useState('statement')

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <h1 className="font-[var(--font-display)] text-3xl font-medium">Import</h1>

        <div className="glass flex p-1 text-xs font-semibold flex-wrap gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="px-4 py-2 rounded-[10px] transition-colors flex items-center gap-1.5"
              style={tab === t.id ? { background: 'var(--pw-emerald-600)', color: 'white' } : {}}
            >
              <t.icon size={13} /> {t.label}
            </button>
          ))}
        </div>

        {tab === 'statement' && <ImportStatementPanel />}
        {tab === 'alert' && <ImportAlertPanel />}
        {tab === 'receipt' && <ReceiptsPanel />}
        {tab === 'bank' && <ConnectBankPanel />}
      </div>
    </DashboardLayout>
  )
}
