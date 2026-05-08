import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Alert, PagedResult } from '../types'
import Pagination from '../components/Pagination'
import { AlertTriangle, CheckCircle2, Clock, Bell, ShieldAlert, Filter, Search, X } from 'lucide-react'
import { useThemeStore } from '../store/theme'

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
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<Filter>('active')
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')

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

  const textPrimary   = dark ? '#e2e8f0' : '#1e3a5f'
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
