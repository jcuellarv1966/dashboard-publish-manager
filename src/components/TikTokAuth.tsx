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
    return <span className="text-xs text-slate-500">Comprobando TikTok…</span>
  }

  return (
    <div className="flex items-center gap-2">
      {status.valid ? (
        <>
          <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Conectado{status.open_id ? ` · ${status.open_id.slice(0, 8)}` : ''}
          </span>
          <span
            className={`hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
              status.scope_ok
                ? 'bg-[#EEF2FF] text-[#1E3A8A] border-indigo-200/70'
                : 'bg-amber-50 text-amber-700 border-amber-200/70'
            }`}
            title="Scope de la app"
          >
            video.publish {status.scope_ok ? 'OK' : 'faltante'}
          </span>
          <button
            type="button"
            onClick={() => void disconnect()}
            className="text-xs text-slate-500 hover:text-red-600 underline"
          >
            Desconectar
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => void connect()}
          className="text-xs font-semibold bg-[#1E3A8A] text-white px-3.5 py-1.5 rounded-lg hover:bg-[#172E6E] transition shadow-sm"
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
