import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { Organization, OrgType, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Building2, Plus, Pencil, Trash2, Activity, CheckCircle, Search, ArrowUpDown, X } from 'lucide-react'

const empty = { typeId: 1, name: '', fullName: '', district: '', address: '', phone: '', responsible: '' }

const SORT_OPTIONS = [
  { value: 'name_asc',     label: 'Nomi A→Z' },
  { value: 'name_desc',    label: 'Nomi Z→A' },
  { value: 'sensors_desc', label: 'Sensor ↓' },
  { value: 'sensors_asc',  label: 'Sensor ↑' },
  { value: 'buildings_desc',label: 'Bino ↓' },
]

export default function OrganizationsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { canCreate, canDelete } = usePermission()
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<Organization | null>(null)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState<string | null>(null)

  // Search / filter / sort state
  const [search, setSearch]       = useState('')
  const [typeFilter, setTypeFilter] = useState<number>(0)
  const [districtFilter, setDistrictFilter] = useState('')
  const [sortBy, setSortBy]       = useState('name_asc')

  const { data, isLoading } = useQuery({
    queryKey: ['organizations', page],
    queryFn: () => api.get<PagedResult<Organization>>('/organizations', { params: { page, pageSize: 50, activeOnly: true } }).then(r => r.data),
  })
  const allOrgs = data?.items ?? []

  const { data: types = [] } = useQuery({
    queryKey: ['org-types'],
    queryFn: () => api.get<OrgType[]>('/organizations/types').then(r => r.data),
  })

  const { data: districts = [] } = useQuery({
    queryKey: ['mfy-districts'],
    queryFn: () => api.get<{ district: string }[]>('/murojaatlar/mfylar').then(r =>
      Array.from(new Set(r.data.map(m => m.district))).sort()
    ),
  })

  // Client-side filter + sort
  const orgs = useMemo(() => {
    let list = [...allOrgs]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(o =>
        o.name.toLowerCase().includes(q) ||
        (o.fullName ?? '').toLowerCase().includes(q) ||
        (o.address ?? '').toLowerCase().includes(q)
      )
    }
    if (typeFilter) {
      list = list.filter(o => o.type?.id === typeFilter)
    }
    if (districtFilter) {
      list = list.filter(o => o.district === districtFilter)
    }
    switch (sortBy) {
      case 'name_desc':    list.sort((a, b) => b.name.localeCompare(a.name)); break
      case 'sensors_desc': list.sort((a, b) => (b.totalSensors ?? 0) - (a.totalSensors ?? 0)); break
      case 'sensors_asc':  list.sort((a, b) => (a.totalSensors ?? 0) - (b.totalSensors ?? 0)); break
      case 'buildings_desc': list.sort((a, b) => (b.buildingsCount ?? 0) - (a.buildingsCount ?? 0)); break
      default: list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [allOrgs, search, typeFilter, districtFilter, sortBy])

  const hasFilter = search || typeFilter || districtFilter || sortBy !== 'name_asc'

  const invalidate = () => qc.invalidateQueries({ queryKey: ['organizations'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/organizations', d),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Tashkilot yaratishda xatolik yuz berdi"),
  })

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/organizations/${selected!.id}`, d),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Tashkilotni tahrirlashda xatolik yuz berdi"),
  })

  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/organizations/${selected!.id}`),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("O'chirishda xatolik yuz berdi. Ruxsat yo'q yoki server xatosi."),
  })

  function openCreate() { setForm(empty); setModal('create') }
  function openEdit(o: Organization) {
    setSelected(o)
    setForm({ typeId: o.type?.id ?? 1, name: o.name, fullName: o.fullName ?? '', district: o.district ?? '', address: o.address ?? '', phone: o.phone ?? '', responsible: o.responsible ?? '' })
    setModal('edit')
  }
  function openDelete(o: Organization) { setSelected(o); setModal('delete') }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'typeId' ? Number(e.target.value) : e.target.value }))

  const isBusy = createMut.isPending || editMut.isPending

  return (
    <div className="p-6">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Tashkilotlar</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {orgs.length !== allOrgs.length
              ? `${orgs.length} / ${data?.totalCount ?? 0} ta tashkilot`
              : `${data?.totalCount ?? 0} ta tashkilot`}
          </p>
        </div>
        {canCreate && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
            <Plus size={16} /> Qo'shish
          </button>
        )}
      </div>

      {/* Search / Filter / Sort bar */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Nomi, manzil bo'yicha qidirish..."
              className="w-full bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg pl-9 pr-8 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X size={13} />
              </button>
            )}
          </div>

          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(Number(e.target.value))}
            className="bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400"
          >
            <option value={0}>Barcha turlar</option>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>

          {/* District filter */}
          <select
            value={districtFilter}
            onChange={e => setDistrictFilter(e.target.value)}
            className="bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400"
          >
            <option value="">Barcha tumanlar</option>
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <ArrowUpDown size={14} className="text-slate-400 dark:text-slate-500 flex-shrink-0" />
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400"
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Clear all */}
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setTypeFilter(0); setDistrictFilter(''); setSortBy('name_asc') }}
              className="flex items-center gap-1 px-3 py-2 text-xs text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors border border-red-200 dark:border-red-800/50"
            >
              <X size={12} /> Tozalash
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50/80 dark:bg-red-900/20 backdrop-blur-sm border border-red-200/80 dark:border-red-800/60 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 ml-4">✕</button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-44 animate-pulse border border-white/70 dark:border-slate-600/50" />)}
        </div>
      ) : orgs.length === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">
          {search || typeFilter || districtFilter ? 'Qidiruv natijasi topilmadi' : 'Hali tashkilot yo\'q'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orgs.map(o => (
            <div key={o.id} className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-[0_4px_24px_rgba(30,58,95,0.08)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.3)] hover:shadow-[0_8px_32px_rgba(30,58,95,0.12)] hover:-translate-y-0.5 transition-all duration-200">
              <div className="p-5 cursor-pointer" onClick={() => navigate(`/organizations/${o.id}`)}>
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 text-lg"
                    style={{ background: o.type?.color ? `${o.type.color}22` : '#e8f0fb' }}>
                    {o.type?.icon === 'school' ? '🏫' : o.type?.icon === 'baby' ? '🧒' : o.type?.icon === 'tree' ? '🌳' : '🏛️'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{o.name}</p>
                    {o.district && <p className="text-xs text-blue-600 dark:text-blue-400 truncate">{o.district}</p>}
                    {o.fullName && <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{o.fullName}</p>}
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${o.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400'}`}>
                      {o.isActive ? 'Aktiv' : 'Nofaol'}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${o.telegramChatId ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400' : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400'}`}>
                      {o.telegramChatId ? '🟢 TG bog\'langan' : '⚪ TG bog\'lanmagan'}
                    </span>
                  </div>
                </div>
                {o.address && <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 truncate">📍 {o.address}</p>}
                <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1"><Building2 size={12} /> {o.buildingsCount} bino</span>
                  <span className="flex items-center gap-1"><Activity size={12} /> {o.totalSensors} sensor</span>
                  <span className="flex items-center gap-1"><CheckCircle size={12} className="text-green-500" /> {o.activeSensors} online</span>
                </div>
              </div>
              {(canCreate || canDelete) && (
                <div className="px-5 pb-4 flex gap-2 border-t border-white/60 dark:border-slate-700/60 pt-3">
                  {canCreate && (
                    <button onClick={e => { e.stopPropagation(); openEdit(o) }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                      <Pencil size={12} /> Tahrirlash
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={e => { e.stopPropagation(); openDelete(o) }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-red-50 dark:bg-red-900/20 hover:bg-red-100 rounded-lg text-red-600 dark:text-red-400 transition-colors">
                      <Trash2 size={12} /> O'chirish
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? "Yangi tashkilot" : "Tashkilotni tahrirlash"} onClose={() => setModal(null)}>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Turi *</label>
              <select value={form.typeId} onChange={f('typeId')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tuman/shahar (filial) *</label>
              <select value={form.district} onChange={f('district')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                <option value="">— tanlang —</option>
                {districts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <Field label="Qisqa nomi *" value={form.name} onChange={f('name')} placeholder="1-maktab" />
            <Field label="To'liq nomi" value={form.fullName} onChange={f('fullName')} placeholder="Andijon 1-umumiy..." />
            <Field label="Manzil" value={form.address} onChange={f('address')} placeholder="Andijon sh., ..." />
            <Field label="Telefon" value={form.phone} onChange={f('phone')} placeholder="+998 XX XXX XX XX" />
            <Field label="Mas'ul shaxs" value={form.responsible} onChange={f('responsible')} placeholder="F.I.O." />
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
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-5">
            <span className="font-semibold text-slate-800 dark:text-slate-100">{selected.name}</span> tashkilotini nofaol qilasizmi?
          </p>
          <div className="flex gap-3">
            <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
            <button onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}
              className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg text-white transition-colors">
              {deleteMut.isPending ? '...' : "O'chirish"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string }) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400" />
    </div>
  )
}
