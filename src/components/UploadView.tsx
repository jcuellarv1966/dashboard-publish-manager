import { useState } from 'react'
import { Upload, Plus, Trash2, Monitor } from 'lucide-react'
import { useScheduler } from '../store'

export default function UploadView() {
  const { videos, addVideo, removeVideo } = useScheduler()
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
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Upload className="w-5 h-5 text-gray-600" />
        <h1 className="text-lg font-semibold text-gray-800">Subir videos</h1>
      </div>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 hover:bg-blue-50 transition">
        <input
          type="file"
          multiple
          accept="video/*"
          className="hidden"
          onChange={handleInputChange}
        />
        <button
          onClick={() => document.querySelector('input[type=file]')?.click()}
          className="flex flex-col items-center gap-2 text-gray-600"
        >
          <Plus className="w-8 h-8" />
          <p className="text-sm font-medium">Seleccionar videos desde tu equipo</p>
          <p className="text-xs text-gray-400">MP4, MOV, hasta varios archivos</p>
        </button>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
            Lista para subir ({files.length})
          </h2>
          <ul className="divide-y divide-gray-100">
            {files.map((file, i) => (
              <li key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div className="flex items-center gap-3">
                  <Monitor className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-700 truncate max-w-[200px]">
                    {file.name}
                  </span>
                  <span className="text-xs text-gray-500 ml-auto">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <button
            onClick={handleSubmit}
            disabled={files.length === 0}
            className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            Subir videos
          </button>
        </div>
      )}

      {videos.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
            Biblioteca de videos
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {videos.map((video) => (
              <div
                key={video.id}
                className="border border-gray-200 rounded p-2 bg-white"
              >
                <video
                  src={video.url}
                  className="w-full h-32 object-cover rounded bg-gray-100"
                  muted
                  playsInline
                  preload="metadata"
                />
                <div className="mt-2">
                  <p className="text-xs font-medium text-gray-800 truncate">
                    {video.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(video.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  onClick={() => removeVideo(video.id)}
                  className="mt-2 text-xs text-red-600 hover:text-red-800 underline"
                >
                  Eliminar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
