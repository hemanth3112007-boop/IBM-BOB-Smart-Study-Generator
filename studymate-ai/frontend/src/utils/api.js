import axios from 'axios'
import { useAuthStore } from '../store'

const BASE_URL = '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token && token !== 'demo-token') {
    config.headers.Authorization = `Bearer ${token}`
  }
  const isDemo = useAuthStore.getState().isDemo
  if (isDemo) {
    config.headers['X-Demo-Mode'] = 'true'
  }
  return config
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message = err.response?.data?.detail || err.message || 'Request failed'
    return Promise.reject(new Error(message))
  }
)

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
}

// ── Documents ────────────────────────────────────────────────────────────────
export const documentsApi = {
  upload: (formData, onProgress) => api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
    timeout: 120000,
  }),
  list: (params) => api.get('/documents', { params }),
  get: (id) => api.get(`/documents/${id}`),
  delete: (id) => api.delete(`/documents/${id}`),
  subjects: () => api.get('/documents/subjects'),
}

// ── Notes ────────────────────────────────────────────────────────────────────
export const notesApi = {
  generate: (data) => api.post('/notes/generate', data, { timeout: 90000 }),
  list: (params) => api.get('/notes', { params }),
  get: (id) => api.get(`/notes/${id}`),
  delete: (id) => api.delete(`/notes/${id}`),
}

// ── Flashcards ───────────────────────────────────────────────────────────────
export const flashcardsApi = {
  generate: (data) => api.post('/flashcards/generate', data, { timeout: 90000 }),
  list: (params) => api.get('/flashcards', { params }),
  update: (id, data) => api.put(`/flashcards/${id}`, data),
  review: (id, result) => api.post(`/flashcards/${id}/review`, { result }),
}

// ── Mind Maps ────────────────────────────────────────────────────────────────
export const mindmapApi = {
  generate: (data) => api.post('/mindmap/generate', data, { timeout: 90000 }),
  list: (params) => api.get('/mindmap', { params }),
  get: (id) => api.get(`/mindmap/${id}`),
}

// ── Exam Intelligence ────────────────────────────────────────────────────────
export const examApi = {
  analyze: (data) => api.post('/exam/analyze', data, { timeout: 120000 }),
  generateQuestions: (data) => api.post('/exam/questions', data, { timeout: 90000 }),
  getAnalysis: (id) => api.get(`/exam/analysis/${id}`),
  list: () => api.get('/exam/analyses'),
}

// ── Study Planner ─────────────────────────────────────────────────────────────
export const plannerApi = {
  generate: (data) => api.post('/planner/generate', data, { timeout: 90000 }),
  getActivePlan: () => api.get('/planner/active'),
  updateTask: (id, data) => api.put(`/planner/tasks/${id}`, data),
  getSessions: () => api.get('/planner/sessions'),
  logSession: (data) => api.post('/planner/sessions', data),
}

// ── Tutor ────────────────────────────────────────────────────────────────────
export const tutorApi = {
  chat: (data) => api.post('/tutor/chat', data, { timeout: 90000 }),
  getHistory: (sessionId) => api.get(`/tutor/history/${sessionId}`),
  newSession: () => api.post('/tutor/sessions'),
  getSessions: () => api.get('/tutor/sessions'),
}

// ── Performance ───────────────────────────────────────────────────────────────
export const performanceApi = {
  getDashboard: () => api.get('/performance/dashboard'),
  submitQuiz: (data) => api.post('/performance/quiz', data),
  getTopicPerformance: () => api.get('/performance/topics'),
  getStudyStreak: () => api.get('/performance/streak'),
  getWeeklyProgress: () => api.get('/performance/weekly'),
}

// ── Agents ────────────────────────────────────────────────────────────────────
export const agentsApi = {
  invoke: (agentName, payload) => api.post(`/agents/${agentName}`, payload, { timeout: 120000 }),
  status: () => api.get('/agents/status'),
}
