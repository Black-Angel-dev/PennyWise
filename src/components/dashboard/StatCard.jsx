export default function StatCard({ label, value, sub, accent }) {
  return (
    <div className="glass p-5">
      <p className="text-xs opacity-60 mb-1.5">{label}</p>
      <p className="ledger-num text-2xl font-bold" style={accent ? { color: accent } : {}}>{value}</p>
      {sub && <p className="text-xs opacity-50 mt-1">{sub}</p>}
    </div>
  )
}
