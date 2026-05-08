import { useState } from 'react'
import {
  Trash2, Camera, Users, AlertTriangle, CheckCircle2,
  Clock, MapPin, TrendingUp, Bot, X, Filter, Search,
  BarChart2,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'

// ── Static demo data ─────────────────────────────────────────────────────────
const ZONES = [
  {
    id: 1, name: "Mustaqillik ko'chasi",  brigada: 'Brigada-4', progress: 92,
    holat: 'yakunlandi', lastPhoto: '08:12', area: '2.4 km',
  },
  {
    id: 2, name: "Temiryo'l hududi",     brigada: 'Brigada-2', progress: 61,
    holat: 'qayta',      lastPhoto: '08:31', area: '1.8 km',
  },
  {
    id: 3, name: "Yoshlar bog'i",        brigada: 'Brigada-1', progress: 78,
    holat: 'jarayonda',  lastPhoto: '07:55', area: '3.1 km',
  },
  {
    id: 4, name: 'Navbahor MFY',         brigada: 'Brigada-5', progress: 69,
    holat: 'kuzatuv',    lastPhoto: '07:28', area: '1.5 km',
  },
]

const HOLAT_CFG: Record<string, { label: string; color: string; bg: string }> = {
  yakunlandi: { label: 'Yakunlandi',      color: '#16a34a', bg: '#dcfce7' },
  qayta:      { label: 'Qayta tekshiruv', color: '#dc2626', bg: '#fee2e2' },
  jarayonda:  { label: 'Jarayonda',       color: '#2563eb', bg: '#dbeafe' },
  kuzatuv:    { label: 'Kuzatuv',         color: '#d97706', bg: '#fef3c7' },
}

const LOGS = [
  { time: '08:42', brigade: 'Brigada-2', text: "Temiryo'l hududi: qayta chiqish ogohlantirishi yuborildi", tag: 'Xavf' },
  { time: '08:15', brigade: 'Brigada-4', text: "Mustaqillik ko'chasi: tozalash yakunlandi, foto dalil yuklandi", tag: 'OK' },
  { time: '07:28', brigade: 'Brigada-5', text: 'Navbahor MFY: suyuq chiqindi dalil — kamera qayd etdi', tag: 'AI' },
]

const DAYS  = ['Dush', 'Sesh', 'Chor', 'Pays', 'Juma', 'Shan', 'Yak']
const CLEAN = [78, 64, 82, 91, 75, 88, 61]

const MAP_ZONES = [
  { x: 28, y: 42, name: "Mustaqillik ko'chasi", holat: 'yakunlandi', progress: 92 },
  { x: 58, y: 30, name: "Temiryo'l hududi",     holat: 'qayta',      progress: 61 },
  { x: 72, y: 60, name: "Yoshlar bog'i",         holat: 'jarayonda',  progress: 78 },
  { x: 42, y: 68, name: 'Navbahor MFY',          holat: 'kuzatuv',    progress: 69 },
]

const MAP_LAYERS = [
  { id: 'tozalangan', label: 'Tozalangan hududlar', color: '#16a34a', active: true },
  { id: 'kamera',     label: 'Kamera (18 faol)',     color: '#2563eb', active: true },
  { id: 'brigada',    label: "Brigada (6 yo'nalishda)", color: '#7c3aed', active: true },
  { id: 'heat',       label: 'Heat overlay',          color: '#d97706', active: false },
  { id: 'shubha',     label: "Shubhali nuqta",        color: '#dc2626', active: true },
  { id: 'foto',       label: 'Foto audit',             color: '#0891b2', active: false },
]

const inputCls = 'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

// ── Component ─────────────────────────────────────────────────────────────────
export default function TozaHududPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [layers, setLayers] = useState(MAP_LAYERS)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(2)

  const textPrimary   = dark ? '#e2e8f0' : '#1e3a5f'
  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg        = dark ? 'rgba(18,30,50,0.88)' : 'rgba(255,255,255,0.93)'
  const borderColor   = dark ? 'rgba(100,140,200,0.14)' : 'rgba(219,234,254,0.85)'

  const toggleLayer = (id: string) =>
    setLayers(ls => ls.map(l => l.id === id ? { ...l, active: !l.active } : l))

  const selected = ZONES.find(z => z.id === selectedId)
  const filtered = ZONES.filter(z =>
    !search || z.name.toLowerCase().includes(search.toLowerCase()) || z.brigada.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6 space-y-5">

      {/* ── Header ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div style={{
            width: 40, height: 40, borderRadius: 11,
            background: dark ? 'rgba(22,163,74,0.18)' : '#dcfce7',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Trash2 size={20} strokeWidth={1.8} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Toza Hudud</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              Tozalik nazorati — kamera, brigada va AI tahlil
            </p>
          </div>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 7,
          padding: '7px 14px', borderRadius: 10,
          background: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2',
          border: '1px solid rgba(220,38,38,0.3)',
        }}>
          <AlertTriangle size={16} style={{ color: '#dc2626' }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#dc2626' }}>4 AI risk</span>
        </div>
      </div>

      {/* ── Search ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Filter size={14} style={{ color: textSecondary }} />
          <select className={inputCls}>
            <option>Viloyat: Andijon</option>
            <option>Namangan</option>
          </select>
          <select className={inputCls}>
            <option>Tuman: Andijon</option>
            <option>Asaka</option>
          </select>
          <div className="relative flex-1 min-w-[160px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Zona yoki brigada qidirish..."
              className={`${inputCls} w-full pl-9 ${search ? 'pr-8' : 'pr-3'}`}
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Faol kamera', value: '18', sub: "Hozir ishlamoqda",   color: '#2563eb', bg: dark ? 'rgba(37,99,235,0.15)' : '#dbeafe',   Icon: Camera },
          { label: 'Brigada ishda', value: '06', sub: "6 yo'nalishda",    color: '#16a34a', bg: dark ? 'rgba(22,163,74,0.15)'  : '#dcfce7',   Icon: Users },
          { label: 'Foto dalil',  value: '09',   sub: 'Bugun yuklangan',  color: '#0891b2', bg: dark ? 'rgba(8,145,178,0.15)'  : '#cffafe',   Icon: Camera },
          { label: 'AI risk',    value: '04',    sub: 'AI belgilagan',    color: '#dc2626', bg: dark ? 'rgba(220,38,38,0.15)'  : '#fee2e2',   Icon: Bot },
        ].map(c => (
          <div key={c.label} style={{
            background: cardBg, border: `1px solid ${borderColor}`,
            borderRadius: 14, padding: '16px 18px',
            boxShadow: '0 2px 12px rgba(30,58,95,0.07)',
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 9, background: c.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10,
            }}>
              <c.Icon size={18} strokeWidth={1.8} style={{ color: c.color }} />
            </div>
            <p style={{ fontSize: 22, fontWeight: 800, color: c.color, margin: 0 }}>{c.value}</p>
            <p style={{ fontSize: 11.5, color: textPrimary, fontWeight: 600, margin: '2px 0' }}>{c.label}</p>
            <p style={{ fontSize: 11, color: textSecondary, margin: 0 }}>{c.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Map + Alert ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Map */}
        <div style={{
          gridColumn: 'span 2',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, padding: 16,
        }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin size={15} style={{ color: '#16a34a' }} />
              <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Tozalik xaritasi</span>
            </div>
          </div>

          {/* Layer toggles */}
          <div className="flex flex-wrap gap-2 mb-3">
            {layers.map(l => (
              <button
                key={l.id}
                onClick={() => toggleLayer(l.id)}
                style={{
                  padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                  border: `1px solid ${l.color}44`,
                  background: l.active ? `${l.color}18` : (dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)'),
                  color: l.active ? l.color : textSecondary, cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: l.active ? l.color : textSecondary, marginRight: 5 }} />
                {l.label}
              </button>
            ))}
          </div>

          {/* Map background */}
          <div style={{
            height: 240, borderRadius: 10, position: 'relative', overflow: 'hidden',
            background: dark
              ? 'linear-gradient(135deg, #0a1628 0%, #0f1e35 50%, #091525 100%)'
              : 'linear-gradient(135deg, #e8f5e9 0%, #d4edda 50%, #e0f2e0 100%)',
          }}>
            {/* Grid */}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.1 }}>
              {Array.from({ length: 7 }, (_, i) => (
                <line key={`h${i}`} x1="0" y1={`${(i+1)*14}%`} x2="100%" y2={`${(i+1)*14}%`} stroke={dark ? '#4ade80' : '#16a34a'} strokeWidth="0.5" />
              ))}
              {Array.from({ length: 10 }, (_, i) => (
                <line key={`v${i}`} x1={`${(i+1)*9}%`} y1="0" x2={`${(i+1)*9}%`} y2="100%" stroke={dark ? '#4ade80' : '#16a34a'} strokeWidth="0.5" />
              ))}
            </svg>

            {/* Green zone overlays */}
            <div style={{
              position: 'absolute', left: '15%', top: '25%', width: '35%', height: '30%',
              background: 'rgba(22,163,74,0.12)', borderRadius: 8,
              border: '1px solid rgba(22,163,74,0.25)',
            }} />
            <div style={{
              position: 'absolute', left: '55%', top: '50%', width: '30%', height: '28%',
              background: 'rgba(22,163,74,0.08)', borderRadius: 8,
              border: '1px solid rgba(22,163,74,0.15)',
            }} />

            {/* Heat blob (if heat layer is active) */}
            {layers.find(l => l.id === 'heat')?.active && (
              <div style={{
                position: 'absolute', left: '45%', top: '15%', width: 120, height: 80,
                background: 'radial-gradient(ellipse, rgba(220,38,38,0.3) 0%, transparent 70%)',
                filter: 'blur(16px)',
              }} />
            )}

            {/* Road lines */}
            <div style={{ position: 'absolute', top: '38%', left: '5%', width: '90%', height: 2, background: dark ? 'rgba(74,222,128,0.12)' : 'rgba(22,163,74,0.1)', borderRadius: 1 }} />
            <div style={{ position: 'absolute', top: '65%', left: '10%', width: '75%', height: 2, background: dark ? 'rgba(74,222,128,0.08)' : 'rgba(22,163,74,0.07)', borderRadius: 1 }} />
            <div style={{ position: 'absolute', top: '5%', left: '48%', width: 2, height: '90%', background: dark ? 'rgba(74,222,128,0.10)' : 'rgba(22,163,74,0.09)', borderRadius: 1 }} />

            {/* Markers */}
            {MAP_ZONES.map((m, i) => {
              const cfg = HOLAT_CFG[m.holat]
              const isBad = m.holat === 'qayta'
              return (
                <div key={i} style={{
                  position: 'absolute', left: `${m.x}%`, top: `${m.y}%`,
                  transform: 'translate(-50%, -50%)', cursor: 'pointer',
                }}>
                  {isBad && (
                    <div style={{
                      position: 'absolute', inset: -8, borderRadius: '50%',
                      background: 'rgba(220,38,38,0.15)', animation: 'ping 1.2s cubic-bezier(0,0,0.2,1) infinite',
                    }} />
                  )}
                  <div style={{
                    width: 30, height: 30, borderRadius: '50%',
                    background: cfg.color, border: '2px solid #fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: `0 2px 10px ${cfg.color}55`,
                    position: 'relative', zIndex: 1,
                  }}>
                    <Trash2 size={13} color="#fff" strokeWidth={2} />
                  </div>
                  <div style={{
                    position: 'absolute', top: 34, left: '50%', transform: 'translateX(-50%)',
                    background: dark ? 'rgba(10,20,40,0.95)' : 'rgba(255,255,255,0.95)',
                    border: `1px solid ${cfg.color}44`, borderRadius: 6, padding: '3px 8px',
                    fontSize: 9.5, fontWeight: 700, color: cfg.color, whiteSpace: 'nowrap',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}>
                    {m.name} — {m.progress}%
                  </div>
                </div>
              )
            })}

            {/* Shubhali nuqta */}
            {layers.find(l => l.id === 'shubha')?.active && (
              <div style={{ position: 'absolute', left: '63%', top: '22%' }}>
                <div style={{
                  width: 22, height: 22, borderRadius: '50%',
                  background: '#dc2626', border: '2px solid #fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(220,38,38,0.5)',
                  animation: 'pulse 1.5s infinite',
                }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#fff' }}>!</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Alert detail panel */}
        <div style={{
          background: cardBg, border: `1px solid rgba(220,38,38,0.25)`,
          borderRadius: 14, padding: 18,
        }}>
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={16} style={{ color: '#dc2626' }} />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Faol ogohlantirish</span>
          </div>

          <div style={{
            padding: '12px 14px', borderRadius: 10, marginBottom: 14,
            background: dark ? 'rgba(220,38,38,0.1)' : '#fff5f5',
            border: '1px solid rgba(220,38,38,0.25)',
          }}>
            <p style={{ fontSize: 12.5, fontWeight: 700, color: '#dc2626', margin: '0 0 8px' }}>
              Temiryo'l hududi
            </p>
            {[
              { label: 'Holat',       val: 'Qayta chiqish kerak', color: '#dc2626' },
              { label: 'Brigada',     val: 'Brigada-2',            color: '#7c3aed' },
              { label: "So'nggi foto", val: '08:31',               color: '#2563eb' },
              { label: 'Risk',        val: 'Yuqori',               color: '#dc2626' },
            ].map(item => (
              <div key={item.label} className="flex justify-between items-center mb-1">
                <span style={{ fontSize: 11.5, color: textSecondary }}>{item.label}</span>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: item.color }}>{item.val}</span>
              </div>
            ))}
          </div>

          {/* Zones quick view */}
          <div className="space-y-2">
            {ZONES.map(z => {
              const cfg = HOLAT_CFG[z.holat]
              return (
                <div
                  key={z.id}
                  onClick={() => setSelectedId(z.id)}
                  style={{
                    padding: '8px 10px', borderRadius: 8,
                    background: selectedId === z.id
                      ? (dark ? 'rgba(22,163,74,0.12)' : 'rgba(22,163,74,0.06)')
                      : (dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)'),
                    border: `1px solid ${selectedId === z.id ? '#16a34a44' : borderColor}`,
                    cursor: 'pointer',
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span style={{ fontSize: 12, fontWeight: 600, color: textPrimary }}>{z.name}</span>
                    <span style={{
                      fontSize: 10.5, fontWeight: 700, padding: '1px 7px', borderRadius: 20,
                      background: dark ? `${cfg.color}20` : cfg.bg, color: cfg.color,
                    }}>{cfg.label}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span style={{ fontSize: 11, color: textSecondary }}>{z.brigada}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color }}>{z.progress}%</span>
                  </div>
                  <div style={{ marginTop: 5, height: 3, borderRadius: 3, background: dark ? 'rgba(255,255,255,0.08)' : '#f1f5f9', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${z.progress}%`, borderRadius: 3, background: cfg.color, transition: 'width 0.6s' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Cleaning table ── */}
      <div style={{
        background: cardBg, border: `1px solid ${borderColor}`,
        borderRadius: 14, overflow: 'hidden',
      }}>
        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${borderColor}` }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>
            Tozalash zonalari ({filtered.length})
          </span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.04)' }}>
                {['Zona', 'Brigada', 'Progress', "Hudud", "So'nggi foto", 'Holat'].map(h => (
                  <th key={h} style={{
                    padding: '9px 16px', textAlign: 'left', fontSize: 11,
                    fontWeight: 600, color: textSecondary, whiteSpace: 'nowrap',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((z, i) => {
                const cfg = HOLAT_CFG[z.holat]
                const isSelected = z.id === selectedId
                return (
                  <tr
                    key={z.id}
                    onClick={() => setSelectedId(z.id)}
                    style={{
                      background: isSelected
                        ? (dark ? 'rgba(22,163,74,0.08)' : 'rgba(22,163,74,0.04)')
                        : (i % 2 === 0 ? 'transparent' : (dark ? 'rgba(255,255,255,0.01)' : 'rgba(30,58,95,0.01)')),
                      cursor: 'pointer',
                      borderLeft: isSelected ? '3px solid #16a34a' : '3px solid transparent',
                    }}
                  >
                    <td style={{ padding: '11px 16px', color: textPrimary, fontWeight: 600 }}>{z.name}</td>
                    <td style={{ padding: '11px 16px', color: textSecondary }}>{z.brigada}</td>
                    <td style={{ padding: '11px 16px', minWidth: 120 }}>
                      <div className="flex items-center gap-2">
                        <div style={{ flex: 1, height: 5, borderRadius: 3, background: dark ? 'rgba(255,255,255,0.1)' : '#f1f5f9' }}>
                          <div style={{ height: '100%', width: `${z.progress}%`, borderRadius: 3, background: cfg.color, transition: 'width 0.6s' }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: cfg.color, minWidth: 30 }}>{z.progress}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '11px 16px', color: textSecondary }}>{z.area}</td>
                    <td style={{ padding: '11px 16px' }}>
                      <div className="flex items-center gap-1">
                        <Clock size={11} style={{ color: textSecondary }} />
                        <span style={{ fontSize: 12, color: textSecondary }}>{z.lastPhoto}</span>
                      </div>
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20,
                        background: dark ? `${cfg.color}22` : cfg.bg, color: cfg.color,
                      }}>{cfg.label}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Logs + Chart ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Logs */}
        <div style={{
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, overflow: 'hidden',
        }}>
          <div style={{ padding: '14px 18px', borderBottom: `1px solid ${borderColor}` }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Faollik jurnali</span>
          </div>
          <div style={{ padding: 16 }} className="space-y-2">
            {LOGS.map((log, i) => {
              const tagColor = log.tag === 'AI' ? '#7c3aed' : log.tag === 'Xavf' ? '#dc2626' : '#16a34a'
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                  padding: '10px 14px', borderRadius: 10,
                  background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)',
                  border: `1px solid ${borderColor}`,
                }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#16a34a', minWidth: 36, marginTop: 1 }}>{log.time}</span>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span style={{
                        fontSize: 10.5, fontWeight: 700, padding: '1px 7px', borderRadius: 20,
                        background: `${tagColor}15`, color: tagColor,
                      }}>{log.tag}</span>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: '#7c3aed' }}>{log.brigade}</span>
                    </div>
                    <p style={{ fontSize: 12.5, color: textPrimary, margin: 0 }}>{log.text}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 7-day chart */}
        <div style={{
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, padding: 18,
        }}>
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 size={15} style={{ color: '#16a34a' }} />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>7 kunlik trend</span>
            <span style={{ fontSize: 11, color: textSecondary, marginLeft: 'auto' }}>O'rtacha: 77%</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 140 }}>
            {DAYS.map((day, i) => {
              const val = CLEAN[i]
              const isToday = i === 6
              const isBad = val < 70
              return (
                <div key={day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{
                    fontSize: 11, fontWeight: 700,
                    color: isBad ? '#dc2626' : (isToday ? '#16a34a' : textSecondary),
                  }}>{val}%</span>
                  <div style={{
                    width: '100%', height: `${val}%`, borderRadius: '5px 5px 0 0',
                    background: isBad
                      ? 'linear-gradient(180deg, #dc2626, #ef4444)'
                      : isToday
                        ? 'linear-gradient(180deg, #16a34a, #22c55e)'
                        : (dark ? 'rgba(22,163,74,0.5)' : 'rgba(22,163,74,0.35)'),
                    transition: 'height 0.6s ease',
                    boxShadow: isToday ? '0 0 10px rgba(22,163,74,0.3)' : 'none',
                  }} />
                  <span style={{
                    fontSize: 10.5,
                    color: isToday ? '#16a34a' : textSecondary,
                    fontWeight: isToday ? 700 : 400,
                  }}>{day}</span>
                </div>
              )
            })}
          </div>
          <div style={{
            marginTop: 16, padding: '8px 12px', borderRadius: 8,
            background: dark ? 'rgba(220,38,38,0.08)' : '#fff5f5',
            border: '1px solid rgba(220,38,38,0.2)',
            fontSize: 11.5, color: '#dc2626', fontWeight: 600,
          }}>
            ⚠️ Yakshanba kuni 61% — hafta eng past ko'rsatkichi
          </div>
        </div>
      </div>

      {/* ── AI section ── */}
      <div style={{
        background: cardBg, border: `1px solid rgba(124,58,237,0.25)`,
        borderRadius: 14, padding: 18,
      }}>
        <div className="flex items-center gap-2 mb-3">
          <Bot size={16} style={{ color: '#7c3aed' }} />
          <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>AI Tahlil</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              title: "Bugungi fokus",
              text: "Temiryo'l hududi qayta tekshiruv talab qiladi — Brigada-2 ni erta yo'naltiring.",
              color: '#dc2626', bg: '#fee2e2',
            },
            {
              title: "Kamera qamrovi",
              text: "18 kamera 74% hududni qamrab oladi — 6 ta yangi kamera o'rnatish tavsiya etiladi.",
              color: '#2563eb', bg: '#dbeafe',
            },
            {
              title: "Brigada unumdorligi",
              text: "Brigada-4 bugun 92% bajarib yetakchilik qilmoqda — eng yaxshi natija.",
              color: '#16a34a', bg: '#dcfce7',
            },
          ].map((t, i) => (
            <div key={i} style={{
              padding: '12px 14px', borderRadius: 10,
              background: dark ? `${t.color}12` : t.bg,
              border: `1px solid ${t.color}30`,
            }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: t.color, margin: '0 0 4px' }}>{t.title}</p>
              <p style={{ fontSize: 12, color: textPrimary, margin: 0, lineHeight: 1.5 }}>{t.text}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
