export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="glass p-12 text-center">
      {Icon && <Icon size={28} className="mx-auto mb-3 opacity-40" />}
      <p className="font-semibold mb-1">{title}</p>
      <p className="text-sm opacity-60 mb-5 max-w-sm mx-auto">{description}</p>
      {action}
    </div>
  )
}
