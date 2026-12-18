import { useState } from 'react'
import { SchedulerProvider } from './store'
import Header from './components/Header'
import CalendarView from './components/CalendarView'
import UploadView from './components/UploadView'
import ScheduledListView from './components/ScheduledListView'
import CreatorInfoPanel from './components/CreatorInfoPanel'

type Tab = 'calendario' | 'videos' | 'programadas'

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

  const views: Record<Tab, React.ReactElement> = {
    calendario: <Workspace />,
    videos: <UploadView />,
    programadas: <ScheduledListView />,
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header fijo arriba: logo a la izquierda y menú de opciones */}
      <Header activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} />

      {/* Información del creador (visible solo cuando está autenticado) */}
      <CreatorInfoPanel />

      {/* Contenido principal debajo del Header (SPA, sin recargar página) */}
      <main className="pt-20 pb-8 max-w-[1500px] mx-auto px-4">
        <p className="mb-4 text-xs text-gray-500">
          Selecciona un video a la izquierda y haz clic en una hora del
          calendario a la derecha para programarlo.
        </p>
        {views[activeTab]}
      </main>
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
