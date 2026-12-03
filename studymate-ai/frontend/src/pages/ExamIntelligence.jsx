import { useState, useEffect } from 'react'
import { Trophy, Upload, Sparkles, TrendingUp, AlertTriangle, CheckCircle, Target, BookOpen } from 'lucide-react'
import { examApi } from '../utils/api'
import { useAuthStore } from '../store'
import { AiBadge, Badge, EmptyState, Spinner, ProgressBar } from '../components/ui'
import FileUpload from '../components/FileUpload'
import { Modal } from '../components/ui'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'

const DEMO_ANALYSIS = {
  id: 1,
  exam_name: 'Physics Final Exam',
  analyzed_at: new Date().toISOString(),
  topic_frequencies: [
    { topic: 'Thermodynamics', frequency: 18, years_appeared: [2021, 2022, 2023, 2024], rank: 1, avg_marks: 12 },
    { topic: 'Mechanics & Newton\'s Laws', frequency: 15, years_appeared: [2020, 2021, 2022, 2023, 2024], rank: 2, avg_marks: 10 },
    { topic: 'Electrostatics', frequency: 12, years_appeared: [2021, 2023, 2024], rank: 3, avg_marks: 8 },
    { topic: 'Waves & Optics', frequency: 10, years_appeared: [2020, 2022, 2024], rank: 4, avg_marks: 7 },
    { topic: 'Modern Physics', frequency: 8, years_appeared: [2022, 2023], rank: 5, avg_marks: 6 },
    { topic: 'Magnetism', frequency: 7, years_appeared: [2020, 2021], rank: 6, avg_marks: 5 },
    { topic: 'Fluid Mechanics', frequency: 5, years_appeared: [2020, 2023], rank: 7, avg_marks: 4 },
    { topic: 'Semiconductor Devices', frequency: 4, years_appeared: [2024], rank: 8, avg_marks: 4 },
  ],
  syllabus_coverage: 85,
  total_questions_analyzed: 240,
  years_analyzed: 5,
  disclaimer: 'This analysis is based on historical question frequency only. It does NOT predict actual future exam content. Topic frequency is derived from past papers provided and may not represent official exam patterns.',
  sample_questions: [
    { topic: 'Thermodynamics', question: 'A Carnot engine operates between reservoirs at 500K and 300K. Calculate the efficiency and work done per cycle if 2000J is absorbed.', marks: 5, type: 'numerical' },
    { topic: 'Mechanics', question: 'State Newton\'s laws of motion and derive the expression for momentum conservation in a system of particles.', marks: 8, type: 'derivation' },
    { topic: 'Electrostatics', question: 'Two charges of +3μC and -2μC are placed 20cm apart. Find the electric potential at the midpoint.', marks: 3, type: 'numerical' },
  ]
}

