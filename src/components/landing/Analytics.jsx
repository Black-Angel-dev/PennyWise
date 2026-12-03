import { motion } from 'framer-motion'
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from 'recharts'

const DATA = [
  { m: 'Jan', v: 210 }, { m: 'Feb', v: 260 }, { m: 'Mar', v: 240 }, { m: 'Apr', v: 310 },
  { m: 'May', v: 290 }, { m: 'Jun', v: 380 }, { m: 'Jul', v: 420 }, { m: 'Aug', v: 482 },
]

export default function Analytics() {
  return (
    <section id="analytics" className="max-w-6xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-10 items-center">
      <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-120px" }} className="glass-strong p-6 order-2 md:order-1">
        <p className="text-xs opacity-60 mb-1">Net income trend</p>
        <p className="ledger-num text-3xl font-bold mb-4">₦482k <span className="text-sm font-medium" style={{ color: 'var(--pw-emerald-500)' }}>+18%</span></p>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={DATA} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
              <defs>
                <linearGradient id="fillArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#159463" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#159463" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="m" tick={{ fontSize: 11, opacity: 0.5 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
              <Area type="monotone" dataKey="v" stroke="#159463" strokeWidth={2.5} fill="url(#fillArea)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
      <div className="order-1 md:order-2">
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--pw-emerald-500)' }}>Analytics</p>
        <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight mb-5">Watch the trend before it becomes a problem.</h2>
        <p className="opacity-70 max-w-md">
          A financial health score, category breakdowns, and a cash flow forecast — the kind of structured
          view banks and grant programs actually want to see.
        </p>
      </div>
    </section>
  )
}
