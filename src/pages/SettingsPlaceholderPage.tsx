import { useParams } from 'react-router-dom'
import {
  SlidersHorizontal, MapPin, Briefcase, Navigation,
  Road, Send, Tag, History, Database,
} from 'lucide-react'

const SECTIONS: Record<string, {
  label: string
  desc: string
  Icon: React.ComponentType<{ size?: number; style?: React.CSSProperties; strokeWidth?: number }>
  color: string
  bg: string
}> = {
  mahalla: {
    label: 'Mahalla',
    desc: 'Mahallalar ro\'yxati va joylashuv ma\'lumotlarini boshqarish',
    Icon: MapPin,
    color: '#0891b2',
    bg: '#cffafe',
  },
  lavozimlar: {
    label: 'Lavozimlar',
    desc: 'Xodimlar lavozimlarini va ierarxiyani sozlash',
    Icon: Briefcase,
    color: '#7c3aed',
    bg: '#ede9fe',
  },
  streets: {
    label: "Ko'chalar",
    desc: "Ko'chalar katalogi va manzil ma'lumotlari",
    Icon: Navigation,
    color: '#059669',
    bg: '#d1fae5',
  },
  'road-types': {
    label: "Yo'l qoplamalari",
    desc: "Yo'l qoplama turlari va texnik xarakteristikalari",
    Icon: Road,
    color: '#d97706',
    bg: '#fef3c7',
  },
  telegram: {
    label: 'Telegram bot',
    desc: 'Telegram bot token, kanal va bildirishnoma sozlamalari',
    Icon: Send,
    color: '#2563eb',
    bg: '#dbeafe',
  },
  categories: {
    label: 'Hudud toifalari',
    desc: 'Hudud va obyekt toifalarini sozlash',
    Icon: Tag,
    color: '#dc2626',
    bg: '#fee2e2',
  },
  history: {
    label: "O'zgarishlar tarixi",
    desc: "Tizimda amalga oshirilgan barcha o'zgarishlar jurnali",
    Icon: History,
    color: '#64748b',
    bg: '#f1f5f9',
  },
  storage: {
    label: "Ma'lumotlar hajmi",
    desc: "Bazadagi ma'lumotlar hajmi va arxivlash sozlamalari",
    Icon: Database,
    color: '#0f766e',
    bg: '#ccfbf1',
  },
}

export default function SettingsPlaceholderPage() {
  const { section } = useParams<{ section: string }>()
  const info = section ? SECTIONS[section] : undefined

  const Icon = info?.Icon ?? SlidersHorizontal
  const label = info?.label ?? 'Sozlamalar'
  const desc = info?.desc ?? 'Tizim sozlamalari moduli'
  const color = info?.color ?? '#64748b'
  const bg = info?.bg ?? '#f1f5f9'

  return (
    <div className="p-6">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center gap-4 shadow-sm">
        <div className="p-2.5 rounded-xl" style={{ background: bg }}>
          <Icon size={22} style={{ color }} strokeWidth={1.8} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            {label}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {desc}
          </p>
        </div>
      </div>

      {/* Coming soon */}
      <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-sm flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: bg }}>
          <Icon size={28} style={{ color }} strokeWidth={1.5} />
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-1">Tez kunda</p>
          <p className="text-sm text-slate-400 dark:text-slate-500 max-w-xs">
            {label} moduli hozirda ishlab chiqilmoqda
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/50">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          Ishlab chiqilmoqda
        </div>
      </div>
    </div>
  )
}