export default function ExamIntelligence() {
  const { isDemo } = useAuthStore()
  const [analyses, setAnalyses] = useState([])
  const [currentAnalysis, setCurrentAnalysis] = useState(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [activeTab, setActiveTab] = useState('frequency') // frequency | questions | syllabus

  useEffect(() => {
    if (isDemo) {
      setAnalyses([DEMO_ANALYSIS])
      setCurrentAnalysis(DEMO_ANALYSIS)
      return
    }
    examApi.list().then(r => setAnalyses(r.analyses || [])).catch(() => {})
  }, [isDemo])

  const handleAnalyze = async () => {
    if (isDemo) {
      setAnalyzing(true)
      await new Promise(r => setTimeout(r, 2500))
      setCurrentAnalysis(DEMO_ANALYSIS)
      setAnalyzes([DEMO_ANALYSIS])
      setAnalyzing(false)
      setUploadOpen(false)
      toast.success('Analysis complete (demo)')
    }
  }

  const getImportanceColor = (rank) => {
    if (rank <= 2) return 'red'
    if (rank <= 4) return 'amber'
    return 'default'
  }
  const getImportanceLabel = (rank) => {
    if (rank <= 2) return 'Very High'
    if (rank <= 4) return 'High'
    if (rank <= 6) return 'Medium'
    return 'Low'
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Exam Intelligence</h1>
          <p className="text-gray-400 text-sm mt-0.5">Historical question frequency analysis — not future exam prediction</p>
        </div>
        <div className="flex gap-2">
          <AiBadge isDemo={isDemo} />
          <button onClick={() => setUploadOpen(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Upload size={15} /> Analyze Papers
          </button>
        </div>
      </div>

      {/* Disclaimer Banner */}
      <div className="flex items-start gap-3 p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl">
        <AlertTriangle size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-amber-400">Important Disclaimer</p>
          <p className="text-xs text-amber-300/70 mt-0.5">
            Topic frequency data is derived from past papers only. This tool helps identify historically frequent topics but does NOT predict or guarantee future exam content. Always follow official syllabus guidelines.
          </p>
        </div>
      </div>

      {!currentAnalysis ? (
        <EmptyState
          icon={Trophy}
          title="No analysis yet"
          description="Upload your syllabus and past question papers to get topic frequency analysis and practice questions."
          action={<button onClick={() => setUploadOpen(true)} className="btn-primary flex items-center gap-2"><Upload size={16} /> Upload Papers</button>}
        />
      ) : (
        <div className="space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Topics Found', value: currentAnalysis.topic_frequencies.length, icon: BookOpen },
              { label: 'Questions Analyzed', value: currentAnalysis.total_questions_analyzed, icon: Target },
              { label: 'Years Covered', value: currentAnalysis.years_analyzed, icon: TrendingUp },
              { label: 'Syllabus Coverage', value: `${currentAnalysis.syllabus_coverage}%`, icon: CheckCircle },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="card text-center">
                <Icon size={20} className="text-indigo-400 mx-auto mb-2" />
                <p className="text-xl font-bold text-white">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-[#1a1830] border border-[#2d2b4e] rounded-xl w-fit">
            {[['frequency', 'Topic Frequency'], ['questions', 'Practice Questions'], ['syllabus', 'Syllabus Topics']].map(([t, l]) => (
              <button key={t} onClick={() => setActiveTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === t ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'}`}>{l}</button>
            ))}
          </div>

          {activeTab === 'frequency' && (
            <div className="space-y-3">
              {currentAnalysis.topic_frequencies.map((tf) => (
                <div key={tf.topic} className="card">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/15 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-indigo-400">#{tf.rank}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-sm font-semibold text-white">{tf.topic}</span>
                        <Badge color={getImportanceColor(tf.rank)}>{getImportanceLabel(tf.rank)} Priority</Badge>
                      </div>
                      <ProgressBar value={tf.frequency} max={currentAnalysis.topic_frequencies[0].frequency} />
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-lg font-bold text-white">{tf.frequency}</p>
                      <p className="text-xs text-gray-500">questions</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-medium text-white">~{tf.avg_marks} marks</p>
                      <p className="text-xs text-gray-500">avg per paper</p>
                    </div>
                  </div>
                  <div className="mt-2 ml-12">
                    <p className="text-xs text-gray-500">
                      Appeared in: {tf.years_appeared.join(', ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'questions' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-400">
                Practice questions generated based on historical high-frequency topics. These are AI-generated examples for practice only.
              </p>
              {currentAnalysis.sample_questions.map((q, i) => (
                <div key={i} className="card">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <Badge color="default">{q.topic}</Badge>
                    <div className="flex gap-2">
                      <Badge color="purple">{q.type}</Badge>
                      <Badge color="amber">{q.marks} marks</Badge>
                    </div>
                  </div>
                  <p className="text-sm text-gray-200 leading-relaxed">{q.question}</p>
                </div>
              ))}
              <button className="btn-primary flex items-center gap-2 text-sm">
                <Sparkles size={14} /> Generate More Practice Questions
              </button>
            </div>
          )}

          {activeTab === 'syllabus' && (
            <div className="card">
              <h3 className="font-semibold text-white mb-4">Syllabus Topics by Priority</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {currentAnalysis.topic_frequencies.map(tf => (
                  <div key={tf.topic} className={`p-3 rounded-xl border ${tf.rank <= 2 ? 'bg-red-500/5 border-red-500/20' : tf.rank <= 4 ? 'bg-amber-500/5 border-amber-500/20' : 'bg-[#16142a] border-[#2d2b4e]'}`}>
                    <p className="text-sm font-medium text-white">{tf.topic}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{tf.frequency} questions · Rank #{tf.rank}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Upload Modal */}
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload for Analysis" size="lg">
        <div className="space-y-5">
          <div className="p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-xl text-sm text-indigo-300">
            Upload your <strong>syllabus</strong> and <strong>past question papers</strong> (PDF, DOCX). The AI agent will extract topics, calculate frequencies, and rank them by historical importance.
          </div>
          <FileUpload onUploaded={() => {}} />
          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {analyzing ? <><Spinner size="sm" /> Analyzing with AI…</> : <><Trophy size={16} /> Run Exam Intelligence Analysis</>}
          </button>
        </div>
      </Modal>
    </div>
  )
}
