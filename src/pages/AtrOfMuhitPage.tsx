import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Sensor, PagedResult } from '../types'
import { useThemeStore } from '../store/theme'
import {
  Thermometer, Sprout, Waves, Wind, Flame,
  Wifi, WifiOff, Activity, Clock, AlertTriangle,
  Leaf, Sun, Droplets,
} from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// Issiqlik nazorati — static mock data (qozonxona / xona / tuproq harorati)
// ─────────────────────────────────────────────────────────────────────────────
const BOILERS = [
  { id: 1, name: "Temiryo'l qozonxona-2",  kirish: 74, chiqish: 57, holat: 'warning',   bosim: 1.4 },
  { id: 2, name: 'Yangi hayot markaziy',   kirish: 76, chiqish: 64, holat: 'ok',         bosim: 1.7 },
  { id: 3, name: 'Navbahor sektor-1',      kirish: 72, chiqish: 60, holat: 'monitoring', bosim: 1.5 },
  { id: 4, name: "Bobur ko'chasi lokal",   kirish: 69, chiqish: 58, holat: 'declining',  bosim: 1.3 },
]
const ROOMS_ISS = [
  { id: 10, name: "Temiryo'l MFY — 1-bino, 3-qavat", harorat: 18.2, target: 22, namlik: 48, holat: 'sovuq'   },
  { id: 11, name: 'Yangi hayot MFY — 7-bino',         harorat: 21.8, target: 22, namlik: 55, holat: 'ok'      },
  { id: 12, name: 'Navbahor — Maktab 14',              harorat: 20.5, target: 21, namlik: 52, holat: 'ok'      },
  { id: 13, name: "Bobur ko'chasi — 3-bino",           harorat: 15.9, target: 22, namlik: 40, holat: 'kritik'  },
  { id: 14, name: "Asaka — Ma'muriy bino",             harorat: 22.4, target: 22, namlik: 58, holat: 'ok'      },
  { id: 15, name: 'Guliston MFY — Poliklinika',        harorat: 19.1, target: 22, namlik: 45, holat: 'warning' },
]
const SOIL_ISS = [
  { id: 20, name: "Bog' 1 — Markaziy park",    harorat: 12.4, namlik: 68, chuqurlik: 20, holat: 'ok'    },
  { id: 21, name: "Qishloq xo'jaligi — Zona A", harorat: 9.8,  namlik: 42, chuqurlik: 30, holat: 'quruq' },
  { id: 22, name: "Navbahor — Ko'cha yashili",  harorat: 11.2, namlik: 72, chuqurlik: 15, holat: 'ok'    },
  { id: 23, name: 'Bobur xiyoboni',             harorat: 8.6,  namlik: 35, chuqurlik: 25, holat: 'quruq' },
  { id: 24, name: 'Stadion atrofi — ekin',      harorat: 13.1, namlik: 61, chuqurlik: 20, holat: 'ok'    },
]

const BOILER_HOLAT: Record<string, { label: string; color: string; bg: string }> = {
  warning:    { label: 'Ogohlantirish', color: '#d97706', bg: '#fef3c7' },
  ok:         { label: 'Barqaror',      color: '#16a34a', bg: '#dcfce7' },
  monitoring: { label: 'Monitoring',    color: '#2563eb', bg: '#dbeafe' },
  declining:  { label: 'Pasayish',      color: '#dc2626', bg: '#fee2e2' },
}
const ROOM_HOLAT: Record<string, { label: string; color: string }> = {
  ok:      { label: 'Normada',   color: '#16a34a' },
  warning: { label: 'Ogohlant.', color: '#d97706' },
  sovuq:   { label: 'Sovuq',     color: '#2563eb' },
  kritik:  { label: 'Kritik',    color: '#dc2626' },
}
const SOIL_HOLAT: Record<string, { label: string; color: string }> = {
  ok:    { label: 'Normal', color: '#16a34a' },
  quruq: { label: 'Quruq',  color: '#d97706' },
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab definitions
// ─────────────────────────────────────────────────────────────────────────────
type Tab = 'dht22' | 'soil' | 'water' | 'gas' | 'issiqlik' | 'iot' | 'ekinlar'

const VALID_TABS: Tab[] = ['dht22', 'soil', 'water', 'gas', 'issiqlik', 'iot', 'ekinlar']

const TABS: { key: Tab; label: string; icon: React.ReactNode; color: string }[] = [
  { key: 'dht22',    label: 'Harorat & Namlik',   icon: <Thermometer size={15} />, color: '#b45309' },
  { key: 'soil',     label: 'Tuproq namligi',      icon: <Sprout     size={15} />, color: '#15803d' },
  { key: 'water',    label: 'Suv harorati',         icon: <Waves      size={15} />, color: '#0f766e' },
  { key: 'gas',      label: 'Gaz nazorati',         icon: <Wind       size={15} />, color: '#7c3aed' },
  { key: 'issiqlik', label: 'Issiqlik nazorati',    icon: <Flame      size={15} />, color: '#dc2626' },
  { key: 'iot',      label: 'IoT qurilmalar',       icon: <Wifi       size={15} />, color: '#0369a1' },
  { key: 'ekinlar',  label: 'Ekinlar nazorati',     icon: <Sprout     size={15} />, color: '#16a34a' },
]

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function fmt(val: number | null | undefined, unit: string, digits = 1) {
  return val != null ? `${val.toFixed(digits)}${unit}` : '—'
}

function timeAgo(iso: string | null) {
  if (!iso) return '—'
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60)  return `${diff}s oldin`
  if (diff < 3600) return `${Math.floor(diff / 60)}m oldin`
  return `${Math.floor(diff / 3600)}s oldin`
}

