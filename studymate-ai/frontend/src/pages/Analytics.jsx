import { useEffect, useState } from 'react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Cell, PieChart, Pie, Legend
} from 'recharts'
import { BarChart3, Brain, TrendingUp, Target, Flame, Clock, Award, ArrowRight } from 'lucide-react'
import { performanceApi } from '../utils/api'
import { useAuthStore } from '../store'
import { AiBadge, Badge, StatCard, PageLoader } from '../components/ui'
import { getScoreBadge } from '../utils/helpers'

const DEMO_DATA = {
  stats: { total_hours: 42, quiz_accuracy: 73, topics_done: 28, streak: 7, documents: 12, flashcards: 156 },
  weekly: [
    { week: 'Week 1', hours: 12, quizzes: 4 }, { week: 'Week 2', hours: 15, quizzes: 6 },
    { week: 'Week 3', hours: 10, quizzes: 3 }, { week: 'Week 4', hours: 18, quizzes: 8 },
  ],
  subjects: [
    { subject: 'Mathematics', score: 82, questions: 45, correct: 37 },
    { subject: 'Physics', score: 68, questions: 50, correct: 34 },
    { subject: 'Chemistry', score: 55, questions: 40, correct: 22 },
    { subject: 'CS', score: 91, questions: 35, correct: 32 },
  ],
  radar: [
    { topic: 'Mechanics', score: 80 }, { topic: 'Thermodynamics', score: 60 },
    { topic: 'Electrostatics', score: 72 }, { topic: 'Optics', score: 85 },
    { topic: 'Modern Physics', score: 55 }, { topic: 'Waves', score: 68 },
  ],
  weak_topics: [
    { topic: 'Thermodynamics', attempts: 12, accuracy: 50, recommendation: 'Review entropy and Carnot cycle' },
    { topic: 'Organic Chemistry', attempts: 8, accuracy: 42, recommendation: 'Focus on reaction mechanisms' },
    { topic: 'Trigonometry', attempts: 15, accuracy: 46, recommendation: 'Practice integration with trig substitution' },
  ],
  strong_topics: [
    { topic: 'Newton\'s Laws', accuracy: 92 },
    { topic: 'Electrostatics', accuracy: 88 },
    { topic: 'Data Structures', accuracy: 94 },
  ],
  recent_quizzes: [
    { subject: 'Physics', topic: 'Mechanics', score: 80, questions: 10, date: new Date(Date.now() - 86400000).toISOString() },
    { subject: 'Chemistry', topic: 'Organic', score: 50, questions: 8, date: new Date(Date.now() - 2*86400000).toISOString() },
    { subject: 'Mathematics', topic: 'Integration', score: 90, questions: 12, date: new Date(Date.now() - 3*86400000).toISOString() },
  ],
}

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#1a1830] border border-[#2d2b4e] rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}{p.name.includes('score') || p.name.includes('accuracy') ? '%' : p.name.includes('hours') ? 'h' : ''}</strong></p>
      ))}
    </div>
  )
}

