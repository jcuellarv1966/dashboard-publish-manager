import { useRef, useState, useEffect } from 'react'
import {
  Calendar,
  CalendarRange,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react'
import { format, addDays, subDays, addWeeks, subWeeks } from 'date-fns'
import { es } from 'date-fns/locale'
import { useScheduler, resolveVideoIdsForSchedule } from '../store'
import { useAuthStore } from '../lib/authStore'
import WeekView from './WeekView'
import DayView from './DayView'
import {
  getWeekDays,
  isSameDayDate,
  getHourKey,
  getMonthDays,
  isCurrentMonthDay,
  formatMonthYear,
} from '../lib/dateUtils'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

export default function CalendarView() {
  const {
    scheduledPosts,
    videos,
    schedulePosts,
    removeScheduledPost,
    selectedVideoIds,
    draggedVideoId,
    setDraggedVideo,
    dropTargetSlot,
    setDropTarget,
  } = useScheduler()
  const { status, checkStatus, connect } = useAuthStore()

  const [view, setView] = useState<'week' | 'month' | 'day'>('month')
  const [anchorDate, setAnchorDate] = useState(new Date())
  const [hoveredDay, setHoveredDay] = useState<Date | null>(null)
  const [activeDayForHours, setActiveDayForHours] = useState<Date | null>(null)
  const closeTimeoutRef = useRef<number | null>(null)

  const days = getWeekDays(anchorDate)
  const monthDays = getMonthDays(anchorDate)

  const postVideoMap = scheduledPosts.reduce<Record<string, string>>((acc, p) => {
    acc[p.id] = p.videoId
    return acc
  }, {})

  const postsBySlot = scheduledPosts.reduce<Record<string, string[]>>((acc, p) => {
    const key = getHourKey(p.publishAt)
    acc[key] = acc[key] ? [...acc[key], p.id] : [p.id]
    return acc
  }, {})

  const postsByDay = scheduledPosts.reduce<Record<string, string[]>>((acc, p) => {
    const dayKey = p.publishAt.split('T')[0]
    acc[dayKey] = acc[dayKey] ? [...acc[dayKey], p.id] : [p.id]
    return acc
  }, {})

  const handleHourSelect = (day: Date, hour: number, explicitVideoId?: string | null) => {
    const targetVideoIds = resolveVideoIdsForSchedule(
      selectedVideoIds,
      explicitVideoId ?? draggedVideoId
    )
    if (targetVideoIds.length === 0) return
    const iso = `${format(day, 'yyyy-MM-dd')}T${String(hour).padStart(2, '0')}:00`
    schedulePosts(targetVideoIds, iso)
  }

  const handlePrevious = () => {
    setAnchorDate((prev) => {
      if (view === 'month') {
        const d = new Date(prev)
        d.setMonth(d.getMonth() - 1)
        return d
      }
      if (view === 'week') return subWeeks(prev, 1)
      return subDays(prev, 1)
    })
  }

  const handleNext = () => {
    setAnchorDate((prev) => {
      if (view === 'month') {
        const d = new Date(prev)
        d.setMonth(d.getMonth() + 1)
        return d
      }
      if (view === 'week') return addWeeks(prev, 1)
      return addDays(prev, 1)
    })
  }

  const jumpToToday = () => {
    setAnchorDate(new Date())
  }

  // Procesar drop al soltar el mouse en cualquier parte de la ventana.
  // Esto hace que el drag and drop sea robusto: no importa dónde esté el
  // cursor exactamente al soltar, siempre que haya pasado sobre un slot
  // válido (dropTargetSlot), se programa la publicación.
  useEffect(() => {
    const handleGlobalMouseUp = (e: MouseEvent) => {
      if (!draggedVideoId || !dropTargetSlot) return
      const targetVideoIds = resolveVideoIdsForSchedule(selectedVideoIds, draggedVideoId)
      if (targetVideoIds.length === 0) return
      const { day, hour } = dropTargetSlot
      const iso = `${format(day, 'yyyy-MM-dd')}T${String(hour).padStart(2, '0')}:00`
      schedulePosts(targetVideoIds, iso)
      setDraggedVideo(null)
      setDropTarget(null)
    }

    window.addEventListener('mouseup', handleGlobalMouseUp)
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp)
  }, [
    draggedVideoId,
    dropTargetSlot,
    selectedVideoIds,
    schedulePosts,
    setDraggedVideo,
    setDropTarget,
  ])

  const openHoursForDay = (day: Date) => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
    setHoveredDay(day)
    setActiveDayForHours(day)
  }

  const scheduleCloseHours = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current)
    }
    closeTimeoutRef.current = window.setTimeout(() => {
      setHoveredDay(null)
      setActiveDayForHours(null)
    }, 120)
  }

  const periodTitle =
    view === 'month'
      ? formatMonthYear(anchorDate)
      : view === 'week'
      ? `Semana del ${format(days[0], "d 'de' MMM yyyy", { locale: es })}`
      : format(anchorDate, "d 'de' MMMM yyyy", { locale: es })

  return (
    <div className="dashboard-card p-6 space-y-5">
      {/* Cabecera de sección */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">
            SPRINT 3 · CALENDARIO
          </span>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            2. Selección de fechas y horas
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Navega por semana, mes o día (Hoy), pasa el cursor por un día y define la hora de publicación.
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void checkStatus()}
              title="Actualizar conexión con TikTok"
              className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={jumpToToday}
              title="Ir a hoy"
              className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-[#1E3A8A] transition"
            >
              <Calendar className="w-4 h-4" />
            </button>
          </div>
          {status.valid ? (
            <span className="text-xs font-medium text-emerald-600">
              Conectado con TikTok
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void connect()}
              className="text-xs font-medium text-red-600 hover:underline"
            >
              Sin conexión con TikTok
            </button>
          )}
        </div>
      </div>

      {/* Sub-barra de vistas y navegación */}
      <div className="border border-slate-200/90 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/80 border border-slate-200/70">
          <button
            type="button"
            onClick={() => setView('week')}
            title="Vista Semana"
            aria-label="Vista Semana"
            className={`w-9 h-8 rounded-lg flex items-center justify-center transition ${
              view === 'week'
                ? 'bg-[#1E3A8A] text-white shadow-sm'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <CalendarRange className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setView('month')}
            title="Vista Mes"
            aria-label="Vista Mes"
            className={`w-9 h-8 rounded-lg flex items-center justify-center transition ${
              view === 'month'
                ? 'bg-[#1E3A8A] text-white shadow-sm'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setView('day')}
            title="Vista Hoy"
            aria-label="Vista Hoy"
            className={`w-9 h-8 rounded-lg flex items-center justify-center transition ${
              view === 'day'
                ? 'bg-[#1E3A8A] text-white shadow-sm'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold text-slate-900 capitalize">
            {periodTitle}
          </h2>
          <div className="inline-flex items-center rounded-xl border border-slate-200 divide-x divide-slate-200 overflow-hidden bg-white">
            <button
              type="button"
              onClick={handlePrevious}
              aria-label="Anterior"
              className="p-2 hover:bg-slate-50 text-slate-600 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Siguiente"
              className="p-2 hover:bg-slate-50 text-slate-600 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Subtítulo contextual */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          {view === 'month'
            ? 'Selecciona los días del mes o pasa el cursor para elegir una hora de publicación'
            : view === 'week'
            ? 'Haz clic o arrastra un video a cualquier franja horaria de la semana'
            : 'Haz clic o arrastra un video a una hora específica del día'}
        </p>
        {draggedVideoId ? (
          <span className="text-[11px] font-semibold text-[#1E3A8A] bg-[#EEF2FF] border border-indigo-200 px-2.5 py-1 rounded-lg">
            Suelta el video sobre un día o elige una hora
          </span>
        ) : (
          selectedVideoIds.length === 0 &&
          videos.length > 0 && (
            <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200/70 px-2.5 py-1 rounded-lg">
              Selecciona o arrastra un video de la izquierda
            </span>
          )
        )}
      </div>

      {/* Vista activa */}
      {view === 'week' ? (
        <WeekView
          days={days}
          postsBySlot={postsBySlot}
          videos={videos}
          selectedVideoIds={selectedVideoIds}
          schedulePosts={schedulePosts}
          onRemovePost={removeScheduledPost}
          postVideoMap={postVideoMap}
        />
      ) : view === 'day' ? (
        <DayView
          day={anchorDate}
          videos={videos}
          postsBySlot={postsBySlot}
          selectedVideoIds={selectedVideoIds}
          schedulePosts={schedulePosts}
          onRemovePost={removeScheduledPost}
          postVideoMap={postVideoMap}
        />
      ) : (
        <MonthView
          days={monthDays}
          monthDate={anchorDate}
          postsByDay={postsByDay}
          postsBySlot={postsBySlot}
          hoveredDay={hoveredDay}
          activeDayForHours={activeDayForHours}
          selectedVideoIds={selectedVideoIds}
          draggedVideoId={draggedVideoId}
          setDraggedVideo={setDraggedVideo}
          setDropTarget={setDropTarget}
          onOpenDay={openHoursForDay}
          onCloseDay={scheduleCloseHours}
          onClearDayNow={() => {
            setHoveredDay(null)
            setActiveDayForHours(null)
          }}
          onSelectHour={(day, hour, explicitVideoId) => {
            handleHourSelect(day, hour, explicitVideoId)
            setDraggedVideo(null)
            setHoveredDay(null)
            setActiveDayForHours(null)
          }}
        />
      )}
    </div>
  )
}

function MonthView({
  days,
  monthDate,
  postsByDay,
  postsBySlot,
  hoveredDay,
  activeDayForHours,
  selectedVideoIds,
  draggedVideoId,
  setDraggedVideo,
  setDropTarget,
  onOpenDay,
  onCloseDay,
  onClearDayNow,
  onSelectHour,
}: {
  days: Date[]
  monthDate: Date
  postsByDay: Record<string, string[]>
  postsBySlot: Record<string, string[]>
  hoveredDay: Date | null
  activeDayForHours: Date | null
  selectedVideoIds: string[]
  draggedVideoId: string | null
  setDraggedVideo: (id: string | null) => void
  setDropTarget: (slot: { day: Date; hour: number } | null) => void
  onOpenDay: (day: Date) => void
  onCloseDay: () => void
  onClearDayNow: () => void
  onSelectHour: (day: Date, hour: number, explicitVideoId?: string | null) => void
}) {
  const [hoveredDropHour, setHoveredDropHour] = useState<number | null>(null)
  const today = new Date()
  const hasActiveVideo = draggedVideoId !== null || selectedVideoIds.length > 0

  return (
    <div>
      <div className="grid grid-cols-7 gap-2.5 pb-2">
        {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((d) => (
          <div
            key={d}
            className="text-center font-bold text-[11px] tracking-wider text-slate-500 uppercase"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2.5">
        {days.map((day, idx) => {
          const isCurrent = isCurrentMonthDay(day, monthDate)
          const dayKey = format(day, 'yyyy-MM-dd')
          const postIds = postsByDay[dayKey] || []
          const isToday = isSameDayDate(day, today)
          const isHovered = hoveredDay ? isSameDayDate(hoveredDay, day) : false
          const showHours = activeDayForHours ? isSameDayDate(activeDayForHours, day) : false
          const colIndex = idx % 7

          const popoverAlignClass =
            colIndex === 0
              ? 'left-0'
              : colIndex === 6
              ? 'right-0'
              : 'left-1/2 -translate-x-1/2'

          return (
            <div
              key={dayKey}
              className="relative"
              onMouseEnter={() => onOpenDay(day)}
              onMouseLeave={onCloseDay}
              onMouseUp={(e) => {
                if (draggedVideoId) {
                  e.preventDefault()
                  e.stopPropagation()
                  // Conserva la selección múltiple para programarla al elegir la hora.
                  setDraggedVideo(null)
                  setDropTarget(null)
                  onOpenDay(day)
                }
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (showHours) {
                    onClearDayNow()
                  } else {
                    onOpenDay(day)
                  }
                }}
                className={`w-[48px] h-[48px] rounded-xl border flex flex-col items-center justify-center p-1 transition ${
                  !isCurrent
                    ? 'bg-slate-50/60 border-slate-100 text-slate-300 hover:border-slate-200'
                    : isToday
                    ? 'bg-[#EEF2FF]/70 border-indigo-400 ring-1 ring-indigo-300 text-[#1E3A8A]'
                    : 'bg-white border-slate-200/90 text-slate-800 hover:border-indigo-300 hover:shadow-sm'
                } ${isHovered && !isToday ? 'border-indigo-400 shadow-sm' : ''}`}
              >
                <span className={`text-sm ${isToday ? 'font-bold' : 'font-medium'}`}>
                  {String(day.getDate()).padStart(2, '0')}
                </span>
                {postIds.length > 0 && (
                  <span
                    className="mt-1 px-1.5 py-0.5 rounded-full bg-[#1E3A8A] text-[9px] text-white font-bold leading-none"
                    title={`${postIds.length} publicación(es)`}
                  >
                    {postIds.length}
                  </span>
                )}
              </button>

              {showHours && (
                <div
                  className={`absolute top-full pt-1.5 z-30 ${popoverAlignClass}`}
                >
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-3 min-w-fit">
                    <div className="flex flex-col gap-1.5">
                      {HOURS.slice(0, 4).map((h) => {
                        const slotIso = `${dayKey}T${String(h).padStart(2, '0')}:00`
                        const slotCount = postsBySlot[slotIso]?.length || 0
                        const isDropHovered = draggedVideoId !== null && hoveredDropHour === h

                        return (
                          <button
                            key={h}
                            type="button"
                            disabled={!hasActiveVideo}
                            onMouseEnter={(e) => {
                              if (draggedVideoId) {
                                e.preventDefault()
                                setDropTarget({ day, hour: h })
                              }
                            }}
                            onMouseLeave={() => {
                              if (
                                dropTargetSlot &&
                                format(dropTargetSlot.day, 'yyyy-MM-dd') === dayKey &&
                                dropTargetSlot.hour === h
                              ) {
                                setDropTarget(null)
                              }
                            }}
                            onMouseUp={(e) => {
                              if (draggedVideoId) {
                                e.preventDefault()
                                e.stopPropagation()
                                onSelectHour(day, h, draggedVideoId)
                                setDraggedVideo(null)
                                setDropTarget(null)
                              }
                            }}
                            onClick={(e) => {
                              e.stopPropagation()
                              if (hasActiveVideo) {
                                onSelectHour(day, h, draggedVideoId)
                              }
                            }}
                            className={`relative h-7 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
                              isDropHovered
                                ? 'bg-[#1E3A8A] text-white ring-2 ring-indigo-300'
                                : hasActiveVideo
                                ? slotCount > 0
                                  ? 'bg-[#EEF2FF] text-[#1E3A8A] border border-indigo-200 hover:bg-[#1E3A8A] hover:text-white'
                                  : 'bg-slate-100/80 text-slate-700 hover:bg-[#1E3A8A] hover:text-white'
                                : 'bg-slate-50 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <span>{String(h).padStart(2, '0')}:00</span>
                            {slotCount > 0 && (
                              <span className="text-[9px] opacity-80">({slotCount})</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
