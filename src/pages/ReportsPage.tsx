import { useSearchParams } from 'react-router-dom'
import { BarChart3, FileText, Activity, Bell, Building2, Zap } from 'lucide-react'

const REPORT_TYPES = [
  { key: 'sensors',   label: 'Sensor hisoboti',   Icon: Activity,  color: '#0891b2', bg: '#cffafe',
    desc: 'Barcha sensorlar bo\'yicha to\'liq statistika va tahlil' },
  { key: 'buildings', label: 'Binolar hisoboti',   Icon: Building2, color: '#1e40af', bg: '#dbeafe',
    desc: 'Har bir bino uchun sensor holati va samaradorlik ko\'rsatkichlari' },
  { key: 'alerts',    label: 'Ogohlantirishlar',   Icon: Bell,      color: '#dc2626', bg: '#fee2e2',
    desc: 'Signallar tarixi, turlari va tezkor javob ko\'rsatkichlari' },
  { key: 'energy',    label: 'Energiya sarfi',     Icon: Zap,       color: '#d97706', bg: '#fef3c7',
    desc: 'Elektr energiya va issiqlik sarfi tahlili' },
]

export default function ReportsPage() {
  const [params] = useSearchParams()
  const type = params.get('type')

  const activeReport = REPORT_TYPES.find(r => r.key === type)

  return (
    <div className="p-6">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center gap-4 shadow-sm">
        <div className="p-2.5 rounded-xl" style={{ background: '#f0fdf4' }}>
          <BarChart3 size={22} style={{ color: '#16a34a' }} strokeWidth={1.8} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            {activeReport ? activeReport.label : 'Hisobotlar'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {activeReport ? activeReport.desc : 'Tizim bo\'yicha to\'liq tahlil va statistika'}
          </p>
        </div>
      </div>

      {/* Report type cards (shown when no specific type selected) */}
      {!type && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          {REPORT_TYPES.map(r => (
            <a
              key={r.key}
              href={`/reports?type=${r.key}`}
              className="group bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 p-5 block no-underline"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ background: r.bg }}>
                <r.Icon size={22} strokeWidth={1.8} style={{ color: r.color }} />
              </div>
              <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm mb-1">{r.label}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{r.desc}</p>
            </a>
          ))}
        </div>
      )}

      {/* Coming soon placeholder */}
      <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-sm flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
          <FileText size={28} className="text-slate-400 dark:text-slate-500" strokeWidth={1.5} />
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-1">Tez kunda</p>
          <p className="text-sm text-slate-400 dark:text-slate-500 max-w-xs">
            {activeReport
              ? `${activeReport.label} moduli ishlab chiqilmoqda`
              : 'Hisobotlar moduli hozirda ishlab chiqilmoqda'}
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/50">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          Ishlab chiqilmoqda
        </div>
      </div>
    </div>
  )
}
