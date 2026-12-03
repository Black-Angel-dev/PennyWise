// supabase/functions/verify-payment/index.ts
// Confirms a Paystack charge actually succeeded (server-to-server, using the
// secret key) before setting the user's plan — the client callback firing
// is not proof of payment on its own, it just means the popup closed.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

// Kept in sync with src/lib/plans.js by hand — Deno edge functions can't
// import frontend source directly, so this is the one duplication in the
// whole billing feature, and it's exactly where duplication is safest:
// server-side price truth for verifying a charge.
const PLAN_PRICES = { free: 0, starter: 2000, growth: 3200, foundational: 4500, pro: 7000, premium: 15000 }

function endOfMonth() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace('Bearer ', '')
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token)
    if (userErr || !userData?.user) throw new Error('Not authenticated')

    const { reference, plan } = await req.json()
    if (!reference) throw new Error('Missing payment reference')
    if (!(plan in PLAN_PRICES)) throw new Error('Unknown plan')

    const secretKey = Deno.env.get('PAYSTACK_SECRET_KEY')
    if (!secretKey) throw new Error('PAYSTACK_SECRET_KEY not set')

    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    })
    const verifyData = await verifyRes.json()
    if (!verifyRes.ok || verifyData?.data?.status !== 'success') {
      throw new Error('Payment was not successful')
    }

    // Confirm the amount actually charged matches the plan being granted —
    // otherwise someone could pay for Starter and pass plan: "premium".
    const expectedKobo = PLAN_PRICES[plan] * 100
    if (verifyData.data.amount !== expectedKobo) {
      throw new Error('Amount paid does not match the selected plan')
    }

    const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(userData.user.id, {
      user_metadata: {
        ...userData.user.user_metadata,
        plan,
        // Separate from `plan` (the currently-ACTIVE tier) on purpose — this
        // is what lets you switch down to Free and back up to what you
        // already paid for without being charged twice. `plan` alone
        // couldn't represent "I paid for Foundational but I'm using Free
        // right now" — only one string, so switching to Free erased the
        // fact you'd paid for anything else at all.
        paid_plan: plan,
        paid_until: endOfMonth().toISOString(),
      },
    })
    if (updateErr) throw updateErr

    return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err.message || err) }), {
      status: 400,
      headers: { ...cors, 'Content-Type': 'application/json' },
    })
  }
})

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
