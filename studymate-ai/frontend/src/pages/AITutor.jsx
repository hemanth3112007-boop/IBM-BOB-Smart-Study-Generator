import { useState, useEffect, useRef } from 'react'
import { MessageSquare, Send, User, Sparkles, BookOpen, Plus, Lightbulb, AlertCircle } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { tutorApi } from '../utils/api'
import { useAuthStore } from '../store'
import { AiBadge, Spinner, EmptyState } from '../components/ui'
import { formatRelative } from '../utils/helpers'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const DEMO_RESPONSES = {
  default: (q) => `Great question! Let me explain **${q.slice(0, 40)}...** clearly.

Based on your uploaded materials, here is a structured explanation:

## Core Concept

This topic is fundamental to your subject. The key idea is that all physical systems follow consistent mathematical laws that can be expressed as equations.

## Step-by-Step Explanation

1. **Start with first principles** — always identify what you know and what you need to find
2. **Apply the relevant formula** — make sure units are consistent
3. **Solve systematically** — show all intermediate steps
4. **Verify your answer** — check if it makes physical sense

## Example

Suppose we have a system in equilibrium. We can apply conservation laws:
$$E_{total} = E_{kinetic} + E_{potential} = \\text{constant}$$

## Key Takeaway

The concept follows directly from the fundamental principles. Once you understand the derivation, problems become much easier to solve.

> 📄 *Source: Based on your uploaded study materials*

Do you need me to explain any specific step in more detail?`,

  thermodynamics: `# Thermodynamics Explained Simply

**Thermodynamics** studies how energy moves and changes form. Think of it as the "rules" that govern all heat and energy interactions.

## The Four Laws (Simply Explained)

**Zeroth Law** — If A is at the same temperature as B, and B is at the same temperature as C, then A and C are also at the same temperature. (This defines temperature itself.)

**First Law (Energy Conservation)** — You can't create or destroy energy. All you can do is move it around.
$$\\Delta U = Q - W$$
*Energy change = Heat added - Work done*

**Second Law (Entropy)** — Heat naturally flows from hot to cold. Disorder always increases. You can't have a perfect, 100% efficient engine.

**Third Law** — As you approach absolute zero (−273°C), entropy approaches zero. You can never actually reach absolute zero.

## Real-World Example 🔥

A steam turbine in a power plant:
1. Coal burns → creates heat (Q_H)
2. Heat converts water to steam  
3. Steam pushes turbine → does work (W)
4. Some heat is wasted (Q_C)
5. Efficiency = 1 − Q_C/Q_H

> 📄 *Source: Physics_Thermodynamics.pdf, Pages 3–12*

**Want me to solve a numerical problem on this topic?**`,
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
        <Sparkles size={13} className="text-indigo-400" />
      </div>
      <div className="bg-[#1a1830] border border-[#2d2b4e] rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map(i => (
            <div key={i} className="typing-dot w-1.5 h-1.5 rounded-full bg-indigo-400" style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={clsx('flex items-end gap-2 mb-4', isUser && 'flex-row-reverse')}>
      <div className={clsx(
        'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold',
        isUser ? 'bg-indigo-600' : 'bg-indigo-600/20 border border-indigo-500/30'
      )}>
        {isUser ? <User size={13} /> : <Sparkles size={13} className="text-indigo-400" />}
      </div>
      <div className={clsx(
        'max-w-[75%] rounded-2xl px-4 py-3',
        isUser
          ? 'bg-indigo-600 rounded-br-sm text-white text-sm'
          : 'bg-[#1a1830] border border-[#2d2b4e] rounded-bl-sm text-sm'
      )}>
        {isUser ? (
          <p className="leading-relaxed">{msg.content}</p>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none
            prose-headings:text-white prose-p:text-gray-300 prose-li:text-gray-300
            prose-strong:text-white prose-code:text-indigo-300 prose-blockquote:text-indigo-300
            prose-blockquote:border-indigo-500">
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        )}
        {msg.sources?.length > 0 && (
          <div className="mt-2 pt-2 border-t border-white/10">
            {msg.sources.map((s, i) => (
              <span key={i} className="text-xs text-indigo-400 flex items-center gap-1">
                <BookOpen size={10} /> {s}
              </span>
            ))}
          </div>
        )}
        <p className="text-xs opacity-40 mt-1 text-right">{formatRelative(msg.created_at)}</p>
      </div>
    </div>
  )
}

