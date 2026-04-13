import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Building } from '../types'
import { Building2, MapPin, Layers } from 'lucide-react'

export default function BuildingsPage() {
  const { data: buildings = [], isLoading } = useQuery({
    queryKey: ['buildings'],
    queryFn: async () => {
      const { data } = await api.get<Building[]>('/buildings')
      return data
    },
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Binolar</h1>
          <p className="text-gray-400 text-sm mt-1">{buildings.length} ta bino</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-gray-800 rounded-xl p-5 border border-gray-700 animate-pulse h-40" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {buildings.map((b) => (
            <div key={b.id} className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-blue-600 transition-colors">
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2 bg-blue-900/50 rounded-lg flex-shrink-0">
                  <Building2 size={18} className="text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white truncate">{b.name}</p>
                  <p className="text-xs text-gray-400 truncate">{b.organization?.name ?? '—'}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${b.isActive ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
                  {b.isActive ? 'Aktiv' : 'Nofaol'}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Layers size={13} />
                  <span>{b.floors} qavat · {b.roomsCount} xona</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <MapPin size={13} />
                  <span>{b.totalSensors} sensor ({b.activeSensors} online)</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
