import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import {
  LayoutDashboard, FolderOpen, FileText, CreditCard, GitBranch,
  Trophy, Calendar, MessageSquare, BarChart3, Settings,
  Menu, X, Bell, ChevronDown, Zap, LogOut, User, BookOpen,
  Sparkles
} from 'lucide-react'
import { useAuthStore, useAppStore } from '../store'
import clsx from 'clsx'

const navItems = [
  { to: '/app/dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/app/materials',  icon: FolderOpen,       label: 'Study Materials' },
  { to: '/app/notes',      icon: FileText,          label: 'AI Notes' },
  { to: '/app/flashcards', icon: CreditCard,        label: 'Flashcards' },
  { to: '/app/mindmaps',   icon: GitBranch,         label: 'Mind Maps' },
  { to: '/app/exam',       icon: Trophy,            label: 'Exam Intelligence' },
  { to: '/app/planner',    icon: Calendar,          label: 'Study Planner' },
  { to: '/app/tutor',      icon: MessageSquare,     label: 'AI Tutor' },
  { to: '/app/analytics',  icon: BarChart3,         label: 'Analytics' },
  { to: '/app/settings',   icon: Settings,          label: 'Settings' },
]

export default function AppLayout() {
  const { user, isDemo, logout } = useAuthStore()
  const { sidebarOpen, setSidebarOpen } = useAppStore()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0f0e1a]">
      {/* Sidebar */}
      <aside className={clsx(
        'flex flex-col bg-[#13122a] border-r border-[#2d2b4e] transition-all duration-300 z-30',
        'fixed inset-y-0 left-0 lg:relative',
        sidebarOpen ? 'w-64' : 'w-0 lg:w-16 overflow-hidden'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-[#2d2b4e] min-h-[64px]">
          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center">
            <Sparkles size={18} className="text-white" />
          </div>
          {sidebarOpen && (
            <div>
              <span className="font-bold text-white text-sm leading-none">STUDYMATE</span>
              <span className="block text-[10px] text-indigo-400 font-medium">AI Learning</span>
            </div>
          )}
        </div>

        {/* Demo Badge */}
        {isDemo && sidebarOpen && (
          <div className="mx-3 mt-3 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center gap-2">
            <Zap size={12} className="text-amber-400" />
            <span className="text-xs text-amber-400 font-medium">Demo Mode</span>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                clsx('sidebar-link', isActive && 'active')
              }
              title={!sidebarOpen ? label : undefined}
            >
              <Icon size={18} className="flex-shrink-0" />
              {sidebarOpen && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User area */}
        {sidebarOpen && (
          <div className="border-t border-[#2d2b4e] p-3">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="text-sm font-medium text-white truncate">{user?.name}</div>
                <div className="text-xs text-gray-500 truncate">{user?.email}</div>
              </div>
              <ChevronDown size={14} className="text-gray-500" />
            </button>
            {userMenuOpen && (
              <div className="mt-1 space-y-0.5">
                <button onClick={() => navigate('/app/settings')} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all">
                  <User size={12} /> Profile & Settings
                </button>
                <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all">
                  <LogOut size={12} /> Sign Out
                </button>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-3 bg-[#13122a] border-b border-[#2d2b4e] h-16 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="btn-ghost p-2"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div className="flex items-center gap-3">
            {isDemo && (
              <span className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-xs text-amber-400 font-medium">
                <Zap size={10} /> Demo Mode — Simulated AI outputs
              </span>
            )}
            <button className="btn-ghost p-2 relative">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <span className="hidden sm:block text-sm font-medium">{user?.name}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
