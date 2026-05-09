import { useState } from 'react'
import { Flame, AlertTriangle, Activity, Clock, Gauge, MapPin, Wifi, Mic, Zap, ChevronDown, Layers, Thermometer } from 'lucide-react'
import { useThemeStore } from '../store/theme'
import ModuleMap from '../components/ModuleMap'

const BOILERS = [
  { id: 1, name: "Temiryo'l qozonxona-2", kirish: 74, chiqish: 57, holat: 'warning',   bosim: 1.4, coords: [40.7700, 72.3480] as [number, number] },
  { id: 2, name: 'Yangi hayot markaziy',  kirish: 76, chiqish: 64, holat: 'ok',         bosim: 1.7, coords: [40.7750, 72.3600] as [number, number] },
  { id: 3, name: 'Navbahor sektor-1',     kirish: 72, chiqish: 60, holat: 'monitoring', bosim: 1.5, coords: [40.7680, 72.3700] as [number, number] },
  { id: 4, name: "Bobur ko'chasi lokal",  kirish: 69, chiqish: 58, holat: 'declining',  bosim: 1.3, coords: [40.7640, 72.3580] as [number, number] },
]

const ALERTS_LEFT = [
  { name: "Temiryo'l qozonxona-2", detail: 'Bosim 1.4 bar · Chiqish 57°C pasaygan', color: '#dc2626', pulse: true },
  { name: 'Navbahor sektori',       detail: 'Datchik tebranishi kuzatilmoqda',         color: '#d97706', pulse: false },
  { name: 'Yangi hayot MFY',        detail: 'Rezident shikoyatlari — harorat past',     color: '#d97706', pulse: false },
]

const LOGS = [
  { time: '08:36', title: 'Bosim tebranishi qayd etildi',   desc: "Temiryo'l qozonxona-2 da TS-14 sensori qisqa tebranishlarni qayd etdi." },
  { time: '08:02', title: 'Uylardan murojaat tushdi',        desc: "Yangi hayot MFYdan ichki harorat pasayishi bo'yicha 3 ta qo'ng'iroq kelib tushdi." },
  { time: '07:29', title: 'Sensor kalibrovka tavsiyasi',     desc: 'Navbahor sektori uchun ikki datchikni qayta sozlash rejalashtirildi.' },
]

const DAYS  = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
const TEMPS = [62, 58, 64, 71, 68, 57, 60]

const HOLAT_CFG = {
  warning:    { label: 'Ogohlantirish', color: '#d97706', bg: '#fef3c7' },
  ok:         { label: 'Barqaror',      color: '#16a34a', bg: '#dcfce7' },
  monitoring: { label: 'Monitoring',    color: '#2563eb', bg: '#dbeafe' },
  declining:  { label: 'Pasayish',      color: '#dc2626', bg: '#fee2e2' },
}

const AI_QA = [
  { q: "Temiryo'l qozonxonasida muammo bormi?", a: "Ha, chiqish harorati 57°C ga tushgan (normadan 7° past). Bosim 1.4 bar da qolmoqda — zudlik bilan nazorat qilish tavsiya etiladi." },
  { q: "Qaysi hududda harorat eng barqaror?", a: "Yangi hayot markaziy qozonxonasi — kirish 76°C, chiqish 64°C, barqaror rejimda ishlayapti." },
]


