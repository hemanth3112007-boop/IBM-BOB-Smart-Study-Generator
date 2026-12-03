import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isDemo: false,
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      setDemo: (isDemo) => set({ isDemo }),
      login: (user, token) => set({ user, token, isDemo: false }),
      loginDemo: () => set({
        isDemo: true,
        token: 'demo-token',
        user: {
          id: 1,
          name: 'Alex Johnson',
          email: 'alex@studymate.ai',
          avatar: null,
          exam_target: 'Final Exams 2025',
          subjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
        }
      }),
      logout: () => set({ user: null, token: null, isDemo: false }),
    }),
    { name: 'studymate-auth' }
  )
)

export const useAppStore = create((set, get) => ({
  sidebarOpen: true,
  activeSubject: null,
  notifications: [],
  aiStatus: 'idle', // idle | loading | streaming | error
  demoMode: false,

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setActiveSubject: (subject) => set({ activeSubject: subject }),
  setAiStatus: (status) => set({ aiStatus: status }),
  addNotification: (notif) => set((s) => ({
    notifications: [{ id: Date.now(), ...notif }, ...s.notifications].slice(0, 20)
  })),
  clearNotifications: () => set({ notifications: [] }),
}))
