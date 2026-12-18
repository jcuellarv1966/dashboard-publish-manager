import { formatHour } from '../lib/dateUtils'
import { useScheduler } from '../store'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

interface DayViewProps {
  day: Date
  onCellClick: (day: Date, hour: number) => void
  videos: { id: string; name: string }[]
  postsBySlot: Record<string, string[]>
}

/**
 * Vista "Hoy": agenda del día con horas en filas (08:00 a 22:00).
 * Muestra los slots de un solo día con las publicaciones programadas.
 */
export default function DayView({
  day,
  onCellClick,
  videos,
  postsBySlot,
}: DayViewProps) {
  const dayKey = day.toISOString().split('T')[0]

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="border-b border-gray-200 bg-gray-50 p-3">
        <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
          {formatHour(day)} — {dayKey}
        </h2>
      </div>

      <div className="grid grid-cols-2 h-[calc(100vh-200px)]">
        {/* Columna de horas */}
        <div className="border-r border-gray-200 flex flex-col">
          {HOURS.map((h) => (
            <div
              key={h}
              className="flex items-center justify-center py-2 text-[10px] text-gray-400 border-b border-gray-100"
            >
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* Columna de celdas del día */}
        <div className="flex flex-col">
          {HOURS.map((hour) => {
            const iso = `${dayKey}T${String(hour).padStart(2, '0')}:00`
            const postIds = postsBySlot[iso] || []
            return (
              <div
                key={iso}
                className="border-b border-gray-100 flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-blue-50 transition"
                onClick={() => onCellClick(day, hour)}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-700">
                    {String(hour).padStart(2, '0')}:00
                  </span>
                  {postIds.length > 0 && (
                    <span className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center">
                      <span className="text-[8px] text-white font-bold">
                        {postIds.length}
                      </span>
                    </span>
                  )}
                </div>
                {postIds.map((pid) => {
                  const v = videos.find((video) => video.id === pid)
                  return (
                    <div
                      key={pid}
                      className="mt-1 flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-[9px] text-blue-700"
                    >
                      🎬 {v?.name || pid.slice(0, 4)}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
