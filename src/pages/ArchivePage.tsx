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
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Arxiv</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">O'chirilgan elementlar</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {tabs.map(t => (
          <button key={t.key} onClick={() => { setTab(t.key); setPage(1) }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${tab === t.key ? 'text-white' : 'bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border border-white/70 dark:border-slate-600/50 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-slate-100'}`}
            style={tab === t.key ? { background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' } : undefined}>
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-16 animate-pulse border border-white/70 dark:border-slate-600/50" />)}</div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">Arxiv bo'sh</div>
      ) : (
        <div className="space-y-2">
          {items.map((item: Record<string, unknown>) => (
            <div key={item.id as number} className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md border border-white/70 dark:border-slate-600/50 rounded-2xl px-5 py-4 flex items-center justify-between shadow-[0_4px_24px_rgba(30,58,95,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] hover:shadow-[0_8px_32px_rgba(30,58,95,0.10)] hover:-translate-y-0.5 transition-all duration-200">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">{getLabel(item)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{getSubLabel(item)}</p>
                {typeof item.deleteDate === 'string' && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">O'chirilgan: {new Date(item.deleteDate).toLocaleDateString('uz-UZ')}</p>}
              </div>
              <button onClick={() => restoreMut.mutate(item.id as number)} disabled={restoreMut.isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-green-50/80 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/30 rounded-lg text-green-700 dark:text-green-400 transition-colors">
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
