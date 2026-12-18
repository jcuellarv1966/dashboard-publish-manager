import { useState } from 'react'
import { SchedulerProvider, useScheduler } from './store'
import Header from './components/Header'
import CalendarView from './components/CalendarView'
import UploadView from './components/UploadView'
import ScheduledListView from './components/ScheduledListView'

function AppContent() {
  const [activeTab, setActiveTab] = useState<'calendario' | 'videos' | 'programadas'>(
    'calendario'
  )

  const views: Record<
    string,
    React.ReactElement
  > = {
    calendario: <CalendarView />,
    videos: <UploadView />,
    programadas: <ScheduledListView />,
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header fijo arriba */}
      <Header
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
      />

      {/* Contenido principal debajo del header (SPA, sin recargar página) */}
      <main className="pt-20 pb-8 max-w-6xl mx-auto px-4">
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
