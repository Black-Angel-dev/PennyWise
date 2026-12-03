// supabase/functions/send-quota-alert/index.ts
// Same pattern as send-budget-alert: real email, fired once per threshold
// crossing (not on a schedule), toEmail derived from the caller's own
// session so it can't be used to spam an arbitrary address.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace('Bearer ', '')
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token)
    if (userErr || !userData?.user?.email) throw new Error('Not authenticated')
    const toEmail = userData.user.email

    const { businessName, planName, used, limit, exhausted } = await req.json()
    const apiKey = Deno.env.get('BREVO_API_KEY')
    if (!apiKey) throw new Error('BREVO_API_KEY not set')

    const pct = Math.round((Number(used) / Number(limit)) * 100)

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        sender: { name: 'PennyWise', email: 'alerts@pennywise.app' },
        to: [{ email: toEmail }],
        subject: exhausted
          ? `You've used all your AI receipt scans this month`
          : `Heads up — ${pct}% of your receipt scans used`,
        htmlContent: quotaAlertHtml({ businessName, planName, used, limit, pct, exhausted }),
      }),
    })
    if (!res.ok) throw new Error(`Brevo API error: ${await res.text()}`)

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

function quotaAlertHtml({ businessName, planName, used, limit, pct, exhausted }) {
  const barPct = Math.min(pct, 100)
  return `
  <div style="background:#0c1310;padding:32px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#0d7d80,#0a3d2c);padding:28px 32px;">
        <p style="margin:0;color:#a7f3d0;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;">PennyWise${businessName ? ` · ${businessName}` : ''}</p>
        <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;font-weight:700;">${exhausted ? "You're out of AI scans this month" : 'Approaching your scan limit'}</h1>
      </div>
      <div style="padding:32px;">
        <p style="margin:0 0 4px;color:#111827;font-size:15px;">
          You've used <strong>${used} of ${limit}</strong> AI receipt scans on the <strong>${planName}</strong> plan.
        </p>
        <p style="margin:0 0 20px;color:#6b7280;font-size:13px;">
          ${exhausted ? 'Receipt scanning is paused until next month, unless you upgrade now.' : 'Manual entries, budgets, and reports stay unlimited either way.'}
        </p>
        <div style="background:#f3f4f6;border-radius:999px;height:10px;overflow:hidden;margin-bottom:24px;">
          <div style="background:${exhausted ? '#ef4444' : '#0d7d80'};width:${barPct}%;height:100%;border-radius:999px;"></div>
        </div>
        <a href="https://pennywise.app/billing" style="display:inline-block;background:#0d7d80;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:999px;">
          ${exhausted ? 'Upgrade now →' : 'View plans →'}
        </a>
        <p style="margin:28px 0 0;color:#9ca3af;font-size:12px;line-height:1.5;">
          Sent by Penny, your PennyWise assistant.
        </p>
      </div>
    </div>
  </div>`
}