function OnlineBadge({ online }: { online: boolean }) {
  return online
    ? <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5"><Wifi size={10} />Online</span>
    : <span className="flex items-center gap-1 text-xs font-semibold text-slate-400 bg-slate-100 border border-slate-200 rounded-full px-2 py-0.5"><WifiOff size={10} />Oflayn</span>
}

// ─────────────────────────────────────────────────────────────────────────────
// Sensor card (for DHT22, Soil, Water, Gas, IoT tabs)
// ─────────────────────────────────────────────────────────────────────────────
function SensorCard({ s }: { s: Sensor }) {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const cardBg  = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border  = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  function reading() {
    switch (s.sensorType) {
      case 'DHT22':
        return (
          <div className="flex items-center gap-3 mt-2">
            <span style={{ fontSize: 15, fontWeight: 700, color: '#b45309' }}>
              🌡 {fmt(s.latestTemp, '°C')}
            </span>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#0369a1' }}>
              💧 {fmt(s.latestHumidity, '%')}
            </span>
          </div>
        )
      case 'SoilMoisture':
        return <div style={{ fontSize: 15, fontWeight: 700, color: '#15803d', marginTop: 8 }}>🌱 {fmt(s.latestSoilMoisture, '%')}</div>
      case 'WaterTemp':
        return <div style={{ fontSize: 15, fontWeight: 700, color: '#0f766e', marginTop: 8 }}>🌊 {fmt(s.latestWaterTemperature, '°C')}</div>
      case 'Gas':
        return <div style={{ fontSize: 15, fontWeight: 700, color: '#7c3aed', marginTop: 8 }}>
          💨 {s.latestGasLevel != null ? `${Math.round(s.latestGasLevel)} ppm` : '—'}
        </div>
      default:
        return <div style={{ marginTop: 8, color: txtSub }}>—</div>
    }
  }

  return (
    <div style={{
      background: cardBg, border: `1px solid ${border}`, borderRadius: 14,
      padding: '14px 16px', backdropFilter: 'blur(10px)',
      boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
    }}>
      <div className="flex items-start justify-between gap-2">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: txtMain, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {s.serialNumber}
          </div>
          {s.orgName && (
            <div style={{ fontSize: 11, color: txtSub, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {s.orgName}{s.roomName ? ` · ${s.roomName}` : ''}
            </div>
          )}
        </div>
        <OnlineBadge online={s.isOnline} />
      </div>

      {reading()}

      <div className="flex items-center gap-1 mt-2" style={{ color: txtSub, fontSize: 11 }}>
        <Clock size={10} />
        {timeAgo(s.latestReadingAt)}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SensorTabContent — shared for DHT22 / Soil / Water / Gas
// ─────────────────────────────────────────────────────────────────────────────
function SensorTabContent({ sensorType, enabled }: { sensorType: string; enabled: boolean }) {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const txtSub = dark ? '#94a3b8' : '#64748b'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'

  const { data, isLoading } = useQuery({
    queryKey: ['atrof-sensors', sensorType],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', {
      params: { page: 1, pageSize: 50, activeOnly: true, sensorType }
    }).then(r => r.data),
    enabled,
    refetchInterval: 15000,
  })
  const sensors = data?.items ?? []
  const online  = sensors.filter(s => s.isOnline).length
  const offline = sensors.length - online

  if (isLoading) return (
    <div className="flex items-center justify-center py-20">
      <Activity size={20} className="animate-spin text-blue-500 mr-2" />
      <span style={{ color: txtSub, fontSize: 13 }}>Yuklanmoqda…</span>
    </div>
  )

  return (
    <div>
      {/* Stats row */}
      <div className="flex flex-wrap gap-3 mb-4">
        {[
          { label: "Jami",    val: sensors.length, color: '#1e40af', bg: '#dbeafe' },
          { label: "Online",  val: online,          color: '#16a34a', bg: '#dcfce7' },
          { label: "Oflayn",  val: offline,         color: '#dc2626', bg: '#fee2e2' },
        ].map(st => (
          <div key={st.label} style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 10,
            padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 18, fontWeight: 800, color: st.color }}>{st.val}</span>
            <span style={{ fontSize: 12, color: txtSub }}>{st.label}</span>
          </div>
        ))}
      </div>

      {/* Sensor grid */}
      {sensors.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-2">
          <AlertTriangle size={28} style={{ color: txtSub, opacity: 0.4 }} />
          <p style={{ fontSize: 13, color: txtSub }}>Sensor topilmadi</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
          {sensors.map(s => <SensorCard key={s.id} s={s} />)}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Issiqlik nazorati tab — static mock (qozonxona, xona, tuproq)
// ─────────────────────────────────────────────────────────────────────────────
type IssiqlikSub = 'qozonxona' | 'xona' | 'tuproq'

function IssiqlikTab() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'
  const [sub, setSub] = useState<IssiqlikSub>('qozonxona')

  const SUB_TABS: { key: IssiqlikSub; label: string; icon: React.ReactNode }[] = [
    { key: 'qozonxona', label: 'Qozonxonalar',   icon: <Flame size={13} /> },
    { key: 'xona',      label: 'Xona harorati',  icon: <Thermometer size={13} /> },
    { key: 'tuproq',    label: 'Tuproq harorati', icon: <Leaf size={13} /> },
  ]

  return (
    <div>
      {/* Sub-tab bar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {SUB_TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setSub(t.key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer',
              fontSize: 12.5, fontWeight: sub === t.key ? 700 : 500,
              background: sub === t.key
                ? 'linear-gradient(135deg, #dc2626, #b91c1c)'
                : (dark ? 'rgba(220,38,38,0.1)' : 'rgba(220,38,38,0.06)'),
              color: sub === t.key ? '#fff' : '#dc2626',
              transition: 'all 0.15s',
              boxShadow: sub === t.key ? '0 2px 8px rgba(220,38,38,0.25)' : 'none',
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Qozonxona */}
      {sub === 'qozonxona' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
          {BOILERS.map(b => {
            const h = BOILER_HOLAT[b.holat] ?? { label: b.holat, color: '#64748b', bg: '#f1f5f9' }
            return (
              <div key={b.id} style={{
                background: cardBg, border: `1px solid ${border}`, borderRadius: 14,
                padding: '14px 16px', backdropFilter: 'blur(10px)',
                boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
              }}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span style={{ fontSize: 13, fontWeight: 600, color: txtMain }}>{b.name}</span>
                  <span style={{
                    fontSize: 11, fontWeight: 600, color: h.color,
                    background: dark ? `${h.color}22` : h.bg,
                    borderRadius: 6, padding: '2px 8px', whiteSpace: 'nowrap',
                  }}>{h.label}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Kirish</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#dc2626' }}>{b.kirish}°C</div>
                  </div>
                  <div style={{ width: 1, height: 28, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Chiqish</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#b45309' }}>{b.chiqish}°C</div>
                  </div>
                  <div style={{ width: 1, height: 28, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Bosim</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0369a1' }}>{b.bosim} bar</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Xona harorati */}
      {sub === 'xona' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
          {ROOMS_ISS.map(r => {
            const h = ROOM_HOLAT[r.holat] ?? { label: r.holat, color: '#64748b' }
            const diff = r.harorat - r.target
            return (
              <div key={r.id} style={{
                background: cardBg, border: `1px solid ${border}`, borderRadius: 14,
                padding: '14px 16px', backdropFilter: 'blur(10px)',
                boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
              }}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span style={{ fontSize: 12, fontWeight: 600, color: txtMain }}>{r.name}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: h.color, whiteSpace: 'nowrap' }}>{h.label}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Harorat</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: r.holat === 'kritik' ? '#dc2626' : r.holat === 'sovuq' ? '#2563eb' : '#b45309' }}>
                      {r.harorat}°C
                    </div>
                  </div>
                  <div style={{ width: 1, height: 28, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Maqsad</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: txtSub }}>{r.target}°C</div>
                  </div>
                  <div style={{ width: 1, height: 28, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Namlik</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0369a1' }}>{r.namlik}%</div>
                  </div>
                </div>
                {diff < -2 && (
                  <div style={{ marginTop: 8, fontSize: 11, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <AlertTriangle size={11} /> Maqsaddan {Math.abs(diff).toFixed(1)}° past
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Tuproq harorati */}
      {sub === 'tuproq' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
          {SOIL_ISS.map(s => {
            const h = SOIL_HOLAT[s.holat] ?? { label: s.holat, color: '#64748b' }
            return (
              <div key={s.id} style={{
                background: cardBg, border: `1px solid ${border}`, borderRadius: 14,
                padding: '14px 16px', backdropFilter: 'blur(10px)',
                boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
              }}>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span style={{ fontSize: 12, fontWeight: 600, color: txtMain }}>{s.name}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: h.color }}>{h.label}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Harorat</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#0f766e' }}>{s.harorat}°C</div>
                  </div>
                  <div style={{ width: 1, height: 28, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Namlik</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#15803d' }}>{s.namlik}%</div>
                  </div>
                  <div style={{ width: 1, height: 28, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
                  <div>
                    <div style={{ fontSize: 10, color: txtSub }}>Chuq.</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: txtSub }}>{s.chuqurlik}cm</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// IoT qurilmalar tab — all sensors table
// ─────────────────────────────────────────────────────────────────────────────
function IotTab({ enabled }: { enabled: boolean }) {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  const { data, isLoading } = useQuery({
    queryKey: ['atrof-all-sensors'],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', {
      params: { page: 1, pageSize: 100, activeOnly: true }
    }).then(r => r.data),
    enabled,
    refetchInterval: 30000,
  })
  const sensors = data?.items ?? []
  const online  = sensors.filter(s => s.isOnline).length

  const TYPE_LABEL: Record<string, string> = {
    DHT22: '🌡 DHT22', SoilMoisture: '🌱 Tuproq', WaterTemp: '🌊 Suv harorat', Gas: '💨 Gaz',
  }

  if (isLoading) return (
    <div className="flex items-center justify-center py-20">
      <Activity size={20} className="animate-spin text-blue-500 mr-2" />
      <span style={{ color: txtSub, fontSize: 13 }}>Yuklanmoqda…</span>
    </div>
  )

  return (
    <div>
      {/* Stats */}
      <div className="flex flex-wrap gap-3 mb-4">
        {[
          { label: 'Jami qurilma',  val: sensors.length, color: '#1e40af', bg: '#dbeafe' },
          { label: 'Online',         val: online,          color: '#16a34a', bg: '#dcfce7' },
          { label: 'Oflayn',         val: sensors.length - online, color: '#dc2626', bg: '#fee2e2' },
        ].map(st => (
          <div key={st.label} style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 10,
            padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 18, fontWeight: 800, color: st.color }}>{st.val}</span>
            <span style={{ fontSize: 12, color: txtSub }}>{st.label}</span>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 14, overflow: 'hidden', backdropFilter: 'blur(10px)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)' }}>
                {['Serial', 'Tur', 'Tashkilot / Xona', 'Ko\'rsatma', 'Holat', 'So\'nggi'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: txtSub, whiteSpace: 'nowrap', borderBottom: `1px solid ${border}` }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sensors.map((s, i) => {
                let reading = '—'
                if (s.sensorType === 'DHT22' && s.latestTemp != null) reading = `🌡 ${s.latestTemp.toFixed(1)}°C  💧 ${s.latestHumidity?.toFixed(0) ?? '—'}%`
                else if (s.sensorType === 'SoilMoisture' && s.latestSoilMoisture != null) reading = `🌱 ${s.latestSoilMoisture.toFixed(1)}%`
                else if (s.sensorType === 'WaterTemp' && s.latestWaterTemperature != null) reading = `🌊 ${s.latestWaterTemperature.toFixed(1)}°C`
                else if (s.sensorType === 'Gas' && s.latestGasLevel != null) reading = `💨 ${Math.round(s.latestGasLevel)} ppm`
                return (
                  <tr key={s.id} style={{ borderBottom: i < sensors.length - 1 ? `1px solid ${border}` : 'none', transition: 'background 0.12s' }}
                    onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)'}
                    onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = ''}
                  >
                    <td style={{ padding: '9px 14px', color: txtMain, fontWeight: 600 }}>{s.serialNumber}</td>
                    <td style={{ padding: '9px 14px', color: txtSub }}>{TYPE_LABEL[s.sensorType] ?? s.sensorType}</td>
                    <td style={{ padding: '9px 14px', color: txtSub, maxWidth: 180 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.orgName ?? '—'}{s.roomName ? ` · ${s.roomName}` : ''}
                      </div>
                    </td>
                    <td style={{ padding: '9px 14px', color: txtMain, fontFamily: 'monospace', fontSize: 12 }}>{reading}</td>
                    <td style={{ padding: '9px 14px' }}><OnlineBadge online={s.isOnline} /></td>
                    <td style={{ padding: '9px 14px', color: txtSub, fontSize: 12 }}>{timeAgo(s.latestReadingAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekinlar nazorati tab — SoilMoisture sensors + agricultural advice
// ─────────────────────────────────────────────────────────────────────────────
const EKIN_MOCK = [
  { id: 1, ekin: "Bug'doy",        zona: "Zona A — Janubiy dala",  ekim: "2024-10-15", hosil: "2025-06-20", tavsiya: "Sug'orishni 2 kungacha kechiktirish mumkin", rang: '#b45309' },
  { id: 2, ekin: "Paxta",          zona: "Zona B — Shimoliy maydon", ekim: "2025-04-20", hosil: "2025-09-30", tavsiya: "Namlik past, kechki sug'orish tavsiya etiladi", rang: '#16a34a' },
  { id: 3, ekin: "Makkajo'xori",   zona: "Zona C — Markaziy tarla", ekim: "2025-05-01", hosil: "2025-08-25", tavsiya: "Optimal namlik darajasida, aralashma shart emas", rang: '#0d9488' },
  { id: 4, ekin: "Sabzavot",       zona: "Zona D — Issiqxona",       ekim: "2025-03-10", hosil: "2025-06-01", tavsiya: "Harorat me'yordan past, isitish tavsiya etiladi", rang: '#7c3aed' },
]

function EkinlarTab({ enabled }: { enabled: boolean }) {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  const { data, isLoading } = useQuery({
    queryKey: ['atrof-sensors', 'SoilMoisture'],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', {
      params: { page: 1, pageSize: 50, activeOnly: true, sensorType: 'SoilMoisture' }
    }).then(r => r.data),
    enabled,
    refetchInterval: 20000,
  })
  const sensors = data?.items ?? []
  const online  = sensors.filter(s => s.isOnline).length
  const avgMoisture = sensors.length
    ? (sensors.reduce((sum, s) => sum + (s.latestSoilMoisture ?? 0), 0) / sensors.length).toFixed(1)
    : null

  return (
    <div>
      {/* Stats row */}
      <div className="flex flex-wrap gap-3 mb-5">
        {[
          { label: 'Sensor jami', val: sensors.length, color: '#1e40af', bg: '#dbeafe' },
          { label: 'Online',      val: online,          color: '#16a34a', bg: '#dcfce7' },
          { label: 'O\'rt namlik', val: avgMoisture != null ? `${avgMoisture}%` : '—', color: '#15803d', bg: '#dcfce7' },
        ].map(st => (
          <div key={st.label} style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 10,
            padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 18, fontWeight: 800, color: st.color }}>{st.val}</span>
            <span style={{ fontSize: 12, color: txtSub }}>{st.label}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Left: soil sensors */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Droplets size={14} style={{ color: '#15803d' }} /> Tuproq namligi sensorlari
          </div>
          {isLoading ? (
            <div className="flex items-center gap-2 py-8" style={{ color: txtSub, fontSize: 13 }}>
              <Activity size={16} className="animate-spin text-green-600" /> Yuklanmoqda…
            </div>
          ) : sensors.length === 0 ? (
            <div className="flex flex-col items-center py-10 gap-2">
              <AlertTriangle size={24} style={{ color: txtSub, opacity: 0.4 }} />
              <p style={{ fontSize: 12, color: txtSub }}>Sensor topilmadi</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sensors.map(s => {
                const moist = s.latestSoilMoisture
                const moistColor = moist == null ? txtSub : moist < 35 ? '#dc2626' : moist < 55 ? '#d97706' : '#16a34a'
                return (
                  <div key={s.id} style={{
                    background: cardBg, border: `1px solid ${border}`, borderRadius: 12,
                    padding: '12px 14px', backdropFilter: 'blur(8px)',
                  }}>
                    <div className="flex items-center justify-between gap-2">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: txtMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.serialNumber}
                        </div>
                        {s.orgName && (
                          <div style={{ fontSize: 11, color: txtSub, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {s.orgName}{s.roomName ? ` · ${s.roomName}` : ''}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <span style={{ fontSize: 16, fontWeight: 800, color: moistColor }}>
                          {moist != null ? `${moist.toFixed(1)}%` : '—'}
                        </span>
                        <OnlineBadge online={s.isOnline} />
                      </div>
                    </div>
                    {/* Moisture bar */}
                    {moist != null && (
                      <div style={{ marginTop: 8, height: 4, borderRadius: 4, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(moist, 100)}%`, background: moistColor, borderRadius: 4, transition: 'width 0.4s' }} />
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: txtSub, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={9} /> {timeAgo(s.latestReadingAt)}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right: ekin advisory cards */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sun size={14} style={{ color: '#d97706' }} /> Ekin holati va tavsiyalar
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {EKIN_MOCK.map(e => (
              <div key={e.id} style={{
                background: cardBg, border: `1px solid ${border}`, borderRadius: 12,
                padding: '12px 14px', backdropFilter: 'blur(8px)',
              }}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: e.rang }}>{e.ekin}</div>
                    <div style={{ fontSize: 11, color: txtSub, marginTop: 1 }}>{e.zona}</div>
                  </div>
                  <span style={{ fontSize: 10.5, color: '#16a34a', background: dark ? 'rgba(22,163,74,0.12)' : '#dcfce7', borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
                    Hosil: {e.hosil}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: txtSub, background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', borderRadius: 7, padding: '6px 10px', borderLeft: `3px solid ${e.rang}` }}>
                  {e.tavsiya}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
export default function AtrOfMuhitPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const txtSub = dark ? '#94a3b8' : '#64748b'

  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab') as Tab | null
  const activeTab: Tab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'dht22'
  const setActiveTab = (tab: Tab) => setSearchParams({ tab }, { replace: true })

  const activeColor = TABS.find(t => t.key === activeTab)?.color ?? '#1e40af'

  return (
    <div className="p-6">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center gap-3 shadow-sm">
        <div style={{
          width: 40, height: 40, borderRadius: 11,
          background: dark ? 'rgba(20,184,166,0.18)' : '#ccfbf1',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Activity size={20} strokeWidth={1.8} style={{ color: '#0d9488' }} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Atrof-muhit nazorati</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Harorat, namlik, tuproq, suv, gaz va issiqlik tizimlarini kuzatish
          </p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map(t => {
            const isActive = activeTab === t.key
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '7px 14px', borderRadius: 20, border: 'none', cursor: 'pointer',
                  fontSize: 12.5, fontWeight: isActive ? 700 : 500,
                  background: isActive
                    ? `linear-gradient(135deg, ${t.color}, ${t.color}cc)`
                    : (dark ? `${t.color}18` : `${t.color}0f`),
                  color: isActive ? '#fff' : t.color,
                  transition: 'all 0.15s',
                  boxShadow: isActive ? `0 2px 8px ${t.color}44` : 'none',
                }}
              >
                {t.icon} {t.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl p-5 shadow-sm" style={{ minHeight: 300 }}>

        {activeTab === 'dht22'    && <SensorTabContent sensorType="DHT22" enabled={activeTab === 'dht22'} />}
        {activeTab === 'soil'     && <SensorTabContent sensorType="SoilMoisture" enabled={activeTab === 'soil'} />}
        {activeTab === 'water'    && <SensorTabContent sensorType="WaterTemp" enabled={activeTab === 'water'} />}
        {activeTab === 'gas'      && <SensorTabContent sensorType="Gas" enabled={activeTab === 'gas'} />}
        {activeTab === 'issiqlik' && <IssiqlikTab />}
        {activeTab === 'iot'      && <IotTab enabled={activeTab === 'iot'} />}
        {activeTab === 'ekinlar'  && <EkinlarTab enabled={activeTab === 'ekinlar'} />}
      </div>
    </div>
  )
}
