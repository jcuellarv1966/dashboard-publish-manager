import { useState } from 'react'
import { Clock, Play, Trash2 } from 'lucide-react'
import { useScheduler } from '../store'
import { formatFull } from '../lib/dateUtils'

export default function ScheduledListView() {
  const {
    scheduledPosts,
    videos,
    removeScheduledPost,
    togglePublish,
  } = useScheduler()
  const [filter, setFilter] = useState<'all' | 'pending' | 'published'>('all')

  const filtered = scheduledPosts.filter(
    (p) => filter === 'all' || p.status === filter
  )

  return (
    <div className="dashboard-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">
            COLA DE PUBLICACIÓN
          </span>
          <h1 className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#1E3A8A]" />
            Publicaciones programadas
          </h1>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100/80 border border-slate-200/70">
          {(['all', 'pending', 'published'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === f
                  ? 'bg-[#1E3A8A] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {f === 'all' ? 'Todas' : f === 'pending' ? 'Pendientes' : 'Publicadas'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl bg-slate-50/40">
          <Clock className="w-8 h-8 mx-auto text-slate-400 mb-2" />
          <p className="text-slate-500 text-sm font-medium">
            No hay publicaciones programadas
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((post) => {
            const video = videos.find((v) => v.id === post.videoId)
            return (
              <div
                key={post.id}
                className="p-3.5 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between gap-3 hover:border-indigo-300 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 text-[#1E3A8A]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {video?.name || 'Video'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatFull(post.publishAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                      post.status === 'pending'
                        ? 'bg-[#EEF2FF] text-[#1E3A8A] border-indigo-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {post.status === 'pending' ? 'Pendiente' : 'Publicado'}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePublish(post.id)}
                    className="p-1.5 text-slate-400 hover:text-[#1E3A8A] transition rounded-lg hover:bg-slate-100"
                    title="Cambiar estado"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeScheduledPost(post.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 transition rounded-lg hover:bg-red-50"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
