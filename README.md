# PennyWise

Expense & income tracker for small businesses. React + Vite + Tailwind v4 (glassmorphism) + Supabase.

## 1. Install

```bash
npm install
```

## 2. Connect Supabase

1. Create a project at https://supabase.com (or use your existing one).
2. Copy `.env.example` to `.env` and fill in your Project URL + anon key
   (Project Settings → API).
3. Push the schema (creates `expenses`, `income`, `budgets`, `receipts` tables,
   RLS policies, and a public `receipts` storage bucket):

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

   Or just paste `supabase/migrations/0001_init.sql` into the Supabase SQL editor.

4. Set up auth properly — three things, or logins/emails silently won't work:

   **a) Email delivery (fixes "no email was sent"):** Supabase's built-in
   email sender has a very low rate limit — fine for one test, not reliable
   beyond that. Fix it in Supabase dashboard → Authentication → Sign In / Providers
   → Email → SMTP Settings → paste in your Brevo SMTP credentials (Brevo
   dashboard → SMTP & API → SMTP tab has your login + a generated SMTP key).
   Save, then confirmation/reset/magic-link emails actually arrive.

   **a2) Budget alert emails (separate from the above):** these use a
   different Brevo credential — an API key, not the SMTP login. Get it from
   Brevo → SMTP & API → API Keys → Generate a new key, then:
   ```
   npx supabase functions deploy send-budget-alert
   npx supabase secrets set BREVO_API_KEY=your_brevo_api_key
   ```
   Turn it on/off per-account in Settings → Notifications (on by default).
   Only fires once, the moment a category crosses its limit — not on every
   expense after that. Currently only triggers from manual entries on the
   Entries page, not from Import statement/alert bulk-inserts yet.

   **b) Email templates (fixes "the layout needs editing"):** Authentication
   → Email Templates — edit the HTML for "Confirm signup", "Magic Link", and
   "Reset Password" directly there. That's Supabase's own editor; PennyWise
   doesn't control this layout, so it has to be changed on their side.

   **c) Google + Facebook login:** Authentication → Providers → toggle each
   on. Google needs a Client ID/Secret from Google Cloud Console (create an
   OAuth Client, add `https://<your-project-ref>.supabase.co/auth/v1/callback`
   as an authorized redirect URI). Facebook needs the same from
   developers.facebook.com → your app → Facebook Login settings. Both are
   free. Phone/SMS OTP was intentionally dropped — every SMS provider
   (Twilio, Termii, etc.) charges per message, so it's not in this build.

## 3. Deploy the Ask Penny AI function

```bash
npx supabase functions deploy ai-insights
npx supabase functions deploy parse-alert
npx supabase secrets set GEMINI_API_KEY=your_gemini_key
```

`parse-alert` powers **/import-alert** — paste a bank SMS/email alert, Penny
reads it and logs the transaction. No bank API, no linking, no business
verification. This is the fastest real path to "I don't have to type every
transaction in by hand" and it works today.

Ask Penny now has real memory — every message is saved to `chat_messages`
(created by the same `db push` in step 2) and sent back as context on your
next question, so she remembers the conversation instead of answering each
question cold. "Clear memory" in the chat wipes that history if you want a
fresh start.

## 3a. Deploy receipt reading (Gemini vision)

```bash
npx supabase functions deploy read-receipt
```

Uses the same `GEMINI_API_KEY` secret as the other AI functions — nothing new
to set if you already did step 3. This replaced the old tesseract.js +
regex OCR: that pipeline read receipts as flat text and guessed the amount
by grabbing "the last plausible number," which is why a masked account
number could get logged as the transaction amount. Now the image itself
goes to Gemini, which reads it contextually (amount vs. account number vs.
reference ID) and also decides income vs. expense and picks a category from
your real category list.

Run migration `0002_receipts_ai.sql` (same way as `0001_init.sql` — SQL
editor, or `db push`) before deploying this one; it adds two columns the new
function needs.

## 3b. Deploy bank sync (Stitch webhook)

This is what makes `/connect-bank` actually populate Expenses/Income instead of
just linking an account and doing nothing:

```bash
npx supabase functions deploy stitch-webhook --no-verify-jwt
npx supabase secrets set STITCH_WEBHOOK_SECRET=your_webhook_signing_secret
```

Then, in your Stitch dashboard → Webhooks, paste the deployed function URL
(shown after `deploy` finishes) and subscribe it to transaction events.

Before wiring the real thing, open Stitch → Webhooks in your own dashboard and
confirm the actual payload field names and signature header — I wrote
`supabase/functions/stitch-webhook/index.ts` to match their general pattern,
but I don't have access to your authenticated docs to verify it byte-for-byte.
Two spots are marked `ADJUST` in that file for exactly this.

Add `VITE_STITCH_CLIENT_ID=your_sandbox_client_id` to `.env` to activate the
"Connect your bank" button (Sandbox credentials, no business verification
needed yet — that's only required when you go live).

## 4. Run it

```bash
npm run dev
```

Visit http://localhost:5173

## Routes

- `/` `/login` `/register` `/forgot-password` `/reset-password`
- `/dashboard` `/expenses` `/income` `/budgets` `/reports` `/receipts` `/ai-chat` `/profile` (settings live inside profile)

## Notes

- Bank/account linking (Mono/Okra-style) is intentionally NOT wired to a live sandbox —
  build the "connect a bank" UI when you're ready and keep manual entry + receipt OCR
  as the real demo path, per your own research doc on Okra's downtime and Mono's sandbox cost.
- The coin mark in `public/coin.svg` is an original design — safe to use as your logo/favicon.

## Before you call this production-ready

Everything above gets the app *working*. These are the gaps still worth
closing before real users and real money are on it, in rough priority order:

1. **`stitch-webhook` doesn't actually verify its signature yet.** The code
   checks for a signature header but only warns and accepts the request
   anyway if it's missing (`console.warn(...accepting anyway in test
   mode...)`) — this was left permissive on purpose so you could test the
   endpoint before wiring the real secret. Once you have Stitch's actual
   signing scheme from their Webhooks docs page, that check needs to become
   a hard reject, not a warning — otherwise anyone who finds the deployed
   URL (it's public; it has to be, for Stitch to reach it) could post fake
   transactions into any linked account they can guess the ID for. Don't
   turn on real bank linking until this is enforced.
2. **Brevo sender domain.** `send-budget-alert` sends from
   `alerts@pennywise.app`. If that domain isn't verified in your Brevo
   account (Brevo dashboard → Senders, Domains & Dedicated IPs), every send
   will fail — swap in a domain you've actually verified there.
3. **No `.gitignore` existed** — added one now. If you'd already committed
   a `.env` with real keys before this, rotate them (Supabase Project
   Settings → API → regenerate) since git history keeps old commits even
   after you delete the file.
4. **No rate limiting on the Gemini-backed functions** (`ai-insights`,
   `parse-alert`, `parse-statement`, `read-receipt`). Supabase's default JWT
   check means a random stranger with no account can't call them for free —
   but the public anon key ships in your JS bundle, so anyone who loads your
   site *can* call them repeatedly. Worth adding basic per-user throttling
   before this is public, purely to cap your Gemini bill.
5. **RLS is in place on every table** (checked `expenses`, `income`,
   `budgets`, `categories`, `receipts`, `chat_messages` — all scoped to
   `auth.uid() = user_id`), and `delete-account`/`send-budget-alert` now
   verify the caller's session rather than trusting the request body. That
   part's solid.
