import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { DashboardStats } from '../types'
import {
  Building2, Activity, Bell, WifiOff, CheckCircle2, AlertTriangle,
  TrendingUp, Users, Thermometer, Droplets
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'

// ── Types ─────────────────────────────────────────────────────────────────
interface ChartPoint { Hour: string; AvgTemp: number; AvgHumidity: number; Count: number }
interface OrgOverview {
  id: number; name: string; status: 'ok' | 'warning' | 'critical'
  totalSensors: number; onlineSensors: number; offlineSensors: number
  buildingsCount: number
  type?: { name: string; icon: string; color: string }
}

// ── Helpers ────────────────────────────────────────────────────────────────
const glass = {
  background: 'rgba(13,27,60,0.75)',
  border: '1px solid rgba(59,130,246,0.18)',
  backdropFilter: 'blur(12px)',
}
const glassHover = {
  background: 'rgba(15,32,72,0.85)',
  border: '1px solid rgba(59,130,246,0.35)',
  backdropFilter: 'blur(12px)',
}

const STATUS_COLOR: Record<string, string> = {
  ok: '#22c55e', warning: '#f59e0b', critical: '#ef4444', 'no-sensors': '#6b7280'
}
const STATUS_LABEL: Record<string, string> = {
  ok: 'Normal', warning: 'Ogohlantirish', critical: 'Kritik', 'no-sensors': 'Sensor yo\'q'
}

function orgIcon(icon?: string) {
  if (icon === 'school') return '🏫'
  if (icon === 'baby')   return '🧒'
  return '🏛️'
}

// ── Stat Card ─────────────────────────────────────────────────────────────
function StatCard({
  label, value, icon: Icon, gradient, sub, badge
}: {
  label: string; value: number | string; icon: React.ElementType
  gradient: string; sub?: string; badge?: { text: string; color: string }
}) {
  return (
    <div className="rounded-2xl p-5 relative overflow-hidden" style={glass}>
      <div className="absolute inset-0 pointer-events-none rounded-2xl"
        style={{ background: gradient, opacity: 0.12 }} />
      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-xs text-blue-300 font-medium uppercase tracking-wider mb-2">{label}</p>
          <p className="text-3xl font-bold text-white mb-1">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {sub && <p className="text-xs text-blue-200/60">{sub}</p>}
        </div>
        <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: gradient, opacity: 0.9 }}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
      {badge && (
        <div className="relative z-10 mt-3">
          <span className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{ background: `${badge.color}22`, color: badge.color, border: `1px solid ${badge.color}44` }}>
            {badge.text}
          </span>
        </div>
      )}
    </div>
  )
}

// ── Custom Tooltip ────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl px-4 py-3 text-sm" style={{
      background: 'rgba(10,22,50,0.95)', border: '1px solid rgba(59,130,246,0.3)'
    }}>
      <p className="text-blue-300 font-semibold mb-2">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name === 'AvgTemp' ? '🌡 Harorat' : '💧 Namlik'}: <b>{p.value}</b>
          {p.name === 'AvgTemp' ? '°C' : '%'}
        </p>
      ))}
    </div>
  )
}

