import { useState } from 'react'
import {
  Camera, Wifi, WifiOff, AlertTriangle, CheckCircle2,
  Clock, MapPin, Video, VideoOff, RefreshCw, Eye,
  BarChart2, Shield, Activity, Users, UserCheck, Siren,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'

// ── Static demo data ─────────────────────────────────────────────────────────
const CAMERAS = [
  { id: 1, nom: 'Bosh maydon kamerasi',     joy: "Navro'z ko'chasi 1",   holat: 'online',  incident: false, oxirgi: '2 daqiqa oldin',    fps: 25, sifat: '1080p', coords: [40.7720, 72.3450] },
  { id: 2, nom: 'Bozor kirishi',            joy: 'Savdo markazi',         holat: 'online',  incident: true,  oxirgi: '1 daqiqa oldin',    fps: 30, sifat: '1080p', coords: [40.7660, 72.3500] },
  { id: 3, nom: 'Maktab oldidagi hudud',    joy: "23-maktab ko'chasi",    holat: 'offline', incident: false, oxirgi: '2 soat oldin',      fps: 0,  sifat: '720p',  coords: [40.7720, 72.3650] },
  { id: 4, nom: 'Shaharchalar chorrahasi',  joy: "Amir Temur ko'chasi",   holat: 'online',  incident: false, oxirgi: '30 soniya oldin',   fps: 25, sifat: '4K',    coords: [40.7680, 72.3700] },
  { id: 5, nom: 'Markaziy park',            joy: 'Mustaqillik bog\'i',     holat: 'online',  incident: false, oxirgi: '1 daqiqa oldin',    fps: 25, sifat: '1080p', coords: [40.7700, 72.3550] },
  { id: 6, nom: 'Avtovokzal ',              joy: 'Andijon avtovokzali',   holat: 'online',  incident: false, oxirgi: '5 daqiqa oldin',    fps: 30, sifat: '1080p', coords: [40.7700, 72.3480] },
  { id: 7, nom: "Temiryo'l stantsiyasi",    joy: "Temiryo'l ko'chasi 5",  holat: 'offline', incident: false, oxirgi: '1 kun oldin',       fps: 0,  sifat: '720p',  coords: [40.7710, 72.3460] },
  { id: 8, nom: 'Shahar darvozasi',         joy: 'Shahar chegarasi',      holat: 'online',  incident: true,  oxirgi: '3 daqiqa oldin',    fps: 30, sifat: '4K',    coords: [40.7730, 72.3520] },
]

const INCIDENTS = [
  { vaqt: '14:32', kamera: 'Bozor kirishi',     xabar: 'Shubhali shaxs aniqlandi',     daraja: 'high' },
  { vaqt: '13:15', kamera: 'Shahar darvozasi',   xabar: 'Transport qoidasi buzildi',    daraja: 'medium' },
  { vaqt: '11:44', kamera: 'Bosh maydon',         xabar: 'Olomonlar to\'plashdi',         daraja: 'low' },
  { vaqt: '10:22', kamera: 'Markaziy park',       xabar: 'Tashlandiq predmet aniqlandi', daraja: 'low' },
  { vaqt: '09:08', kamera: "Temiryo'l stantsiya", xabar: 'Kamera uzildi (texnik)',       daraja: 'medium' },
]

const WEEK_DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
const WEEK_DATA = [12, 8, 15, 6, 19, 11, 9]

// ── Placeholder: replace with GET /security/patrols when API is ready ─────────
const PATRULS = [
  { id: 1, xodim: 'Karimov A.B.',   zona: 'Markaziy maydon',    shift: '08:00–16:00', holat: 'faol',  lokatsiya: "Navro'z ko'cha 12",  oxirgi: '5 daqiqa oldin' },
  { id: 2, xodim: 'Yusupov B.R.',   zona: 'Bozor hududi',       shift: '08:00–16:00', holat: 'faol',  lokatsiya: 'Savdo markazi old',  oxirgi: '12 daqiqa oldin' },
  { id: 3, xodim: 'Toshmatov J.M.', zona: 'Maktab tumani',      shift: '16:00–00:00', holat: 'dam',   lokatsiya: '—',                  oxirgi: '—' },
  { id: 4, xodim: 'Mirzayev S.K.',  zona: 'Shahar chegarasi',   shift: '00:00–08:00', holat: 'faol',  lokatsiya: 'Shahar darvozasi',   oxirgi: '3 daqiqa oldin' },
  { id: 5, xodim: 'Rahimov O.T.',   zona: 'Avtovokzal hududi',  shift: '08:00–16:00', holat: 'dam',   lokatsiya: '—',                  oxirgi: '—' },
]

// ── Placeholder: replace with GET /camera/alerts?type=conflict when API ready ─
const JANJAL_ALERTS = [
  { id: 1, vaqt: '14:45', kamera: 'Bozor kirishi',    daraja: 'yuqori', xabar: 'Janjal holati aniqlandi (AI)',           holat: 'tekshirilmoqda' },
  { id: 2, vaqt: '11:32', kamera: 'Shahar darvozasi', daraja: "o'rta",  xabar: "To'p to'plash holati (shubhali)",         holat: 'hal qilindi' },
  { id: 3, vaqt: '09:15', kamera: 'Markaziy park',    daraja: 'past',   xabar: 'Shubhali harakat aniqlandi',              holat: 'hal qilindi' },
]

// ── helpers ───────────────────────────────────────────────────────────────────
function statusColor(holat: string) {
  if (holat === 'online') return '#16a34a'
  if (holat === 'offline') return '#dc2626'
  return '#ca8a04'
}

function incidentColor(daraja: string) {
  if (daraja === 'high') return { bg: '#fee2e2', text: '#dc2626', label: 'Yuqori' }
  if (daraja === 'medium') return { bg: '#fef3c7', text: '#d97706', label: "O'rta" }
  return { bg: '#f0fdf4', text: '#16a34a', label: 'Past' }
}

// ── CameraCard ─────────────────────────────────────────────────────────────
function CameraCard({ cam, dark, onClick }: { cam: typeof CAMERAS[0]; dark: boolean; onClick: () => void }) {
  const online = cam.holat === 'online'
  return (
    <div
      onClick={onClick}
      style={{
        background: dark ? 'rgba(30,41,59,0.9)' : '#fff',
        border: `1px solid ${cam.incident ? '#fca5a5' : (dark ? 'rgba(100,140,200,0.15)' : 'rgba(0,0,0,0.06)')}`,
        borderRadius: 14,
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'transform 0.15s, box-shadow 0.15s',
        boxShadow: cam.incident ? '0 0 0 2px #fca5a5' : '0 2px 8px rgba(0,0,0,0.06)',
      }}
      onMouseEnter={e => {
        ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'
      }}
      onMouseLeave={e => {
        ;(e.currentTarget as HTMLDivElement).style.transform = 'none'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = cam.incident ? '0 0 0 2px #fca5a5' : '0 2px 8px rgba(0,0,0,0.06)'
      }}
    >
      {/* Kamera "feed" placeholder */}
      <div style={{
        height: 130, background: online
          ? 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)'
          : 'linear-gradient(135deg, #374151, #1f2937)',
        position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {online ? (
          <>
            {/* Simulated camera grid lines */}
            <div style={{ position: 'absolute', inset: 0, opacity: 0.08 }}>
              <div style={{ position: 'absolute', left: '33%', top: 0, bottom: 0, width: 1, background: '#fff' }} />
              <div style={{ position: 'absolute', left: '66%', top: 0, bottom: 0, width: 1, background: '#fff' }} />
              <div style={{ position: 'absolute', top: '33%', left: 0, right: 0, height: 1, background: '#fff' }} />
              <div style={{ position: 'absolute', top: '66%', left: 0, right: 0, height: 1, background: '#fff' }} />
            </div>
            <Video size={32} style={{ color: 'rgba(255,255,255,0.25)' }} />
            {/* LIVE badge */}
            <div style={{
              position: 'absolute', top: 8, left: 8,
              display: 'flex', alignItems: 'center', gap: 5,
              background: 'rgba(220,38,38,0.85)', borderRadius: 6,
              padding: '3px 8px',
            }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff', animation: 'pulse 2s infinite' }} />
              <span style={{ fontSize: 10, fontWeight: 700, color: '#fff', letterSpacing: '0.06em' }}>LIVE</span>
            </div>
          </>
        ) : (
          <>
            <VideoOff size={32} style={{ color: 'rgba(255,255,255,0.2)' }} />
            <div style={{
              position: 'absolute', top: 8, left: 8,
              background: 'rgba(0,0,0,0.5)', borderRadius: 6,
              padding: '3px 8px',
            }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#ef4444' }}>OFFLINE</span>
            </div>
          </>
        )}
        {/* Incident badge */}
        {cam.incident && (
          <div style={{
            position: 'absolute', top: 8, right: 8,
            background: 'rgba(220,38,38,0.9)', borderRadius: 6,
            padding: '3px 8px', display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <AlertTriangle size={10} style={{ color: '#fff' }} />
            <span style={{ fontSize: 10, fontWeight: 700, color: '#fff' }}>VOQEA</span>
          </div>
        )}
        {/* Quality badge */}
        <div style={{
          position: 'absolute', bottom: 8, right: 8,
          background: 'rgba(0,0,0,0.5)', borderRadius: 4,
          padding: '2px 6px', fontSize: 9, color: '#94a3b8', fontWeight: 600,
        }}>
          {cam.sifat} {online ? `${cam.fps}fps` : ''}
        </div>
      </div>

      {/* Info */}
      <div style={{ padding: '10px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
          <span style={{
            fontSize: 12.5, fontWeight: 600,
            color: dark ? '#e2e8f0' : '#1e293b',
            lineHeight: 1.3,
          }}>
            {cam.nom}
          </span>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: statusColor(cam.holat), flexShrink: 0, marginTop: 3,
          }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 5 }}>
          <MapPin size={10} style={{ color: '#94a3b8', flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {cam.joy}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
          <Clock size={10} style={{ color: '#94a3b8', flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: '#94a3b8' }}>{cam.oxirgi}</span>
        </div>
      </div>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────
export default function CameraPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const [filter, setFilter] = useState<'all' | 'online' | 'offline' | 'incident'>('all')
  const [selected, setSelected] = useState<typeof CAMERAS[0] | null>(null)

  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)'
  const border = dark ? 'rgba(100,140,200,0.15)' : 'rgba(255,255,255,0.7)'

  const totalOnline = CAMERAS.filter(c => c.holat === 'online').length
  const totalOffline = CAMERAS.filter(c => c.holat === 'offline').length
  const totalIncident = CAMERAS.filter(c => c.incident).length

  const filtered = CAMERAS.filter(c => {
    if (filter === 'online') return c.holat === 'online'
    if (filter === 'offline') return c.holat === 'offline'
    if (filter === 'incident') return c.incident
    return true
  })

  const maxData = Math.max(...WEEK_DATA)

  const STATS = [
    { label: "Jami kameralar", value: CAMERAS.length, icon: Camera, color: '#1e40af', bg: dark ? 'rgba(30,64,175,0.18)' : '#dbeafe' },
    { label: 'Faol (online)', value: totalOnline, icon: Wifi, color: '#16a34a', bg: dark ? 'rgba(22,163,74,0.15)' : '#dcfce7' },
    { label: 'Uzilgan', value: totalOffline, icon: WifiOff, color: '#dc2626', bg: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2' },
    { label: "Voqealar (bugun)", value: totalIncident, icon: AlertTriangle, color: '#d97706', bg: dark ? 'rgba(217,119,6,0.15)' : '#fef3c7' },
  ]

  return (
    <div className="p-6 space-y-4">
      {/* ── Header ── */}
      <div
        className="backdrop-blur-md rounded-2xl px-6 py-4 flex items-center justify-between shadow-sm"
        style={{ background: cardBg, border: `1px solid ${border}` }}
      >
        <div className="flex items-center gap-3">
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: dark ? 'rgba(30,58,95,0.25)' : '#dbeafe',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Camera size={22} strokeWidth={1.8} style={{ color: '#1e40af' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
              Kamera nazorati
            </h1>
            <p className="text-sm" style={{ color: textSecondary }}>
              {CAMERAS.length} ta kamera — {totalOnline} ta faol
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: dark ? 'rgba(30,64,175,0.15)' : '#dbeafe',
              color: '#1e40af', fontSize: 13, fontWeight: 600,
            }}
          >
            <RefreshCw size={14} />
            Yangilash
          </button>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS.map(s => (
          <div
            key={s.label}
            className="backdrop-blur-md rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div style={{ width: 40, height: 40, borderRadius: 11, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <s.icon size={19} strokeWidth={1.8} style={{ color: s.color }} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 11.5, color: textSecondary, marginTop: 2 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Camera grid + sidebar ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Camera grid */}
        <div
          className="lg:col-span-2 backdrop-blur-md rounded-2xl p-4 shadow-sm"
          style={{ background: cardBg, border: `1px solid ${border}` }}
        >
          {/* Filter tabs */}
          <div className="flex items-center justify-between mb-4">
            <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
              Kameralar ({filtered.length})
            </span>
            <div className="flex gap-1">
              {([['all', 'Barchasi'], ['online', 'Faol'], ['offline', 'Uzilgan'], ['incident', 'Voqea']] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  style={{
                    padding: '4px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                    fontSize: 11.5, fontWeight: filter === key ? 700 : 500,
                    background: filter === key
                      ? 'linear-gradient(135deg, #1e3a5f, #2d6a9f)'
                      : (dark ? 'rgba(100,140,200,0.1)' : 'rgba(30,58,95,0.07)'),
                    color: filter === key ? '#fff' : textSecondary,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {filtered.map(cam => (
              <CameraCard
                key={cam.id}
                cam={cam}
                dark={dark}
                onClick={() => setSelected(cam)}
              />
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <Camera size={32} style={{ color: textSecondary, opacity: 0.4 }} />
              <span style={{ fontSize: 13, color: textSecondary }}>Kamera topilmadi</span>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Selected camera info */}
          {selected ? (
            <div
              className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
              style={{ background: cardBg, border: `1px solid ${border}` }}
            >
              <div className="flex items-center justify-between mb-3">
                <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                  <Eye size={14} style={{ display: 'inline', marginRight: 6, color: '#1e40af' }} />
                  Kamera ma'lumoti
                </span>
                <button
                  onClick={() => setSelected(null)}
                  style={{ fontSize: 11, color: textSecondary, cursor: 'pointer', background: 'none', border: 'none' }}
                >
                  ✕ Yopish
                </button>
              </div>
              <div className="space-y-2">
                {[
                  ['Nomi', selected.nom],
                  ['Joylashuv', selected.joy],
                  ['Holat', selected.holat === 'online' ? '🟢 Faol' : '🔴 Uzilgan'],
                  ['Sifat', selected.sifat],
                  ['FPS', selected.fps > 0 ? `${selected.fps} fps` : '—'],
                  ['Oxirgi signal', selected.oxirgi],
                  ['Voqea', selected.incident ? '⚠️ Ha' : '✅ Yo\'q'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span style={{ fontSize: 11.5, color: textSecondary }}>{k}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div
              className="backdrop-blur-md rounded-2xl p-4 shadow-sm flex flex-col items-center justify-center gap-2 py-8"
              style={{ background: cardBg, border: `1px solid ${border}` }}
            >
              <Eye size={28} style={{ color: textSecondary, opacity: 0.35 }} />
              <span style={{ fontSize: 12.5, color: textSecondary, textAlign: 'center' }}>
                Batafsil ko'rish uchun<br />kamerani tanlang
              </span>
            </div>
          )}

          {/* Weekly incidents chart */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <BarChart2 size={15} style={{ color: '#1e40af' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                Haftalik voqealar
              </span>
            </div>
            <div className="flex items-end gap-1.5" style={{ height: 80 }}>
              {WEEK_DATA.map((val, i) => (
                <div key={i} className="flex flex-col items-center gap-1 flex-1">
                  <div style={{
                    width: '100%', borderRadius: 4,
                    background: `linear-gradient(180deg, #1e40af, #2d6a9f)`,
                    height: `${(val / maxData) * 64}px`,
                  }} />
                  <span style={{ fontSize: 10, color: textSecondary }}>{WEEK_DAYS[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Incidents */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Shield size={15} style={{ color: '#d97706' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                So'nggi voqealar
              </span>
            </div>
            <div className="space-y-2">
              {INCIDENTS.map((inc, i) => {
                const col = incidentColor(inc.daraja)
                return (
                  <div key={i} style={{
                    display: 'flex', gap: 10, padding: '8px 10px',
                    borderRadius: 9, background: dark ? 'rgba(100,140,200,0.06)' : '#f8fafc',
                    border: `1px solid ${dark ? 'rgba(100,140,200,0.1)' : '#f1f5f9'}`,
                  }}>
                    <span style={{ fontSize: 11, color: textSecondary, flexShrink: 0, marginTop: 1 }}>{inc.vaqt}</span>
                    <div className="flex-1 min-w-0">
                      <div style={{ fontSize: 12, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>
                        {inc.xabar}
                      </div>
                      <div style={{ fontSize: 11, color: textSecondary }}>{inc.kamera}</div>
                    </div>
                    <div style={{
                      fontSize: 10, fontWeight: 700,
                      color: col.text, background: col.bg,
                      borderRadius: 5, padding: '2px 6px',
                      flexShrink: 0, alignSelf: 'flex-start',
                    }}>
                      {col.label}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Xavfsizlik patruli + Janjal ogohlantirishlar ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Xavfsizlik patruli */}
        <div
          className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
          style={{ background: cardBg, border: `1px solid ${border}` }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: dark ? 'rgba(30,64,175,0.18)' : '#dbeafe',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Users size={17} strokeWidth={1.8} style={{ color: '#1e40af' }} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                  Xavfsizlik patruli
                </div>
                <div style={{ fontSize: 11, color: textSecondary }}>
                  {PATRULS.filter(p => p.holat === 'faol').length} ta xodim navbatda
                </div>
              </div>
            </div>
            <div style={{
              fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 8,
              background: dark ? 'rgba(22,163,74,0.15)' : '#dcfce7', color: '#16a34a',
            }}>
              API tayyor
            </div>
          </div>

          <div className="space-y-2">
            {PATRULS.map(p => (
              <div
                key={p.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 12px', borderRadius: 10,
                  background: dark ? 'rgba(100,140,200,0.06)' : '#f8fafc',
                  border: `1px solid ${dark ? 'rgba(100,140,200,0.1)' : '#f1f5f9'}`,
                }}
              >
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: p.holat === 'faol'
                    ? (dark ? 'rgba(30,64,175,0.18)' : '#dbeafe')
                    : (dark ? 'rgba(100,116,139,0.18)' : '#f1f5f9'),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <UserCheck size={15} style={{ color: p.holat === 'faol' ? '#1e40af' : '#94a3b8' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>
                    {p.xodim}
                  </div>
                  <div style={{ fontSize: 11, color: textSecondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.zona} · {p.shift}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div style={{
                    fontSize: 10.5, fontWeight: 700, marginBottom: 2,
                    color: p.holat === 'faol' ? '#16a34a' : '#94a3b8',
                  }}>
                    {p.holat === 'faol' ? '● Faol' : '○ Dam'}
                  </div>
                  {p.holat === 'faol' && (
                    <div style={{ fontSize: 10, color: textSecondary }}>{p.oxirgi}</div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Lokatsiya — API ulangach real-time bo'ladi */}
          <div style={{
            marginTop: 10, padding: '8px 12px', borderRadius: 8,
            background: dark ? 'rgba(30,64,175,0.08)' : '#eff6ff',
            border: `1px solid ${dark ? 'rgba(30,64,175,0.15)' : '#bfdbfe'}`,
            fontSize: 11, color: '#1e40af',
          }}>
            <MapPin size={11} style={{ display: 'inline', marginRight: 5 }} />
            Xodimlar lokatsiyasi API ulangach real-time xaritada ko'rsatiladi
          </div>
        </div>

        {/* Janjal ogohlantirishlar */}
        <div
          className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
          style={{ background: cardBg, border: `1px solid ${border}` }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Siren size={17} strokeWidth={1.8} style={{ color: '#dc2626' }} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                  Janjal ogohlantirishlar
                </div>
                <div style={{ fontSize: 11, color: textSecondary }}>
                  AI kamera tahlili asosida
                </div>
              </div>
            </div>
            <div style={{
              fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 8,
              background: dark ? 'rgba(217,119,6,0.15)' : '#fef3c7', color: '#d97706',
            }}>
              Placeholder
            </div>
          </div>

          <div className="space-y-2 mb-3">
            {JANJAL_ALERTS.map(a => {
              const colMap: Record<string, { bg: string; text: string; label: string }> = {
                'yuqori': { bg: dark ? 'rgba(220,38,38,0.18)' : '#fee2e2', text: '#dc2626', label: 'Yuqori' },
                "o'rta":  { bg: dark ? 'rgba(217,119,6,0.18)' : '#fef3c7', text: '#d97706', label: "O'rta" },
                'past':   { bg: dark ? 'rgba(22,163,74,0.12)' : '#f0fdf4', text: '#16a34a', label: 'Past' },
              }
              const col = colMap[a.daraja] ?? colMap['past']
              const resolved = a.holat === 'hal qilindi'
              return (
                <div
                  key={a.id}
                  style={{
                    display: 'flex', gap: 10, padding: '9px 12px',
                    borderRadius: 10,
                    background: dark ? 'rgba(100,140,200,0.06)' : '#f8fafc',
                    border: `1px solid ${resolved
                      ? (dark ? 'rgba(100,140,200,0.08)' : '#f1f5f9')
                      : (dark ? 'rgba(220,38,38,0.2)' : '#fecaca')}`,
                    opacity: resolved ? 0.75 : 1,
                  }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                    background: col.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <AlertTriangle size={15} style={{ color: col.text }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>
                      {a.xabar}
                    </div>
                    <div style={{ fontSize: 11, color: textSecondary, marginTop: 1 }}>
                      {a.kamera} · {a.vaqt}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <div style={{
                      fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 5,
                      background: col.bg, color: col.text,
                    }}>
                      {col.label}
                    </div>
                    <div style={{
                      fontSize: 10, fontWeight: 600,
                      color: resolved ? '#16a34a' : '#d97706',
                    }}>
                      {resolved ? '✓ Hal' : '⏳ Tekshirilmoqda'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* API planner note */}
          <div style={{
            padding: '8px 12px', borderRadius: 8,
            background: dark ? 'rgba(217,119,6,0.08)' : '#fffbeb',
            border: `1px solid ${dark ? 'rgba(217,119,6,0.15)' : '#fde68a'}`,
            fontSize: 11, color: '#d97706',
          }}>
            <Siren size={11} style={{ display: 'inline', marginRight: 5 }} />
            Kamera AI integratsiyasi ulanganda real-time ogohlantirishlar ko'rsatiladi
          </div>
        </div>
      </div>

      {/* ── System status ── */}
      <div
        className="backdrop-blur-md rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm"
        style={{ background: cardBg, border: `1px solid ${border}` }}
      >
        <Activity size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
        <div className="flex items-center gap-6 flex-wrap">
          {[
            { label: 'Tizim holati', value: 'Faol', color: '#16a34a' },
            { label: 'Xotira', value: '2.4 TB / 8 TB', color: dark ? '#94a3b8' : '#1e293b' },
            { label: 'Tarmoq pings', value: '12 ms', color: '#1e40af' },
            { label: 'Kechagi voqealar', value: '23', color: '#d97706' },
          ].map(({ label, value, color }) => (
            <div key={label}>
              <span style={{ fontSize: 11, color: textSecondary }}>{label}: </span>
              <span style={{ fontSize: 12.5, fontWeight: 700, color }}>{value}</span>
            </div>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <CheckCircle2 size={14} style={{ color: '#16a34a' }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: '#16a34a' }}>Barcha tizimlar normal</span>
        </div>
      </div>
    </div>
  )
}
