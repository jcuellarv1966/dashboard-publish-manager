import { useState, useCallback } from 'react'
import {
  FileSpreadsheet,
  Calendar,
  CalendarClock,
  FileText,
  RefreshCw,
  Video,
  Clock,
} from 'lucide-react'
import { format } from 'date-fns'
import { SchedulerProvider, useScheduler } from './store'
import Header, { AppTab } from './components/Header'
import CalendarView from './components/CalendarView'
import UploadView from './components/UploadView'
import CsvImportCard from './components/CsvImportCard'
import ScheduledListView from './components/ScheduledListView'
import CreatorInfoPanel from './components/CreatorInfoPanel'
import DayView from './components/DayView'
import SlotAssignment from './components/SlotAssignment'
import ScheduleReview from './components/ScheduleReview'
import OccupiedSlotsView from './components/OccupiedSlotsView'
import PublishProgress from './components/PublishProgress'
import PrivacyWarningBanner from './components/PrivacyWarningBanner'

interface PublishResult {
  postId: string
  publishId: string
  status: 'pending' | 'uploading' | 'processing' | 'published' | 'failed'
  error?: string
}

function QuickDock({
  activeTab,
  onTabChange,
}: {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
}) {
  const items: { key: AppTab; label: string; icon: typeof Calendar }[] = [
    { key: 'calendario', label: 'Insumos y Calendario', icon: FileSpreadsheet },
    { key: 'hoy', label: 'Agenda de hoy', icon: CalendarClock },
    { key: 'asignar', label: 'Asignar detalles', icon: FileText },
    { key: 'revisar', label: 'Revisar envíos', icon: RefreshCw },
    { key: 'videos', label: 'Biblioteca de videos', icon: Video },
    { key: 'programadas', label: 'Publicaciones programadas', icon: Clock },
    { key: 'slots', label: 'Slots ocupados', icon: Calendar },
  ]

  return (
    <div className="inline-flex items-center gap-1 p-1.5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      {items.map((item) => {
        const active = activeTab === item.key
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onTabChange(item.key)}
            title={item.label}
            aria-label={item.label}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
              active
                ? 'bg-[#1E3A8A] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <item.icon className="w-4 h-4" />
          </button>
        )
      })}
    </div>
  )
}

function Workspace({
  activeTab,
  onTabChange,
}: {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(330px,390px)_1fr] gap-6 items-start">
      {/* Izquierda: insumos, barra rápida e importador CSV */}
      <aside className="space-y-4">
        <UploadView compact />
        <QuickDock activeTab={activeTab} onTabChange={onTabChange} />
        <CsvImportCard />
      </aside>

      {/* Derecha: calendario de publicaciones */}
      <section className="min-w-0">
        <CalendarView />
      </section>
    </div>
  )
}

function AppContent() {
  const [activeTab, setActiveTab] = useState<AppTab>('calendario')
  const [today] = useState(new Date())
  const [publishResults, setPublishResults] = useState<PublishResult[]>([])
  const { scheduledPosts, videos, selectedVideoIds, schedulePosts, removeScheduledPost } =
    useScheduler()

  const handlePublish = useCallback((posts: any[]) => {
    const results: PublishResult[] = posts.map((p) => ({
      postId: p.id,
      publishId: `publish_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      status: 'pending',
    }))
    setPublishResults(results)
    setActiveTab('revisar')
  }, [])

  const postVideoMap = scheduledPosts.reduce<Record<string, string>>((acc, p) => {
    acc[p.id] = p.videoId
    return acc
  }, {})

  const postsBySlot = scheduledPosts.reduce<Record<string, string[]>>((acc, p) => {
    const key = `${p.publishAt.split('T')[0]}T${(p.publishAt.split('T')[1] || '00:00').slice(0, 2)}:00`
    acc[key] = acc[key] ? [...acc[key], p.id] : [p.id]
    return acc
  }, {})

  const views: Record<AppTab, React.ReactElement> = {
    calendario: <Workspace activeTab={activeTab} onTabChange={setActiveTab} />,
    videos: <UploadView />,
    programadas: <ScheduledListView />,
    slots: <OccupiedSlotsView />,
    hoy: (
      <div className="dashboard-card p-6 space-y-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">
            AGENDA DEL DÍA · {format(today, 'yyyy-MM-dd')}
          </span>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Publicaciones de hoy
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Selecciona una hora o arrastra un video para programar una publicación hoy.
          </p>
        </div>
        <DayView
          day={today}
          videos={videos}
          postsBySlot={postsBySlot}
          selectedVideoIds={selectedVideoIds}
          schedulePosts={schedulePosts}
          onRemovePost={removeScheduledPost}
          postVideoMap={postVideoMap}
        />
      </div>
    ),
    asignar: <SlotAssignment onPublish={handlePublish} />,
    revisar: <ScheduleReview initialResults={publishResults} />,
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA]">
      <Header activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} />

      <main className="pt-24 pb-10 max-w-[1440px] mx-auto px-4 sm:px-6">
        <CreatorInfoPanel />
        <PrivacyWarningBanner />
        {views[activeTab]}
      </main>

      {publishResults.length > 0 && (
        <div className="fixed bottom-4 right-4 w-80 z-50 space-y-2">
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
