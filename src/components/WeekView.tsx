import { formatDay } from '../lib/dateUtils'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

interface WeekViewProps {
  days: Date[]
  postsBySlot: Record<string, string[]>
  onCellClick: (day: Date, hour: number) => void
  videos: { id: string; name: string }[]
}

/**
 * Vista Semana: grilla de días en columnas y horas en filas (08:00 a 22:00).
 * Cada celda es un slot día-hora clickeable para programar una publicación.
 */
export default function WeekView({
  days,
  postsBySlot,
  onCellClick,
  videos,
}: WeekViewProps) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
        <div className="px-2 py-2 text-center font-semibold text-sm text-gray-600 border-r border-gray-200">
          Hora
        </div>
        {days.map((day) => (
          <div
            key={day.toISOString()}
            className="px-2 py-2 text-center font-semibold text-sm text-gray-600 border-r border-gray-200"
          >
            {formatDay(day)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 h-[calc(100vh-200px)]">
        {/* Columna de horas */}
        <div className="border-r border-gray-200 flex flex-col">
          {HOURS.map((h) => (
            <div
              key={h}
              className="flex items-center justify-center py-1 text-[10px] text-gray-400 border-b border-gray-100"
            >
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* Celdas de días × horas */}
        {days.map((day) => (
          <div key={day.toISOString()} className="border-r border-gray-200 flex flex-col">
            {HOURS.map((hour) => {
              const iso = `${day.toISOString().split('T')[0]}T${String(hour).padStart(2, '0')}:00`
              const postIds = postsBySlot[iso] || []
              return (
                <div
                  key={iso}
                  className="slot-cell flex flex-col gap-0.5"
                  onClick={() => onCellClick(day, hour)}
                >
                  {postIds.map((pid) => {
                    const v = videos.find((video) => video.id === pid)
                    return (
                      <div
                        key={pid}
                        className="scheduled-chip chip-pending truncate"
                      >
                        🎬 {v?.name || pid.slice(0, 4)}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
