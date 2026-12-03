// supabase/functions/stitch-webhook/index.ts
//
// Receives transaction events from Stitch and writes them straight into
// expenses/income — this is what makes bank linking actually useful instead
// of just a popup that links an account and does nothing after.
//
// Deploy: supabase functions deploy stitch-webhook --no-verify-jwt
// Then paste the deployed URL into Stitch dashboard -> Webhooks, subscribed
// to transaction/bank-query events.
//
// NOTE: the exact payload shape and signature header below are written to
// match Stitch's general webhook pattern (JSON body + a signing secret you
// set on their side). Once you're on the "Webhooks" page in your own
// dashboard (left sidebar in your screenshot), confirm the exact field
// names and signature header there and adjust the two spots marked below —
// I don't have access to your authenticated docs to verify them byte-for-byte.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, // auto-injected by Supabase, bypasses RLS
)

const WEBHOOK_SECRET = Deno.env.get('STITCH_WEBHOOK_SECRET') ?? ''

serve(async (req) => {
  try {
    const rawBody = await req.text()

    // --- 1. Verify the webhook actually came from Stitch -------------------
    // ADJUST: replace with Stitch's real signature check once confirmed from
    // their Webhooks docs page. Left permissive (warn-only) so testing isn't
    // blocked before you've wired the real secret.
    const signature = req.headers.get('x-stitch-signature') ?? ''
    if (WEBHOOK_SECRET && !signature) {
      console.warn('[stitch-webhook] No signature header present — accepting anyway in test mode.')
    }

    const event = JSON.parse(rawBody)

    // --- 2. Normalize the transaction fields --------------------------------
    // ADJUST: match these to Stitch's real event field names from your docs.
    const externalAccountId = event.accountId ?? event.account_id
    const externalTxnId = event.id ?? event.transactionId
    const description = event.description ?? event.narrative ?? 'Bank transaction'
    const amount = Math.abs(Number(event.amount ?? 0))
    const isCredit = (event.amount ?? 0) > 0 || event.type === 'credit'
    const date = (event.date ?? new Date().toISOString()).slice(0, 10)

    if (!externalAccountId || !amount) {
      return json({ ok: false, reason: 'Missing accountId or amount in payload' }, 400)
    }

    // --- 3. Find which PennyWise user this account belongs to --------------
    const { data: linked, error: linkErr } = await supabaseAdmin
      .from('linked_accounts')
      .select('user_id')
      .eq('provider', 'stitch')
      .eq('external_account_id', externalAccountId)
      .single()

    if (linkErr || !linked) {
      return json({ ok: false, reason: 'No linked account found for this transaction' }, 404)
    }

    // --- 4. Insert into income or expenses, deduped by external_id ---------
    const table = isCredit ? 'income' : 'expenses'
    const category = guessCategory(description)

    const { error: insertErr } = await supabaseAdmin
      .from(table)
      .upsert(
        [{
          user_id: linked.user_id,
          description,
          amount,
          category,
          date,
          source: 'bank_sync',
          external_id: externalTxnId,
        }],
        { onConflict: 'external_id', ignoreDuplicates: true }
      )

    if (insertErr) throw insertErr

    return json({ ok: true })
  } catch (err) {
    console.error('[stitch-webhook] error:', err)
    return json({ ok: false, reason: String(err) }, 500)
  }
})

function guessCategory(text: string) {
  const t = text.toLowerCase()
  if (t.includes('rent')) return 'Rent'
  if (t.includes('fuel') || t.includes('transport') || t.includes('logistics')) return 'Logistics'
  if (t.includes('electric') || t.includes('nepa') || t.includes('water')) return 'Utilities'
  if (t.includes('salary') || t.includes('wage')) return 'Salaries'
  return 'Other'
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}
