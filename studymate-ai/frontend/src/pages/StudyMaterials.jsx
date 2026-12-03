import { useEffect, useState } from 'react'
import { FolderOpen, Upload, FileText, Image, File, Trash2, Eye, Search, Filter, RefreshCw } from 'lucide-react'
import { documentsApi } from '../utils/api'
import { useAuthStore } from '../store'
import { Badge, EmptyState, PageLoader, Modal } from '../components/ui'
import FileUpload from '../components/FileUpload'
import { formatDate, truncate } from '../utils/helpers'
import toast from 'react-hot-toast'

const DEMO_DOCS = [
  { id: 1, filename: 'Physics_Thermodynamics.pdf', subject: 'Physics', topic: 'Thermodynamics', size_kb: 1240, page_count: 45, created_at: new Date(Date.now() - 3*86400000).toISOString(), overview: 'Comprehensive coverage of thermodynamics laws, heat engines, entropy, and Carnot cycle with solved examples.' },
  { id: 2, filename: 'Organic_Chemistry_Notes.docx', subject: 'Chemistry', topic: 'Organic Chemistry', size_kb: 892, page_count: 32, created_at: new Date(Date.now() - 7*86400000).toISOString(), overview: 'Detailed notes on functional groups, reaction mechanisms, isomerism, and named reactions in organic chemistry.' },
  { id: 3, filename: 'Integration_Calculus.pdf', subject: 'Mathematics', topic: 'Calculus', size_kb: 1560, page_count: 58, created_at: new Date(Date.now() - 14*86400000).toISOString(), overview: 'Integration techniques including substitution, parts, partial fractions, and applications to area and volume.' },
  { id: 4, filename: 'Data_Structures_Notes.pdf', subject: 'Computer Science', topic: 'Data Structures', size_kb: 2100, page_count: 78, created_at: new Date(Date.now() - 2*86400000).toISOString(), overview: 'Arrays, linked lists, trees, graphs, hash tables, sorting algorithms, and complexity analysis.' },
  { id: 5, filename: 'Newton_Laws_Motion.pptx', subject: 'Physics', topic: 'Mechanics', size_kb: 3450, page_count: 24, created_at: new Date(Date.now() - 10*86400000).toISOString(), overview: 'Visual presentation on Newton\'s three laws, applications, friction, circular motion, and momentum conservation.' },
]

const FILE_ICONS = {
  pdf: { icon: FileText, color: 'text-red-400' },
  docx: { icon: FileText, color: 'text-blue-400' },
  pptx: { icon: File, color: 'text-orange-400' },
  txt: { icon: FileText, color: 'text-gray-400' },
  jpg: { icon: Image, color: 'text-green-400' },
  png: { icon: Image, color: 'text-green-400' },
  default: { icon: File, color: 'text-gray-400' },
}

function getFileIcon(filename) {
  const ext = filename?.split('.').pop()?.toLowerCase()
  return FILE_ICONS[ext] || FILE_ICONS.default
}

