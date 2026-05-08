import { useState } from 'react'
import {
  TreePine, Search, X, Filter, Bot, ChevronRight, MapPin,
  TrendingUp, AlertTriangle, CheckCircle2, Clock, Camera,
  Users, BarChart2,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'

// ── Static demo data ─────────────────────────────────────────────────────────
const PROJECTS = [
  {
    id: 1,
    name: "Navro'z skveri yoritish",
    type: 'Yoritish',
    mfy: "Yangiobod MFY",
    progress: 68,
    holat: 'jarayonda',
    start: '12.04.2026',
    deadline: '29.04.2026',
    brigades: 3,
    done: 14, total: 20,
    cable: 72,
    photos: 6,
    contractor: "NurTex LLC",
    budget: '48M so'm',
  },
  {
    id: 2,
    name: "Mustaqillik bolalar maydoni",
    type: "Ko'kalamzorlashtirish",
    mfy: "Navbahor MFY",
    progress: 100,
    holat: 'yakunlangan',
    start: '01.04.2026',
    deadline: '20.04.2026',
    brigades: 2,
    done: 12, total: 12,
    cable: 100,
    photos: 14,
    contractor: "YashilQurish",
    budget: '36M so'm',
  },
  {
    id: 3,
    name: "Yoshlik xiyoboni daraxt ekish",
    type: "Ko'kalamzorlashtirish",
    mfy: "Mustaqillik MFY",
    progress: 14,
    holat: 'rejada',
    start: '10.05.2026',
    deadline: '05.06.2026',
    brigades: 1,
    done: 2, total: 18,
    cable: 0,
    photos: 1,
    contractor: "Yashil Andijon",
    budget: '62M so'm',
  },
  {
    id: 4,
    name: "Bobur trotuar ta'miri",
    type: "Yo'lak ta'miri",
    mfy: "Yangiobod MFY",
    progress: 52,
    holat: 'jarayonda',
    start: '22.04.2026',
    deadline: '15.05.2026',
    brigades: 2,
    done: 8, total: 16,
    cable: 50,
    photos: 5,
    contractor: "QuruvchiPro",
    budget: '29M so'm',
  },
]

const HOLAT_CFG: Record<string, { label: string; color: string; bg: string }> = {
  jarayonda:  { label: 'Jarayonda',   color: '#2563eb', bg: '#dbeafe' },
  yakunlangan:{ label: 'Yakunlangan', color: '#16a34a', bg: '#dcfce7' },
  rejada:     { label: 'Rejada',      color: '#d97706', bg: '#fef3c7' },
  kechikish:  { label: 'Kechikish',   color: '#dc2626', bg: '#fee2e2' },
}

const PRIORITY_AREAS = [
  {
    name: "Navro'z markaziy skveri",
    risk: 81, type: 'Yoritish', brigades: 3, color: '#dc2626',
  },
  {
    name: "Mustaqillik MFY bolalar maydoni",
    risk: 55, type: "Ko'kalamzor", brigades: 2, color: '#d97706',
  },
  {
    name: "Yoshlik xiyoboni",
    risk: 67, type: "Ko'kalamzorlashtirish", brigades: 1, color: '#7c3aed',
  },
]

const FORECASTS = [
  { label: 'Ustuvor hudud', pct: 81, desc: "Navro'z skveri 15 kun kechikish xavfida, resurs oshirish kerak", color: '#dc2626' },
  { label: 'Kechikish xavfi', pct: 58, desc: "7 loyiha deadline o'tishi ehtimoli yuqori", color: '#d97706' },
  { label: 'Budjet bosimi', pct: 44, desc: "3 loyiha qayta hisob-kitobga muhtoj", color: '#2563eb' },
  { label: "Ko'kalamzor +21%", pct: 89, desc: "Ko'kalamzorlashtirish dasturi bajarilsa shaharda yashillik 21% oshadi", color: '#16a34a' },
  { label: 'Pudratchi yuklamasi', pct: 67, desc: "19 pudratchi dan 12 tasi maksimal yuklamada", color: '#7c3aed' },
]

const AUDIT_LOGS = [
  { time: '09:18', text: "Navro'z skveri: 3-brigada 14-ustun o'rnatdi, foto yuklandi", tag: 'Foto' },
  { time: '08:41', text: "Yoshlik xiyoboni: loyiha boshlanish sanasi 10.05 ga belgilandi", tag: 'Yangi' },
  { time: '07:56', text: "Bobur trotuar: material yetkazib berish kechikdi — xavf bayrog'i", tag: 'Xavf' },
]

const DAYS    = ['Dush', 'Sesh', 'Chor', 'Pays', 'Juma', 'Shan', 'Yak']
const PROGRESS = [44, 52, 61, 68, 64, 70, 68]

const MAP_MARKERS = [
  { x: 32, y: 45, name: "Navro'z skveri",         holat: 'jarayonda',   pct: 68 },
  { x: 60, y: 58, name: "Mustaqillik maydoni",     holat: 'yakunlangan', pct: 100 },
  { x: 70, y: 28, name: "Yoshlik xiyoboni",        holat: 'rejada',      pct: 14 },
]

const inputCls = 'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

// ── Component ─────────────────────────────────────────────────────────────────
export default function ObodonlashtirishPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [selectedId, setSelectedId]     = useState<number | null>(1)
  const [search, setSearch]             = useState('')
  const [typeFilter, setTypeFilter]     = useState('')
  const [holatFilter, setHolatFilter]   = useState('')
  const [showForecast, setShowForecast] = useState(false)
  const [aiQuery, setAiQuery]           = useState('')
  const [aiAnswer, setAiAnswer]         = useState('')

  const textPrimary   = dark ? '#e2e8f0' : '#1e3a5f'
  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg        = dark ? 'rgba(18,30,50,0.88)' : 'rgba(255,255,255,0.93)'
  const borderColor   = dark ? 'rgba(100,140,200,0.14)' : 'rgba(219,234,254,0.85)'

  const selected = PROJECTS.find(p => p.id === selectedId)

  const filtered = PROJECTS.filter(p => {
    if (holatFilter && p.holat !== holatFilter) return false
    if (typeFilter && p.type !== typeFilter) return false
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const handleAiAsk = () => {
    if (!aiQuery.trim()) return
    setAiAnswer(`"${aiQuery}" savoli bo'yicha: eng ustuvor loyiha — Navro'z skveri yoritish (81% risk, 15 kun kechikish xavfi). Resurs va brigada ko'paytirish tavsiya etiladi.`)
    setAiQuery('')
  }

  return (
    <div className="p-6 space-y-5">

      {/* ── Header ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div style={{
            width: 40, height: 40, borderRadius: 11,
            background: dark ? 'rgba(5,150,105,0.18)' : '#d1fae5',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <TreePine size={20} strokeWidth={1.8} style={{ color: '#059669' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Obodonlashtirish</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              Ko'kalamzorlashtirish, yoritish va yo'lak ta'miri loyihalari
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
          <span style={{ fontSize: 13, fontWeight: 700, color: '#dc2626' }}>25 kechikayotgan</span>
        </div>
      </div>

      {/* ── Filters ── */}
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
          <select className={inputCls}>
            <option>MFY: Barchasi</option>
            <option>Yangiobod</option>
            <option>Navbahor</option>
            <option>Mustaqillik</option>
          </select>
          <select className={inputCls} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">Loyiha turi: Barchasi</option>
            <option value="Ko'kalamzorlashtirish">Ko'kalamzorlashtirish</option>
            <option value="Yoritish">Yoritish</option>
            <option value="Yo'lak ta'miri">Yo'lak ta'miri</option>
          </select>
          <select className={inputCls} value={holatFilter} onChange={e => setHolatFilter(e.target.value)}>
            <option value="">Status: Hammasi</option>
            <option value="rejada">Rejada</option>
            <option value="jarayonda">Jarayonda</option>
            <option value="yakunlangan">Yakunlangan</option>
            <option value="kechikish">Kechikish</option>
          </select>
          <div className="relative flex-1 min-w-[150px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Loyiha qidirish..."
              className={`${inputCls} w-full pl-9 ${search ? 'pr-8' : 'pr-3'}`}
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={13} />
              </button>
            )}
          </div>
          <div className="flex gap-2 ml-auto">
            {[
              { label: "Topshiriq yuborish", color: '#2563eb', bg: '#dbeafe' },
              { label: 'Foto progress',      color: '#16a34a', bg: '#dcfce7' },
              { label: 'Bashorat',           color: '#7c3aed', bg: '#ede9fe', onClick: () => setShowForecast(true) },
            ].map(btn => (
              <button
                key={btn.label}
                onClick={btn.onClick}
                style={{
                  padding: '6px 12px', borderRadius: 8, border: `1px solid ${btn.color}44`,
                  background: dark ? `${btn.color}22` : btn.bg,
                  color: btn.color, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Jami loyihalar', value: '218', sub: '+12 yangi',        color: '#059669', bg: dark ? 'rgba(5,150,105,0.15)' : '#d1fae5', Icon: TreePine },
          { label: 'Faol ishlar',    value: '67',  sub: '29%',              color: '#2563eb', bg: dark ? 'rgba(37,99,235,0.15)' : '#dbeafe', Icon: BarChart2 },
          { label: 'Yakunlangan',    value: '126', sub: 'Bugun 4 ta',       color: '#16a34a', bg: dark ? 'rgba(22,163,74,0.15)' : '#dcfce7', Icon: CheckCircle2 },
          { label: 'Kechikayotgan',  value: '25',  sub: '7 yuqori risk',    color: '#dc2626', bg: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2', Icon: AlertTriangle },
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

      {/* ── Priority areas + Map ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Priority areas */}
        <div style={{
          gridColumn: 'span 2',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, padding: 18,
        }}>
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={15} style={{ color: '#dc2626' }} />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Ustuvor hududlar</span>
          </div>
          <p style={{ fontSize: 11, color: textSecondary, marginBottom: 14 }}>
            6 ta loyiha material kutmoqda · 3 ta qayta hisob-kitobda
          </p>
          <div className="space-y-3">
            {PRIORITY_AREAS.map((a, i) => (
              <div key={i} style={{
                padding: '11px 13px', borderRadius: 10,
                background: dark ? `${a.color}10` : `${a.color}08`,
                border: `1px solid ${a.color}25`,
              }}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p style={{ fontSize: 12.5, fontWeight: 700, color: textPrimary, margin: '0 0 2px' }}>{a.name}</p>
                    <p style={{ fontSize: 11, color: textSecondary, margin: 0 }}>{a.type} · {a.brigades} brigada</p>
                  </div>
                  <span style={{
                    fontSize: 12, fontWeight: 800, padding: '2px 9px', borderRadius: 20,
                    background: `${a.color}18`, color: a.color, flexShrink: 0, marginLeft: 8,
                  }}>{a.risk}%</span>
                </div>
                <div style={{ height: 4, borderRadius: 4, background: dark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }}>
                  <div style={{ height: '100%', width: `${a.risk}%`, borderRadius: 4, background: a.color, transition: 'width 0.8s' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Map */}
        <div style={{
          gridColumn: 'span 3',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, padding: 16,
        }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin size={15} style={{ color: '#059669' }} />
              <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Loyihalar xaritasi</span>
            </div>
            <div className="flex gap-3 text-xs" style={{ color: textSecondary }}>
              {Object.entries(HOLAT_CFG).slice(0,3).map(([k, v]) => (
                <span key={k} className="flex items-center gap-1">
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: v.color, display: 'inline-block' }} />
                  {v.label}
                </span>
              ))}
            </div>
          </div>

          <div style={{
            height: 220, borderRadius: 10, position: 'relative', overflow: 'hidden',
            background: dark
              ? 'linear-gradient(135deg, #0d1a10 0%, #102018 50%, #0c1a10 100%)'
              : 'linear-gradient(135deg, #e8f5e9 0%, #dcedc8 50%, #e8f5e9 100%)',
          }}>
            {/* Grid */}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.1 }}>
              {Array.from({ length: 7 }, (_, i) => (
                <line key={`h${i}`} x1="0" y1={`${(i+1)*14}%`} x2="100%" y2={`${(i+1)*14}%`} stroke="#059669" strokeWidth="0.5" />
              ))}
              {Array.from({ length: 10 }, (_, i) => (
                <line key={`v${i}`} x1={`${(i+1)*9}%`} y1="0" x2={`${(i+1)*9}%`} y2="100%" stroke="#059669" strokeWidth="0.5" />
              ))}
            </svg>
            {/* Park blobs */}
            <div style={{ position: 'absolute', left: '20%', top: '35%', width: '28%', height: '30%', background: 'rgba(5,150,105,0.12)', borderRadius: 8, border: '1px solid rgba(5,150,105,0.2)' }} />
            <div style={{ position: 'absolute', left: '55%', top: '48%', width: '32%', height: '28%', background: 'rgba(22,163,74,0.10)', borderRadius: 8, border: '1px solid rgba(22,163,74,0.15)' }} />
            {/* Streets */}
            <div style={{ position: 'absolute', top: '35%', left: '5%', width: '90%', height: 2, background: dark ? 'rgba(74,222,128,0.1)' : 'rgba(5,150,105,0.12)', borderRadius: 1 }} />
            <div style={{ position: 'absolute', top: '62%', left: '10%', width: '75%', height: 2, background: dark ? 'rgba(74,222,128,0.07)' : 'rgba(5,150,105,0.08)', borderRadius: 1 }} />
            <div style={{ position: 'absolute', top: '5%', left: '46%', width: 2, height: '90%', background: dark ? 'rgba(74,222,128,0.08)' : 'rgba(5,150,105,0.10)', borderRadius: 1 }} />

            {/* Markers */}
            {MAP_MARKERS.map((m, i) => {
              const cfg = HOLAT_CFG[m.holat]
              const isNew = m.holat === 'rejada'
              return (
                <div key={i} style={{
                  position: 'absolute', left: `${m.x}%`, top: `${m.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}>
                  {isNew && (
                    <div style={{
                      position: 'absolute', inset: -8, borderRadius: '50%',
                      background: 'rgba(217,119,6,0.15)', animation: 'ping 1.2s cubic-bezier(0,0,0.2,1) infinite',
                    }} />
                  )}
                  <div style={{
                    width: 30, height: 30, borderRadius: '50%',
                    background: cfg.color, border: '2px solid #fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: `0 2px 10px ${cfg.color}55`,
                    position: 'relative', zIndex: 1,
                  }}>
                    <TreePine size={13} color="#fff" strokeWidth={2} />
                  </div>
                  <div style={{
                    position: 'absolute', top: 34, left: '50%', transform: 'translateX(-50%)',
                    background: dark ? 'rgba(10,22,14,0.95)' : 'rgba(255,255,255,0.95)',
                    border: `1px solid ${cfg.color}44`, borderRadius: 6, padding: '3px 8px',
                    fontSize: 9.5, fontWeight: 700, color: cfg.color, whiteSpace: 'nowrap',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}>
                    {m.name} {m.pct}%
                  </div>
                </div>
              )
            })}
          </div>

          {/* Summary stats */}
          <div className="flex gap-4 mt-3 flex-wrap">
            {[
              { label: "O'rtacha progress", value: '74%',  color: '#059669', Icon: TrendingUp },
              { label: 'Faol pudratchi',    value: '19',   color: '#2563eb', Icon: Users },
              { label: 'Foto checkpoint',   value: '42',   color: '#0891b2', Icon: Camera },
              { label: 'AI tavsiya',        value: '11',   color: '#7c3aed', Icon: Bot },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-1.5">
                <div style={{
                  width: 26, height: 26, borderRadius: 7,
                  background: dark ? `${s.color}22` : `${s.color}18`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <s.Icon size={12} style={{ color: s.color }} />
                </div>
                <div>
                  <p style={{ fontSize: 12.5, fontWeight: 800, color: s.color, margin: 0 }}>{s.value}</p>
                  <p style={{ fontSize: 10, color: textSecondary, margin: 0 }}>{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Projects table + Detail ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Table */}
        <div style={{
          gridColumn: 'span 3',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, overflow: 'hidden',
        }}>
          <div style={{ padding: '14px 18px', borderBottom: `1px solid ${borderColor}` }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>
              Loyihalar ({filtered.length})
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.04)' }}>
                  {['Loyiha', 'Tur', 'MFY', 'Progress', 'Deadline', 'Status', ''].map(h => (
                    <th key={h} style={{
                      padding: '9px 14px', textAlign: 'left', fontSize: 11,
                      fontWeight: 600, color: textSecondary, whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => {
                  const cfg = HOLAT_CFG[p.holat]
                  const isSelected = p.id === selectedId
                  const isLate = p.holat === 'kechikish'
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      style={{
                        background: isSelected
                          ? (dark ? 'rgba(5,150,105,0.12)' : 'rgba(5,150,105,0.06)')
                          : isLate
                            ? (dark ? 'rgba(220,38,38,0.06)' : 'rgba(220,38,38,0.03)')
                            : (i % 2 === 0 ? 'transparent' : (dark ? 'rgba(255,255,255,0.01)' : 'rgba(30,58,95,0.01)')),
                        cursor: 'pointer',
                        borderLeft: isSelected ? '3px solid #059669' : '3px solid transparent',
                      }}
                    >
                      <td style={{ padding: '10px 14px', color: textPrimary, fontWeight: 600, maxWidth: 160 }}>
                        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.name}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', color: textSecondary, whiteSpace: 'nowrap' }}>{p.type}</td>
                      <td style={{ padding: '10px 14px', color: textSecondary, whiteSpace: 'nowrap' }}>{p.mfy}</td>
                      <td style={{ padding: '10px 14px', minWidth: 110 }}>
                        <div className="flex items-center gap-2">
                          <div style={{ flex: 1, height: 5, borderRadius: 3, background: dark ? 'rgba(255,255,255,0.1)' : '#f1f5f9' }}>
                            <div style={{ height: '100%', width: `${p.progress}%`, borderRadius: 3, background: cfg.color, transition: 'width 0.6s' }} />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 700, color: cfg.color, minWidth: 30 }}>{p.progress}%</span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px', color: textSecondary, whiteSpace: 'nowrap', fontSize: 11.5 }}>{p.deadline}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                          background: dark ? `${cfg.color}22` : cfg.bg, color: cfg.color,
                          whiteSpace: 'nowrap',
                        }}>{cfg.label}</span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <ChevronRight size={14} style={{ color: isSelected ? '#059669' : textSecondary }} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail panel */}
        {selected && (
          <div style={{
            gridColumn: 'span 2',
            background: cardBg, border: `1px solid ${borderColor}`,
            borderRadius: 14, padding: 18,
          }}>
            <div className="flex items-center gap-2 mb-4">
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: dark ? 'rgba(5,150,105,0.2)' : '#d1fae5',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <TreePine size={16} style={{ color: '#059669' }} />
              </div>
              <div>
                <p style={{ fontSize: 12.5, fontWeight: 700, color: textPrimary, margin: 0 }}>{selected.name}</p>
                <p style={{ fontSize: 11, color: textSecondary, margin: 0 }}>{selected.type} · {selected.mfy}</p>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              {[
                { label: 'Boshlanish', value: selected.start },
                { label: 'Muddat', value: selected.deadline },
              ].map(item => (
                <div key={item.label} style={{
                  padding: '8px 10px', borderRadius: 8,
                  background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)',
                  border: `1px solid ${borderColor}`,
                }}>
                  <p style={{ fontSize: 10.5, color: textSecondary, margin: '0 0 2px' }}>{item.label}</p>
                  <p style={{ fontSize: 12.5, fontWeight: 700, color: textPrimary, margin: 0 }}>{item.value}</p>
                </div>
              ))}
            </div>

            {/* Progress details */}
            <div className="space-y-2 mb-4">
              <p style={{ fontSize: 11.5, fontWeight: 600, color: textSecondary }}>Bajarilish holati</p>
              {[
                { label: 'Brigada', value: `${selected.brigades} ta`, color: '#7c3aed' },
                { label: "O'rnatilgan ustun", value: `${selected.done}/${selected.total}`, color: '#2563eb' },
                { label: 'Kabel ulash', value: `${selected.cable}%`, color: '#059669' },
                { label: 'Foto checkpoint', value: `${selected.photos} ta`, color: '#0891b2' },
                { label: 'Pudratchi', value: selected.contractor, color: '#d97706' },
                { label: 'Budjet', value: selected.budget, color: '#16a34a' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span style={{ fontSize: 12, color: textSecondary }}>{item.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>

            {/* Progress bar */}
            <div style={{ marginTop: 6 }}>
              <div className="flex justify-between mb-1">
                <span style={{ fontSize: 11, color: textSecondary }}>Umumiy progress</span>
                <span style={{ fontSize: 12, fontWeight: 800, color: HOLAT_CFG[selected.holat].color }}>{selected.progress}%</span>
              </div>
              <div style={{ height: 8, borderRadius: 6, background: dark ? 'rgba(255,255,255,0.08)' : '#f1f5f9', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 6,
                  width: `${selected.progress}%`,
                  background: `linear-gradient(90deg, ${HOLAT_CFG[selected.holat].color}, ${HOLAT_CFG[selected.holat].color}cc)`,
                  transition: 'width 0.8s',
                }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Audit log + Chart ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Audit log */}
        <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 14, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: `1px solid ${borderColor}` }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Faollik jurnali</span>
          </div>
          <div style={{ padding: 16 }} className="space-y-2">
            {AUDIT_LOGS.map((log, i) => {
              const tagColor = log.tag === 'Xavf' ? '#dc2626' : log.tag === 'Yangi' ? '#2563eb' : '#16a34a'
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                  padding: '10px 14px', borderRadius: 10,
                  background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)',
                  border: `1px solid ${borderColor}`,
                }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#059669', minWidth: 36, marginTop: 1 }}>{log.time}</span>
                  <div>
                    <span style={{
                      fontSize: 10.5, fontWeight: 700, padding: '1px 7px', borderRadius: 20,
                      background: `${tagColor}15`, color: tagColor, marginRight: 8,
                    }}>{log.tag}</span>
                    <span style={{ fontSize: 12.5, color: textPrimary }}>{log.text}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 7-day progress chart */}
        <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 14, padding: 18 }}>
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 size={15} style={{ color: '#059669' }} />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>7 kunlik progress</span>
            <span style={{ fontSize: 11, color: textSecondary, marginLeft: 'auto' }}>
              O'rtacha: {Math.round(PROGRESS.reduce((a,b) => a+b,0)/7)}%
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 140 }}>
            {DAYS.map((day, i) => {
              const val = PROGRESS[i]
              const isToday = i === 6
              const isLow = val < 60
              return (
                <div key={day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{
                    fontSize: 11, fontWeight: 700,
                    color: isLow ? '#dc2626' : (isToday ? '#059669' : textSecondary),
                  }}>{val}%</span>
                  <div style={{
                    width: '100%', height: `${val}%`, borderRadius: '5px 5px 0 0',
                    background: isLow
                      ? 'linear-gradient(180deg, #dc2626, #ef4444)'
                      : isToday
                        ? 'linear-gradient(180deg, #059669, #10b981)'
                        : (dark ? 'rgba(5,150,105,0.5)' : 'rgba(5,150,105,0.4)'),
                    transition: 'height 0.6s ease',
                    boxShadow: isToday ? '0 0 10px rgba(5,150,105,0.3)' : 'none',
                  }} />
                  <span style={{
                    fontSize: 10.5,
                    color: isToday ? '#059669' : textSecondary,
                    fontWeight: isToday ? 700 : 400,
                  }}>{day}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── AI Assistant ── */}
      <div style={{
        background: cardBg, border: `1px solid rgba(124,58,237,0.25)`,
        borderRadius: 14, padding: 18,
      }}>
        <div className="flex items-center gap-2 mb-4">
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: dark ? 'rgba(124,58,237,0.2)' : '#ede9fe',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Bot size={17} style={{ color: '#7c3aed' }} />
          </div>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: textPrimary, margin: 0 }}>AI Yordamchi</p>
            <p style={{ fontSize: 11, color: textSecondary, margin: 0 }}>Obodonlashtirish loyihalari bo'yicha savol bering</p>
          </div>
        </div>

        <div className="flex gap-3 mb-4">
          <input
            value={aiQuery}
            onChange={e => setAiQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAiAsk()}
            placeholder="Masalan: Qaysi loyiha deadline o'tish xavfida?"
            className={`${inputCls} flex-1`}
          />
          <button
            onClick={handleAiAsk}
            style={{
              padding: '7px 16px', borderRadius: 8,
              background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
              color: '#fff', fontSize: 12.5, fontWeight: 600,
              border: 'none', cursor: 'pointer',
            }}
          >
            Yuborish
          </button>
        </div>
        {aiAnswer && (
          <div style={{
            padding: '10px 14px', borderRadius: 10, marginBottom: 14,
            background: dark ? 'rgba(124,58,237,0.1)' : '#f5f3ff',
            border: '1px solid rgba(124,58,237,0.2)',
            fontSize: 12.5, color: textPrimary, lineHeight: 1.5,
          }}>
            🤖 {aiAnswer}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              title: 'Bugungi fokus',
              text: "Navro'z skveri yoritish loyihasi 15 kun kechikish xavfida — 81% risk.",
              color: '#dc2626', bg: '#fee2e2',
            },
            {
              title: 'Material muammo',
              text: "6 ta loyiha material kutmoqda — ta'minot zanjirini tezlashtirish kerak.",
              color: '#d97706', bg: '#fef3c7',
            },
            {
              title: 'Eng yaxshi natija',
              text: "Mustaqillik bolalar maydoni 100% yakunlandi — Brigada-2 natijalari mukammal.",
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

      {/* ── Forecast Modal ── */}
      {showForecast && (
        <div
          onClick={() => setShowForecast(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: dark ? '#0f1e35' : '#fff',
              border: `1px solid ${borderColor}`, borderRadius: 18,
              padding: 28, width: 500, maxWidth: '95vw',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            }}
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <TrendingUp size={18} style={{ color: '#7c3aed' }} />
                <span style={{ fontSize: 16, fontWeight: 700, color: textPrimary }}>AI Bashorat</span>
              </div>
              <button onClick={() => setShowForecast(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} style={{ color: textSecondary }} />
              </button>
            </div>
            <div className="space-y-4">
              {FORECASTS.map((f, i) => (
                <div key={i} style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.03)',
                  border: `1px solid ${borderColor}`,
                }}>
                  <div className="flex items-center justify-between mb-2">
                    <span style={{ fontSize: 13, fontWeight: 700, color: textPrimary }}>{f.label}</span>
                    <span style={{
                      fontSize: 12, fontWeight: 800, padding: '2px 10px', borderRadius: 20,
                      background: `${f.color}18`, color: f.color,
                    }}>{f.pct}%</span>
                  </div>
                  <p style={{ fontSize: 12, color: textSecondary, margin: '0 0 8px' }}>{f.desc}</p>
                  <div style={{ height: 5, borderRadius: 4, background: dark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }}>
                    <div style={{ height: '100%', borderRadius: 4, width: `${f.pct}%`, background: f.color, transition: 'width 0.8s' }} />
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowForecast(false)}
              style={{
                marginTop: 18, width: '100%', padding: '10px', borderRadius: 10,
                background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                color: '#fff', fontWeight: 600, fontSize: 13,
                border: 'none', cursor: 'pointer',
              }}
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
