import { useEffect, useRef } from 'react'

/**
 * Ambient cursor-follow glow, like the motionsites.ai references.
 * Desktop-only by nature (pointer:fine) -- silently no-ops on touch.
 */
export function CursorSpotlight() {
  const ref = useRef(null)

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    const el = ref.current
    const move = (e) => {
      el.style.setProperty('--sx', `${e.clientX}px`)
      el.style.setProperty('--sy', `${e.clientY}px`)
    }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [])

  return (
    <div
      ref={ref}
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        background:
          'radial-gradient(460px circle at var(--sx,50%) var(--sy,20%), rgba(217,181,106,0.10), transparent 65%)',
      }}
    />
  )
}

/**
 * Wrap any button/link in this to get the magnetic pull-toward-cursor
 * effect. Works with react-router <Link> -- pass it as `as`.
 */
export function Magnetic({ as: Comp = 'button', className = '', children, ...props }) {
  const ref = useRef(null)

  const onMouseMove = (e) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const relX = e.clientX - (r.left + r.width / 2)
    const relY = e.clientY - (r.top + r.height / 2)
    el.style.transform = `translate(${relX * 0.22}px, ${relY * 0.3}px)`
  }
  const onMouseLeave = () => {
    if (ref.current) ref.current.style.transform = 'translate(0,0)'
  }

  return (
    <Comp
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className={`transition-transform duration-150 ease-out inline-block ${className}`}
      {...props}
    >
      {children}
    </Comp>
  )
}
