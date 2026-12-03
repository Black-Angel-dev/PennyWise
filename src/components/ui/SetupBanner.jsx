import { AlertTriangle } from 'lucide-react'
import { isSupabaseConfigured } from '../../lib/supabase'

export default function SetupBanner() {
  if (isSupabaseConfigured) return null
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] glass-strong px-4 py-3 flex items-center gap-2.5 text-xs max-w-[92vw]" style={{ borderColor: 'var(--pw-gold-400)' }}>
      <AlertTriangle size={15} style={{ color: 'var(--pw-gold-400)' }} className="shrink-0" />
      <span>Supabase isn't connected yet — copy <code>.env.example</code> to <code>.env</code>, add your project keys, and restart the dev server. The UI works, but sign-in/data won't.</span>
    </div>
  )
}
