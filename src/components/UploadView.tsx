import { useRef, useState } from 'react'
import { UploadCloud, Folder, Trash2, Play, Check } from 'lucide-react'
import { useScheduler } from '../store'
import VideoDraggable from './VideoDraggable'

export default function UploadView({ compact = false }: { compact?: boolean }) {
  const {
    videos,
    pendingFiles,
    addPendingFiles,
    removePendingFile,
    uploadPendingFiles,
    removeVideo,
    selectedVideoId,
    setSelectedVideoId,
  } = useScheduler()
  const [isUploading, setIsUploading] = useState(false)
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    e.target.value = ''
    if (selected.length > 0) {
      await addPendingFiles(selected)
    }
  }

  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingFile(false)
    const dropped = Array.from(e.dataTransfer.files || []).filter(
      (file) => file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|avi)$/i.test(file.name)
    )
    if (dropped.length > 0) {
      await addPendingFiles(dropped)
    }
  }

  const handleSubmit = async () => {
    if (isUploading || pendingFiles.length === 0) return
    setIsUploading(true)
    try {
      await uploadPendingFiles()
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="dashboard-card p-6 space-y-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-700">
            SPRINT 2 · INSUMOS
          </span>
          {videos.length > 0 && (
            <span className="text-[11px] font-semibold text-[#1E3A8A] bg-[#EEF2FF] px-2.5 py-0.5 rounded-full border border-indigo-200/70">
              {videos.length} {videos.length === 1 ? 'video' : 'videos'}
            </span>
          )}
        </div>
        <h1 className="text-xl font-bold text-slate-900 mt-1">
          1. Subir videos
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Selecciona uno o varios videos de tu equipo para asignar al calendario.
        </p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDraggingFile(true)
        }}
        onDragEnter={(e) => {
          e.preventDefault()
          setIsDraggingFile(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDraggingFile(false)
          }
        }}
        onDrop={handleDropFiles}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
          isDraggingFile
            ? 'border-[#1E3A8A] bg-[#EEF2FF]/70'
            : 'border-slate-300 bg-slate-50/40 hover:border-indigo-400 hover:bg-indigo-50/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*"
          className="hidden"
          onChange={handleInputChange}
        />
        <div className="flex flex-col items-center">
          <UploadCloud className="w-7 h-7 text-[#1E3A8A]" />
          <p className="text-sm font-semibold text-slate-800 mt-2.5 leading-snug">
            Arrastra tus videos aquí o selecciónalos desde tu equipo
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Puedes elegir varios archivos a la vez · Máx. 100 MB por video
          </p>
          <button
            type="button"
            aria-label="Seleccionar videos desde tu equipo"
            onClick={(e) => {
              e.stopPropagation()
              fileInputRef.current?.click()
            }}
            className="mt-4 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#1E3A8A] text-white hover:bg-[#172E6E] shadow-sm transition"
          >
            <Folder className="w-5 h-5" />
          </button>
        </div>
      </div>

      {pendingFiles.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <h2 className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
            Lista para subir ({pendingFiles.length})
          </h2>
          <ul className="space-y-1.5">
            {pendingFiles.map(({ id, file }) => (
              <li
                key={id}
                className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200/70 rounded-xl"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Play className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                  <span className="text-xs font-medium text-slate-700 truncate">
                    {file.name}
                  </span>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removePendingFile(id)}
                  title="Quitar de la lista"
                  className="text-slate-400 hover:text-red-600 shrink-0 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isUploading}
            className="w-full py-2.5 bg-[#1E3A8A] text-white text-sm font-semibold rounded-xl hover:bg-[#172E6E] disabled:opacity-50 transition shadow-sm"
          >
            {isUploading ? 'Subiendo...' : 'Subir videos'}
          </button>
        </div>
      )}

      <div className="pt-1">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
            VIDEOS DISPONIBLES
          </h2>
          {selectedVideoId && (
            <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <Check className="w-3 h-3" /> Video seleccionado
            </span>
          )}
        </div>

        {videos.length === 0 ? (
          <p className="text-xs text-slate-500">
            Todavía no hay videos cargados.
          </p>
        ) : (
          <div className={compact ? 'space-y-2.5' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'}>
            {videos.map((video) => {
              const selected = selectedVideoId === video.id
              return (
                <VideoDraggable
                  key={video.id}
                  video={video}
                  selected={selected}
                  onSelect={setSelectedVideoId}
                  onRemove={removeVideo}
                  className={compact ? 'h-auto' : 'h-full'}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
