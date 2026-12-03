export function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric'
  })
}

export function formatRelative(dateStr) {
  if (!dateStr) return '—'
  const now = new Date()
  const d = new Date(dateStr)
  const diff = now - d
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(dateStr)
}

export function formatDuration(minutes) {
  if (!minutes) return '0m'
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function truncate(str, n = 100) {
  if (!str) return ''
  return str.length > n ? str.slice(0, n) + '…' : str
}

export function getSubjectColor(subject) {
  const colors = {
    Mathematics: '#6366f1',
    Physics: '#8b5cf6',
    Chemistry: '#a855f7',
    Biology: '#22c55e',
    'Computer Science': '#06b6d4',
    History: '#f59e0b',
    Geography: '#10b981',
    English: '#ec4899',
    Economics: '#f97316',
    Default: '#6366f1',
  }
  return colors[subject] || colors.Default
}

export function getScoreColor(score) {
  if (score >= 80) return 'text-green-400'
  if (score >= 60) return 'text-yellow-400'
  return 'text-red-400'
}

export function getScoreBadge(score) {
  if (score >= 80) return { label: 'Strong', color: 'bg-green-500/20 text-green-400' }
  if (score >= 60) return { label: 'Average', color: 'bg-yellow-500/20 text-yellow-400' }
  return { label: 'Needs Work', color: 'bg-red-500/20 text-red-400' }
}

export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max)
}
