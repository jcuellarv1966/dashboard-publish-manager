import { useState } from 'react'
import { LayoutDashboard, Upload, Clock, Calendar, FileText, RefreshCw, Menu, X } from 'lucide-react'
import TikTokAuth from './TikTokAuth'

interface HeaderProps {
  activeTab:
    | 'calendario'
    | 'videos'
    | 'programadas'
    | 'hoy'
    | 'asignar'
    | 'revisar'
  onTabChange: (
    tab: 'calendario' | 'videos' | 'programadas' | 'hoy' | 'asignar' | 'revisar'
  ) => void
}

export default function Header({ activeTab, onTabChange }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const tabs = [
    { key: 'calendario' as const, label: 'Calendario', icon: LayoutDashboard },
    { key: 'hoy' as const, label: 'Hoy', icon: Calendar },
    { key: 'asignar' as const, label: 'Asignar', icon: FileText },
    { key: 'revisar' as const, label: 'Revisar', icon: RefreshCw },
    { key: 'videos' as const, label: 'Videos', icon: Upload },
    { key: 'programadas' as const, label: 'Programadas', icon: Clock },
  ]

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200">
      <div className="flex items-center justify-between px-4 h-16">
        {/* Logo izquierda */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-lg">
            TT
          </div>
          <span className="font-bold text-lg text-gray-800 tracking-tight">
            Tik<span className="text-blue-600">Tok</span> Publisher
          </span>
        </div>

        {/* Menú centro */}
        <nav className="hidden md:flex items-center gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                onTabChange(tab.key)
                setMenuOpen(false)
              }}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Estado de autenticación TikTok / acciones derecha */}
        <div className="flex items-center gap-3">
          <TikTokAuth />
          {/* Menú móvil */}
          <button
            className="md:hidden p-2 text-gray-600 hover:text-gray-900 transition"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menú desplegable móvil */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white">
          <div className="px-4 py-2 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  onTabChange(tab.key)
                  setMenuOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition ${
                  activeTab === tab.key
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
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
