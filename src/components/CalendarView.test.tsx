import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { format } from 'date-fns'
import { SchedulerProvider, useScheduler } from '../store'
import UploadView from './UploadView'
import CalendarView from './CalendarView'
import * as idb from '../lib/indexedDB'

vi.mock('../lib/indexedDB', () => ({
  saveVideo: vi.fn().mockResolvedValue(undefined),
  getAllVideos: vi.fn().mockResolvedValue([
    {
      id: 'vid-1',
      name: 'demo.mp4',
      size: 1024,
      type: 'video/mp4',
      blob: new Blob(['abc'], { type: 'video/mp4' }),
    },
  ]),
  deleteVideo: vi.fn().mockResolvedValue(undefined),
  savePendingFile: vi.fn().mockResolvedValue(undefined),
  getAllPendingFiles: vi.fn().mockResolvedValue([]),
  deletePendingFile: vi.fn().mockResolvedValue(undefined),
  clearPendingFiles: vi.fn().mockResolvedValue(undefined),
}))

function ScheduledProbe() {
  const { scheduledPosts } = useScheduler()
  return (
    <div data-testid="scheduled-probe">
      {scheduledPosts.map((p) => `${p.videoId}@${p.publishAt}`).join(',')}
    </div>
  )
}

function createDataTransfer() {
  const store: Record<string, string> = {}
  return {
    effectAllowed: 'all',
    dropEffect: 'move',
    setData: (key: string, value: string) => {
      store[key] = value
    },
    getData: (key: string) => store[key] || '',
  }
}

describe('CalendarView rediseñado, despliegue de horas y Drag & Drop', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    URL.createObjectURL = vi.fn(() => 'blob:mock')
    URL.revokeObjectURL = vi.fn()
  })

  it('despliega las horas al pasar el cursor sobre un día y programa en la hora elegida', async () => {
    localStorage.setItem('tiktok_publisher_selected_video_id', 'vid-1')

    render(
      <SchedulerProvider>
        <CalendarView />
        <ScheduledProbe />
      </SchedulerProvider>
    )

    await waitFor(() => {
      expect(idb.getAllVideos).toHaveBeenCalled()
    })

    const today = new Date()
    const dayLabel = String(today.getDate()).padStart(2, '0')
    const dayButtons = screen.getAllByRole('button', { name: new RegExp(`^${dayLabel}`) })
    const dayCellWrapper = dayButtons[0].closest('div.relative') as HTMLElement

    fireEvent.mouseEnter(dayCellWrapper)

    const hourButton = await screen.findByRole('button', { name: /08:00/ })
    fireEvent.click(hourButton)

    const expectedIso = `${format(today, 'yyyy-MM-dd')}T08:00`
    await waitFor(() => {
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent(`vid-1@${expectedIso}`)
    })
  })

  it('permite arrastrar un video de la lista y soltarlo en una hora de la Vista Mes', async () => {
    render(
      <SchedulerProvider>
        <UploadView compact />
        <CalendarView />
        <ScheduledProbe />
      </SchedulerProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('demo.mp4')).toBeInTheDocument()
    })

    const draggableCard = screen.getByTestId('video-draggable-card')
    fireEvent.mouseDown(draggableCard)

    const today = new Date()
    const dayLabel = String(today.getDate()).padStart(2, '0')
    const dayButtons = screen.getAllByRole('button', { name: new RegExp(`^${dayLabel}`) })
    const dayCellWrapper = dayButtons[0].closest('div.relative') as HTMLElement

    fireEvent.mouseEnter(dayCellWrapper)

    const hourButton = await screen.findByRole('button', { name: /09:00/ })
    fireEvent.click(hourButton)

    const expectedIso = `${format(today, 'yyyy-MM-dd')}T09:00`
    await waitFor(() => {
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent(`vid-1@${expectedIso}`)
    })
  })

  it('permite arrastrar a un slot en Vista Semana y eliminar el chip creado', async () => {
    render(
      <SchedulerProvider>
        <UploadView compact />
        <CalendarView />
        <ScheduledProbe />
      </SchedulerProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('demo.mp4')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Vista Semana' }))

    const draggableCard = screen.getByTestId('video-draggable-card')
    fireEvent.mouseDown(draggableCard)

    // La primera fila de horas es 08:00 y sus 7 celdas siguen inmediatamente al label '08:00'
    const hourLabel = screen.getByText('08:00')
    const firstSlotCell = hourLabel.nextElementSibling as HTMLElement

    fireEvent.mouseEnter(firstSlotCell)
    expect(screen.getByText('Soltar video aquí')).toBeInTheDocument()

    fireEvent.mouseUp(firstSlotCell)

    await waitFor(() => {
      expect(screen.getByTestId('scheduled-probe').textContent).toMatch(/vid-1@\d{4}-\d{2}-\d{2}T08:00/)
    })

    const removeBtn = screen.getByRole('button', { name: 'Quitar publicación' })
    fireEvent.click(removeBtn)

    await waitFor(() => {
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent('')
    })
  })

  it('permite cambiar entre vista Semana, Mes y Hoy y soltar en Vista Hoy', async () => {
    render(
      <SchedulerProvider>
        <UploadView compact />
        <CalendarView />
        <ScheduledProbe />
      </SchedulerProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('demo.mp4')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Vista Hoy' }))
    expect(screen.getByText(/08:00/)).toBeInTheDocument()

    const draggableCard = screen.getByTestId('video-draggable-card')
    fireEvent.mouseDown(draggableCard)

    const slot09 = screen.getByText('09:00').closest('div.relative') as HTMLElement
    fireEvent.mouseEnter(slot09)
    fireEvent.mouseUp(slot09)

    const todayIso = `${format(new Date(), 'yyyy-MM-dd')}T09:00`
    await waitFor(() => {
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent(`vid-1@${todayIso}`)
    })

    fireEvent.click(screen.getByRole('button', { name: 'Vista Mes' }))
    expect(screen.getByText('LUN')).toBeInTheDocument()
  })
})
