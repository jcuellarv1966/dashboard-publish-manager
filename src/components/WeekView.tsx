import { format } from 'date-fns'
import { X } from 'lucide-react'
import { formatDay } from '../lib/dateUtils'
import { resolveVideoIdsForSchedule, useScheduler } from '../store'
import CalendarDropZone from './CalendarDropZone'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

interface WeekViewProps {
  days: Date[]
  postsBySlot: Record<string, string[]>
  videos: { id: string; name: string }[]
  selectedVideoIds: string[]
  schedulePosts: (videoIds: string[], publishAt: string) => void
  onRemovePost?: (id: string) => void
  postVideoMap?: Record<string, string>
}

/**
 * Vista Semana: grilla de días en columnas y horas en filas (08:00 a 22:00).
 * Cada celda es un slot día-hora clickeable para programar una publicación
 * y también zona de soltar para videos arrastrados desde la biblioteca.
 */
export default function WeekView({
  days,
  postsBySlot,
  videos,
  selectedVideoIds,
  schedulePosts,
  onRemovePost,
  postVideoMap = {},
}: WeekViewProps) {
  const { draggedVideoId } = useScheduler()
  const canSchedule = draggedVideoId !== null || selectedVideoIds.length > 0

  const handleCellClick = (day: Date, hour: number) => {
    const targetVideoIds = resolveVideoIdsForSchedule(selectedVideoIds, draggedVideoId)
    if (targetVideoIds.length === 0) return
    const iso = `${format(day, 'yyyy-MM-dd')}T${String(hour).padStart(2, '0')}:00`
    schedulePosts(targetVideoIds, iso)
  }

  return (
    <div className="border border-slate-200/90 rounded-2xl overflow-hidden bg-white">
      <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-slate-50/70">
        <div className="px-2 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 border-r border-slate-200">
          Hora
        </div>
        {days.map((d) => (
          <div
            key={format(d, 'yyyy-MM-dd')}
            className="px-2 py-2.5 text-center font-semibold text-xs text-slate-700 capitalize border-r last:border-r-0 border-slate-200"
          >
            {formatDay(d)}
          </div>
        ))}
      </div>

      <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
        {HOURS.map((hour) => (
          <div
            key={hour}
            className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))]"
          >
            <div className="px-2 py-2 flex items-center justify-center text-[11px] font-medium text-slate-500 border-r border-slate-200 bg-slate-50/40">
              {String(hour).padStart(2, '0')}:00
            </div>
            {days.map((day) => {
              const iso = `${format(day, 'yyyy-MM-dd')}T${String(hour).padStart(2, '0')}:00`
              const postIds = postsBySlot[iso] || []
              return (
                <CalendarDropZone
                  key={iso}
                  day={day}
                  hour={hour}
                  className="min-h-[54px] border-r last:border-r-0 border-slate-100 p-1 transition hover:bg-indigo-50/40"
                >
                  <div
                    onClick={() => handleCellClick(day, hour)}
                    className={`w-full h-full flex flex-col gap-0.5 ${
                      canSchedule ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {postIds.map((pid) => {
                      const videoId = postVideoMap[pid] || pid
                      const v = videos.find((video) => video.id === videoId)
                      return (
                        <div
                          key={pid}
                          className="scheduled-chip chip-pending flex items-center justify-between gap-1"
                          title={v?.name}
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
                </CalendarDropZone>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
