import { useEffect } from 'react'
import { useAuthStore } from '../lib/authStore'

export default function TikTokAuth() {
  const { status, loading, error, checkStatus, connect, disconnect } =
    useAuthStore()

  useEffect(() => {
    void checkStatus()
    const params = new URLSearchParams(window.location.search)
    if (params.get('auth') === 'success') {
      void checkStatus()
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [checkStatus])

  if (loading) {
    return <span className="text-xs text-gray-500">Comprobando TikTok…</span>
  }

  return (
    <div className="flex items-center gap-2">
      {status.valid ? (
        <>
          <span className="flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            Conectado{status.open_id ? ` · ${status.open_id.slice(0, 8)}` : ''}
          </span>
          <span
            className={`text-[11px] font-semibold px-2 py-1 rounded ${
              status.scope_ok
                ? 'bg-blue-50 text-blue-700'
                : 'bg-amber-50 text-amber-700'
            }`}
            title="Scope de la app"
          >
            video.publish {status.scope_ok ? 'OK' : 'faltante'}
          </span>
          <button
            onClick={() => void disconnect()}
            className="text-xs text-gray-500 hover:text-red-600 underline"
          >
            Desconectar
          </button>
        </>
      ) : (
        <button
          onClick={() => void connect()}
          className="text-xs font-medium bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 transition"
        >
          Conectar a TikTok
        </button>
      )}
      {error && (
        <span className="text-[11px] text-amber-700" title={error}>
          ⚠
        </span>
      )}
    </div>
  )
}
