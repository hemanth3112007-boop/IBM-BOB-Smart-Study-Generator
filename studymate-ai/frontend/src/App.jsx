import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store'
import AppLayout from './components/AppLayout'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import StudyMaterials from './pages/StudyMaterials'
import NotesGenerator from './pages/NotesGenerator'
import Flashcards from './pages/Flashcards'
import MindMaps from './pages/MindMaps'
import ExamIntelligence from './pages/ExamIntelligence'
import StudyPlanner from './pages/StudyPlanner'
import AITutor from './pages/AITutor'
import Analytics from './pages/Analytics'
import Settings from './pages/Settings'

function ProtectedRoute({ children }) {
  const { token } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  return children
}

function PublicRoute({ children }) {
  const { token } = useAuthStore()
  if (token) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1830',
            color: '#f9fafb',
            border: '1px solid #2d2b4e',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#6366f1', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/app" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="materials" element={<StudyMaterials />} />
          <Route path="notes" element={<NotesGenerator />} />
          <Route path="flashcards" element={<Flashcards />} />
          <Route path="mindmaps" element={<MindMaps />} />
          <Route path="exam" element={<ExamIntelligence />} />
          <Route path="planner" element={<StudyPlanner />} />
          <Route path="tutor" element={<AITutor />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
