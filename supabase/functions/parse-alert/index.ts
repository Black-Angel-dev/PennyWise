// supabase/functions/parse-alert/index.ts
//
// No bank API. No webhook. No business verification. Handles two cases:
// 1. A single SMS/email debit-credit alert -> one transaction.
// 2. Pasted text from a full statement (e.g. copied out of the PDF Opay
//    emails you, since Opay has no CSV export at all) -> many transactions
//    in one go.
// Gemini figures out which case it is and always returns an array.
//
// Deploy: supabase functions deploy parse-alert
// Uses the same GEMINI_API_KEY secret as ai-insights.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent'

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const { alertText } = await req.json()
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) throw new Error('GEMINI_API_KEY not set')
    if (!alertText || alertText.trim().length < 5) throw new Error('Paste the alert or statement text first.')

    const prompt = `Extract every financial transaction from this text — it's either a single Nigerian
bank/wallet (Opay, PalmPay, Kuda, GTB, etc.) SMS or email alert, or pasted text copied from a longer
account statement with many transactions. Handle either case.

Reply with ONLY a raw JSON array, no markdown fences, one object per transaction, each matching exactly:
{"description": string, "amount": number, "type": "debit" | "credit", "date": "YYYY-MM-DD", "category": string}

Rules:
- type "debit" = money leaving the account (expense). "credit" = money entering (income).
- category must be one of: Ingredients, Rent, Logistics, Utilities, Salaries, Marketing, Equipment, Sales, Services, Investment, Loan, Grant, Other.
- If a transaction has no date in the text, use today's date: ${new Date().toISOString().slice(0, 10)}.
- amount must be a plain number, no currency symbol or commas.
- Ignore balance lines, headers, footers, and anything that isn't an actual transaction.
- If you only find one transaction, still return an array with one item.

TEXT:
"""${alertText}"""`

    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    })
    const data = await res.json()
    if (!res.ok || data?.error) {
      throw new Error(data?.error?.message || `Gemini request failed (HTTP ${res.status})`)
    }
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const cleaned = raw.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(cleaned)
    const transactions = Array.isArray(parsed) ? parsed : [parsed]

    return new Response(JSON.stringify({ ok: true, transactions }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    })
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
