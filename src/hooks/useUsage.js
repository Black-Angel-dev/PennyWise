import { useMemo } from 'react'
import { useTable } from './useTable.js'
import { useAuth } from './useAuth.jsx'
import { supabase } from '../lib/supabase'
import { planById } from '../lib/plans.js'

function currentPeriodStart() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export function useUsage() {
  const { user, updateProfile } = useAuth()
  const { rows, insert, update, loading } = useTable('usage_periods')
  const plan = planById(user?.user_metadata?.plan || 'free')
  const period = currentPeriodStart()

  const row = useMemo(() => rows.find((r) => r.period_start === period), [rows, period])

  // Unused quota from the most recent prior period, so switching plans (or
  // just not using it all) doesn't erase what you were already allotted —
  // capped at one plan's worth so it can't accumulate forever.
  const rolloverFromPrior = useMemo(() => {
    if (row) return row.rollover_credit // already computed when this period was created
    const prior = rows.filter((r) => r.period_start < period).sort((a, b) => b.period_start.localeCompare(a.period_start))[0]
    if (!prior) return 0
    const leftover = Math.max(0, plan.cap - prior.receipts_used)
    return Math.min(leftover, plan.cap)
  }, [rows, row, period, plan.cap])

  const used = row?.receipts_used || 0
  const limit = plan.cap + rolloverFromPrior
  const remaining = Math.max(0, limit - used)
  const atLimit = remaining <= 0

  async function recordScan() {
    const before = used
    const after = before + 1
    // Fire once per threshold crossing — checked against before/after so
    // adding scan #15 of 20 doesn't re-send the "80%" email you already got
    // at #16 last time, same non-spam logic as the budget alert.
    const crossed80 = before < limit * 0.8 && after >= limit * 0.8 && after < limit
    const justExhausted = before < limit && after >= limit
    if ((crossed80 || justExhausted) && user?.email) {
      supabase.functions.invoke('send-quota-alert', {
        body: {
          businessName: user.user_metadata?.business_name,
          planName: plan.name,
          used: after,
          limit,
          exhausted: justExhausted,
        },
      }).catch(() => {
        // Non-blocking — the scan itself already succeeded either way.
      })
    }

    if (row) {
      return update(row.id, { receipts_used: row.receipts_used + 1 })
    }
    // First scan of a new period — create it now, carrying the rollover
    // computed above so it's locked in rather than recalculated every read.
    return insert({ period_start: period, receipts_used: 1, rollover_credit: rolloverFromPrior })
  }

  async function setPlan(planId) {
    return updateProfile({ plan: planId })
  }

  return { plan, used, limit, remaining, atLimit, loading, recordScan, setPlan, rolloverFromPrior }
}