export default function Analytics() {
  const { isDemo } = useAuthStore()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemo) { setData(DEMO_DATA); setLoading(false); return }
    performanceApi.getDashboard()
      .then(d => { setData(d || DEMO_DATA); setLoading(false) })
      .catch(() => { setData(DEMO_DATA); setLoading(false) })
  }, [isDemo])

  if (loading) return <PageLoader />

  const { stats, weekly, subjects, radar, weak_topics, strong_topics, recent_quizzes } = data

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Performance Analytics</h1>
          <p className="text-gray-400 text-sm mt-0.5">Track your progress, identify gaps, and optimize your study strategy</p>
        </div>
        <AiBadge isDemo={isDemo} />
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Study Hours', value: `${stats.total_hours}h`, icon: Clock, color: 'indigo' },
          { label: 'Quiz Accuracy', value: `${stats.quiz_accuracy}%`, icon: Target, color: 'green' },
          { label: 'Topics Done', value: stats.topics_done, icon: Award, color: 'purple' },
          { label: 'Study Streak', value: `${stats.streak}d`, icon: Flame, color: 'amber' },
          { label: 'Documents', value: stats.documents, icon: BarChart3, color: 'cyan' },
          { label: 'Flashcards', value: stats.flashcards, icon: Brain, color: 'indigo' },
        ].map(({ label, value, icon: Icon, color }) => (
          <StatCard key={label} icon={Icon} label={label} value={value} color={color} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Weekly Progress */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4">Weekly Progress</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weekly}>
              <XAxis dataKey="week" stroke="#4b5563" tick={{ fill: '#6b7280', fontSize: 11 }} />
              <YAxis stroke="#4b5563" tick={{ fill: '#6b7280', fontSize: 11 }} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="hours" name="Study hours" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="quizzes" name="Quizzes" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar Chart */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4">Topic Mastery Radar</h2>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radar}>
              <PolarGrid stroke="#2d2b4e" />
              <PolarAngleAxis dataKey="topic" tick={{ fill: '#9ca3af', fontSize: 10 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 9 }} />
              <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Subject Performance */}
      <div className="card">
        <h2 className="font-semibold text-white mb-4">Subject-wise Performance</h2>
        <div className="space-y-4">
          {subjects.map(({ subject, score, questions, correct }) => {
            const badge = getScoreBadge(score)
            return (
              <div key={subject}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-white">{subject}</span>
                    <span className={`badge ${badge.color}`}>{badge.label}</span>
                  </div>
                  <div className="flex gap-4 text-xs text-gray-500">
                    <span>{correct}/{questions} correct</span>
                    <span className="text-white font-semibold">{score}%</span>
                  </div>
                </div>
                <div className="w-full bg-[#2d2b4e] rounded-full h-2.5">
                  <div
                    className="h-2.5 rounded-full transition-all duration-700"
                    style={{
                      width: `${score}%`,
                      background: score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444'
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Weak / Strong Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Weak Topics */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Brain size={18} className="text-red-400" />
            <h2 className="font-semibold text-white">Weak Areas — Need Revision</h2>
          </div>
          <div className="space-y-3">
            {weak_topics.map(({ topic, attempts, accuracy, recommendation }) => (
              <div key={topic} className="p-3 bg-red-500/5 border border-red-500/15 rounded-xl">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-white">{topic}</span>
                  <span className="text-sm font-bold text-red-400">{accuracy}%</span>
                </div>
                <p className="text-xs text-gray-500 mb-2">{attempts} attempts</p>
                <p className="text-xs text-amber-400">💡 {recommendation}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Strong Topics */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Award size={18} className="text-green-400" />
            <h2 className="font-semibold text-white">Strong Topics — Keep It Up!</h2>
          </div>
          <div className="space-y-3">
            {strong_topics.map(({ topic, accuracy }) => (
              <div key={topic} className="p-3 bg-green-500/5 border border-green-500/15 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">{topic}</span>
                  <span className="text-sm font-bold text-green-400">{accuracy}%</span>
                </div>
                <div className="mt-2 w-full bg-[#2d2b4e] rounded-full h-1.5">
                  <div className="h-1.5 rounded-full bg-green-500 transition-all" style={{ width: `${accuracy}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Recent Quizzes */}
          <h3 className="font-semibold text-white mt-5 mb-3 text-sm">Recent Quiz Results</h3>
          <div className="space-y-2">
            {recent_quizzes.map((q, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-[#16142a] rounded-xl text-sm">
                <div className="flex-1">
                  <p className="font-medium text-white">{q.topic}</p>
                  <p className="text-xs text-gray-500">{q.subject}</p>
                </div>
                <span className={`font-bold ${q.score >= 80 ? 'text-green-400' : q.score >= 60 ? 'text-amber-400' : 'text-red-400'}`}>
                  {q.score}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
