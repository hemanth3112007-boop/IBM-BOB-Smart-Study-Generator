import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Eye, EyeOff, Zap } from 'lucide-react'
import { useAuthStore } from '../store'
import { authApi } from '../utils/api'
import toast from 'react-hot-toast'
import { Spinner } from '../components/ui'

export default function LoginPage() {
  const [mode, setMode] = useState('login') // login | register
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login, loginDemo } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        const res = await authApi.login(form.email, form.password)
        login(res.user, res.access_token)
        navigate('/app/dashboard')
      } else {
        const res = await authApi.register({ name: form.name, email: form.email, password: form.password })
        login(res.user, res.access_token)
        navigate('/app/dashboard')
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDemo = () => {
    loginDemo()
    navigate('/app/dashboard')
    toast.success('Welcome! You\'re in demo mode with sample data.')
  }

  return (
    <div className="min-h-screen bg-[#0f0e1a] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 items-center justify-center mb-4">
            <Sparkles size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">STUDYMATE AI</h1>
          <p className="text-gray-400 text-sm mt-1">Your Autonomous Learning Companion</p>
        </div>

        <div className="card">
          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-[#16142a] rounded-xl mb-6">
            {['login', 'register'].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                  mode === m ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">Full Name</label>
                <input
                  className="input"
                  placeholder="Alex Johnson"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
            )}
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Email</label>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <Spinner size="sm" /> : (mode === 'login' ? 'Sign In' : 'Create Account')}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#2d2b4e]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-[#1a1830] px-3 text-xs text-gray-500">or</span>
            </div>
          </div>

          <button
            onClick={handleDemo}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-500/40 rounded-xl text-amber-400 text-sm font-medium transition-all"
          >
            <Zap size={16} /> Continue with Demo Account
          </button>
          <p className="text-xs text-gray-600 text-center mt-2">Uses simulated AI outputs · No real credentials needed</p>
        </div>

        <p className="text-center text-xs text-gray-600 mt-6">
          AI outputs are for educational use only. <br />
          Verify critical information with authoritative sources.
        </p>
      </div>
    </div>
  )
}
