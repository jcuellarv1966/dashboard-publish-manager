import { format } from 'date-fns'
import { useScheduler } from '../store'

interface CalendarDropZoneProps {
  day: Date
  hour: number
  children: React.ReactNode
  className?: string
}

/**
 * Zona de soltar para celdas del calendario. Detecta cuando un video
 * arrastrado se suelta sobre la celda y crea la publicación programada.
 */
export default function CalendarDropZone({
  day,
  hour,
  children,
  className = '',
}: CalendarDropZoneProps) {
  const {
    draggedVideoId,
    dropTargetSlot,
    setDraggedVideo,
    setDropTarget,
    schedulePost,
  } = useScheduler()

  const isDragging = draggedVideoId !== null
  const dayStr = format(day, 'yyyy-MM-dd')
  const isTarget =
    isDragging &&
    dropTargetSlot !== null &&
    format(dropTargetSlot.day, 'yyyy-MM-dd') === dayStr &&
    dropTargetSlot.hour === hour

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDropTarget({ day, hour })
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDropTarget({ day, hour })
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDropTarget(null)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDropTarget(null)
    const videoId =
      draggedVideoId ||
      e.dataTransfer.getData('videoId') ||
      e.dataTransfer.getData('text/plain')
    if (videoId) {
      const iso = `${dayStr}T${String(hour).padStart(2, '0')}:00`
      schedulePost(videoId, iso)
    }
    setDraggedVideo(null)
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative ${className}`}
    >
      {isTarget && (
        <div className="absolute inset-0 rounded-lg border-2 border-[#1E3A8A] bg-[#EEF2FF]/80 flex items-center justify-center pointer-events-none z-10">
          <span className="text-[10px] text-[#1E3A8A] font-bold">
            Soltar video aquí
          </span>
        </div>
      )}
      {children}
    </div>
  )
}
