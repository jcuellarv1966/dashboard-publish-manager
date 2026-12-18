import { useState, useEffect } from 'react'
import { Play, Trash2, Check } from 'lucide-react'
import { useScheduler } from '../store'

interface VideoDraggableProps {
  video: { id: string; name: string; url: string; size: number; type: string }
  selected: boolean
  onSelect: (id: string) => void
  onRemove: (id: string) => void
  className?: string
}

export default function VideoDraggable({
  video,
  selected,
  onSelect,
  onRemove,
  className = '',
}: VideoDraggableProps) {
  const { draggedVideoId, setDraggedVideo } = useScheduler()
  const [isDragging, setIsDragging] = useState(false)

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDraggedVideo(video.id)
    setIsDragging(true)
  }

  const handleGlobalMouseUp = (e: MouseEvent) => {
    if (!isDragging) return
    setIsDragging(false)
    setDraggedVideo(null)
  }

  useEffect(() => {
    if (!isDragging) return
    window.addEventListener('mouseup', handleGlobalMouseUp)
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp)
  }, [isDragging])

  const handleClick = (e: React.MouseEvent) => {
    if (isDragging) return
    e.stopPropagation()
    onSelect(video.id)
  }

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    onRemove(video.id)
  }

  return (
    <div
      data-testid="video-draggable-card"
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className={`relative group cursor-grab active:cursor-grabbing rounded-xl border p-2.5 transition ${
        isDragging ? 'opacity-40 ' : ''
      }${
        selected
          ? 'border-[#1E3A8A] ring-2 ring-indigo-200 bg-[#EEF2FF]/50'
          : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/70'
      } ${className}`}
    >
      <div className="relative w-full aspect-video rounded-lg bg-slate-100 overflow-hidden">
        <video
          src={video.url}
          className="w-full h-full object-cover pointer-events-none"
          muted
          playsInline
          preload="metadata"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/15 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <Play className="w-6 h-6 text-white drop-shadow" />
        </div>
        {selected && (
          <span className="absolute top-1.5 right-1.5 flex items-center gap-1 bg-[#1E3A8A] text-white text-[10px] font-semibold px-2 py-0.5 rounded-md shadow-sm">
            <Check className="w-3 h-3" /> Seleccionado
          </span>
        )}
      </div>
      <div className="mt-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-800 truncate">
            {video.name}
          </p>
          <p className="text-[11px] text-slate-500">
            {(video.size / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>
        <button
          type="button"
          onClick={handleRemove}
          title="Eliminar video"
          className="text-slate-400 hover:text-red-600 shrink-0 transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
