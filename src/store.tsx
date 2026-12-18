import { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react'
import {
  saveVideo,
  getAllVideos,
  deleteVideo,
  savePendingFile,
  getAllPendingFiles,
  deletePendingFile,
  clearPendingFiles,
  StoredVideo,
} from './lib/indexedDB'

const SELECTED_VIDEO_STORAGE_KEY = 'tiktok_publisher_selected_video_id'
const SELECTED_VIDEOS_STORAGE_KEY = 'tiktok_publisher_selected_video_ids'
const SCHEDULED_POSTS_STORAGE_KEY = 'tiktok_publisher_scheduled_posts'

export interface Video {
  id: string
  name: string
  url: string // object URL
  size: number
  type: string
}

export interface PendingFile {
  id: string
  file: File
}

export interface ScheduledPost {
  id: string
  videoId: string
  publishAt: string // ISO string
  status: 'pending' | 'published' | 'failed'
}

interface SchedulerContextType {
  videos: Video[]
  pendingFiles: PendingFile[]
  scheduledPosts: ScheduledPost[]
  addVideo: (file: File) => Promise<void>
  addPendingFiles: (files: File[]) => Promise<void>
  removePendingFile: (id: string) => void
  uploadPendingFiles: () => Promise<void>
  removeVideo: (id: string) => void
  schedulePost: (videoId: string, publishAt: string) => void
  schedulePosts: (videoIds: string[], publishAt: string) => void
  removeScheduledPost: (id: string) => void
  togglePublish: (id: string) => void
  selectedVideoId: string | null
  setSelectedVideoId: (id: string | null) => void
  selectedVideoIds: string[]
  setSelectedVideoIds: (ids: string[] | ((prev: string[]) => string[])) => void
  openModal: boolean
  setOpenModal: (b: boolean) => void
  // Drag & Drop
  draggedVideoId: string | null
  setDraggedVideo: (id: string | null) => void
  dropTargetSlot: { day: Date; hour: number } | null
  setDropTarget: (slot: { day: Date; hour: number } | null) => void
  // Persistencia
  isLoadingVideos: boolean
}

const SchedulerContext = createContext<SchedulerContextType | undefined>(undefined)

function readStoredSelectedVideoIds(): string[] {
  try {
    const raw = localStorage.getItem(SELECTED_VIDEOS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.filter((id): id is string => typeof id === 'string')
      }
    }
    // Compatibilidad con la versión que guardaba un solo video seleccionado.
    const single = localStorage.getItem(SELECTED_VIDEO_STORAGE_KEY)
    return single ? [single] : []
  } catch {
    return []
  }
}

/**
 * Videos que deben programarse al soltar/click en un slot:
 * - Si se arrastra un video que está dentro de la selección, se programan todos los seleccionados.
 * - Si se arrastra un video fuera de la selección, se programa solo ese video.
 * - Sin arrastre, se programan todos los seleccionados.
 */
export function resolveVideoIdsForSchedule(
  selectedVideoIds: string[],
  draggedVideoId: string | null
): string[] {
  if (draggedVideoId) {
    return selectedVideoIds.includes(draggedVideoId)
      ? selectedVideoIds
      : [draggedVideoId]
  }
  return selectedVideoIds
}

