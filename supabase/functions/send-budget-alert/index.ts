// supabase/functions/send-budget-alert/index.ts
//
// Sends a real email when a budget category goes over its limit. Called
// from the client right after an expense insert pushes a category over —
// not on a schedule, so it fires the moment it actually happens.
//
// Uses Brevo's transactional email API (you already have a Brevo account
// for SMTP — this uses the same account's API key, a different credential
// from the SMTP username/password).
//
// Deploy: supabase functions deploy send-budget-alert
// Secret:  supabase secrets set BREVO_API_KEY=your_brevo_api_key
//          (Brevo dashboard -> SMTP & API -> API Keys -> Generate a new key)

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    // The function used to trust whatever `toEmail` the caller sent. The
    // PennyWise UI itself always passed the signed-in user's own email, so
    // this looked fine in normal use — but the endpoint had no way to tell
    // a real app request from anyone else who grabbed the public anon key
    // out of the site's JS bundle and called it directly with an arbitrary
    // address. That's an open mail-relay through your Brevo account. Now
    // the caller must present a valid session, and the email always comes
    // from that session — never from the request body.
    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace('Bearer ', '')
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token)
    if (userErr || !userData?.user?.email) throw new Error('Not authenticated')
    const toEmail = userData.user.email

    const { businessName, category, spent, limit } = await req.json()
    const apiKey = Deno.env.get('BREVO_API_KEY')
    if (!apiKey) throw new Error('BREVO_API_KEY not set')

    const pct = Math.round((Number(spent) / Number(limit)) * 100)
    const fmt = (n: number) => `₦${Number(n).toLocaleString()}`

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: 'PennyWise', email: 'alerts@pennywise.app' },
        to: [{ email: toEmail }],
        subject: `Budget alert: ${category} is at ${pct}%`,
        htmlContent: budgetAlertHtml({ businessName, category, spent, limit, pct, fmt }),
      }),
    })

    if (!res.ok) {
      const errText = await res.text()
      throw new Error(`Brevo API error: ${errText}`)
    }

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

// Shared visual language with the sign-up/reset emails: dark emerald header
// band, generous whitespace, one accent color, a real progress bar instead
// of just stating the percentage. Inlined styles throughout — most email
// clients (Outlook especially) strip <style> blocks, so nothing here can
// depend on a stylesheet actually loading.
function budgetAlertHtml({ businessName, category, spent, limit, pct, fmt }) {
  const barPct = Math.min(pct, 100)
  const overLimit = pct >= 100
  return `
  <div style="background:#0c1310;padding:32px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#0f6b4f,#0a3d2c);padding:28px 32px;">
        <p style="margin:0;color:#a7f3d0;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;">PennyWise${businessName ? ` · ${businessName}` : ''}</p>
        <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;font-weight:700;">Budget alert</h1>
      </div>
      <div style="padding:32px;">
        <p style="margin:0 0 4px;color:#111827;font-size:15px;">
          <strong>${category}</strong> just hit <strong>${pct}%</strong> of its budget.
        </p>
        <p style="margin:0 0 20px;color:#6b7280;font-size:13px;">${fmt(spent)} spent of a ${fmt(limit)} limit.</p>
        <div style="background:#f3f4f6;border-radius:999px;height:10px;overflow:hidden;margin-bottom:24px;">
          <div style="background:${overLimit ? '#ef4444' : '#0f6b4f'};width:${barPct}%;height:100%;border-radius:999px;"></div>
        </div>
        <a href="https://pennywise.app/budgets" style="display:inline-block;background:#0f6b4f;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:999px;">
          Review budget →
        </a>
        <p style="margin:28px 0 0;color:#9ca3af;font-size:12px;line-height:1.5;">
          Sent by Penny, your PennyWise assistant. Manage alerts anytime in Settings → Notifications.
        </p>
      </div>
    </div>
  </div>`
}
