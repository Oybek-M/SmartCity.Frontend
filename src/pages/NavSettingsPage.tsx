import {
  LayoutDashboard,
  Building2,
  DoorOpen,
  Activity,
  Bell,
  Landmark,
  Users,
  Archive,
  Eye,
  EyeOff,
  RotateCcw,
  Settings2,
  MapPin,
} from 'lucide-react'
import { useNavConfigStore } from '../store/navConfig'

const ALL_ITEMS = [
  { key: 'dashboard',     label: 'Dashboard',         icon: LayoutDashboard, canHide: false, note: "Har doim ko'rinadi" },
  { key: 'map',           label: 'Xarita',            icon: MapPin },
  { key: 'organizations', label: 'Tashkilotlar',      icon: Landmark },
  { key: 'buildings',     label: 'Binolar',           icon: Building2 },
  { key: 'rooms',         label: 'Xonalar',           icon: DoorOpen },
  { key: 'sensors',       label: 'Sensorlar',         icon: Activity },
  { key: 'alerts',        label: 'Ogohlantirishlar',  icon: Bell },
  { key: 'users',         label: 'Foydalanuvchilar',  icon: Users,   note: "Faqat admin ko'radi" },
  { key: 'archive',       label: 'Arxiv',             icon: Archive, note: "Faqat admin ko'radi" },
]

export default function NavSettingsPage() {
  const { hidden, setHidden, resetAll } = useNavConfigStore()

  return (
    <div className="p-6 max-w-2xl">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center gap-3 shadow-sm">
        <div className="w-10 h-10 rounded-[11px] bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center flex-shrink-0">
          <Settings2 size={20} strokeWidth={1.8} className="text-slate-600 dark:text-slate-300" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Nav boshqaruvi</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Chap paneldagi bo'limlarni yashirish yoki ko'rsatish imkoniyati
          </p>
        </div>
      </div>

      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl overflow-hidden shadow-sm">
        {ALL_ITEMS.map(({ key, label, icon: Icon, canHide = true, note }, idx) => {
          const isHidden = hidden[key] ?? false
          return (
            <div
              key={key}
              className={`flex items-center gap-4 px-5 py-4 ${
                idx < ALL_ITEMS.length - 1 ? 'border-b border-white/60 dark:border-slate-600/30' : ''
              } ${isHidden ? 'opacity-50' : ''}`}
            >
              <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                <Icon size={16} className="text-slate-600 dark:text-slate-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{label}</p>
                {note && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{note}</p>}
              </div>
              {canHide ? (
                <button
                  onClick={() => setHidden(key, !isHidden)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isHidden
                      ? 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                      : 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'
                  }`}
                >
                  {isHidden ? (
                    <><EyeOff size={13} /> Yashirilgan</>
                  ) : (
                    <><Eye size={13} /> Ko'rinadi</>
                  )}
                </button>
              ) : (
                <span className="text-xs text-slate-300 dark:text-slate-500 px-3 py-1.5">O'zgartirib bo'lmaydi</span>
              )}
            </div>
          )
        })}
      </div>

      <button
        onClick={resetAll}
        className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
      >
        <RotateCcw size={14} /> Hammasini tiklash
      </button>
    </div>
  )
}
