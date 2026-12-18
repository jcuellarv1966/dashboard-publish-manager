import { Video } from '../../store'
import { ScheduledPost } from '../../store'

const NOMBRES_VIDEO = [
  'producto-lanzamiento.mp4',
  'tutorial-inicio.mp4',
  'caso-exito-cliente.mp4',
  'webinar-2026.mp4',
  'demo-funcionalidad.mp4',
  'testimonial.mp4',
  'faq-respuestas.mp4',
  'detras-de-camaras.mp4',
]

function id() {
  return crypto.randomUUID()
}

export function makeVideo(overrides?: Partial<Video>): Video {
  return {
    id: id(),
    name: NOMBRES_VIDEO[Math.floor(Math.random() * NOMBRES_VIDEO.length)],
    url: 'blob:mock-url',
    size: 1024 * 100 + Math.floor(Math.random() * 5 * 1024 * 1024),
    type: 'video/mp4',
    ...overrides,
  }
}

export function makeVideos(count: number): Video[] {
  return Array.from({ length: count }, makeVideo)
}

export function makeScheduledPost(
  videoId: string,
  overrides?: Partial<ScheduledPost>
): ScheduledPost {
  const base = new Date(Date.now() + 86400000)
  return {
    id: id(),
    videoId,
    publishAt: base.toISOString(),
    status: 'pending',
    ...overrides,
  }
}

export function makeScheduledPosts(count: number, videoIds: string[]): ScheduledPost[] {
  return Array.from({ length: count }, (_, i) =>
    makeScheduledPost(videoIds[i % videoIds.length])
  )
}

export const BIG_VIDEO_BYTES = 50 * 1024 * 1024 // 50 MB simulado

export function makeBigFile(name = 'video-grande.mp4'): File {
  return new File([new ArrayBuffer(BIG_VIDEO_BYTES)], name, { type: 'video/mp4' })
}
