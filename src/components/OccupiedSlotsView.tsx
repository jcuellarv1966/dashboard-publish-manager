import { Clock, Play, Trash2, Calendar } from 'lucide-react'
import { useScheduler } from '../store'
import { formatFull } from '../lib/dateUtils'

interface OccupiedSlot {
  day: string
  hour: string
  publishAt: string
  posts: {
    id: string
    videoId: string
    videoName: string
    status: 'pending' | 'published' | 'failed'
  }[]
}

export default function OccupiedSlotsView() {
  const {
    scheduledPosts,
    videos,
    removeScheduledPost,
    togglePublish,
  } = useScheduler()

  // Agrupar publicaciones por slot (día + hora)
  const slotsMap = new Map<string, OccupiedSlot>()

  scheduledPosts.forEach((post) => {
    const day = post.publishAt.split('T')[0]
    const hour = post.publishAt.split('T')[1]?.slice(0, 5) || '00:00'
    const key = `${day}T${hour}`

    const video = videos.find((v) => v.id === post.videoId)

    const entry: OccupiedSlot['posts'][0] = {
      id: post.id,
      videoId: post.videoId,
      videoName: video?.name || 'Video sin nombre',
      status: post.status,
    }

    const existing = slotsMap.get(key)
    if (existing) {
      existing.posts.push(entry)
    } else {
      slotsMap.set(key, {
        day,
        hour,
        publishAt: post.publishAt,
        posts: [entry],
      })
    }
  })

  const slots: OccupiedSlot[] = Array.from(slotsMap.values()).sort(
    (a, b) => a.publishAt.localeCompare(b.publishAt)
  )

  if (slots.length === 0) {
    return (
      <div className="dashboard-card text-center py-12 px-6">
        <Calendar className="w-12 h-12 mx-auto text-slate-400 mb-4" />
        <h3 className="text-sm font-semibold text-slate-700">
          No hay slots ocupados
        </h3>
        <p className="text-xs text-slate-500 mt-2">
          Programa publicaciones desde el calendario para ver los slots ocupados aquí.
        </p>
      </div>
    )
  }

  return (
    <div className="dashboard-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">
            SLOTS OCUPADOS
          </span>
          <h1 className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#1E3A8A]" />
            Horarios ya programados
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {slots.length} slot(es) ocupado(s) en el calendario
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white overflow-hidden">
        {slots.map((slot) => (
          <div
            key={slot.publishAt}
            className="p-4 hover:bg-slate-50/40 transition"
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  {slot.day}
                </span>
                <span className="text-lg font-mono font-bold text-slate-900">
                  {slot.hour}
                </span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                  slot.posts.every((p) => p.status === 'published')
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : slot.posts.some((p) => p.status === 'failed')
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-[#EEF2FF] text-[#1E3A8A] border-indigo-200'
                }`}
              >
                {slot.posts.length} publicación(es)
              </span>
            </div>

            <div className="space-y-2">
              {slot.posts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between gap-3 p-3 bg-[#F8FAFC] rounded-lg border border-slate-100"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#EEF2FF] flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 text-[#1E3A8A]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {post.videoName}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {formatFull(slot.publishAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-1 rounded-full text-[10px] font-semibold border ${
                        post.status === 'pending'
                          ? 'bg-[#EEF2FF] text-[#1E3A8A] border-indigo-200'
                          : post.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {post.status === 'pending' ? 'Pendiente' : post.status === 'published' ? 'Publicado' : 'Fallido'}
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePublish(post.id)}
                      className="p-1 text-slate-400 hover:text-[#1E3A8A] transition rounded hover:bg-slate-100"
                      title="Cambiar estado"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeScheduledPost(post.id)}
                      className="p-1 text-slate-400 hover:text-red-600 transition rounded hover:bg-red-50"
                      title="Eliminar publicación"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