export default function IssiqlikNazoratPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const [activeLayer, setActiveLayer] = useState('harorat')
  const [aiMsg, setAiMsg] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const selectedBoiler = BOILERS.find(b => b.id === selectedId) ?? null

  const markers = BOILERS.map(b => ({
    id: b.id,
    coords: b.coords,
    color: HOLAT_CFG[b.holat as keyof typeof HOLAT_CFG].color,
    label: `${b.name}: ${b.kirish}°→${b.chiqish}°C`,
    balloonContent: `${b.name} — Kirish: ${b.kirish}°C, Chiqish: ${b.chiqish}°C`,
  }))

  const layers = [
    { key: 'harorat', label: 'Harorat overlay' },
    { key: 'qozon',   label: 'Qozonxona: 18' },
    { key: 'datchik', label: 'Datchik: 124' },
    { key: 'bosim',   label: 'Bosim liniyasi' },
    { key: 'nosoz',   label: 'Nosozlik markeri' },
    { key: 'uylar',   label: 'Uylar temp.' },
  ]

  const card = dark
    ? 'bg-slate-800/80 border-slate-600/40 text-slate-100'
    : 'bg-white/90 border-white/60 text-slate-800'

  const maxT = Math.max(...TEMPS)

  return (
    <div className="flex flex-col h-full" style={{ minHeight: 0 }}>

      {/* ── Top filter bar ── */}
      <div className={`mx-4 mt-4 mb-2 backdrop-blur-md border rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-sm ${card}`}>
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold"
          style={{ background: dark ? 'rgba(220,38,38,0.18)' : '#fee2e2' }}>
          <Flame size={13} style={{ color: '#dc2626' }} />
          <span style={{ color: '#dc2626' }}>ISSIQLIK NAZORATI</span>
        </div>
        {['Viloyat', 'Tuman', 'MFY', "Ko'cha", 'Qozonxona turi'].map(f => (
          <button key={f} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border"
            style={{
              background: dark ? 'rgba(100,140,200,0.08)' : 'rgba(30,58,95,0.04)',
              borderColor: dark ? 'rgba(100,140,200,0.2)' : 'rgba(30,58,95,0.12)',
              color: dark ? '#94a3b8' : '#64748b',
            }}>
            {f} <ChevronDown size={10} />
          </button>
        ))}
        <div className="flex-1 min-w-[120px]" />
        {['Heat overlay', 'Nosozliklar', '🔮 Bashorat'].map(b => (
          <button key={b} className="px-3 py-1 rounded-lg text-xs font-semibold"
            style={{
              background: b === 'Heat overlay' ? 'linear-gradient(135deg,#dc2626,#b91c1c)' : (dark ? 'rgba(100,140,200,0.12)' : '#f1f5f9'),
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
          {[
            { value: '18', sub: '2 tasi zaxirda', label: 'Faol qozonxona', color: '#2563eb', Icon: Gauge },
            { value: '74°', sub: 'Norma ichida', label: 'Kirish harorati', color: '#16a34a', Icon: Thermometer },
            { value: '61°', sub: '2 hududda pasaygan', label: 'Chiqish harorati', color: '#d97706', Icon: Activity },
            { value: '06', sub: '1 tasi kritik', label: 'Nosozlik ogohlantirishlari', color: '#dc2626', Icon: AlertTriangle },
          ].map(k => (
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
              {ALERTS_LEFT.map((a, i) => (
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
              <MapPin size={13} style={{ color: '#dc2626' }} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Issiqlik xaritasi</span>
              <div className="flex flex-wrap gap-1 ml-1">
                {layers.map(l => (
                  <button key={l.key} onClick={() => setActiveLayer(l.key)}
                    className="px-2 py-0.5 rounded-md text-xs font-medium transition-all"
                    style={{
                      background: activeLayer === l.key ? '#dc2626' : (dark ? 'rgba(100,140,200,0.1)' : '#f1f5f9'),
                      color: activeLayer === l.key ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
                    }}>
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Yandex Maps 2.1 */}
            <div className="relative" style={{ height: 260 }}>
              <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />
              {/* Legend */}
              <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-lg px-2.5 py-1.5 pointer-events-none"
                style={{ background: 'rgba(0,0,0,0.52)', backdropFilter: 'blur(8px)', zIndex: 10 }}>
                {Object.entries(HOLAT_CFG).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: v.color }} />
                    <span className="text-xs text-white">{v.label}</span>
                  </div>
                ))}
              </div>
              {/* Alert badge */}
              <div className="absolute top-2 right-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 pointer-events-none"
                style={{ background: 'rgba(220,38,38,0.88)', backdropFilter: 'blur(8px)', zIndex: 10 }}>
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span className="text-xs text-white font-semibold">Nosozlik markeri</span>
              </div>
              {/* Selected boiler popup */}
              {selectedBoiler && (() => {
                const cfg = HOLAT_CFG[selectedBoiler.holat as keyof typeof HOLAT_CFG]
                return (
                  <div className="absolute bottom-12 left-2 rounded-xl px-3 py-2.5 shadow-xl"
                    style={{ background: dark ? 'rgba(15,23,42,0.97)' : 'rgba(255,255,255,0.98)', border: `1px solid ${cfg.color}55`, zIndex: 10, minWidth: 200 }}>
                    <button onClick={() => setSelectedId(null)} className="absolute top-1.5 right-2 text-slate-400 hover:text-slate-600 text-sm">✕</button>
                    <div className="text-xs font-bold mb-1.5" style={{ color: cfg.color }}>{selectedBoiler.name}</div>
                    <div className="flex gap-3">
                      <div className="text-xs text-slate-400">Kirish: <span className="font-bold text-red-500">{selectedBoiler.kirish}°C</span></div>
                      <div className="text-xs text-slate-400">Chiqish: <span className="font-bold" style={{ color: cfg.color }}>{selectedBoiler.chiqish}°C</span></div>
                      <div className="text-xs text-slate-400">Bosim: <span className="font-bold text-blue-500">{selectedBoiler.bosim} bar</span></div>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Alert detail panel */}
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700 flex items-start gap-4 flex-wrap"
              style={{ background: dark ? 'rgba(220,38,38,0.07)' : '#fff7ed' }}>
              <div className="flex-1 min-w-[200px]">
                <div className="text-xs font-bold" style={{ color:'#dc2626' }}>Temiryo'l qozonxona-2 — Ogohlantirish</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Chiqish harorati 57°C ga tushgan, bosim notekis</div>
              </div>
              {[['Holat','Ogohlantirish','#d97706'],['Harorat','57°C','#dc2626'],['Bosim','1.4 bar','#2563eb'],['Risk','Yuqori','#dc2626']].map(([k,v,c])=>(
                <div key={k} className="text-center">
                  <div className="text-xs text-slate-400">{k}</div>
                  <div className="text-sm font-black" style={{ color:c }}>{v}</div>
                </div>
              ))}
            </div>

            {/* Footer stats */}
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700 grid grid-cols-4 gap-1">
              {[
                { val:'124', label:'Faol sensor', color:'#2563eb' },
                { val:'03',  label:'Kritik nuqta', color:'#dc2626' },
                { val:'11',  label:'Uy shikoyati', color:'#d97706' },
                { val:'87%', label:'Barqarorlik indeksi', color:'#16a34a' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-base font-black" style={{ color:s.color }}>{s.val}</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Boiler table */}
          <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
              <Gauge size={13} style={{ color:'#dc2626' }} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Qozonxona jadvali — Harorat va bosim nazorati</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700/60">
                    {['Qozonxona','Kirish','Chiqish','Holat','Bosim'].map(h=>(
                      <th key={h} className="px-3 py-2 text-left font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {BOILERS.map((b,i)=>{
                    const cfg = HOLAT_CFG[b.holat as keyof typeof HOLAT_CFG]
                    return (
                      <tr key={i} className="border-b border-slate-50 dark:border-slate-700/40 hover:bg-slate-50/60 dark:hover:bg-slate-700/20 transition-colors">
                        <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">{b.name}</td>
                        <td className="px-3 py-2 font-bold text-red-500">{b.kirish}°C</td>
                        <td className="px-3 py-2 font-bold" style={{ color:cfg.color }}>{b.chiqish}°C</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold"
                            style={{ background:dark?`${cfg.color}22`:cfg.bg, color:cfg.color }}>
                            {cfg.label}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">{b.bosim} bar</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Logs + chart */}
          <div className="grid grid-cols-2 gap-3">
            {/* Logs */}
            <div className={`backdrop-blur-md border rounded-xl overflow-hidden shadow-sm ${card}`}>
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
                <Clock size={12} style={{ color:'#64748b' }} />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Texnik loglar</span>
              </div>
              <div className="p-3 space-y-3">
                {LOGS.map((log,i)=>(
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
                <Activity size={12} style={{ color:'#dc2626' }} />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">7 kunlik harorat trendi</span>
              </div>
              <div className="p-3 flex items-end gap-1.5 h-28">
                {TEMPS.map((t,i)=>{
                  const pct = (t/maxT)*100
                  const c = t<58?'#dc2626':t<63?'#f97316':'#16a34a'
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-xs font-bold" style={{ color:c }}>{t}°</span>
                      <div className="w-full rounded-t-sm" style={{ height:`${pct*0.6+15}px`, background:c, opacity:0.85 }}/>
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
              <Zap size={14} style={{ color:'#d97706' }} />
              <span className="text-xs font-bold" style={{ color:'#92400e' }}>AI Issiqlik yordamchi</span>
            </div>
            <div className="p-3 space-y-3">
              {/* Q&A */}
              {AI_QA.map((qa,i)=>(
                <div key={i} className="space-y-1">
                  <div className="text-xs font-semibold px-2 py-1.5 rounded-lg"
                    style={{ background:dark?'rgba(217,119,6,0.15)':'#fef3c7', color:dark?'#fbbf24':'#92400e' }}>
                    {qa.q}
                  </div>
                  <div className="text-xs px-2 py-1.5 rounded-lg"
                    style={{ background:dark?'rgba(30,58,95,0.15)':'#f0f9ff', color:dark?'#94a3b8':'#475569' }}>
                    {qa.a}
                  </div>
                </div>
              ))}

              {/* Input */}
              <div className="mt-2">
                <input
                  value={aiMsg} onChange={e=>setAiMsg(e.target.value)}
                  placeholder="Savol yozing..."
                  className="w-full text-xs px-3 py-2 rounded-lg border outline-none"
                  style={{
                    background:dark?'rgba(255,255,255,0.05)':'#fff',
                    borderColor:dark?'rgba(217,119,6,0.3)':'rgba(217,119,6,0.3)',
                    color:dark?'#e2e8f0':'#1e293b',
                  }}
                />
                <div className="flex gap-2 mt-2">
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold"
                    style={{ background:dark?'rgba(217,119,6,0.2)':'#fef3c7', color:'#92400e' }}>
                    <Mic size={11}/> Mikrofon
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold text-white"
                    style={{ background:'linear-gradient(135deg,#d97706,#b45309)' }}>
                    <Zap size={11}/> Tahlil
                  </button>
                </div>
              </div>

              {/* Tez tavsiyalar */}
              <div className="pt-1 border-t border-amber-200/40">
                <div className="text-xs font-bold mb-2" style={{ color:'#92400e' }}>Tez tavsiyalar</div>
                {[
                  "Temiryo'l nazoratini kuchaytiring",
                  "124 sensordan 3 tasini kalibrlash kerak",
                  "Navbahor sektorida preventiv tekshiruv rejalashtiring",
                ].map((t,i)=>(
                  <div key={i} className="text-xs px-2 py-1.5 rounded-lg mb-1 cursor-pointer"
                    style={{ background:dark?'rgba(217,119,6,0.1)':'#fef9c3', color:dark?'#fbbf24':'#78350f' }}>
                    {i+1}. {t}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Layers panel */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className="flex items-center gap-2 mb-2">
              <Layers size={12} style={{ color:'#64748b' }} />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Faol qatlamlar</span>
            </div>
            {[
              ['Harorat',   '#dc2626', true],
              ['Qozonxona', '#d97706', true],
              ['Sensorlar', '#2563eb', false],
              ['Bosim',     '#16a34a', false],
            ].map(([l,c,a])=>(
              <div key={l as string} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background:c as string, opacity:a?1:0.35 }}/>
                  <span className="text-xs text-slate-600 dark:text-slate-300">{l as string}</span>
                </div>
                <div className="w-6 h-3 rounded-full" style={{ background:a?'#d97706':'#e2e8f0' }}>
                  <div className="w-2.5 h-2.5 rounded-full bg-white shadow-sm" style={{ transform:`translateX(${a?'14px':'1px'})`, marginTop:'1px', transition:'transform 0.2s' }}/>
                </div>
              </div>
            ))}
          </div>

          {/* Sensor status */}
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
            <div className="flex items-center gap-2 mb-2">
              <Wifi size={12} style={{ color:'#2563eb' }} />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Sensor holati</span>
            </div>
            {[
              { label:'Online', val:119, color:'#16a34a' },
              { label:'Offline', val:3, color:'#dc2626' },
              { label:'Kalibrlash', val:2, color:'#d97706' },
            ].map(s=>(
              <div key={s.label} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background:s.color }}/>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
                </div>
                <span className="text-xs font-bold" style={{ color:s.color }}>{s.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
