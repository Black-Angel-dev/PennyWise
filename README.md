# PennyWise — Know where your money goes

**Live app:** https://velopenny.netlify.app

A financial tracker built for Nigerian small businesses that turns a phone
photo of a receipt into a fully categorized, reconciled ledger entry — using
AI that actually reads the image, not OCR-and-guess.

## The problem

Most small business owners in Nigeria track money with paper receipts or a
WhatsApp-forwarded Excel sheet nobody updates consistently. Existing expense
trackers assume you'll type every transaction in by hand — the exact habit
that doesn't survive a busy market day. PennyWise's bet: if logging a
transaction is as easy as taking a photo, people will actually do it — and
the AI, not the user, should do the tedious part.

## Features

- **AI receipt & transaction reading** — upload a photo or PDF of a receipt
  or transfer alert (OPay, PalmPay, bank apps, anything), and Gemini's
  vision model reads it directly: amount, date, purpose, counterparty name,
  transaction reference, and whether it's income or an expense.
- **Auto-created categories** — if nothing existing genuinely fits, the AI
  proposes a new one instead of dumping everything into "Other."
- **Failed-transaction detection** — a declined or reversed transfer is
  recorded for reference but never counted toward real totals.
- **Duplicate protection** — the same receipt scanned twice is caught and
  skipped, not double-logged.
- **Contacts / vendor directory** — every counterparty name from a receipt
  builds a running profile automatically: totals, full history, plus
  manually-added phone/email/notes.
- **Budgets** — a ceiling for one category or general spending, resetting
  weekly, monthly, quarterly, or yearly, with an email alert on crossing it.
- **Tiered billing** — six plans gating AI scan volume, with unused-quota
  rollover, Paystack checkout, and server-side payment verification.
- **Reports** — bank-ready PDF and Excel export.
- **Ask Penny** — a chat assistant with real memory, answering questions
  about your own spending data.
- Manual entry, CSV/Excel statement import, and pasted-alert import as
  always-available fallbacks to AI scanning.

## How it was built

**Frontend:** React + Vite, Tailwind v4, Framer Motion.

**Backend:** Supabase — Postgres with row-level security on every table,
Auth, Storage for receipt images, and Edge Functions (Deno) for anything
needing a secret key or server-side trust.

**AI:** Google Gemini — vision for receipt scanning, text for the Ask Penny
assistant and pasted-alert parsing.

**Payments:** Paystack inline checkout, verified server-to-server via Edge
Function before any plan upgrade is granted.

**Email:** Brevo, for budget and quota alert notifications.

## Installation

```bash
npm install
```

Connect your own Supabase project (Postgres + Auth + Storage + Edge
Functions), then set these secrets for the AI, payment, and email features:

```bash
npx supabase db push
npx supabase functions deploy read-receipt ai-insights parse-alert parse-statement verify-payment send-budget-alert send-quota-alert
npx supabase secrets set GEMINI_API_KEY=your_key PAYSTACK_SECRET_KEY=your_key BREVO_API_KEY=your_key
```

Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and
`VITE_PAYSTACK_PUBLIC_KEY` to `.env`, then:

```bash
npm run dev
```

## Challenges & lessons learned

- **AI reading an image beats OCR-plus-regex.** An early version OCR'd the
  receipt into flat text and picked the amount by grabbing "the last number
  found" — which meant a masked account number could get logged as the
  transaction amount. Reading the actual image contextually (which number
  sits next to "Successful," not near an account suffix) fixed this at the
  root.
- **A payment SDK error with a non-obvious cause.** Paystack's checkout
  rejected a `callback` function with "must be a valid function" even
  though it clearly was one — the real cause was that it was an `async`
  function, which has a different internal type (`AsyncFunction`, not
  `Function`) that the SDK's validator checked directly. Fixed by keeping
  the callback synchronous and calling a separate async function from
  inside it.
- **Distinctive design can actively fight usability.** A blurred
  photo-behind-glass aesthetic looked good in isolation but caused three
  separate real contrast bugs (invisible placeholders, invisible page
  titles, illegible logo text) before being replaced with flat,
  high-contrast surfaces — legibility mattered more than visual flourish on
  a screen whose whole job is showing numbers clearly.
- **Not every AI read should be trusted blindly.** A declined transaction
  still "looks like" a real one to a vision model unless it's explicitly
  told to check for success/failure wording — an early version logged a
  failed ₦99,000 transfer as a real expense before that check was added.
- **Client-side limits aren't real limits.** A usage cap enforced only in
  the UI can be bypassed by calling the underlying API directly — actual
  quota enforcement had to move server-side, into the function itself.
