import { useState } from 'react'
import {
  Home, Bot, Camera, Cpu, Wrench, Eye,
  AlertTriangle, CheckCircle2, Clock, Building2,
  Mic, BarChart2, ChevronRight, Filter,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import ModuleMap from '../components/ModuleMap'

// ── Static demo data ─────────────────────────────────────────────────────────
const BUILDINGS = [
  { id: 1, name: "Navro'z 12-uy",    address: "Navro'z ko'chasi 12",      holat: 'red',    xavf: 87, qavatlar: 9,  kvartiralar: 72, yil: 1978, oxirgiKorik: '2025-03-10', muammo: "Poydevor yorig'i, suv o'tkazmaslik", coords: [40.7720, 72.3450] as [number, number] },
  { id: 2, name: 'Mustaqillik 48-uy', address: "Mustaqillik pr. 48",       holat: 'yellow', xavf: 54, qavatlar: 5,  kvartiralar: 40, yil: 1985, oxirgiKorik: '2025-04-02', muammo: 'Dam quvurlari eskirgan',              coords: [40.7660, 72.3500] as [number, number] },
  { id: 3, name: 'Yoshlik 7-blok',   address: "Yoshlik mahallasi, 7-blok", holat: 'red',    xavf: 91, qavatlar: 12, kvartiralar: 96, yil: 1971, oxirgiKorik: '2025-01-28', muammo: "Ko'tarilish konstruktsiyasi",         coords: [40.7720, 72.3650] as [number, number] },
  { id: 4, name: 'Bahor MFY 3-uy',   address: "Bahor MFY, 3-ko'cha",      holat: 'green',  xavf: 12, qavatlar: 4,  kvartiralar: 32, yil: 2001, oxirgiKorik: '2025-04-28', muammo: 'Holat yaxshi',                        coords: [40.7700, 72.3550] as [number, number] },
]

const AUDIT = [
  { sana: '2025-04-28', tur: 'Ko\'rik', natija: 'O\'tdi', masul: 'Karimov A.' },
  { sana: '2025-03-10', tur: 'Nazorat', natija: 'Muammo', masul: 'Yusupov B.' },
  { sana: '2025-01-15', tur: 'Ta\'mir', natija: 'Bajarildi', masul: 'Xo\'jayev S.' },
]

const AI_QA = [
  { q: 'Eng xavfli uylar?', a: "Yoshlik 7-blok (91%) va Navro'z 12-uy (87%) — darhol tekshiruv kerak." },
  { q: 'Navro\'z 12 muammosi?', a: "Poydevor yorig'i aniqlangan. 2025-03-10 ko'rikda qayd etilgan. Tez ta'mirlash tavsiya etiladi." },
]


const HOLAT_CLR: Record<string, { dot: string; badge: string; text: string }> = {
  red:    { dot: '#ef4444', badge: '#fef2f2', text: 'Xavfli' },
  yellow: { dot: '#f59e0b', badge: '#fffbeb', text: 'Kuzatuv' },
  green:  { dot: '#22c55e', badge: '#f0fdf4', text: 'Yaxshi' },
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function UylarNazoratPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [activeLayer, setActiveLayer] = useState('xavf')
  const [aiInput, setAiInput] = useState('')
  const [aiChat, setAiChat] = useState<{ q: string; a: string }[]>(AI_QA)
  const [filterHolat, setFilterHolat] = useState('barchasi')


  const markers = BUILDINGS.map(b => ({
    id: b.id,
    coords: b.coords,
    color: HOLAT_CLR[b.holat].dot,
    label: `${b.name} (${b.xavf}%)`,
    balloonContent: `${b.name} — Xavf: ${b.xavf}%`,
  }))

  const card    = dark ? 'bg-slate-800/80 border-slate-600/40' : 'bg-white/90 border-white/60'
  const txt     = dark ? 'text-slate-100' : 'text-slate-800'
  const sub     = dark ? 'text-slate-400' : 'text-slate-500'
  const divider = dark ? 'border-slate-700/60' : 'border-slate-200/70'

  const selectedBuilding = BUILDINGS.find(b => b.id === selectedId) ?? null

  const filteredBuildings = filterHolat === 'barchasi'
    ? BUILDINGS
    : BUILDINGS.filter(b => b.holat === filterHolat)

  function sendAi() {
    if (!aiInput.trim()) return
    setAiChat(c => [...c, { q: aiInput, a: 'Tahlil qilinmoqda... Demo rejimida javob mavjud emas.' }])
    setAiInput('')
  }

  const LAYERS = [
    { key: 'xavf',     label: 'Xavf darajasi', color: '#ef4444' },
    { key: 'yoshlik',  label: 'Bino yoshi',    color: '#f59e0b' },
    { key: 'korik',    label: 'Ko\'rik holati', color: '#3b82f6' },
    { key: 'tamir',    label: 'Ta\'mir',        color: '#8b5cf6' },
    { key: 'kamera',   label: 'Kameralar',      color: '#22c55e' },
    { key: 'sensor',   label: 'Sensorlar',      color: '#06b6d4' },
  ]

  return (
    <div className={`flex flex-col h-full overflow-hidden ${dark ? 'bg-slate-900/60' : 'bg-slate-50/80'}`}>

      {/* ── Top filter bar ── */}
      <div className={`mx-4 mt-4 mb-2 backdrop-blur-md border rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-sm ${card}`}>
        <div className="flex items-center gap-1.5 mr-2">
          <Home size={16} className="text-green-600" />
          <span className={`font-semibold text-sm ${txt}`}>Uylar nazorati</span>
        </div>
        <div className={`w-px h-5 ${dark ? 'bg-slate-600' : 'bg-slate-200'}`} />

        {[
          { label: 'Viloyat', val: 'Andijon' },
          { label: 'Tuman', val: 'Andijon sh.' },
          { label: 'MFY', val: 'Barchasi' },
        ].map(f => (
          <select key={f.label}
            className={`text-xs rounded-lg px-2 py-1 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-200 text-slate-700'} focus:outline-none`}
          >
            <option>{f.label}: {f.val}</option>
          </select>
        ))}

        <div className="flex items-center gap-1 ml-auto">
          {['barchasi', 'red', 'yellow', 'green'].map(h => (
            <button key={h}
              onClick={() => setFilterHolat(h)}
              className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
              style={{
                background: filterHolat === h
                  ? (h === 'barchasi' ? '#16a34a' : h === 'red' ? '#ef4444' : h === 'yellow' ? '#f59e0b' : '#22c55e')
                  : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: filterHolat === h ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}
            >
              {h === 'barchasi' ? 'Barchasi' : h === 'red' ? '🔴 Xavfli' : h === 'yellow' ? '🟡 Kuzatuv' : '🟢 Yaxshi'}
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
          {[
            { label: 'Jami binolar', val: '4 286', icon: Building2, color: '#16a34a', bg: dark ? 'rgba(22,163,74,0.15)' : '#dcfce7' },
            { label: 'Yashil holat', val: '3 412', icon: CheckCircle2, color: '#22c55e', bg: dark ? 'rgba(34,197,94,0.12)' : '#f0fdf4' },
            { label: 'Kuzatuv',      val: '618',   icon: Eye,          color: '#f59e0b', bg: dark ? 'rgba(245,158,11,0.15)' : '#fffbeb' },
            { label: 'Xavfli',       val: '256',   icon: AlertTriangle, color: '#ef4444', bg: dark ? 'rgba(239,68,68,0.15)' : '#fef2f2' },
          ].map(k => (
            <div key={k.label} className={`backdrop-blur-md border rounded-xl px-3 py-2.5 shadow-sm ${card}`}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: k.bg }}>
                  <k.icon size={16} style={{ color: k.color }} />
                </div>
                <div>
                  <div className={`text-xl font-bold leading-none ${txt}`} style={{ color: k.color }}>{k.val}</div>
                  <div className={`text-xs mt-0.5 ${sub}`}>{k.label}</div>
                </div>
              </div>
            </div>
          ))}

          {/* Riskdagi uylar */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm flex-1 ${card}`}>
            <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
              <AlertTriangle size={12} className="text-red-500" /> Riskdagi uylar
            </div>
            <div className="flex flex-col gap-1.5">
              {BUILDINGS.filter(b => b.holat !== 'green').map(b => (
                <button key={b.id}
                  onClick={() => setSelectedId(b.id === selectedId ? null : b.id)}
                  className={`flex items-center gap-2 text-left p-2 rounded-lg transition-all ${
                    selectedId === b.id
                      ? 'bg-green-500/15 ring-1 ring-green-500/40'
                      : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                  }`}
                >
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: HOLAT_CLR[b.holat].dot }} />
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-semibold truncate ${txt}`}>{b.name}</div>
                    <div className={`text-xs ${sub}`}>Xavf: {b.xavf}%</div>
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

          {/* Map area */}
          <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-shrink-0 ${card}`}
            style={{ height: 240 }}>
            <div className="relative w-full h-full">
              <ModuleMap
                markers={markers}
                selectedId={selectedId}
                onSelect={id => setSelectedId(id)}
              />
              {/* Legend */}
              <div className="absolute bottom-2 left-2 flex gap-2 pointer-events-none" style={{ zIndex: 10 }}>
                {(['red', 'yellow', 'green'] as const).map(c => (
                  <div key={c} className="flex items-center gap-1 px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(0,0,0,0.52)', backdropFilter: 'blur(8px)' }}>
                    <div className="w-2 h-2 rounded-full" style={{ background: HOLAT_CLR[c].dot }} />
                    <span style={{ color: '#fff', fontSize: 9.5 }}>{HOLAT_CLR[c].text}</span>
                  </div>
                ))}
              </div>
              {/* Selected building popup */}
              {selectedBuilding && (() => {
                const cfg = HOLAT_CLR[selectedBuilding.holat]
                return (
                  <div className="absolute bottom-10 left-2 rounded-xl px-3 py-2.5 shadow-xl"
                    style={{ background: dark ? 'rgba(15,23,42,0.97)' : 'rgba(255,255,255,0.98)', border: `1px solid ${cfg.dot}55`, zIndex: 10, minWidth: 200 }}>
                    <button onClick={() => setSelectedId(null)} className="absolute top-1.5 right-2 text-slate-400 hover:text-slate-600 text-sm">✕</button>
                    <div className="text-xs font-bold mb-1" style={{ color: cfg.dot }}>{selectedBuilding.name}</div>
                    <div className="flex gap-3">
                      <div className="text-xs text-slate-400">Xavf: <span className="font-bold" style={{ color: cfg.dot }}>{selectedBuilding.xavf}%</span></div>
                      <div className="text-xs text-slate-400">Qavatlar: <span className="font-bold text-blue-500">{selectedBuilding.qavatlar}</span></div>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">{selectedBuilding.address}</div>
                  </div>
                )
              })()}
            </div>
          </div>

          {/* Footer stats */}
          <div className="grid grid-cols-4 gap-2 flex-shrink-0">
            {[
              { label: 'Ko\'rik', val: '81%', icon: Eye, color: '#16a34a' },
              { label: 'Datchik', val: '226', icon: Cpu, color: '#3b82f6' },
              { label: 'Kamera', val: '94',  icon: Camera, color: '#8b5cf6' },
              { label: 'Ta\'mir', val: '37',  icon: Wrench, color: '#f59e0b' },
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

          {/* Buildings table */}
          <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden ${card}`}>
            <div className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
              <Building2 size={13} className="text-green-600" /> Binolar ro'yxati
            </div>
            <div className="overflow-auto" style={{ maxHeight: 160 }}>
              <table className="w-full text-xs">
                <thead>
                  <tr className={`border-b ${divider}`}>
                    {['Bino', 'Holat', 'Xavf', 'Qavatlar', 'Ko\'rik'].map(h => (
                      <th key={h} className={`px-3 py-1.5 text-left font-semibold ${sub}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredBuildings.map(b => (
                    <tr key={b.id}
                      onClick={() => setSelectedId(b.id === selectedId ? null : b.id)}
                      className={`border-b cursor-pointer transition-colors ${divider} ${
                        selectedId === b.id
                          ? 'bg-green-500/10'
                          : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                      }`}>
                      <td className={`px-3 py-2 font-medium ${txt}`}>{b.name}</td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
                          style={{ background: HOLAT_CLR[b.holat].badge, color: HOLAT_CLR[b.holat].dot }}>
                          {HOLAT_CLR[b.holat].text}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 h-1.5 rounded-full overflow-hidden"
                            style={{ background: dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                            <div className="h-full rounded-full transition-all"
                              style={{ width: `${b.xavf}%`, background: b.xavf > 70 ? '#ef4444' : b.xavf > 40 ? '#f59e0b' : '#22c55e' }} />
                          </div>
                          <span className={`text-xs font-semibold ${txt}`}>{b.xavf}%</span>
                        </div>
                      </td>
                      <td className={`px-3 py-2 ${sub}`}>{b.qavatlar}</td>
                      <td className={`px-3 py-2 ${sub}`}>{b.oxirgiKorik}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected building detail */}
          {selectedBuilding && (
            <div className={`backdrop-blur-md border rounded-xl p-4 shadow-sm ${card}`}
              style={{ borderColor: HOLAT_CLR[selectedBuilding.holat].dot + '66' }}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className={`text-sm font-bold ${txt}`}>{selectedBuilding.name}</div>
                  <div className={`text-xs ${sub}`}>{selectedBuilding.address}</div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: HOLAT_CLR[selectedBuilding.holat].badge, color: HOLAT_CLR[selectedBuilding.holat].dot }}>
                  {HOLAT_CLR[selectedBuilding.holat].text}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                {[
                  ['Qurilgan yil', selectedBuilding.yil],
                  ['Qavatlar', selectedBuilding.qavatlar],
                  ['Kvartiralar', selectedBuilding.kvartiralar],
                  ['Xavf indeksi', `${selectedBuilding.xavf}%`],
                ].map(([l, v]) => (
                  <div key={String(l)} className={`p-2 rounded-lg ${dark ? 'bg-white/5' : 'bg-slate-50'}`}>
                    <div className={`text-xs ${sub}`}>{l}</div>
                    <div className={`text-sm font-semibold ${txt}`}>{v}</div>
                  </div>
                ))}
              </div>
              <div className={`text-xs p-2 rounded-lg mb-3 ${dark ? 'bg-red-900/20 text-red-300' : 'bg-red-50 text-red-700'}`}>
                ⚠️ {selectedBuilding.muammo}
              </div>
              <div className={`text-xs font-semibold mb-2 ${sub}`}>Ko'rik tarixi</div>
              {AUDIT.map((a, i) => (
                <div key={i} className={`flex items-center gap-2 py-1.5 border-b last:border-0 ${divider}`}>
                  <Clock size={10} className="text-slate-400 flex-shrink-0" />
                  <span className={`flex-1 ${sub} text-xs`}>{a.sana} — {a.tur}</span>
                  <span className={`text-xs font-medium ${a.natija === 'O\'tdi' || a.natija === 'Bajarildi' ? 'text-green-600' : 'text-red-500'}`}>{a.natija}</span>
                  <span className={`text-xs ${sub}`}>{a.masul}</span>
                </div>
              ))}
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
              <span className={`text-xs font-semibold ${txt}`}>AI Uylar yordamchisi</span>
              <span className="ml-auto text-xs px-1.5 py-0.5 rounded-full font-medium"
                style={{ background: dark ? 'rgba(34,197,94,0.2)' : 'rgba(22,163,74,0.1)', color: '#16a34a' }}>
                Faol
              </span>
            </div>

            <div className="flex flex-col gap-2 p-3 overflow-auto" style={{ maxHeight: 280 }}>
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

            {/* Tez tavsiyalar */}
            <div className="px-3 pb-3">
              <div className={`text-xs font-semibold mb-1.5 ${sub}`}>Tez tavsiyalar</div>
              {[
                'Yoshlik 7-blok darhol tekshiruv',
                "Navro'z 12 — ta'mir buyurtmasi",
                'Haftalik ko\'rik jadvalini yangilash',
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

          {/* Kamera holati */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
              <Camera size={11} className="text-green-600" /> Kamera holati
            </div>
            {[
              { label: 'Faol', val: '94', color: '#22c55e' },
              { label: 'Oflayn', val: '7', color: '#ef4444' },
              { label: 'Kechikish', val: '3', color: '#f59e0b' },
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
