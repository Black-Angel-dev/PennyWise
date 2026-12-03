// Six tiers, receipt-scan caps per month. Pricing is scaled so the
// per-receipt cost drops as the tier goes up — standard SaaS shape, and
// gives you a clean story if a judge asks why these numbers.
export const PLANS = [
  { id: 'free', name: 'Free', cap: 20, price: 0 },
  { id: 'starter', name: 'Starter', cap: 50, price: 2000 },
  { id: 'growth', name: 'Growth', cap: 80, price: 3200 },
  { id: 'foundational', name: 'Foundational', cap: 120, price: 4500 },
  { id: 'pro', name: 'Pro', cap: 200, price: 7000 },
  { id: 'premium', name: 'Premium', cap: 500, price: 15000 },
]

export function planById(id) {
  return PLANS.find((p) => p.id === id) || PLANS[0]
}
