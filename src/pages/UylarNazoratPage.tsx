import { useState } from 'react'
import {
  Home, Search, X, Filter, Bot, ChevronRight, MapPin,
  Camera, Cpu, Wrench, Eye, FileText, TrendingUp,
  AlertTriangle, CheckCircle2, Clock, Building2,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'

// ── Static demo data ─────────────────────────────────────────────────────────
const BUILDINGS = [
  {
    id: 1, addr: "Navro'z ko'chasi, 12-uy", mfy: "Yangiobod MFY", type: "Ko'p qavatli",
    floors: 5, pods: 2, units: 12, holat: 'yashil',
    sensor: 'Faol', camera: 'Ulangan', lastCheck: '08:41',
    history: [
      { date: '06.05.2026', text: "Datchik yangilandi, sensor 3-qavatda o'rnatildi" },
      { date: '28.04.2026', text: "Tashqi devor yorig'i tuzatildi" },
      { date: '15.04.2026', text: 'Rejalashtirilgan inspeksiya o'tkazildi' },
    ],
  },
  {
    id: 2, addr: "Mustaqillik MFY, 48-uy", mfy: "Navbahor MFY", type: "Ko'p qavatli",
    floors: 9, pods: 4, units: 36, holat: 'sariq',
    sensor: 'Ogohlantirish', camera: 'Ulangan', lastCheck: '07:55',
    history: [
      { date: '07.05.2026', text: "Suv ta'minoti muammosi aniqlandi" },
      { date: '01.05.2026', text: 'Lift texnik ko'rik o'tkazildi' },
    ],
  },
  {
    id: 3, addr: "Yoshlik ko'chasi, 7-blok", mfy: "Mustaqillik MFY", type: "Ko'p qavatli",
    floors: 14, pods: 3, units: 54, holat: 'qizil',
    sensor: 'Xato', camera: 'Uzilgan', lastCheck: '06:22',
    history: [
      { date: '07.05.2026', text: "Favqulodda xavf: tashqi panel ko'chirilishi aniqlandi" },
      { date: '05.05.2026', text: "Kamera uzildi, ta'mir buyurtmasi berildi" },
    ],
  },
  {
    id: 4, addr: "Bobur ko'chasi, 31-uy", mfy: "Yangiobod MFY", type: 'Hovlili',
    floors: 2, pods: 1, units: 4, holat: 'yashil',
    sensor: 'Faol', camera: 'Ulangan', lastCheck: '09:01',
    history: [
      { date: '04.05.2026', text: 'Davriy tekshiruv o'tkazildi' },
    ],
  },
]

const AI_RISK = [
  {
    addr: "Navro'z ko'chasi, 12-uy", risk: 74,
    reasons: ["Sensor 3-qavatda tebranish", "Bosim anomaliyasi"],
  },
  {
    addr: "Mustaqillik MFY, 48-uy", risk: 61,
    reasons: ["Lift tizimi ogohlantirishi", "Suv ta'minot muammosi"],
  },
  {
    addr: "Yoshlik ko'chasi, 7-blok", risk: 88,
    reasons: ["Panel ko'chish xavfi", "Kamera uzilgan"],
  },
]

const AUDIT_LOGS = [
  { time: '09:32', text: "Navro'z 12-uy: AI sensor anomaliyasini qayd etdi", tag: 'AI' },
  { time: '08:54', text: "Mustaqillik 48-uy: inspektor foto hisobot yukladi", tag: 'Foto' },
  { time: '07:40', text: "Yoshlik 7-blok: favqulodda xavf bayrog'i o'rnatildi", tag: 'Xavf' },
]

const AI_TAVSIYALAR = [
  {
    title: "Bugungi fokus",
    text: "Yoshlik 7-blok va Mustaqillik 48-uyga bugun inspektor yuborish tavsiya etiladi.",
    color: '#dc2626', bg: '#fee2e2',
  },
  {
    title: "Datchik kengaytirish",
    text: "226 ta datchik 81% uyni qamrab oladi — qolgan 19% uchun 43 ta yangi datchik tavsiya etiladi.",
    color: '#2563eb', bg: '#dbeafe',
  },
  {
    title: "Servis navbati",
    text: "37 ta faol ta'mir ishidan 12 tasi 3+ kun kechikmoqda, ustuvor navbat kerak.",
    color: '#d97706', bg: '#fef3c7',
  },
]

const FORECASTS = [
  { label: "Qizil kategoriya o'sishi", pct: 74, desc: "Keyingi 7 kunda 18 ta yangi uy qizil guruhga tushishi kutilmoqda", color: '#dc2626' },
  { label: "Lift tizimi xavfi", pct: 61, desc: "4 ta binoda lift texnik muammo ehtimoli yuqori", color: '#d97706' },
  { label: "Brigade yuklamasi", pct: 55, desc: "Hafta boshiga 52 ta ta'mir talabi kutilmoqda", color: '#2563eb' },
  { label: "Datchik qamrovi +26%", pct: 89, desc: "Yangi sensorlar o'rnatilsa qamrov 81% dan 100% ga ko'tariladi", color: '#16a34a' },
  { label: "Hududiy klaster", pct: 67, desc: "Navbahor MFY da 3 blok risk klasterga kirmoqda", color: '#7c3aed' },
]

const HOLAT_CFG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  yashil: { label: 'Yashil',  color: '#16a34a', bg: '#dcfce7', dot: '#16a34a' },
  sariq:  { label: 'Sariq',   color: '#d97706', bg: '#fef3c7', dot: '#d97706' },
  qizil:  { label: 'Qizil',   color: '#dc2626', bg: '#fee2e2', dot: '#dc2626' },
}

const MAP_MARKERS = [
  { x: 30, y: 40, addr: "Navro'z 12-uy",     holat: 'yashil', temp: 'A+' },
  { x: 62, y: 55, addr: "Mustaqillik 48-uy", holat: 'sariq',  temp: 'B' },
  { x: 75, y: 28, addr: "Yoshlik 7-blok",    holat: 'qizil',  temp: '!' },
]

const inputCls = 'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

// ── Component ─────────────────────────────────────────────────────────────────
export default function UylarNazoratPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [selectedId, setSelectedId]         = useState<number | null>(1)
  const [search, setSearch]                 = useState('')
  const [holatFilter, setHolatFilter]       = useState('')
  const [uyTuriFilter, setUyTuriFilter]     = useState('')
  const [aiQuery, setAiQuery]               = useState('')
  const [aiAnswer, setAiAnswer]             = useState('')
  const [showForecast, setShowForecast]     = useState(false)

  const textPrimary   = dark ? '#e2e8f0' : '#1e3a5f'
  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg        = dark ? 'rgba(18,30,50,0.88)' : 'rgba(255,255,255,0.93)'
  const borderColor   = dark ? 'rgba(100,140,200,0.14)' : 'rgba(219,234,254,0.85)'

  const selected = BUILDINGS.find(b => b.id === selectedId)

  const filtered = BUILDINGS.filter(b => {
    if (holatFilter && b.holat !== holatFilter) return false
    if (uyTuriFilter && b.type !== uyTuriFilter) return false
    if (search && !b.addr.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const handleAiAsk = () => {
    if (!aiQuery.trim()) return
    setAiAnswer(`"${aiQuery}" bo'yicha: tizim ma'lumotlariga ko'ra eng xavfli zona — Yoshlik 7-blok (88% risk). Bugun shu uyga inspeksiya belgilash tavsiya etiladi.`)
    setAiQuery('')
  }

  return (
    <div className="p-6 space-y-5">

      {/* ── Header ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div style={{
            width: 40, height: 40, borderRadius: 11,
            background: dark ? 'rgba(37,99,235,0.18)' : '#dbeafe',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Building2 size={20} strokeWidth={1.8} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Uylar Nazorati</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              Ko'p qavatli uylar monitoringi — datchik, kamera va AI tahlil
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
          <span style={{ fontSize: 13, fontWeight: 700, color: '#dc2626' }}>13 kritik</span>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Filter size={14} style={{ color: textSecondary }} />
          <select className={inputCls}>
            <option>Viloyat: Andijon</option>
            <option>Namangan</option>
            <option>Farg'ona</option>
          </select>
          <select className={inputCls}>
            <option>Tuman: Andijon</option>
            <option>Asaka</option>
            <option>Shahrixon</option>
          </select>
          <select className={inputCls}>
            <option>MFY: Barchasi</option>
            <option>Yangiobod</option>
            <option>Navbahor</option>
            <option>Mustaqillik</option>
          </select>
          <select className={inputCls} value={uyTuriFilter} onChange={e => setUyTuriFilter(e.target.value)}>
            <option value="">Uy turi: Barchasi</option>
            <option value="Ko'p qavatli">Ko'p qavatli</option>
            <option value="Hovlili">Hovlili</option>
            <option value="Xizmat">Xizmat</option>
          </select>
          <select className={inputCls} value={holatFilter} onChange={e => setHolatFilter(e.target.value)}>
            <option value="">Holat: Hammasi</option>
            <option value="yashil">Yashil</option>
            <option value="sariq">Sariq</option>
            <option value="qizil">Qizil</option>
          </select>
          <div className="relative flex-1 min-w-[160px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Manzil qidirish..."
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
              { label: 'Inspeksiya reja', color: '#2563eb', bg: '#dbeafe' },
              { label: 'Foto hisobot',    color: '#16a34a', bg: '#dcfce7' },
              { label: 'Bashorat',        color: '#7c3aed', bg: '#ede9fe', onClick: () => setShowForecast(true) },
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
          { label: 'Jami uylar', value: '4 286', sub: '+18 yangi',  color: '#2563eb', bg: dark ? 'rgba(37,99,235,0.15)' : '#dbeafe', Icon: Home },
          { label: 'Yashil',     value: '3 412', sub: '79.6%',      color: '#16a34a', bg: dark ? 'rgba(22,163,74,0.15)'  : '#dcfce7', Icon: CheckCircle2 },
          { label: 'Sariq',      value: '618',   sub: 'Diqqat kerak', color: '#d97706', bg: dark ? 'rgba(217,119,6,0.15)' : '#fef3c7', Icon: AlertTriangle },
          { label: 'Qizil',      value: '256',   sub: '13 kritik',   color: '#dc2626', bg: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2', Icon: AlertTriangle },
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

      {/* ── AI risk + Map ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* AI risk list */}
        <div style={{
          gridColumn: 'span 2',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, padding: 18,
        }}>
          <div className="flex items-center gap-2 mb-4">
            <Bot size={16} style={{ color: '#7c3aed' }} />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>AI Risk Reytingi</span>
          </div>
          <div className="space-y-3">
            {AI_RISK.map((r, i) => (
              <div key={i} style={{
                padding: '10px 12px', borderRadius: 10,
                background: dark ? 'rgba(220,38,38,0.08)' : '#fff5f5',
                border: `1px solid rgba(220,38,38,${r.risk > 80 ? '0.3' : '0.15'})`,
              }}>
                <div className="flex items-center justify-between mb-1">
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: textPrimary }}>{r.addr}</span>
                  <span style={{
                    fontSize: 11.5, fontWeight: 800, padding: '2px 8px', borderRadius: 20,
                    background: r.risk > 80 ? '#fee2e2' : '#fef3c7',
                    color: r.risk > 80 ? '#dc2626' : '#d97706',
                  }}>{r.risk}%</span>
                </div>
                <div className="flex gap-1 flex-wrap">
                  {r.reasons.map((reason, j) => (
                    <span key={j} style={{
                      fontSize: 10.5, color: '#dc2626',
                      background: 'rgba(220,38,38,0.08)',
                      padding: '1px 6px', borderRadius: 4,
                    }}>• {reason}</span>
                  ))}
                </div>
                <div style={{ marginTop: 6, height: 4, borderRadius: 4, background: dark ? 'rgba(255,255,255,0.08)' : '#f1f5f9', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 4, width: `${r.risk}%`, background: r.risk > 80 ? '#dc2626' : '#d97706', transition: 'width 0.8s' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fake map */}
        <div style={{
          gridColumn: 'span 3',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, padding: 16, position: 'relative', overflow: 'hidden',
        }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin size={15} style={{ color: '#2563eb' }} />
              <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Xarita</span>
            </div>
            <div className="flex gap-3 text-xs" style={{ color: textSecondary }}>
              {Object.entries(HOLAT_CFG).map(([k, v]) => (
                <span key={k} className="flex items-center gap-1">
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: v.color, display: 'inline-block' }} />
                  {v.label}
                </span>
              ))}
            </div>
          </div>

          {/* Map background */}
          <div style={{
            height: 220, borderRadius: 10, position: 'relative', overflow: 'hidden',
            background: dark
              ? 'linear-gradient(135deg, #0f1e35 0%, #132336 50%, #0d1b2e 100%)'
              : 'linear-gradient(135deg, #e8f4fd 0%, #d4eaf7 50%, #dff0fa 100%)',
          }}>
            {/* Grid */}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.12 }}>
              {Array.from({ length: 7 }, (_, i) => (
                <line key={`h${i}`} x1="0" y1={`${(i+1)*14}%`} x2="100%" y2={`${(i+1)*14}%`} stroke={dark ? '#60a5fa' : '#2563eb'} strokeWidth="0.5" />
              ))}
              {Array.from({ length: 10 }, (_, i) => (
                <line key={`v${i}`} x1={`${(i+1)*9}%`} y1="0" x2={`${(i+1)*9}%`} y2="100%" stroke={dark ? '#60a5fa' : '#2563eb'} strokeWidth="0.5" />
              ))}
            </svg>
            {/* Street blobs */}
            <div style={{ position: 'absolute', top: '30%', left: '10%', width: '80%', height: 3, background: dark ? 'rgba(96,165,250,0.15)' : 'rgba(37,99,235,0.12)', borderRadius: 2 }} />
            <div style={{ position: 'absolute', top: '60%', left: '15%', width: '65%', height: 3, background: dark ? 'rgba(96,165,250,0.10)' : 'rgba(37,99,235,0.08)', borderRadius: 2 }} />
            <div style={{ position: 'absolute', top: '10%', left: '45%', width: 3, height: '80%', background: dark ? 'rgba(96,165,250,0.12)' : 'rgba(37,99,235,0.10)', borderRadius: 2 }} />

            {/* Markers */}
            {MAP_MARKERS.map((m, i) => {
              const cfg = HOLAT_CFG[m.holat]
              const isCritical = m.holat === 'qizil'
              return (
                <div key={i} style={{
                  position: 'absolute', left: `${m.x}%`, top: `${m.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}>
                  {isCritical && (
                    <div style={{
                      position: 'absolute', inset: -8, borderRadius: '50%',
                      background: 'rgba(220,38,38,0.15)', animation: 'ping 1.2s cubic-bezier(0,0,0.2,1) infinite',
                    }} />
                  )}
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: cfg.color, border: '2px solid #fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: `0 2px 10px ${cfg.color}55`,
                    position: 'relative', zIndex: 1,
                  }}>
                    <Home size={12} color="#fff" strokeWidth={2} />
                  </div>
                  <div style={{
                    position: 'absolute', top: 32, left: '50%', transform: 'translateX(-50%)',
                    background: dark ? 'rgba(15,20,35,0.9)' : 'rgba(255,255,255,0.95)',
                    border: `1px solid ${cfg.color}55`, borderRadius: 6, padding: '3px 8px',
                    fontSize: 9.5, fontWeight: 700, color: cfg.color, whiteSpace: 'nowrap',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}>
                    {m.addr}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Coverage stats */}
          <div className="flex gap-4 mt-3 flex-wrap">
            {[
              { label: "Ko'rik qamrovi", value: '81%',   color: '#2563eb', Icon: Eye },
              { label: 'Datchik ulangan', value: '226',  color: '#7c3aed', Icon: Cpu },
              { label: 'Kamera bilan',    value: '94',   color: '#0891b2', Icon: Camera },
              { label: "Faol ta'mir",     value: '37',   color: '#d97706', Icon: Wrench },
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

      {/* ── Buildings table + Detail panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Table */}
        <div style={{
          gridColumn: 'span 3',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14, overflow: 'hidden',
        }}>
          <div style={{ padding: '14px 18px', borderBottom: `1px solid ${borderColor}` }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>
              Binolar ro'yxati ({filtered.length})
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.04)' }}>
                  {['Manzil', 'MFY', 'Tur', 'Datchik', 'Holat', ''].map(h => (
                    <th key={h} style={{
                      padding: '9px 14px', textAlign: 'left', fontSize: 11,
                      fontWeight: 600, color: textSecondary, whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((b, i) => {
                  const cfg = HOLAT_CFG[b.holat]
                  const isSelected = b.id === selectedId
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setSelectedId(b.id)}
                      style={{
                        background: isSelected
                          ? (dark ? 'rgba(37,99,235,0.12)' : 'rgba(37,99,235,0.06)')
                          : (i % 2 === 0 ? 'transparent' : (dark ? 'rgba(255,255,255,0.01)' : 'rgba(30,58,95,0.01)')),
                        cursor: 'pointer',
                        borderLeft: isSelected ? '3px solid #2563eb' : '3px solid transparent',
                        transition: 'background 0.15s',
                      }}
                    >
                      <td style={{ padding: '10px 14px', color: textPrimary, fontWeight: 600 }}>{b.addr}</td>
                      <td style={{ padding: '10px 14px', color: textSecondary }}>{b.mfy}</td>
                      <td style={{ padding: '10px 14px', color: textSecondary }}>{b.type}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                          background: b.sensor === 'Faol' ? (dark ? 'rgba(22,163,74,0.15)' : '#dcfce7')
                            : b.sensor === 'Ogohlantirish' ? (dark ? 'rgba(217,119,6,0.15)' : '#fef3c7')
                            : (dark ? 'rgba(220,38,38,0.15)' : '#fee2e2'),
                          color: b.sensor === 'Faol' ? '#16a34a' : b.sensor === 'Ogohlantirish' ? '#d97706' : '#dc2626',
                        }}>
                          {b.sensor}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                          background: dark ? `${cfg.color}22` : cfg.bg, color: cfg.color,
                        }}>
                          {cfg.label}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <ChevronRight size={14} style={{ color: isSelected ? '#2563eb' : textSecondary }} />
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
                background: dark ? 'rgba(37,99,235,0.2)' : '#dbeafe',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Building2 size={16} style={{ color: '#2563eb' }} />
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: textPrimary, margin: 0 }}>{selected.addr}</p>
                <p style={{ fontSize: 11, color: textSecondary, margin: 0 }}>{selected.mfy}</p>
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { label: 'Qavat', value: `${selected.floors} ta` },
                { label: "Pod'ezd", value: `${selected.pods} ta` },
                { label: 'Birlik', value: `${selected.units} ta` },
              ].map(item => (
                <div key={item.label} style={{
                  padding: '8px 10px', borderRadius: 8, textAlign: 'center',
                  background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)',
                  border: `1px solid ${borderColor}`,
                }}>
                  <p style={{ fontSize: 15, fontWeight: 800, color: '#2563eb', margin: 0 }}>{item.value}</p>
                  <p style={{ fontSize: 10.5, color: textSecondary, margin: 0 }}>{item.label}</p>
                </div>
              ))}
            </div>

            {/* Sensor holati */}
            <div style={{ marginBottom: 14 }}>
              <p style={{ fontSize: 11.5, fontWeight: 600, color: textSecondary, marginBottom: 8 }}>Sensor holati</p>
              <div className="space-y-2">
                {[
                  { label: 'Datchik', val: selected.sensor, color: selected.sensor === 'Faol' ? '#16a34a' : selected.sensor === 'Ogohlantirish' ? '#d97706' : '#dc2626' },
                  { label: 'Kamera',  val: selected.camera, color: selected.camera === 'Ulangan' ? '#16a34a' : '#dc2626' },
                  { label: 'So'nggi tekshiruv', val: selected.lastCheck, color: '#2563eb' },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span style={{ fontSize: 12, color: textSecondary }}>{item.label}</span>
                    <span style={{
                      fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                      background: `${item.color}18`, color: item.color,
                    }}>{item.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* O'zgarishlar tarixi */}
            <div>
              <p style={{ fontSize: 11.5, fontWeight: 600, color: textSecondary, marginBottom: 8 }}>O'zgarishlar tarixi</p>
              <div className="space-y-2">
                {selected.history.map((h, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: 8, padding: '8px 10px', borderRadius: 8,
                    background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)',
                    border: `1px solid ${borderColor}`,
                  }}>
                    <Clock size={12} style={{ color: textSecondary, flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <p style={{ fontSize: 10.5, color: '#2563eb', fontWeight: 600, margin: 0 }}>{h.date}</p>
                      <p style={{ fontSize: 11.5, color: textPrimary, margin: '2px 0 0' }}>{h.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Audit log ── */}
      <div style={{
        background: cardBg, border: `1px solid ${borderColor}`,
        borderRadius: 14, overflow: 'hidden',
      }}>
        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${borderColor}` }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: textPrimary }}>Audit jurnali</span>
        </div>
        <div style={{ padding: 16 }} className="space-y-2">
          {AUDIT_LOGS.map((log, i) => {
            const tagColor = log.tag === 'AI' ? '#7c3aed' : log.tag === 'Xavf' ? '#dc2626' : '#16a34a'
            return (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 14px', borderRadius: 10,
                background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)',
                border: `1px solid ${borderColor}`,
              }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#2563eb', minWidth: 36 }}>{log.time}</span>
                <span style={{
                  fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 20,
                  background: `${tagColor}15`, color: tagColor, flexShrink: 0,
                }}>{log.tag}</span>
                <span style={{ fontSize: 12.5, color: textPrimary }}>{log.text}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── AI Assistant ── */}
      <div style={{
        background: cardBg, border: `1px solid rgba(124,58,237,0.3)`,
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
            <p style={{ fontSize: 11, color: textSecondary, margin: 0 }}>Uylar nazorati bo'yicha savol bering</p>
          </div>
        </div>

        {/* Q&A */}
        <div className="flex gap-3 mb-4">
          <input
            value={aiQuery}
            onChange={e => setAiQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAiAsk()}
            placeholder="Masalan: Yoshlik 7-blokda qanday xavf bor?"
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

        {/* Tavsiyalar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {AI_TAVSIYALAR.map((t, i) => (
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
