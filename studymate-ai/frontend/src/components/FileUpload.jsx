import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, X, CheckCircle, AlertCircle } from 'lucide-react'
import clsx from 'clsx'
import { Spinner } from './ui'
import { documentsApi } from '../utils/api'
import { useAuthStore } from '../store'
import toast from 'react-hot-toast'

const ACCEPTED = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'text/plain': ['.txt'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
}

function FileRow({ file, state, progress, error, onRemove }) {
  const icons = {
    pending:    <div className="w-4 h-4 rounded-full border-2 border-gray-600" />,
    uploading:  <Spinner size="sm" />,
    processing: <Spinner size="sm" />,
    done:       <CheckCircle size={16} className="text-green-400" />,
    error:      <AlertCircle size={16} className="text-red-400" />,
  }
  return (
    <div className="flex items-center gap-3 p-3 bg-[#16142a] rounded-xl border border-[#2d2b4e]">
      <File size={16} className="text-indigo-400 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white truncate">{file.name}</p>
        <p className="text-xs text-gray-500">
          {(file.size / 1024).toFixed(1)} KB
          {state === 'uploading' && ` · Uploading ${progress}%`}
          {state === 'processing' && ' · Processing with AI…'}
          {state === 'done' && ' · Ready'}
          {error && ` · ${error}`}
        </p>
        {(state === 'uploading' || state === 'processing') && (
          <div className="mt-1.5 w-full bg-[#2d2b4e] rounded-full h-1">
            <div
              className="h-1 rounded-full bg-indigo-500 transition-all"
              style={{ width: state === 'uploading' ? `${progress}%` : '90%' }}
            />
          </div>
        )}
      </div>
      <div className="flex-shrink-0">{icons[state] || icons.pending}</div>
      {(state === 'pending' || state === 'error') && (
        <button onClick={() => onRemove(file.name)} className="btn-ghost p-1 text-gray-500 hover:text-red-400">
          <X size={12} />
        </button>
      )}
    </div>
  )
}

export default function FileUpload({ onUploaded, subject = '' }) {
  const [files, setFiles] = useState([])
  const [states, setStates] = useState({})
  const { isDemo } = useAuthStore()

  const onDrop = useCallback((accepted) => {
    const newFiles = accepted.filter(f => !files.find(x => x.name === f.name))
    setFiles(prev => [...prev, ...newFiles])
    setStates(prev => {
      const next = { ...prev }
      newFiles.forEach(f => { next[f.name] = { state: 'pending', progress: 0 } })
      return next
    })
  }, [files])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: 50 * 1024 * 1024,
    onDropRejected: (rejected) => {
      rejected.forEach(r => toast.error(`${r.file.name}: ${r.errors[0]?.message}`))
    }
  })

  const setState = (name, patch) => setStates(prev => ({
    ...prev,
    [name]: { ...prev[name], ...patch }
  }))

  const uploadAll = async () => {
    const pending = files.filter(f => states[f.name]?.state === 'pending')
    for (const file of pending) {
      setState(file.name, { state: 'uploading', progress: 0 })
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('subject', subject)
        await documentsApi.upload(formData, (e) => {
          const pct = Math.round((e.loaded * 100) / e.total)
          setState(file.name, { progress: pct })
        })
        setState(file.name, { state: 'processing' })
        // Small delay to show processing state
        await new Promise(r => setTimeout(r, 800))
        setState(file.name, { state: 'done' })
        onUploaded?.(file.name)
      } catch (err) {
        setState(file.name, { state: 'error', error: err.message })
        toast.error(`Failed to upload ${file.name}`)
      }
    }
  }

  const removeFile = (name) => {
    setFiles(prev => prev.filter(f => f.name !== name))
    setStates(prev => { const n = { ...prev }; delete n[name]; return n })
  }

  const hasPending = files.some(f => states[f.name]?.state === 'pending')

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={clsx(
          'border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200',
          isDragActive
            ? 'border-indigo-500 bg-indigo-500/5'
            : 'border-[#2d2b4e] hover:border-indigo-500/50 hover:bg-indigo-500/3'
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
            <Upload size={22} className="text-indigo-400" />
          </div>
          <div>
            <p className="text-white font-medium">
              {isDragActive ? 'Drop files here' : 'Drag & drop files'}
            </p>
            <p className="text-gray-500 text-sm mt-0.5">
              PDF, DOCX, PPTX, TXT, JPG, PNG · Max 50MB each
            </p>
          </div>
          <button type="button" className="btn-secondary text-sm">Browse Files</button>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map(file => (
            <FileRow
              key={file.name}
              file={file}
              state={states[file.name]?.state || 'pending'}
              progress={states[file.name]?.progress || 0}
              error={states[file.name]?.error}
              onRemove={removeFile}
            />
          ))}
          {hasPending && (
            <button onClick={uploadAll} className="btn-primary w-full mt-2">
              Upload {files.filter(f => states[f.name]?.state === 'pending').length} file(s)
            </button>
          )}
        </div>
      )}
    </div>
  )
}
