import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Room } from '../types'
import { DoorOpen, Building2, Layers } from 'lucide-react'

export default function RoomsPage() {
  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ['rooms'],
    queryFn: async () => {
      const { data } = await api.get<Room[]>('/rooms')
      return data
    },
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Xonalar</h1>
        <p className="text-gray-400 text-sm mt-1">{rooms.length} ta xona</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-gray-800 rounded-xl p-5 border border-gray-700 animate-pulse h-32" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rooms.map((r) => (
            <div key={r.id} className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-indigo-600 transition-colors">
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2 bg-indigo-900/50 rounded-lg flex-shrink-0">
                  <DoorOpen size={18} className="text-indigo-400" />
                </div>
                <div>
                  <p className="font-semibold text-white">{r.name}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Building2 size={13} />
                  <span>{r.building?.name ?? '—'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Layers size={13} />
                  <span>{r.floor}-qavat{r.areaM2 ? ` · ${r.areaM2} m²` : ''}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
