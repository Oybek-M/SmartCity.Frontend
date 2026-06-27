import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Flame, AlertTriangle, Activity, Clock, Gauge, MapPin,
  Wifi, Mic, Zap, ChevronDown, Layers, Thermometer, Droplets, Leaf,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import { api } from '../lib/api'
import type { Sensor, PagedResult } from '../types'
import ModuleMap from '../components/ModuleMap'
import type { ModuleMapMarker } from '../components/ModuleMap'

// Andijan center coordinate (used as base for sensor map markers)
const ANDIJAN: [number, number] = [40.7696, 72.3443]
function sensorCoords(idx: number): [number, number] {
  return [ANDIJAN[0] + (idx % 5 - 2) * 0.006, ANDIJAN[1] + (Math.floor(idx / 5) - 2) * 0.006]
}

type TabKey = 'qozonxona' | 'xona' | 'tuproq'

const TABS: { key: TabKey; label: string; icon: React.ElementType; color: string }[] = [
  { key: 'qozonxona', label: 'Qozonxona harorati', icon: Flame,       color: '#dc2626' },
  { key: 'xona',      label: 'Xona harorati',       icon: Thermometer, color: '#2563eb' },
  { key: 'tuproq',    label: 'Tuproq xarorati',     icon: Leaf,        color: '#16a34a' },
]

const DAYS  = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
const TEMPS_BOILER = [62, 58, 64, 71, 68, 57, 60]
const TEMPS_ROOM   = [19, 18, 20, 21, 20, 17, 18]
const TEMPS_SOIL   = [10,  9, 11, 13, 12, 10, 11]

const AI_QA: Record<TabKey, { q: string; a: string }[]> = {
  qozonxona: [
    { q: 'Issiqlik tizimi holatini tahlil qiling', a: 'WaterTemp sensorlari asosida tahlil: past haroratli sensorlarga e\'tibor bering va offline sensorlarni tekshiring.' },
    { q: 'Qaysi hududda harorat tushgan?', a: 'Sensor holati jadvalida eng past haroratli va offline sensorlarni aniqlang.' },
  ],
  xona: [
    { q: 'Eng sovuq xona qayerda?', a: 'DHT22 sensorlari asosida: 18°C dan past haroratli xonalar kritik hisoblanadi.' },
    { q: 'Namlik darajasi qanday?', a: 'Optimal namlik 50–60%. 40% dan past yoki 70% dan yuqori bo\'lsa — ogohlantirish.' },
  ],
  tuproq: [
    { q: 'Sug\'orishni qayerda kuchaytirish kerak?', a: 'Namlik 40% dan past bo\'lgan tuproq sensorlari joylashgan hududlar.' },
    { q: 'Tuproq harorati o\'simliklar uchun qulaymi?', a: 'SoilMoisture sensorlari namlik darajasini ko\'rsatadi. 40–80% optimal diapazon.' },
  ],
}

const LOGS = [
  { time: '08:36', title: 'Sensor holati yangilandi',    desc: 'Tizim avtomatik ravishda haqiqiy sensor ma\'lumotlarini olmoqda (30 soniyada bir).' },
  { time: '08:02', title: "API bilan aloqa o'rnatildi",  desc: 'Barcha sensorlar ro\'yxati muvaffaqiyatli yuklandi.' },
  { time: '07:29', title: 'Offline sensorlar aniqlandi', desc: 'Offline sensorlarga alohida e\'tibor bering va ularni qayta ulang.' },
]

function fmtTemp(v: number | null | undefined): string {
  return v != null ? `${v.toFixed(1)}°C` : '—'
}
function fmtPct(v: number | null | undefined): string {
  return v != null ? `${v.toFixed(0)}%` : '—'
}

