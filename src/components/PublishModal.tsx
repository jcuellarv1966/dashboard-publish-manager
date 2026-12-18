import { useState } from 'react'
import { X, Send, Calendar as CalendarIcon } from 'lucide-react'
import { useScheduler } from '../store'
import TimeSlotPicker from './TimeSlotPicker'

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
              <TimeSlotPicker
                value={time}
                onChange={(t) => setTime(t)}
                className="w-full"
              />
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
