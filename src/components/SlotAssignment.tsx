import { useState } from 'react'
import { Video, Clock, ShieldCheck, Link, CheckCircle, AlertTriangle } from 'lucide-react'
import { useScheduler } from '../store'
import { formatFull } from '../lib/dateUtils'

interface ScheduledPostWithVideo {
  id: string
  videoId: string
  videoName?: string
  publishAt: string
  caption: string
  privacyLevel: string
  disableDuet: boolean
  disableComment: boolean
  disableStitch: boolean
  status: 'pending' | 'uploading' | 'processing' | 'published' | 'failed'
  publishId?: string
}

interface SlotAssignmentProps {
  onPublish: (posts: ScheduledPostWithVideo[]) => void
}

export default function SlotAssignment({ onPublish }: SlotAssignmentProps) {
  const { videos, scheduledPosts } = useScheduler()
  const [drafts, setDrafts] = useState<Record<string, Partial<ScheduledPostWithVideo>>>({})

  const postsWithVideos: ScheduledPostWithVideo[] = scheduledPosts.map((p) => {
    const video = videos.find((v) => v.id === p.videoId)
    const draft = drafts[p.id] || {}
    return {
      id: p.id,
      videoId: p.videoId,
      videoName: video?.name || 'Video sin nombre',
      publishAt: p.publishAt,
      caption: draft.caption || '',
      privacyLevel: draft.privacyLevel || 'SELF_ONLY',
      disableDuet: draft.disableDuet ?? false,
      disableComment: draft.disableComment ?? false,
      disableStitch: draft.disableStitch ?? false,
      status: (p.status as ScheduledPostWithVideo['status']) || 'pending',
      publishId: p.id, // local id como publishId hasta que TikTok lo asigne
    }
  })

  const updateDraft = (id: string, field: string, value: unknown) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: value },
    }))
  }

  const privacyOptions = [
    { value: 'PUBLIC_TO_EVERYONE', label: 'Público' },
    { value: 'MUTUAL_FOLLOW_FRIENDS', label: 'Amigos mutuos' },
    { value: 'SELF_ONLY', label: 'Solo yo' },
  ]

  const allFilled = postsWithVideos.every((p) => p.caption.trim().length > 0)

  const handlePublish = () => {
    const toPublish = postsWithVideos.map((p) => {
      const draft = drafts[p.id] || {}
      return {
        ...p,
        caption: draft.caption || p.caption,
        privacyLevel: draft.privacyLevel || p.privacyLevel,
        disableDuet: draft.disableDuet ?? p.disableDuet,
        disableComment: draft.disableComment ?? p.disableComment,
        disableStitch: draft.disableStitch ?? p.disableStitch,
      }
    })
    onPublish(toPublish)
  }

  if (postsWithVideos.length === 0) {
    return (
      <div className="dashboard-card text-center py-12 px-6">
        <Video className="w-12 h-12 mx-auto text-slate-400 mb-4" />
        <h3 className="text-sm font-semibold text-slate-700">No hay publicaciones programadas</h3>
        <p className="text-xs text-slate-500 mt-2">
          Programa una publicación desde el calendario para asignarle un video.
        </p>
      </div>
    )
  }

  return (
    <div className="dashboard-card space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">
            CONFIGURACIÓN DE ENVÍO
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Video className="w-5 h-5 text-[#1E3A8A]" />
            Asignar videos a publicaciones
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Configura cada publicación antes de enviarla a TikTok.
          </p>
        </div>
        <button
          type="button"
          onClick={handlePublish}
          disabled={!allFilled}
          className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold transition ${
            allFilled
              ? 'bg-[#1E3A8A] text-white hover:bg-[#172E6E] shadow-sm'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Link className="w-4 h-4 mr-2" />
          Enviar a TikTok ({allFilled ? 'listo' : 'incompleto'})
        </button>
      </div>

      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 bg-white">
        {postsWithVideos.map((post) => {
          const draft = drafts[post.id] || {}
          return (
            <div key={post.id} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
                    {draft.videoName ? (
                      <span className="text-[10px] font-medium text-gray-600 truncate">
                        {draft.videoName.slice(0, 2)}
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-gray-600">?</span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {draft.videoName || post.videoName}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      {formatFull(post.publishAt)}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded text-[10px] font-semibold border ${
                    post.status === 'pending'
                      ? 'bg-blue-100 text-blue-800 border-blue-200'
                      : post.status === 'uploading'
                      ? 'bg-yellow-100 text-yellow-800 border-yellow-200'
                      : post.status === 'processing'
                      ? 'bg-purple-100 text-purple-800 border-purple-200'
                      : post.status === 'published'
                      ? 'bg-green-100 text-green-800 border-green-200'
                      : 'bg-red-100 text-red-800 border-red-200'
                  }`}
                >
                  {post.status === 'pending' ? 'Pendiente' : post.status === 'uploading' ? 'Subiendo...' : post.status === 'processing' ? 'Procesando...' : post.status === 'published' ? 'Publicado' : 'Fallido'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Caption */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Caption
                  </label>
                  <textarea
                    value={draft.caption || ''}
                    onChange={(e) => updateDraft(post.id, 'caption', e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Escribe el caption..."
                  />
                  {!draft.caption && (
                    <p className="text-[10px] text-red-500">Obligatorio</p>
                  )}
                </div>

                {/* Privacidad */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Privacidad
                  </label>
                  <select
                    value={draft.privacyLevel || post.privacyLevel}
                    onChange={(e) => updateDraft(post.id, 'privacyLevel', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  >
                    {privacyOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Interacción */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Interacción
                  </label>
                  <div className="space-y-1">
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={draft.disableDuet ?? post.disableDuet}
                        onChange={(e) => updateDraft(post.id, 'disableDuet', e.target.checked)}
                        className="w-3 h-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>
                        Duet
                        {draft.disableDuet ?? post.disableDuet ? ' (deshabilitado)' : ''}
                      </span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={draft.disableComment ?? post.disableComment}
                        onChange={(e) => updateDraft(post.id, 'disableComment', e.target.checked)}
                        className="w-3 h-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>
                        Comentarios
                        {draft.disableComment ?? post.disableComment ? ' (deshabilitados)' : ''}
                      </span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={draft.disableStitch ?? post.disableStitch}
                        onChange={(e) => updateDraft(post.id, 'disableStitch', e.target.checked)}
                        className="w-3 h-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>
                        Stitch
                        {draft.disableStitch ?? post.disableStitch ? ' (deshabilitado)' : ''}
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[10px] text-gray-500">
                  Slot: {post.id.slice(0, 8)}
                </span>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span className="text-[10px] text-gray-500">Listo para publicar</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {!allFilled && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-medium text-amber-800">
              Faltan datos obligatorios
            </span>
          </div>
          <p className="text-[10px] text-amber-700">
            Completa el caption de todas las publicaciones antes de enviarlas a TikTok.
          </p>
        </div>
      )}
    </div>
  )
}
