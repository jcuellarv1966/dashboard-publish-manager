import React, { useState, useEffect } from 'react'
import { Clock, Play, Upload, CheckCircle, XCircle } from 'lucide-react'

interface PublishProgressProps {
  publishId: string
  initialStatus?: 'pending' | 'uploading' | 'processing' | 'published' | 'failed'
}

const STATUS_STEPS: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  pending: { label: 'Pendiente', icon: Clock },
  uploading: { label: 'Subiendo...', icon: Upload },
  processing: { label: 'Procesando...', icon: Play },
  published: { label: 'Publicado', icon: CheckCircle },
  failed: { label: 'Fallido', icon: XCircle },
}

const STATUS_ORDER: string[] = ['pending', 'uploading', 'processing', 'published']

export default function PublishProgress({ publishId, initialStatus = 'pending' }: PublishProgressProps) {
  const [status, setStatus] = useState(initialStatus)

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/schedule/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
        if (response.ok) {
          const data = await response.json()
          const item = Array.isArray(data)
            ? data.find((d: any) => d.publish_id === publishId)
            : data[publishId]
          if (item?.status) {
            setStatus(item.status as 'pending' | 'uploading' | 'processing' | 'published' | 'failed')
          }
        }
      } catch {
        // Ignorar errores de polling, reintentará
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [publishId])

  const currentStepIndex = STATUS_ORDER.indexOf(status)
  const isComplete = status === 'published' || status === 'failed'

  return (
    <div className="p-4 border border-gray-200 rounded-lg bg-white">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-800">
          <Clock className="w-4 h-4 mr-2 text-gray-600" />
          Progreso de publicación
        </h3>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
            status === 'published'
              ? 'bg-green-100 text-green-800 border-green-200'
              : status === 'failed'
              ? 'bg-red-100 text-red-800 border-red-200'
              : 'bg-blue-100 text-blue-800 border-blue-200'
          }`}
        >
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      </div>

      <div className="space-y-3">
        {STATUS_ORDER.map((step, idx) => {
          const isActive = idx === currentStepIndex
          const isCompleted = idx < currentStepIndex
          const isCurrent = isActive && !isComplete

          return (
            <div key={step} className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full transition-colors">
                {isCompleted ? (
                  <div className="w-full h-full bg-green-500" />
                ) : isCurrent ? (
                  <div className="w-full h-full bg-blue-500 animate-pulse" />
                ) : (
                  <div className="w-full h-full bg-gray-200" />
                )}
              </div>
              <div className="w-px h-4 bg-gray-200 {idx < STATUS_ORDER.length - 1 ? '' : 'hidden'}"></div>
              <div className="flex-1">
                <span className={`text-[10px] font-medium ${isCompleted ? 'text-green-600' : isCurrent ? 'text-blue-600' : 'text-gray-400'}`}>
                  {STATUS_STEPS[step].label}
                </span>
              </div>
              <div className="w-6 h-6 rounded-full flex items-center justify-center">
                {isCompleted ? (
                  <CheckCircle className="w-3 h-3 text-green-500" />
                ) : isCurrent ? (
                  <>
                    {STATUS_STEPS[step].icon ? (
                      React.createElement(STATUS_STEPS[step].icon, {
                        className: "w-3 h-3 text-blue-500",
                      })
                    ) : null}
                  </>
                ) : (
                  <div className="w-3 h-3 rounded-full bg-gray-200" />
                )}
              </div>
            </div>
          )
        })}
      </div>

      {isComplete && status === 'failed' && (
        <div className="mt-3 p-2 bg-red-50 border border-red-100 rounded text-[10px] text-red-700">
          <XCircle className="w-3 h-3 mr-1 inline" />
          La publicación falló. Revisa los detalles e intenta nuevamente.
        </div>
      )}
    </div>
  )
}
