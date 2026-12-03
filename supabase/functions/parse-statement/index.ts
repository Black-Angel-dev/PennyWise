// supabase/functions/parse-statement/index.ts
// Handles bank statements that only come as PDF (OPay, and most Nigerian
// banks' in-app export) — the text is extracted client-side with pdfjs-dist,
// this function turns that raw text into a clean list of transactions.
//
// Deploy: supabase functions deploy parse-statement
// Uses the same GEMINI_API_KEY secret as ai-insights and parse-alert.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent'

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const { statementText } = await req.json()
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) throw new Error('GEMINI_API_KEY not set')
    if (!statementText || statementText.trim().length < 20) throw new Error('That PDF had no readable text — it may be a scanned image rather than a text statement.')

    // Cap the input so one huge statement doesn't blow the request — most
    // bank statements fit well within this; if it doesn't, truncating still
    // gives back the transactions Gemini can see rather than failing outright.
    const trimmed = statementText.slice(0, 60000)

    const prompt = `Extract every individual transaction from this Nigerian bank/wallet statement (likely OPay or similar).
Reply with ONLY a raw JSON array, no markdown fences, each item exactly:
{"description": string, "amount": number, "type": "debit" | "credit", "date": "YYYY-MM-DD", "category": string}

Rules:
- type "debit" = money leaving the account. "credit" = money entering.
- category must be one of: Ingredients, Rent, Logistics, Utilities, Salaries, Marketing, Equipment, Other,
  Sales, Services, Investment, Loan, Grant (pick the closest fit; use "Other" for expenses or "Sales" for income if nothing fits).
- amount must be a plain positive number, no currency symbol or commas.
- Skip lines that are headers, balances, or totals — only real individual transactions.
- If you can't find a clear date for a row, skip that row rather than guessing.
- Return [] if nothing usable is found — never fabricate transactions.

STATEMENT TEXT:
"""${trimmed}"""`

    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    })
    const data = await res.json()
    if (!res.ok || data?.error) {
      throw new Error(data?.error?.message || `Gemini request failed (HTTP ${res.status})`)
    }

    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]'
    const cleaned = raw.replace(/```json|```/g, '').trim()
    const transactions = JSON.parse(cleaned)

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
