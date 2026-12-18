import { useState, useCallback } from 'react'
import { SchedulerProvider } from './store'
import Header from './components/Header'
import CalendarView from './components/CalendarView'
import UploadView from './components/UploadView'
import ScheduledListView from './components/ScheduledListView'
import CreatorInfoPanel from './components/CreatorInfoPanel'
import DayView from './components/DayView'
import SlotAssignment from './components/SlotAssignment'
import ScheduleReview from './components/ScheduleReview'
import PublishProgress from './components/PublishProgress'
import PrivacyWarningBanner from './components/PrivacyWarningBanner'

type Tab =
  | 'calendario'
  | 'videos'
  | 'programadas'
  | 'hoy'
  | 'asignar'
  | 'revisar'

interface PublishResult {
  postId: string
  publishId: string
  status: 'pending' | 'uploading' | 'processing' | 'published' | 'failed'
  error?: string
}

function Workspace() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,360px)_1fr] gap-6 items-start">
      {/* Izquierda: visor / selector de videos a publicar */}
      <aside className="lg:sticky lg:top-24">
        <UploadView compact />
      </aside>

      {/* Derecha: calendario de publicaciones */}
      <section className="min-w-0">
        <CalendarView />
      </section>
    </div>
  )
}

function AppContent() {
  const [activeTab, setActiveTab] = useState<Tab>('calendario')
  const [today, setToday] = useState(new Date())
  const [publishResults, setPublishResults] = useState<PublishResult[]>([])
  const [showReview, setShowReview] = useState(false)

  const handlePublish = useCallback(
    (posts: any[]) => {
      // Simular envío a TikTok: crear resultados pendientes
      const results: PublishResult[] = posts.map((p) => ({
        postId: p.id,
        publishId: `publish_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        status: 'pending',
      }))
      setPublishResults(results)
      setActiveTab('revisar')
      setShowReview(true)
    },
    []
  )

  const views: Record<Tab, React.ReactElement> = {
    calendario: <Workspace />,
    videos: <UploadView />,
    programadas: <ScheduledListView />,
    hoy: <DayView day={today} onCellClick={() => {}} videos={[]} postsBySlot={{}} />,
    asignar: (
      <SlotAssignment onPublish={handlePublish} />
    ),
    revisar: (
      <ScheduleReview initialResults={publishResults} />
    ),
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header fijo arriba: logo a la izquierda y menú de opciones */}
      <Header activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} />

      {/* Información del creador (visible solo cuando está autenticado) */}
      <CreatorInfoPanel />

      {/* Advertencia de restricción privada pre-auditoría */}
      <PrivacyWarningBanner />

      {/* Contenido principal debajo del Header (SPA, sin recargar página) */}
      <main className="pt-20 pb-8 max-w-[1500px] mx-auto px-4">
        {activeTab === 'hoy' ? (
          <div className="mb-4 text-xs text-gray-500">
            Agenda del día — selecciona una hora para programar una publicación
          </div>
        ) : activeTab === 'revisar' ? (
          <div className="mb-4 text-xs text-gray-500">
            Revisa el estado de cada publicación enviada a TikTok.
          </div>
        ) : (
          <p className="mb-4 text-xs text-gray-500">
            Selecciona un video a la izquierda y haz clic en una hora del
            calendario a la derecha para programarlo.
          </p>
        )}
        {views[activeTab]}
      </main>

      {/* Panel de progreso flotante cuando hay publicaciones en curso */}
      {publishResults.length > 0 && (
        <div className="fixed bottom-4 right-4 w-80 z-50">
          {publishResults.map((result) => (
            <PublishProgress
              key={result.postId}
              publishId={result.publishId}
              initialStatus={result.status}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function App() {
  return (
    <SchedulerProvider>
      <AppContent />
    </SchedulerProvider>
  )
}
