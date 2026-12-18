import { useState } from 'react'
import { Calendar, Clock, Plus, Monitor } from 'lucide-react'
import { useScheduler } from '../store'
import PublishModal from './PublishModal'
import {
  getWeekDays,
  formatHour,
  formatDay,
  isSameDayDate,
  getHourKey,
} from '../lib/dateUtils'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

export default function CalendarView() {
  const { scheduledPosts, videos, schedulePost, setOpenModal, openModal } =
    useScheduler()
  const [view, setView] = useState<'week' | 'month'>('week')
  const [weekStart, setWeekStart] = useState(new Date())
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)

  const days = getWeekDays(weekStart)

  const postsBySlot = scheduledPosts.reduce<Record<string, string[]>>((acc, p) => {
    const key = getHourKey(p.publishAt)
    acc[key] = acc[key] ? [...acc[key], p.id] : [p.id]
    return acc
  }, {})

  const handleCellClick = (day: Date, hour: number) => {
    const iso = `${day.toISOString().split('T')[0]}T${String(hour).padStart(2, '00')}:00`
    setSelectedSlot(iso)
    setOpenModal(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-600" />
          <h1 className="text-lg font-semibold text-gray-800">Calendario de publicaciones</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setView('week')}
            className={`px-3 py-1.5 rounded border text-sm font-medium transition ${
              view === 'week'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300'
            }`}
          >
            Semana
          </button>
          <button
            onClick={() => setView('month')}
            className={`px-3 py-1.5 rounded border text-sm font-medium transition ${
              view === 'month'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300'
            }`}
          >
            Mes
          </button>
        </div>
      </div>

      {view === 'week' ? (
        <WeekView
          days={days}
          postsBySlot={postsBySlot}
          onCellClick={handleCellClick}
          videos={videos}
        />
      ) : (
        <MonthView days={days} onCellClick={handleCellClick} />
      )}

      <PublishModal
        open={openModal}
        setOpen={setOpenModal}
        initialSlot={selectedSlot}
      />
    </div>
  )
}

function WeekView({
  days,
  postsBySlot,
  onCellClick,
  videos,
}: {
  days: Date[]
  postsBySlot: Record<string, string[]>
  onCellClick: (day: Date, hour: number) => void
  videos: { id: string; name: string }[]
}) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
        <div className="px-2 py-2 text-center font-semibold text-sm text-gray-600 border-r border-gray-200">Hora</div>
        {days.map((day) => (
          <div key={day.toISOString()} className="px-2 py-2 text-center font-semibold text-sm text-gray-600 border-r border-gray-200">
            {formatDay(day)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 h-[calc(100vh-200px)]">
        {/* Hora columna */}
        <div className="border-r border-gray-200 flex flex-col">
          {HOURS.map((h) => (
            <div key={h} className="flex items-center justify-center py-1 text-[10px] text-gray-400 border-b border-gray-100">
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* Celdas */}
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
                    const v = videos.find((v) => {
                      // Necesitamos acceder al video por id, pero aquí no tenemos el mapeo directo.
                      // Dejamos un placeholder del nombre si lo tuviéramos; por simplicidad mostramos "Video".
                      return true
                    })
                    return (
                      <div key={pid} className="scheduled-chip chip-pending truncate">
                        🎬 Video {pid.slice(0, 4)}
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

function MonthView({
  days,
  onCellClick,
}: {
  days: Date[]
  onCellClick: (day: Date, hour: number) => void
}) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
        {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => (
          <div key={d} className="px-2 py-2 text-center font-semibold text-sm text-gray-600 border-r border-gray-200">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0 p-1">
        {days.map((day) => (
          <div
            key={day.toISOString()}
            className="aspect-square border border-gray-200 rounded flex flex-col items-center justify-center p-1 cursor-pointer hover:bg-gray-50 transition"
            onClick={() => onCellClick(day, 10)}
          >
            <span className="text-[10px] font-semibold text-gray-700">{day.getDate()}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
