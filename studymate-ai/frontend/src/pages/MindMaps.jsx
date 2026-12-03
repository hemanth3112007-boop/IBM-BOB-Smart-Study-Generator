import { useState, useEffect, useRef } from 'react'
import { GitBranch, Sparkles, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { mindmapApi, documentsApi } from '../utils/api'
import { useAuthStore } from '../store'
import { AiBadge, EmptyState, Spinner } from '../components/ui'
import toast from 'react-hot-toast'

const DEMO_MINDMAP = {
  id: 1,
  title: 'Thermodynamics',
  nodes: [
    { id: 'root', label: 'Thermodynamics', type: 'root', x: 400, y: 300 },
    { id: 'laws', label: 'Laws', type: 'main', x: 220, y: 160 },
    { id: 'processes', label: 'Processes', type: 'main', x: 580, y: 160 },
    { id: 'applications', label: 'Applications', type: 'main', x: 220, y: 440 },
    { id: 'quantities', label: 'Key Quantities', type: 'main', x: 580, y: 440 },
    { id: 'law1', label: '1st Law\nΔU = Q - W', type: 'sub', x: 90, y: 70 },
    { id: 'law2', label: '2nd Law\nEntropy↑', type: 'sub', x: 230, y: 50 },
    { id: 'law3', label: '3rd Law\nS→0 at 0K', type: 'sub', x: 100, y: 170 },
    { id: 'iso', label: 'Isothermal\nΔT=0', type: 'sub', x: 460, y: 70 },
    { id: 'adi', label: 'Adiabatic\nQ=0', type: 'sub', x: 600, y: 55 },
    { id: 'iso2', label: 'Isobaric\nΔP=0', type: 'sub', x: 720, y: 100 },
    { id: 'carnot', label: 'Carnot Engine\nη=1-Tc/Th', type: 'sub', x: 90, y: 390 },
    { id: 'fridge', label: 'Refrigerator\nCOP', type: 'sub', x: 200, y: 530 },
    { id: 'entropy', label: 'Entropy (S)', type: 'sub', x: 460, y: 390 },
    { id: 'enthalpy', label: 'Enthalpy (H)\nH=U+PV', type: 'sub', x: 600, y: 530 },
    { id: 'gibbs', label: 'Gibbs (G)\nG=H-TS', type: 'sub', x: 720, y: 430 },
  ],
  edges: [
    ['root', 'laws'], ['root', 'processes'], ['root', 'applications'], ['root', 'quantities'],
    ['laws', 'law1'], ['laws', 'law2'], ['laws', 'law3'],
    ['processes', 'iso'], ['processes', 'adi'], ['processes', 'iso2'],
    ['applications', 'carnot'], ['applications', 'fridge'],
    ['quantities', 'entropy'], ['quantities', 'enthalpy'], ['quantities', 'gibbs'],
  ]
}

const NODE_COLORS = {
  root:  { bg: '#6366f1', text: '#fff', size: 70 },
  main:  { bg: '#4338ca', text: '#fff', size: 55 },
  sub:   { bg: '#1a1830', text: '#a5b4fc', size: 45, border: '#3730a3' },
}

function MindMapCanvas({ data }) {
  const svgRef = useRef(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(null)
  const [hoveredNode, setHoveredNode] = useState(null)

  if (!data) return null

  const { nodes, edges } = data
  const W = 850, H = 620

  return (
    <div className="card overflow-hidden relative">
      {/* Controls */}
      <div className="absolute top-4 right-4 flex gap-2 z-10">
        <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} className="btn-ghost p-2"><ZoomIn size={16} /></button>
        <button onClick={() => setZoom(z => Math.max(0.4, z - 0.1))} className="btn-ghost p-2"><ZoomOut size={16} /></button>
        <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }) }} className="btn-ghost p-2"><RotateCcw size={16} /></button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ height: 500, background: 'transparent' }}
      >
        <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
          {/* Edges */}
          {edges.map(([from, to], i) => {
            const a = nodes.find(n => n.id === from)
            const b = nodes.find(n => n.id === to)
            if (!a || !b) return null
            return (
              <line
                key={i}
                x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke="#3730a3" strokeWidth="1.5" strokeDasharray={b.type === 'sub' ? '4,3' : '0'}
                opacity="0.6"
              />
            )
          })}
          {/* Nodes */}
          {nodes.map(node => {
            const cfg = NODE_COLORS[node.type] || NODE_COLORS.sub
            const lines = node.label.split('\n')
            const r = cfg.size / 2
            return (
              <g key={node.id}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={node.x} cy={node.y} r={r}
                  fill={cfg.bg}
                  stroke={cfg.border || cfg.bg}
                  strokeWidth={hoveredNode === node.id ? 2 : 1}
                  opacity={hoveredNode === node.id ? 1 : 0.9}
                />
                {lines.map((line, li) => (
                  <text
                    key={li}
                    x={node.x}
                    y={node.y + (li - (lines.length - 1) / 2) * 13}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={cfg.text}
                    fontSize={node.type === 'root' ? 11 : node.type === 'main' ? 10 : 8}
                    fontWeight={node.type === 'root' ? '700' : node.type === 'main' ? '600' : '400'}
                  >
                    {line}
                  </text>
                ))}
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}

export default function MindMaps() {
  const { isDemo } = useAuthStore()
  const [documents, setDocuments] = useState([])
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [mindmap, setMindmap] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [savedMaps, setSavedMaps] = useState([])

  useEffect(() => {
    if (isDemo) {
      setDocuments([
        { id: 1, filename: 'Physics_Thermodynamics.pdf', subject: 'Physics' },
        { id: 2, filename: 'Organic_Chemistry_Notes.docx', subject: 'Chemistry' },
      ])
      setSavedMaps([DEMO_MINDMAP])
      setMindmap(DEMO_MINDMAP)
    } else {
      documentsApi.list().then(r => setDocuments(r.documents || [])).catch(() => {})
      mindmapApi.list().then(r => setSavedMaps(r.mindmaps || [])).catch(() => {})
    }
  }, [isDemo])

  const generate = async () => {
    if (!selectedDoc) { toast.error('Select a document first'); return }
    setGenerating(true)
    try {
      if (isDemo) {
        await new Promise(r => setTimeout(r, 1500))
        setMindmap(DEMO_MINDMAP)
        toast.success('Mind map generated (demo)')
      } else {
        const res = await mindmapApi.generate({ document_id: selectedDoc.id })
        setMindmap(res.mindmap)
        setSavedMaps(prev => [res.mindmap, ...prev])
        toast.success('Mind map generated')
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Visual Mind Maps</h1>
          <p className="text-gray-400 text-sm mt-0.5">AI-generated concept maps from your study materials</p>
        </div>
        <AiBadge isDemo={isDemo} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Controls */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="text-sm font-semibold text-white mb-3">Generate New Map</h3>
            <div className="space-y-2">
              {documents.map(doc => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc)}
                  className={`w-full text-left p-2.5 rounded-xl border text-sm transition-all ${selectedDoc?.id === doc.id ? 'bg-indigo-600/15 border-indigo-500/40 text-white' : 'bg-[#16142a] border-[#2d2b4e] text-gray-400 hover:text-white'}`}
                >
                  <span className="truncate block">{doc.filename}</span>
                  {doc.subject && <span className="text-xs text-indigo-400">{doc.subject}</span>}
                </button>
              ))}
            </div>
            <button
              onClick={generate}
              disabled={generating || !selectedDoc}
              className="btn-primary w-full mt-3 flex items-center justify-center gap-2 text-sm"
            >
              {generating ? <><Spinner size="sm" /> Generating…</> : <><Sparkles size={14} /> Generate Map</>}
            </button>
          </div>

          {savedMaps.length > 0 && (
            <div className="card">
              <h3 className="text-sm font-semibold text-white mb-3">Saved Maps</h3>
              <div className="space-y-2">
                {savedMaps.map(m => (
                  <button
                    key={m.id}
                    onClick={() => setMindmap(m)}
                    className={`w-full text-left p-2.5 rounded-xl border text-sm transition-all ${mindmap?.id === m.id ? 'bg-indigo-600/15 border-indigo-500/40 text-white' : 'bg-[#16142a] border-[#2d2b4e] text-gray-400 hover:text-white'}`}
                  >
                    <GitBranch size={12} className="inline mr-1 text-indigo-400" />
                    {m.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Map Canvas */}
        <div className="lg:col-span-3">
          {mindmap ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-white">{mindmap.title}</h2>
                <span className="text-xs text-gray-500">{mindmap.nodes?.length} nodes · {mindmap.edges?.length} connections</span>
              </div>
              <MindMapCanvas data={mindmap} />
            </div>
          ) : (
            <EmptyState
              icon={GitBranch}
              title="No mind map selected"
              description="Select a document and generate a visual concept map."
            />
          )}
        </div>
      </div>
    </div>
  )
}
