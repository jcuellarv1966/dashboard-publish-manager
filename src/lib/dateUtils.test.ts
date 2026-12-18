import { describe, expect, it } from 'vitest'
import {
  formatHour,
  formatDay,
  getWeekDays,
  getHourKey,
  getMonthDays,
  isCurrentMonthDay,
  formatMonthYear,
} from './dateUtils'

describe('dateUtils', () => {
  describe('formatHour', () => {
    it('formatea una fecha a HH:mm', () => {
      expect(formatHour('2026-12-18T14:30:00')).toBe('14:30')
      expect(formatHour(new Date('2026-12-18T08:05:00'))).toBe('08:05')
    })
  })

  describe('formatDay', () => {
    it('devuelve día abreviado y número en español', () => {
      const result = formatDay('2026-12-18')
      expect(result).toMatch(/vier|vie/)
      expect(result).toMatch(/18/)
    })
  })

  describe('getWeekDays', () => {
    it('devuelve 7 días (Lunes a Domingo)', () => {
      const days = getWeekDays(new Date('2026-12-18')) // viernes
      expect(days).toHaveLength(7)
      // El primer día debe ser lunes de esa semana
      expect(days[0].getDay()).toBe(1) // 1 = Lunes en JS
      expect(days[6].getDay()).toBe(0) // 0 = Domingo en JS
    })

    it('incluye la fecha de inicio dentro de la semana', () => {
      const days = getWeekDays(new Date('2026-12-18'))
      const includesFriday = days.some((d) => d.getDate() === 18 && d.getMonth() === 11)
      expect(includesFriday).toBe(true)
    })
  })

  describe('getHourKey', () => {
    it('genera clave YYYY-MM-DDTHH:00', () => {
      expect(getHourKey('2026-12-18T14:30:00')).toBe('2026-12-18T14:00')
      expect(getHourKey(new Date('2026-12-18T08:05:00'))).toBe('2026-12-18T08:00')
    })
  })

  describe('getMonthDays', () => {
    it('devuelve todos los días del mes más días de relleno', () => {
      const days = getMonthDays(new Date('2026-12-15'))
      // Diciembre tiene 31 días, más días de relleno para completar la cuadrícula
      expect(days.length).toBeGreaterThanOrEqual(31)
      expect(days.length).toBeLessThanOrEqual(42) // 6 semanas × 7 días
    })

    it('incluye todos los días del mes solicitado', () => {
      const days = getMonthDays(new Date('2026-12-15'))
      const decemberDays = days.filter((d) => d.getMonth() === 11 && d.getFullYear() === 2026)
      expect(decemberDays).toHaveLength(31)
    })
  })

  describe('isCurrentMonthDay', () => {
    it('identifica días del mes actual', () => {
      const month = new Date(2026, 11, 15) // diciembre 2026 (mes 0-indexado)
      expect(isCurrentMonthDay(new Date(2026, 11, 1), month)).toBe(true)
      expect(isCurrentMonthDay(new Date(2026, 11, 31), month)).toBe(true)
      expect(isCurrentMonthDay(new Date(2026, 10, 30), month)).toBe(false)
      expect(isCurrentMonthDay(new Date(2027, 0, 1), month)).toBe(false)
    })
  })

  describe('formatMonthYear', () => {
    it('formatea mes y año en español', () => {
      const result = formatMonthYear(new Date('2026-12-15'))
      expect(result).toMatch(/diciembre/i)
      expect(result).toMatch(/2026/)
    })
  })
})
