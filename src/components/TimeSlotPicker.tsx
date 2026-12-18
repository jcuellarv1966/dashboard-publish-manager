import { useState } from 'react'
import { Clock } from 'lucide-react'
import { formatHour } from '../lib/dateUtils'

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
  '20:00', '20:30', '21:00', '21:30', '22:00',
]

interface TimeSlotPickerProps {
  value: string
  onChange: (time: string) => void
  disabled?: boolean
  className?: string
}

/**
 * Selector de franjas horarias predefinidas (08:00 a 22:00, slots de 30 min).
 * Permite elegir una hora para programar una publicación.
 */
export default function TimeSlotPicker({
  value,
  onChange,
  disabled = false,
  className = '',
}: TimeSlotPickerProps) {
  const [customTime, setCustomTime] = useState('')

  const handleSelect = (time: string) => {
    setCustomTime('')
    onChange(time)
  }

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomTime(e.target.value)
    onChange(e.target.value)
  }

  const isCustom = !TIME_SLOTS.includes(value)

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">
        <Clock className="w-3 h-3" />
        Hora de publicación
      </div>

      <div className="grid grid-cols-7 gap-1">
        {TIME_SLOTS.map((t) => (
          <button
            key={t}
            onClick={() => handleSelect(t)}
            disabled={disabled}
            className={`px-2 py-1.5 rounded text-[10px] font-medium transition ${
              value === t
                ? 'bg-blue-600 text-white border-blue-600'
                : disabled
                ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                : isCustom
                ? 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50 hover:border-blue-300'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-blue-50 hover:border-blue-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {isCustom && (
        <div className="flex gap-2">
          <input
            type="time"
            value={customTime}
            onChange={handleCustomChange}
            disabled={disabled}
            className="flex-1 px-2 py-1.5 rounded border border-gray-300 text-[10px] focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
          <button
            onClick={() => {
              const [hh, mm] = customTime.split(':')
              handleSelect(`${hh.padStart(2, '0')}:${mm.padStart(2, '0')}`)
            }}
            disabled={disabled || !customTime}
            className="px-2 py-1.5 rounded text-[10px] font-medium transition ${
              disabled || !customTime
                ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }"
          >
            Usar
          </button>
        </div>
      )}
    </div>
  )
}
