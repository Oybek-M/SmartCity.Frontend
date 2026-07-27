import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import Modal from '../components/Modal'
import { usePermission } from '../hooks/usePermission'
import { MapPin, Plus, Pencil, Ban, CheckCircle, Search, X } from 'lucide-react'

interface MfyItem { id: number; name: string; district: string; isActive: boolean }

const empty = { name: '', district: '' }

export default function MfyBoshqaruvPage() {
  const qc = useQueryClient()
  const { canCreate, canDelete } = usePermission()
  const [modal, setModal] = useState<'create' | 'edit' | 'deactivate' | null>(null)
  const [selected, setSelected] = useState<MfyItem | null>(null)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [districtFilter, setDistrictFilter] = useState('')

  const { data: mfylar = [], isLoading } = useQuery({
    queryKey: ['mfylar', 'admin'],
    queryFn: () => api.get<MfyItem[]>('/murojaatlar/mfylar', { params: { includeInactive: true } }).then(r => r.data),
  })

  const districts = useMemo(
    () => Array.from(new Set(mfylar.map(m => m.district))).sort(),
    [mfylar]
  )

  const filtered = useMemo(() => {
    let list = [...mfylar]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(m => m.name.toLowerCase().includes(q) || m.district.toLowerCase().includes(q))
    }
    if (districtFilter) list = list.filter(m => m.district === districtFilter)
    return list
  }, [mfylar, search, districtFilter])

  const invalidate = () => qc.invalidateQueries({ queryKey: ['mfylar'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/murojaatlar/mfylar', d),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("MFY qo'shishda xatolik yuz berdi"),
  })

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/murojaatlar/mfylar/${selected!.id}`, d),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("MFYni tahrirlashda xatolik yuz berdi"),
  })

  const toggleActiveMut = useMutation({
    mutationFn: (m: MfyItem) => m.isActive
      ? api.delete(`/murojaatlar/mfylar/${m.id}`)
      : api.put(`/murojaatlar/mfylar/${m.id}`, { isActive: true }),
    onSuccess: invalidate,
    onError: () => setError("Holatni o'zgartirishda xatolik yuz berdi"),
  })

  function openCreate() { setForm(empty); setModal('create') }
  function openEdit(m: MfyItem) { setSelected(m); setForm({ name: m.name, district: m.district }); setModal('edit') }

  const isBusy = createMut.isPending || editMut.isPending

  return (
    <div className="p-6">
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">MFY (mahalla) boshqaruvi</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{filtered.length} / {mfylar.length} ta MFY</p>
        </div>
        {canCreate && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
            <Plus size={16} /> Qo'shish
          </button>
        )}
      </div>

      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Nomi yoki tuman bo'yicha qidirish..."
              className="w-full bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg pl-9 pr-8 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400"
            />
          </div>
          <select
            value={districtFilter}
            onChange={e => setDistrictFilter(e.target.value)}
            className="bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400"
          >
            <option value="">Barcha tumanlar</option>
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          {(search || districtFilter) && (
            <button onClick={() => { setSearch(''); setDistrictFilter('') }} className="flex items-center gap-1 px-3 py-2 text-xs text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors border border-red-200 dark:border-red-800/50">
              <X size={12} /> Tozalash
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50/80 dark:bg-red-900/20 border border-red-200/80 dark:border-red-800/60 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 ml-4">✕</button>
        </div>
      )}

      <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-center text-slate-400 dark:text-slate-500">Yuklanmoqda...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-slate-400 dark:text-slate-500">Natija topilmadi</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-slate-500 dark:text-slate-400">
                <th className="px-4 py-2 font-medium">Nomi</th>
                <th className="px-4 py-2 font-medium">Tuman</th>
                <th className="px-4 py-2 font-medium">Holat</th>
                <th className="px-4 py-2 font-medium text-right">Amallar</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(m => (
                <tr key={m.id} className="border-b border-slate-100 dark:border-slate-700/50">
                  <td className="px-4 py-2 flex items-center gap-2 text-slate-800 dark:text-slate-100">
                    <MapPin size={14} className="text-slate-400" /> {m.name}
                  </td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{m.district}</td>
                  <td className="px-4 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${m.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400'}`}>
                      {m.isActive ? 'Aktiv' : 'Nofaol'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-2">
                      {canCreate && (
                        <button onClick={() => openEdit(m)} className="p-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors" title="Tahrirlash">
                          <Pencil size={13} />
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => {
                          if (m.isActive) {
                            setSelected(m)
                            setModal('deactivate')
                          } else {
                            toggleActiveMut.mutate(m)
                          }
                        }} className={`p-1.5 rounded-lg transition-colors ${m.isActive ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400'}`} title={m.isActive ? 'Faolsizlantirish' : 'Faollashtirish'}>
                          {m.isActive ? <Ban size={13} /> : <CheckCircle size={13} />}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? 'Yangi MFY' : 'MFYni tahrirlash'} onClose={() => setModal(null)}>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Nomi *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Masalan: Guliston"
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tuman *</label>
              <input value={form.district} onChange={e => setForm(p => ({ ...p, district: e.target.value }))} placeholder="Masalan: Andijon tumani"
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button
                onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || !form.district || isBusy}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'deactivate' && selected && (
        <Modal title="MFYni faolsizlantirish" size="sm" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              <strong>{selected.name}</strong> MFYni faolsizlantirishni xohlaysizmi?
            </p>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button
                onClick={() => {
                  toggleActiveMut.mutate(selected)
                  setModal(null)
                }}
                disabled={toggleActiveMut.isPending}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90 bg-red-600 hover:bg-red-700"
              >
                {toggleActiveMut.isPending ? 'Saqlanmoqda...' : 'Faolsizlantirish'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
