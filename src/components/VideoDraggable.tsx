import { useState, useEffect } from 'react'
import { Trash2 } from 'lucide-react'
import { useScheduler } from '../store'

interface VideoDraggableProps {
  video: { id: string; name: string; url: string; size: number; type: string }
  selected: boolean
  checked?: boolean
  onSelect: (id: string) => void
  onToggleCheck?: (id: string) => void
  onRemove: (id: string) => void
  className?: string
}

export default function VideoDraggable({
  video,
  selected,
  checked,
  onSelect,
  onToggleCheck,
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

  const handleGlobalMouseUp = () => {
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
      className={`flex items-center gap-3.5 px-4 py-3.5 cursor-grab active:cursor-grabbing transition-colors ${
        isDragging ? 'opacity-40 ' : ''
      }${selected ? 'bg-[#EEF2FF]/40' : 'hover:bg-slate-50/70'} ${className}`}
    >
      <input
        type="checkbox"
        checked={checked ?? selected}
        onChange={() => (onToggleCheck ?? onSelect)(video.id)}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        aria-label={`Seleccionar ${video.name}`}
        className="w-[18px] h-[18px] rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1E3A8A] shrink-0 cursor-pointer"
      />

      <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] shrink-0 rounded-lg bg-slate-100 overflow-hidden">
        <video
          src={video.url}
          className="w-full h-full object-cover pointer-events-none"
          muted
          playsInline
          preload="metadata"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold text-slate-800 truncate" title={video.name}>
          {video.name}
        </p>
        <p className="text-[13px] text-slate-500 mt-0.5">
          {(video.size / 1024 / 1024).toFixed(1)} MB · id {video.id.slice(0, 8)}
        </p>
      </div>

      <button
        type="button"
        onClick={handleRemove}
        onMouseDown={(e) => e.stopPropagation()}
        title="Eliminar video"
        aria-label={`Eliminar ${video.name}`}
        className="text-slate-400 hover:text-red-600 shrink-0 p-1 transition"
      >
        <Trash2 className="w-5 h-5" />
      </button>
    </div>
  )
}
