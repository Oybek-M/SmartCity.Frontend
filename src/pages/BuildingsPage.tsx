import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Building, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Layers, Plus, Pencil, Trash2, DoorOpen, Activity, Search, ArrowUpDown, X } from 'lucide-react'

const SORT_OPTIONS = [
  { value: 'name_asc',     label: 'Nom: A → Z' },
  { value: 'name_desc',    label: 'Nom: Z → A' },
  { value: 'floors_desc',  label: 'Qavat: ko\'p → kam' },
  { value: 'floors_asc',   label: 'Qavat: kam → ko\'p' },
  { value: 'sensors_desc', label: 'Sensor: ko\'p → kam' },
  { value: 'rooms_desc',   label: 'Xona: ko\'p → kam' },
]

const inputCls = 'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

const empty = { orgId: 0, name: '', floors: 1, totalRooms: '', yearBuilt: '' }

export default function BuildingsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const orgId = params.get('orgId') ? Number(params.get('orgId')) : undefined
  const orgName = params.get('orgName') ?? undefined
  const { canCreate, canDelete } = usePermission()

  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<Building | null>(null)
  const [form, setForm] = useState({ ...empty, orgId: orgId ?? 0 })
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('name_asc')

  const { data, isLoading } = useQuery({
    queryKey: ['buildings', orgId, page],
    queryFn: () => api.get<PagedResult<Building>>('/buildings', { params: { page, pageSize: 50, activeOnly: true, ...(orgId ? { orgId } : {}) } }).then(r => r.data),
  })
  const allBuildings = data?.items ?? []
  const totalCount = data?.totalCount ?? 0

  const buildings = useMemo(() => {
    let list = [...allBuildings]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(b => b.name.toLowerCase().includes(q) || (b.organization?.name ?? '').toLowerCase().includes(q))
    }
    switch (sortBy) {
      case 'name_desc':    list.sort((a, b) => b.name.localeCompare(a.name)); break
      case 'floors_desc':  list.sort((a, b) => (b.floors ?? 0) - (a.floors ?? 0)); break
      case 'floors_asc':   list.sort((a, b) => (a.floors ?? 0) - (b.floors ?? 0)); break
      case 'sensors_desc': list.sort((a, b) => (b.totalSensors ?? 0) - (a.totalSensors ?? 0)); break
      case 'rooms_desc':   list.sort((a, b) => (b.roomsCount ?? 0) - (a.roomsCount ?? 0)); break
      default:             list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [allBuildings, search, sortBy])

  const hasFilter = search !== '' || sortBy !== 'name_asc'

  const { data: orgsData } = useQuery({
    queryKey: ['organizations-lookup'],
    queryFn: () => api.get<Array<{ id: number; name: string }>>('/organizations/lookup').then(r => r.data),
    enabled: !orgId,
  })
  const orgs: Array<{ id: number; name: string }> = orgsData ?? []

  const invalidate = () => qc.invalidateQueries({ queryKey: ['buildings'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/buildings', { ...d, floors: Number(d.floors), totalRooms: d.totalRooms ? Number(d.totalRooms) : null, yearBuilt: d.yearBuilt ? Number(d.yearBuilt) : null }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Bino yaratishda xatolik yuz berdi"),
  })

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/buildings/${selected!.id}`, { name: d.name, floors: Number(d.floors), totalRooms: d.totalRooms ? Number(d.totalRooms) : null, yearBuilt: d.yearBuilt ? Number(d.yearBuilt) : null }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Binoni tahrirlashda xatolik yuz berdi"),
  })

  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/buildings/${selected!.id}`),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("O'chirishda xatolik yuz berdi. Ruxsat yo'q yoki server xatosi."),
  })

  function openCreate() { setForm({ ...empty, orgId: orgId ?? 0 }); setModal('create') }
  function openEdit(b: Building) {
    setSelected(b)
    setForm({ orgId: b.orgId, name: b.name, floors: b.floors, totalRooms: b.totalRooms?.toString() ?? '', yearBuilt: b.yearBuilt?.toString() ?? '' })
    setModal('edit')
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'orgId' ? Number(e.target.value) : e.target.value }))

  const isBusy = createMut.isPending || editMut.isPending

  return (
    <div className="p-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500 mb-4">
        <Link to="/organizations" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Tashkilotlar</Link>
        {orgName && <><span>/</span><span className="text-slate-700 dark:text-slate-200">{orgName}</span></>}
      </div>

      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Binolar</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {hasFilter && buildings.length !== totalCount
              ? <><span className="text-blue-600 font-medium">{buildings.length}</span> / {totalCount} ta bino</>
              : <>{totalCount} ta bino</>}
          </p>
        </div>
        {canCreate && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
            <Plus size={16} /> Qo'shish
          </button>
        )}
      </div>

      {/* Filter bar */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Bino nomini qidirish..."
              className={`${inputCls} w-full pl-9 ${search ? 'pr-8' : 'pr-3'}`}
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X size={13} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpDown size={14} className="text-slate-400" />
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className={inputCls}>
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setSortBy('name_asc') }}
              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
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
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-40 animate-pulse border border-white/70 dark:border-slate-600/50" />)}
        </div>
      ) : buildings.length === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">Hali bino yo'q</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {buildings.map(b => (
            <div key={b.id} className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-[0_4px_24px_rgba(30,58,95,0.08)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.3)] hover:shadow-[0_8px_32px_rgba(30,58,95,0.12)] hover:-translate-y-0.5 transition-all duration-200">
              <div className="p-5 cursor-pointer" onClick={() => navigate(`/rooms?buildingId=${b.id}&buildingName=${encodeURIComponent(b.name)}${orgName ? `&orgName=${encodeURIComponent(orgName)}` : ''}`)}>
                <div className="flex items-start gap-3 mb-3">
                  <div className="p-2 bg-blue-50/80 dark:bg-blue-900/20 rounded-lg flex-shrink-0">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-blue-600">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{b.name}</p>
                    {b.organization ? (
                      <Link
                        to={`/organizations/${b.orgId}`}
                        onClick={e => e.stopPropagation()}
                        className="text-xs text-blue-500 dark:text-blue-400 hover:underline truncate block"
                      >
                        {b.organization.name}
                      </Link>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">—</p>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${b.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400'}`}>
                    {b.isActive ? 'Aktiv' : 'Nofaol'}
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1"><Layers size={12} /> {b.floors} qavat</span>
                  <span className="flex items-center gap-1"><DoorOpen size={12} /> {b.roomsCount} xona</span>
                  <span className="flex items-center gap-1"><Activity size={12} /> {b.activeSensors}/{b.totalSensors}</span>
                </div>
              </div>
              {(canCreate || canDelete) && (
                <div className="px-5 pb-4 flex gap-2 border-t border-white/60 dark:border-slate-700/60 pt-3">
                  {canCreate && (
                    <button onClick={e => { e.stopPropagation(); openEdit(b) }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                      <Pencil size={12} /> Tahrirlash
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={e => { e.stopPropagation(); setSelected(b); setModal('delete') }}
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
        <Modal title={modal === 'create' ? "Yangi bino" : "Binoni tahrirlash"} onClose={() => setModal(null)}>
          <div className="space-y-3">
            {modal === 'create' && !orgId && (
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tashkilot *</label>
                <select value={form.orgId} onChange={f('orgId')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                  <option value={0}>— tanlang —</option>
                  {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
            )}
            <BField label="Bino nomi *" value={form.name} onChange={f('name')} placeholder="A-blok" />
            <BField label="Qavatlar soni" value={String(form.floors)} onChange={f('floors')} placeholder="3" type="number" />
            <BField label="Xonalar soni" value={form.totalRooms} onChange={f('totalRooms')} placeholder="30" type="number" />
            <BField label="Qurilgan yil" value={form.yearBuilt} onChange={f('yearBuilt')} placeholder="2005" type="number" />
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || (modal === 'create' && !orgId && !form.orgId) || isBusy}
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
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-5"><span className="font-semibold text-slate-800 dark:text-slate-100">{selected.name}</span> binoni nofaol qilasizmi?</p>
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

function BField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400" />
    </div>
  )
}
