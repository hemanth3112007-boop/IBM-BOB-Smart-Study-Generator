import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen, Zap, TrendingUp, Target, Calendar, MessageSquare,
  Clock, FileText, Award, ArrowRight, Flame, Brain, BarChart3
} from 'lucide-react'
import { RadialBarChart, RadialBar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'
import { useAuthStore } from '../store'
import { performanceApi } from '../utils/api'
import { StatCard, Badge, AiBadge, PageLoader } from '../components/ui'
import { formatDate, formatDuration } from '../utils/helpers'

const DEMO_DASHBOARD = {
  stats: {
    total_study_hours: 42,
    topics_completed: 28,
    quiz_accuracy: 73,
    study_streak: 7,
    documents_uploaded: 12,
    flashcards_reviewed: 156,
  },
  weekly_progress: [
    { day: 'Mon', hours: 2.5 }, { day: 'Tue', hours: 3 },
    { day: 'Wed', hours: 1.5 }, { day: 'Thu', hours: 4 },
    { day: 'Fri', hours: 2 }, { day: 'Sat', hours: 3.5 },
    { day: 'Sun', hours: 1 },
  ],
  subject_performance: [
    { subject: 'Mathematics', score: 82, color: '#6366f1' },
    { subject: 'Physics', score: 68, color: '#8b5cf6' },
    { subject: 'Chemistry', score: 55, color: '#a855f7' },
    { subject: 'CS', score: 91, color: '#06b6d4' },
  ],
  upcoming_sessions: [
    { subject: 'Physics', topic: 'Thermodynamics', duration: 90, scheduled_at: new Date(Date.now() + 86400000).toISOString() },
    { subject: 'Chemistry', topic: 'Organic Reactions', duration: 60, scheduled_at: new Date(Date.now() + 172800000).toISOString() },
    { subject: 'Mathematics', topic: 'Integration', duration: 120, scheduled_at: new Date(Date.now() + 259200000).toISOString() },
  ],
  weak_topics: ['Thermodynamics', 'Organic Chemistry', 'Trigonometry'],
  readiness_score: 68,
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-[#1a1830] border border-[#2d2b4e] rounded-lg px-3 py-2 text-xs">
        <p className="text-gray-400">{label}</p>
        <p className="text-white font-semibold">{payload[0].value}h</p>
      </div>
    )
  }
  return null
}

export default function Dashboard() {
  const { user, isDemo } = useAuthStore()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemo) {
      setData(DEMO_DASHBOARD)
      setLoading(false)
      return
    }
    performanceApi.getDashboard()
      .then(setData)
      .catch(() => setData(DEMO_DASHBOARD))
      .finally(() => setLoading(false))
  }, [isDemo])

  if (loading) return <PageLoader />

  const { stats, weekly_progress, subject_performance, upcoming_sessions, weak_topics, readiness_score } = data

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-400 text-sm mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            {user?.exam_target && ` · 📅 ${user.exam_target}`}
          </p>
        </div>
        <div className="flex gap-3">
          <AiBadge isDemo={isDemo} />
          <button onClick={() => navigate('/app/tutor')} className="btn-primary flex items-center gap-2 text-sm">
            <MessageSquare size={15} /> Ask AI Tutor
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock} label="Study Hours" value={`${stats.total_study_hours}h`} change={12} color="indigo" />
        <StatCard icon={BookOpen} label="Topics Done" value={stats.topics_completed} change={5} color="purple" />
        <StatCard icon={Target} label="Quiz Accuracy" value={`${stats.quiz_accuracy}%`} change={-3} color="green" />
        <StatCard icon={Flame} label="Study Streak" value={`${stats.study_streak} days`} color="amber" />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Weekly Chart */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-white">Weekly Study Hours</h2>
            <span className="text-xs text-gray-500">This week</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weekly_progress} barSize={28}>
              <XAxis dataKey="day" stroke="#4b5563" tick={{ fill: '#6b7280', fontSize: 12 }} />
              <YAxis stroke="#4b5563" tick={{ fill: '#6b7280', fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="hours" fill="#6366f1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Readiness Score */}
        <div className="card flex flex-col items-center justify-center gap-3">
          <h2 className="font-semibold text-white self-start">Readiness Score</h2>
          <div className="relative w-36 h-36">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" data={[{ value: readiness_score, fill: '#6366f1' }]} startAngle={90} endAngle={-270}>
                <RadialBar dataKey="value" cornerRadius={8} background={{ fill: '#2d2b4e' }} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-white">{readiness_score}</span>
              <span className="text-xs text-gray-400">/ 100</span>
            </div>
          </div>
          <div className="text-center">
            <Badge color={readiness_score >= 70 ? 'green' : readiness_score >= 50 ? 'amber' : 'red'}>
              {readiness_score >= 70 ? 'On Track' : readiness_score >= 50 ? 'Needs Effort' : 'At Risk'}
            </Badge>
            <p className="text-xs text-gray-500 mt-2">Based on {stats.topics_completed} topics studied</p>
          </div>
        </div>
      </div>

      {/* Subject Performance + Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Subject Performance */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4">Subject Performance</h2>
          <div className="space-y-3">
            {subject_performance.map(({ subject, score, color }) => (
              <div key={subject}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-gray-300">{subject}</span>
                  <span className="text-white font-semibold">{score}%</span>
                </div>
                <div className="w-full bg-[#2d2b4e] rounded-full h-2">
                  <div className="h-2 rounded-full transition-all duration-700" style={{ width: `${score}%`, background: color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Upcoming Sessions</h2>
            <button onClick={() => navigate('/app/planner')} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              View all <ArrowRight size={12} />
            </button>
          </div>
          <div className="space-y-3">
            {upcoming_sessions.map((s, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-[#16142a] rounded-xl">
                <div className="w-9 h-9 rounded-lg bg-indigo-500/15 flex items-center justify-center flex-shrink-0">
                  <Calendar size={16} className="text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{s.topic}</p>
                  <p className="text-xs text-gray-500">{s.subject} · {formatDuration(s.duration)}</p>
                </div>
                <span className="text-xs text-gray-500">{formatDate(s.scheduled_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weak Topics */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Brain size={18} className="text-red-400" />
            <h2 className="font-semibold text-white">Weak Areas — Priority Revision</h2>
          </div>
          <button onClick={() => navigate('/app/analytics')} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
            Full Analysis <ArrowRight size={12} />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {weak_topics.map(t => (
            <span key={t} className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400 font-medium">
              ⚠ {t}
            </span>
          ))}
          {weak_topics.length === 0 && <p className="text-gray-500 text-sm">No weak areas detected yet. Take some quizzes!</p>}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Upload Material', icon: FileText, to: '/app/materials', color: 'from-indigo-500/10 to-indigo-600/5 border-indigo-500/20' },
          { label: 'Generate Notes', icon: Brain, to: '/app/notes', color: 'from-purple-500/10 to-purple-600/5 border-purple-500/20' },
          { label: 'Practice Quiz', icon: Target, to: '/app/exam', color: 'from-green-500/10 to-green-600/5 border-green-500/20' },
          { label: 'Study Planner', icon: Calendar, to: '/app/planner', color: 'from-amber-500/10 to-amber-600/5 border-amber-500/20' },
        ].map(({ label, icon: Icon, to, color }) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            className={`card border bg-gradient-to-br ${color} hover:scale-105 transition-transform duration-200 text-center p-4 flex flex-col items-center gap-2`}
          >
            <Icon size={22} className="text-indigo-400" />
            <span className="text-sm font-medium text-gray-300">{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
