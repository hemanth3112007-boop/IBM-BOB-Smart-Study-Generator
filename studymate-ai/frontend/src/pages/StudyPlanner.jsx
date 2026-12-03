import { useState, useEffect } from 'react'
import { Calendar, Sparkles, CheckSquare, Square, Clock, TrendingUp, Plus, ChevronRight } from 'lucide-react'
import { plannerApi } from '../utils/api'
import { useAuthStore } from '../store'
import { AiBadge, Badge, EmptyState, Spinner, ProgressBar, Modal } from '../components/ui'
import { formatDate, formatDuration, getSubjectColor } from '../utils/helpers'
import toast from 'react-hot-toast'

const DEMO_PLAN = {
  id: 1,
  exam_date: new Date(Date.now() + 30 * 86400000).toISOString(),
  created_at: new Date().toISOString(),
  total_days: 30,
  days_remaining: 30,
  schedule: [
    {
      date: new Date().toISOString(), day_label: 'Today',
      sessions: [
        { id: 1, subject: 'Physics', topic: 'Thermodynamics — Laws Review', duration: 90, priority: 'high', done: false },
        { id: 2, subject: 'Mathematics', topic: 'Integration Practice', duration: 60, priority: 'medium', done: true },
      ]
    },
    {
      date: new Date(Date.now() + 86400000).toISOString(), day_label: 'Tomorrow',
      sessions: [
        { id: 3, subject: 'Chemistry', topic: 'Organic Reactions — Mechanism', duration: 90, priority: 'high', done: false },
        { id: 4, subject: 'Physics', topic: 'Electrostatics', duration: 60, priority: 'medium', done: false },
        { id: 5, subject: 'Computer Science', topic: 'Sorting Algorithms', duration: 45, priority: 'low', done: false },
      ]
    },
    {
      date: new Date(Date.now() + 2 * 86400000).toISOString(), day_label: 'Day 3',
      sessions: [
        { id: 6, subject: 'Mathematics', topic: 'Differential Equations', duration: 120, priority: 'high', done: false },
        { id: 7, subject: 'Chemistry', topic: 'Thermochemistry', duration: 60, priority: 'medium', done: false },
      ]
    },
  ],
  weekly_hours: { Mathematics: 8, Physics: 10, Chemistry: 7, 'Computer Science': 5 },
}

const PRIORITY_COLORS = { high: 'red', medium: 'amber', low: 'default' }

