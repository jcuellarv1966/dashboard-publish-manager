import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

export interface Video {
  id: string
  name: string
  url: string // object URL
  size: number
  type: string
}

export interface ScheduledPost {
  id: string
  videoId: string
  publishAt: string // ISO string
  status: 'pending' | 'published' | 'failed'
}

interface SchedulerContextType {
  videos: Video[]
  scheduledPosts: ScheduledPost[]
  addVideo: (file: File) => Promise<void>
  removeVideo: (id: string) => void
  schedulePost: (videoId: string, publishAt: string) => void
  removeScheduledPost: (id: string) => void
  togglePublish: (id: string) => void
  selectedVideoId: string | null
  setSelectedVideoId: (id: string | null) => void
  openModal: boolean
  setOpenModal: (b: boolean) => void
}

const SchedulerContext = createContext<SchedulerContextType | undefined>(undefined)

export function SchedulerProvider({ children }: { children: ReactNode }) {
  const [videos, setVideos] = useState<Video[]>([])
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([])
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null)
  const [openModal, setOpenModal] = useState(false)

  const addVideo = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file)
    const video: Video = {
      id: crypto.randomUUID(),
      name: file.name,
      url,
      size: file.size,
      type: file.type,
    }
    setVideos((prev) => [...prev, video])
  }, [])

  const removeVideo = useCallback((id: string) => {
    const video = videos.find((v) => v.id === id)
    if (video) URL.revokeObjectURL(video.url)
    setVideos((prev) => prev.filter((v) => v.id !== id))
    setScheduledPosts((prev) => prev.filter((p) => p.videoId !== id))
  }, [videos])

  const schedulePost = useCallback((videoId: string, publishAt: string) => {
    const post: ScheduledPost = {
      id: crypto.randomUUID(),
      videoId,
      publishAt,
      status: 'pending',
    }
    setScheduledPosts((prev) => [...prev, post])
  }, [])

  const removeScheduledPost = useCallback((id: string) => {
    setScheduledPosts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const togglePublish = useCallback((id: string) => {
    setScheduledPosts((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, status: p.status === 'pending' ? 'published' : 'pending' }
          : p
      )
    )
  }, [])

  return (
    <SchedulerContext.Provider
      value={{
        videos,
        scheduledPosts,
        addVideo,
        removeVideo,
        schedulePost,
        removeScheduledPost,
        togglePublish,
        selectedVideoId,
        setSelectedVideoId,
        openModal,
        setOpenModal,
      }}
    >
      {children}
    </SchedulerContext.Provider>
  )
}

export const useScheduler = () => {
  const ctx = useContext(SchedulerContext)
  if (!ctx) throw new Error('useScheduler must be used within SchedulerProvider')
  return ctx
}
