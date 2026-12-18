import { useCallback, useState } from 'react'
import { getHourKey } from '../lib/dateUtils'

export interface CalendarSlot {
  day: Date
  hour: number
  key: string
}

export interface UseCalendarSelectionReturn {
  selectedSlot: string | null
  selectedSlots: Set<string>
  selectSlot: (day: Date, hour: number) => void
  toggleSlot: (day: Date, hour: number) => void
  clearSelection: () => void
  isSlotSelected: (day: Date, hour: number) => boolean
  hasSelection: boolean
}

/**
 * Hook para gestionar la selección de slots (día + hora) en el calendario.
 * Soporta selección simple y múltiple.
 */
export function useCalendarSelection({
  multi = false,
}: { multi?: boolean } = {}): UseCalendarSelectionReturn {
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set())

  const selectSlot = useCallback((day: Date, hour: number) => {
    const key = getHourKey(day)
    setSelectedSlot(key)
    if (multi) {
      setSelectedSlots((prev) => {
        const next = new Set(prev)
        next.add(key)
        return next
      })
    } else {
      setSelectedSlots(new Set([key]))
    }
  }, [multi])

  const toggleSlot = useCallback((day: Date, hour: number) => {
    if (!multi) return
    const key = getHourKey(day)
    setSelectedSlots((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      // Sincronizar selectedSlot con el último seleccionado para compatibilidad
      setSelectedSlot(key)
      return next
    })
  }, [multi])

  const clearSelection = useCallback(() => {
    setSelectedSlot(null)
    setSelectedSlots(new Set())
  }, [])

  const isSlotSelected = useCallback((day: Date, hour: number) => {
    const key = getHourKey(day)
    return selectedSlots.has(key)
  }, [selectedSlots])

  const hasSelection = selectedSlots.size > 0

  return {
    selectedSlot,
    selectedSlots,
    selectSlot,
    toggleSlot,
    clearSelection,
    isSlotSelected,
    hasSelection,
  }
}
