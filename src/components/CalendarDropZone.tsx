import { format } from 'date-fns'
import { useScheduler } from '../store'

interface CalendarDropZoneProps {
  day: Date
  hour: number
  children: React.ReactNode
  className?: string
}

/**
 * Zona de soltar para celdas del calendario.
 * Solo gestiona el feedback visual: resalta el slot cuando el usuario
 * arrastra un video sobre él. El procesamiento del drop se hace
 * desde un listener global de mouseup en CalendarView.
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
    setDropTarget,
  } = useScheduler()

  const isDragging = draggedVideoId !== null
  const dayStr = format(day, 'yyyy-MM-dd')
  const isTarget =
    isDragging &&
    dropTargetSlot !== null &&
    format(dropTargetSlot.day, 'yyyy-MM-dd') === dayStr &&
    dropTargetSlot.hour === hour

  const handleMouseEnter = (e: React.MouseEvent) => {
    if (!draggedVideoId) return
    e.preventDefault()
    setDropTarget({ day, hour })
  }

  const handleMouseLeave = (e: React.MouseEvent) => {
    // Solo limpiar si estamos saliendo del slot actual objetivo
    if (
      dropTargetSlot &&
      format(dropTargetSlot.day, 'yyyy-MM-dd') === dayStr &&
      dropTargetSlot.hour === hour
    ) {
      setDropTarget(null)
    }
  }

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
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
