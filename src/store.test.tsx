import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SchedulerProvider, useScheduler } from './store'
import UploadView from './components/UploadView'
import * as idb from './lib/indexedDB'

vi.mock('./lib/indexedDB', () => ({
  saveVideo: vi.fn().mockResolvedValue(undefined),
  getAllVideos: vi.fn().mockResolvedValue([]),
  deleteVideo: vi.fn().mockResolvedValue(undefined),
  savePendingFile: vi.fn().mockResolvedValue(undefined),
  getAllPendingFiles: vi.fn().mockResolvedValue([]),
  deletePendingFile: vi.fn().mockResolvedValue(undefined),
  clearPendingFiles: vi.fn().mockResolvedValue(undefined),
}))

function SelectionProbe() {
  const { selectedVideoId, scheduledPosts, videos } = useScheduler()
  return (
    <div>
      <span data-testid="video-count">{videos.length}</span>
      <span data-testid="selected-id">{selectedVideoId ?? 'none'}</span>
      <span data-testid="scheduled-count">{scheduledPosts.length}</span>
    </div>
  )
}

describe('SchedulerProvider y UploadView persistencia al recargar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    URL.createObjectURL = vi.fn(() => 'blob:mock-url')
    URL.revokeObjectURL = vi.fn()
  })

  it('restaura videos guardados, lista pendiente, video seleccionado y publicaciones programadas al montar', async () => {
    vi.mocked(idb.getAllVideos).mockResolvedValueOnce([
      {
        id: 'video-123',
        name: 'mi-tiktok.mp4',
        size: 1024,
        type: 'video/mp4',
        blob: new Blob(['abc'], { type: 'video/mp4' }),
      },
    ])
    vi.mocked(idb.getAllPendingFiles).mockResolvedValueOnce([
      {
        id: 'pending-1',
        name: 'en-cola.mp4',
        size: 2048,
        type: 'video/mp4',
        blob: new Blob(['def'], { type: 'video/mp4' }),
      },
    ])
    localStorage.setItem('tiktok_publisher_selected_video_id', 'video-123')
    localStorage.setItem(
      'tiktok_publisher_scheduled_posts',
      JSON.stringify([
        {
          id: 'post-1',
          videoId: 'video-123',
          publishAt: '2026-12-18T10:00',
          status: 'pending',
        },
      ])
    )

    render(
      <SchedulerProvider>
        <UploadView compact />
        <SelectionProbe />
      </SchedulerProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('video-count')).toHaveTextContent('1')
    })

    expect(screen.getByText('mi-tiktok.mp4')).toBeInTheDocument()
    expect(screen.getByText('en-cola.mp4')).toBeInTheDocument()
    expect(screen.getByTestId('selected-id')).toHaveTextContent('video-123')
    expect(screen.getByTestId('scheduled-count')).toHaveTextContent('1')
    expect(screen.getByText('Video seleccionado')).toBeInTheDocument()
  })

  it('persiste archivos seleccionados en lista para subir y al subirlos los mueve a IndexedDB videos', async () => {
    const { container } = render(
      <SchedulerProvider>
        <UploadView compact />
        <SelectionProbe />
      </SchedulerProvider>
    )

    await waitFor(() => {
      expect(idb.getAllVideos).toHaveBeenCalled()
    })

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['video-content'], 'nuevo.mp4', { type: 'video/mp4' })

    fireEvent.change(input, { target: { files: [file] } })

    await waitFor(() => {
      expect(idb.savePendingFile).toHaveBeenCalledTimes(1)
      expect(screen.getByText('nuevo.mp4')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Subir videos' }))

    await waitFor(() => {
      expect(idb.saveVideo).toHaveBeenCalledTimes(1)
      expect(idb.clearPendingFiles).toHaveBeenCalledTimes(1)
      expect(screen.getByTestId('video-count')).toHaveTextContent('1')
    })
  })
})
