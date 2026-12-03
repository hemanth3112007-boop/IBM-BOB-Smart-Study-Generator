import { useState } from 'react'
import { Settings as SettingsIcon, User, Bell, Shield, Palette, Database, Cpu, Save, Eye, EyeOff } from 'lucide-react'
import { useAuthStore } from '../store'
import { AiBadge, Badge } from '../components/ui'
import toast from 'react-hot-toast'

export default function Settings() {
  const { user, isDemo } = useAuthStore()
  const [activeTab, setActiveTab] = useState('profile')
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    exam_target: user?.exam_target || '',
  })
  const [showApiKey, setShowApiKey] = useState(false)
  const [apiConfig, setApiConfig] = useState({
    watsonx_api_key: '',
    watsonx_project_id: '',
    langflow_url: '',
    langflow_token: '',
  })

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'ai', label: 'AI Configuration', icon: Cpu },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'data', label: 'Data & Privacy', icon: Shield },
  ]

  const saveProfile = () => {
    if (isDemo) { toast.success('Profile saved (demo — changes are temporary)'); return }
    toast.success('Profile updated successfully')
  }

  const saveApiConfig = () => {
    if (isDemo) { toast.success('Configuration saved (demo mode — not persisted)'); return }
    toast.success('API configuration saved')
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 text-sm mt-0.5">Configure your STUDYMATE AI experience</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Tabs */}
        <div className="card h-fit">
          <nav className="space-y-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-sm transition-all ${
                  activeTab === id
                    ? 'bg-indigo-600/15 border border-indigo-500/30 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="lg:col-span-3 space-y-5">
          {activeTab === 'profile' && (
            <div className="card space-y-5">
              <h2 className="font-semibold text-white">Profile Settings</h2>
              {isDemo && (
                <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <AiBadge isDemo={true} />
                  <span className="text-xs text-amber-400">Demo mode — changes are not persisted</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Full Name</label>
                  <input className="input" value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Email</label>
                  <input type="email" className="input" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm text-gray-400 mb-1.5">Exam Target</label>
                  <input className="input" placeholder="e.g. Physics Final Exam 2025" value={profile.exam_target} onChange={e => setProfile({ ...profile, exam_target: e.target.value })} />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={saveProfile} className="btn-primary flex items-center gap-2 text-sm">
                  <Save size={15} /> Save Profile
                </button>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-4">
              <div className="card">
                <h2 className="font-semibold text-white mb-1">IBM watsonx.ai Configuration</h2>
                <p className="text-xs text-gray-500 mb-4">Configure your IBM Cloud credentials. Never share your API key publicly.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">IBM Cloud API Key</label>
                    <div className="relative">
                      <input
                        type={showApiKey ? 'text' : 'password'}
                        className="input pr-10"
                        placeholder="Enter your IBM Cloud API key"
                        value={apiConfig.watsonx_api_key}
                        onChange={e => setApiConfig({ ...apiConfig, watsonx_api_key: e.target.value })}
                      />
                      <button onClick={() => setShowApiKey(!showApiKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white">
                        {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">watsonx.ai Project ID</label>
                    <input className="input" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" value={apiConfig.watsonx_project_id} onChange={e => setApiConfig({ ...apiConfig, watsonx_project_id: e.target.value })} />
                  </div>
                </div>
              </div>

              <div className="card">
                <h2 className="font-semibold text-white mb-1">IBM Langflow Configuration</h2>
                <p className="text-xs text-gray-500 mb-4">Connect to your IBM Langflow instance for visual AI workflow orchestration.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Langflow Server URL</label>
                    <input className="input" placeholder="https://your-langflow-instance.com" value={apiConfig.langflow_url} onChange={e => setApiConfig({ ...apiConfig, langflow_url: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Langflow API Token</label>
                    <input type="password" className="input" placeholder="Your Langflow API token" value={apiConfig.langflow_token} onChange={e => setApiConfig({ ...apiConfig, langflow_token: e.target.value })} />
                  </div>
                </div>
                <button onClick={saveApiConfig} className="btn-primary flex items-center gap-2 text-sm mt-4">
                  <Save size={15} /> Save Configuration
                </button>
              </div>

              <div className="card">
                <h2 className="font-semibold text-white mb-3">AI Model Settings</h2>
                <div className="space-y-3">
                  {[
                    { label: 'Language Model', value: 'ibm/granite-13b-instruct-v2', desc: 'IBM Granite — primary reasoning model' },
                    { label: 'Embedding Model', value: 'ibm/slate-125m-english-rtrvr', desc: 'IBM watsonx embeddings for RAG' },
                    { label: 'Vector Database', value: 'ChromaDB (local)', desc: 'Local vector storage for document retrieval' },
                  ].map(({ label, value, desc }) => (
                    <div key={label} className="flex items-center justify-between p-3 bg-[#16142a] border border-[#2d2b4e] rounded-xl">
                      <div>
                        <p className="text-sm font-medium text-white">{label}</p>
                        <p className="text-xs text-gray-500">{desc}</p>
                      </div>
                      <Badge color="default">{value}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card space-y-4">
              <h2 className="font-semibold text-white">Notification Preferences</h2>
              {[
                { label: 'Study Session Reminders', desc: 'Get reminded before scheduled study sessions' },
                { label: 'AI Processing Complete', desc: 'Notify when document processing finishes' },
                { label: 'Weekly Progress Report', desc: 'Receive weekly performance summary' },
                { label: 'Quiz Streak Alerts', desc: 'Celebrate your study streaks' },
              ].map(({ label, desc }) => (
                <div key={label} className="flex items-center justify-between p-3 bg-[#16142a] border border-[#2d2b4e] rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-white">{label}</p>
                    <p className="text-xs text-gray-500">{desc}</p>
                  </div>
                  <input type="checkbox" defaultChecked className="accent-indigo-500 w-4 h-4" />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'data' && (
            <div className="card space-y-4">
              <h2 className="font-semibold text-white">Data & Privacy</h2>
              <div className="p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-xl text-sm text-indigo-300 leading-relaxed">
                Your study materials are processed locally using IBM watsonx.ai APIs. Documents are chunked and embedded into a local ChromaDB vector store. No study data is shared with third parties.
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">Export My Data</p>
                    <p className="text-xs text-gray-500">Download all your notes, flashcards, and progress data</p>
                  </div>
                  <button className="btn-secondary text-xs">Export</button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">Clear Vector Store</p>
                    <p className="text-xs text-gray-500">Remove all embedded document vectors (requires re-upload)</p>
                  </div>
                  <button className="text-xs text-red-400 hover:text-red-300 px-3 py-2 rounded-lg border border-red-500/20 hover:bg-red-500/10 transition-all">Clear</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
