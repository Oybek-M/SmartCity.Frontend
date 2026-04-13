import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Alert } from '../types'
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react'

const severityStyle: Record<string, string> = {
  low:      'bg-blue-900/40 text-blue-400 border-blue-800',
  medium:   'bg-yellow-900/40 text-yellow-400 border-yellow-800',
  high:     'bg-orange-900/40 text-orange-400 border-orange-800',
  critical: 'bg-red-900/40 text-red-400 border-red-800',
}

const severityLabel: Record<string, string> = {
  low: 'Past', medium: "O'rta", high: 'Yuqori', critical: 'Kritik',
}

export default function AlertsPage() {
  const qc = useQueryClient()

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: async () => {
      const { data } = await api.get<Alert[]>('/alerts')
      return data
    },
    refetchInterval: 20_000,
  })

  const resolve = useMutation({
    mutationFn: (id: number) => api.post(`/alerts/${id}/resolve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  })

  const active = alerts.filter((a) => !a.isResolved)
  const resolved = alerts.filter((a) => a.isResolved)

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Ogohlantirishlar</h1>
        <div className="flex gap-4 mt-2 text-sm">
          <span className="text-red-400">{active.length} faol</span>
          <span className="text-gray-400">{resolved.length} yechilgan</span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-gray-800 rounded-xl p-4 border border-gray-700 animate-pulse h-20" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((a) => (
            <AlertCard key={a.id} alert={a} onResolve={() => resolve.mutate(a.id)} />
          ))}
          {resolved.length > 0 && (
            <>
              <p className="text-gray-500 text-sm pt-2">Yechilgan ogohlantirishlar</p>
              {resolved.slice(0, 10).map((a) => (
                <AlertCard key={a.id} alert={a} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function AlertCard({ alert: a, onResolve }: { alert: Alert; onResolve?: () => void }) {
  return (
    <div className={`rounded-xl p-4 border ${a.isResolved ? 'bg-gray-800/50 border-gray-700 opacity-60' : 'bg-gray-800 border-gray-700'}`}>
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className={a.isResolved ? 'text-gray-500' : 'text-orange-400'} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs px-2 py-0.5 rounded-full border ${severityStyle[a.severity]}`}>
              {severityLabel[a.severity]}
            </span>
            <span className="text-gray-400 text-xs">{a.sensorName} · {a.buildingName}</span>
          </div>
          <p className="text-white text-sm">{a.message}</p>
          <div className="flex items-center gap-1 mt-1.5 text-xs text-gray-500">
            <Clock size={11} />
            {new Date(a.createdAt).toLocaleString('uz-UZ')}
          </div>
        </div>
        {!a.isResolved && onResolve && (
          <button
            onClick={onResolve}
            className="flex-shrink-0 flex items-center gap-1.5 text-xs text-green-400 hover:text-green-300 bg-green-900/30 hover:bg-green-900/50 px-3 py-1.5 rounded-lg transition-colors"
          >
            <CheckCircle2 size={14} />
            Yechish
          </button>
        )}
        {a.isResolved && (
          <span className="flex-shrink-0 flex items-center gap-1 text-xs text-green-500">
            <CheckCircle2 size={14} />
            Yechilgan
          </span>
        )}
      </div>
    </div>
  )
}
