import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  parseISO,
  isSameDay,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
} from 'date-fns'
import { es } from 'date-fns/locale'

export function formatHour(date: Date | string) {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'HH:mm')
}

export function formatDay(date: Date | string) {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'EEE dd', { locale: es })
}

export function formatFull(date: Date | string) {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'dd/MM/yyyy HH:mm', { locale: es })
}

export function getWeekDays(date: Date) {
  const start = startOfWeek(date, { locale: es, weekStartsOn: 1 })
  return eachDayOfInterval({
    start,
    end: endOfWeek(date, { locale: es, weekStartsOn: 1 }),
  })
}

export function isSameDayDate(a: Date | string, b: Date | string) {
  const da = typeof a === 'string' ? parseISO(a) : a
  const db = typeof b === 'string' ? parseISO(b) : b
  return isSameDay(da, db)
}

export function getHourKey(date: Date | string) {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'yyyy-MM-dd\'T\'HH:00')
}

export function getMonthDays(date: Date) {
  const start = startOfMonth(date)
  const end = endOfMonth(date)
  const monthStart = startOfWeek(start, { locale: es, weekStartsOn: 1 })
  const monthEnd = endOfWeek(end, { locale: es, weekStartsOn: 1 })
  return eachDayOfInterval({ start: monthStart, end: monthEnd })
}

export function isCurrentMonthDay(day: Date, month: Date) {
  return day.getMonth() === month.getMonth() && day.getFullYear() === month.getFullYear()
}

export function formatMonthYear(date: Date) {
  return format(date, 'MMMM yyyy', { locale: es })
}
