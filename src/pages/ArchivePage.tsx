import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { RotateCcw } from 'lucide-react'
import Pagination from '../components/Pagination'

type Tab = 'organizations' | 'buildings' | 'rooms' | 'sensors' | 'users'

export default function ArchivePage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('organizations')
  const [page, setPage] = useState(1)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['archive', tab, page],
    queryFn: () => api.get(`/${tab}/archive`, { params: { page, pageSize: 20 } }).then(r => r.data),
  })
  const items = data?.items ?? []

  const restoreMut = useMutation({
    mutationFn: (id: number) => api.post(`/${tab}/${id}/restore`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['archive', tab] }); refetch() },
  })

  const tabs: { key: Tab; label: string }[] = [
    { key: 'organizations', label: 'Tashkilotlar' },
    { key: 'buildings', label: 'Binolar' },
    { key: 'rooms', label: 'Xonalar' },
    { key: 'sensors', label: 'Sensorlar' },
    { key: 'users', label: 'Foydalanuvchilar' },
  ]

  function getLabel(item: Record<string, unknown>): string {
    return (item.name as string) ?? (item.email as string) ?? `#${item.id}`
  }
  function getSubLabel(item: Record<string, unknown>): string {
    if (tab === 'sensors') return `Serial: ${item.serialNumber ?? ''}`
    if (tab === 'buildings') return `${(item as { organization?: { name?: string } }).organization?.name ?? ''}`
    if (tab === 'rooms') return `${(item as { building?: { name?: string } }).building?.name ?? ''}`
    if (tab === 'users') return (item.email as string) ?? ''
    return ''
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Arxiv</h1>
          <p className="text-gray-400 text-sm mt-1">O'chirilgan elementlar</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {tabs.map(t => (
          <button key={t.key} onClick={() => { setTab(t.key); setPage(1) }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.key ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="bg-gray-800 rounded-xl h-16 animate-pulse border border-gray-700" />)}</div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-gray-500">Arxiv bo'sh</div>
      ) : (
        <div className="space-y-2">
          {items.map((item: Record<string, unknown>) => (
            <div key={item.id as number} className="bg-gray-800 border border-gray-700 rounded-xl px-5 py-4 flex items-center justify-between">
              <div>
                <p className="font-medium text-white">{getLabel(item)}</p>
                <p className="text-xs text-gray-400">{getSubLabel(item)}</p>
                {typeof item.deleteDate === 'string' && <p className="text-xs text-gray-500 mt-0.5">O'chirilgan: {new Date(item.deleteDate).toLocaleDateString('uz-UZ')}</p>}
              </div>
              <button onClick={() => restoreMut.mutate(item.id as number)} disabled={restoreMut.isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-green-900/40 hover:bg-green-900/70 rounded-lg text-green-400 transition-colors">
                <RotateCcw size={12} /> Tiklash
              </button>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
    </div>
  )
}
