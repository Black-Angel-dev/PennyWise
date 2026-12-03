// Bank account linking, provider-agnostic.
//
// Why Stitch and not Mono/Okra: Okra has been down since last year, and Mono's
// sandbox costs money to test against. Stitch (stitch.money) is a live, self-serve
// alternative covering Nigeria with its own account-linking widget, and you can
// sign up for a free developer/test account directly on their site — no waitlist,
// no paid sandbox tier to get started.
//
// Sign up: https://stitch.money -> Dashboard -> API keys (use the TEST client ID
// while building; switch to the LIVE client ID when you actually launch).
// Docs: https://stitch.money/docs

const STITCH_CLIENT_ID = import.meta.env.VITE_STITCH_CLIENT_ID || ''
const STITCH_SCRIPT_URL = 'https://js.stitch.money/v1/stitch.js'

let scriptPromise = null

function loadStitchScript() {
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    if (window.Stitch) return resolve(window.Stitch)
    const script = document.createElement('script')
    script.src = STITCH_SCRIPT_URL
    script.async = true
    script.onload = () => resolve(window.Stitch)
    script.onerror = () => reject(new Error('Could not load the Stitch linking widget.'))
    document.body.appendChild(script)
  })
  return scriptPromise
}

export const isBankLinkConfigured = Boolean(STITCH_CLIENT_ID)

// Opens the Stitch account-linking popup. Resolves with { token, institution }
// on success so you can hand it to a Supabase Edge Function to fetch balances/
// transactions server-side (never do that with a secret key from the browser).
export async function openBankLink({ onSuccess, onExit } = {}) {
  if (!isBankLinkConfigured) {
    throw new Error("Bank linking isn't turned on yet — that's expected for now.")
  }
  const Stitch = await loadStitchScript()
  Stitch.init({
    clientId: STITCH_CLIENT_ID,
    onSuccess: (result) => onSuccess?.(result),
    onExit: () => onExit?.(),
  }).open()
}
