/**
 * CoinRain: actual coin.svg marks falling like rain across the full page,
 * replacing the old static drifting-disc field. Fixed + pointer-events:none
 * so it sits behind content and never blocks clicks or scroll.
 */
const COINS = Array.from({ length: 13 }).map((_, i) => ({
  id: i,
  left: `${(i * 47) % 100}%`,       // spread deterministically, avoids clustering
  size: 18 + ((i * 13) % 34),        // 18–52px
  duration: 9 + ((i * 7) % 10),      // 9–19s fall time
  delay: -((i * 3.7) % 18),          // negative = already mid-fall on load, staggered
  spin: i % 2 === 0 ? 1 : -1,
  opacity: 0.35 + ((i % 5) * 0.09),
}))

export default function CoinRain() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10" aria-hidden="true">
      {COINS.map((c) => (
        <img
          key={c.id}
          src="/coin.svg"
          alt=""
          className="absolute top-0 coin-rain-item"
          style={{
            left: c.left,
            width: c.size,
            height: c.size,
            opacity: c.opacity,
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
            '--spin-dir': c.spin,
          }}
        />
      ))}
    </div>
  )
}
