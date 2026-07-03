import { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Alert, PagedResult, Sensor, SensorType } from '../types'
import Pagination from '../components/Pagination'
import { AlertTriangle, CheckCircle2, Clock, Bell, ShieldAlert, Filter, Search, X, Activity, WifiOff, Cpu } from 'lucide-react'
import { useThemeStore } from '../store/theme'

const SENSOR_TYPE_META: Record<SensorType, { icon: string; label: string }> = {
  DHT22:        { icon: '🌡', label: 'DHT22' },
  SoilMoisture: { icon: '🌱', label: 'Tuproq' },
  WaterTemp:    { icon: '🌊', label: 'Suv harorat' },
  Gas:          { icon: '💨', label: 'Gaz' },
}

function SensorReading({ s }: { s: Sensor }) {
  function fmt(val: number | null | undefined, unit: string) {
    return val != null ? `${val.toFixed(1)}${unit}` : '—'
  }
  switch (s.sensorType) {
    case 'DHT22':
      return <span>🌡 {fmt(s.latestTemp, '°C')} / 💧 {fmt(s.latestHumidity, '%')}</span>
    case 'SoilMoisture':
      return <span>🌱 {fmt(s.latestSoilMoisture, '%')}</span>
    case 'WaterTemp':
      return <span>🌊 {fmt(s.latestWaterTemperature, '°C')}</span>
    case 'Gas':
      return <span>💨 {s.latestGasLevel != null ? `${Math.round(s.latestGasLevel)} ppm` : '—'}</span>
    default:
      return <span>—</span>
  }
}

const SEVERITY_CFG: Record<string, { label: string; color: string; bg: string; darkBg: string; border: string }> = {
  low:      { label: 'Past',    color: '#1d4ed8', bg: '#dbeafe', darkBg: 'rgba(30,64,175,0.2)',  border: '#93c5fd' },
  medium:   { label: "O'rta",   color: '#b45309', bg: '#fef3c7', darkBg: 'rgba(180,83,9,0.2)',   border: '#fcd34d' },
  high:     { label: 'Yuqori',  color: '#c2410c', bg: '#ffedd5', darkBg: 'rgba(194,65,12,0.2)',  border: '#fdba74' },
  critical: { label: 'Kritik',  color: '#dc2626', bg: '#fee2e2', darkBg: 'rgba(220,38,38,0.2)',  border: '#fca5a5' },
}

const SEVERITY_FILTER_OPTIONS = [
  { value: '',         label: 'Barcha daraja' },
  { value: 'critical', label: 'Kritik' },
  { value: 'high',     label: 'Yuqori' },
  { value: 'medium',   label: "O'rta" },
  { value: 'low',      label: 'Past' },
]

const inputCls = 'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

type Filter = 'all' | 'active' | 'resolved'

