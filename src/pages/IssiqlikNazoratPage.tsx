import { useState } from 'react'
import {
  Flame, AlertTriangle, Activity, Clock, Gauge, MapPin,
  Wifi, Mic, Zap, ChevronDown, Layers, Thermometer, Droplets, Leaf,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import ModuleMap from '../components/ModuleMap'
import type { ModuleMapMarker } from '../components/ModuleMap'

// ── Qozonxona ma'lumotlari ────────────────────────────────────────────────────
const BOILERS = [
  { id: 1, name: "Temiryo'l qozonxona-2",  kirish: 74, chiqish: 57, holat: 'warning',   bosim: 1.4, coords: [40.7700, 72.3480] as [number, number] },
  { id: 2, name: 'Yangi hayot markaziy',   kirish: 76, chiqish: 64, holat: 'ok',         bosim: 1.7, coords: [40.7750, 72.3600] as [number, number] },
  { id: 3, name: 'Navbahor sektor-1',      kirish: 72, chiqish: 60, holat: 'monitoring', bosim: 1.5, coords: [40.7680, 72.3700] as [number, number] },
  { id: 4, name: "Bobur ko'chasi lokal",   kirish: 69, chiqish: 58, holat: 'declining',  bosim: 1.3, coords: [40.7640, 72.3580] as [number, number] },
]

// ── Xona harorati ma'lumotlari ────────────────────────────────────────────────
const ROOMS = [
  { id: 10, name: 'Temiryo\'l MFY — 1-bino, 3-qavat', harorat: 18.2, target: 22, namlik: 48, holat: 'sovuq',   coords: [40.7705, 72.3485] as [number, number] },
  { id: 11, name: 'Yangi hayot MFY — 7-bino',          harorat: 21.8, target: 22, namlik: 55, holat: 'ok',      coords: [40.7755, 72.3605] as [number, number] },
  { id: 12, name: 'Navbahor — Maktab 14',              harorat: 20.5, target: 21, namlik: 52, holat: 'ok',      coords: [40.7685, 72.3705] as [number, number] },
  { id: 13, name: "Bobur ko'chasi — 3-bino",           harorat: 15.9, target: 22, namlik: 40, holat: 'kritik',  coords: [40.7645, 72.3585] as [number, number] },
  { id: 14, name: 'Asaka — Ma\'muriy bino',            harorat: 22.4, target: 22, namlik: 58, holat: 'ok',      coords: [40.7720, 72.3550] as [number, number] },
  { id: 15, name: 'Guliston MFY — Poliklinika',        harorat: 19.1, target: 22, namlik: 45, holat: 'warning', coords: [40.7660, 72.3640] as [number, number] },
]

// ── Tuproq xarorati ma'lumotlari ──────────────────────────────────────────────
const SOIL = [
  { id: 20, name: 'Bog\' 1 — Markaziy park',   harorat: 12.4, namlik: 68, chuqurlik: 20, holat: 'ok',      coords: [40.7710, 72.3490] as [number, number] },
  { id: 21, name: 'Qishloq xo\'jaligi — Zona A', harorat: 9.8,  namlik: 42, chuqurlik: 30, holat: 'quruq',  coords: [40.7760, 72.3610] as [number, number] },
  { id: 22, name: 'Navbahor — Ko\'cha yashili', harorat: 11.2, namlik: 72, chuqurlik: 15, holat: 'ok',      coords: [40.7690, 72.3710] as [number, number] },
  { id: 23, name: "Bobur xiyoboni",             harorat: 8.6,  namlik: 35, chuqurlik: 25, holat: 'quruq',  coords: [40.7650, 72.3590] as [number, number] },
  { id: 24, name: 'Stadion atrofi — ekin',      harorat: 13.1, namlik: 61, chuqurlik: 20, holat: 'ok',      coords: [40.7725, 72.3555] as [number, number] },
]

// ── Holat konfiguratsiyasi ────────────────────────────────────────────────────
const BOILER_HOLAT: Record<string, { label: string; color: string; bg: string }> = {
  warning:    { label: 'Ogohlantirish', color: '#d97706', bg: '#fef3c7' },
  ok:         { label: 'Barqaror',      color: '#16a34a', bg: '#dcfce7' },
  monitoring: { label: 'Monitoring',    color: '#2563eb', bg: '#dbeafe' },
  declining:  { label: 'Pasayish',      color: '#dc2626', bg: '#fee2e2' },
}
const ROOM_HOLAT: Record<string, { label: string; color: string; bg: string }> = {
  ok:      { label: 'Normada',   color: '#16a34a', bg: '#dcfce7' },
  warning: { label: 'Ogohlant.', color: '#d97706', bg: '#fef3c7' },
  sovuq:   { label: 'Sovuq',     color: '#2563eb', bg: '#dbeafe' },
  kritik:  { label: 'Kritik',    color: '#dc2626', bg: '#fee2e2' },
}
const SOIL_HOLAT: Record<string, { label: string; color: string; bg: string }> = {
  ok:    { label: 'Normal', color: '#16a34a', bg: '#dcfce7' },
  quruq: { label: 'Quruq',  color: '#d97706', bg: '#fef3c7' },
  sovuq: { label: 'Sovuq',  color: '#2563eb', bg: '#dbeafe' },
}

const LOGS = [
  { time: '08:36', title: 'Bosim tebranishi qayd etildi',   desc: "Temiryo'l qozonxona-2 da TS-14 sensori qisqa tebranishlarni qayd etdi." },
  { time: '08:02', title: 'Xona harorati murojaat',         desc: "Bobur ko'chasi 3-binoda harorat 15.9°C — 3 ta sakin shikoyat tushdi." },
  { time: '07:29', title: 'Tuproq namlik pasaydi',          desc: "Bobur xiyoboni sensorida namlik 35% ga tushdi, sug'orish tavsiya etiladi." },
]

const DAYS  = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
const TEMPS_BOILER = [62, 58, 64, 71, 68, 57, 60]
const TEMPS_ROOM   = [19, 18, 20, 21, 20, 17, 18]
const TEMPS_SOIL   = [10, 9, 11, 13, 12, 10, 11]

const AI_QA = {
  qozonxona: [
    { q: "Temiryo'l qozonxonasida muammo bormi?", a: "Ha, chiqish harorati 57°C ga tushgan (normadan 7° past). Bosim 1.4 bar da qolmoqda — zudlik bilan nazorat qilish tavsiya etiladi." },
    { q: "Qaysi hududda harorat eng barqaror?",   a: "Yangi hayot markaziy — kirish 76°C, chiqish 64°C, barqaror rejimda ishlayapti." },
  ],
  xona: [
    { q: "Eng sovuq xona qayerda?",        a: "Bobur ko'chasi 3-binoda harorat 15.9°C — 6 darajaga past. Zudlik bilan qozonxona sozlamasini tekshirish kerak." },
    { q: "Namlik darajasi qanday?",         a: "Bobur ko'chasi binosida namlik 40% — juda quruq. Optimal 50–60% bo'lishi kerak." },
  ],
  tuproq: [
    { q: "Sug'orishni qaysi joyda kuchaytirish kerak?", a: "Bobur xiyobonida namlik 35% — quruq holat. Qishloq xo'jaligi zona A da ham 42% — ikkala joyga sug'orish zarur." },
    { q: "Tuproq harorati o'simliklar uchun qulaymi?", a: "Markaziy park va stadion atrofida 12–13°C — o'simlik o'sishi uchun qulay. Bobur xiyobonida 8.6°C — sovuq." },
  ],
}

// ── Tab konfiguratsiyasi ──────────────────────────────────────────────────────
type TabKey = 'qozonxona' | 'xona' | 'tuproq'

const TABS: { key: TabKey; label: string; icon: React.ElementType; color: string }[] = [
  { key: 'qozonxona', label: 'Qozonxona harorati', icon: Flame,       color: '#dc2626' },
  { key: 'xona',      label: 'Xona harorati',       icon: Thermometer, color: '#2563eb' },
  { key: 'tuproq',    label: 'Tuproq xarorati',     icon: Leaf,        color: '#16a34a' },
]

export default function IssiqlikNazoratPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const [tab, setTab]           = useState<TabKey>('qozonxona')
  const [activeLayer, setActiveLayer] = useState('harorat')
  const [aiMsg, setAiMsg]       = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const tabColor = TABS.find(t => t.key === tab)!.color

  // ── Joriy tab uchun ma'lumotlar ──────────────────────────────────────────────
  const markers: ModuleMapMarker[] = tab === 'qozonxona'
    ? BOILERS.map(b => ({
        id: b.id,
        coords: b.coords,
        color: BOILER_HOLAT[b.holat].color,
        label: `${b.name}: ${b.kirish}°→${b.chiqish}°C`,
        balloonContent: `${b.name} — Kirish: ${b.kirish}°C, Chiqish: ${b.chiqish}°C`,
      }))
    : tab === 'xona'
    ? ROOMS.map(r => ({
        id: r.id,
        coords: r.coords,
        color: ROOM_HOLAT[r.holat].color,
        label: `${r.name}: ${r.harorat}°C`,
        balloonContent: `${r.name} — ${r.harorat}°C / Namlik: ${r.namlik}%`,
      }))
    : SOIL.map(s => ({
        id: s.id,
        coords: s.coords,
        color: SOIL_HOLAT[s.holat].color,
        label: `${s.name}: ${s.harorat}°C`,
        balloonContent: `${s.name} — ${s.harorat}°C / Namlik: ${s.namlik}%`,
      }))

  // ── KPI kartalar ──────────────────────────────────────────────────────────────
  const kpiCards = tab === 'qozonxona' ? [
    { value: '18',  sub: '2 tasi zaxirda',       label: 'Faol qozonxona',           color: '#2563eb', Icon: Gauge },
    { value: '74°', sub: 'Norma ichida',          label: 'Kirish harorati',           color: '#16a34a', Icon: Thermometer },
    { value: '61°', sub: '2 hududda pasaygan',    label: 'Chiqish harorati',          color: '#d97706', Icon: Activity },
    { value: '06',  sub: '1 tasi kritik',         label: 'Nosozlik ogohlantirishlari',color: '#dc2626', Icon: AlertTriangle },
  ] : tab === 'xona' ? [
    { value: '6',     sub: '2 tasi kritik',         label: 'Xona sensorlari',    color: '#2563eb', Icon: Thermometer },
    { value: '21.8°', sub: 'Optimal daraja',         label: "O'rtacha harorat",   color: '#16a34a', Icon: Activity },
    { value: '15.9°', sub: 'Bobur ko\'chasi 3-bino', label: 'Eng sovuq xona',    color: '#dc2626', Icon: Flame },
    { value: '03',    sub: '1 tasi juda quruq',      label: 'Namlik ogohlant.',  color: '#d97706', Icon: Droplets },
  ] : [
    { value: '5',    sub: '2 tasi quruq',       label: 'Tuproq sensorlari', color: '#16a34a', Icon: Leaf },
    { value: '11°',  sub: 'O\'rtacha',           label: 'Tuproq harorati',   color: '#16a34a', Icon: Thermometer },
    { value: '35%',  sub: 'Bobur xiyoboni',     label: 'Eng past namlik',   color: '#d97706', Icon: Droplets },
    { value: '02',   sub: 'Sug\'orish zarur',   label: 'Quruq zona',        color: '#dc2626', Icon: AlertTriangle },
  ]

  const temps = tab === 'qozonxona' ? TEMPS_BOILER : tab === 'xona' ? TEMPS_ROOM : TEMPS_SOIL
  const maxT  = Math.max(...temps)

  const card = dark
    ? 'bg-slate-800/80 border-slate-600/40 text-slate-100'
    : 'bg-white/90 border-white/60 text-slate-800'

  const layers = [
    { key: 'harorat', label: 'Harorat overlay' },
    { key: 'qozon',   label: 'Qozonxona: 18' },
    { key: 'datchik', label: 'Datchik: 124' },
    { key: 'bosim',   label: 'Bosim liniyasi' },
  ]

  return (
    <div className="flex flex-col h-full" style={{ minHeight: 0 }}>

      {/* ── Top filter bar ── */}
      <div className={`mx-4 mt-4 mb-2 backdrop-blur-md border rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-sm ${card}`}>
        {/* Tab switcher */}
        <div className="flex items-center gap-1 p-1 rounded-lg" style={{ background: dark ? 'rgba(100,140,200,0.1)' : '#f1f5f9' }}>
          {TABS.map(t => {
            const active = tab === t.key
            return (
              <button key={t.key} onClick={() => { setTab(t.key); setSelectedId(null) }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all"
                style={{
                  background: active ? t.color : 'transparent',
                  color: active ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
                }}>
                <t.icon size={11} />
                {t.label}
              </button>
            )
          })}
        </div>

        {['Viloyat', 'Tuman', 'MFY'].map(f => (
          <button key={f} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border"
            style={{
              background: dark ? 'rgba(100,140,200,0.08)' : 'rgba(30,58,95,0.04)',
              borderColor: dark ? 'rgba(100,140,200,0.2)' : 'rgba(30,58,95,0.12)',
              color: dark ? '#94a3b8' : '#64748b',
            }}>
            {f} <ChevronDown size={10} />
          </button>
        ))}
        <div className="flex-1 min-w-[60px]" />
        {['Heat overlay', 'Nosozliklar', '🔮 Bashorat'].map(b => (
          <button key={b} className="px-3 py-1 rounded-lg text-xs font-semibold"
            style={{
              background: b === 'Heat overlay' ? `linear-gradient(135deg,${tabColor},${tabColor}cc)` : (dark ? 'rgba(100,140,200,0.12)' : '#f1f5f9'),
              color: b === 'Heat overlay' ? '#fff' : (dark ? '#94a3b8' : '#475569'),
            }}>
            {b}
          </button>
        ))}
      </div>

      {/* ── 3-column body ── */}
      <div className="flex flex-1 gap-3 px-4 pb-4 min-h-0 overflow-auto">

        {/* ── LEFT COLUMN ── */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-3">

          {/* KPI cards */}
          {kpiCards.map(k => (
            <div key={k.label} className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">{k.label}</span>
                <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                  style={{ background: dark ? `${k.color}25` : `${k.color}18` }}>
                  <k.Icon size={12} style={{ color: k.color }} />
                </div>
              </div>
              <div className="text-2xl font-black" style={{ color: k.color }}>{k.value}</div>
              <div className="text-xs text-slate-400 mt-0.5">{k.sub}</div>
            </div>
          ))}

          {/* Ogohlantirishlar */}
          <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
              <AlertTriangle size={12} style={{ color: '#dc2626' }} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Ogohlantirishlar</span>
            </div>
            <div className="p-2 space-y-2">
              {tab === 'qozonxona' && [
                { name: "Temiryo'l qozonxona-2", detail: 'Bosim 1.4 bar · Chiqish 57°C pasaygan', color: '#dc2626', pulse: true },
                { name: 'Navbahor sektori',       detail: 'Datchik tebranishi kuzatilmoqda',         color: '#d97706', pulse: false },
                { name: 'Yangi hayot MFY',        detail: 'Rezident shikoyatlari — harorat past',    color: '#d97706', pulse: false },
              ].map((a, i) => (
                <div key={i} className="rounded-lg p-2 text-xs" style={{ background: dark ? `${a.color}18` : `${a.color}10`, borderLeft: `3px solid ${a.color}` }}>
                  <div className="flex items-center gap-1.5 font-semibold" style={{ color: a.color }}>
                    {a.pulse && <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: a.color }} />}
                    {a.name}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{a.detail}</div>
                </div>
              ))}
              {tab === 'xona' && [
                { name: "Bobur ko'chasi 3-bino", detail: "Harorat 15.9°C — 6° past normadan, shikoyat bor", color: '#dc2626', pulse: true },
                { name: 'Guliston poliklinika',   detail: 'Harorat 19.1°C — qozonxona sozlamasi kerak',     color: '#d97706', pulse: false },
                { name: "Temiryo'l 1-bino",       detail: 'Harorat 18.2°C, namlik 48% — monitoring',       color: '#2563eb', pulse: false },
              ].map((a, i) => (
                <div key={i} className="rounded-lg p-2 text-xs" style={{ background: dark ? `${a.color}18` : `${a.color}10`, borderLeft: `3px solid ${a.color}` }}>
                  <div className="flex items-center gap-1.5 font-semibold" style={{ color: a.color }}>
                    {a.pulse && <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: a.color }} />}
                    {a.name}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{a.detail}</div>
                </div>
              ))}
              {tab === 'tuproq' && [
                { name: 'Bobur xiyoboni',      detail: 'Namlik 35% — kritik quruq, sug\'orish zarur', color: '#dc2626', pulse: true },
                { name: "Zona A — Qishloq xo'j.", detail: 'Namlik 42% — quruq, sug\'orish tavsiya',  color: '#d97706', pulse: false },
              ].map((a, i) => (
                <div key={i} className="rounded-lg p-2 text-xs" style={{ background: dark ? `${a.color}18` : `${a.color}10`, borderLeft: `3px solid ${a.color}` }}>
                  <div className="flex items-center gap-1.5 font-semibold" style={{ color: a.color }}>
                    {a.pulse && <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: a.color }} />}
                    {a.name}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{a.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── CENTER COLUMN ── */}
        <div className="flex-1 min-w-0 flex flex-col gap-3">

          {/* Map + layer toggles */}
          <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2 flex-wrap">
              <MapPin size={13} style={{ color: tabColor }} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {tab === 'qozonxona' ? 'Issiqlik xaritasi' : tab === 'xona' ? 'Xona harorati xaritasi' : 'Tuproq harorati xaritasi'}
              </span>
              <div className="flex flex-wrap gap-1 ml-1">
                {layers.map(l => (
                  <button key={l.key} onClick={() => setActiveLayer(l.key)}
                    className="px-2 py-0.5 rounded-md text-xs font-medium transition-all"
                    style={{
                      background: activeLayer === l.key ? tabColor : (dark ? 'rgba(100,140,200,0.1)' : '#f1f5f9'),
                      color: activeLayer === l.key ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
                    }}>
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Xarita */}
            <div className="relative" style={{ height: 260 }}>
              <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />
              {/* Legend */}
              <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-lg px-2.5 py-1.5 pointer-events-none"
                style={{ background: 'rgba(0,0,0,0.52)', backdropFilter: 'blur(8px)', zIndex: 10 }}>
                {tab === 'qozonxona' && Object.entries(BOILER_HOLAT).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: v.color }} />
                    <span className="text-xs text-white">{v.label}</span>
                  </div>
                ))}
                {tab === 'xona' && Object.entries(ROOM_HOLAT).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: v.color }} />
                    <span className="text-xs text-white">{v.label}</span>
                  </div>
                ))}
                {tab === 'tuproq' && Object.entries(SOIL_HOLAT).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: v.color }} />
                    <span className="text-xs text-white">{v.label}</span>
                  </div>
                ))}
              </div>
              {/* Alert badge */}
              <div className="absolute top-2 right-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 pointer-events-none"
                style={{ background: `${tabColor}dd`, backdropFilter: 'blur(8px)', zIndex: 10 }}>
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span className="text-xs text-white font-semibold">
                  {tab === 'qozonxona' ? 'Nosozlik markeri' : tab === 'xona' ? 'Sovuq xona' : 'Quruq zona'}
                </span>
              </div>

              {/* Selected popup */}
              {selectedId !== null && (() => {
                if (tab === 'qozonxona') {
                  const b = BOILERS.find(x => x.id === selectedId)
                  if (!b) return null
                  const cfg = BOILER_HOLAT[b.holat]
                  return (
                    <div className="absolute bottom-12 left-2 rounded-xl px-3 py-2.5 shadow-xl"
                      style={{ background: dark ? 'rgba(15,23,42,0.97)' : 'rgba(255,255,255,0.98)', border: `1px solid ${cfg.color}55`, zIndex: 10, minWidth: 200 }}>
                      <button onClick={() => setSelectedId(null)} className="absolute top-1.5 right-2 text-slate-400 hover:text-slate-600 text-sm">✕</button>
                      <div className="text-xs font-bold mb-1.5" style={{ color: cfg.color }}>{b.name}</div>
                      <div className="flex gap-3">
                        <div className="text-xs text-slate-400">Kirish: <span className="font-bold text-red-500">{b.kirish}°C</span></div>
                        <div className="text-xs text-slate-400">Chiqish: <span className="font-bold" style={{ color: cfg.color }}>{b.chiqish}°C</span></div>
                        <div className="text-xs text-slate-400">Bosim: <span className="font-bold text-blue-500">{b.bosim} bar</span></div>
                      </div>
                    </div>
                  )
                }
                if (tab === 'xona') {
                  const r = ROOMS.find(x => x.id === selectedId)
                  if (!r) return null
                  const cfg = ROOM_HOLAT[r.holat]
                  return (
                    <div className="absolute bottom-12 left-2 rounded-xl px-3 py-2.5 shadow-xl"
                      style={{ background: dark ? 'rgba(15,23,42,0.97)' : 'rgba(255,255,255,0.98)', border: `1px solid ${cfg.color}55`, zIndex: 10, minWidth: 200 }}>
                      <button onClick={() => setSelectedId(null)} className="absolute top-1.5 right-2 text-slate-400 hover:text-slate-600 text-sm">✕</button>
                      <div className="text-xs font-bold mb-1.5" style={{ color: cfg.color }}>{r.name}</div>
                      <div className="flex gap-3">
                        <div className="text-xs text-slate-400">Harorat: <span className="font-bold" style={{ color: cfg.color }}>{r.harorat}°C</span></div>
                        <div className="text-xs text-slate-400">Maqsad: <span className="font-bold text-green-500">{r.target}°C</span></div>
                        <div className="text-xs text-slate-400">Namlik: <span className="font-bold text-blue-500">{r.namlik}%</span></div>
                      </div>
                    </div>
                  )
                }
                const s = SOIL.find(x => x.id === selectedId)
                if (!s) return null
                const cfg = SOIL_HOLAT[s.holat]
                return (
                  <div className="absolute bottom-12 left-2 rounded-xl px-3 py-2.5 shadow-xl"
                    style={{ background: dark ? 'rgba(15,23,42,0.97)' : 'rgba(255,255,255,0.98)', border: `1px solid ${cfg.color}55`, zIndex: 10, minWidth: 200 }}>
                    <button onClick={() => setSelectedId(null)} className="absolute top-1.5 right-2 text-slate-400 hover:text-slate-600 text-sm">✕</button>
                    <div className="text-xs font-bold mb-1.5" style={{ color: cfg.color }}>{s.name}</div>
                    <div className="flex gap-3">
                      <div className="text-xs text-slate-400">Harorat: <span className="font-bold" style={{ color: cfg.color }}>{s.harorat}°C</span></div>
                      <div className="text-xs text-slate-400">Namlik: <span className="font-bold text-blue-500">{s.namlik}%</span></div>
                      <div className="text-xs text-slate-400">Chuqurlik: <span className="font-bold text-slate-500">{s.chuqurlik}sm</span></div>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Footer stats */}
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700 grid grid-cols-4 gap-1">
              {tab === 'qozonxona' && [
                { val: '124', label: 'Faol sensor',        color: '#2563eb' },
                { val: '03',  label: 'Kritik nuqta',       color: '#dc2626' },
                { val: '11',  label: 'Uy shikoyati',       color: '#d97706' },
                { val: '87%', label: 'Barqarorlik indeksi',color: '#16a34a' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-base font-black" style={{ color: s.color }}>{s.val}</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">{s.label}</div>
                </div>
              ))}
              {tab === 'xona' && [
                { val: '6',    label: 'Xona sensori',   color: '#2563eb' },
                { val: '02',   label: 'Kritik xona',    color: '#dc2626' },
                { val: '15.9°',label: 'Eng sovuq',      color: '#dc2626' },
                { val: '22°',  label: 'Maqsad harorat', color: '#16a34a' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-base font-black" style={{ color: s.color }}>{s.val}</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">{s.label}</div>
                </div>
              ))}
              {tab === 'tuproq' && [
                { val: '5',   label: 'Tuproq sensori', color: '#16a34a' },
                { val: '02',  label: 'Quruq zona',     color: '#d97706' },
                { val: '35%', label: 'Eng past namlik',color: '#dc2626' },
                { val: '11°', label: "O'rtacha harorat",color: '#16a34a' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-base font-black" style={{ color: s.color }}>{s.val}</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Data table */}
          <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
              <Gauge size={13} style={{ color: tabColor }} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {tab === 'qozonxona' ? 'Qozonxona jadvali — Harorat va bosim nazorati'
                  : tab === 'xona'  ? 'Xona harorati jadvali — Binolar bo\'yicha'
                  : 'Tuproq harorati jadvali — Zona bo\'yicha'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700/60">
                    {tab === 'qozonxona' && ['Qozonxona', 'Kirish', 'Chiqish', 'Holat', 'Bosim'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                    ))}
                    {tab === 'xona' && ['Bino / xona', 'Harorat', 'Maqsad', 'Namlik', 'Holat'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                    ))}
                    {tab === 'tuproq' && ['Zona', 'Harorat', 'Namlik', 'Chuqurlik', 'Holat'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tab === 'qozonxona' && BOILERS.map((b, i) => {
                    const cfg = BOILER_HOLAT[b.holat]
                    return (
                      <tr key={i} className="border-b border-slate-50 dark:border-slate-700/40 hover:bg-slate-50/60 dark:hover:bg-slate-700/20 transition-colors">
                        <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">{b.name}</td>
                        <td className="px-3 py-2 font-bold text-red-500">{b.kirish}°C</td>
                        <td className="px-3 py-2 font-bold" style={{ color: cfg.color }}>{b.chiqish}°C</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold"
                            style={{ background: dark ? `${cfg.color}22` : cfg.bg, color: cfg.color }}>
                            {cfg.label}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">{b.bosim} bar</td>
                      </tr>
                    )
                  })}
                  {tab === 'xona' && ROOMS.map((r, i) => {
                    const cfg = ROOM_HOLAT[r.holat]
                    const diff = r.harorat - r.target
                    return (
                      <tr key={i} className="border-b border-slate-50 dark:border-slate-700/40 hover:bg-slate-50/60 dark:hover:bg-slate-700/20 transition-colors">
                        <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">{r.name}</td>
                        <td className="px-3 py-2 font-bold" style={{ color: cfg.color }}>{r.harorat}°C</td>
                        <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{r.target}°C
                          <span className="ml-1 text-xs" style={{ color: diff < -2 ? '#dc2626' : diff > 1 ? '#d97706' : '#16a34a' }}>
                            ({diff > 0 ? '+' : ''}{diff.toFixed(1)}°)
                          </span>
                        </td>
                        <td className="px-3 py-2 font-semibold" style={{ color: r.namlik < 45 ? '#dc2626' : r.namlik > 65 ? '#2563eb' : '#16a34a' }}>
                          {r.namlik}%
                        </td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold"
                            style={{ background: dark ? `${cfg.color}22` : cfg.bg, color: cfg.color }}>
                            {cfg.label}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                  {tab === 'tuproq' && SOIL.map((s, i) => {
                    const cfg = SOIL_HOLAT[s.holat]
                    return (
                      <tr key={i} className="border-b border-slate-50 dark:border-slate-700/40 hover:bg-slate-50/60 dark:hover:bg-slate-700/20 transition-colors">
                        <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">{s.name}</td>
                        <td className="px-3 py-2 font-bold" style={{ color: s.harorat < 10 ? '#2563eb' : '#16a34a' }}>{s.harorat}°C</td>
                        <td className="px-3 py-2 font-bold" style={{ color: s.namlik < 40 ? '#dc2626' : s.namlik < 55 ? '#d97706' : '#16a34a' }}>{s.namlik}%</td>
                        <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{s.chuqurlik} sm</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold"
                            style={{ background: dark ? `${cfg.color}22` : cfg.bg, color: cfg.color }}>
                            {cfg.label}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Logs + chart */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
                <Clock size={12} style={{ color: '#64748b' }} />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Texnik loglar</span>
              </div>
              <div className="p-3 space-y-3">
                {LOGS.map((log, i) => (
                  <div key={i} className="flex gap-2">
                    <div className="text-xs font-mono font-bold text-slate-400 whitespace-nowrap pt-0.5">{log.time}</div>
                    <div className="border-l-2 border-amber-300 pl-2">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">{log.title}</div>
                      <div className="text-xs text-slate-400 leading-relaxed">{log.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 7-kun chart */}
            <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
                <Activity size={12} style={{ color: tabColor }} />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  7 kunlik{tab === 'qozonxona' ? ' harorat trendi' : tab === 'xona' ? ' xona harorati' : ' tuproq harorati'}
                </span>
              </div>
              <div className="p-3 flex items-end gap-1.5 h-28">
                {temps.map((t, i) => {
                  const pct = (t / maxT) * 100
                  const c = tab === 'qozonxona'
                    ? (t < 58 ? '#dc2626' : t < 63 ? '#f97316' : '#16a34a')
                    : tab === 'xona'
                    ? (t < 18 ? '#dc2626' : t < 20 ? '#d97706' : '#16a34a')
                    : (t < 9 ? '#2563eb' : t < 11 ? '#d97706' : '#16a34a')
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-xs font-bold" style={{ color: c }}>{t}°</span>
                      <div className="w-full rounded-t-sm" style={{ height: `${pct * 0.6 + 15}px`, background: c, opacity: 0.85 }} />
                      <span className="text-xs text-slate-400">{DAYS[i]}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN — AI panel ── */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-3">
          <div className="flex-1 rounded-xl overflow-hidden shadow-sm border" style={{
            background: dark ? 'rgba(120,53,15,0.25)' : '#fff7ed',
            borderColor: dark ? 'rgba(217,119,6,0.3)' : 'rgba(217,119,6,0.25)',
          }}>
            <div className="px-3 py-2.5 flex items-center gap-2" style={{ background: dark ? 'rgba(217,119,6,0.15)' : '#fef3c7' }}>
              <Zap size={14} style={{ color: '#d97706' }} />
              <span className="text-xs font-bold" style={{ color: '#92400e' }}>AI Issiqlik yordamchi</span>
            </div>
            <div className="p-3 space-y-3">
              {AI_QA[tab].map((qa, i) => (
                <div key={i} className="space-y-1">
                  <div className="text-xs font-semibold px-2 py-1.5 rounded-lg"
                    style={{ background: dark ? 'rgba(217,119,6,0.15)' : '#fef3c7', color: dark ? '#fbbf24' : '#92400e' }}>
                    {qa.q}
                  </div>
                  <div className="text-xs px-2 py-1.5 rounded-lg"
                    style={{ background: dark ? 'rgba(30,58,95,0.15)' : '#f0f9ff', color: dark ? '#94a3b8' : '#475569' }}>
                    {qa.a}
                  </div>
                </div>
              ))}

              <div className="mt-2">
                <input
                  value={aiMsg} onChange={e => setAiMsg(e.target.value)}
                  placeholder="Savol yozing..."
                  className="w-full text-xs px-3 py-2 rounded-lg border outline-none"
                  style={{
                    background: dark ? 'rgba(255,255,255,0.05)' : '#fff',
                    borderColor: dark ? 'rgba(217,119,6,0.3)' : 'rgba(217,119,6,0.3)',
                    color: dark ? '#e2e8f0' : '#1e293b',
                  }}
                />
                <div className="flex gap-2 mt-2">
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold"
                    style={{ background: dark ? 'rgba(217,119,6,0.2)' : '#fef3c7', color: '#92400e' }}>
                    <Mic size={11} /> Mikrofon
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold text-white"
                    style={{ background: 'linear-gradient(135deg,#d97706,#b45309)' }}>
                    <Zap size={11} /> Tahlil
                  </button>
                </div>
              </div>

              <div className="pt-1 border-t border-amber-200/40">
                <div className="text-xs font-bold mb-2" style={{ color: '#92400e' }}>Tez tavsiyalar</div>
                {(tab === 'qozonxona' ? [
                  "Temiryo'l nazoratini kuchaytiring",
                  '124 sensordan 3 tasini kalibrlash kerak',
                  'Navbahor sektorida preventiv tekshiruv rejalashtiring',
                ] : tab === 'xona' ? [
                  "Bobur ko'chasi 3-binoga qo'shimcha isitish",
                  "Poliklinikada qozonxona sozlamasini tekshiring",
                  "Barcha xonalardagi namlikni 50–60% ga keltiring",
                ] : [
                  "Bobur xiyobonini zudlik bilan sug'oring",
                  "Zona A — Qishloq xo'jaligida avtomatik sug'orish o'rnating",
                  "Barcha sensorlarda namlik bo'yicha ogohlantirish chegarasini 45% ga belgilang",
                ]).map((t, i) => (
                  <div key={i} className="text-xs px-2 py-1.5 rounded-lg mb-1 cursor-pointer"
                    style={{ background: dark ? 'rgba(217,119,6,0.1)' : '#fef9c3', color: dark ? '#fbbf24' : '#78350f' }}>
                    {i + 1}. {t}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Layers panel */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className="flex items-center gap-2 mb-2">
              <Layers size={12} style={{ color: '#64748b' }} />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Faol qatlamlar</span>
            </div>
            {[
              ['Harorat',   tabColor,  true],
              ['Qozonxona', '#d97706', true],
              ['Sensorlar', '#2563eb', false],
              ['Bosim',     '#16a34a', false],
            ].map(([l, c, a]) => (
              <div key={l as string} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: c as string, opacity: a ? 1 : 0.35 }} />
                  <span className="text-xs text-slate-600 dark:text-slate-300">{l as string}</span>
                </div>
                <div className="w-6 h-3 rounded-full" style={{ background: a ? tabColor : '#e2e8f0' }}>
                  <div className="w-2.5 h-2.5 rounded-full bg-white shadow-sm"
                    style={{ transform: `translateX(${a ? '14px' : '1px'})`, marginTop: '1px', transition: 'transform 0.2s' }} />
                </div>
              </div>
            ))}
          </div>

          {/* Sensor status */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className="flex items-center gap-2 mb-2">
              <Wifi size={12} style={{ color: '#2563eb' }} />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Sensor holati</span>
            </div>
            {tab === 'qozonxona' && [
              { label: 'Online',     val: 119, color: '#16a34a' },
              { label: 'Offline',    val: 3,   color: '#dc2626' },
              { label: 'Kalibrlash', val: 2,   color: '#d97706' },
            ].map(s => (
              <div key={s.label} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                  <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
                </div>
                <span className="text-xs font-bold" style={{ color: s.color }}>{s.val}</span>
              </div>
            ))}
            {tab === 'xona' && [
              { label: 'Online',  val: 5, color: '#16a34a' },
              { label: 'Offline', val: 1, color: '#dc2626' },
            ].map(s => (
              <div key={s.label} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                  <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
                </div>
                <span className="text-xs font-bold" style={{ color: s.color }}>{s.val}</span>
              </div>
            ))}
            {tab === 'tuproq' && [
              { label: 'Online',  val: 4, color: '#16a34a' },
              { label: 'Offline', val: 1, color: '#dc2626' },
            ].map(s => (
              <div key={s.label} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                  <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
                </div>
                <span className="text-xs font-bold" style={{ color: s.color }}>{s.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
