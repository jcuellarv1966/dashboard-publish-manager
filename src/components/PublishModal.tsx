import { useState } from 'react'
import { X, Send, Calendar as CalendarIcon, Clock as ClockIcon } from 'lucide-react'
import { useScheduler } from '../store'
import { formatHour } from '../lib/dateUtils'

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
  '20:00', '20:30', '21:00', '21:30', '22:00',
]

export default function PublishModal({
  open,
  setOpen,
  initialSlot,
}: {
  open: boolean
  setOpen: (b: boolean) => void
  initialSlot: string | null
}) {
  const { videos, schedulePost, selectedVideoId, setSelectedVideoId } =
    useScheduler()
  const [date, setDate] = useState(
    initialSlot ? initialSlot.split('T')[0] : new Date().toISOString().split('T')[0]
  )
  const [time, setTime] = useState(
    initialSlot ? initialSlot.split('T')[1] : '10:00'
  )

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedVideoId) {
      alert('Selecciona un video primero')
      return
    }
    const publishAt = `${date}T${time}:00`
    schedulePost(selectedVideoId, publishAt)
    setOpen(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 relative z-10 animate-in fade-in zoom-in duration-200">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">
            <CalendarIcon className="w-4 h-4 mr-2 text-blue-600" />
            Programar publicación
          </h2>
          <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Video
            </label>
            <select
              value={selectedVideoId || ''}
              onChange={(e) => setSelectedVideoId(e.target.value || null)}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            >
              <option value="">-- Seleccionar video --</option>
              {videos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Fecha
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Hora
              </label>
              <select
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                {TIME_SLOTS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 text-xs text-gray-500">
            Se programará 1 publicación el {date} a las {time}.
          </div>

          <button
            type="submit"
            disabled={!selectedVideoId}
            className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            Confirmar programación
          </button>
        </form>
      </div>
    </div>
  )
}
