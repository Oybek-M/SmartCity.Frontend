import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Sensor } from '../types'
import { Activity, WifiOff, Clock } from 'lucide-react'

export default function SensorsPage() {
  const { data: sensors = [], isLoading } = useQuery({
    queryKey: ['sensors'],
    queryFn: async () => {
      const { data } = await api.get<Sensor[]>('/sensors')
      return data
    },
    refetchInterval: 15_000,
  })

  const online  = sensors.filter((s) => s.isOnline).length
  const offline = sensors.filter((s) => !s.isOnline).length

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Sensorlar</h1>
        <div className="flex gap-4 mt-2 text-sm">
          <span className="text-green-400">{online} online</span>
          <span className="text-yellow-400">{offline} oflayn</span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-gray-800 rounded-xl p-4 border border-gray-700 animate-pulse h-16" />
          ))}
        </div>
      ) : sensors.length === 0 ? (
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-10 text-center text-gray-400">
          Hali sensor qo'shilmagan
        </div>
      ) : (
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">Serial / Model</th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">Joylashuv</th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">Tavsif</th>
                <th className="text-center text-xs font-medium text-gray-400 uppercase px-5 py-3">Holat</th>
                <th className="text-right text-xs font-medium text-gray-400 uppercase px-5 py-3">So'nggi ko'rinish</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {sensors.map((s) => (
                <tr key={s.id} className="hover:bg-gray-700/30 transition-colors">
                  <td className="px-5 py-3">
                    <p className="text-white text-sm font-medium font-mono">{s.serialNumber}</p>
                    <p className="text-gray-500 text-xs">{s.model}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-gray-300 text-sm">{s.buildingName ?? '—'}</p>
                    <p className="text-gray-500 text-xs">{s.roomName ?? '—'}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-gray-400 text-sm">{s.locationDesc ?? '—'}</p>
                  </td>
                  <td className="px-5 py-3 text-center">
                    {s.isOnline ? (
                      <span className="inline-flex items-center gap-1 text-xs bg-green-900/40 text-green-400 px-2 py-0.5 rounded-full">
                        <Activity size={10} />Online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs bg-yellow-900/40 text-yellow-400 px-2 py-0.5 rounded-full">
                        <WifiOff size={10} />Oflayn
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {s.lastSeenAt ? (
                      <span className="text-xs text-gray-400 flex items-center justify-end gap-1">
                        <Clock size={11} />
                        {new Date(s.lastSeenAt).toLocaleString('uz-UZ')}
                      </span>
                    ) : (
                      <span className="text-gray-600 text-xs">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
