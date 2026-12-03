import { useState, useEffect } from 'react'
import { CreditCard, Sparkles, RotateCcw, Check, X, ChevronRight, ChevronLeft, Trophy, Brain } from 'lucide-react'
import { flashcardsApi, documentsApi } from '../utils/api'
import { useAuthStore } from '../store'
import { AiBadge, Badge, EmptyState, Spinner, ProgressBar } from '../components/ui'
import clsx from 'clsx'
import toast from 'react-hot-toast'

const DEMO_CARDS = [
  { id: 1, question: 'State the First Law of Thermodynamics.', answer: 'Energy cannot be created or destroyed; it can only be converted from one form to another. ΔU = Q – W, where ΔU is the change in internal energy, Q is heat added to the system, and W is work done by the system.', type: 'concept', difficulty: 'medium', subject: 'Physics', review_count: 3, correct_count: 2 },
  { id: 2, question: 'What is entropy?', answer: 'Entropy (S) is a thermodynamic state function that measures the degree of disorder or randomness in a system. The Second Law states that the entropy of an isolated system always increases or remains constant; it never decreases.', type: 'definition', difficulty: 'medium', subject: 'Physics', review_count: 5, correct_count: 4 },
  { id: 3, question: 'What is the Carnot efficiency formula?', answer: 'η = 1 – (T_C / T_H), where T_C is the temperature of the cold reservoir and T_H is the temperature of the hot reservoir, both in Kelvin. This represents the maximum theoretical efficiency of any heat engine.', type: 'formula', difficulty: 'hard', subject: 'Physics', review_count: 2, correct_count: 1 },
  { id: 4, question: 'Distinguish between isothermal and adiabatic processes.', answer: 'Isothermal: Temperature remains constant (ΔT = 0); heat can flow in/out. Adiabatic: No heat exchange (Q = 0); temperature changes as work is done on/by the system.', type: 'application', difficulty: 'hard', subject: 'Physics', review_count: 1, correct_count: 0 },
  { id: 5, question: 'What is enthalpy?', answer: 'Enthalpy (H) is the total heat content of a system defined as H = U + PV, where U is internal energy, P is pressure, and V is volume. Changes in enthalpy (ΔH) represent heat absorbed or released at constant pressure.', type: 'definition', difficulty: 'easy', subject: 'Physics', review_count: 4, correct_count: 4 },
]

function FlashCard({ card, onResult }) {
  const [flipped, setFlipped] = useState(false)
  const diffColors = { easy: 'green', medium: 'amber', hard: 'red' }

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Card */}
      <div
        className="w-full max-w-xl cursor-pointer"
        onClick={() => setFlipped(!flipped)}
        style={{ perspective: '1000px' }}
      >
        <div className={clsx(
          'relative w-full transition-all duration-500',
          'min-h-[280px]',
        )} style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
          {/* Front */}
          <div className="absolute inset-0 backface-hidden card flex flex-col justify-center items-center text-center p-8 border-2 border-indigo-500/30 bg-gradient-to-br from-indigo-600/5 to-purple-600/5">
            <span className="text-xs text-gray-500 mb-6 uppercase tracking-widest">Question — Click to Reveal</span>
            <p className="text-xl font-semibold text-white leading-relaxed">{card.question}</p>
            <div className="mt-6 flex gap-2 flex-wrap justify-center">
              <Badge color={diffColors[card.difficulty]}>{card.difficulty}</Badge>
              <Badge color="default">{card.type}</Badge>
            </div>
          </div>
          {/* Back */}
          <div className="absolute inset-0 card flex flex-col justify-center items-center text-center p-8 border-2 border-purple-500/30 bg-gradient-to-br from-purple-600/5 to-indigo-600/5" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
            <span className="text-xs text-gray-500 mb-4 uppercase tracking-widest">Answer</span>
            <p className="text-base text-gray-200 leading-relaxed">{card.answer}</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      {flipped && (
        <div className="flex gap-3">
          <button
            onClick={() => { onResult('wrong'); setFlipped(false) }}
            className="flex items-center gap-2 px-6 py-3 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 rounded-xl text-red-400 font-medium transition-all"
          >
            <X size={18} /> Got it Wrong
          </button>
          <button
            onClick={() => { onResult('correct'); setFlipped(false) }}
            className="flex items-center gap-2 px-6 py-3 bg-green-500/15 hover:bg-green-500/25 border border-green-500/30 rounded-xl text-green-400 font-medium transition-all"
          >
            <Check size={18} /> Got it Right
          </button>
        </div>
      )}
      {!flipped && (
        <button
          onClick={() => setFlipped(true)}
          className="btn-secondary text-sm flex items-center gap-2"
        >
          <RotateCcw size={14} /> Flip Card
        </button>
      )}
    </div>
  )
}

