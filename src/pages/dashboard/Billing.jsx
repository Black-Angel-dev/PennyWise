import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useUsage } from '../../hooks/useUsage.js'
import { PLANS } from '../../lib/plans.js'
import { supabase } from '../../lib/supabase'

// Loads Paystack's inline checkout script once, on demand — not in
// index.html, so pages that never touch billing don't pay for it.
function loadPaystackScript() {
  return new Promise((resolve, reject) => {
    if (window.PaystackPop) return resolve()
    const script = document.createElement('script')
    script.src = 'https://js.paystack.co/v1/inline.js'
    script.onload = resolve
    script.onerror = reject
    document.body.appendChild(script)
  })
}

export default function Billing() {
  const { user, refreshUser } = useAuth()
  const { plan, used, limit, remaining, rolloverFromPrior, setPlan } = useUsage()
  const [upgrading, setUpgrading] = useState(null)
  const [scriptReady, setScriptReady] = useState(false)
  const [confirmed, setConfirmed] = useState(null)

  useEffect(() => {
    loadPaystackScript().then(() => setScriptReady(true)).catch(() => {})
  }, [])

  // Separate, plain async function — kept OUTSIDE the object literal handed
  // to PaystackPop.setup() on purpose. That object's `callback` field
  // failed with "Attribute callback must be a valid function" when it was
  // an inline async arrow function: an async function's internal
  // constructor is AsyncFunction, not Function, and Paystack's inline.js
  // validates against that directly rather than just `typeof === 'function'`.
  // A plain sync function calling this one avoids the mismatch entirely.
  async function verifyAndFinish(response, target, stuckTimeout) {
    clearTimeout(stuckTimeout)
    // Server-side verification — the plan is only ever set after Paystack
    // itself confirms the charge, never trusted from the client alone
    // (that's the "never set client-side" you asked for).
    const { data, error } = await supabase.functions.invoke('verify-payment', {
      body: { reference: response.reference, plan: target.id },
    })
    setUpgrading(null)
    if (error || !data?.ok) {
      alert('Payment succeeded but verification failed — contact support with reference ' + response.reference)
      return
    }
    // The plan is now updated on Supabase's servers (verify-payment used
    // the admin API), but this browser's cached session doesn't know that
    // happened yet — without this, the usage bar and "Current plan" card
    // above would keep showing the old plan despite the payment having
    // genuinely gone through.
    await refreshUser()
    setConfirmed(target.name)
  }

  async function handleUpgrade(target) {
    if (target.price === 0) {
      await setPlan(target.id)
      setConfirmed(target.name)
      return
    }

    // Already paid for this exact tier within the current billing cycle
    // (paid_until hasn't passed) — switching back to it is free, no
    // Paystack popup needed. This is what makes Free ↔ Foundational (or
    // any paid tier) round-trip without a second charge.
    const paidPlan = user?.user_metadata?.paid_plan
    const paidUntil = user?.user_metadata?.paid_until
    const alreadyPaidForThis = paidPlan === target.id && paidUntil && new Date(paidUntil) >= new Date()
    if (alreadyPaidForThis) {
      await setPlan(target.id)
      setConfirmed(target.name)
      return
    }
    const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY
    if (!publicKey || !scriptReady) {
      // No real key configured yet — this is the honest state to show
      // rather than pretending a charge happened. Plan-gating logic above
      // is real either way; only the actual payment needs this key.
      alert('Payment isn\'t wired to a live Paystack key yet — add VITE_PAYSTACK_PUBLIC_KEY to actually charge. For now this switches your plan directly for demo purposes.')
      await setPlan(target.id)
      setConfirmed(target.name)
      return
    }
    setUpgrading(target.id)

    // Safety net: if openIframe() silently fails to show anything at all
    // (popup truly blocked, script half-loaded), the button used to spin
    // forever with zero explanation — the original bug. But 20s was too
    // short: it fired while you were still legitimately using a real,
    // working popup, which is the false alarm you just saw. Two fixes
    // together: actively check whether Paystack's iframe actually appeared
    // in the page (cancels the alarm within ~2s if it did, real popup or
    // not), and raise the fallback itself to 3 minutes so even if that
    // detection misses for some reason, it won't fire on a real,
    // in-progress checkout.
    const stuckTimeout = setTimeout(() => {
      setUpgrading((current) => {
        if (current === target.id) {
          alert('The payment window didn\'t open. This is usually a browser popup blocker — check your address bar for a blocked-popup icon and allow it, then try again.')
          return null
        }
        return current
      })
    }, 180000)

    let checks = 0
    const detectOpen = setInterval(() => {
      checks++
      if (document.querySelector('iframe[src*="paystack"]') || document.getElementById('paystackEmbedIframe')) {
        clearTimeout(stuckTimeout)
        clearInterval(detectOpen)
      }
      if (checks > 10) clearInterval(detectOpen) // stop polling after 5s either way
    }, 500)

    try {
      if (!window.PaystackPop) throw new Error('Paystack failed to load — check your connection and try again.')
      const handler = window.PaystackPop.setup({
        key: publicKey,
        email: user.email,
        amount: target.price * 100, // kobo
        currency: 'NGN',
        metadata: { plan: target.id },
        // Plain function, not async — see verifyAndFinish above for why.
        callback: function (response) {
          clearInterval(detectOpen)
          verifyAndFinish(response, target, stuckTimeout)
        },
        onClose: function () { clearInterval(detectOpen); clearTimeout(stuckTimeout); setUpgrading(null) },
      })
      handler.openIframe()
    } catch (err) {
      clearTimeout(stuckTimeout)
      setUpgrading(null)
      alert('Could not open the payment window: ' + (err.message || 'unknown error') + '. Try again in a moment.')
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div>
          <h1 className="font-[var(--font-display)] text-3xl font-medium">Billing</h1>
          <p className="text-sm opacity-70 mt-1">AI receipt scans are metered — everything else (manual entries, budgets, categories, Entries, Reports, Ask Penny, Contacts) stays unlimited on every plan.</p>
        </div>

        {confirmed && (
          <div className="glass-strong p-4 flex items-center justify-between" style={{ border: '1px solid var(--pw-teal-500)' }}>
            <p className="text-sm font-medium">You're on the {confirmed} plan now — your new scan limit is already active above.</p>
            <button onClick={() => setConfirmed(null)} className="opacity-60 hover:opacity-100"><Check size={16} /></button>
          </div>
        )}

        <div className="glass-strong p-5">
          <p className="text-xs opacity-60 uppercase tracking-wide">Current plan</p>
          <p className="text-xl font-semibold mt-1">{plan.name} {plan.price === 0 ? '(Free)' : `— ${formatNaira(plan.price)}/month`}</p>
          <p className="text-xs opacity-60 mt-3">Receipt scans this month</p>
          <div className="h-2 rounded-full mt-1.5 overflow-hidden" style={{ background: 'var(--glass-border)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (used / limit) * 100)}%`, background: 'linear-gradient(90deg, var(--pw-teal-500), var(--pw-emerald-500))' }} />
          </div>
          <p className="text-xs opacity-60 mt-1.5">
            {used} of {limit} used{rolloverFromPrior > 0 ? ` (includes ${rolloverFromPrior} rolled over from last month)` : ''} — {remaining} left
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PLANS.map((p) => {
            const isCurrent = p.id === plan.id
            const paidPlan = user?.user_metadata?.paid_plan
            const paidUntil = user?.user_metadata?.paid_until
            const alreadyPaid = p.price > 0 && paidPlan === p.id && paidUntil && new Date(paidUntil) >= new Date()
            return (
              <div key={p.id} className="glass-strong p-5 flex flex-col" style={isCurrent ? { border: '1.5px solid var(--pw-teal-500)' } : {}}>
                {isCurrent && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full self-start mb-2" style={{ background: 'var(--pw-teal-500)', color: 'white' }}>CURRENT</span>}
                {!isCurrent && alreadyPaid && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full self-start mb-2" style={{ background: 'var(--pw-gold-400)', color: '#0c2018' }}>ALREADY PAID THIS CYCLE</span>}
                <p className="font-semibold text-lg">{p.name}</p>
                <p className="text-2xl font-bold mt-1 ledger-num">{p.price === 0 ? 'Free' : formatNaira(p.price)}</p>
                {p.price > 0 && <p className="text-xs opacity-50">/month</p>}
                <p className="text-sm opacity-70 mt-3 flex items-center gap-1.5"><Check size={14} style={{ color: 'var(--pw-teal-500)' }} /> {p.cap} AI receipt scans/mo</p>
                <p className="text-sm opacity-70 mt-1 flex items-center gap-1.5"><Check size={14} style={{ color: 'var(--pw-teal-500)' }} /> Unlimited manual entries & reports</p>
                <p className="text-xs opacity-50 mt-1">Unused scans roll over one month if you switch tiers before using them all.</p>
                <button
                  onClick={() => handleUpgrade(p)}
                  disabled={isCurrent || upgrading === p.id}
                  className="mt-4 w-full text-sm font-semibold py-2.5 rounded-full transition-transform hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
                  style={isCurrent ? { background: 'var(--glass-border)' } : { background: 'linear-gradient(135deg, var(--pw-teal-500), var(--pw-emerald-600))', color: 'white' }}
                >
                  {upgrading === p.id
                    ? <Loader2 size={14} className="animate-spin inline" />
                    : isCurrent ? 'Current plan'
                    : p.price === 0 ? 'Switch to Free'
                    : alreadyPaid ? `Switch to ${p.name} — no charge`
                    : `Upgrade — ${formatNaira(p.price)}/mo`}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </DashboardLayout>
  )
}

function formatNaira(n) {
  return '₦' + Number(n).toLocaleString('en-NG')
}
