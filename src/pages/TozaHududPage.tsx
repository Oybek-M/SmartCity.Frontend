import { useState } from 'react'
import {
  Trash2, Bot, Camera, Users, AlertTriangle,
  CheckCircle2, Clock, Filter, Mic, BarChart2, ChevronRight, MapPin,
  Truck, Wifi, WifiOff, CalendarDays, User, Phone, Route, PlayCircle,
  Flame, Wind, Eye, EyeOff, Activity,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import ModuleMap from '../components/ModuleMap'
import { useWialon } from '../hooks/useWialon'
import type { WialonVehicle } from '../types/wialon'

// ── Static demo data ─────────────────────────────────────────────────────────
const ZONES = [
  { id: 1, nom: "Navro'z MFY",       holat: 'tozalangan',   ball: 94, maydoni: '2.4 km²', oxirgi: '06:30', mashina: 3, muammo: false, coords: [40.7720, 72.3450] as [number, number] },
  { id: 2, nom: 'Mustaqillik tumani', holat: 'tozalanmagan', ball: 42, maydoni: '3.1 km²', oxirgi: '05:10', mashina: 1, muammo: true,  coords: [40.7660, 72.3500] as [number, number] },
  { id: 3, nom: 'Yoshlik mahallasi',  holat: 'shubhali',     ball: 67, maydoni: '1.8 km²', oxirgi: '07:05', mashina: 2, muammo: true,  coords: [40.7720, 72.3650] as [number, number] },
  { id: 4, nom: 'Bobur tumani',       holat: 'tozalangan',   ball: 88, maydoni: '4.2 km²', oxirgi: '06:50', mashina: 4, muammo: false, coords: [40.7680, 72.3700] as [number, number] },
  { id: 5, nom: 'Bahor MFY',          holat: 'tozalangan',   ball: 97, maydoni: '1.2 km²', oxirgi: '07:20', mashina: 2, muammo: false, coords: [40.7700, 72.3550] as [number, number] },
  { id: 6, nom: "Temiryo'l tumani",   holat: 'tozalanmagan', ball: 31, maydoni: '2.9 km²', oxirgi: '04:45', mashina: 1, muammo: true,  coords: [40.7700, 72.3480] as [number, number] },
]

const WEEK_CHART = [72, 81, 68, 90, 84, 77, 86]
const WEEK_DAYS  = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']

const LOGS = [
  { vaqt: '07:22', zona: 'Bahor MFY',       xabar: 'Tozalash yakunlandi', tur: 'ok'   },
  { vaqt: '07:05', zona: 'Yoshlik mah.',     xabar: "Chiqindi qutisi to'ldi", tur: 'warn' },
  { vaqt: '06:50', zona: 'Bobur tumani',     xabar: 'Mashina qaytdi',      tur: 'ok'   },
  { vaqt: '06:30', zona: "Navro'z MFY",     xabar: 'Tozalash boshlandi',  tur: 'info' },
  { vaqt: '05:10', zona: 'Mustaqillik',      xabar: 'Kechikish aniqlandi', tur: 'warn' },
  { vaqt: '04:45', zona: "Temiryo'l",        xabar: 'Mashina xabar bermadi', tur: 'err' },
]

const AI_QA = [
  { q: 'Eng iflos zona?', a: "Temiryo'l tumani (31 ball) — mashina 4:45 dan beri aloqa qilmagan. Darhol tekshiruv kerak." },
  { q: 'Bugungi natija?', a: "96 zona dan 81 tasi tozalangan (84%). Ertaga 06:00 da 3 zonaga qo'shimcha mashina jo'natiladi." },
]

// ── Jadval ma'lumotlari ───────────────────────────────────────────────────────
const TRUCKS = [
  { id: 1, nom: 'TK-01', haydovchi: 'Karimov A.', tel: '+998 90 123 45 67', tur: 'Yig\'uvchi',  holat: 'faol' },
  { id: 2, nom: 'TK-02', haydovchi: 'Rahimov B.', tel: '+998 90 234 56 78', tur: 'Yuvuvchi',   holat: 'faol' },
  { id: 3, nom: 'TK-03', haydovchi: "Usmonov G'.", tel: '+998 90 345 67 89', tur: 'Yig\'uvchi', holat: 'faol' },
  { id: 4, nom: 'TK-04', haydovchi: 'Toshmatov S.',tel: '+998 90 456 78 90', tur: 'Kompressor', holat: "ta'mirda" },
  { id: 5, nom: 'TK-05', haydovchi: 'Xolmatov J.', tel: '+998 90 567 89 01', tur: 'Yig\'uvchi', holat: 'faol' },
  { id: 6, nom: 'TK-06', haydovchi: 'Mirzayev O.', tel: '+998 90 678 90 12', tur: 'Yuvuvchi',   holat: 'standby' },
]

const WEEK_DAYS_FULL = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']

type ScheduleHolat = 'bajarildi' | 'jarayonda' | 'rejalashtirildi' | 'kechikdi' | 'bekor'

interface ScheduleEntry {
  id: number
  mashinaId: number
  zona: string
  kun: number  // 0=Du ... 6=Ya
  boshlanish: string
  tugash: string
  holat: ScheduleHolat
  masofa: string
  izoh?: string
}

const SCHEDULE: ScheduleEntry[] = [
  // TK-01
  { id: 1,  mashinaId: 1, zona: "Navro'z MFY",       kun: 0, boshlanish: '05:30', tugash: '07:30', holat: 'bajarildi',      masofa: '8.2 km' },
  { id: 2,  mashinaId: 1, zona: 'Bahor MFY',          kun: 0, boshlanish: '07:45', tugash: '09:00', holat: 'bajarildi',      masofa: '4.1 km' },
  { id: 3,  mashinaId: 1, zona: 'Mustaqillik tumani', kun: 1, boshlanish: '05:30', tugash: '08:00', holat: 'rejalashtirildi', masofa: '12.3 km' },
  { id: 4,  mashinaId: 1, zona: "Navro'z MFY",       kun: 2, boshlanish: '05:30', tugash: '07:30', holat: 'rejalashtirildi', masofa: '8.2 km' },
  { id: 5,  mashinaId: 1, zona: 'Bobur tumani',       kun: 3, boshlanish: '06:00', tugash: '08:30', holat: 'rejalashtirildi', masofa: '14.5 km' },
  { id: 6,  mashinaId: 1, zona: 'Bahor MFY',          kun: 4, boshlanish: '05:30', tugash: '07:30', holat: 'rejalashtirildi', masofa: '4.1 km' },
  { id: 7,  mashinaId: 1, zona: "Navro'z MFY",       kun: 5, boshlanish: '07:00', tugash: '09:00', holat: 'rejalashtirildi', masofa: '8.2 km' },
  // TK-02
  { id: 8,  mashinaId: 2, zona: 'Yoshlik mahallasi', kun: 0, boshlanish: '06:00', tugash: '07:30', holat: 'bajarildi',      masofa: '6.4 km' },
  { id: 9,  mashinaId: 2, zona: "Temiryo'l tumani",  kun: 0, boshlanish: '07:45', tugash: '09:30', holat: 'jarayonda',      masofa: '9.7 km', izoh: 'Kechikmoqda 15 daqiqa' },
  { id: 10, mashinaId: 2, zona: 'Yoshlik mahallasi', kun: 1, boshlanish: '06:00', tugash: '07:30', holat: 'rejalashtirildi', masofa: '6.4 km' },
  { id: 11, mashinaId: 2, zona: "Temiryo'l tumani",  kun: 2, boshlanish: '06:00', tugash: '08:00', holat: 'rejalashtirildi', masofa: '9.7 km' },
  { id: 12, mashinaId: 2, zona: 'Mustaqillik tumani',kun: 3, boshlanish: '06:30', tugash: '09:00', holat: 'rejalashtirildi', masofa: '12.3 km' },
  { id: 13, mashinaId: 2, zona: 'Yoshlik mahallasi', kun: 5, boshlanish: '08:00', tugash: '10:00', holat: 'rejalashtirildi', masofa: '6.4 km' },
  // TK-03
  { id: 14, mashinaId: 3, zona: 'Bobur tumani',       kun: 0, boshlanish: '05:00', tugash: '07:30', holat: 'bajarildi',      masofa: '14.5 km' },
  { id: 15, mashinaId: 3, zona: 'Mustaqillik tumani', kun: 0, boshlanish: '07:45', tugash: '09:15', holat: 'kechikdi',        masofa: '12.3 km', izoh: 'Mashina nozik — 2 soat kechikish' },
  { id: 16, mashinaId: 3, zona: 'Bobur tumani',        kun: 2, boshlanish: '05:00', tugash: '07:30', holat: 'rejalashtirildi', masofa: '14.5 km' },
  { id: 17, mashinaId: 3, zona: "Navro'z MFY",        kun: 4, boshlanish: '05:30', tugash: '07:00', holat: 'rejalashtirildi', masofa: '8.2 km' },
  { id: 18, mashinaId: 3, zona: 'Bahor MFY',           kun: 6, boshlanish: '08:00', tugash: '10:00', holat: 'rejalashtirildi', masofa: '4.1 km' },
  // TK-04 (ta'mirda)
  { id: 19, mashinaId: 4, zona: '—',                   kun: 0, boshlanish: '—',     tugash: '—',     holat: 'bekor',           masofa: '0 km', izoh: "Ta'mirlash ishlari" },
  { id: 20, mashinaId: 4, zona: '—',                   kun: 1, boshlanish: '—',     tugash: '—',     holat: 'bekor',           masofa: '0 km', izoh: "Ta'mirlash ishlari" },
  // TK-05
  { id: 21, mashinaId: 5, zona: 'Bahor MFY',           kun: 0, boshlanish: '06:30', tugash: '08:00', holat: 'bajarildi',       masofa: '4.1 km' },
  { id: 22, mashinaId: 5, zona: "Temiryo'l tumani",    kun: 0, boshlanish: '08:15', tugash: '10:00', holat: 'jarayonda',       masofa: '9.7 km' },
  { id: 23, mashinaId: 5, zona: 'Bobur tumani',         kun: 1, boshlanish: '05:00', tugash: '07:30', holat: 'rejalashtirildi', masofa: '14.5 km' },
  { id: 24, mashinaId: 5, zona: 'Yoshlik mahallasi',   kun: 3, boshlanish: '06:00', tugash: '08:00', holat: 'rejalashtirildi', masofa: '6.4 km' },
  { id: 25, mashinaId: 5, zona: 'Bahor MFY',           kun: 5, boshlanish: '07:00', tugash: '08:30', holat: 'rejalashtirildi', masofa: '4.1 km' },
  // TK-06
  { id: 26, mashinaId: 6, zona: 'Mustaqillik tumani',  kun: 2, boshlanish: '06:00', tugash: '08:30', holat: 'rejalashtirildi', masofa: '12.3 km' },
  { id: 27, mashinaId: 6, zona: "Navro'z MFY",         kun: 4, boshlanish: '06:00', tugash: '07:30', holat: 'rejalashtirildi', masofa: '8.2 km' },
  { id: 28, mashinaId: 6, zona: 'Yoshlik mahallasi',   kun: 6, boshlanish: '07:00', tugash: '09:00', holat: 'rejalashtirildi', masofa: '6.4 km' },
]

const JADVAL_HOLAT: Record<ScheduleHolat, { label: string; bg: string; text: string; dot: string }> = {
  bajarildi:      { label: 'Bajarildi',        bg: '#dcfce7', text: '#15803d', dot: '#22c55e' },
  jarayonda:      { label: 'Jarayonda',         bg: '#dbeafe', text: '#1d4ed8', dot: '#3b82f6' },
  rejalashtirildi:{ label: 'Rejalashtirildi',  bg: '#f1f5f9', text: '#475569', dot: '#94a3b8' },
  kechikdi:       { label: 'Kechikdi',          bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444' },
  bekor:          { label: 'Bekor',             bg: '#fafafa', text: '#6b7280', dot: '#d1d5db' },
}

const TRUCK_HOLAT_CFG: Record<string, { color: string; label: string }> = {
  faol:     { color: '#22c55e', label: 'Faol' },
  "ta'mirda": { color: '#ef4444', label: "Ta'mirda" },
  standby:  { color: '#f59e0b', label: 'Standby' },
}

const HOLAT_CLR: Record<string, { dot: string; bg: string; text: string }> = {
  tozalangan:   { dot: '#22c55e', bg: '#f0fdf4', text: 'Tozalangan'   },
  tozalanmagan: { dot: '#ef4444', bg: '#fef2f2', text: 'Tozalanmagan' },
  shubhali:     { dot: '#f59e0b', bg: '#fffbeb', text: 'Shubhali'     },
}

const STATUS_CFG = {
  moving:  { label: 'Harakatda',  color: '#22c55e', dot: '#22c55e' },
  stopped: { label: "To'xtagan", color: '#f59e0b', dot: '#f59e0b' },
  offline: { label: "Aloqa yo'q", color: '#ef4444', dot: '#6b7280' },
} as const

// ── Kamera & Gaz static demo data ────────────────────────────────────────────
type GasHolat = 'normal' | 'ehtiyot' | 'yuqori' | 'kritik'

const GAS_CFG: Record<GasHolat, { label: string; color: string; bg: string }> = {
  normal:  { label: 'Normal',    color: '#22c55e', bg: '#dcfce7' },
  ehtiyot: { label: 'Ehtiyot',   color: '#f59e0b', bg: '#fffbeb' },
  yuqori:  { label: 'Yuqori',    color: '#f97316', bg: '#fff7ed' },
  kritik:  { label: 'Kritik!',   color: '#ef4444', bg: '#fef2f2' },
}

const GAS_SENSORS = [
  { id: 1, zona: "Navro'z MFY",       ppm: 312,  holat: 'normal'  as GasHolat, sensor: 'Gas-01', yangilangan: '07:25' },
  { id: 2, zona: 'Mustaqillik tumani', ppm: 1680, holat: 'kritik'  as GasHolat, sensor: 'Gas-02', yangilangan: '07:18' },
  { id: 3, zona: 'Yoshlik mahallasi',  ppm: 654,  holat: 'ehtiyot' as GasHolat, sensor: 'Gas-03', yangilangan: '07:22' },
  { id: 4, zona: 'Bobur tumani',       ppm: 241,  holat: 'normal'  as GasHolat, sensor: 'Gas-04', yangilangan: '07:20' },
  { id: 5, zona: 'Bahor MFY',          ppm: 188,  holat: 'normal'  as GasHolat, sensor: 'Gas-05', yangilangan: '07:24' },
  { id: 6, zona: "Temiryo'l tumani",   ppm: 920,  holat: 'yuqori'  as GasHolat, sensor: 'Gas-06', yangilangan: '07:10' },
]

const CAMERA_FEEDS = [
  { id: 1, zona: "Navro'z MFY",       holat: 'aktiv'   as 'aktiv' | 'offline', nuqta: 'Kirish' },
  { id: 2, zona: 'Mustaqillik tumani', holat: 'offline' as 'aktiv' | 'offline', nuqta: 'Markaz' },
  { id: 3, zona: 'Yoshlik mahallasi',  holat: 'aktiv'   as 'aktiv' | 'offline', nuqta: 'Konteyner' },
  { id: 4, zona: 'Bobur tumani',       holat: 'aktiv'   as 'aktiv' | 'offline', nuqta: 'Chiqish' },
  { id: 5, zona: 'Bahor MFY',          holat: 'offline' as 'aktiv' | 'offline', nuqta: 'Markaz' },
  { id: 6, zona: "Temiryo'l tumani",   holat: 'aktiv'   as 'aktiv' | 'offline', nuqta: 'Kirish' },
]

// Haftalik gaz darajasi (ppm) — oxirgi 7 kun
const GAS_WEEKLY: Record<number, number[]> = {
  1: [280, 310, 295, 330, 312, 290, 312],
  2: [820, 1100, 950, 1400, 1550, 1620, 1680],
  3: [420, 510, 480, 590, 654, 600, 654],
  4: [200, 220, 210, 235, 240, 245, 241],
  5: [150, 170, 160, 180, 190, 185, 188],
  6: [540, 680, 750, 820, 880, 900, 920],
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function TozaHududPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  // Zones tab state
  const [selectedId, setSelectedId]   = useState<number | null>(null)
  const [activeLayer, setActiveLayer] = useState('tozalik')
  const [aiInput, setAiInput]         = useState('')
  const [aiChat, setAiChat]           = useState<{ q: string; a: string }[]>(AI_QA)
  const [filterHolat, setFilterHolat] = useState('barchasi')

  // Tab system
  const [activeTab, setActiveTab] = useState<'zones' | 'vehicles' | 'jadval' | 'kamera'>('zones')

  // Vehicles tab state
  const [vehicleFilter, setVehicleFilter]       = useState<'all' | 'moving' | 'stopped' | 'offline'>('all')
  const [vehicleSearch, setVehicleSearch]       = useState('')
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null)

  // Wialon real-time data
  const { vehicles, connected, error } = useWialon()

  const markers = ZONES.map(z => ({
    id: z.id,
    coords: z.coords,
    color: HOLAT_CLR[z.holat].dot,
    label: z.nom,
    balloonContent: `${z.nom} — Ball: ${z.ball}`,
  }))

  const card    = dark ? 'bg-slate-800/80 border-slate-600/40' : 'bg-white/90 border-white/60'
  const txt     = dark ? 'text-slate-100' : 'text-slate-800'
  const sub     = dark ? 'text-slate-400' : 'text-slate-500'
  const divider = dark ? 'border-slate-700/60' : 'border-slate-200/70'

  const selectedZone = ZONES.find(z => z.id === selectedId) ?? null

  const filteredZones = filterHolat === 'barchasi'
    ? ZONES
    : ZONES.filter(z => z.holat === filterHolat)

  function sendAi() {
    if (!aiInput.trim()) return
    setAiChat(c => [...c, { q: aiInput, a: 'Tahlil qilinmoqda... Demo rejimida javob mavjud emas.' }])
    setAiInput('')
  }

  const LAYERS = [
    { key: 'tozalik',  label: 'Tozalik darajasi', color: '#22c55e' },
    { key: 'chiqindi', label: 'Chiqindi qutilari', color: '#f59e0b' },
    { key: 'mashina',  label: 'Tozalash mashinalari', color: '#3b82f6' },
    { key: 'kamera',   label: 'Kuzatuv kameralari', color: '#8b5cf6' },
    { key: 'shikoyat', label: 'Fuqaro shikoyatlari', color: '#ef4444' },
    { key: 'jadval',   label: 'Tozalash jadvali', color: '#06b6d4' },
  ]

  const maxChart = Math.max(...WEEK_CHART)

  return (
    <div className={`flex flex-col h-full overflow-hidden ${dark ? 'bg-slate-900/60' : 'bg-slate-50/80'}`}>

      {/* ── Top filter bar ── */}
      <div className={`mx-4 mt-4 mb-2 backdrop-blur-md border rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-sm ${card}`}>
        <div className="flex items-center gap-1.5 mr-2">
          <Trash2 size={16} className="text-green-600" />
          <span className={`font-semibold text-sm ${txt}`}>Toza hudud</span>
        </div>
        <div className={`w-px h-5 ${dark ? 'bg-slate-600' : 'bg-slate-200'}`} />

        {[
          { label: 'Viloyat', val: 'Andijon' },
          { label: 'Tuman', val: 'Barchasi' },
          { label: 'Sana', val: 'Bugun' },
        ].map(f => (
          <select key={f.label}
            className={`text-xs rounded-lg px-2 py-1 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-200 text-slate-700'} focus:outline-none`}
          >
            <option>{f.label}: {f.val}</option>
          </select>
        ))}

        <div className="flex items-center gap-1 ml-auto">
          {/* Tab switcher */}
          <div className="flex items-center gap-1 mr-2">
            <button
              onClick={() => setActiveTab('zones')}
              className="text-xs px-3 py-1 rounded-lg font-semibold transition-all"
              style={{
                background: activeTab === 'zones'
                  ? '#16a34a'
                  : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: activeTab === 'zones' ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}
            >
              Zonalar
            </button>
            <button
              onClick={() => setActiveTab('vehicles')}
              className="text-xs px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1"
              style={{
                background: activeTab === 'vehicles'
                  ? '#2563eb'
                  : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: activeTab === 'vehicles' ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}
            >
              <Truck size={11} /> Mashinalar
              {vehicles.length > 0 && (
                <span className="text-xs px-1 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.25)', fontSize: 9 }}>
                  {vehicles.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('jadval')}
              className="text-xs px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1"
              style={{
                background: activeTab === 'jadval'
                  ? '#7c3aed'
                  : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: activeTab === 'jadval' ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}
            >
              <CalendarDays size={11} /> Jadval
            </button>
            <button
              onClick={() => setActiveTab('kamera')}
              className="text-xs px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1"
              style={{
                background: activeTab === 'kamera'
                  ? '#b45309'
                  : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: activeTab === 'kamera' ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}
            >
              <Camera size={11} /> Kamera & Gaz
            </button>
          </div>

          {/* Zones filter (only in zones tab) */}
          {activeTab === 'zones' && (
            <>
              {['barchasi', 'tozalangan', 'tozalanmagan', 'shubhali'].map(h => (
                <button key={h}
                  onClick={() => setFilterHolat(h)}
                  className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
                  style={{
                    background: filterHolat === h
                      ? (h === 'barchasi' ? '#16a34a' : HOLAT_CLR[h]?.dot ?? '#16a34a')
                      : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                    color: filterHolat === h ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
                  }}
                >
                  {h === 'barchasi' ? 'Barchasi' : h === 'tozalangan' ? '🟢 Tozalangan' : h === 'tozalanmagan' ? '🔴 Tozalanmagan' : '🟡 Shubhali'}
                </button>
              ))}
              <button className="text-xs px-2.5 py-1 rounded-lg font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1"
                style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }}>
                <Filter size={12} /> Filtr
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Body — tab conditional rendering ── */}
      {activeTab === 'jadval' ? (
        <JadvalTab dark={dark} card={card} txt={txt} sub={sub} divider={divider} />
      ) : activeTab === 'kamera' ? (
        <KameraGazTab dark={dark} card={card} txt={txt} sub={sub} divider={divider} />
      ) : activeTab === 'zones' ? (

        /* ═══════════════════════════════════════════════════════════
           ZONALAR TAB — mavjud UI to'liq o'zgarishsiz
           ═══════════════════════════════════════════════════════════ */
        <div className="flex flex-1 gap-3 px-4 pb-4 min-h-0 overflow-auto">

          {/* ═══ LEFT PANEL ═══ */}
          <div className="w-64 flex-shrink-0 flex flex-col gap-3">

            {/* KPI cards */}
            {[
              { label: 'Jami zonalar', val: '124',  icon: MapPin,        color: '#16a34a', bg: dark ? 'rgba(22,163,74,0.15)'  : '#dcfce7' },
              { label: 'Tozalangan',   val: '96',   icon: CheckCircle2,  color: '#22c55e', bg: dark ? 'rgba(34,197,94,0.12)'  : '#f0fdf4' },
              { label: 'Tozalanmagan', val: '18',   icon: AlertTriangle, color: '#ef4444', bg: dark ? 'rgba(239,68,68,0.15)'  : '#fef2f2' },
              { label: 'Shubhali',     val: '11',   icon: Clock,         color: '#f59e0b', bg: dark ? 'rgba(245,158,11,0.15)' : '#fffbeb' },
            ].map(k => (
              <div key={k.label} className={`backdrop-blur-md border rounded-xl px-3 py-2.5 shadow-sm ${card}`}>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: k.bg }}>
                    <k.icon size={16} style={{ color: k.color }} />
                  </div>
                  <div>
                    <div className="text-xl font-bold leading-none" style={{ color: k.color }}>{k.val}</div>
                    <div className={`text-xs mt-0.5 ${sub}`}>{k.label}</div>
                  </div>
                </div>
              </div>
            ))}

            {/* Muammoli zonalar */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm flex-1 ${card}`}>
              <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
                <AlertTriangle size={12} className="text-red-500" /> Muammoli zonalar
              </div>
              <div className="flex flex-col gap-1.5">
                {ZONES.filter(z => z.muammo).map(z => (
                  <button key={z.id}
                    onClick={() => setSelectedId(z.id === selectedId ? null : z.id)}
                    className={`flex items-center gap-2 text-left p-2 rounded-lg transition-all ${
                      selectedId === z.id
                        ? 'bg-green-500/15 ring-1 ring-green-500/40'
                        : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                    }`}
                  >
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: HOLAT_CLR[z.holat].dot }} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-semibold truncate ${txt}`}>{z.nom}</div>
                      <div className={`text-xs ${sub}`}>Ball: {z.ball}</div>
                    </div>
                    <ChevronRight size={12} className="text-slate-400 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ═══ CENTER PANEL ═══ */}
          <div className="flex-1 min-w-0 flex flex-col gap-3">

            {/* Layer toggles */}
            <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex flex-wrap gap-1.5 ${card}`}>
              {LAYERS.map(l => (
                <button key={l.key}
                  onClick={() => setActiveLayer(l.key)}
                  className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
                  style={{
                    background: activeLayer === l.key ? l.color : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                    color: activeLayer === l.key ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
                  }}
                >
                  {l.label}
                </button>
              ))}
            </div>

            {/* Map */}
            <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-shrink-0 relative ${card}`}
              style={{ height: 230 }}>
              <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />

              {/* Legend */}
              <div className="absolute bottom-2 left-2 flex gap-2 pointer-events-none" style={{ zIndex: 10 }}>
                {Object.entries(HOLAT_CLR).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-1 px-1.5 py-0.5 rounded"
                    style={{ background: dark ? 'rgba(15,23,42,0.8)' : 'rgba(255,255,255,0.9)', fontSize: 9.5 }}>
                    <div className="w-2 h-2 rounded-full" style={{ background: v.dot }} />
                    <span style={{ color: dark ? '#cbd5e1' : '#475569' }}>{v.text}</span>
                  </div>
                ))}
              </div>

              {/* Selected zone popup */}
              {selectedId && (() => {
                const z = ZONES.find(x => x.id === selectedId)
                if (!z) return null
                const cfg = HOLAT_CLR[z.holat]
                return (
                  <div className="absolute top-2 right-2 pointer-events-none" style={{ zIndex: 10 }}>
                    <div style={{
                      background: dark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)',
                      border: `1px solid ${cfg.dot}55`,
                      borderRadius: 10, padding: '8px 12px', minWidth: 140,
                      boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b', marginBottom: 4 }}>
                        {z.nom}
                      </div>
                      <div style={{ fontSize: 10, color: cfg.dot, fontWeight: 600, marginBottom: 2 }}>
                        {cfg.text} · Ball: {z.ball}
                      </div>
                      <div style={{ fontSize: 10, color: dark ? '#94a3b8' : '#64748b' }}>
                        Mashina: {z.mashina} · Maydon: {z.maydoni}
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Footer stats */}
            <div className="grid grid-cols-4 gap-2 flex-shrink-0">
              {[
                { label: 'Fuqaro', val: '1 240', icon: Users,  color: '#16a34a' },
                { label: 'Mashina', val: '14',   icon: Trash2, color: '#3b82f6' },
                { label: 'Kamera', val: '87',    icon: Camera, color: '#8b5cf6' },
                { label: 'Shikoyat', val: '11',  icon: AlertTriangle, color: '#ef4444' },
              ].map(s => (
                <div key={s.label} className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
                  <s.icon size={14} style={{ color: s.color }} />
                  <div>
                    <div className={`text-sm font-bold ${txt}`}>{s.val}</div>
                    <div className={`text-xs ${sub}`}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Zones table */}
            <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden ${card}`}>
              <div className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
                <Trash2 size={13} className="text-green-600" /> Zonalar ro'yxati
              </div>
              <div className="overflow-auto" style={{ maxHeight: 140 }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b ${divider}`}>
                      {['Zona', 'Holat', 'Ball', 'Maydoni', 'Oxirgi', 'Mashina'].map(h => (
                        <th key={h} className={`px-3 py-1.5 text-left font-semibold ${sub}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredZones.map(z => (
                      <tr key={z.id}
                        onClick={() => setSelectedId(z.id === selectedId ? null : z.id)}
                        className={`border-b cursor-pointer transition-colors ${divider} ${
                          selectedId === z.id
                            ? 'bg-green-500/10'
                            : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                        }`}>
                        <td className={`px-3 py-2 font-medium ${txt}`}>{z.nom}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: HOLAT_CLR[z.holat].bg, color: HOLAT_CLR[z.holat].dot }}>
                            {HOLAT_CLR[z.holat].text}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <div className="w-12 h-1.5 rounded-full overflow-hidden"
                              style={{ background: dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                              <div className="h-full rounded-full"
                                style={{ width: `${z.ball}%`, background: z.ball > 80 ? '#22c55e' : z.ball > 50 ? '#f59e0b' : '#ef4444' }} />
                            </div>
                            <span className={`font-semibold ${txt}`}>{z.ball}</span>
                          </div>
                        </td>
                        <td className={`px-3 py-2 ${sub}`}>{z.maydoni}</td>
                        <td className={`px-3 py-2 ${sub}`}>{z.oxirgi}</td>
                        <td className={`px-3 py-2 ${sub}`}>{z.mashina}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 7-kun chart + logs row */}
            <div className="grid grid-cols-2 gap-3">
              <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
                <div className={`text-xs font-semibold mb-3 flex items-center gap-1.5 ${txt}`}>
                  <BarChart2 size={12} className="text-green-600" /> 7 kunlik tozalik
                </div>
                <div className="flex items-end gap-1.5 h-20">
                  {WEEK_CHART.map((v, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                      <div className="w-full rounded-t-sm transition-all"
                        style={{
                          height: `${(v / maxChart) * 60}px`,
                          background: i === 6 ? '#16a34a' : (dark ? 'rgba(34,197,94,0.35)' : 'rgba(22,163,74,0.25)'),
                        }} />
                      <span style={{ fontSize: 8.5, color: dark ? '#64748b' : '#94a3b8' }}>{WEEK_DAYS[i]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm overflow-auto ${card}`} style={{ maxHeight: 160 }}>
                <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
                  <Clock size={12} className="text-green-600" /> Hodisalar
                </div>
                {LOGS.map((l, i) => (
                  <div key={i} className={`flex items-start gap-1.5 py-1 border-b last:border-0 ${divider}`}>
                    <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1"
                      style={{ background: l.tur === 'ok' ? '#22c55e' : l.tur === 'warn' ? '#f59e0b' : l.tur === 'err' ? '#ef4444' : '#3b82f6' }} />
                    <div>
                      <div className={`text-xs font-medium ${txt}`} style={{ fontSize: 10.5 }}>{l.zona}</div>
                      <div className={`${sub}`} style={{ fontSize: 10 }}>{l.xabar}</div>
                    </div>
                    <span className={`ml-auto flex-shrink-0 ${sub}`} style={{ fontSize: 9.5 }}>{l.vaqt}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected zone detail */}
            {selectedZone && (
              <div className={`backdrop-blur-md border rounded-xl p-4 shadow-sm ${card}`}
                style={{ borderColor: HOLAT_CLR[selectedZone.holat].dot + '66' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className={`text-sm font-bold ${txt}`}>{selectedZone.nom}</div>
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: HOLAT_CLR[selectedZone.holat].bg, color: HOLAT_CLR[selectedZone.holat].dot }}>
                    {HOLAT_CLR[selectedZone.holat].text}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['Ball', selectedZone.ball],
                    ['Maydon', selectedZone.maydoni],
                    ['Mashina', selectedZone.mashina],
                    ['Oxirgi', selectedZone.oxirgi],
                  ].map(([l, v]) => (
                    <div key={String(l)} className={`p-2 rounded-lg ${dark ? 'bg-white/5' : 'bg-slate-50'}`}>
                      <div className={`text-xs ${sub}`}>{l}</div>
                      <div className={`text-sm font-semibold ${txt}`}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ═══ RIGHT PANEL ═══ */}
          <div className="w-64 flex-shrink-0 flex flex-col gap-3">

            {/* AI assistant */}
            <div className="backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-1"
              style={{
                background: dark ? 'rgba(5,46,22,0.3)' : '#f0fdf4',
                borderColor: dark ? 'rgba(34,197,94,0.2)' : 'rgba(22,163,74,0.2)',
              }}>
              <div className="px-3 py-2.5 flex items-center gap-2 border-b"
                style={{ borderColor: dark ? 'rgba(34,197,94,0.15)' : 'rgba(22,163,74,0.15)' }}>
                <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                  style={{ background: dark ? 'rgba(34,197,94,0.2)' : 'rgba(22,163,74,0.12)' }}>
                  <Bot size={13} className="text-green-600" />
                </div>
                <span className={`text-xs font-semibold ${txt}`}>AI Tozalik yordamchisi</span>
                <span className="ml-auto text-xs px-1.5 py-0.5 rounded-full font-medium"
                  style={{ background: dark ? 'rgba(34,197,94,0.2)' : 'rgba(22,163,74,0.1)', color: '#16a34a' }}>
                  Faol
                </span>
              </div>

              <div className="flex flex-col gap-2 p-3 overflow-auto" style={{ maxHeight: 260 }}>
                {aiChat.map((qa, i) => (
                  <div key={i} className="flex flex-col gap-1">
                    <div className="self-end text-xs px-2.5 py-1.5 rounded-xl rounded-br-sm max-w-[90%]"
                      style={{ background: dark ? 'rgba(34,197,94,0.25)' : 'rgba(22,163,74,0.12)', color: dark ? '#86efac' : '#15803d' }}>
                      {qa.q}
                    </div>
                    <div className="self-start text-xs px-2.5 py-1.5 rounded-xl rounded-bl-sm max-w-[90%]"
                      style={{ background: dark ? 'rgba(15,23,42,0.6)' : 'rgba(255,255,255,0.8)', color: dark ? '#cbd5e1' : '#334155' }}>
                      {qa.a}
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-3 pb-3">
                <div className="flex gap-1.5 mb-2">
                  <input
                    value={aiInput}
                    onChange={e => setAiInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendAi()}
                    placeholder="Savol yozing..."
                    className="flex-1 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none"
                    style={{
                      background: dark ? 'rgba(15,23,42,0.6)' : 'rgba(255,255,255,0.8)',
                      border: `1px solid ${dark ? 'rgba(34,197,94,0.2)' : 'rgba(22,163,74,0.2)'}`,
                      color: dark ? '#e2e8f0' : '#1e293b',
                    }}
                  />
                  <button onClick={sendAi} className="p-1.5 rounded-lg" style={{ background: '#16a34a' }}>
                    <Mic size={12} color="#fff" />
                  </button>
                </div>
                <button onClick={sendAi} className="w-full text-xs py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5"
                  style={{ background: dark ? 'rgba(34,197,94,0.2)' : 'rgba(22,163,74,0.12)', color: '#16a34a' }}>
                  <BarChart2 size={12} /> Tahlil qilish
                </button>
              </div>

              <div className="px-3 pb-3">
                <div className={`text-xs font-semibold mb-1.5 ${sub}`}>Tez tavsiyalar</div>
                {[
                  "Temiryo'l — darhol tekshiruv",
                  "Mustaqillik — qo'shimcha mashina",
                  'Bahor MFY — namunaviy zona',
                ].map((t, i) => (
                  <button key={i} className="w-full text-left text-xs px-2 py-1.5 rounded-lg mb-1 flex items-center gap-2 transition-all hover:opacity-80"
                    style={{ background: dark ? 'rgba(34,197,94,0.1)' : 'rgba(22,163,74,0.07)', color: dark ? '#86efac' : '#15803d' }}>
                    <span className="text-green-500 flex-shrink-0">›</span> {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Layers panel */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
              <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
                <Filter size={11} className="text-green-600" /> Qatlamlar
              </div>
              {LAYERS.map(l => (
                <div key={l.key} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${divider}`}>
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-sm" style={{ background: l.color, opacity: activeLayer === l.key ? 1 : 0.3 }} />
                    <span className={`text-xs ${activeLayer === l.key ? txt : sub}`}>{l.label}</span>
                  </div>
                  <button onClick={() => setActiveLayer(l.key)}
                    className="w-7 h-4 rounded-full flex items-center transition-all"
                    style={{ background: activeLayer === l.key ? '#16a34a' : (dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'), paddingLeft: activeLayer === l.key ? 14 : 2 }}>
                    <div className="w-3 h-3 rounded-full bg-white shadow-sm" />
                  </button>
                </div>
              ))}
            </div>

            {/* Mashina holati */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
              <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
                <Trash2 size={11} className="text-green-600" /> Mashina holati
              </div>
              {[
                { label: 'Ishlayapti', val: '11', color: '#22c55e' },
                { label: 'Bazada', val: '3', color: '#3b82f6' },
                { label: "Ta'mirda", val: '2', color: '#f59e0b' },
                { label: "Aloqa yo'q", val: '1', color: '#ef4444' },
              ].map(s => (
                <div key={s.label} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${divider}`}>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                    <span className={`text-xs ${sub}`}>{s.label}</span>
                  </div>
                  <span className={`text-xs font-bold ${txt}`}>{s.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      ) : (

        /* ═══════════════════════════════════════════════════════════
           MASHINALAR TAB — Wialon real-time
           ═══════════════════════════════════════════════════════════ */
        <VehiclesTab
          vehicles={vehicles}
          connected={connected}
          error={error}
          vehicleFilter={vehicleFilter}
          setVehicleFilter={setVehicleFilter}
          vehicleSearch={vehicleSearch}
          setVehicleSearch={setVehicleSearch}
          selectedVehicleId={selectedVehicleId}
          setSelectedVehicleId={setSelectedVehicleId}
          dark={dark}
          card={card}
          txt={txt}
          sub={sub}
          divider={divider}
        />
      )}
    </div>
  )
}

// ── JadvalTab ─────────────────────────────────────────────────────────────────
function JadvalTab({
  dark, card, txt, sub, divider,
}: {
  dark: boolean; card: string; txt: string; sub: string; divider: string
}) {
  const [selectedMashina, setSelectedMashina] = useState<number | null>(null)
  const [selectedKun, setSelectedKun]         = useState<number>(0) // 0=Du

  const mashinaSchedule = (mashinaId: number, kun: number) =>
    SCHEDULE.filter(s => s.mashinaId === mashinaId && s.kun === kun)

  const todayAll = SCHEDULE.filter(s => s.kun === selectedKun)

  const selectedTruck = TRUCKS.find(t => t.id === selectedMashina) ?? null
  const selectedTruckSchedule = selectedMashina !== null
    ? SCHEDULE.filter(s => s.mashinaId === selectedMashina)
    : []

  const todayStats = {
    bajarildi: todayAll.filter(s => s.holat === 'bajarildi').length,
    jarayonda: todayAll.filter(s => s.holat === 'jarayonda').length,
    kechikdi:  todayAll.filter(s => s.holat === 'kechikdi').length,
    jami:      todayAll.filter(s => s.holat !== 'bekor').length,
  }

  return (
    <div className="flex flex-1 gap-3 px-4 pb-4 min-h-0 overflow-auto">

      {/* ═══ LEFT: Mashinalar ro'yxati ═══ */}
      <div className="w-56 flex-shrink-0 flex flex-col gap-3">

        {/* KPI */}
        {[
          { label: 'Jami mashina', val: TRUCKS.length, color: '#7c3aed' },
          { label: 'Faol', val: TRUCKS.filter(t => t.holat === 'faol').length, color: '#22c55e' },
          { label: "Ta'mirda", val: TRUCKS.filter(t => t.holat === "ta'mirda").length, color: '#ef4444' },
          { label: 'Standby', val: TRUCKS.filter(t => t.holat === 'standby').length, color: '#f59e0b' },
        ].map(k => (
          <div key={k.label} className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center justify-between ${card}`}>
            <span className={`text-xs ${sub}`}>{k.label}</span>
            <span className="text-lg font-bold" style={{ color: k.color }}>{k.val}</span>
          </div>
        ))}

        {/* Mashina list */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm flex-1 overflow-auto ${card}`}>
          <div className={`px-3 py-2 border-b text-xs font-semibold flex items-center gap-1.5 ${divider} ${txt}`}>
            <Truck size={12} className="text-violet-600" /> Mashinalar
          </div>
          <div className="flex flex-col divide-y" style={{ borderColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }}>
            {TRUCKS.map(t => {
              const cfg = TRUCK_HOLAT_CFG[t.holat] ?? { color: '#94a3b8', label: t.holat }
              const isSelected = t.id === selectedMashina
              const todayCount = mashinaSchedule(t.id, selectedKun).filter(s => s.holat !== 'bekor').length
              return (
                <button key={t.id}
                  onClick={() => setSelectedMashina(isSelected ? null : t.id)}
                  className="flex items-center gap-2 px-3 py-2.5 text-left transition-all"
                  style={{
                    background: isSelected
                      ? (dark ? 'rgba(124,58,237,0.15)' : 'rgba(124,58,237,0.08)')
                      : 'transparent',
                  }}
                >
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.color }} />
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-bold ${txt}`}>{t.nom}</div>
                    <div className={`text-xs truncate ${sub}`} style={{ fontSize: 10 }}>{t.haydovchi}</div>
                  </div>
                  {todayCount > 0 && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold flex-shrink-0"
                      style={{ background: '#7c3aed22', color: '#7c3aed', fontSize: 9 }}>
                      {todayCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ═══ CENTER: Jadval grid ═══ */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">

        {/* Kun tanlash */}
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
          <CalendarDays size={13} className="text-violet-600 flex-shrink-0" />
          <span className={`text-xs font-semibold mr-2 ${txt}`}>Kun:</span>
          <div className="flex gap-1 flex-wrap">
            {WEEK_DAYS_FULL.map((d, i) => (
              <button key={d} onClick={() => setSelectedKun(i)}
                className="text-xs px-2.5 py-1 rounded-lg font-semibold transition-all"
                style={{
                  background: selectedKun === i ? '#7c3aed' : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                  color: selectedKun === i ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
                }}>
                {d}
                {i === 0 && <span className="ml-1 text-xs" style={{ fontSize: 8, opacity: 0.8 }}>Bugun</span>}
              </button>
            ))}
          </div>

          {/* Kun statistikasi */}
          <div className="ml-auto flex items-center gap-3">
            {[
              { label: 'Bajarildi', val: todayStats.bajarildi, color: '#22c55e' },
              { label: 'Jarayonda', val: todayStats.jarayonda, color: '#3b82f6' },
              { label: 'Kechikdi',  val: todayStats.kechikdi,  color: '#ef4444' },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                <span className="text-xs font-semibold" style={{ color: s.color }}>{s.val}</span>
                <span className={`text-xs ${sub}`} style={{ fontSize: 10 }}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Jadval grid */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden ${card}`}>
          <div className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
            <Route size={13} className="text-violet-600" />
            {WEEK_DAYS_FULL[selectedKun]} kuni — tozalash jadvali
          </div>
          <div className="overflow-auto" style={{ maxHeight: 320 }}>
            <table className="w-full text-xs">
              <thead>
                <tr className={`border-b ${divider}`} style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
                  {['Mashina', 'Haydovchi', 'Zona', 'Boshlanish', 'Tugash', 'Masofa', 'Holat', 'Izoh'].map(h => (
                    <th key={h} className={`px-3 py-2 text-left font-semibold ${sub}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TRUCKS.map(truck => {
                  const entries = mashinaSchedule(truck.id, selectedKun)
                  if (entries.length === 0) {
                    return (
                      <tr key={truck.id} className={`border-b ${divider}`}>
                        <td className={`px-3 py-2 font-bold ${txt}`}>{truck.nom}</td>
                        <td className={`px-3 py-2 ${sub}`}>{truck.haydovchi}</td>
                        <td colSpan={6} className={`px-3 py-2 ${sub}`} style={{ fontStyle: 'italic' }}>
                          Bu kun uchun jadval yo'q
                        </td>
                      </tr>
                    )
                  }
                  return entries.map((entry, idx) => {
                    const hCfg = JADVAL_HOLAT[entry.holat]
                    const tCfg = TRUCK_HOLAT_CFG[truck.holat] ?? { color: '#94a3b8', label: truck.holat }
                    const isSelectedRow = truck.id === selectedMashina
                    return (
                      <tr key={entry.id}
                        onClick={() => setSelectedMashina(truck.id === selectedMashina ? null : truck.id)}
                        className={`border-b cursor-pointer transition-colors ${divider} ${
                          isSelectedRow
                            ? 'bg-violet-500/10'
                            : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                        }`}>
                        {idx === 0 ? (
                          <td className="px-3 py-2 font-bold" style={{ color: tCfg.color }}>{truck.nom}</td>
                        ) : (
                          <td className="px-3 py-2" />
                        )}
                        {idx === 0 ? (
                          <td className={`px-3 py-2 ${sub}`} style={{ fontSize: 10 }}>{truck.haydovchi}</td>
                        ) : (
                          <td className="px-3 py-2" />
                        )}
                        <td className={`px-3 py-2 font-medium ${txt}`}>{entry.zona}</td>
                        <td className={`px-3 py-2 ${sub}`}>{entry.boshlanish}</td>
                        <td className={`px-3 py-2 ${sub}`}>{entry.tugash}</td>
                        <td className={`px-3 py-2 ${sub}`}>{entry.masofa}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap"
                            style={{ background: hCfg.bg, color: hCfg.text }}>
                            {hCfg.label}
                          </span>
                        </td>
                        <td className={`px-3 py-2 ${sub}`} style={{ fontSize: 10 }}>
                          {entry.izoh ?? '—'}
                        </td>
                      </tr>
                    )
                  })
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Haftalik jadval — mini Gantt */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden ${card}`}>
          <div className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
            <BarChart2 size={13} className="text-violet-600" /> Haftalik jadval (minimap)
          </div>
          <div className="overflow-auto">
            <table className="w-full" style={{ minWidth: 520 }}>
              <thead>
                <tr className={`border-b ${divider}`} style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
                  <th className={`px-3 py-1.5 text-left text-xs font-semibold w-16 ${sub}`}>Mashina</th>
                  {WEEK_DAYS_FULL.map((d, i) => (
                    <th key={d} className={`px-1 py-1.5 text-center text-xs font-semibold ${sub}`}
                      style={{ color: i === selectedKun ? '#7c3aed' : undefined }}>
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TRUCKS.map(truck => (
                  <tr key={truck.id} className={`border-b last:border-0 ${divider}`}>
                    <td className={`px-3 py-1.5 text-xs font-bold ${txt}`}>{truck.nom}</td>
                    {WEEK_DAYS_FULL.map((_, dayIdx) => {
                      const entries = mashinaSchedule(truck.id, dayIdx).filter(s => s.holat !== 'bekor')
                      const hasKechik = entries.some(s => s.holat === 'kechikdi')
                      const hasJarayon = entries.some(s => s.holat === 'jarayonda')
                      const allDone = entries.length > 0 && entries.every(s => s.holat === 'bajarildi')
                      const dotColor = entries.length === 0
                        ? (dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)')
                        : hasKechik ? '#ef444433'
                        : hasJarayon ? '#3b82f633'
                        : allDone ? '#22c55e33'
                        : '#7c3aed22'
                      const textColor = entries.length === 0
                        ? (dark ? '#374151' : '#d1d5db')
                        : hasKechik ? '#ef4444'
                        : hasJarayon ? '#3b82f6'
                        : allDone ? '#16a34a'
                        : '#7c3aed'
                      return (
                        <td key={dayIdx}
                          onClick={() => { setSelectedKun(dayIdx); setSelectedMashina(truck.id) }}
                          className="px-1 py-1.5 text-center cursor-pointer"
                          style={{ background: dayIdx === selectedKun ? (dark ? 'rgba(124,58,237,0.08)' : 'rgba(124,58,237,0.05)') : undefined }}>
                          <div className="rounded-md py-1 mx-0.5 flex flex-col items-center"
                            style={{ background: dotColor, minHeight: 28 }}>
                            {entries.length > 0 ? (
                              <>
                                <span className="text-xs font-bold leading-none" style={{ color: textColor, fontSize: 11 }}>
                                  {entries.length}
                                </span>
                                <span style={{ color: textColor, fontSize: 8, opacity: 0.85 }}>zona</span>
                              </>
                            ) : (
                              <span style={{ color: textColor, fontSize: 9, lineHeight: '28px' }}>—</span>
                            )}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ═══ RIGHT: Tanlangan mashina detail ═══ */}
      <div className="w-60 flex-shrink-0 flex flex-col gap-3">

        {selectedTruck ? (
          <>
            {/* Mashina info */}
            <div className={`backdrop-blur-md border rounded-xl p-4 shadow-sm ${card}`}
              style={{ borderColor: '#7c3aed44' }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: dark ? 'rgba(124,58,237,0.2)' : 'rgba(124,58,237,0.1)' }}>
                  <Truck size={18} style={{ color: '#7c3aed' }} />
                </div>
                <div>
                  <div className={`text-sm font-bold ${txt}`}>{selectedTruck.nom}</div>
                  <div className="text-xs" style={{ color: TRUCK_HOLAT_CFG[selectedTruck.holat]?.color ?? '#94a3b8' }}>
                    {selectedTruck.tur} · {TRUCK_HOLAT_CFG[selectedTruck.holat]?.label ?? selectedTruck.holat}
                  </div>
                </div>
              </div>
              <div className={`flex flex-col gap-1.5 text-xs`}>
                {[
                  { icon: User,  label: 'Haydovchi', val: selectedTruck.haydovchi },
                  { icon: Phone, label: 'Telefon',   val: selectedTruck.tel },
                ].map(row => (
                  <div key={row.label} className={`flex items-center gap-2 py-1.5 border-b last:border-0 ${divider}`}>
                    <row.icon size={11} className="text-violet-500 flex-shrink-0" />
                    <span className={sub}>{row.label}</span>
                    <span className={`ml-auto font-semibold ${txt}`}>{row.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bu mashina uchun haftalik jadval */}
            <div className={`backdrop-blur-md border rounded-xl shadow-sm flex-1 overflow-hidden ${card}`}>
              <div className={`px-3 py-2.5 border-b text-xs font-semibold flex items-center gap-1.5 ${divider} ${txt}`}>
                <CalendarDays size={12} className="text-violet-600" /> Haftalik marshrut
              </div>
              <div className="overflow-auto" style={{ maxHeight: 300 }}>
                {WEEK_DAYS_FULL.map((d, dayIdx) => {
                  const entries = selectedTruckSchedule.filter(s => s.kun === dayIdx && s.holat !== 'bekor')
                  return (
                    <div key={d} className={`border-b last:border-0 ${divider}`}>
                      <div className={`px-3 py-1.5 flex items-center justify-between`}
                        style={{ background: dayIdx === selectedKun ? (dark ? 'rgba(124,58,237,0.12)' : 'rgba(124,58,237,0.06)') : undefined }}>
                        <span className="text-xs font-semibold" style={{ color: dayIdx === selectedKun ? '#7c3aed' : (dark ? '#94a3b8' : '#64748b') }}>
                          {d}{dayIdx === 0 ? ' (bugun)' : ''}
                        </span>
                        <span className="text-xs" style={{ color: entries.length === 0 ? (dark ? '#374151' : '#d1d5db') : '#7c3aed' }}>
                          {entries.length > 0 ? `${entries.length} ta` : '—'}
                        </span>
                      </div>
                      {entries.map(e => {
                        const hCfg = JADVAL_HOLAT[e.holat]
                        return (
                          <div key={e.id} className="px-3 pb-2">
                            <div className="flex items-center gap-1.5 mt-1">
                              <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: hCfg.dot }} />
                              <span className={`text-xs font-medium ${txt}`} style={{ fontSize: 10.5 }}>{e.zona}</span>
                              <span className={`ml-auto text-xs ${sub}`} style={{ fontSize: 9.5 }}>
                                {e.boshlanish}–{e.tugash}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 mt-0.5 pl-3">
                              <Route size={9} style={{ color: hCfg.dot }} />
                              <span className={`${sub}`} style={{ fontSize: 9 }}>{e.masofa}</span>
                              <span className="px-1.5 py-0.5 rounded-full ml-auto"
                                style={{ background: hCfg.bg, color: hCfg.text, fontSize: 8.5 }}>
                                {hCfg.label}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Haftalik statistika */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
              <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
                <BarChart2 size={11} className="text-violet-600" /> Haftalik natija
              </div>
              {([
                ['bajarildi', 'Bajarildi'],
                ['jarayonda', 'Jarayonda'],
                ['kechikdi',  'Kechikdi'],
                ['rejalashtirildi', 'Rejalashtirildi'],
              ] as const).map(([key, label]) => {
                const count = selectedTruckSchedule.filter(s => s.holat === key).length
                const hCfg = JADVAL_HOLAT[key]
                return (
                  <div key={key} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${divider}`}>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: hCfg.dot }} />
                      <span className={`text-xs ${sub}`}>{label}</span>
                    </div>
                    <span className={`text-xs font-bold ${txt}`}>{count}</span>
                  </div>
                )
              })}
            </div>
          </>
        ) : (
          <div className={`backdrop-blur-md border rounded-xl p-6 shadow-sm text-center ${card}`}>
            <PlayCircle size={28} style={{ color: dark ? '#374151' : '#cbd5e1', margin: '0 auto 8px' }} />
            <p className={`text-xs ${sub}`}>Mashina tanlang yoki jadval katakchasini bosing</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── VehiclesTab ───────────────────────────────────────────────────────────────
function VehiclesTab({
  vehicles, connected, error,
  vehicleFilter, setVehicleFilter,
  vehicleSearch, setVehicleSearch,
  selectedVehicleId, setSelectedVehicleId,
  dark, card, txt, sub, divider,
}: {
  vehicles: WialonVehicle[]
  connected: boolean
  error: string | null
  vehicleFilter: 'all' | 'moving' | 'stopped' | 'offline'
  setVehicleFilter: (f: 'all' | 'moving' | 'stopped' | 'offline') => void
  vehicleSearch: string
  setVehicleSearch: (s: string) => void
  selectedVehicleId: number | null
  setSelectedVehicleId: (id: number | null) => void
  dark: boolean
  card: string
  txt: string
  sub: string
  divider: string
}) {
  const filtered = vehicles.filter(v => {
    const matchFilter = vehicleFilter === 'all' || v.status === vehicleFilter
    const matchSearch = vehicleSearch === '' ||
      v.name.toLowerCase().includes(vehicleSearch.toLowerCase())
    return matchFilter && matchSearch
  })

  // GPS poziciyasi bo'lmagan mashinalarni (lat=0, lon=0) xaritaga qo'shmaymiz
  const markers = filtered
    .filter(v => !(v.lat === 0 && v.lon === 0))
    .map(v => ({
      id: Number(v.id),
      coords: [v.lat, v.lon] as [number, number],
      color: STATUS_CFG[v.status]?.dot ?? '#94a3b8',
      label: v.name,
      balloonContent: `${v.name} — ${STATUS_CFG[v.status]?.label} · ${v.speed.toFixed(0)} km/h`,
      vehicleIcon: true,
    }))

  const selectedVehicle = vehicles.find(v => Number(v.id) === selectedVehicleId) ?? null

  const movingCount  = vehicles.filter(v => v.status === 'moving').length
  const stoppedCount = vehicles.filter(v => v.status === 'stopped').length
  const offlineCount = vehicles.filter(v => v.status === 'offline').length

  // iFrame fallback — ulanmagan yoki xato bo'lsa
  if (!connected || error) {
    return (
      <div className="flex flex-1 flex-col gap-3 px-4 pb-4 min-h-0">
        {/* Notice banner */}
        <div className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm ${
          dark
            ? 'bg-amber-900/20 border-amber-700/40 text-amber-300'
            : 'bg-amber-50 border-amber-200 text-amber-700'
        }`}>
          <WifiOff size={15} className="flex-shrink-0" />
          <span>
            Wialon real-time ulanish mavjud emas
            {error ? ` — ${error}` : ' — ulanmoqda...'}
            {' '}
            <a href="/settings/wialon"
              className="underline font-semibold ml-1 opacity-80 hover:opacity-100">
              EID yangilash →
            </a>
          </span>
        </div>
        {/* iFrame fallback */}
        <div className={`flex-1 rounded-2xl overflow-hidden border shadow-sm ${card}`}
          style={{ minHeight: 500 }}>
          <iframe
            src="https://2.wialon.uz"
            title="Wialon GPS"
            className="w-full h-full border-0"
            style={{ minHeight: 500 }}
            allowFullScreen
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 gap-3 px-4 pb-4 min-h-0 overflow-hidden">

      {/* ═══ LEFT: Mashina ro'yxati ═══ */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-3 min-h-0 overflow-hidden">

        {/* Connection status */}
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
          {connected
            ? <Wifi size={14} style={{ color: '#22c55e' }} />
            : <WifiOff size={14} style={{ color: '#ef4444' }} />}
          <span className={`text-xs font-medium ${txt}`}>
            {connected ? 'Real-time ulanish' : error ?? 'Ulanmoqda...'}
          </span>
          {connected && (
            <span className="ml-auto text-xs" style={{ color: '#22c55e' }}>●</span>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: 'Harakatda', val: movingCount,  color: '#22c55e' },
            { label: "To'xtagan", val: stoppedCount, color: '#f59e0b' },
            { label: 'Offline',   val: offlineCount, color: '#6b7280' },
          ].map(s => (
            <div key={s.label} className={`backdrop-blur-md border rounded-xl px-2 py-2 shadow-sm text-center ${card}`}>
              <div className="text-lg font-bold" style={{ color: s.color }}>{s.val}</div>
              <div className={`text-xs ${sub}`} style={{ fontSize: 9 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm ${card}`}>
          <input
            value={vehicleSearch}
            onChange={e => setVehicleSearch(e.target.value)}
            placeholder="Mashina nomi bo'yicha..."
            className={`w-full text-xs rounded-lg px-2 py-1.5 focus:outline-none ${
              dark ? 'bg-slate-700 text-slate-200 placeholder-slate-500'
                   : 'bg-slate-50 text-slate-700 placeholder-slate-400'
            }`}
            style={{ border: `1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}` }}
          />
        </div>

        {/* Filter tabs */}
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm ${card}`}>
          <div className="flex flex-col gap-1">
            {(['all', 'moving', 'stopped', 'offline'] as const).map(f => (
              <button
                key={f}
                onClick={() => setVehicleFilter(f)}
                className="text-left text-xs px-2.5 py-1.5 rounded-lg font-medium transition-all flex items-center gap-2"
                style={{
                  background: vehicleFilter === f
                    ? (f === 'all' ? '#2563eb' : STATUS_CFG[f]?.color ?? '#2563eb') + '22'
                    : 'transparent',
                  color: vehicleFilter === f
                    ? (f === 'all' ? '#2563eb' : STATUS_CFG[f]?.color)
                    : (dark ? '#94a3b8' : '#64748b'),
                }}
              >
                <div className="w-2 h-2 rounded-full" style={{
                  background: f === 'all' ? '#2563eb' : STATUS_CFG[f]?.dot ?? '#94a3b8'
                }} />
                {f === 'all' ? 'Barchasi' : STATUS_CFG[f]?.label}
                <span className="ml-auto font-bold" style={{ fontSize: 10 }}>
                  {f === 'all' ? vehicles.length
                    : vehicles.filter(v => v.status === f).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Vehicle list — flex-1 + min-h-0 scroll uchun shart */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm flex-1 min-h-0 overflow-y-auto ${card}`}>
          <div className="flex flex-col divide-y" style={{
            borderColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'
          }}>
            {filtered.length === 0 ? (
              <div className={`p-4 text-center text-xs ${sub}`}>Mashina topilmadi</div>
            ) : filtered.map(v => {
              const cfg = STATUS_CFG[v.status]
              const isSelected = Number(v.id) === selectedVehicleId
              return (
                <button
                  key={v.id}
                  onClick={() => setSelectedVehicleId(isSelected ? null : Number(v.id))}
                  className="flex items-center gap-2 px-3 py-2 text-left transition-all"
                  style={{
                    background: isSelected
                      ? (dark ? 'rgba(37,99,235,0.15)' : 'rgba(37,99,235,0.08)')
                      : 'transparent',
                  }}
                >
                  {/* Truck rasm + status badge */}
                  <div className="relative flex-shrink-0 w-10 h-8">
                    <img
                      src="/icons/truck.png"
                      alt="truck"
                      className="w-10 h-8 object-contain"
                      style={{ filter: dark ? 'brightness(0.8) saturate(0.7)' : 'none' }}
                    />
                    <span
                      className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
                      style={{ background: cfg.dot, borderColor: dark ? '#1e293b' : '#ffffff' }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-semibold truncate ${txt}`}>{v.name}</div>
                    <div className={`text-xs ${sub}`} style={{ fontSize: 10 }}>
                      {cfg.label} · {v.speed.toFixed(0)} km/h
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ═══ CENTER: Xarita (16:9) ═══ */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        {/* 16:9 wrapper — padding-top trick: 9/16 = 56.25% */}
        <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%' }}>
          <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden absolute inset-0 ${card}`}>
          <ModuleMap
            markers={markers}
            selectedId={selectedVehicleId}
            onSelect={setSelectedVehicleId}
          />

          {/* Status legend */}
          <div className="absolute bottom-2 left-2 flex gap-2 pointer-events-none" style={{ zIndex: 10 }}>
            {Object.entries(STATUS_CFG).map(([k, v]) => (
              <div key={k} className="flex items-center gap-1 px-1.5 py-0.5 rounded"
                style={{ background: dark ? 'rgba(15,23,42,0.8)' : 'rgba(255,255,255,0.9)', fontSize: 9.5 }}>
                <div className="w-2 h-2 rounded-full" style={{ background: v.dot }} />
                <span style={{ color: dark ? '#cbd5e1' : '#475569' }}>{v.label}</span>
              </div>
            ))}
          </div>

          {/* Real-time indicator */}
          <div className="absolute top-2 left-2 pointer-events-none" style={{ zIndex: 10 }}>
            <div style={{
              background: dark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.9)',
              borderRadius: 8, padding: '4px 10px', fontSize: 10,
              color: connected ? '#22c55e' : '#f59e0b',
              border: `1px solid ${connected ? '#22c55e33' : '#f59e0b33'}`,
            }}>
              {connected ? `● Real-time · ${vehicles.length} mashina` : '○ Ulanmoqda...'}
            </div>
          </div>
          </div>{/* /absolute inset-0 card */}
        </div>{/* /16:9 padding-top wrapper */}
      </div>

      {/* ═══ RIGHT: Tanlangan mashina detail ═══ */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-3">
        {selectedVehicle ? (() => {
          const cfg = STATUS_CFG[selectedVehicle.status]
          const lastSeen = selectedVehicle.lastUpdate > 0
            ? new Date(selectedVehicle.lastUpdate * 1000).toLocaleString('uz-UZ')
            : "Noma'lum"
          return (
            <div className={`backdrop-blur-md border rounded-xl p-4 shadow-sm ${card}`}
              style={{ borderColor: cfg.dot + '44' }}>
              <div className="flex items-center gap-2 mb-3">
                {/* Tanlangan mashina: rasm + status badge */}
                <div className="relative flex-shrink-0 w-10 h-8">
                  <img
                    src="/icons/truck.png"
                    alt="truck"
                    className="w-10 h-8 object-contain"
                    style={{ filter: dark ? 'brightness(0.8) saturate(0.7)' : 'none' }}
                  />
                  <span
                    className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
                    style={{ background: cfg.dot, borderColor: dark ? '#1e293b' : '#ffffff' }}
                  />
                </div>
                <div className={`text-sm font-bold flex-1 truncate ${txt}`}>
                  {selectedVehicle.name}
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: cfg.color + '22', color: cfg.color }}>
                  {cfg.label}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {[
                  ['Tezlik', `${selectedVehicle.speed.toFixed(0)} km/h`],
                  ['Kenglik', selectedVehicle.lat.toFixed(5)],
                  ['Uzunlik', selectedVehicle.lon.toFixed(5)],
                  ['Oxirgi signal', lastSeen],
                ].map(([l, v]) => (
                  <div key={l} className={`flex justify-between text-xs py-1.5 border-b last:border-0 ${divider}`}>
                    <span className={sub}>{l}</span>
                    <span className={`font-semibold ${txt}`}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )
        })() : (
          <div className={`backdrop-blur-md border rounded-xl p-6 shadow-sm text-center ${card}`}>
            <img
              src="/icons/truck.png"
              alt="truck"
              className="w-14 h-10 object-contain mx-auto mb-2 opacity-30"
              style={{ filter: dark ? 'brightness(0.6) grayscale(0.5)' : 'grayscale(0.3)' }}
            />
            <p className={`text-xs ${sub}`}>Mashina tanlang</p>
          </div>
        )}

        {/* Umumiy statistika */}
        <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
          <div className={`text-xs font-semibold mb-2 ${txt}`}>Umumiy statistika</div>
          {[
            ['Jami mashinalar', vehicles.length],
            ['Harakatda', movingCount],
            ["To'xtagan", stoppedCount],
            ["Aloqa yo'q", offlineCount],
          ].map(([l, v]) => (
            <div key={String(l)} className={`flex justify-between text-xs py-1.5 border-b last:border-0 ${divider}`}>
              <span className={sub}>{l}</span>
              <span className={`font-semibold ${txt}`}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── KameraGazTab ──────────────────────────────────────────────────────────────
function KameraGazTab({ dark, card, txt, sub, divider }: {
  dark: boolean; card: string; txt: string; sub: string; divider: string
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const selected    = GAS_SENSORS.find(s => s.id === selectedId) ?? null
  const selectedCam = CAMERA_FEEDS.find(c => c.id === selectedId) ?? null
  const weeklyData  = selectedId ? (GAS_WEEKLY[selectedId] ?? []) : []

  const kritikCount = GAS_SENSORS.filter(s => s.holat === 'kritik').length
  const yuqoriCount = GAS_SENSORS.filter(s => s.holat === 'yuqori').length
  const normalCount = GAS_SENSORS.filter(s => s.holat === 'normal').length
  const aktivCam    = CAMERA_FEEDS.filter(c => c.holat === 'aktiv').length
  const maxWeekly   = weeklyData.length ? Math.max(...weeklyData) : 1

  return (
    <div className="flex flex-1 gap-3 px-4 pb-4 min-h-0 overflow-auto">

      {/* ═══ LEFT — Gaz datchigi ro'yxati ═══ */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-3">

        {/* KPI */}
        {[
          { label: 'Jami sensorlar', val: GAS_SENSORS.length, color: '#64748b', bg: dark ? 'rgba(100,116,139,0.15)' : '#f1f5f9', Icon: Wind },
          { label: 'Normal',         val: normalCount,         color: '#22c55e', bg: dark ? 'rgba(34,197,94,0.15)'  : '#dcfce7', Icon: CheckCircle2 },
          { label: 'Yuqori / Ehtiyot', val: yuqoriCount + GAS_SENSORS.filter(s=>s.holat==='ehtiyot').length, color: '#f97316', bg: dark ? 'rgba(249,115,22,0.15)' : '#fff7ed', Icon: Flame },
          { label: 'Kritik!',        val: kritikCount,         color: '#ef4444', bg: dark ? 'rgba(239,68,68,0.15)'  : '#fef2f2', Icon: AlertTriangle },
        ].map(k => (
          <div key={k.label} className={`backdrop-blur-md border rounded-xl px-3 py-2.5 shadow-sm ${card} ${k.label === 'Kritik!' && kritikCount > 0 ? 'ring-1 ring-red-500/40' : ''}`}>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: k.bg }}>
                <k.Icon size={16} style={{ color: k.color }} />
              </div>
              <div>
                <div className="text-xl font-bold leading-none" style={{ color: k.color }}>{k.val}</div>
                <div className={`text-xs mt-0.5 ${sub}`}>{k.label}</div>
              </div>
            </div>
          </div>
        ))}

        {/* Sensor ro'yxati */}
        <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm flex-1 overflow-y-auto ${card}`}>
          <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
            <Activity size={12} className="text-amber-500" /> Gaz sensorlar
          </div>
          <div className="flex flex-col gap-1.5">
            {GAS_SENSORS.map(s => {
              const cfg = GAS_CFG[s.holat]
              return (
                <button key={s.id}
                  onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}
                  className={`flex items-center gap-2 text-left p-2 rounded-lg transition-all ${
                    selectedId === s.id
                      ? 'ring-1'
                      : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                  }`}
                  style={selectedId === s.id ? {
                    background: cfg.color + '18',
                    outlineColor: cfg.color + '55',
                    ringColor: cfg.color,
                  } : {}}
                >
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.color }} />
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-semibold truncate ${txt}`}>{s.zona}</div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-xs font-bold" style={{ color: cfg.color }}>{s.ppm} ppm</span>
                      <span className="text-xs px-1 rounded" style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                    </div>
                  </div>
                  <ChevronRight size={12} className="text-slate-400 flex-shrink-0" />
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ═══ CENTER — Kamera grid ═══ */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">

        {/* Kamera statistika */}
        <div className={`backdrop-blur-md border rounded-xl px-4 py-2.5 flex items-center gap-4 shadow-sm ${card}`}>
          <Camera size={14} style={{ color: '#b45309' }} />
          <span className={`text-xs font-semibold ${txt}`}>Kamera nazorati</span>
          <div className={`w-px h-4 ${dark ? 'bg-slate-600' : 'bg-slate-200'}`} />
          <span className="text-xs" style={{ color: '#22c55e' }}>
            <Eye size={11} className="inline mr-1" />{aktivCam} aktiv
          </span>
          <span className="text-xs" style={{ color: '#ef4444' }}>
            <EyeOff size={11} className="inline mr-1" />{CAMERA_FEEDS.length - aktivCam} offline
          </span>
          <span className={`text-xs ml-auto ${sub}`}>
            API kelganda real video stream ulanadi
          </span>
        </div>

        {/* 2×3 camera grid */}
        <div className="grid grid-cols-3 gap-3 flex-1">
          {CAMERA_FEEDS.map(cam => {
            const gas = GAS_SENSORS.find(s => s.id === cam.id)
            const gasCfg = gas ? GAS_CFG[gas.holat] : null
            const isSelected = selectedId === cam.id

            return (
              <button key={cam.id}
                onClick={() => setSelectedId(cam.id === selectedId ? null : cam.id)}
                className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm flex flex-col text-left transition-all ${card} ${
                  isSelected ? 'ring-2' : ''
                }`}
                style={isSelected ? { ringColor: '#b45309' } : {}}
              >
                {/* Camera frame */}
                <div className="relative flex-1 min-h-[120px]"
                  style={{ background: dark ? '#0f172a' : '#1e293b' }}>
                  {cam.holat === 'aktiv' ? (
                    <>
                      {/* Placeholder grid — real video o'rniga */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center">
                          <Camera size={28} className="text-slate-500 mx-auto mb-1.5" />
                          <span className="text-xs text-slate-500">Stream kutilmoqda</span>
                        </div>
                      </div>
                      {/* REC indicator */}
                      <div className="absolute top-2 left-2 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-xs text-red-400 font-semibold">REC</span>
                      </div>
                    </>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <EyeOff size={24} className="text-slate-600 mx-auto mb-1" />
                        <span className="text-xs text-slate-500">Offline</span>
                      </div>
                    </div>
                  )}

                  {/* Gas badge (agar yuqori/kritik) */}
                  {gas && (gas.holat === 'yuqori' || gas.holat === 'kritik') && (
                    <div className="absolute top-2 right-2">
                      <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold flex items-center gap-1"
                        style={{ background: gasCfg!.color, color: '#fff' }}>
                        <Flame size={9} /> {gas.ppm} ppm
                      </span>
                    </div>
                  )}

                  {/* Aktiv/Offline status */}
                  <div className="absolute bottom-2 right-2">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                      cam.holat === 'aktiv' ? 'bg-green-500/90 text-white' : 'bg-slate-600/90 text-slate-300'
                    }`}>
                      {cam.holat === 'aktiv' ? 'Aktiv' : 'Offline'}
                    </span>
                  </div>
                </div>

                {/* Info bar */}
                <div className="px-3 py-2">
                  <div className={`text-xs font-semibold truncate ${txt}`}>{cam.zona}</div>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className={`text-xs ${sub}`}>{cam.nuqta}</span>
                    {gas && gasCfg && (
                      <span className="text-xs font-bold" style={{ color: gasCfg.color }}>
                        {gas.ppm} ppm
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* ═══ RIGHT — Tanlangan zona detayli ═══ */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-3">
        {selected && selectedCam ? (
          <>
            {/* Zona header */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}
              style={{ borderColor: GAS_CFG[selected.holat].color + '44' }}>
              <div className={`text-sm font-bold mb-1 ${txt}`}>{selected.zona}</div>
              <div className={`text-xs ${sub}`}>{selectedCam.nuqta} nuqtasi</div>

              {/* Gaz holati big badge */}
              <div className="flex items-center gap-2 mt-2">
                <div className="flex-1 rounded-lg px-3 py-2 text-center"
                  style={{ background: GAS_CFG[selected.holat].bg }}>
                  <div className="text-2xl font-bold" style={{ color: GAS_CFG[selected.holat].color }}>
                    {selected.ppm}
                  </div>
                  <div className="text-xs font-medium" style={{ color: GAS_CFG[selected.holat].color }}>
                    ppm · {GAS_CFG[selected.holat].label}
                  </div>
                </div>
              </div>

              {/* Alert (kritik uchun) */}
              {selected.holat === 'kritik' && (
                <div className="mt-2 flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30">
                  <AlertTriangle size={12} className="text-red-500 flex-shrink-0" />
                  <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                    Darhol tekshiruv kerak!
                  </span>
                </div>
              )}
            </div>

            {/* Sensor ma'lumoti */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
              <div className={`text-xs font-semibold mb-2 ${txt}`}>Sensor ma'lumoti</div>
              {[
                ['Sensor ID', selected.sensor],
                ['Oxirgi o\'qish', selected.yangilangan],
                ['Kamera', selectedCam.holat === 'aktiv' ? '🟢 Aktiv' : '⚫ Offline'],
              ].map(([l, v]) => (
                <div key={l} className={`flex justify-between text-xs py-1.5 border-b last:border-0 ${divider}`}>
                  <span className={sub}>{l}</span>
                  <span className={`font-semibold ${txt}`}>{v}</span>
                </div>
              ))}
            </div>

            {/* Haftalik gaz grafigi */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm flex-1 ${card}`}>
              <div className={`text-xs font-semibold mb-3 flex items-center gap-1.5 ${txt}`}>
                <Activity size={11} className="text-amber-500" /> Haftalik gaz darajasi (ppm)
              </div>
              <div className="flex items-end gap-1 h-24">
                {weeklyData.map((val, i) => {
                  const pct = maxWeekly > 0 ? (val / maxWeekly) * 100 : 0
                  const barColor = val > 1500 ? '#ef4444' : val > 800 ? '#f97316' : val > 400 ? '#f59e0b' : '#22c55e'
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div className="w-full rounded-t-sm transition-all" style={{ height: `${pct}%`, background: barColor }} />
                      <span className={`text-xs ${sub}`} style={{ fontSize: 9 }}>
                        {WEEK_DAYS[i]}
                      </span>
                    </div>
                  )
                })}
              </div>
              {/* Threshold lines legend */}
              <div className="mt-2 flex flex-col gap-1">
                {[
                  { color: '#ef4444', label: '> 1500 — Kritik' },
                  { color: '#f97316', label: '> 800 — Yuqori' },
                  { color: '#f59e0b', label: '> 400 — Ehtiyot' },
                  { color: '#22c55e', label: '< 400 — Normal' },
                ].map(t => (
                  <div key={t.label} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: t.color }} />
                    <span style={{ fontSize: 9, color: dark ? '#94a3b8' : '#64748b' }}>{t.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className={`backdrop-blur-md border rounded-xl p-6 shadow-sm text-center ${card}`}>
            <Camera size={32} className="mx-auto mb-2 opacity-20" style={{ color: '#b45309' }} />
            <p className={`text-xs ${sub}`}>Zona tanlang</p>
            <p className={`text-xs mt-1 ${sub}`} style={{ fontSize: 10 }}>
              Kamera yoki sensor ma'lumotlarini ko'rish uchun chap/markaz paneldan tanlang
            </p>
          </div>
        )}

        {/* Umumiy ogohlantirish paneli */}
        {kritikCount > 0 && (
          <div className="backdrop-blur-md border border-red-500/40 rounded-xl p-3 shadow-sm bg-red-500/10">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={14} className="text-red-500" />
              <span className="text-xs font-bold text-red-600 dark:text-red-400">
                {kritikCount} kritik ogohlantirish
              </span>
            </div>
            {GAS_SENSORS.filter(s => s.holat === 'kritik').map(s => (
              <div key={s.id} className="text-xs text-red-600 dark:text-red-400 py-1 border-b border-red-500/20 last:border-0">
                {s.zona} — {s.ppm} ppm
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
