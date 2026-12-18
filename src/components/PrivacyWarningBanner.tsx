import { AlertTriangle } from 'lucide-react'
import { useAuthStore } from '../lib/authStore'

/**
 * Banner de advertencia de restricción privada pre-auditoría.
 * Se muestra prominentemente cuando el usuario está autenticado con TikTok,
 * recordando que todas las publicaciones son privadas hasta aprobar la auditoría.
 */
export default function PrivacyWarningBanner() {
  const { status } = useAuthStore()

  if (!status.valid) {
    return null
  }

  return (
    <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-4 mb-5 shadow-sm">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-amber-900">
            Publicaciones privadas (pre-auditoría)
          </h3>
          <p className="text-xs text-amber-800/90 mt-1">
            Hasta que la app pase la auditoría de TikTok, todas las publicaciones
            serán de <strong>visualización privada</strong> (solo visibles para el
            propietario de la cuenta). Esto es un requisito de la Content Posting API.
          </p>
        </div>
      </div>
    </div>
  )
}
