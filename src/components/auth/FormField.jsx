export default function FormField({ icon: Icon, error, ...props }) {
  return (
    <div>
      <div className="glass flex items-center gap-2.5 px-4 py-3 focus-within:ring-2" style={{ borderRadius: 'var(--radius-sm)' }}>
        {Icon && <Icon size={16} className="opacity-50 shrink-0" />}
        <input
          {...props}
          className="flex-1 bg-transparent text-sm outline-none placeholder:opacity-50"
        />
      </div>
      {error && <p className="text-xs mt-1.5 pl-1" style={{ color: 'var(--pw-coral-400)' }}>{error}</p>}
    </div>
  )
}
