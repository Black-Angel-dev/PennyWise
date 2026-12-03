export default function TrustStrip() {
  const items = ['Bakeries', 'Boutiques', 'Market stalls', 'Salons', 'Logistics SMEs', 'Pharmacies']
  return (
    <section className="max-w-6xl mx-auto px-4 py-8">
      <p className="text-center text-xs uppercase tracking-[0.2em] opacity-50 mb-5">Trusted by small businesses like</p>
      <div className="flex flex-wrap justify-center gap-3">
        {items.map((i) => (
          <span key={i} className="glass px-4 py-2 text-sm font-medium opacity-75">{i}</span>
        ))}
      </div>
    </section>
  )
}
