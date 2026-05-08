import { Flame, AlertTriangle, CheckCircle2, Activity, Clock, Gauge, BarChart3, MapPin, Wifi } from 'lucide-react'
import { useThemeStore } from '../store/theme'

const BOILERS = [
  { name: "Temiryo'l qozonxona-2", desc: "Mahalla va 4 ko'p qavatli uyga xizmat ko'rsatadi", kirish: 74, chiqish: 57, holat: 'warning', bosim: 1.4 },
  { name: 'Yangi hayot markaziy',    desc: 'Asosiy markaziy qozonxona, yuklama yuqori',            kirish: 76, chiqish: 64, holat: 'ok',         bosim: 1.7 },
  { name: 'Navbahor sektor-1',       desc: 'Ikki liniyada datchik signal tebranishi bor',           kirish: 72, chiqish: 60, holat: 'monitoring', bosim: 1.5 },
  { name: "Bobur ko'chasi lokal",   desc: 'Kichik qozonxona, zaxira yoqilgan',                    kirish: 69, chiqish: 58, holat: 'declining',  bosim: 1.3 },
]

const LOGS = [
  { time: '08:36', title: 'Bosim tebranishi qayd etildi',   desc: "Temiryo'l qozonxona-2 da TS-14 bosim sensori qisqa tebranishlarni qayd etdi." },
  { time: '08:02', title: 'Uylardan murojaat tushdi',        desc: "Yangi hayot MFYdan ichki harorat pasayishi bo'yicha 3 ta qo'ng'iroq kelib tushdi." },
  { time: '07:29', title: 'Sensor kalibrovka tavsiyasi',     desc: 'Navbahor sektori uchun ikki datchikni qayta sozlash rejalashtirildi.' },
]

const DAYS  = ['Dush', 'Sesh', 'Chor', 'Pays', 'Juma', 'Shan', 'Yak']
const TEMPS = [62, 58, 64, 71, 68, 57, 60]

const HOLAT_CFG = {
  warning:    { label: 'Ogohlantirish', color: '#d97706' },
  ok:         { label: 'Barqaror',      color: '#16a34a' },
  monitoring: { label: 'Monitoring',    color: '#2563eb' },
  declining:  { label: 'Pasayish',      color: '#dc2626' },
}