export default function StudyPlanner() {
  const { isDemo } = useAuthStore()
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [form, setForm] = useState({
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
    exam_date: '',
    daily_hours: 4,
    preparation_level: 'intermediate',
    difficult_topics: '',
  })

  useEffect(() => {
    if (isDemo) {
      setPlan(DEMO_PLAN)
      setLoading(false)
      return
    }
    plannerApi.getActivePlan()
      .then(setPlan)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [isDemo])

  const generatePlan = async () => {
    setGenerating(true)
    try {
      if (isDemo) {
        await new Promise(r => setTimeout(r, 2000))
        setPlan(DEMO_PLAN)
        setSetupOpen(false)
        toast.success('Study plan generated (demo)')
      } else {
        const res = await plannerApi.generate(form)
        setPlan(res.plan)
        setSetupOpen(false)
        toast.success('Personalized study plan created!')
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setGenerating(false)
    }
  }

  const toggleTask = async (dayIdx, sessionId) => {
    if (isDemo) {
      setPlan(prev => ({
        ...prev,
        schedule: prev.schedule.map((day, di) =>
          di !== dayIdx ? day : {
            ...day,
            sessions: day.sessions.map(s => s.id === sessionId ? { ...s, done: !s.done } : s)
          }
        )
      }))
      return
    }
    try {
      await plannerApi.updateTask(sessionId, { done: true })
    } catch {}
  }

  const daysLeft = plan ? Math.max(0, Math.round((new Date(plan.exam_date) - new Date()) / 86400000)) : null

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Adaptive Study Planner</h1>
          <p className="text-gray-400 text-sm mt-0.5">AI-generated schedule that adapts to your performance</p>
        </div>
        <div className="flex gap-2">
          <AiBadge isDemo={isDemo} />
          <button onClick={() => setSetupOpen(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Sparkles size={15} /> {plan ? 'Regenerate Plan' : 'Create Plan'}
          </button>
        </div>
      </div>

      {!plan ? (
        <EmptyState
          icon={Calendar}
          title="No study plan yet"
          description="Tell us your exam date, subjects, and preparation level to get a personalized AI study schedule."
          action={
            <button onClick={() => setSetupOpen(true)} className="btn-primary flex items-center gap-2">
              <Sparkles size={16} /> Generate My Study Plan
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Plan Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card text-center">
              <p className="text-3xl font-black text-white">{daysLeft}</p>
              <p className="text-xs text-gray-500 mt-1">Days to Exam</p>
            </div>
            <div className="card text-center">
              <p className="text-3xl font-black text-indigo-400">
                {plan.schedule.reduce((a, d) => a + d.sessions.filter(s => s.done).length, 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">Sessions Done</p>
            </div>
            <div className="card text-center">
              <p className="text-3xl font-black text-white">
                {formatDate(plan.exam_date)}
              </p>
              <p className="text-xs text-gray-500 mt-1">Exam Date</p>
            </div>
            <div className="card text-center">
              <p className="text-3xl font-black text-green-400">
                {Math.round(
                  plan.schedule.reduce((a, d) => a + d.sessions.filter(s => s.done).length, 0) /
                  Math.max(1, plan.schedule.reduce((a, d) => a + d.sessions.length, 0)) * 100
                )}%
              </p>
              <p className="text-xs text-gray-500 mt-1">Completion</p>
            </div>
          </div>

          {/* Weekly Hours */}
          <div className="card">
            <h3 className="text-sm font-semibold text-white mb-4">Weekly Hours Allocation</h3>
            <div className="space-y-3">
              {Object.entries(plan.weekly_hours).map(([subj, hrs]) => (
                <div key={subj}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-gray-300">{subj}</span>
                    <span className="text-white font-medium">{hrs}h/week</span>
                  </div>
                  <ProgressBar value={hrs} max={Math.max(...Object.values(plan.weekly_hours))} />
                </div>
              ))}
            </div>
          </div>

          {/* Daily Schedule */}
          <div className="space-y-4">
            {plan.schedule.map((day, dayIdx) => {
              const totalMins = day.sessions.reduce((a, s) => a + s.duration, 0)
              const doneSessions = day.sessions.filter(s => s.done).length
              return (
                <div key={dayIdx} className="card">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-white">{day.day_label}</h3>
                      <p className="text-xs text-gray-500">{formatDate(day.date)} · {formatDuration(totalMins)} total</p>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-gray-400">{doneSessions}/{day.sessions.length}</span>
                      <ProgressBar value={doneSessions} max={day.sessions.length} className="w-20" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    {day.sessions.map(session => (
                      <div
                        key={session.id}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                          session.done
                            ? 'bg-green-500/5 border-green-500/20 opacity-70'
                            : 'bg-[#16142a] border-[#2d2b4e] hover:border-indigo-500/30'
                        }`}
                        onClick={() => toggleTask(dayIdx, session.id)}
                      >
                        <div className="flex-shrink-0">
                          {session.done
                            ? <CheckSquare size={18} className="text-green-400" />
                            : <Square size={18} className="text-gray-500" />}
                        </div>
                        <div
                          className="w-2 h-8 rounded-full flex-shrink-0"
                          style={{ background: getSubjectColor(session.subject) }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${session.done ? 'line-through text-gray-500' : 'text-white'}`}>
                            {session.topic}
                          </p>
                          <p className="text-xs text-gray-500">{session.subject}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge color={PRIORITY_COLORS[session.priority]}>{session.priority}</Badge>
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock size={11} /> {formatDuration(session.duration)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Setup Modal */}
      <Modal open={setupOpen} onClose={() => setSetupOpen(false)} title="Generate Study Plan" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Exam Date</label>
            <input type="date" className="input" value={form.exam_date} onChange={e => setForm({ ...form, exam_date: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Daily Study Hours</label>
            <select className="input" value={form.daily_hours} onChange={e => setForm({ ...form, daily_hours: parseInt(e.target.value) })}>
              {[2, 3, 4, 5, 6, 8].map(h => <option key={h} value={h}>{h} hours/day</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Preparation Level</label>
            <select className="input" value={form.preparation_level} onChange={e => setForm({ ...form, preparation_level: e.target.value })}>
              <option value="beginner">Beginner — Starting from scratch</option>
              <option value="intermediate">Intermediate — Some topics covered</option>
              <option value="advanced">Advanced — Need revision only</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Difficult Topics (comma separated)</label>
            <input className="input" placeholder="e.g. Thermodynamics, Organic Chemistry" value={form.difficult_topics} onChange={e => setForm({ ...form, difficult_topics: e.target.value })} />
          </div>
          <button
            onClick={generatePlan}
            disabled={generating}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {generating ? <><Spinner size="sm" /> Generating Plan…</> : <><Sparkles size={16} /> Generate Personalized Plan</>}
          </button>
        </div>
      </Modal>
    </div>
  )
}