export default function StudyMaterials() {
  const { isDemo } = useAuthStore()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [filterSubject, setFilterSubject] = useState('All')
  const [previewDoc, setPreviewDoc] = useState(null)

  const load = async () => {
    setLoading(true)
    if (isDemo) { setDocs(DEMO_DOCS); setLoading(false); return }
    try {
      const res = await documentsApi.list()
      setDocs(res.documents || [])
    } catch {
      setDocs(DEMO_DOCS)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [isDemo])

  const handleDelete = async (id) => {
    if (!confirm('Delete this document?')) return
    if (isDemo) { setDocs(d => d.filter(x => x.id !== id)); return }
    try {
      await documentsApi.delete(id)
      setDocs(d => d.filter(x => x.id !== id))
      toast.success('Document deleted')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const subjects = ['All', ...new Set(docs.map(d => d.subject).filter(Boolean))]
  const filtered = docs.filter(d => {
    const matchSearch = !search || d.filename.toLowerCase().includes(search.toLowerCase()) || d.subject?.toLowerCase().includes(search.toLowerCase())
    const matchSubject = filterSubject === 'All' || d.subject === filterSubject
    return matchSearch && matchSubject
  })

  if (loading) return <PageLoader />

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Study Materials</h1>
          <p className="text-gray-400 text-sm mt-0.5">{docs.length} documents uploaded · AI-processed and indexed</p>
        </div>
        <button onClick={() => setUploadOpen(true)} className="btn-primary flex items-center gap-2 text-sm">
          <Upload size={16} /> Upload Documents
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            className="input pl-9"
            placeholder="Search documents…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {subjects.map(s => (
            <button
              key={s}
              onClick={() => setFilterSubject(s)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-all border ${
                filterSubject === s
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-[#1a1830] border-[#2d2b4e] text-gray-400 hover:text-white hover:border-indigo-500/40'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Document Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No documents yet"
          description="Upload your study materials — PDFs, DOCX, PPTX, images — and AI will process them automatically."
          action={<button onClick={() => setUploadOpen(true)} className="btn-primary flex items-center gap-2"><Upload size={16} /> Upload Now</button>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(doc => {
            const { icon: Icon, color } = getFileIcon(doc.filename)
            return (
              <div key={doc.id} className="card hover:border-indigo-500/40 transition-all group">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#16142a] border border-[#2d2b4e] flex items-center justify-center">
                      <Icon size={18} className={color} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate max-w-[160px]">{doc.filename}</p>
                      <p className="text-xs text-gray-500">{(doc.size_kb / 1024).toFixed(1)} MB · {doc.page_count || '?'} pages</p>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setPreviewDoc(doc)} className="btn-ghost p-1.5">
                      <Eye size={14} />
                    </button>
                    <button onClick={() => handleDelete(doc.id)} className="btn-ghost p-1.5 hover:text-red-400">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {doc.subject && (
                  <Badge color="default" className="mb-2">{doc.subject}</Badge>
                )}
                {doc.topic && (
                  <Badge color="purple" className="mb-2 ml-1">{doc.topic}</Badge>
                )}

                {doc.overview && (
                  <p className="text-xs text-gray-500 leading-relaxed mt-2">{truncate(doc.overview, 120)}</p>
                )}

                <p className="text-xs text-gray-600 mt-3">Uploaded {formatDate(doc.created_at)}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Upload Modal */}
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Study Materials" size="md">
        <FileUpload
          onUploaded={(name) => {
            toast.success(`${name} processed successfully`)
            load()
          }}
        />
        <p className="text-xs text-gray-500 mt-4 text-center">
          Documents are extracted and indexed using IBM watsonx.ai embeddings{isDemo ? ' (demo simulation)' : ''}.
        </p>
      </Modal>

      {/* Preview Modal */}
      <Modal open={!!previewDoc} onClose={() => setPreviewDoc(null)} title={previewDoc?.filename} size="lg">
        {previewDoc && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="card p-3 text-center">
                <p className="text-xs text-gray-500">Pages</p>
                <p className="text-xl font-bold text-white">{previewDoc.page_count || '—'}</p>
              </div>
              <div className="card p-3 text-center">
                <p className="text-xs text-gray-500">Size</p>
                <p className="text-xl font-bold text-white">{(previewDoc.size_kb / 1024).toFixed(1)} MB</p>
              </div>
              <div className="card p-3 text-center">
                <p className="text-xs text-gray-500">Subject</p>
                <p className="text-sm font-bold text-white">{previewDoc.subject || '—'}</p>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-white mb-2">AI-Generated Overview</h3>
              <div className="bg-[#16142a] border border-[#2d2b4e] rounded-xl p-4">
                <p className="text-sm text-gray-300 leading-relaxed">{previewDoc.overview || 'No overview available.'}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
