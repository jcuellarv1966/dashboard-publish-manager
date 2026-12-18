import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { format } from 'date-fns'
import { SchedulerProvider, useScheduler } from '../store'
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

describe('CalendarView rediseñado y despliegue de horas', () => {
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

    const hourButton = await screen.findByRole('button', { name: /14:00/ })
    fireEvent.click(hourButton)

    const expectedIso = `${format(today, 'yyyy-MM-dd')}T14:00`
    await waitFor(() => {
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent(`vid-1@${expectedIso}`)
    })
  })

  it('permite cambiar entre vista Semana, Mes y Hoy', async () => {
    render(
      <SchedulerProvider>
        <CalendarView />
      </SchedulerProvider>
    )

    await waitFor(() => {
      expect(idb.getAllVideos).toHaveBeenCalled()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Vista Semana' }))
    expect(screen.getByText('Hora')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Vista Hoy' }))
    expect(screen.getByText(/08:00/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Vista Mes' }))
    expect(screen.getByText('LUN')).toBeInTheDocument()
  })
})
