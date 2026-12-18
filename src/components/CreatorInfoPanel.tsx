import { useState, useEffect } from 'react'
import { ShieldCheck, User, Clock, Video, Check, X } from 'lucide-react'
import { useAuthStore } from '../lib/authStore'

interface CreatorInfo {
  creator_username: string
  avatar_url: string | null
  privacy_level_options: string[]
  comment_disabled: boolean
  duet_disabled: boolean
  stitch_disabled: boolean
  max_video_post_duration_sec: number
}

export default function CreatorInfoPanel() {
  const { status, checkStatus } = useAuthStore()
  const [creatorInfo, setCreatorInfo] = useState<CreatorInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status.valid) {
      fetchCreatorInfo()
    } else {
      setCreatorInfo(null)
      setError(null)
    }
  }, [status.valid])

  const fetchCreatorInfo = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/creator-info')
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.detail || `HTTP ${response.status}`)
      }
      const data = await response.json()
      setCreatorInfo(data as CreatorInfo)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo obtener la información del creador'
      )
    } finally {
      setLoading(false)
    }
  }

  const retry = () => {
    checkStatus().then((s) => {
      if (s.valid) {
        fetchCreatorInfo()
      }
    })
  }

  if (!status.valid) {
    return null
  }

  if (loading) {
    return (
      <div className="space-y-4 p-4 border border-indigo-200/80 rounded-2xl bg-[#EEF2FF] mb-5">
        <div className="flex items-center gap-2 text-[#1E3A8A] text-xs font-medium">
          <ShieldCheck className="w-4 h-4 animate-spin" />
          Conectando con TikTok...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-3 p-4 border border-red-200 rounded-2xl bg-red-50 mb-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-red-600" />
          <h2 className="text-sm font-semibold text-red-800">
            Información del creador no disponible
          </h2>
        </div>
        <p className="text-xs text-red-700">{error}</p>
        <button
          onClick={retry}
          className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded-lg hover:bg-red-200 transition"
        >
          <X className="w-3 h-3 inline mr-1" />
          Reintentar
        </button>
      </div>
    )
  }

  if (!creatorInfo) {
    return null
  }

  const privacyLabel = (opt: string) => {
    const labels: Record<string, string> = {
      PUBLIC_TO_EVERYONE: 'Público',
      MUTUAL_FOLLOW_FRIENDS: 'Amigos mutuos',
      SELF_ONLY: 'Solo yo',
    }
    return labels[opt] || opt
  }

  return (
    <div className="space-y-4 p-5 border border-slate-200/80 rounded-2xl bg-white shadow-sm mb-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
          {creatorInfo.avatar_url ? (
            <img src={creatorInfo.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <User className="w-5 h-5 text-gray-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-gray-800 truncate">
            @{creatorInfo.creator_username}
          </h2>
          <p className="text-[10px] text-gray-500">
            Cuenta de TikTok conectada · {creatorInfo.max_video_post_duration_sec}s máx.
          </p>
        </div>
        <button
          onClick={() => checkStatus()}
          className="p-1.5 text-gray-400 hover:text-gray-600"
          title="Actualizar"
        >
          <ShieldCheck className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-blue-50 border border-blue-100 rounded p-3">
          <div className="flex items-center gap-2 mb-2">
            <Video className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-semibold text-blue-800 uppercase tracking-wider">
              Privacidad
            </span>
          </div>
          <ul className="space-y-1 text-xs text-gray-700">
            {creatorInfo.privacy_level_options.map((opt) => (
              <li key={opt} className="flex items-center gap-2">
                <Check className="w-3 h-3 text-green-600" />
                <span>{privacyLabel(opt)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded p-3">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-gray-600" />
            <span className="text-xs font-semibold text-gray-800 uppercase tracking-wider">
              Interacción
            </span>
          </div>
          <ul className="space-y-1 text-xs text-gray-700">
            <li className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full ${creatorInfo.duet_disabled ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'} flex items-center justify-center`}
              >
                {creatorInfo.duet_disabled ? '✕' : '✓'}
              </span>
              <span className={creatorInfo.duet_disabled ? 'text-red-600' : 'text-gray-600'}>
                Duet {creatorInfo.duet_disabled ? '(deshabilitado)' : ''}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full ${creatorInfo.comment_disabled ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'} flex items-center justify-center`}
              >
                {creatorInfo.comment_disabled ? '✕' : '✓'}
              </span>
              <span className={creatorInfo.comment_disabled ? 'text-red-600' : 'text-gray-600'}>
                Comentarios {creatorInfo.comment_disabled ? '(deshabilitados)' : ''}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full ${creatorInfo.stitch_disabled ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'} flex items-center justify-center`}
              >
                {creatorInfo.stitch_disabled ? '✕' : '✓'}
              </span>
              <span className={creatorInfo.stitch_disabled ? 'text-red-600' : 'text-gray-600'}>
                Stitch {creatorInfo.stitch_disabled ? '(deshabilitado)' : ''}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
