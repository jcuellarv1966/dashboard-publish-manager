import { useState } from 'react'
import { Upload, Plus, Trash2, Play, Check } from 'lucide-react'
import { useScheduler } from '../store'

export default function UploadView({ compact = false }: { compact?: boolean }) {
  const {
    videos,
    addVideo,
    removeVideo,
    selectedVideoId,
    setSelectedVideoId,
  } = useScheduler()
  const [files, setFiles] = useState<File[]>([])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    setFiles((prev) => [...prev, ...selected])
  }

  const handleSubmit = async () => {
    await Promise.all(files.map((f) => addVideo(f)))
    setFiles([])
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-gray-600" />
          <h1 className="text-lg font-semibold text-gray-800">
            {compact ? '1. Videos a publicar' : 'Subir videos'}
          </h1>
        </div>
        {compact && (
          <span className="text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded">
            {videos.length} disponibles
          </span>
        )}
      </div>

      {compact && (
        <p className="text-xs text-gray-500">
          Selecciona un video; luego elige una hora en el calendario.
        </p>
      )}

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-5 text-center hover:border-blue-400 hover:bg-blue-50 transition">
        <input
          type="file"
          multiple
          accept="video/*"
          className="hidden"
          onChange={handleInputChange}
        />
        <button
          onClick={() => document.querySelector('input[type=file]')?.click()}
          className="flex flex-col items-center gap-1.5 text-gray-600"
        >
          <Plus className="w-7 h-7" />
          <p className="text-sm font-medium">Seleccionar videos desde tu equipo</p>
          <p className="text-xs text-gray-400">MP4, MOV · varios archivos</p>
        </button>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
            Lista para subir ({files.length})
          </h2>
          <ul className="divide-y divide-gray-100">
            {files.map((file, i) => (
              <li key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div className="flex items-center gap-2 min-w-0">
                  <Play className="w-4 h-4 text-gray-500 shrink-0" />
                  <span className="text-sm text-gray-700 truncate">
                    {file.name}
                  </span>
                  <span className="text-xs text-gray-500 shrink-0">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <button
            onClick={handleSubmit}
            className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition"
          >
            Subir videos
          </button>
        </div>
      )}

      {videos.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
              Biblioteca de videos
            </h2>
            {selectedVideoId && (
              <span className="flex items-center gap-1 text-[11px] text-green-700">
                <Check className="w-3 h-3" /> Video seleccionado
              </span>
            )}
          </div>
          <div className={compact ? 'space-y-2' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'}>
            {videos.map((video) => {
              const selected = selectedVideoId === video.id
              return (
                <div
                  key={video.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  onClick={() => setSelectedVideoId(video.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedVideoId(video.id)
                    }
                  }}
                  className={`cursor-pointer rounded-lg border p-2 bg-white transition ${
                    selected
                      ? 'border-blue-600 ring-2 ring-blue-200 bg-blue-50/40'
                      : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/30'
                  }`}
                >
                  <div className="relative">
                    <video
                      src={video.url}
                      className={`w-full object-cover rounded bg-gray-100 ${
                        compact ? 'h-24' : 'h-32'
                      }`}
                      muted
                      playsInline
                      preload="metadata"
                    />
                    {selected && (
                      <span className="absolute top-1 right-1 flex items-center gap-1 bg-blue-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                        <Check className="w-3 h-3" /> Seleccionado
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">
                        {video.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(video.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        removeVideo(video.id)
                      }}
                      title="Eliminar video"
                      className="text-gray-400 hover:text-red-600 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