function readStoredScheduledPosts(): ScheduledPost[] {
  try {
    const raw = localStorage.getItem(SCHEDULED_POSTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function toFile(stored: StoredVideo): File {
  try {
    return new File([stored.blob], stored.name, { type: stored.type || 'video/mp4' })
  } catch {
    return stored.blob as File
  }
}

export function SchedulerProvider({ children }: { children: ReactNode }) {
  const [videos, setVideos] = useState<Video[]>([])
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([])
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>(readStoredScheduledPosts)
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>(readStoredSelectedVideoIds)
  // Compatibilidad: el video "activo" sigue siendo el primero de la selección.
  const selectedVideoId = selectedVideoIds[0] ?? null
  const [openModal, setOpenModal] = useState(false)
  const [isLoadingVideos, setIsLoadingVideos] = useState(true)
  // Drag & Drop state
  const [draggedVideoId, setDraggedVideo] = useState<string | null>(null)
  const [dropTargetSlot, setDropTarget] = useState<{ day: Date; hour: number } | null>(null)

  const pendingFilesRef = useRef<PendingFile[]>(pendingFiles)
  pendingFilesRef.current = pendingFiles

  const videosRef = useRef<Video[]>(videos)
  videosRef.current = videos

  // Persistir la selección múltiple (y el video activo por compatibilidad)
  useEffect(() => {
    try {
      localStorage.setItem(SELECTED_VIDEOS_STORAGE_KEY, JSON.stringify(selectedVideoIds))
      if (selectedVideoId) {
        localStorage.setItem(SELECTED_VIDEO_STORAGE_KEY, selectedVideoId)
      } else {
        localStorage.removeItem(SELECTED_VIDEO_STORAGE_KEY)
      }
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [selectedVideoIds, selectedVideoId])

  // Persistir scheduledPosts en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SCHEDULED_POSTS_STORAGE_KEY, JSON.stringify(scheduledPosts))
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [scheduledPosts])

  // Cargar videos y archivos pendientes desde IndexedDB al montar
  useEffect(() => {
    let mounted = true
    Promise.allSettled([getAllVideos(), getAllPendingFiles()]).then(
      ([videosResult, pendingResult]) => {
        if (!mounted) return

        if (videosResult.status === 'fulfilled') {
          const loadedVideos: Video[] = videosResult.value.map((v) => ({
            id: v.id,
            name: v.name,
            url: URL.createObjectURL(v.blob),
            size: v.size,
            type: v.type,
          }))

          setVideos((prev) => {
            const loadedIds = new Set(loadedVideos.map((v) => v.id))
            const merged = [...loadedVideos, ...prev.filter((v) => !loadedIds.has(v.id))]
            const validIds = new Set(merged.map((v) => v.id))

            setSelectedVideoIds((curr) => curr.filter((id) => validIds.has(id)))
            setScheduledPosts((curr) => curr.filter((p) => validIds.has(p.videoId)))
            return merged
          })
        } else if (typeof indexedDB !== 'undefined') {
          console.error('Error cargando videos desde IndexedDB:', videosResult.reason)
        }

        if (pendingResult.status === 'fulfilled') {
          const loadedPending: PendingFile[] = pendingResult.value.map((v) => ({
            id: v.id,
            file: toFile(v),
          }))
          setPendingFiles((prev) => {
            const loadedIds = new Set(loadedPending.map((p) => p.id))
            return [...loadedPending, ...prev.filter((p) => !loadedIds.has(p.id))]
          })
        } else if (typeof indexedDB !== 'undefined') {
          console.error('Error cargando lista pendiente desde IndexedDB:', pendingResult.reason)
        }

        setIsLoadingVideos(false)
      }
    )

    return () => {
      mounted = false
    }
  }, [])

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
    try {
      await saveVideo({
        id: video.id,
        name: file.name,
        size: file.size,
        type: file.type,
        blob: file,
      })
    } catch (err) {
      if (typeof indexedDB !== 'undefined') {
        console.error('Error guardando video en IndexedDB:', err)
      }
    }
  }, [])

  const addPendingFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return
    const items: PendingFile[] = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
    }))
    setPendingFiles((prev) => [...prev, ...items])
    await Promise.all(
      items.map(async ({ id, file }) => {
        try {
          await savePendingFile({
            id,
            name: file.name,
            size: file.size,
            type: file.type,
            blob: file,
          })
        } catch (err) {
          if (typeof indexedDB !== 'undefined') {
            console.error('Error guardando archivo pendiente en IndexedDB:', err)
          }
        }
      })
    )
  }, [])

  const removePendingFile = useCallback((id: string) => {
    setPendingFiles((prev) => prev.filter((item) => item.id !== id))
    deletePendingFile(id).catch(() => {
      // Ignorar errores de IndexedDB
    })
  }, [])

  /**
   * Promueve un archivo pendiente a video disponible: lo mueve de
   * pendingFiles a videos (estado + IndexedDB) y lo selecciona automáticamente.
   * Esto permite arrastrarlo o programarlo desde el calendario.
   */
  const promotePendingFile = useCallback(
    (id: string) => {
      const pending = pendingFiles.find((p) => p.id === id)
      if (!pending) return

      const url = URL.createObjectURL(pending.file)
      const video: Video = {
        id: pending.id,
        name: pending.file.name,
        url,
        size: pending.file.size,
        type: pending.file.type,
      }

      setVideos((prev) => [...prev, video])

      try {
        saveVideo({
          id: video.id,
          name: video.name,
          size: video.size,
          type: video.type,
          blob: pending.file,
        })
      } catch {
        // Ignorar errores de IndexedDB
      }

      setPendingFiles((prev) => prev.filter((p) => p.id !== id))
      deletePendingFile(id).catch(() => {
        // Ignorar errores de IndexedDB
      })

      setSelectedVideoIds([pending.id])
    },
    [pendingFiles, saveVideo, deletePendingFile]
  )

  const uploadPendingFiles = useCallback(async () => {
    const current = pendingFilesRef.current
    if (current.length === 0) return
    await Promise.all(current.map((item) => addVideo(item.file)))
    setPendingFiles([])
    try {
      await clearPendingFiles()
    } catch {
      // Ignorar errores de IndexedDB
    }
  }, [addVideo])

  const removeVideo = useCallback((id: string) => {
    const video = videosRef.current.find((v) => v.id === id)
    if (video) URL.revokeObjectURL(video.url)
    setVideos((prev) => prev.filter((v) => v.id !== id))
    setScheduledPosts((prev) => prev.filter((p) => p.videoId !== id))
    setSelectedVideoIds((curr) => curr.filter((videoId) => videoId !== id))
    deleteVideo(id).catch(() => {
      // Ignorar errores de IndexedDB
    })
  }, [])

  // Programa varios videos en la misma fecha/hora (uno por publicación).
  const schedulePosts = useCallback((videoIds: string[], publishAt: string) => {
    if (videoIds.length === 0) return
    setScheduledPosts((prev) => [
      ...prev,
      ...videoIds.map((videoId) => ({
        id: crypto.randomUUID(),
        videoId,
        publishAt,
        status: 'pending' as const,
      })),
    ])
  }, [])

  const schedulePost = useCallback(
    (videoId: string, publishAt: string) => {
      schedulePosts([videoId], publishAt)
    },
    [schedulePosts]
  )

  const setSelectedVideoId = useCallback((id: string | null) => {
    setSelectedVideoIds(id ? [id] : [])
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
        pendingFiles,
        scheduledPosts,
        addVideo,
        addPendingFiles,
        removePendingFile,
        promotePendingFile,
        uploadPendingFiles,
        removeVideo,
        schedulePost,
        schedulePosts,
        removeScheduledPost,
        togglePublish,
        selectedVideoId,
        setSelectedVideoId,
        selectedVideoIds,
        setSelectedVideoIds,
        openModal,
        setOpenModal,
        draggedVideoId,
        setDraggedVideo,
        dropTargetSlot,
        setDropTarget,
        isLoadingVideos,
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
