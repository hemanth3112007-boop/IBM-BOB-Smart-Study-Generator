import { useState, useEffect } from 'react'
import { FileText, Sparkles, ChevronDown, BookOpen, List, Zap, Hash, Globe, Edit, Copy, Download } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { notesApi, documentsApi } from '../utils/api'
import { useAuthStore } from '../store'
import { AiBadge, Badge, EmptyState, Spinner } from '../components/ui'
import toast from 'react-hot-toast'

const NOTE_TYPES = [
  { id: 'summary',       label: 'Chapter Summary',       icon: BookOpen, desc: 'Comprehensive chapter summary' },
  { id: 'key_concepts',  label: 'Key Concepts',          icon: Zap,      desc: 'Most important concepts & ideas' },
  { id: 'definitions',   label: 'Definitions',           icon: Hash,     desc: 'Important terms and definitions' },
  { id: 'formulas',      label: 'Key Formulas',          icon: Edit,     desc: 'Formulas and equations' },
  { id: 'examples',      label: 'Real-World Examples',   icon: Globe,    desc: 'Practical examples and applications' },
  { id: 'quick_revision',label: 'Quick Revision Notes',  icon: List,     desc: 'Bullet-point revision notes' },
  { id: 'beginner',      label: 'Beginner Explanation',  icon: Sparkles, desc: 'Simplified beginner-friendly explanation' },
]

const DETAIL_LEVELS = [
  { id: 'short',    label: 'Short',    desc: '~200 words' },
  { id: 'medium',   label: 'Medium',   desc: '~500 words' },
  { id: 'detailed', label: 'Detailed', desc: '~1000+ words' },
]

const DEMO_NOTES = {
  summary: `## Chapter Summary: Thermodynamics

**Thermodynamics** is the branch of physics that deals with heat, work, temperature, and their relation to energy and entropy.

### First Law of Thermodynamics
The first law states that energy cannot be created or destroyed, only transformed. Mathematically:
$$\\Delta U = Q - W$$
Where ΔU is internal energy change, Q is heat added, and W is work done by the system.

### Second Law of Thermodynamics
Heat spontaneously flows from hot to cold objects. The entropy of an isolated system always increases.

### Key Applications
- **Heat Engines**: Convert heat into mechanical work (Carnot engine achieves maximum efficiency)
- **Refrigerators**: Transfer heat from cold to hot reservoir using work input
- **Power Plants**: Steam turbines use thermodynamic cycles

### Carnot Efficiency
$$\\eta = 1 - \\frac{T_C}{T_H}$$
Where $T_C$ and $T_H$ are cold and hot reservoir temperatures in Kelvin.`,

  key_concepts: `## Key Concepts: Thermodynamics

1. **Thermodynamic System** — A defined region of space or quantity of matter under study
2. **Thermal Equilibrium** — State where no heat flows between connected systems
3. **Entropy (S)** — Measure of disorder/randomness; always increases in isolated systems
4. **Enthalpy (H)** — Total heat content: H = U + PV
5. **Gibbs Free Energy (G)** — Determines spontaneity: G = H - TS
6. **Isothermal Process** — Constant temperature (ΔT = 0)
7. **Adiabatic Process** — No heat exchange (Q = 0)
8. **Isobaric Process** — Constant pressure (ΔP = 0)
9. **Isochoric Process** — Constant volume (ΔV = 0)
10. **Heat Capacity** — Energy needed to raise temperature by 1 degree`,

  definitions: `## Definitions: Thermodynamics

| Term | Definition |
|------|-----------|
| **Entropy** | A measure of the number of microscopic configurations corresponding to a thermodynamic system's macroscopic state |
| **Enthalpy** | The sum of a system's internal energy and the product of its pressure and volume (H = U + PV) |
| **Internal Energy** | The total energy contained within a thermodynamic system |
| **Heat** | Energy transferred between objects due to temperature difference |
| **Work** | Energy transferred when a force acts through a displacement |
| **Carnot Engine** | A theoretical heat engine that operates at maximum possible efficiency |
| **Thermodynamic Cycle** | A series of processes returning a system to its initial state |`,
}

