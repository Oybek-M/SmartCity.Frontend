import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { DashboardStats } from '../types'
import { Building2, Activity, Bell, AlertTriangle, WifiOff, CheckCircle2 } from 'lucide-react'

function StatCard({ label, value, icon: Icon, color, sub }: {
  label: string; value: number; icon: React.ElementType; color: string; sub?: string
}) {
  return (
    <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
      <div className={`inline-flex p-2 rounded-lg ${color} mb-3`}>
        <Icon size={20} className="text-white" />
      </div>
      <p className="text-3xl font-bold text-white">{value.toLocaleString()}</p>
      <p className="text-gray-400 text-sm mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  )
}

export default function DashboardPage() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const { data } = await api.get<DashboardStats>('/dashboard/stats')
      return data
    },
    refetchInterval: 30_000,
  })

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-gray-800 rounded-xl p-5 border border-gray-700 animate-pulse h-32" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="p-6">
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-5 text-red-400">
          API ga ulanib bo'lmadi. Backend ishlab turganini tekshiring.
        </div>
      </div>
    )
  }

  const onlinePct = stats.sensors.total > 0
    ? Math.round((stats.sensors.online / stats.sensors.total) * 100)
    : 0
  const criticalPct = stats.alerts.active > 0
    ? Math.round((stats.alerts.critical / stats.alerts.active) * 100)
    : 0

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 text-sm mt-1">Andijon viloyati IoT monitoring</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <StatCard label="Jami binolar"           value={stats.buildings.total}   icon={Building2}    color="bg-blue-600" />
        <StatCard label="Jami sensorlar"         value={stats.sensors.total}     icon={Activity}     color="bg-indigo-600" />
        <StatCard label="Online sensorlar"       value={stats.sensors.online}    icon={CheckCircle2} color="bg-green-600"  sub={`${onlinePct}% ishlayapti`} />
        <StatCard label="Oflayn sensorlar"       value={stats.sensors.offline}   icon={WifiOff}      color="bg-yellow-600" />
        <StatCard label="Faol ogohlantirishlar"  value={stats.alerts.active}     icon={Bell}         color="bg-orange-600" />
        <StatCard label="Kritik ogohlantirishlar" value={stats.alerts.critical}  icon={AlertTriangle} color="bg-red-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-5">
          <h2 className="text-white font-semibold mb-4">Tizim holati</h2>
          <div className="space-y-3">
            <ProgressRow label="Sensorlar online darajasi" percent={onlinePct} color="bg-green-500" />
            <ProgressRow label="Kritik alertlar ulushi"    percent={criticalPct} color="bg-red-500" />
          </div>
        </div>

        {stats.last24h.readingsCount > 0 && (
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-5">
            <h2 className="text-white font-semibold mb-4">So'nggi 24 soat</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-gray-400 text-xs mb-1">O'rtacha harorat</p>
                <p className="text-2xl font-bold text-orange-400">
                  {stats.last24h.avgTemperature ?? '—'}°C
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-xs mb-1">O'rtacha namlik</p>
                <p className="text-2xl font-bold text-blue-400">
                  {stats.last24h.avgHumidity ?? '—'}%
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-400 text-xs mb-1">Jami o'lchovlar</p>
                <p className="text-lg font-semibold text-white">
                  {stats.last24h.readingsCount.toLocaleString()} ta
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ProgressRow({ label, percent, color }: { label: string; percent: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="text-white font-medium">{percent}%</span>
      </div>
      <div className="h-2 bg-gray-700 rounded-full">
        <div className={`h-2 rounded-full ${color} transition-all`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
