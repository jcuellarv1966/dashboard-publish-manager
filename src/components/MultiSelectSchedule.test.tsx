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
    { id: 'v1', name: 'video-uno.mp4', size: 1024, type: 'video/mp4', blob: new Blob(['a']) },
    { id: 'v2', name: 'video-dos.mp4', size: 2048, type: 'video/mp4', blob: new Blob(['b']) },
    { id: 'v3', name: 'video-tres.mp4', size: 3072, type: 'video/mp4', blob: new Blob(['c']) },
  ]),
  deleteVideo: vi.fn().mockResolvedValue(undefined),
  savePendingFile: vi.fn().mockResolvedValue(undefined),
  getAllPendingFiles: vi.fn().mockResolvedValue([]),
  deletePendingFile: vi.fn().mockResolvedValue(undefined),
  clearPendingFiles: vi.fn().mockResolvedValue(undefined),
}))

function ScheduledProbe() {
  const { scheduledPosts, selectedVideoIds } = useScheduler()
  return (
    <div>
      <div data-testid="scheduled-probe">
        {scheduledPosts.map((p) => `${p.videoId}@${p.publishAt}`).join(',')}
      </div>
      <div data-testid="selection-probe">{selectedVideoIds.join(',')}</div>
    </div>
  )
}

function renderApp() {
  return render(
    <SchedulerProvider>
      <UploadView compact />
      <CalendarView />
      <ScheduledProbe />
    </SchedulerProvider>
  )
}

async function waitForVideos() {
  await waitFor(() => {
    expect(screen.getByText('video-uno.mp4')).toBeInTheDocument()
    expect(screen.getByText('video-dos.mp4')).toBeInTheDocument()
    expect(screen.getByText('video-tres.mp4')).toBeInTheDocument()
  })
}

describe('Selección múltiple de videos y programación en el mismo slot', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    URL.createObjectURL = vi.fn(() => 'blob:mock')
    URL.revokeObjectURL = vi.fn()
  })

  it('Seleccionar todos marca todos los videos disponibles y se persiste la selección', async () => {
    renderApp()
    await waitForVideos()

    const selectAll = screen.getByRole('checkbox', { name: 'Seleccionar todos' })
    fireEvent.click(selectAll)

    expect(selectAll).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Seleccionar video-uno.mp4' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Seleccionar video-dos.mp4' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Seleccionar video-tres.mp4' })).toBeChecked()
    expect(screen.getByText('3 videos seleccionados')).toBeInTheDocument()
    expect(screen.getByTestId('selection-probe')).toHaveTextContent('v1,v2,v3')
    expect(JSON.parse(localStorage.getItem('tiktok_publisher_selected_video_ids') || '[]')).toEqual([
      'v1',
      'v2',
      'v3',
    ])
  })

  it('al hacer clic en una hora se programan todos los videos seleccionados a la misma fecha/hora', async () => {
    renderApp()
    await waitForVideos()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar todos' }))

    const today = new Date()
    const dayLabel = String(today.getDate()).padStart(2, '0')
    const dayButtons = screen.getAllByRole('button', { name: new RegExp(`^${dayLabel}`) })
    const dayCellWrapper = dayButtons[0].closest('div.relative') as HTMLElement
    fireEvent.mouseEnter(dayCellWrapper)

    const hourButton = await screen.findByRole('button', { name: /08:00/ })
    fireEvent.click(hourButton)

    const expectedIso = `${format(today, 'yyyy-MM-dd')}T08:00`
    await waitFor(() => {
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent(`v1@${expectedIso}`)
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent(`v2@${expectedIso}`)
      expect(screen.getByTestId('scheduled-probe')).toHaveTextContent(`v3@${expectedIso}`)
    })
  })

  it('al arrastrar uno de los seleccionados a la vista Semana se programan todos en ese slot', async () => {
    renderApp()
    await waitForVideos()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar todos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Vista Semana' }))

    const cards = screen.getAllByTestId('video-draggable-card')
    fireEvent.mouseDown(cards[1]) // video-dos, que está dentro de la selección

    const firstSlot = screen.getByText('08:00').nextElementSibling as HTMLElement
    fireEvent.mouseEnter(firstSlot)
    fireEvent.mouseUp(firstSlot)

    await waitFor(() => {
      const text = screen.getByTestId('scheduled-probe').textContent || ''
      expect(text).toMatch(/v1@\d{4}-\d{2}-\d{2}T08:00/)
      expect(text).toMatch(/v2@\d{4}-\d{2}-\d{2}T08:00/)
      expect(text).toMatch(/v3@\d{4}-\d{2}-\d{2}T08:00/)
    })
  })

  it('desmarcar un video excluye solo ese video de la programación', async () => {
    renderApp()
    await waitForVideos()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar todos' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar video-tres.mp4' }))

    expect(screen.getByTestId('selection-probe')).toHaveTextContent('v1,v2')
    expect(screen.getByRole('checkbox', { name: 'Seleccionar todos' })).not.toBeChecked()

    const today = new Date()
    const dayLabel = String(today.getDate()).padStart(2, '0')
    const dayButtons = screen.getAllByRole('button', { name: new RegExp(`^${dayLabel}`) })
    const dayCellWrapper = dayButtons[0].closest('div.relative') as HTMLElement
    fireEvent.mouseEnter(dayCellWrapper)
    fireEvent.click(await screen.findByRole('button', { name: /09:00/ }))

    const expectedIso = `${format(today, 'yyyy-MM-dd')}T09:00`
    await waitFor(() => {
      const text = screen.getByTestId('scheduled-probe').textContent || ''
      expect(text).toContain(`v1@${expectedIso}`)
      expect(text).toContain(`v2@${expectedIso}`)
      expect(text).not.toContain(`v3@${expectedIso}`)
    })
  })
})
