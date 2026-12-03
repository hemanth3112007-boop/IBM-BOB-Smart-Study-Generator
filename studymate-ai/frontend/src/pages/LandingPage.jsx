import { useNavigate } from 'react-router-dom'
import { Sparkles, Brain, Zap, Target, BookOpen, BarChart3, MessageSquare, Calendar, ArrowRight, CheckCircle } from 'lucide-react'
import { useAuthStore } from '../store'

const features = [
  { icon: Brain, title: 'AI Notes Generator', desc: 'Transform any document into structured study notes, summaries, and key concepts instantly.' },
  { icon: MessageSquare, title: 'Personal AI Tutor', desc: 'Ask anything about your uploaded materials. Get cited, context-aware answers via RAG.' },
  { icon: Target, title: 'Exam Intelligence', desc: 'Upload past papers to identify high-frequency topics and generate practice questions.' },
  { icon: Calendar, title: 'Adaptive Study Planner', desc: 'AI-generated schedules that adjust based on your performance and exam timeline.' },
  { icon: Zap, title: 'Flashcard Generator', desc: 'Auto-generated spaced-repetition flashcards from your study materials.' },
  { icon: BarChart3, title: 'Performance Analytics', desc: 'Track weak areas, study streaks, quiz accuracy, and overall exam readiness.' },
]

const techBadges = [
  'IBM watsonx.ai', 'IBM Granite LLM', 'IBM Langflow', 'RAG Pipeline',
  'ChromaDB', 'FastAPI', 'React + Vite', 'Tailwind CSS'
]

export default function LandingPage() {
  const navigate = useNavigate()
  const { loginDemo } = useAuthStore()

  const handleDemo = () => {
    loginDemo()
    navigate('/app/dashboard')
  }

  return (
    <div className="min-h-screen bg-[#0f0e1a] text-white">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-[#0f0e1a]/80 backdrop-blur-md border-b border-[#2d2b4e]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <div>
              <span className="font-bold text-white text-sm">STUDYMATE AI</span>
              <span className="hidden sm:block text-[10px] text-indigo-400">Autonomous Learning</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/login')} className="btn-secondary text-sm py-2">Sign In</button>
            <button onClick={handleDemo} className="btn-primary text-sm py-2 flex items-center gap-1.5">
              <Zap size={14} /> Try Demo
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-sm text-indigo-400 font-medium mb-8">
            <Sparkles size={12} /> Powered by IBM watsonx.ai &amp; IBM Granite
          </div>
          <h1 className="text-5xl sm:text-7xl font-black leading-tight tracking-tight">
            <span className="text-white">Your Autonomous</span><br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Learning Companion
            </span>
          </h1>
          <p className="mt-6 text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Upload your study materials and let AI transform them into personalized notes,
            flashcards, mind maps, exam strategies, and adaptive study plans.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={handleDemo} className="btn-primary text-base px-8 py-3.5 flex items-center justify-center gap-2">
              <Zap size={18} /> Launch Demo
              <ArrowRight size={16} />
            </button>
            <button onClick={() => navigate('/login')} className="btn-secondary text-base px-8 py-3.5 flex items-center justify-center gap-2">
              <BookOpen size={18} /> Create Account
            </button>
          </div>
          <p className="mt-4 text-xs text-gray-600">No credit card required · Demo uses simulated IBM AI outputs</p>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-[#13122a]/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-white mb-3">Everything You Need to Ace Your Exams</h2>
          <p className="text-gray-400 text-center mb-12">7 specialized AI agents working together for your success</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card hover:border-indigo-500/40 transition-all duration-200 group">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4 group-hover:border-indigo-500/40 transition-all">
                  <Icon size={20} className="text-indigo-400" />
                </div>
                <h3 className="font-semibold text-white mb-2">{title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="py-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-white mb-3">Built on Enterprise-Grade Technology</h2>
          <p className="text-gray-400 text-sm mb-8">IBM AI at the core, modern web stack at the edges</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {techBadges.map(t => (
              <span key={t} className="px-4 py-1.5 bg-[#1a1830] border border-[#2d2b4e] rounded-full text-sm text-gray-300 font-medium hover:border-indigo-500/40 transition-all">
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <div className="card border-indigo-500/30 bg-gradient-to-br from-indigo-600/10 to-purple-600/5">
            <h2 className="text-3xl font-bold text-white mb-3">Start Learning Smarter Today</h2>
            <p className="text-gray-400 mb-6">Upload your first document and watch AI transform your study experience</p>
            <button onClick={handleDemo} className="btn-primary text-base px-8 py-3.5 inline-flex items-center gap-2">
              <Sparkles size={18} /> Try Demo — No Setup Required
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#2d2b4e] py-8 text-center text-gray-600 text-sm">
        <p>STUDYMATE AI · Built with IBM watsonx.ai &amp; IBM Langflow</p>
        <p className="mt-1 text-xs">AI-generated content is for educational purposes. Always verify critical information.</p>
      </footer>
    </div>
  )
}