export default function IssiqlikNazoratPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const maxTemp = Math.max(...TEMPS)

  const statBg = (c: string) => dark ? `${c}22` : `${c}18`

  const STATS = [
    { label: 'Faol sensor',   value: '124', icon: Wifi,          color: '#2563eb' },
    { label: 'Kritik nuqta',  value: '03',  icon: AlertTriangle, color: '#dc2626' },
    { label: 'Uy shikoyati',  value: '11',  icon: Activity,      color: '#d97706' },
    { label: 'Barqarorlik',   value: '87%', icon: CheckCircle2,  color: '#16a34a' },
  ]

  return (
    <div className="p-6 space-y-5">

      {/* ── Header ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: dark ? 'rgba(220,38,38,0.18)' : '#fee2e2' }}>
            <Flame size={20} strokeWidth={1.8} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Issiqlik nazorati</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Harorat overlay va qozonxona qatlamlari</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold"
          style={{ background: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2', color: '#dc2626', border: '1px solid rgba(220,38,38,0.3)' }}>
          <AlertTriangle size={13} /> Ogohlantirish faol
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {STATS.map(s => (
          <div key={s.label} className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: statBg(s.color) }}>
                <s.icon size={14} style={{ color: s.color }} />
              </div>
            </div>
            <div className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* ── Heat map + alert panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Fake heat map */}
        <div className="lg:col-span-2 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
            <MapPin size={14} style={{ color: '#dc2626' }} />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Issiqlik xaritasi</span>
            <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">Harorat overlay • Qozonxona qatlamlari</span>
          </div>
          <div className="relative" style={{ height: 300, background: dark ? 'linear-gradient(135deg,#0f172a,#1e293b)' : 'linear-gradient(135deg,#e0f2fe,#f0f9ff)' }}>
            {/* Grid */}
            <svg className="absolute inset-0 w-full h-full opacity-10">
              {Array.from({ length: 8 }).map((_, i) => (
                <line key={`h${i}`} x1="0" y1={`${(i + 1) * 12.5}%`} x2="100%" y2={`${(i + 1) * 12.5}%`} stroke={dark ? '#94a3b8' : '#3b82f6'} strokeWidth="1" />
              ))}
              {Array.from({ length: 8 }).map((_, i) => (
                <line key={`v${i}`} x1={`${(i + 1) * 12.5}%`} y1="0" x2={`${(i + 1) * 12.5}%`} y2="100%" stroke={dark ? '#94a3b8' : '#3b82f6'} strokeWidth="1" />
              ))}
            </svg>
            {/* Heat blobs */}
            <div className="absolute rounded-full" style={{ width: 120, height: 120, left: '12%', top: '25%', background: 'radial-gradient(circle, rgba(239,68,68,0.5), transparent)', filter: 'blur(22px)' }} />
            <div className="absolute rounded-full" style={{ width: 90,  height: 90,  left: '52%', top: '18%', background: 'radial-gradient(circle, rgba(249,115,22,0.4), transparent)', filter: 'blur(18px)' }} />
            <div className="absolute rounded-full" style={{ width: 70,  height: 70,  left: '68%', top: '52%', background: 'radial-gradient(circle, rgba(234,179,8,0.35), transparent)', filter: 'blur(15px)' }} />
            <div className="absolute rounded-full" style={{ width: 60,  height: 60,  left: '35%', top: '58%', background: 'radial-gradient(circle, rgba(34,197,94,0.3), transparent)',  filter: 'blur(14px)' }} />
            {/* Markers */}
            {[
              { left: '14%', top: '18%', temp: '57°C', color: '#dc2626', pulse: true,  label: "Temiryo'l" },
              { left: '54%', top: '12%', temp: '64°C', color: '#16a34a', pulse: false, label: 'Yangi hayot' },
              { left: '70%', top: '47%', temp: '60°C', color: '#d97706', pulse: false, label: 'Navbahor' },
              { left: '37%', top: '53%', temp: '58°C', color: '#dc2626', pulse: false, label: 'Bobur' },
            ].map(m => (
              <div key={m.label} className="absolute flex flex-col items-center gap-1" style={{ left: m.left, top: m.top }}>
                <div className="px-2 py-1 rounded-lg text-xs font-bold text-white shadow-lg" style={{ background: m.color }}>{m.temp}</div>
                <div className="text-xs text-white/80 font-medium">{m.label}</div>
                <div className={`w-2.5 h-2.5 rounded-full ${m.pulse ? 'animate-pulse' : ''}`} style={{ background: m.color }} />
              </div>
            ))}
            {/* Legend */}
            <div className="absolute bottom-3 left-3 flex items-center gap-3 rounded-xl px-3 py-2" style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)' }}>
              {[['#ef4444', 'Kritik'], ['#f97316', 'Yuqori'], ['#eab308', 'Normal'], ['#22c55e', 'Barqaror']].map(([c, l]) => (
                <div key={l} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />
                  <span className="text-xs text-white">{l}</span>
                </div>
              ))}
            </div>
            {/* Bosonliq marker */}
            <div className="absolute top-3 right-3 flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: 'rgba(220,38,38,0.85)', backdropFilter: 'blur(8px)' }}>
              <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="text-xs text-white font-semibold">Nosozlik markeri</span>
            </div>
          </div>
        </div>

        {/* Alert detail */}
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Tanlangan nuqta</span>
          </div>
          <div className="p-4 space-y-3">
            <div className="p-3 rounded-xl text-xs leading-relaxed" style={{ background: dark ? 'rgba(217,119,6,0.12)' : '#fef3c7', color: dark ? '#fbbf24' : '#92400e', border: '1px solid rgba(217,119,6,0.3)' }}>
              Tanlangan nuqtada chiqish harorati pasaygan, qaytish liniyasida bosim notekis. AI yaqin 6 soatda qo'shimcha tekshiruv tavsiya qiladi.
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Holat',   value: 'Ogohlantirish', color: '#d97706' },
                { label: 'Harorat', value: '57°C',          color: '#dc2626' },
                { label: 'Bosim',   value: '1.4 bar',       color: '#2563eb' },
                { label: 'Risk',    value: 'Yuqori',        color: '#dc2626' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{item.label}</span>
                  <span className="text-xs font-bold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Holat turlari</p>
              {[['Norma', '#16a34a'], ['Pasayish', '#d97706'], ['Kritik', '#dc2626']].map(([l, c]) => (
                <div key={l} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: c }} />
                  <span className="text-xs" style={{ color: c }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Boiler table ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
          <Gauge size={15} style={{ color: '#dc2626' }} />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Qozonxona jadvali — Harorat va bosim nazorati</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-700/60">
                {['Qozonxona', 'Kirish', 'Chiqish', 'Holat', 'Bosim'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-slate-400 dark:text-slate-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BOILERS.map((b, i) => {
                const cfg = HOLAT_CFG[b.holat as keyof typeof HOLAT_CFG]
                const rowBg = dark ? 'hover:bg-slate-700/30' : 'hover:bg-slate-50/60'
                return (
                  <tr key={i} className={`border-b border-slate-50 dark:border-slate-700/40 transition-colors ${rowBg}`}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs">{b.name}</div>
                      <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{b.desc}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-red-500 text-sm">{b.kirish}°C</td>
                    <td className="px-4 py-3 font-bold text-sm" style={{ color: cfg.color }}>{b.chiqish}°C</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold"
                        style={{ background: dark ? `${cfg.color}22` : `${cfg.color}18`, color: cfg.color }}>
                        {cfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">{b.bosim} bar</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Logs + Chart ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Logs */}
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
            <Clock size={14} style={{ color: '#64748b' }} />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Texnik loglar — So'nggi 24 soat</span>
          </div>
          <div className="p-4 space-y-4">
            {LOGS.map((log, i) => (
              <div key={i} className="flex gap-3">
                <div className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 whitespace-nowrap pt-0.5">{log.time}</div>
                <div className="border-l-2 border-slate-200 dark:border-slate-600 pl-3">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-0.5">{log.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{log.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 7-day chart */}
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
            <BarChart3 size={14} style={{ color: '#2563eb' }} />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Harorat trendi — 7 kun</span>
          </div>
          <div className="p-5">
            <div className="flex items-end gap-2" style={{ height: 130 }}>
              {TEMPS.map((t, i) => {
                const barColor = t >= 70 ? '#dc2626' : t >= 63 ? '#d97706' : '#16a34a'
                const gradFrom  = t >= 70 ? '#dc2626' : t >= 63 ? '#d97706' : '#16a34a'
                const gradTo    = t >= 70 ? '#f87171' : t >= 63 ? '#fbbf24' : '#4ade80'
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs font-bold" style={{ color: barColor }}>{t}°</span>
                    <div className="w-full rounded-t-lg" style={{
                      height: `${(t / maxTemp) * 100}px`,
                      background: `linear-gradient(to top, ${gradFrom}, ${gradTo})`,
                      minHeight: 8,
                    }} />
                    <span className="text-xs text-slate-400 dark:text-slate-500">{DAYS[i]}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
