import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import Modal from '../components/Modal'
import { usePermission } from '../hooks/usePermission'
import { Plus, Pencil, Trash2, Search, X, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react'
import type { OrgType } from '../types'

const empty = { name: '', sector: '', color: '#1e3a5f', icon: 'building', isCitizenFacing: false }
const PAGE_SIZE = 50

const ICON_OPTIONS = [
  { value: 'building', label: 'Tashkilot', emoji: '🏛️' },
  { value: 'school', label: 'Maktab', emoji: '🏫' },
  { value: 'baby', label: 'Bolalar', emoji: '🧒' },
  { value: 'tree', label: "O'simlik", emoji: '🌳' },
  { value: 'flame', label: 'Issiqlik', emoji: '🔥' },
  { value: 'stethoscope', label: "So'gliq", emoji: '🩺' },
  { value: 'briefcase', label: 'Ishchi', emoji: '💼' },
  { value: 'droplet', label: 'Suv', emoji: '💧' },
]

export default function OrgTypesPage() {
  const qc = useQueryClient()
  const { canCreate, canDelete } = usePermission()
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<OrgType | null>(null)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  const { data: types = [], isLoading } = useQuery({
    queryKey: ['org-types'],
    queryFn: () => api.get<OrgType[]>('/organizations/types').then(r => r.data),
  })

  // Filtrlangan ro'yxat
  const filtered = useMemo(() => {
    let list = [...types]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(t =>
        t.name.toLowerCase().includes(q) ||
        t.sector.toLowerCase().includes(q)
      )
    }
    return list
  }, [types, search])

  // Statistika
  const stats = useMemo(() => {
    const total = types.length
    const sectors = Array.from(new Set(types.map(t => t.sector))).length
    const citizenFacing = types.filter(t => t.isCitizenFacing).length
    return { total, sectors, citizenFacing }
  }, [types])

  // Sahifalashtirish
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  if (currentPage > totalPages && totalPages > 0) {
    setCurrentPage(1)
  }

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, currentPage])

  const invalidate = () => qc.invalidateQueries({ queryKey: ['org-types'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/organizations/types', d),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: (err: any) => {
      const msg = err.response?.data?.error || "Tashkilot turini qo'shishda xatolik yuz berdi"
      setError(msg)
    },
  })

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/organizations/types/${selected!.id}`, d),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: (err: any) => {
      const msg = err.response?.data?.error || "Tashkilot turini tahrirlashda xatolik yuz berdi"
      setError(msg)
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.delete(`/organizations/types/${id}`),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: (err: any) => {
      const msg = err.response?.data?.error || "Tashkilot turini o'chirishda xatolik yuz berdi"
      setError(msg)
    },
  })

  function openCreate() { setForm(empty); setModal('create'); setCurrentPage(1) }
  function openEdit(t: OrgType) {
    setSelected(t)
    // icon/color backendda nullable — bo'sh bo'lsa standart qiymat qo'yamiz
    setForm({
      name: t.name,
      sector: t.sector,
      color: t.color ?? '#8b5cf6',
      icon: t.icon ?? 'building',
      isCitizenFacing: t.isCitizenFacing,
    })
    setModal('edit')
  }
  function openDelete(t: OrgType) {
    setSelected(t)
    setModal('delete')
  }

  const isBusy = createMut.isPending || editMut.isPending

  const getIconEmoji = (icon: string) => {
    const opt = ICON_OPTIONS.find(o => o.value === icon)
    return opt?.emoji || '🏛️'
  }

  return (
    <div className="p-6">
      {/* Sarlavha */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Tashkilot turlari</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{filtered.length} / {types.length} ta tur</p>
        </div>
        {canCreate && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
            <Plus size={16} /> Qo'shish
          </button>
        )}
      </div>

      {/* Statistika kartochkalari */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-xl px-4 py-3 shadow-sm">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Umumiy</p>
          <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{stats.total}</p>
        </div>
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-xl px-4 py-3 shadow-sm">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Sektorlar</p>
          <p className="text-lg font-bold text-blue-600 dark:text-blue-400">{stats.sectors}</p>
        </div>
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-xl px-4 py-3 shadow-sm">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Fuqaroga ochiq</p>
          <p className="text-lg font-bold text-green-600 dark:text-green-400">{stats.citizenFacing}</p>
        </div>
      </div>

      {/* Filtrlash paneli */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setCurrentPage(1) }}
              placeholder="Nomi yoki sektor bo'yicha qidirish..."
              className="w-full bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg pl-9 pr-8 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                title="Tozalash"
              >
                <X size={14} />
              </button>
            )}
          </div>
          {search && (
            <button onClick={() => { setSearch(''); setCurrentPage(1) }} className="flex items-center gap-1 px-3 py-2 text-xs text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors border border-red-200 dark:border-red-800/50">
              <X size={12} /> Tozalash
            </button>
          )}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{filtered.length} ta natija</p>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50/80 dark:bg-red-900/20 border border-red-200/80 dark:border-red-800/60 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 ml-4">✕</button>
        </div>
      )}

      {/* Jadval */}
      <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-center text-slate-400 dark:text-slate-500">Yuklanmoqda...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-slate-500 dark:text-slate-400 mb-1">Natija topilmadi</p>
            <p className="text-xs text-slate-400 dark:text-slate-500">Filtrlash shartlaringizni o'zgartirib ko'ring</p>
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-slate-500 dark:text-slate-400">
                  <th className="px-4 py-2 font-medium">Tur</th>
                  <th className="px-4 py-2 font-medium">Sektor</th>
                  <th className="px-4 py-2 font-medium">Fuqaroga ochiq</th>
                  <th className="px-4 py-2 font-medium text-right">Amallar</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(t => (
                  <tr key={t.id} className="border-b border-slate-100 dark:border-slate-700/50">
                    <td className="px-4 py-2 flex items-center gap-2 text-slate-800 dark:text-slate-100">
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center text-sm font-semibold text-white shadow-sm"
                        style={{ backgroundColor: t.color ?? '#8b5cf6' }}
                      >
                        {getIconEmoji(t.icon ?? 'building')}
                      </div>
                      <span className="font-medium">{t.name}</span>
                    </td>
                    <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{t.sector}</td>
                    <td className="px-4 py-2">
                      {t.isCitizenFacing ? (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400">
                          <CheckCircle size={12} /> Ha
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 text-slate-500 dark:text-slate-400">Yo'q</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex justify-end gap-2">
                        {canCreate && (
                          <button onClick={() => openEdit(t)} className="p-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors" title="Tahrirlash">
                            <Pencil size={13} />
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={() => openDelete(t)} className="p-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-lg transition-colors" title="O'chirish">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Sahifa navigatsiyasi */}
            <div className="border-t border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center justify-between bg-slate-50/50 dark:bg-slate-700/30">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {filtered.length > 0 && (
                  <>Sahifa {currentPage} / {totalPages} • {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} / {filtered.length}</>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <ChevronLeft size={14} /> Oldingi
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                  disabled={currentPage >= totalPages}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Keyingi <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? 'Yangi tashkilot turi' : 'Tashkilot turini tahrirlash'} onClose={() => setModal(null)}>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Nomi *</label>
              <input
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Masalan: Bino"
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Sektor</label>
              <input
                value={form.sector}
                onChange={e => setForm(p => ({ ...p, sector: e.target.value }))}
                placeholder="Masalan: Kommunal, Ta'lim, Ijtimoiy..."
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Ikonka</label>
              <select
                value={form.icon}
                onChange={e => setForm(p => ({ ...p, icon: e.target.value }))}
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400"
              >
                {ICON_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.emoji} {opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Rang</label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={form.color}
                  onChange={e => setForm(p => ({ ...p, color: e.target.value }))}
                  className="w-14 h-9 rounded-lg cursor-pointer border border-gray-300 dark:border-slate-600"
                />
                <input
                  type="text"
                  value={form.color}
                  onChange={e => setForm(p => ({ ...p, color: e.target.value }))}
                  placeholder="#000000"
                  className="flex-1 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400 font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isCitizen"
                checked={form.isCitizenFacing}
                onChange={e => setForm(p => ({ ...p, isCitizenFacing: e.target.checked }))}
                className="w-4 h-4 rounded border-gray-300 dark:border-slate-600 cursor-pointer accent-blue-600"
              />
              <label htmlFor="isCitizen" className="text-sm text-slate-700 dark:text-slate-200 cursor-pointer">Fuqarolar murojaat qila oladi</label>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button
                onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || isBusy}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="Tashkilot turini o'chirish" size="sm" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              <strong>{selected.name}</strong> tashkilot turini o'chirilsinmi?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bu turga tegishli tashkilotlar bo'lsa, o'chirib bo'lmaydi.
            </p>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button
                onClick={() => deleteMut.mutate(selected.id)}
                disabled={deleteMut.isPending}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90 bg-red-600 hover:bg-red-700"
              >
                {deleteMut.isPending ? "O'chirilmoqda..." : "O'chirish"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