const QUICK_PROMPTS = [
  'Explain the first law of thermodynamics with an example',
  'What is the difference between heat and temperature?',
  'Solve: A Carnot engine operates at 80% of theoretical max. Hot reservoir is 500K. Find cold reservoir temp.',
  'Give me key formulas for thermodynamics',
  'What are the most important topics I should revise?',
]

export default function AITutor() {
  const { isDemo } = useAuthStore()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId, setSessionId] = useState('demo-session-1')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    // Welcome message
    setMessages([{
      id: 1,
      role: 'assistant',
      content: `# Welcome to your AI Tutor! 👋

I'm your personal study assistant powered by **IBM watsonx.ai**${isDemo ? ' (demo mode)' : ''}.

I can help you:
- 📖 Explain concepts from your uploaded materials
- 🔢 Solve problems step by step  
- 🎯 Answer questions about any topic
- 💡 Provide hints before giving full solutions
- 📌 Reference exact sources from your documents

**What would you like to learn today?**`,
      created_at: new Date().toISOString(),
    }])
  }, [isDemo])

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg = { id: Date.now(), role: 'user', content: input, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      if (isDemo) {
        await new Promise(r => setTimeout(r, 1200 + Math.random() * 800))
        const lq = input.toLowerCase()
        const content = lq.includes('thermo') || lq.includes('carnot') || lq.includes('entropy')
          ? DEMO_RESPONSES.thermodynamics
          : DEMO_RESPONSES.default(input)
        const aiMsg = {
          id: Date.now() + 1,
          role: 'assistant',
          content,
          sources: ['Physics_Thermodynamics.pdf — Page 4–8'],
          created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, aiMsg])
      } else {
        const res = await tutorApi.chat({
          message: input,
          session_id: sessionId,
        })
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          role: 'assistant',
          content: res.answer,
          sources: res.sources || [],
          created_at: new Date().toISOString(),
        }])
      }
    } catch (err) {
      toast.error(err.message)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: '⚠️ I encountered an error. Please try again.',
        created_at: new Date().toISOString(),
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#2d2b4e] flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
            <Sparkles size={18} className="text-indigo-400" />
          </div>
          <div>
            <h1 className="font-semibold text-white">AI Personal Tutor</h1>
            <p className="text-xs text-gray-500">RAG-powered · Grounded in your study materials</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <AiBadge isDemo={isDemo} />
          <button
            onClick={() => { setMessages([]); setTimeout(() => setMessages([{ id: 1, role: 'assistant', content: 'New session started. What would you like to study?', created_at: new Date().toISOString() }]), 100) }}
            className="btn-ghost text-xs flex items-center gap-1.5"
          >
            <Plus size={13} /> New Session
          </button>
        </div>
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="px-6 pt-4 flex gap-2 overflow-x-auto pb-2 flex-shrink-0">
          {QUICK_PROMPTS.map((p, i) => (
            <button
              key={i}
              onClick={() => { setInput(p) }}
              className="flex-shrink-0 px-3 py-2 bg-[#1a1830] border border-[#2d2b4e] hover:border-indigo-500/40 rounded-xl text-xs text-gray-400 hover:text-white transition-all flex items-center gap-1.5"
            >
              <Lightbulb size={11} className="text-indigo-400" /> {p.slice(0, 50)}{p.length > 50 ? '…' : ''}
            </button>
          ))}
        </div>
      )}

      {/* Chat */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {messages.map(msg => <Message key={msg.id} msg={msg} />)}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-[#2d2b4e] flex-shrink-0">
        <div className="flex gap-3">
          <textarea
            className="input flex-1 resize-none py-3"
            rows={1}
            placeholder="Ask me anything from your study materials… (Enter to send, Shift+Enter for newline)"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            style={{ minHeight: 44, maxHeight: 120 }}
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            className="btn-primary px-4 flex-shrink-0 self-end"
          >
            {loading ? <Spinner size="sm" /> : <Send size={16} />}
          </button>
        </div>
        <p className="text-xs text-gray-600 mt-2">
          {isDemo ? '⚠ Demo mode — responses are simulated, not actual IBM watsonx.ai' : '🔒 Answers grounded in your uploaded documents via IBM watsonx.ai RAG'}
        </p>
      </div>
    </div>
  )
}
