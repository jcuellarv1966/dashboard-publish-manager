import { useCallback, useEffect, useRef, useState } from 'react'
import { UploadCloud, Folder, Film, Check } from 'lucide-react'
import { useScheduler } from '../store'
import VideoDraggable from './VideoDraggable'

export default function UploadView({ compact = false }: { compact?: boolean }) {
  const {
    videos,
    pendingFiles,
    addPendingFiles,
    removePendingFile,
    promotePendingFile,
    uploadPendingFiles,
    removeVideo,
    selectedVideoIds,
    setSelectedVideoIds,
  } = useScheduler()
  const [isUploading, setIsUploading] = useState(false)
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const selectAllRef = useRef<HTMLInputElement>(null)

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

  const handleToggleCheck = useCallback(
    (id: string) => {
      setSelectedVideoIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      )
    },
    [setSelectedVideoIds]
  )

  // Clic en la fila: selecciona solo ese video (los checks permiten selección múltiple).
  const handleSelect = useCallback(
    (id: string) => setSelectedVideoIds([id]),
    [setSelectedVideoIds]
  )

  const allChecked =
    videos.length > 0 &&
    videos.every((video) => selectedVideoIds.includes(video.id))
  const someChecked = videos.some((video) => selectedVideoIds.includes(video.id))

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someChecked && !allChecked
    }
  }, [someChecked, allChecked])

  const handleSelectAll = () => {
    setSelectedVideoIds(allChecked ? [] : videos.map((video) => video.id))
  }

  return (
    <div className={`dashboard-card ${compact ? 'p-5' : 'p-6'}`}>
      <div className="space-y-5">
        <p className="text-[17px] font-medium leading-snug text-slate-800">
          Selecciona uno o varios videos de tu equipo para asignar al calendario.
        </p>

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
          className={`border-2 border-dashed rounded-2xl px-5 py-8 text-center cursor-pointer transition ${
            isDraggingFile
              ? 'border-[#1E3A8A] bg-[#EEF2FF]/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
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
            <UploadCloud className="w-8 h-8 text-[#1E3A8A]" strokeWidth={1.8} />
            <p className="text-base font-bold text-slate-800 mt-3 leading-snug max-w-[280px]">
              Arrastra tus videos aquí o selecciónalos desde tu equipo
            </p>
            <p className="text-[13px] text-slate-500 mt-2">
              Puedes elegir varios archivos a la vez · Máx. 100 MB por video
            </p>
            <button
              type="button"
              aria-label="Seleccionar videos desde tu equipo"
              onClick={(e) => {
                e.stopPropagation()
                fileInputRef.current?.click()
              }}
              className="mt-5 inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1E3A8A] text-white hover:bg-[#172E6E] shadow-sm transition"
            >
              <Folder className="w-6 h-6" />
            </button>
          </div>
        </div>

        {pendingFiles.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Lista para subir ({pendingFiles.length})
            </h2>
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
              {pendingFiles.map(({ id, file }) => {
                const url = URL.createObjectURL(file)
                return (
                  <VideoDraggable
                    key={id}
                    video={{
                      id,
                      name: file.name,
                      url,
                      size: file.size,
                      type: file.type,
                    }}
                    selected={selectedVideoIds.includes(id)}
                    checked={selectedVideoIds.includes(id)}
                    onSelect={promotePendingFile}
                    onToggleCheck={promotePendingFile}
                    onRemove={() => removePendingFile(id)}
                  />
                )
              })}
            </div>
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

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-bold text-slate-700 uppercase tracking-wider">
              VIDEOS DISPONIBLES
            </h2>
            {selectedVideoIds.length > 0 && (
              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <Check className="w-3 h-3" />
                {selectedVideoIds.length === 1
                  ? 'Video seleccionado'
                  : `${selectedVideoIds.length} videos seleccionados`}
              </span>
            )}
          </div>

          <label className="flex items-center gap-2.5 w-fit cursor-pointer select-none">
            <input
              ref={selectAllRef}
              type="checkbox"
              checked={allChecked}
              onChange={handleSelectAll}
              aria-label="Seleccionar todos"
              className="w-[18px] h-[18px] rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1E3A8A] cursor-pointer"
            />
            <span className="text-sm text-slate-700">Seleccionar todos</span>
          </label>

          <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
            {videos.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500">
                Todavía no hay videos cargados.
              </p>
            ) : (
              videos.map((video) => (
                <VideoDraggable
                  key={video.id}
                  video={video}
                  selected={selectedVideoIds.includes(video.id)}
                  checked={selectedVideoIds.includes(video.id)}
                  onSelect={handleSelect}
                  onToggleCheck={handleToggleCheck}
                  onRemove={removeVideo}
                />
              ))
            )}

            <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 text-xs text-slate-600 border-t border-slate-200">
              <Film className="w-4 h-4 text-slate-500" />
              <span>
                {videos.length} {videos.length === 1 ? 'video listo' : 'videos listos'} para asignar
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