export default function AlertsPage() {
  const qc = useQueryClient()
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'sensors' ? 'sensors' : 'alerts'
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<Filter>('active')
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')
  const [sensorSearch, setSensorSearch] = useState('')
  const [sensorStatusFilter, setSensorStatusFilter] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['alerts', page, filter],
    queryFn: () =>
      api.get<PagedResult<Alert>>('/alerts', {
        params: {
          page,
          pageSize: 30,
          ...(filter === 'active' ? { unresolvedOnly: true } : {}),
        },
      }).then(r => r.data),
    refetchInterval: 20_000,
  })

  // Stats query (unreresolved count for badge)
  const { data: statsData } = useQuery({
    queryKey: ['alerts-stats'],
    queryFn: () =>
      api.get<PagedResult<Alert>>('/alerts', { params: { page: 1, pageSize: 1, unresolvedOnly: true } })
        .then(r => r.data),
    refetchInterval: 20_000,
  })

  const resolve = useMutation({
    mutationFn: (id: number) => api.post(`/alerts/${id}/resolve`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['alerts-stats'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })

  const allAlerts = data?.items ?? []
  const totalCount = data?.totalCount ?? 0
  const activeCount = statsData?.totalCount ?? 0

  const alerts = useMemo(() => {
    let list = filter === 'resolved'
      ? allAlerts.filter(a => a.isResolved)
      : allAlerts
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(a =>
        a.message.toLowerCase().includes(q) ||
        (a.sensorName ?? '').toLowerCase().includes(q) ||
        (a.buildingName ?? '').toLowerCase().includes(q)
      )
    }
    if (severityFilter) list = list.filter(a => a.severity === severityFilter)
    return list
  }, [allAlerts, filter, search, severityFilter])

  const hasFilter = search !== '' || severityFilter !== ''

  const { data: sensorData, isLoading: sensorsLoading } = useQuery({
    queryKey: ['sensors-alerts-tab'],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', { params: { pageSize: 200, activeOnly: true } }).then(r => r.data),
    refetchInterval: 10_000,
    enabled: activeTab === 'sensors',
  })
  const allSensors = sensorData?.items ?? []
  const onlineCount = allSensors.filter(s => s.isOnline).length
  const filteredSensors = useMemo(() => {
    let list = [...allSensors]
    if (sensorSearch.trim()) {
      const q = sensorSearch.toLowerCase()
      list = list.filter(s => s.serialNumber.toLowerCase().includes(q) || (s.locationDesc ?? '').toLowerCase().includes(q))
    }
    if (sensorStatusFilter === 'online') list = list.filter(s => s.isOnline)
    if (sensorStatusFilter === 'offline') list = list.filter(s => !s.isOnline)
    return list
  }, [allSensors, sensorSearch, sensorStatusFilter])

  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg        = dark ? 'rgba(18,30,50,0.88)' : 'rgba(255,255,255,0.93)'
  const borderColor   = dark ? 'rgba(100,140,200,0.14)' : 'rgba(219,234,254,0.85)'

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'active',   label: `Faol (${activeCount})` },
    { key: 'resolved', label: 'Yechilgan' },
    { key: 'all',      label: 'Barchasi' },
  ]

  return (
    <div className="p-6">

      {/* ── Header ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div style={{
            width: 40, height: 40, borderRadius: 11,
            background: dark ? 'rgba(220,38,38,0.18)' : '#fee2e2',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Bell size={20} strokeWidth={1.8} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Ogohlantirishlar</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              {hasFilter ? `${alerts.length} / ${totalCount} ta signal` : 'Sensor signallari va tizim xabarlari'}
            </p>
          </div>
        </div>

        {/* Active count badge */}
        {activeCount > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '7px 14px', borderRadius: 10,
            background: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2',
            border: '1px solid rgba(220,38,38,0.3)',
          }}>
            <ShieldAlert size={16} style={{ color: '#dc2626' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#dc2626' }}>
              {activeCount} faol signal
            </span>
          </div>
        )}
      </div>

      {/* ── Tab switcher ── */}
      <div className="flex gap-1 mb-5 bg-white/60 dark:bg-slate-800/60 backdrop-blur-md border border-white/50 dark:border-slate-600/30 rounded-xl p-1 shadow-sm w-fit">
        <button
          onClick={() => setSearchParams({})}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '7px 16px', borderRadius: 9, border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: 600,
            background: activeTab === 'alerts'
              ? 'linear-gradient(135deg, #1e3a5f, #2d6a9f)'
              : 'transparent',
            color: activeTab === 'alerts' ? '#fff' : textSecondary,
            boxShadow: activeTab === 'alerts' ? '0 2px 8px rgba(30,58,95,0.25)' : 'none',
            transition: 'all 0.15s',
          }}
        >
          <Bell size={13} />
          Signallar
          {activeCount > 0 && (
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 20,
              background: activeTab === 'alerts' ? 'rgba(255,255,255,0.25)' : 'rgba(220,38,38,0.15)',
              color: activeTab === 'alerts' ? '#fff' : '#dc2626',
            }}>
              {activeCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setSearchParams({ tab: 'sensors' })}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '7px 16px', borderRadius: 9, border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: 600,
            background: activeTab === 'sensors'
              ? 'linear-gradient(135deg, #1e3a5f, #2d6a9f)'
              : 'transparent',
            color: activeTab === 'sensors' ? '#fff' : textSecondary,
            boxShadow: activeTab === 'sensors' ? '0 2px 8px rgba(30,58,95,0.25)' : 'none',
            transition: 'all 0.15s',
          }}
        >
          <Cpu size={13} />
          Qurilmalar (ESP32)
          {onlineCount > 0 && activeTab === 'sensors' && (
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 20,
              background: 'rgba(22,163,74,0.25)', color: '#dcfce7',
            }}>
              {onlineCount} online
            </span>
          )}
        </button>
      </div>

      {activeTab === 'alerts' && <>
      {/* ── Filter tabs ── */}
      <div className="flex items-center gap-2 mb-3">
        <Filter size={14} style={{ color: textSecondary }} />
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => { setFilter(f.key); setPage(1) }}
            style={{
              padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer',
              fontSize: 12.5, fontWeight: filter === f.key ? 700 : 500,
              background: filter === f.key
                ? 'linear-gradient(135deg, #1e3a5f, #2d6a9f)'
                : (dark ? 'rgba(100,140,200,0.1)' : 'rgba(30,58,95,0.06)'),
              color: filter === f.key ? '#fff' : textSecondary,
              transition: 'all 0.15s',
              boxShadow: filter === f.key ? '0 2px 8px rgba(30,58,95,0.25)' : 'none',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* ── Search + severity filter ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Signal xabari yoki sensor nomini qidirish..."
              className={`${inputCls} w-full pl-9 ${search ? 'pr-8' : 'pr-3'}`}
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                <X size={13} />
              </button>
            )}
          </div>
          <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} className={inputCls}>
            {SEVERITY_FILTER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setSeverityFilter('') }}
              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 transition-colors"
            >
              <X size={12} /> Tozalash
            </button>
          )}
        </div>
      </div>

      {/* ── List ── */}
      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{
              height: 80, borderRadius: 12, background: cardBg,
              border: `1px solid ${borderColor}`, opacity: 0.5,
            }} />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div style={{
          padding: '60px 20px', textAlign: 'center',
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 14,
        }}>
          <CheckCircle2 size={40} style={{ color: '#16a34a', marginBottom: 10, opacity: 0.6 }} />
          <p style={{ fontSize: 14, color: textSecondary, margin: 0 }}>
            {filter === 'active' ? "Faol ogohlantirishlar yo'q" : 'Ogohlantirishlar topilmadi'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {alerts.map((a, idx) => (
            <AlertCard
              key={a.id}
              alert={a}
              dark={dark}
              delay={idx * 30}
              onResolve={!a.isResolved ? () => resolve.mutate(a.id) : undefined}
              isResolving={resolve.isPending && resolve.variables === a.id}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
      </>}

      {/* ── Sensors tab panel ── */}
      {activeTab === 'sensors' && (
        <div>
          {/* Stats bar */}
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 16px', borderRadius: 12,
              background: dark ? 'rgba(22,163,74,0.12)' : '#dcfce7',
              border: '1px solid rgba(22,163,74,0.25)',
            }}>
              <Activity size={14} style={{ color: '#16a34a' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#16a34a' }}>{onlineCount} online</span>
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 16px', borderRadius: 12,
              background: dark ? 'rgba(100,116,139,0.12)' : '#f1f5f9',
              border: '1px solid rgba(100,116,139,0.2)',
            }}>
              <WifiOff size={14} style={{ color: '#64748b' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#64748b' }}>{allSensors.length - onlineCount} oflayn</span>
            </div>
            <span style={{ fontSize: 13, color: textSecondary }}>
              Jami: {allSensors.length} ta qurilma
            </span>
          </div>

          {/* Filter bar */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[180px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  value={sensorSearch}
                  onChange={e => setSensorSearch(e.target.value)}
                  placeholder="Serial yoki joylashuv..."
                  className={`${inputCls} w-full pl-9 ${sensorSearch ? 'pr-8' : 'pr-3'}`}
                />
                {sensorSearch && (
                  <button onClick={() => setSensorSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                    <X size={13} />
                  </button>
                )}
              </div>
              <select value={sensorStatusFilter} onChange={e => setSensorStatusFilter(e.target.value)} className={inputCls}>
                <option value="">Barcha holat</option>
                <option value="online">Online</option>
                <option value="offline">Oflayn</option>
              </select>
              {(sensorSearch || sensorStatusFilter) && (
                <button
                  onClick={() => { setSensorSearch(''); setSensorStatusFilter('') }}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 transition-colors"
                >
                  <X size={12} /> Tozalash
                </button>
              )}
            </div>
          </div>

          {/* Sensor table */}
          {sensorsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} style={{ height: 60, borderRadius: 12, background: cardBg, border: `1px solid ${borderColor}`, opacity: 0.5 }} />
              ))}
            </div>
          ) : filteredSensors.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 14 }}>
              <Cpu size={36} style={{ color: '#94a3b8', marginBottom: 10 }} />
              <p style={{ fontSize: 14, color: textSecondary, margin: 0 }}>Qurilmalar topilmadi</p>
            </div>
          ) : (
            <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-sm overflow-hidden overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-gray-100/60 dark:border-slate-700/60 bg-slate-50/80 dark:bg-slate-700/60">
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Holat</th>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Serial / Tur</th>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Joylashuv</th>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">O'lchovlar</th>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Oxirgi ma'lumot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100/60 dark:divide-slate-700/60">
                  {filteredSensors.map(s => {
                    const meta = SENSOR_TYPE_META[s.sensorType as SensorType] ?? { icon: '📡', label: s.sensorType }
                    function fmtTime(ts: string | null | undefined) {
                      if (!ts) return '—'
                      const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000)
                      if (diff < 60)    return `${diff}s oldin`
                      if (diff < 3600)  return `${Math.floor(diff / 60)}d oldin`
                      if (diff < 86400) return `${Math.floor(diff / 3600)}s oldin`
                      return new Date(ts).toLocaleDateString('uz-UZ')
                    }
                    return (
                      <tr key={s.id} className="hover:bg-blue-50/50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="px-5 py-3">
                          {s.isOnline ? (
                            <span className="inline-flex items-center gap-1 text-xs bg-green-50/80 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full">
                              <Activity size={10} /> Online
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs bg-gray-100/80 dark:bg-slate-700/80 text-gray-500 dark:text-slate-400 px-2 py-0.5 rounded-full">
                              <WifiOff size={10} /> Oflayn
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <p className="text-slate-800 dark:text-slate-100 text-sm font-mono font-medium">{s.serialNumber}</p>
                          <span className="inline-flex items-center gap-1 text-xs mt-0.5 px-2 py-0.5 rounded-full border bg-slate-50 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600">
                            {meta.icon} {meta.label}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <p className="text-slate-700 dark:text-slate-200 text-sm">{s.roomName ?? <span className="text-xs text-amber-600">Biriktirilmagan</span>}</p>
                          <p className="text-slate-400 dark:text-slate-500 text-xs">{s.locationDesc ?? ''}</p>
                        </td>
                        <td className="px-5 py-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                          <SensorReading s={s} />
                        </td>
                        <td className="px-5 py-3">
                          <span className="text-slate-400 dark:text-slate-500 text-xs font-mono">{fmtTime(s.latestReadingAt)}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Alert card ─────────────────────────────────────────────────────────────
function AlertCard({
  alert: a, dark, delay, onResolve, isResolving,
}: {
  alert: Alert
  dark: boolean
  delay: number
  onResolve?: () => void
  isResolving?: boolean
}) {
  const cfg = SEVERITY_CFG[a.severity] ?? SEVERITY_CFG.medium
  const cardBg   = a.isResolved
    ? (dark ? 'rgba(18,30,50,0.5)' : 'rgba(255,255,255,0.6)')
    : (dark ? 'rgba(18,30,50,0.92)' : 'rgba(255,255,255,0.95)')
  const borderColor = a.isResolved
    ? (dark ? 'rgba(100,140,200,0.1)' : 'rgba(219,234,254,0.7)')
    : (dark ? cfg.border + '44' : cfg.border)

  return (
    <div
      style={{
        background: cardBg,
        border: `1px solid ${borderColor}`,
        borderLeft: a.isResolved ? undefined : `3px solid ${cfg.color}`,
        borderRadius: 12,
        padding: '14px 16px',
        display: 'flex', alignItems: 'flex-start', gap: 12,
        opacity: a.isResolved ? 0.65 : 1,
        boxShadow: a.isResolved ? 'none' : `0 2px 12px rgba(30,58,95,0.08)`,
        animation: 'portal-fade-in 0.3s ease backwards',
        animationDelay: `${delay}ms`,
        transition: 'box-shadow 0.2s',
      }}
    >
      {/* Severity icon */}
      <div style={{
        width: 34, height: 34, borderRadius: 9, flexShrink: 0,
        background: dark ? cfg.darkBg : cfg.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <AlertTriangle size={17} strokeWidth={2} style={{ color: a.isResolved ? '#94a3b8' : cfg.color }} />
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{
            fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
            background: dark ? cfg.darkBg : cfg.bg,
            color: a.isResolved ? '#94a3b8' : cfg.color,
            border: `1px solid ${a.isResolved ? 'transparent' : cfg.border + '66'}`,
          }}>
            {cfg.label}
          </span>
          <span style={{ fontSize: 12, color: dark ? '#64748b' : '#94a3b8' }}>
            {a.sensorName}{a.buildingName ? ` · ${a.buildingName}` : ''}
          </span>
        </div>
        <p style={{
          fontSize: 13.5, fontWeight: a.isResolved ? 400 : 600,
          color: a.isResolved ? (dark ? '#64748b' : '#94a3b8') : (dark ? '#e2e8f0' : '#1e3a5f'),
          margin: 0, lineHeight: 1.4,
        }}>
          {a.message}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 6 }}>
          <Clock size={11} style={{ color: dark ? '#64748b' : '#94a3b8' }} />
          <span style={{ fontSize: 11, color: dark ? '#64748b' : '#94a3b8' }}>
            {new Date(a.createdAt).toLocaleString('uz-UZ')}
          </span>
        </div>
      </div>

      {/* Resolve button / Resolved badge */}
      {!a.isResolved && onResolve ? (
        <button
          onClick={onResolve}
          disabled={isResolving}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '7px 13px', borderRadius: 8, border: '1px solid rgba(22,163,74,0.3)',
            background: dark ? 'rgba(22,163,74,0.12)' : '#dcfce7',
            color: '#16a34a', fontSize: 12.5, fontWeight: 600, flexShrink: 0,
            cursor: 'pointer', transition: 'all 0.15s',
            opacity: isResolving ? 0.6 : 1,
          }}
        >
          <CheckCircle2 size={14} />
          {isResolving ? '...' : 'Yechish'}
        </button>
      ) : a.isResolved ? (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '5px 10px', borderRadius: 8,
          background: dark ? 'rgba(22,163,74,0.1)' : '#dcfce7',
          color: '#16a34a', fontSize: 11.5, fontWeight: 600, flexShrink: 0,
        }}>
          <CheckCircle2 size={13} />
          Yechilgan
        </div>
      ) : null}
    </div>
  )
}
