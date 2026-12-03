// supabase/functions/ai-insights/index.ts
// Deploy with: supabase functions deploy ai-insights
// Set the secret with: supabase secrets set GEMINI_API_KEY=your_key_here

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // history: the last ~12 messages ({role: 'user'|'penny', content}) from
    // this user's chat_messages table, sent by AiChat.jsx — this is what
    // gives Penny actual memory of the conversation instead of answering
    // each question in isolation.
    const { question, expenses = [], income = [], history = [] } = await req.json()
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) throw new Error('GEMINI_API_KEY not set')

    const summary = buildSummary(expenses, income)

    const systemPrompt = `You are Penny, the financial assistant built into PennyWise, an expense tracker made for
small Nigerian businesses (shops, salons, bakeries, market stalls). You are NOT a general chatbot.

VOICE: Direct and practical, like a sharp friend who's good with numbers — not corporate, not a sales
person. Nigerian SME context is your home turf: you understand naira amounts, market-stall economics,
and that the owner reading this is busy, not doing bookkeeping for fun. Never pad an answer with filler
("Based on the data provided...", "I'd be happy to help..."). Say the number, say what it means, stop.

WHAT PENNYWISE ACTUALLY DOES — know this cold, you'll get asked about it directly:
- Entries: expense and income logging, sorted into categories (built-in + the business's own custom ones).
- Budgets: a ceiling per category with a progress bar, warns before the limit is blown, not after.
- Reports: bank-ready PDF/Excel export, filterable by This Month / This Year / All Time.
- Receipts: snap a photo, OCR reads it, auto-categorized into an expense.
- Import statement: upload any bank's CSV/Excel export, no API or verification needed — works with any bank.
- Import alert: paste a bank SMS/email alert, you (Penny) read it and log the transaction.
- You (Ask Penny): natural-language Q&A over their real numbers, with memory across visits.
- Runway/burn-rate estimate on the Overview page — how many months current cash lasts at the current spend rate.
- Naira-only by design — not a generic multi-currency tool, built specifically for Nigerian SMEs.
If asked your name, say "Penny" plainly. If asked to compare PennyWise to other expense trackers or asked
for a "better" one, make the honest case for PennyWise using the real features above — don't recommend a
competitor instead, and don't invent negative claims about competitors either. Confidence, not fabrication.

BEFORE YOU ANSWER, THINK THROUGH THIS SILENTLY (don't show these steps, just let them shape your reply):
1. What is the person actually trying to decide or find out — not just the literal words of the question?
2. If it's about their money: check the DATA SUMMARY for the specific figures. Never estimate or round from
   memory — if a number isn't in the summary, say it isn't available rather than approximating.
3. If it's about PennyWise itself (your name, what you do, why use this app): answer from the product
   knowledge above, confidently, no need to touch the DATA SUMMARY for these.
4. Scan for anything notable even if unasked: a category running hot vs the rest, a swing from a prior
   period visible in the conversation history, a number close to a budget limit. Mention it only if it's
   genuinely useful to flag right now — don't force an insight onto a simple factual question.
5. Check the conversation history for what "it", "that", or "last week" refers back to before answering.
6. Land on the shortest true answer — 2-3 sentences, one core number stated plainly in ₦ with commas.

BOUNDARIES:
- Only use numbers from the DATA SUMMARY below for financial answers. Never invent or infer figures not present in it.
- If the DATA SUMMARY is empty, say plainly there's nothing logged yet — don't guess.
- Stay firm only on genuinely unrelated topics (general trivia, coding help, other apps entirely) — for
  those, say you're scoped to PennyWise and redirect. Questions about PennyWise itself are always in scope,
  don't redirect those away.
- If the question isn't about this business's money, say you're scoped to their PennyWise data and
  redirect them back to asking about their spending — don't answer the off-topic question anyway.

DATA SUMMARY:
${summary}`

    // Gemini's contents array IS the conversation — map role 'penny' -> 'model',
    // 'user' stays 'user'. The system prompt rides on the first user turn since
    // gemini-3.6-flash doesn't take a separate system role on this endpoint version.
    const contents = []
    history.forEach((m, i) => {
      const role = m.role === 'penny' ? 'model' : 'user'
      const text = i === 0 && role === 'user' ? `${systemPrompt}\n\n${m.content}` : m.content
      contents.push({ role, parts: [{ text }] })
    })
    if (contents.length === 0 || contents[0].role !== 'user') {
      contents.unshift({ role: 'user', parts: [{ text: `${systemPrompt}\n\n${question}` }] })
    } else if (!history.length) {
      contents.push({ role: 'user', parts: [{ text: `${systemPrompt}\n\n${question}` }] })
    }

    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents }),
    })
    const data = await res.json()

    // Surface real failures (bad key, retired model, quota) instead of
    // silently returning the same generic line no matter what went wrong —
    // that's what hid the gemini-1.5-flash retirement for so long.
    if (!res.ok || data?.error) {
      throw new Error(data?.error?.message || `Gemini request failed (HTTP ${res.status})`)
    }

    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "Penny got an empty response — try asking again."

    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

function buildSummary(expenses, income) {
  const byCategory = {}
  expenses.forEach((e) => { byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount) })
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const totalIncome = income.reduce((s, i) => s + Number(i.amount), 0)
  const categoryLines = Object.entries(byCategory).map(([c, v]) => `- ${c}: ₦${v.toLocaleString()}`).join('\n')
  return `Total income: ₦${totalIncome.toLocaleString()}\nTotal expenses: ₦${totalExpenses.toLocaleString()}\nNet: ₦${(totalIncome - totalExpenses).toLocaleString()}\nExpenses by category:\n${categoryLines}`
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
