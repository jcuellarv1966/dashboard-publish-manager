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

  if (filtered.length === 0) {
    return (
      <div className="text-center py-10">
        <Clock className="w-8 h-8 mx-auto text-gray-400 mb-2" />
        <p className="text-gray-500 text-sm">No hay publicaciones programadas</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-800">
          <Clock className="w-5 h-5 mr-2 text-gray-600" />
          Publicaciones programadas
        </h1>
        <div className="flex gap-1">
          {['all', 'pending', 'published'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded text-xs border transition ${
                filter === f
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {f === 'all' ? 'Todas' : f === 'pending' ? 'Pendientes' : 'Publicadas'}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-gray-100">
        {filtered.map((post) => {
          const video = videos.find((v) => v.id === post.videoId)
          return (
            <div key={post.id} className="p-3 bg-white border border-gray-200 rounded flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Play className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-gray-800 truncate max-w-[200px]">
                    {video?.name || 'Video'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFull(post.publishAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-1 rounded text-[10px] font-semibold border ${
                    post.status === 'pending'
                      ? 'bg-blue-100 text-blue-800 border-blue-200'
                      : 'bg-green-100 text-green-800 border-green-200'
                  }`}
                >
                  {post.status === 'pending' ? 'Pendiente' : 'Publicado'}
                </span>
                <button
                  onClick={() => togglePublish(post.id)}
                  className="p-1 text-gray-400 hover:text-blue-600 transition"
                  title="Cambiar estado"
                >
                  {post.status === 'pending' ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => removeScheduledPost(post.id)}
                  className="p-1 text-gray-400 hover:text-red-600 transition"
                  title="Eliminar"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
