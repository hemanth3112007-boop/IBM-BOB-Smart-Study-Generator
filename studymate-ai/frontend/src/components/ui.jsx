import clsx from 'clsx'

export function Spinner({ size = 'md', className }) {
  const s = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-10 h-10' }[size]
  return (
    <svg className={clsx('animate-spin text-indigo-400', s, className)} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

export function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <Spinner size="lg" />
      <p className="text-gray-500 text-sm animate-pulse">Loading…</p>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center mb-4">
        {Icon && <Icon size={28} className="text-indigo-400" />}
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      {description && <p className="text-gray-400 text-sm max-w-sm mb-6">{description}</p>}
      {action}
    </div>
  )
}

export function Badge({ children, color = 'default', className }) {
  const colors = {
    default: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/20',
    green:   'bg-green-500/15 text-green-400 border-green-500/20',
    amber:   'bg-amber-500/15 text-amber-400 border-amber-500/20',
    red:     'bg-red-500/15 text-red-400 border-red-500/20',
    purple:  'bg-purple-500/15 text-purple-400 border-purple-500/20',
    cyan:    'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
  }
  return (
    <span className={clsx('badge border', colors[color] || colors.default, className)}>
      {children}
    </span>
  )
}

export function ProgressBar({ value, max = 100, color = 'indigo', className }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  const colors = {
    indigo: 'bg-indigo-500', purple: 'bg-purple-500',
    green: 'bg-green-500', amber: 'bg-amber-500', red: 'bg-red-500', cyan: 'bg-cyan-500'
  }
  return (
    <div className={clsx('w-full bg-[#2d2b4e] rounded-full h-2', className)}>
      <div
        className={clsx('h-2 rounded-full transition-all duration-500', colors[color] || colors.indigo)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, change, color = 'indigo' }) {
  const bg = {
    indigo: 'from-indigo-500/10 to-indigo-600/5 border-indigo-500/20',
    purple: 'from-purple-500/10 to-purple-600/5 border-purple-500/20',
    green:  'from-green-500/10 to-green-600/5 border-green-500/20',
    amber:  'from-amber-500/10 to-amber-600/5 border-amber-500/20',
    cyan:   'from-cyan-500/10 to-cyan-600/5 border-cyan-500/20',
  }
  const iconColor = {
    indigo: 'text-indigo-400 bg-indigo-500/15',
    purple: 'text-purple-400 bg-purple-500/15',
    green:  'text-green-400 bg-green-500/15',
    amber:  'text-amber-400 bg-amber-500/15',
    cyan:   'text-cyan-400 bg-cyan-500/15',
  }
  return (
    <div className={clsx('card bg-gradient-to-br border', bg[color] || bg.indigo)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm mb-1">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {change !== undefined && (
            <p className={clsx('text-xs mt-1', change >= 0 ? 'text-green-400' : 'text-red-400')}>
              {change >= 0 ? '↑' : '↓'} {Math.abs(change)}% this week
            </p>
          )}
        </div>
        {Icon && (
          <div className={clsx('p-2.5 rounded-xl', iconColor[color] || iconColor.indigo)}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  )
}

export function AiBadge({ isDemo }) {
  return (
    <span className={clsx(
      'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border',
      isDemo
        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
    )}>
      <span className={clsx('w-1.5 h-1.5 rounded-full', isDemo ? 'bg-amber-400' : 'bg-indigo-400')} />
      {isDemo ? 'Simulated AI Output' : 'IBM watsonx.ai'}
    </span>
  )
}

export function Modal({ open, onClose, title, children, size = 'md' }) {
  if (!open) return null
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={clsx('w-full bg-[#1a1830] border border-[#2d2b4e] rounded-2xl shadow-2xl', widths[size])}>
        <div className="flex items-center justify-between p-5 border-b border-[#2d2b4e]">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="btn-ghost p-1.5">✕</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
