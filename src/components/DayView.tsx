import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { X } from 'lucide-react'
import { resolveVideoIdsForSchedule, useScheduler } from '../store'
import CalendarDropZone from './CalendarDropZone'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

interface DayViewProps {
  day: Date
  videos: { id: string; name: string }[]
  postsBySlot: Record<string, string[]>
  selectedVideoIds: string[]
  schedulePosts: (videoIds: string[], publishAt: string) => void
  onRemovePost?: (id: string) => void
  postVideoMap?: Record<string, string>
}

/**
 * Vista "Hoy": agenda del día con horas en filas (08:00 a 22:00).
 * Cada celda es clickeable (si hay video seleccionado) y zona de soltar para videos arrastrados.
 */
export default function DayView({
  day,
  videos,
  postsBySlot,
  selectedVideoIds,
  schedulePosts,
  onRemovePost,
  postVideoMap = {},
}: DayViewProps) {
  const { draggedVideoId } = useScheduler()
  const dayKey = format(day, 'yyyy-MM-dd')
  const dayLabel = format(day, "EEEE d 'de' MMMM", { locale: es })
  const canSchedule = draggedVideoId !== null || selectedVideoIds.length > 0

  const handleHourClick = (hour: number) => {
    const targetVideoIds = resolveVideoIdsForSchedule(selectedVideoIds, draggedVideoId)
    if (targetVideoIds.length === 0) return
    const iso = `${dayKey}T${String(hour).padStart(2, '0')}:00`
    schedulePosts(targetVideoIds, iso)
  }

  return (
    <div className="border border-slate-200/90 rounded-2xl overflow-hidden bg-white">
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-800 capitalize">
          {dayLabel}
        </h2>
        <span className="text-[11px] font-medium text-slate-500">
          {canSchedule
            ? selectedVideoIds.length > 1
              ? `${selectedVideoIds.length} videos seleccionados · haz clic en una hora`
              : 'Haz clic en una hora o arrastra un video'
            : 'Arrastra o selecciona un video para programar'}
        </span>
      </div>

      <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
        {HOURS.map((hour) => {
          const iso = `${dayKey}T${String(hour).padStart(2, '0')}:00`
          const postIds = postsBySlot[iso] || []
          return (
            <CalendarDropZone
              key={iso}
              day={day}
              hour={hour}
              className="hover:bg-indigo-50/40 transition"
            >
              <div
                onClick={() => handleHourClick(hour)}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 min-h-[46px] ${
                  canSchedule ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-semibold text-slate-700 w-12">
                    {String(hour).padStart(2, '0')}:00
                  </span>
                  {postIds.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#1E3A8A] text-[10px] text-white font-bold">
                      {postIds.length}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                  {postIds.map((pid) => {
                    const videoId = postVideoMap[pid] || pid
                    const v = videos.find((video) => video.id === videoId)
                    return (
                      <div
                        key={pid}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF2FF] border border-indigo-200/70 text-[11px] font-medium text-[#1E3A8A] max-w-[240px]"
                      >
                        <span className="truncate">🎬 {v?.name || pid.slice(0, 4)}</span>
                        {onRemovePost && (
                          <button
                            type="button"
                            aria-label="Quitar publicación"
                            onClick={(e) => {
                              e.stopPropagation()
                              onRemovePost(pid)
                            }}
                            className="text-indigo-500 hover:text-red-600 shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </CalendarDropZone>
          )
        })}
      </div>
    </div>
  )
}
