import { useState } from 'react'
import {
  TreePine, Bot, Users, AlertTriangle,
  CheckCircle2, Clock, Filter, Mic, BarChart2, ChevronRight,
  DollarSign, Hammer,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import ModuleMap from '../components/ModuleMap'

// ── Static demo data ─────────────────────────────────────────────────────────
const PROJECTS = [
  { id: 1, nom: "Ko'cha apelsinlari",       tur: 'daraxtlar', holat: 'jarayonda',   progress: 72,  byudjet: '320M',  sarflangan: '231M',  mahal: "Navro'z ko'chasi", muddat: '2025-06-30', masul: 'Karimov A.',  coords: [40.7720, 72.3450] as [number, number] },
  { id: 2, nom: "Markaziy park ta'miri",    tur: 'park',      holat: 'tugatilgan',  progress: 100, byudjet: '1.2B',  sarflangan: '1.18B', mahal: 'Markaziy park',    muddat: '2025-04-15', masul: 'Yusupov B.',  coords: [40.7683, 72.3523] as [number, number] },
  { id: 3, nom: 'Mustaqillik xiyoboni',     tur: 'xiyobon',   holat: 'jarayonda',   progress: 44,  byudjet: '580M',  sarflangan: '256M',  mahal: 'Mustaqillik pr.',  muddat: '2025-08-01', masul: 'Holiqov S.',  coords: [40.7730, 72.3600] as [number, number] },
  { id: 4, nom: 'Yoshlik maydoni',          tur: 'maydon',    holat: 'rejalashgan', progress: 0,   byudjet: '240M',  sarflangan: '0',     mahal: 'Yoshlik mahallasi',muddat: '2025-09-20', masul: "To'rayev N.", coords: [40.7720, 72.3650] as [number, number] },
  { id: 5, nom: "Bahor gul bog'i",          tur: 'gulzor',    holat: 'jarayonda',   progress: 61,  byudjet: '180M',  sarflangan: '110M',  mahal: 'Bahor MFY',        muddat: '2025-05-31', masul: 'Qodirov R.',  coords: [40.7700, 72.3550] as [number, number] },
  { id: 6, nom: "Bobur ko'cha apelsinlari", tur: 'daraxtlar', holat: 'kechikish',   progress: 35,  byudjet: '290M',  sarflangan: '102M',  mahal: 'Bobur tumani',     muddat: '2025-05-01', masul: 'Mirzayev J.', coords: [40.7680, 72.3700] as [number, number] },
]

const WEEK_CHART = [12, 18, 9, 24, 31, 20, 27]
const WEEK_DAYS  = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']

const LOGS = [
  { vaqt: '09:15', loyiha: "Ko'cha apelsinlari",   xabar: '42 ta daraxt ekildi',          tur: 'ok'   },
  { vaqt: '08:40', loyiha: "Bahor gul bog'i",      xabar: "Sug'orish tizimi o'rnatildi", tur: 'ok'   },
  { vaqt: '08:10', loyiha: "Bobur ko'cha",         xabar: 'Muddat kechikishi qayd etildi', tur: 'warn' },
  { vaqt: '07:30', loyiha: 'Mustaqillik xiyoboni',  xabar: 'Beton quyish boshlandi',        tur: 'info' },
  { vaqt: '07:00', loyiha: 'Markaziy park',         xabar: 'Loyiha rasman topshirildi',     tur: 'ok'   },
]

const AI_QA = [
  { q: 'Kechikayotgan loyihalar?', a: "Bobur ko'cha apelsinlari loyihasi 2025-05-01 muddatidan o'tib ketgan (35% bajarilgan). Mas'ul Mirzayev J. bilan bog'lanish zarur." },
  { q: 'Budjeti eng katta loyiha?', a: "Mustaqillik xiyoboni — 580 mln so'm. Hozircha 44% bajarilgan, 2025-08-01 muddatida yakunlanishi rejalashgan." },
]

const HOLAT_CLR: Record<string, { dot: string; bg: string; text: string }> = {
  jarayonda:   { dot: '#3b82f6', bg: '#eff6ff', text: 'Jarayonda'   },
  tugatilgan:  { dot: '#22c55e', bg: '#f0fdf4', text: 'Tugatilgan'  },
  rejalashgan: { dot: '#8b5cf6', bg: '#f5f3ff', text: 'Rejalashgan' },
  kechikish:   { dot: '#ef4444', bg: '#fef2f2', text: 'Kechikish'   },
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ObodonlashtirishPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [selectedId, setSelectedId]   = useState<number | null>(null)
  const [activeLayer, setActiveLayer] = useState('loyihalar')
  const [aiInput, setAiInput]         = useState('')
  const [aiChat, setAiChat]           = useState<{ q: string; a: string }[]>(AI_QA)
  const [filterHolat, setFilterHolat] = useState('barchasi')

  const markers = PROJECTS.map(p => ({
    id: p.id,
    coords: p.coords,
    color: HOLAT_CLR[p.holat].dot,
    label: `${p.nom} ${p.progress}%`,
    balloonContent: `${p.nom} — ${p.progress}%`,
  }))

  const card    = dark ? 'bg-slate-800/80 border-slate-600/40' : 'bg-white/90 border-white/60'
  const txt     = dark ? 'text-slate-100' : 'text-slate-800'
  const sub     = dark ? 'text-slate-400' : 'text-slate-500'
  const divider = dark ? 'border-slate-700/60' : 'border-slate-200/70'

  const selectedProject = PROJECTS.find(p => p.id === selectedId) ?? null

  const filteredProjects = filterHolat === 'barchasi'
    ? PROJECTS
    : PROJECTS.filter(p => p.holat === filterHolat)

  function sendAi() {
    if (!aiInput.trim()) return
    setAiChat(c => [...c, { q: aiInput, a: 'Tahlil qilinmoqda... Demo rejimida javob mavjud emas.' }])
    setAiInput('')
  }

  const LAYERS = [
    { key: 'loyihalar', label: 'Faol loyihalar',  color: '#3b82f6' },
    { key: 'daraxtlar', label: 'Daraxtlar',        color: '#22c55e' },
    { key: 'parklar',   label: 'Parklar',           color: '#16a34a' },
    { key: 'maydonlar', label: 'Maydonlar',         color: '#8b5cf6' },
    { key: 'byudjet',   label: 'Byudjet zichligi',  color: '#f59e0b' },
    { key: 'muddat',    label: 'Muddat xavfi',      color: '#ef4444' },
  ]

  const maxChart = Math.max(...WEEK_CHART)

  const kpiData = [
    { label: 'Jami loyiha', val: '47', icon: TreePine, color: '#3b82f6', bg: dark ? 'rgba(59,130,246,0.15)' : '#eff6ff' },
    { label: 'Jarayonda',   val: '18', icon: Hammer,   color: '#f59e0b', bg: dark ? 'rgba(245,158,11,0.15)' : '#fffbeb' },
    { label: 'Tugatilgan',  val: '21', icon: CheckCircle2, color: '#22c55e', bg: dark ? 'rgba(34,197,94,0.12)' : '#f0fdf4' },
    { label: 'Kechikish',   val: '8',  icon: AlertTriangle, color: '#ef4444', bg: dark ? 'rgba(239,68,68,0.15)' : '#fef2f2' },
  ]

  return (
    <div className={`flex flex-col h-full overflow-hidden ${dark ? 'bg-slate-900/60' : 'bg-slate-50/80'}`}>

      {/* ── Top filter bar ── */}
      <div className={`mx-4 mt-4 mb-2 backdrop-blur-md border rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-sm ${card}`}>
        <div className="flex items-center gap-1.5 mr-2">
          <TreePine size={16} className="text-blue-600" />
          <span className={`font-semibold text-sm ${txt}`}>Obodonlashtirish</span>
        </div>
        <div className={`w-px h-5 ${dark ? 'bg-slate-600' : 'bg-slate-200'}`} />

        {[
          { label: 'Viloyat', val: 'Andijon' },
          { label: 'Tuman', val: 'Barchasi' },
          { label: 'Yil', val: '2025' },
        ].map(f => (
          <select key={f.label}
            className={`text-xs rounded-lg px-2 py-1 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-200 text-slate-700'} focus:outline-none`}
          >
            <option>{f.label}: {f.val}</option>
          </select>
        ))}

        <div className="flex items-center gap-1 ml-auto">
          {['barchasi', 'jarayonda', 'kechikish', 'tugatilgan', 'rejalashgan'].map(h => (
            <button key={h}
              onClick={() => setFilterHolat(h)}
              className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
              style={{
                background: filterHolat === h
                  ? (h === 'barchasi' ? '#3b82f6' : HOLAT_CLR[h]?.dot ?? '#3b82f6')
                  : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: filterHolat === h ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}
            >
              {h === 'barchasi' ? 'Barchasi' :
               h === 'jarayonda' ? '🔵 Jarayonda' :
               h === 'kechikish' ? '🔴 Kechikish' :
               h === 'tugatilgan' ? '🟢 Tugadi' : '🟣 Rejalashgan'}
            </button>
          ))}
          <button className="text-xs px-2.5 py-1 rounded-lg font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1"
            style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }}>
            <Filter size={12} /> Filtr
          </button>
        </div>
      </div>

      {/* ── 3-column body ── */}
      <div className="flex flex-1 gap-3 px-4 pb-4 min-h-0 overflow-auto">

        {/* ═══ LEFT PANEL ═══ */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-3">

          {/* KPI cards */}
          {kpiData.map(k => (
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

          {/* Kechikayotgan loyihalar */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm flex-1 ${card}`}>
            <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
              <AlertTriangle size={12} className="text-red-500" /> Kechikish xavfi
            </div>
            <div className="flex flex-col gap-1.5">
              {PROJECTS.filter(p => p.holat === 'kechikish' || (p.holat === 'jarayonda' && p.progress < 50)).map(p => (
                <button key={p.id}
                  onClick={() => setSelectedId(p.id === selectedId ? null : p.id)}
                  className={`flex items-center gap-2 text-left p-2 rounded-lg transition-all ${
                    selectedId === p.id
                      ? 'bg-blue-500/15 ring-1 ring-blue-500/40'
                      : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                  }`}
                >
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: HOLAT_CLR[p.holat].dot }} />
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-semibold truncate ${txt}`}>{p.nom}</div>
                    <div className={`text-xs ${sub}`}>{p.progress}% — {p.muddat}</div>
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

          {/* Map area — Yandex Maps 2.1 */}
          <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-shrink-0 relative ${card}`}
            style={{ height: 230 }}>
            <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />

            {/* Legend */}
            <div className="absolute bottom-2 left-2 flex gap-2 flex-wrap pointer-events-none" style={{ zIndex: 10 }}>
              {Object.entries(HOLAT_CLR).map(([k, v]) => (
                <div key={k} className="flex items-center gap-1 px-1.5 py-0.5 rounded"
                  style={{ background: dark ? 'rgba(15,23,42,0.8)' : 'rgba(255,255,255,0.88)', fontSize: 9.5 }}>
                  <div className="w-2 h-2 rounded-full" style={{ background: v.dot }} />
                  <span style={{ color: dark ? '#cbd5e1' : '#475569' }}>{v.text}</span>
                </div>
              ))}
            </div>

            {/* Selected project popup */}
            {selectedId && (() => {
              const p = PROJECTS.find(x => x.id === selectedId)
              if (!p) return null
              const cfg = HOLAT_CLR[p.holat]
              return (
                <div className="absolute top-2 right-2 pointer-events-none" style={{ zIndex: 10 }}>
                  <div className="rounded-xl shadow-lg px-3 py-2"
                    style={{ background: dark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)', minWidth: 140, border: `1px solid ${cfg.dot}55` }}>
                    <div className="font-bold mb-1" style={{ fontSize: 11, color: dark ? '#e2e8f0' : '#1e3a5f' }}>{p.nom}</div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <div className="w-2 h-2 rounded-full" style={{ background: cfg.dot }} />
                      <span style={{ fontSize: 10, color: cfg.dot, fontWeight: 700 }}>{cfg.text}</span>
                    </div>
                    <div style={{ fontSize: 10, color: dark ? '#94a3b8' : '#64748b' }}>Bajarildi: <b style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>{p.progress}%</b></div>
                    <div style={{ fontSize: 10, color: dark ? '#94a3b8' : '#64748b' }}>Byudjet: <b style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>{p.byudjet}</b></div>
                  </div>
                </div>
              )
            })()}
          </div>

          {/* Footer stats */}
          <div className="grid grid-cols-4 gap-2 flex-shrink-0">
            {[
              { label: 'Jami byudjet', val: '12.4B', icon: DollarSign, color: '#3b82f6' },
              { label: 'Sarflangan',   val: '7.1B',  icon: BarChart2,  color: '#22c55e' },
              { label: 'Ishchilar',    val: '384',   icon: Users,      color: '#8b5cf6' },
              { label: 'Kechikish',    val: '8',     icon: AlertTriangle, color: '#ef4444' },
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

          {/* Projects table */}
          <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden ${card}`}>
            <div className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
              <TreePine size={13} className="text-blue-600" /> Loyihalar portfeli
            </div>
            <div className="overflow-auto" style={{ maxHeight: 140 }}>
              <table className="w-full text-xs">
                <thead>
                  <tr className={`border-b ${divider}`}>
                    {['Loyiha', 'Holat', 'Bajarildi', 'Byudjet', 'Muddat', "Mas'ul"].map(h => (
                      <th key={h} className={`px-3 py-1.5 text-left font-semibold ${sub}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map(p => (
                    <tr key={p.id}
                      onClick={() => setSelectedId(p.id === selectedId ? null : p.id)}
                      className={`border-b cursor-pointer transition-colors ${divider} ${
                        selectedId === p.id
                          ? 'bg-blue-500/10'
                          : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                      }`}>
                      <td className={`px-3 py-2 font-medium ${txt}`}>{p.nom}</td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
                          style={{ background: HOLAT_CLR[p.holat].bg, color: HOLAT_CLR[p.holat].dot }}>
                          {HOLAT_CLR[p.holat].text}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-12 h-1.5 rounded-full overflow-hidden"
                            style={{ background: dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                            <div className="h-full rounded-full"
                              style={{ width: `${p.progress}%`, background: p.holat === 'tugatilgan' ? '#22c55e' : p.holat === 'kechikish' ? '#ef4444' : '#3b82f6' }} />
                          </div>
                          <span className={`font-semibold ${txt}`}>{p.progress}%</span>
                        </div>
                      </td>
                      <td className={`px-3 py-2 ${sub}`}>{p.byudjet}</td>
                      <td className={`px-3 py-2 ${sub}`}>{p.muddat}</td>
                      <td className={`px-3 py-2 ${sub}`}>{p.masul}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 7-kun chart + logs row */}
          <div className="grid grid-cols-2 gap-3">
            {/* Chart */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
              <div className={`text-xs font-semibold mb-3 flex items-center gap-1.5 ${txt}`}>
                <BarChart2 size={12} className="text-blue-600" /> Haftalik faollik
              </div>
              <div className="flex items-end gap-1.5 h-20">
                {WEEK_CHART.map((v, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                    <div className="w-full rounded-t-sm transition-all"
                      style={{
                        height: `${(v / maxChart) * 60}px`,
                        background: i === 6 ? '#3b82f6' : (dark ? 'rgba(59,130,246,0.35)' : 'rgba(59,130,246,0.25)'),
                      }} />
                    <span style={{ fontSize: 8.5, color: dark ? '#64748b' : '#94a3b8' }}>{WEEK_DAYS[i]}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Loglar */}
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm overflow-auto ${card}`} style={{ maxHeight: 160 }}>
              <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
                <Clock size={12} className="text-blue-600" /> Hodisalar
              </div>
              {LOGS.map((l, i) => (
                <div key={i} className={`flex items-start gap-1.5 py-1 border-b last:border-0 ${divider}`}>
                  <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1"
                    style={{ background: l.tur === 'ok' ? '#22c55e' : l.tur === 'warn' ? '#f59e0b' : l.tur === 'err' ? '#ef4444' : '#3b82f6' }} />
                  <div>
                    <div className={`text-xs font-medium ${txt}`} style={{ fontSize: 10.5 }}>{l.loyiha}</div>
                    <div className={`${sub}`} style={{ fontSize: 10 }}>{l.xabar}</div>
                  </div>
                  <span className={`ml-auto flex-shrink-0 ${sub}`} style={{ fontSize: 9.5 }}>{l.vaqt}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Selected project detail */}
          {selectedProject && (
            <div className={`backdrop-blur-md border rounded-xl p-4 shadow-sm ${card}`}
              style={{ borderColor: HOLAT_CLR[selectedProject.holat].dot + '66' }}>
              <div className="flex items-center justify-between mb-2">
                <div className={`text-sm font-bold ${txt}`}>{selectedProject.nom}</div>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: HOLAT_CLR[selectedProject.holat].bg, color: HOLAT_CLR[selectedProject.holat].dot }}>
                  {HOLAT_CLR[selectedProject.holat].text}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2">
                {[
                  ['Joylashuv', selectedProject.mahal],
                  ['Byudjet', selectedProject.byudjet],
                  ['Sarflangan', selectedProject.sarflangan],
                  ['Muddat', selectedProject.muddat],
                  ["Mas'ul", selectedProject.masul],
                  ['Bajarildi', `${selectedProject.progress}%`],
                ].map(([l, v]) => (
                  <div key={String(l)} className={`p-2 rounded-lg ${dark ? 'bg-white/5' : 'bg-slate-50'}`}>
                    <div className={`text-xs ${sub}`}>{l}</div>
                    <div className={`text-xs font-semibold ${txt}`}>{v}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full overflow-hidden"
                  style={{ background: dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${selectedProject.progress}%`, background: HOLAT_CLR[selectedProject.holat].dot }} />
                </div>
                <span className={`text-xs font-bold ${txt}`}>{selectedProject.progress}%</span>
              </div>
            </div>
          )}
        </div>

        {/* ═══ RIGHT PANEL ═══ */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-3">

          {/* AI assistant */}
          <div className="backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-1"
            style={{
              background: dark ? 'rgba(30,58,138,0.25)' : '#eff6ff',
              borderColor: dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.25)',
            }}>
            <div className="px-3 py-2.5 flex items-center gap-2 border-b"
              style={{ borderColor: dark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.2)' }}>
              <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                style={{ background: dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.12)' }}>
                <Bot size={13} className="text-blue-600" />
              </div>
              <span className={`text-xs font-semibold ${txt}`}>AI Obodonlashtirish</span>
              <span className="ml-auto text-xs px-1.5 py-0.5 rounded-full font-medium"
                style={{ background: dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>
                Faol
              </span>
            </div>

            <div className="flex flex-col gap-2 p-3 overflow-auto" style={{ maxHeight: 260 }}>
              {aiChat.map((qa, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <div className="self-end text-xs px-2.5 py-1.5 rounded-xl rounded-br-sm max-w-[90%]"
                    style={{ background: dark ? 'rgba(59,130,246,0.25)' : 'rgba(59,130,246,0.12)', color: dark ? '#93c5fd' : '#1d4ed8' }}>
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
                    border: `1px solid ${dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.2)'}`,
                    color: dark ? '#e2e8f0' : '#1e293b',
                  }}
                />
                <button onClick={sendAi} className="p-1.5 rounded-lg" style={{ background: '#3b82f6' }}>
                  <Mic size={12} color="#fff" />
                </button>
              </div>
              <button onClick={sendAi} className="w-full text-xs py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5"
                style={{ background: dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.12)', color: '#3b82f6' }}>
                <BarChart2 size={12} /> Tahlil qilish
              </button>
            </div>

            <div className="px-3 pb-3">
              <div className={`text-xs font-semibold mb-1.5 ${sub}`}>Tez tavsiyalar</div>
              {[
                "Bobur loyihasiga diqqat — muddat o'tdi",
                'Mustaqillik byudjetini tekshirish',
                'Yoshlik maydoni boshlash signali',
              ].map((t, i) => (
                <button key={i} className="w-full text-left text-xs px-2 py-1.5 rounded-lg mb-1 flex items-center gap-2 transition-all hover:opacity-80"
                  style={{ background: dark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.07)', color: dark ? '#93c5fd' : '#1d4ed8' }}>
                  <span className="text-blue-500 flex-shrink-0">›</span> {t}
                </button>
              ))}
            </div>
          </div>

          {/* Layers panel */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
              <Filter size={11} className="text-blue-600" /> Qatlamlar
            </div>
            {LAYERS.map(l => (
              <div key={l.key} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${divider}`}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: l.color, opacity: activeLayer === l.key ? 1 : 0.3 }} />
                  <span className={`text-xs ${activeLayer === l.key ? txt : sub}`}>{l.label}</span>
                </div>
                <button onClick={() => setActiveLayer(l.key)}
                  className="w-7 h-4 rounded-full flex items-center transition-all"
                  style={{ background: activeLayer === l.key ? '#3b82f6' : (dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'), paddingLeft: activeLayer === l.key ? 14 : 2 }}>
                  <div className="w-3 h-3 rounded-full bg-white shadow-sm" />
                </button>
              </div>
            ))}
          </div>

          {/* Loyiha holati umumiy */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
              <TreePine size={11} className="text-blue-600" /> Loyiha holati
            </div>
            {[
              { label: 'Jarayonda', val: '18', color: '#3b82f6' },
              { label: 'Tugatilgan', val: '21', color: '#22c55e' },
              { label: 'Rejalashgan', val: '8', color: '#8b5cf6' },
              { label: 'Kechikish', val: '8', color: '#ef4444' },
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
    </div>
  )
}