// ── Loading Skeleton ──────────────────────────────────────────────────────
function Skeleton({ h = 'h-32' }: { h?: string }) {
  return <div className={`rounded-2xl ${h} animate-pulse`}
    style={{ background: 'rgba(30,50,100,0.4)', border: '1px solid rgba(59,130,246,0.1)' }} />
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get<DashboardStats>('/dashboard/stats').then(r => r.data),
    refetchInterval: 30_000,
  })

  const { data: chart = [], isLoading: chartLoading } = useQuery({
    queryKey: ['dashboard-chart'],
    queryFn: () => api.get<ChartPoint[]>('/dashboard/chart-data').then(r => r.data),
    refetchInterval: 60_000,
  })

  const { data: overview = [], isLoading: overviewLoading } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => api.get<OrgOverview[]>('/dashboard/overview').then(r => r.data),
    refetchInterval: 60_000,
  })

  const pageStyle = {
    minHeight: '100%',
    background: 'linear-gradient(135deg, #060e1f 0%, #0a1628 40%, #0d1f3c 70%, #091524 100%)',
  }

  if (statsLoading) {
    return (
      <div className="p-6" style={pageStyle}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton h="h-72" />
          <Skeleton h="h-72" />
          <Skeleton h="h-72" />
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="p-6" style={pageStyle}>
        <div className="rounded-2xl p-5" style={{
          background: 'rgba(127,29,29,0.3)', border: '1px solid rgba(239,68,68,0.3)'
        }}>
          <p className="text-red-400">API ga ulanib bo'lmadi. Backend ishlab turganini tekshiring.</p>
        </div>
      </div>
    )
  }

  const onlinePct = stats.sensors.total > 0
    ? Math.round((stats.sensors.online / stats.sensors.total) * 100) : 0
  const offlinePct = 100 - onlinePct

  const pieData = [
    { name: 'Online', value: stats.sensors.online },
    { name: 'Offline', value: stats.sensors.offline },
  ]

  const okCount       = overview.filter(o => o.status === 'ok').length
  const warningCount  = overview.filter(o => o.status === 'warning').length
  const criticalCount = overview.filter(o => o.status === 'critical').length

  return (
    <div className="p-6" style={pageStyle}>
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-white tracking-tight">Dashboard</h1>
        <p className="text-blue-300/60 text-sm mt-1">
          Andijon viloyati IoT monitoring · Real-time
        </p>
      </div>

      {/* ── Stat Cards ─────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Tashkilotlar"
          value={stats.organizations.total}
          icon={Users}
          gradient="linear-gradient(135deg,#3b82f6,#1d4ed8)"
          sub={`${overview.length} aktiv`}
        />
        <StatCard
          label="Online sensorlar"
          value={stats.sensors.online}
          icon={CheckCircle2}
          gradient="linear-gradient(135deg,#22c55e,#15803d)"
          sub={`${onlinePct}% ishlayapti`}
          badge={onlinePct >= 90 ? { text: 'Yaxshi', color: '#22c55e' } : undefined}
        />
        <StatCard
          label="Oflayn sensorlar"
          value={stats.sensors.offline}
          icon={WifiOff}
          gradient="linear-gradient(135deg,#f59e0b,#b45309)"
          sub={`${offlinePct}% ishlamayapti`}
          badge={stats.sensors.offline > 0 ? { text: 'Diqqat', color: '#f59e0b' } : undefined}
        />
        <StatCard
          label="Faol alertlar"
          value={stats.alerts.active}
          icon={Bell}
          gradient="linear-gradient(135deg,#ef4444,#b91c1c)"
          sub={`${stats.alerts.critical} kritik`}
          badge={stats.alerts.critical > 0 ? { text: 'Kritik bor', color: '#ef4444' } : undefined}
        />
      </div>

      {/* ── Secondary Cards ─────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Jami binolar"  value={stats.buildings.total} icon={Building2}    gradient="linear-gradient(135deg,#6366f1,#4338ca)" />
        <StatCard label="Jami xonalar"  value={stats.rooms.total}     icon={TrendingUp}   gradient="linear-gradient(135deg,#8b5cf6,#6d28d9)" />
        <StatCard label="Jami sensorlar" value={stats.sensors.total}  icon={Activity}     gradient="linear-gradient(135deg,#0ea5e9,#0369a1)" />
        <StatCard
          label="O'rt. harorat (24h)"
          value={stats.last24h.avgTemperature != null ? `${stats.last24h.avgTemperature}°C` : '—'}
          icon={Thermometer}
          gradient="linear-gradient(135deg,#f97316,#c2410c)"
          sub={stats.last24h.avgHumidity != null ? `Namlik: ${stats.last24h.avgHumidity}%` : undefined}
        />
      </div>

      {/* ── Charts Row ───────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Area Chart */}
        <div className="lg:col-span-2 rounded-2xl p-5" style={glass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">24 soatlik monitoring</h2>
            <div className="flex gap-4 text-xs text-blue-300/60">
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 inline-block rounded" style={{ background: '#f97316' }} /> Harorat</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 inline-block rounded" style={{ background: '#38bdf8' }} /> Namlik</span>
            </div>
          </div>
          {chartLoading ? (
            <div className="h-52 animate-pulse rounded-xl" style={{ background: 'rgba(30,50,100,0.3)' }} />
          ) : chart.length === 0 ? (
            <div className="h-52 flex items-center justify-center">
              <div className="text-center">
                <Droplets size={32} className="text-blue-400/30 mx-auto mb-2" />
                <p className="text-blue-300/40 text-sm">Ma'lumot yo'q</p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={chart} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#f97316" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.1)" />
                <XAxis dataKey="Hour" tick={{ fill: '#93c5fd', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#93c5fd', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="AvgTemp"     stroke="#f97316" strokeWidth={2} fill="url(#tempGrad)" dot={false} />
                <Area type="monotone" dataKey="AvgHumidity" stroke="#38bdf8" strokeWidth={2} fill="url(#humGrad)"  dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie Chart */}
        <div className="rounded-2xl p-5" style={glass}>
          <h2 className="text-white font-semibold mb-4">Sensor holati</h2>
          <div className="relative">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                  dataKey="value" paddingAngle={3} strokeWidth={0}>
                  <Cell fill="#22c55e" />
                  <Cell fill="#ef4444" />
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'rgba(10,22,50,0.95)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 12 }}
                  itemStyle={{ color: '#93c5fd' }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span style={{ color: '#93c5fd', fontSize: 12 }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{ paddingBottom: 24 }}>
              <div className="text-center">
                <p className="text-2xl font-bold" style={{ color: onlinePct >= 80 ? '#22c55e' : '#f59e0b' }}>
                  {onlinePct}%
                </p>
                <p className="text-xs text-blue-300/50">online</p>
              </div>
            </div>
          </div>

          {/* Mini stats */}
          <div className="mt-2 space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-green-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
                Online
              </span>
              <span className="text-white font-semibold">{stats.sensors.online}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-red-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-400 inline-block" />
                Offline
              </span>
              <span className="text-white font-semibold">{stats.sensors.offline}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Org Overview Table ───────────────────────── */}
      <div className="rounded-2xl p-5" style={glass}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-semibold">Tashkilotlar holati</h2>
          <div className="flex gap-3 text-xs">
            <span className="text-green-400">{okCount} normal</span>
            <span className="text-yellow-400">{warningCount} ogohlantirish</span>
            <span className="text-red-400">{criticalCount} kritik</span>
          </div>
        </div>

        {overviewLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 rounded-xl animate-pulse"
                style={{ background: 'rgba(30,50,100,0.3)' }} />
            ))}
          </div>
        ) : overview.length === 0 ? (
          <p className="text-blue-300/40 text-sm text-center py-8">Tashkilot ma'lumotlari yo'q</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-blue-300/50 text-xs uppercase tracking-wider border-b"
                  style={{ borderColor: 'rgba(59,130,246,0.15)' }}>
                  <th className="text-left py-2 pr-4 font-medium">Tashkilot</th>
                  <th className="text-center py-2 px-2 font-medium">Binolar</th>
                  <th className="text-center py-2 px-2 font-medium">Sensorlar</th>
                  <th className="text-center py-2 px-2 font-medium">Online</th>
                  <th className="text-right py-2 pl-2 font-medium">Holat</th>
                </tr>
              </thead>
              <tbody>
                {overview.map(o => (
                  <tr key={o.id}
                    className="border-b transition-colors"
                    style={{ borderColor: 'rgba(59,130,246,0.08)' }}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{orgIcon(o.type?.icon)}</span>
                        <div>
                          <p className="text-white font-medium truncate max-w-[180px]">{o.name}</p>
                          {o.type?.name && (
                            <p className="text-xs" style={{ color: o.type.color ?? '#93c5fd' }}>
                              {o.type.name}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="text-center py-3 px-2 text-blue-200">{o.buildingsCount}</td>
                    <td className="text-center py-3 px-2 text-blue-200">{o.totalSensors}</td>
                    <td className="text-center py-3 px-2">
                      <span className="text-green-400 font-semibold">{o.onlineSensors}</span>
                      {o.offlineSensors > 0 && (
                        <span className="text-red-400 text-xs ml-1">/ {o.offlineSensors} off</span>
                      )}
                    </td>
                    <td className="text-right py-3 pl-2">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium"
                        style={{
                          background: `${STATUS_COLOR[o.status]}18`,
                          color: STATUS_COLOR[o.status],
                          border: `1px solid ${STATUS_COLOR[o.status]}33`
                        }}>
                        {STATUS_LABEL[o.status] ?? o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
