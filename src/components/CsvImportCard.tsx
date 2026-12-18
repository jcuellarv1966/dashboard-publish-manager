import { useRef, useState } from 'react'
import { FileSpreadsheet, Upload } from 'lucide-react'
import { useScheduler } from '../store'

/**
 * Tarjeta secundaria para importar fechas desde un archivo CSV
 * (por ejemplo `fechas_publicacion.csv`) y asignarlas al video seleccionado o disponible.
 */
export default function CsvImportCard() {
  const { videos, selectedVideoId, schedulePost } = useScheduler()
  const [feedback, setFeedback] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleCsvChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const targetVideoId = selectedVideoId || videos[0]?.id
    if (!targetVideoId) {
      setFeedback('Primero sube o selecciona al menos un video para asignar las fechas del CSV.')
      return
    }

    try {
      const text = await file.text()
      const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)

      let importedCount = 0
      for (const line of lines) {
        // Ignorar encabezado típico
        if (/^(fecha|date|publish_at)/i.test(line)) continue
        const parts = line.split(/[;,]/).map((p) => p.trim().replace(/^["']|["']$/g, ''))
        const dateCandidate = parts[0] || ''
        const timeCandidate = parts[1] || ''

        let iso: string | null = null
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(dateCandidate)) {
          iso = dateCandidate.slice(0, 16)
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(dateCandidate)) {
          const hour = /^\d{2}:\d{2}/.test(timeCandidate) ? timeCandidate.slice(0, 5) : '10:00'
          iso = `${dateCandidate}T${hour}`
        }

        if (iso) {
          schedulePost(targetVideoId, iso)
          importedCount += 1
        }
      }

      if (importedCount > 0) {
        setFeedback(`Se programaron ${importedCount} fecha(s) desde ${file.name}.`)
      } else {
        setFeedback(`No se encontraron fechas válidas (YYYY-MM-DD) en ${file.name}.`)
      }
    } catch {
      setFeedback('No se pudo leer el archivo CSV seleccionado.')
    }
  }

  return (
    <div className="dashboard-card p-5 space-y-3">
      <div className="flex items-start gap-2.5">
        <FileSpreadsheet className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
        <div>
          <h2 className="text-base font-bold text-slate-900 leading-tight">
            CSV como insumo
          </h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Importa <code className="text-[11px] bg-slate-100 px-1 py-0.5 rounded text-slate-700">fechas_publicacion.csv</code> o un archivo propio para recuperar fechas y captions.
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleCsvChange}
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-indigo-300 transition"
      >
        <Upload className="w-3.5 h-3.5 text-[#1E3A8A]" />
        Importar archivo CSV
      </button>

      {feedback && (
        <p className="text-[11px] text-[#1E3A8A] bg-[#EEF2FF] border border-indigo-200/70 rounded-lg px-2.5 py-1.5">
          {feedback}
        </p>
      )}
    </div>
  )
}