export default function IssiqlikNazoratPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const [tab, setTab]           = useState<TabKey>('qozonxona')
  const [activeLayer, setActiveLayer] = useState('harorat')
  const [aiMsg, setAiMsg]       = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const tabColor = TABS.find(t => t.key === tab)!.color

  // ── Real sensor data ──────────────────────────────────────────────────────────
  const { data: sensorData, isLoading } = useQuery({
    queryKey: ['issiqlik-sensors'],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', { params: { pageSize: 200 } }).then(r => r.data),
    refetchInterval: 30_000,
  })
  const allSensors = sensorData?.items ?? []

  const waterSensors = useMemo(() => allSensors.filter(s => s.sensorType === 'WaterTemp'),    [allSensors])
  const roomSensors  = useMemo(() => allSensors.filter(s => s.sensorType === 'DHT22'),        [allSensors])
  const soilSensors  = useMemo(() => allSensors.filter(s => s.sensorType === 'SoilMoisture'), [allSensors])

  const currentSensors: Sensor[] = tab === 'qozonxona' ? waterSensors
                                 : tab === 'xona'      ? roomSensors
                                 : soilSensors

  const onlineCount  = currentSensors.filter(s => s.isOnline).length
  const offlineCount = currentSensors.length - onlineCount

  // ── Map markers ───────────────────────────────────────────────────────────────
  const markers: ModuleMapMarker[] = useMemo(() =>
    currentSensors.map((s, i) => ({
      id: s.id,
      coords: sensorCoords(i),
      color: s.isOnline ? '#16a34a' : '#dc2626',
      label: s.locationDesc ?? s.roomName ?? s.serialNumber,
      balloonContent: tab === 'qozonxona'
        ? `${s.locationDesc ?? s.serialNumber} — ${fmtTemp(s.latestWaterTemperature)}`
        : tab === 'xona'
        ? `${s.locationDesc ?? s.roomName ?? s.serialNumber} — ${fmtTemp(s.latestTemp)} / ${fmtPct(s.latestHumidity)}`
        : `${s.locationDesc ?? s.serialNumber} — ${fmtPct(s.latestSoilMoisture)}`,
    }))
  , [currentSensors, tab])

  // ── KPI cards ────────────────────────────────────────────────────────────────
  const kpiCards = useMemo(() => {
    if (tab === 'qozonxona') {
      const vals    = waterSensors.filter(s => s.latestWaterTemperature != null).map(s => s.latestWaterTemperature!)
      const avg     = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
      const min     = vals.length ? Math.min(...vals) : null
      const alerts  = waterSensors.filter(s => !s.isOnline || (s.latestWaterTemperature != null && s.latestWaterTemperature < 60)).length
      return [
        { value: `${waterSensors.length}`, sub: `${offlineCount} ta offline`,                        label: 'Suv harorat sensorlari', color: '#2563eb', Icon: Gauge },
        { value: avg != null ? `${avg.toFixed(0)}°` : '—', sub: 'O\'rtacha',                        label: 'Suv harorati',           color: '#16a34a', Icon: Thermometer },
        { value: min != null ? `${min.toFixed(0)}°` : '—', sub: 'Eng past ko\'rsatkich',            label: 'Min harorat',            color: '#d97706', Icon: Activity },
        { value: `${alerts}`, sub: alerts > 0 ? 'Chegaradan past / offline' : 'Hammasi normal',     label: 'Ogohlantirishlar',       color: alerts > 0 ? '#dc2626' : '#16a34a', Icon: AlertTriangle },
      ]
    }
    if (tab === 'xona') {
      const vals      = roomSensors.filter(s => s.latestTemp != null).map(s => s.latestTemp!)
      const avg       = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
      const min       = vals.length ? Math.min(...vals) : null
      const humAlerts = roomSensors.filter(s => s.latestHumidity != null && (s.latestHumidity < 40 || s.latestHumidity > 70)).length
      return [
        { value: `${roomSensors.length}`,                                            sub: `${offlineCount} ta offline`,                              label: 'Xona sensorlari', color: '#2563eb', Icon: Thermometer },
        { value: avg != null ? `${avg.toFixed(1)}°` : '—',                          sub: 'O\'rtacha harorat',                                       label: 'Xona harorati',   color: '#16a34a', Icon: Activity },
        { value: min != null ? `${min.toFixed(1)}°` : '—',                          sub: 'Eng sovuq xona',                                          label: 'Min harorat',     color: '#dc2626', Icon: Flame },
        { value: `${humAlerts}`, sub: humAlerts > 0 ? '40% dan past / 70% dan yuq.' : 'Hammasi normal', label: 'Namlik ogohlant.', color: humAlerts > 0 ? '#d97706' : '#16a34a', Icon: Droplets },
      ]
    }
    const vals    = soilSensors.filter(s => s.latestSoilMoisture != null).map(s => s.latestSoilMoisture!)
    const avg     = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
    const min     = vals.length ? Math.min(...vals) : null
    const dry     = soilSensors.filter(s => s.latestSoilMoisture != null && s.latestSoilMoisture < 40).length
    return [
      { value: `${soilSensors.length}`,                        sub: `${offlineCount} ta offline`,             label: 'Tuproq sensorlari', color: '#16a34a', Icon: Leaf },
      { value: avg != null ? `${avg.toFixed(0)}%` : '—',       sub: 'O\'rtacha namlik',                       label: 'Tuproq namligi',    color: '#16a34a', Icon: Droplets },
      { value: min != null ? `${min.toFixed(0)}%` : '—',       sub: 'Eng past namlik',                        label: 'Min namlik',        color: '#d97706', Icon: AlertTriangle },
      { value: `${dry}`, sub: dry > 0 ? 'Sug\'orish zarur' : 'Hammasi normal',                               label: 'Quruq zona',        color: dry > 0 ? '#dc2626' : '#16a34a', Icon: AlertTriangle },
    ]
  }, [tab, waterSensors, roomSensors, soilSensors, offlineCount])

  // ── Alert list ───────────────────────────────────────────────────────────────
  const alertList = useMemo(() => {
    if (tab === 'qozonxona') {
      return waterSensors
        .filter(s => !s.isOnline || (s.latestWaterTemperature != null && s.latestWaterTemperature < 60))
        .slice(0, 3)
        .map(s => ({
          name:   s.locationDesc ?? s.serialNumber,
          detail: !s.isOnline ? 'Sensor offline' : `Suv harorat ${fmtTemp(s.latestWaterTemperature)} — past`,
          color:  !s.isOnline ? '#dc2626' : '#d97706',
          pulse:  !s.isOnline,
        }))
    }
    if (tab === 'xona') {
      return roomSensors
        .filter(s => !s.isOnline || (s.latestTemp != null && s.latestTemp < 18))
        .slice(0, 3)
        .map(s => ({
          name:   s.locationDesc ?? s.roomName ?? s.serialNumber,
          detail: !s.isOnline ? 'Sensor offline' : `Harorat ${fmtTemp(s.latestTemp)} — sovuq`,
          color:  !s.isOnline ? '#dc2626' : '#d97706',
          pulse:  !s.isOnline,
        }))
    }
    return soilSensors
      .filter(s => !s.isOnline || (s.latestSoilMoisture != null && s.latestSoilMoisture < 40))
      .slice(0, 3)
      .map(s => ({
        name:   s.locationDesc ?? s.serialNumber,
        detail: !s.isOnline ? 'Sensor offline' : `Namlik ${fmtPct(s.latestSoilMoisture)} — quruq`,
        color:  !s.isOnline ? '#dc2626' : '#d97706',
        pulse:  !s.isOnline,
      }))
  }, [tab, waterSensors, roomSensors, soilSensors])

  // ── Footer stats ─────────────────────────────────────────────────────────────
  const footerStats = useMemo(() => {
    if (tab === 'qozonxona') {
      const vals  = waterSensors.filter(s => s.latestWaterTemperature != null).map(s => s.latestWaterTemperature!)
      const avg   = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
      const alrt  = waterSensors.filter(s => !s.isOnline || (s.latestWaterTemperature != null && s.latestWaterTemperature < 60)).length
      return [
        { val: `${onlineCount}`,  label: 'Faol sensor',   color: '#2563eb' },
        { val: `${offlineCount}`, label: 'Offline sensor', color: '#dc2626' },
        { val: `${alrt}`,         label: 'Ogohlantirish',  color: '#d97706' },
        { val: avg != null ? `${avg.toFixed(0)}°` : '—', label: 'O\'rtacha harorat', color: '#16a34a' },
      ]
    }
    if (tab === 'xona') {
      const vals  = roomSensors.filter(s => s.latestTemp != null).map(s => s.latestTemp!)
      const min   = vals.length ? Math.min(...vals) : null
      return [
        { val: `${roomSensors.length}`,                               label: 'Xona sensori',    color: '#2563eb' },
        { val: `${offlineCount}`,                                     label: 'Offline',          color: '#dc2626' },
        { val: min != null ? `${min.toFixed(1)}°` : '—',             label: 'Eng sovuq',        color: '#dc2626' },
        { val: '22°',                                                  label: 'Maqsad harorat',  color: '#16a34a' },
      ]
    }
    const vals  = soilSensors.filter(s => s.latestSoilMoisture != null).map(s => s.latestSoilMoisture!)
    const min   = vals.length ? Math.min(...vals) : null
    const avg   = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
    return [
      { val: `${soilSensors.length}`,                             label: 'Tuproq sensori',  color: '#16a34a' },
      { val: `${soilSensors.filter(s => s.latestSoilMoisture != null && s.latestSoilMoisture < 40).length}`, label: 'Quruq zona', color: '#d97706' },
      { val: min != null ? `${min.toFixed(0)}%` : '—',           label: 'Eng past namlik', color: '#dc2626' },
      { val: avg != null ? `${avg.toFixed(0)}%` : '—',           label: 'O\'rtacha namlik',color: '#16a34a' },
    ]
  }, [tab, waterSensors, roomSensors, soilSensors, onlineCount, offlineCount])

  const temps = tab === 'qozonxona' ? TEMPS_BOILER : tab === 'xona' ? TEMPS_ROOM : TEMPS_SOIL
  const maxT  = Math.max(...temps)

  const card = dark
    ? 'bg-slate-800/80 border-slate-600/40 text-slate-100'
    : 'bg-white/90 border-white/60 text-slate-800'

  const layers = [
    { key: 'harorat', label: 'Harorat overlay' },
    { key: 'sensor',  label: `Sensor: ${currentSensors.length}` },
    { key: 'online',  label: `Online: ${onlineCount}` },
    { key: 'offline', label: `Offline: ${offlineCount}` },
  ]

  const selectedSensor = selectedId != null ? currentSensors.find(s => s.id === selectedId) ?? null : null

  return (
    <div className="flex flex-col h-full" style={{ minHeight: 0 }}>

      {/* ── Top filter bar ── */}
      <div className={`mx-4 mt-4 mb-2 backdrop-blur-md border rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-sm ${card}`}>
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
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`backdrop-blur-md border rounded-xl p-3 shadow-sm animate-pulse ${card}`}>
                  <div className="h-3 w-24 rounded mb-2" style={{ background: dark ? '#334155' : '#e2e8f0' }} />
                  <div className="h-7 w-16 rounded mb-1" style={{ background: dark ? '#334155' : '#e2e8f0' }} />
                  <div className="h-2 w-20 rounded" style={{ background: dark ? '#1e293b' : '#f1f5f9' }} />
                </div>
              ))
            : kpiCards.map(k => (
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
            ))
          }

          {/* Ogohlantirishlar */}
          <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
              <AlertTriangle size={12} style={{ color: '#dc2626' }} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Ogohlantirishlar</span>
            </div>
            <div className="p-2 space-y-2">
              {alertList.length === 0
                ? (
                  <div className="text-xs text-center text-slate-400 py-3">
                    {isLoading ? 'Yuklanmoqda...' : 'Ogohlantirish yo\'q ✓'}
                  </div>
                )
                : alertList.map((a, i) => (
                  <div key={i} className="rounded-lg p-2 text-xs" style={{ background: dark ? `${a.color}18` : `${a.color}10`, borderLeft: `3px solid ${a.color}` }}>
                    <div className="flex items-center gap-1.5 font-semibold" style={{ color: a.color }}>
                      {a.pulse && <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: a.color }} />}
                      {a.name}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{a.detail}</div>
                  </div>
                ))
              }
            </div>
          </div>
        </div>

        {/* ── CENTER COLUMN ── */}
        <div className="flex-1 min-w-0 flex flex-col gap-3">

          {/* Map */}
          <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2 flex-wrap">
              <MapPin size={13} style={{ color: tabColor }} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {tab === 'qozonxona' ? 'Suv harorat sensorlari xaritasi' : tab === 'xona' ? 'Xona harorati xaritasi' : 'Tuproq namligi xaritasi'}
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

            <div className="relative" style={{ height: 260 }}>
              <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />

              {/* Legend */}
              <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-lg px-2.5 py-1.5 pointer-events-none"
                style={{ background: 'rgba(0,0,0,0.52)', backdropFilter: 'blur(8px)', zIndex: 10 }}>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-xs text-white">Online</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-xs text-white">Offline</span>
                </div>
              </div>

              {/* Live badge */}
              <div className="absolute top-2 right-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 pointer-events-none"
                style={{ background: `${tabColor}dd`, backdropFilter: 'blur(8px)', zIndex: 10 }}>
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span className="text-xs text-white font-semibold">
                  {isLoading ? 'Yuklanmoqda...' : `${onlineCount}/${currentSensors.length} online`}
                </span>
              </div>

              {/* Selected sensor popup */}
              {selectedSensor && (
                <div className="absolute bottom-12 left-2 rounded-xl px-3 py-2.5 shadow-xl"
                  style={{ background: dark ? 'rgba(15,23,42,0.97)' : 'rgba(255,255,255,0.98)', border: `1px solid ${tabColor}55`, zIndex: 10, minWidth: 200 }}>
                  <button onClick={() => setSelectedId(null)} className="absolute top-1.5 right-2 text-slate-400 hover:text-slate-600 text-sm">✕</button>
                  <div className="text-xs font-bold mb-1.5" style={{ color: tabColor }}>
                    {selectedSensor.locationDesc ?? selectedSensor.roomName ?? selectedSensor.serialNumber}
                  </div>
                  <div className="flex gap-3 flex-wrap">
                    {tab === 'qozonxona' && (
                      <div className="text-xs text-slate-400">Harorat: <span className="font-bold" style={{ color: tabColor }}>{fmtTemp(selectedSensor.latestWaterTemperature)}</span></div>
                    )}
                    {tab === 'xona' && (<>
                      <div className="text-xs text-slate-400">Harorat: <span className="font-bold" style={{ color: tabColor }}>{fmtTemp(selectedSensor.latestTemp)}</span></div>
                      <div className="text-xs text-slate-400">Namlik: <span className="font-bold text-blue-500">{fmtPct(selectedSensor.latestHumidity)}</span></div>
                    </>)}
                    {tab === 'tuproq' && (
                      <div className="text-xs text-slate-400">Namlik: <span className="font-bold text-blue-500">{fmtPct(selectedSensor.latestSoilMoisture)}</span></div>
                    )}
                    <div className="text-xs text-slate-400">
                      Holat: <span className="font-bold" style={{ color: selectedSensor.isOnline ? '#16a34a' : '#dc2626' }}>
                        {selectedSensor.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer stats */}
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700 grid grid-cols-4 gap-1">
              {footerStats.map(s => (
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
                {tab === 'qozonxona' ? 'Suv harorat sensorlari jadvali'
                  : tab === 'xona'  ? 'Xona sensorlari jadvali'
                  : 'Tuproq namligi sensorlari jadvali'}
              </span>
            </div>
            <div className="overflow-x-auto">
              {isLoading ? (
                <div className="p-4 text-xs text-center text-slate-400 animate-pulse">Yuklanmoqda...</div>
              ) : currentSensors.length === 0 ? (
                <div className="p-4 text-xs text-center text-slate-400">
                  {tab === 'qozonxona' ? 'WaterTemp' : tab === 'xona' ? 'DHT22' : 'SoilMoisture'} sensor topilmadi
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700/60">
                      {tab === 'qozonxona' && ['Sensor', 'Joylashuv', 'Suv harorat', 'Holat', 'Oxirgi'].map(h => (
                        <th key={h} className="px-3 py-2 text-left font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                      ))}
                      {tab === 'xona' && ['Sensor', 'Joylashuv', 'Harorat', 'Namlik', 'Holat'].map(h => (
                        <th key={h} className="px-3 py-2 text-left font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                      ))}
                      {tab === 'tuproq' && ['Sensor', 'Joylashuv', 'Namlik', 'Holat', 'Oxirgi'].map(h => (
                        <th key={h} className="px-3 py-2 text-left font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentSensors.map((s) => {
                      const onColor = s.isOnline ? '#16a34a' : '#dc2626'
                      const statusLabel = s.isOnline ? 'Online' : 'Offline'
                      const bg = dark ? `${onColor}22` : (s.isOnline ? '#dcfce7' : '#fee2e2')
                      const oxirgi = s.latestReadingAt
                        ? new Date(s.latestReadingAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
                        : '—'
                      return (
                        <tr key={s.id} className="border-b border-slate-50 dark:border-slate-700/40 hover:bg-slate-50/60 dark:hover:bg-slate-700/20 transition-colors cursor-pointer"
                          onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}>
                          <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400">{s.serialNumber}</td>
                          <td className="px-3 py-2 text-slate-700 dark:text-slate-200 max-w-[140px] truncate">
                            {s.locationDesc ?? s.roomName ?? s.buildingName ?? '—'}
                          </td>
                          {tab === 'qozonxona' && <>
                            <td className="px-3 py-2 font-bold" style={{ color: s.latestWaterTemperature != null && s.latestWaterTemperature < 60 ? '#dc2626' : '#16a34a' }}>
                              {fmtTemp(s.latestWaterTemperature)}
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: bg, color: onColor }}>{statusLabel}</span>
                            </td>
                            <td className="px-3 py-2 text-slate-400">{oxirgi}</td>
                          </>}
                          {tab === 'xona' && <>
                            <td className="px-3 py-2 font-bold" style={{ color: s.latestTemp != null && s.latestTemp < 18 ? '#dc2626' : '#16a34a' }}>
                              {fmtTemp(s.latestTemp)}
                            </td>
                            <td className="px-3 py-2 font-semibold" style={{ color: s.latestHumidity != null && (s.latestHumidity < 40 || s.latestHumidity > 70) ? '#d97706' : '#16a34a' }}>
                              {fmtPct(s.latestHumidity)}
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: bg, color: onColor }}>{statusLabel}</span>
                            </td>
                          </>}
                          {tab === 'tuproq' && <>
                            <td className="px-3 py-2 font-bold" style={{ color: s.latestSoilMoisture != null && s.latestSoilMoisture < 40 ? '#dc2626' : s.latestSoilMoisture != null && s.latestSoilMoisture < 55 ? '#d97706' : '#16a34a' }}>
                              {fmtPct(s.latestSoilMoisture)}
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: bg, color: onColor }}>{statusLabel}</span>
                            </td>
                            <td className="px-3 py-2 text-slate-400">{oxirgi}</td>
                          </>}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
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
                  7 kunlik{tab === 'qozonxona' ? ' harorat trendi' : tab === 'xona' ? ' xona harorati' : ' tuproq namligi'}
                </span>
              </div>
              <div className="p-3 flex items-end gap-1.5 h-28">
                {temps.map((t, i) => {
                  const pct = (t / maxT) * 100
                  const c = tab === 'qozonxona'
                    ? (t < 58 ? '#dc2626' : t < 63 ? '#f97316' : '#16a34a')
                    : tab === 'xona'
                    ? (t < 18 ? '#dc2626' : t < 20 ? '#d97706' : '#16a34a')
                    : (t < 9  ? '#2563eb' : t < 11  ? '#d97706' : '#16a34a')
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-xs font-bold" style={{ color: c }}>{t}{tab === 'tuproq' ? '%' : '°'}</span>
                      <div className="w-full rounded-t-sm" style={{ height: `${pct * 0.6 + 15}px`, background: c, opacity: 0.85 }} />
                      <span className="text-xs text-slate-400">{DAYS[i]}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-3">

          {/* AI panel */}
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
                  'Offline sensorlarni qayta ulang',
                  '60°C dan past suv haroratli sensorlarni tekshiring',
                  'Harorat trendini kuzatib boring',
                ] : tab === 'xona' ? [
                  '18°C dan past xonalarga qo\'shimcha isitish',
                  'Namlik 40% dan pastga tushgan xonalarni tekshiring',
                  'Offline sensorlar o\'rniga yangi sensor ulang',
                ] : [
                  '40% dan past namlikli hududlarni sug\'oring',
                  'Offline sensorlarni qayta ulang',
                  'Avtomatik sug\'orish tizimini o\'rnating',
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
              ['Sensorlar', '#2563eb', true],
              ['Online',    '#16a34a', true],
              ['Offline',   '#dc2626', offlineCount > 0],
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

          {/* Sensor status — real data */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className="flex items-center gap-2 mb-2">
              <Wifi size={12} style={{ color: '#2563eb' }} />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Sensor holati</span>
            </div>
            {isLoading ? (
              <div className="text-xs text-slate-400 animate-pulse">Yuklanmoqda...</div>
            ) : (
              [
                { label: 'Online',  val: onlineCount,  color: '#16a34a' },
                { label: 'Offline', val: offlineCount, color: '#dc2626' },
                { label: 'Jami',    val: currentSensors.length, color: '#2563eb' },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                    <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
                  </div>
                  <span className="text-xs font-bold" style={{ color: s.color }}>{s.val}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
