import { useState, useEffect } from 'react'
import { Clock, List, Send, CheckCircle, XCircle, RefreshCw } from 'lucide-react'
import { useScheduler } from '../store'
import { formatFull } from '../lib/dateUtils'

interface PublishResult {
  postId: string
  publishId: string
  status: 'pending' | 'uploading' | 'processing' | 'published' | 'failed'
  error?: string
}

interface ScheduleReviewProps {
  initialResults?: PublishResult[]
}

export default function ScheduleReview({ initialResults }: ScheduleReviewProps) {
  const { scheduledPosts, togglePublish, removeScheduledPost } = useScheduler()
  const [results, setResults] = useState<PublishResult[]>(initialResults || [])
  const [polling, setPolling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (initialResults) {
      setResults(initialResults)
    }
  }, [initialResults])

  const startPolling = async () => {
    setPolling(true)
    setError(null)
    try {
      const response = await fetch('/api/schedule/status', { method: 'POST' })
      if (!response.ok) {
        throw new Error('Error consultando estado')
      }
      const data = await response.json()
      setResults((prev) =>
        prev.map((r) => {
          const updated = data.find((d: any) => d.publish_id === r.publishId)
          return updated
            ? { ...r, status: updated.status as PublishResult['status'], error: updated.error || undefined }
            : r
        })
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al consultar estado')
    } finally {
      setPolling(false)
    }
  }

  const autoPoll = () => {
    const interval = setInterval(() => {
      startPolling()
    }, 5000)
    return () => clearInterval(interval)
  }

  useEffect(() => {
    const cleanup = autoPoll()
    return cleanup
  }, [])

  const statusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'uploading': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'processing': return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'published': return 'bg-green-100 text-green-800 border-green-200'
      case 'failed': return 'bg-red-100 text-red-800 border-red-200'
      default: return 'bg-gray-100 text-gray-600 border-gray-200'
    }
  }

  const statusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Pendiente'
      case 'uploading': return 'Subiendo...'
      case 'processing': return 'Procesando...'
      case 'published': return 'Publicado'
      case 'failed': return 'Fallido'
      default: return 'Desconocido'
    }
  }

  if (results.length === 0 && scheduledPosts.length === 0) {
    return (
      <div className="dashboard-card text-center py-12 px-6">
        <List className="w-12 h-12 mx-auto text-slate-400 mb-4" />
        <h3 className="text-sm font-semibold text-slate-700">No hay publicaciones</h3>
        <p className="text-xs text-slate-500 mt-2">
          Programa publicaciones desde el calendario para verlas aquí.
        </p>
      </div>
    )
  }

  return (
    <div className="dashboard-card space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">
            MONITOREO DE ESTADO
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#1E3A8A]" />
            Revisión y estado de publicaciones
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Monitorea el progreso de cada publicación en TikTok.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startPolling}
            disabled={polling}
            className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
          >
            {polling ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin mr-1" />
                Actualizando...
              </>
            ) : (
              <>
                <RefreshCw className="w-3 h-3 mr-1" />
                Refrescar
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded">
          <div className="flex items-center gap-2 mb-1">
            <XCircle className="w-4 h-4 text-red-600" />
            <span className="text-xs font-medium text-red-800">Error</span>
          </div>
          <p className="text-[10px] text-red-700">{error}</p>
        </div>
      )}

      <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
        {results.map((result) => {
          const post = scheduledPosts.find((p) => p.id === result.postId)
          return (
            <div key={result.postId} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center">
                    <Send className="w-4 h-4 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800 truncate max-w-[200px]">
                      {post ? `Publicación ${post.id.slice(0, 8)}` : result.postId.slice(0, 8)}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      publish_id: {result.publishId.slice(0, 12)}...
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded text-[10px] font-semibold border ${statusColor(result.status)}`}
                >
                  {statusLabel(result.status)}
                </span>
              </div>

              {result.error && (
                <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded text-[10px] text-red-700">
                  {result.error}
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                {post && (
                  <>
                    <button
                      onClick={() => togglePublish(post.id)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 transition"
                      title="Cambiar estado"
                    >
                      {post.status === 'pending' ? (
                        <Clock className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => removeScheduledPost(post.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 transition"
                      title="Eliminar"
                    >
                      <XCircle className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="pt-4 text-center">
        <p className="text-[10px] text-gray-500">
          Nota: Hasta pasar la auditoría de TikTok, todas las publicaciones son privadas
          (solo visibles para el propietario de la cuenta).
        </p>
      </div>
    </div>
  )
}
