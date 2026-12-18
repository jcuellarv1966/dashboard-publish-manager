import { useState } from 'react'
import { LayoutDashboard, Upload, Clock, Calendar, FileText, RefreshCw, Menu, X } from 'lucide-react'
import TikTokAuth from './TikTokAuth'

export type AppTab =
  | 'calendario'
  | 'videos'
  | 'programadas'
  | 'hoy'
  | 'asignar'
  | 'revisar'
  | 'slots'

interface HeaderProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
}

export default function Header({ activeTab, onTabChange }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const tabs: { key: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'calendario', label: 'Calendario', icon: LayoutDashboard },
    { key: 'hoy', label: 'Hoy', icon: Calendar },
    { key: 'asignar', label: 'Asignar', icon: FileText },
    { key: 'revisar', label: 'Revisar', icon: RefreshCw },
    { key: 'videos', label: 'Videos', icon: Upload },
    { key: 'programadas', label: 'Programadas', icon: Clock },
    { key: 'slots', label: 'Slots ocupados', icon: Calendar },
  ]

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
        {/* Logo izquierda */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#1E3A8A] rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm">
            TT
          </div>
          <span className="font-bold text-base sm:text-lg text-slate-900 tracking-tight">
            Tik<span className="text-[#1E3A8A]">Tok</span> Publisher
          </span>
        </div>

        {/* Menú centro */}
        <nav className="hidden md:flex items-center gap-1.5 bg-slate-100/70 p-1 rounded-xl border border-slate-200/60">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                onTabChange(tab.key)
                setMenuOpen(false)
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab.key
                  ? 'bg-[#1E3A8A] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Estado de autenticación TikTok / acciones derecha */}
        <div className="flex items-center gap-3">
          <TikTokAuth />
          {/* Menú móvil */}
          <button
            type="button"
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 transition rounded-lg hover:bg-slate-100"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menú desplegable móvil */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white">
          <div className="px-4 py-2 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  onTabChange(tab.key)
                  setMenuOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition ${
                  activeTab === tab.key
                    ? 'bg-[#EEF2FF] text-[#1E3A8A] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