export default function NotesGenerator() {
  const { isDemo } = useAuthStore()
  const [documents, setDocuments] = useState([])
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [noteType, setNoteType] = useState('summary')
  const [detailLevel, setDetailLevel] = useState('medium')
  const [notes, setNotes] = useState([])
  const [generating, setGenerating] = useState(false)
  const [currentNote, setCurrentNote] = useState(null)

  useEffect(() => {
    if (isDemo) {
      setDocuments([
        { id: 1, filename: 'Physics_Thermodynamics.pdf', subject: 'Physics' },
        { id: 2, filename: 'Organic_Chemistry_Notes.docx', subject: 'Chemistry' },
        { id: 3, filename: 'Integration_Calculus.pdf', subject: 'Mathematics' },
        { id: 4, filename: 'Data_Structures_Notes.pdf', subject: 'Computer Science' },
      ])
      return
    }
    documentsApi.list().then(res => setDocuments(res.documents || [])).catch(() => {})
  }, [isDemo])

  const generate = async () => {
    if (!selectedDoc) { toast.error('Select a document first'); return }
    setGenerating(true)
    setCurrentNote(null)
    try {
      if (isDemo) {
        await new Promise(r => setTimeout(r, 1800))
        const content = DEMO_NOTES[noteType] || DEMO_NOTES.summary
        const note = {
          id: Date.now(), type: noteType, detail_level: detailLevel,
          content, document_name: selectedDoc.filename,
          created_at: new Date().toISOString(), is_demo: true,
        }
        setCurrentNote(note)
        setNotes(prev => [note, ...prev])
      } else {
        const res = await notesApi.generate({
          document_id: selectedDoc.id,
          note_type: noteType,
          detail_level: detailLevel,
        })
        setCurrentNote(res.note)
        setNotes(prev => [res.note, ...prev])
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setGenerating(false)
    }
  }

  const copyNote = () => {
    if (currentNote?.content) {
      navigator.clipboard.writeText(currentNote.content)
      toast.success('Copied to clipboard')
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Notes Generator</h1>
          <p className="text-gray-400 text-sm mt-0.5">Generate structured study notes from your uploaded materials</p>
        </div>
        <AiBadge isDemo={isDemo} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration Panel */}
        <div className="space-y-5">
          {/* Document Selection */}
          <div className="card">
            <h3 className="font-semibold text-white mb-3 text-sm">Select Document</h3>
            {documents.length === 0 ? (
              <p className="text-xs text-gray-500">No documents uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {documents.map(doc => (
                  <button
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className={`w-full text-left p-3 rounded-xl border transition-all text-sm ${
                      selectedDoc?.id === doc.id
                        ? 'bg-indigo-600/15 border-indigo-500/40 text-white'
                        : 'bg-[#16142a] border-[#2d2b4e] text-gray-400 hover:text-white hover:border-indigo-500/30'
                    }`}
                  >
                    <p className="font-medium truncate">{doc.filename}</p>
                    {doc.subject && <Badge color="default" className="mt-1 text-xs">{doc.subject}</Badge>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Note Type */}
          <div className="card">
            <h3 className="font-semibold text-white mb-3 text-sm">Note Type</h3>
            <div className="space-y-1.5">
              {NOTE_TYPES.map(({ id, label, icon: Icon, desc }) => (
                <button
                  key={id}
                  onClick={() => setNoteType(id)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-sm transition-all border ${
                    noteType === id
                      ? 'bg-indigo-600/15 border-indigo-500/30 text-white'
                      : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={15} className="flex-shrink-0 text-indigo-400" />
                  <div className="text-left">
                    <div className="font-medium leading-none mb-0.5">{label}</div>
                    <div className="text-xs text-gray-500">{desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Detail Level */}
          <div className="card">
            <h3 className="font-semibold text-white mb-3 text-sm">Detail Level</h3>
            <div className="grid grid-cols-3 gap-2">
              {DETAIL_LEVELS.map(({ id, label, desc }) => (
                <button
                  key={id}
                  onClick={() => setDetailLevel(id)}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    detailLevel === id
                      ? 'bg-indigo-600/15 border-indigo-500/40 text-white'
                      : 'bg-[#16142a] border-[#2d2b4e] text-gray-400 hover:text-white'
                  }`}
                >
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={generate}
            disabled={generating || !selectedDoc}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {generating ? <><Spinner size="sm" /> Generating…</> : <><Sparkles size={16} /> Generate Notes</>}
          </button>
        </div>

        {/* Notes Output */}
        <div className="lg:col-span-2">
          {!currentNote && notes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No notes generated yet"
              description="Select a document and note type, then click Generate Notes."
            />
          ) : (
            <div className="space-y-4">
              {currentNote && (
                <div className="card">
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-[#2d2b4e]">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge color="default">{NOTE_TYPES.find(n => n.id === currentNote.type)?.label || currentNote.type}</Badge>
                        <Badge color="purple">{currentNote.detail_level}</Badge>
                        {currentNote.is_demo && <AiBadge isDemo={true} />}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{currentNote.document_name}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={copyNote} className="btn-ghost p-2" title="Copy">
                        <Copy size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none
                    prose-headings:text-white prose-p:text-gray-300 prose-li:text-gray-300
                    prose-strong:text-white prose-code:text-indigo-300 prose-table:text-sm
                    prose-th:text-white prose-td:text-gray-300">
                    <ReactMarkdown>{currentNote.content}</ReactMarkdown>
                  </div>
                </div>
              )}

              {/* Previous Notes */}
              {notes.length > 1 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-3">Previous Notes</h3>
                  <div className="space-y-2">
                    {notes.slice(1).map(note => (
                      <button
                        key={note.id}
                        onClick={() => setCurrentNote(note)}
                        className="w-full card text-left hover:border-indigo-500/40 transition-all p-3"
                      >
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge color="default">{NOTE_TYPES.find(n => n.id === note.type)?.label || note.type}</Badge>
                          <Badge color="purple">{note.detail_level}</Badge>
                        </div>
                        <p className="text-xs text-gray-500 truncate">{note.document_name}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
