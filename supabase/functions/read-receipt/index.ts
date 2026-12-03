// supabase/functions/read-receipt/index.ts
//
// Replaces the old tesseract.js + regex pipeline. That pipeline OCR'd the
// image into flat text, then grabbed "the last plausible number" as the
// amount — which is exactly why a ₦12,000 OPay transfer got logged as ₦165:
// the flat text has no notion of *which* number is the headline amount vs.
// an account suffix, so it just picked the last one it found (903****165).
//
// This sends the actual image to Gemini's vision model and asks it to read
// the receipt the way a person would — knowing that a big green "₦12,000.00"
// under "Successful" is the amount, and "903****165" is a masked account
// number, not a price.
//
// Deploy: supabase functions deploy read-receipt
// Uses the same GEMINI_API_KEY secret as ai-insights / parse-alert / parse-statement.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

// Kept in sync with src/lib/plans.js by hand, same reasoning as
// verify-payment's PLAN_PRICES — this is the one place duplication is
// actually the right call, since it's the server-side source of truth a
// client can't tamper with.
const PLAN_CAPS = { free: 20, starter: 50, growth: 80, foundational: 120, pro: 200, premium: 500 }

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent'

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    // Was completely open before this — no auth check at all, meaning the
    // "20 scans on Free" limit was only ever a UI courtesy: anyone with the
    // public anon key (visible in any browser's dev tools) could call this
    // endpoint directly, unlimited times, and it would still cost real
    // Gemini API usage regardless of plan. This is the actual enforcement;
    // the client-side check that was already there is now just what makes
    // the UI feel responsive, not what makes the limit real.
    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace('Bearer ', '')
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token)
    if (userErr || !userData?.user) throw new Error('Not authenticated')
    const uid = userData.user.id
    const planId = userData.user.user_metadata?.plan || 'free'
    const cap = PLAN_CAPS[planId] ?? PLAN_CAPS.free

    const now = new Date()
    const periodStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const { data: periodRow } = await supabaseAdmin
      .from('usage_periods')
      .select('receipts_used, rollover_credit')
      .eq('user_id', uid)
      .eq('period_start', periodStart)
      .maybeSingle()

    let rollover = periodRow?.rollover_credit ?? 0
    const used = periodRow?.receipts_used ?? 0
    if (!periodRow) {
      // No row yet for this month — check the most recent prior period for
      // unused quota to carry forward, same rollover rule as the client.
      const { data: prior } = await supabaseAdmin
        .from('usage_periods')
        .select('receipts_used')
        .eq('user_id', uid)
        .lt('period_start', periodStart)
        .order('period_start', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (prior) rollover = Math.min(Math.max(0, cap - prior.receipts_used), cap)
    }

    if (used >= cap + rollover) {
      return new Response(JSON.stringify({ ok: false, error: `You've used all ${cap + rollover} AI receipt scans on your ${planId} plan this month. Upgrade on the Billing page to keep scanning.` }), {
        status: 402,
        headers: { ...cors, 'Content-Type': 'application/json' },
      })
    }

    const { imageBase64, mimeType, categories } = await req.json()
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) throw new Error('GEMINI_API_KEY not set')
    if (!imageBase64) throw new Error('No image received')

    const categoryList = Array.isArray(categories) && categories.length
      ? categories.join(', ')
      : 'Ingredients, Rent, Logistics, Utilities, Salaries, Marketing, Equipment, Other, Sales, Services, Investment, Loan, Grant'

    const prompt = `You are reading a photo or scan of a receipt, invoice, or transaction alert (e.g. an
OPay/PalmPay/Kuda/bank transfer receipt) for a Nigerian small business owner.

Look at the image itself, not any filename. First check whether the transaction actually succeeded —
look for words like "Successful", "Failed", "Declined", "Reversed", "Cancelled", "Pending". If it did
NOT succeed, no real money moved, so do not treat it as income or an expense.

If it succeeded, figure out:
- amount: the actual transaction/total amount shown (the headline number, e.g. next to "Successful"
  or "Total") — NEVER an account number, masked account suffix (like "903****165"), phone number,
  reference/transaction ID, or date. If several money amounts appear (e.g. a subtotal and a total),
  use the final total.
- description: the PURPOSE only — the stated reason ("Remark", "For", item/service bought) — for
  example "For Clothe" or "Airtime purchase". Do NOT repeat the counterparty's name here, even if
  that's the only text on the receipt — counterparty_name (below) already carries the name, and the
  app displays them as two separate pieces, so duplicating the name in both makes it look like one
  garbled line instead of two clean ones. If truly no purpose/remark is visible anywhere, use
  "Receipt scan" rather than falling back to the name.
- date: the transaction date shown on the receipt, as YYYY-MM-DD. If none is visible, use today: ${new Date().toISOString().slice(0, 10)}.
- type: "expense" if this is money the business owner PAID OUT (a purchase, a transfer sent, a bill).
  "income" if it's money the business RECEIVED (a sale, a transfer received, payment from a customer).
  Judge this from the Sender/Recipient details and wording, never from which bank/app it is — the
  provider name never tells you which side of the transaction the account owner was on.
- counterparty_name: the name of the OTHER party in the transaction — if type is "expense", this is
  the Recipient; if type is "income", this is the Sender. Use exactly the name as printed. Empty
  string if no name is visible anywhere on the receipt.
- reference_id: the transaction/reference number printed on the receipt (e.g. "Transaction No." or
  "Ref"), exactly as printed, for matching against a bank statement later. Empty string if none is
  visible — never invent one.
- category: pick the single closest match from this list: ${categoryList}. If none of them fit
  reasonably well — including anything personal-sounding like clothing, food, transport, or data/
  airtime, since a small business owner's spend often IS personal-sounding but still worth tracking
  accurately — invent a short new category name instead (1-2 words, Title Case, e.g. "Clothing",
  "Data & Airtime"). Only use "Other" when you genuinely cannot tell what the transaction was for at
  all, not as a default when unsure which named category is the "best" fit.
- confidence: "high" if the amount and type are clearly legible and unambiguous, "low" if you had to
  guess at any of them (blurry image, unclear direction, multiple possible amounts).

Reply with ONLY raw JSON, no markdown fences, no commentary, exactly this shape:
{"outcome": "successful" | "failed", "amount": number, "description": string, "date": "YYYY-MM-DD", "type": "expense" | "income", "category": string, "confidence": "high" | "low", "counterparty_name": string, "reference_id": string}

If the transaction did not succeed, still fill in amount/description/date/type/category as best you
can (for the record), just set "outcome" to "failed" — the app will use that to keep it out of the
real income/expense totals.

If the image is not a receipt, invoice, or transaction alert at all, reply with exactly:
{"error": "not_a_receipt"}`

    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType || 'image/png', data: imageBase64 } },
          ],
        }],
        // Default temperature is tuned for creative writing, not "read this
        // exact number off an image the same way every time." Low and
        // fixed means the same receipt gives the same answer whether it's
        // uploaded as a photo or as a PDF, instead of drifting between runs.
        generationConfig: { temperature: 0.1 },
      }),
    })
    const data = await res.json()
    if (!res.ok || data?.error) {
      throw new Error(data?.error?.message || `Gemini request failed (HTTP ${res.status})`)
    }

    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const cleaned = raw.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(cleaned)

    if (parsed?.error === 'not_a_receipt') {
      return new Response(JSON.stringify({ ok: false, error: "That doesn't look like a receipt or transaction — try a clearer photo or the actual receipt image." }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ ok: true, result: parsed }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('[read-receipt] error:', err)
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