export default function Flashcards() {
  const { isDemo } = useAuthStore()
  const [documents, setDocuments] = useState([])
  const [cards, setCards] = useState([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [mode, setMode] = useState('browse') // browse | study | generate
  const [generating, setGenerating] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [session, setSession] = useState({ correct: 0, wrong: 0, total: 0 })

  useEffect(() => {
    if (isDemo) {
      setCards(DEMO_CARDS)
      setDocuments([
        { id: 1, filename: 'Physics_Thermodynamics.pdf', subject: 'Physics' },
        { id: 2, filename: 'Organic_Chemistry_Notes.docx', subject: 'Chemistry' },
      ])
    } else {
      flashcardsApi.list().then(res => setCards(res.flashcards || [])).catch(() => {})
      documentsApi.list().then(res => setDocuments(res.documents || [])).catch(() => {})
    }
  }, [isDemo])

  const generate = async () => {
    if (!selectedDoc) { toast.error('Select a document'); return }
    setGenerating(true)
    try {
      if (isDemo) {
        await new Promise(r => setTimeout(r, 2000))
        setCards(DEMO_CARDS)
        toast.success(`Generated ${DEMO_CARDS.length} flashcards (demo)`)
      } else {
        const res = await flashcardsApi.generate({ document_id: selectedDoc.id, card_count: 15 })
        setCards(prev => [...(res.flashcards || []), ...prev])
        toast.success(`Generated ${res.flashcards?.length || 0} flashcards`)
      }
      setMode('study')
      setCurrentIdx(0)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setGenerating(false)
    }
  }

  const handleResult = (result) => {
    setSession(prev => ({
      ...prev,
      [result]: prev[result] + 1,
      total: prev.total + 1,
    }))
    if (currentIdx < cards.length - 1) {
      setCurrentIdx(currentIdx + 1)
    } else {
      toast.success(`Session complete! ${session.correct + (result === 'correct' ? 1 : 0)}/${cards.length} correct`)
      setMode('browse')
    }
  }

  const accuracy = session.total > 0 ? Math.round((session.correct / session.total) * 100) : 0

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Flashcards</h1>
          <p className="text-gray-400 text-sm mt-0.5">{cards.length} cards available · Spaced repetition study</p>
        </div>
        <div className="flex gap-2">
          <AiBadge isDemo={isDemo} />
          <button onClick={() => setMode('generate')} className="btn-primary flex items-center gap-2 text-sm">
            <Sparkles size={15} /> Generate New
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-1 p-1 bg-[#1a1830] border border-[#2d2b4e] rounded-xl w-fit">
        {[['browse', 'Browse All'], ['study', 'Study Mode']].map(([m, l]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={clsx(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all',
              mode === m ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
            )}
          >
            {l}
          </button>
        ))}
      </div>

      {mode === 'generate' && (
        <div className="card max-w-lg">
          <h3 className="font-semibold text-white mb-4">Generate Flashcards</h3>
          <div className="space-y-3">
            {documents.map(doc => (
              <button
                key={doc.id}
                onClick={() => setSelectedDoc(doc)}
                className={clsx('w-full text-left p-3 rounded-xl border text-sm transition-all', selectedDoc?.id === doc.id ? 'bg-indigo-600/15 border-indigo-500/40 text-white' : 'bg-[#16142a] border-[#2d2b4e] text-gray-400 hover:text-white')}
              >
                {doc.filename} {doc.subject && <span className="text-xs text-indigo-400 ml-2">· {doc.subject}</span>}
              </button>
            ))}
          </div>
          <button
            onClick={generate}
            disabled={generating || !selectedDoc}
            className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
          >
            {generating ? <><Spinner size="sm" /> Generating…</> : <><Sparkles size={15} /> Generate Cards</>}
          </button>
        </div>
      )}

      {mode === 'study' && cards.length > 0 && (
        <div className="space-y-4">
          {/* Progress */}
          <div className="card">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-400">Card {currentIdx + 1} of {cards.length}</span>
              <div className="flex gap-3 text-xs">
                <span className="text-green-400">✓ {session.correct} correct</span>
                <span className="text-red-400">✗ {session.wrong} wrong</span>
                {session.total > 0 && <span className="text-indigo-400">{accuracy}% accuracy</span>}
              </div>
            </div>
            <ProgressBar value={currentIdx} max={cards.length - 1} />
          </div>

          <FlashCard
            key={cards[currentIdx].id}
            card={cards[currentIdx]}
            onResult={handleResult}
          />

          <div className="flex justify-center gap-3">
            <button
              onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
              disabled={currentIdx === 0}
              className="btn-secondary text-sm flex items-center gap-1"
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <button
              onClick={() => setCurrentIdx(Math.min(cards.length - 1, currentIdx + 1))}
              disabled={currentIdx === cards.length - 1}
              className="btn-secondary text-sm flex items-center gap-1"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {mode === 'browse' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.length === 0 ? (
            <div className="col-span-full">
              <EmptyState icon={CreditCard} title="No flashcards yet" description="Generate flashcards from your uploaded documents." />
            </div>
          ) : (
            cards.map((card, idx) => (
              <div
                key={card.id}
                className="card hover:border-indigo-500/40 transition-all cursor-pointer"
                onClick={() => { setCurrentIdx(idx); setMode('study') }}
              >
                <div className="flex gap-2 mb-3 flex-wrap">
                  <Badge color={{ easy: 'green', medium: 'amber', hard: 'red' }[card.difficulty] || 'default'}>{card.difficulty}</Badge>
                  <Badge color="purple">{card.type}</Badge>
                </div>
                <p className="text-sm font-medium text-white mb-2">{card.question}</p>
                <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{card.answer}</p>
                {card.review_count > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#2d2b4e] flex items-center justify-between text-xs text-gray-500">
                    <span>Reviewed {card.review_count}×</span>
                    <span className={card.correct_count / card.review_count >= 0.7 ? 'text-green-400' : 'text-amber-400'}>
                      {Math.round((card.correct_count / card.review_count) * 100)}% accuracy
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
