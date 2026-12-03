/**
 * CoinField: an ambient field of penny-toned coin discs that drift slowly
 * and react a little to the cursor. This is the landing hero's signature
 * atmosphere, built from the same coin motif as the logo mark rather than
 * a stock photo or generic gradient blob.
 */
const COINS = [
  { size: 120, top: '8%', left: '6%', drift: 'a', opacity: 0.5, depth: 0.02 },
  { size: 70, top: '18%', left: '82%', drift: 'b', opacity: 0.65, depth: 0.05 },
  { size: 46, top: '62%', left: '10%', drift: 'c', opacity: 0.7, depth: 0.04 },
  { size: 160, top: '58%', left: '78%', drift: 'a', opacity: 0.35, depth: 0.015 },
  { size: 34, top: '30%', left: '48%', drift: 'b', opacity: 0.55, depth: 0.06 },
  { size: 90, top: '80%', left: '46%', drift: 'c', opacity: 0.4, depth: 0.03 },
]

export default function CoinField({ mouseX = 0, mouseY = 0 }) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {COINS.map((c, i) => (
        <div
          key={i}
          className={`absolute rounded-full animate-drift-${c.drift}`}
          style={{
            width: c.size,
            height: c.size,
            top: c.top,
            left: c.left,
            opacity: c.opacity,
            background:
              'radial-gradient(circle at 32% 28%, #c97a45 0%, #b5622e 55%, #723a19 100%)',
            boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.25), inset 0 -6px 10px rgba(0,0,0,0.35)',
            transform: `translate3d(${mouseX * c.depth * 100}px, ${mouseY * c.depth * 100}px, 0)`,
            transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      ))}
    </div>
  )
}
