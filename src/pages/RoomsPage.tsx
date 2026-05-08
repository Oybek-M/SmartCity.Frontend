import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Room, Building, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Layers, Plus, Pencil, Trash2, Activity, Search, ArrowUpDown, X } from 'lucide-react'

const SORT_OPTIONS = [
  { value: 'name_asc',     label: 'Nom: A → Z' },
  { value: 'name_desc',    label: 'Nom: Z → A' },
  { value: 'floor_asc',    label: 'Qavat: 1 → ...' },
  { value: 'floor_desc',   label: 'Qavat: ... → 1' },
  { value: 'sensors_desc', label: 'Sensor: ko\'p → kam' },
]

const ROOM_TYPES = [
  { value: '',           label: 'Barcha turlar' },
  { value: 'classroom',  label: 'Sinf xonasi' },
  { value: 'office',     label: 'Idora' },
  { value: 'lab',        label: 'Laboratoriya' },
  { value: 'gym',        label: 'Sporzal' },
  { value: 'library',    label: 'Kutubxona' },
  { value: 'other',      label: 'Boshqa' },
]

const inputCls = 'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

const empty = { buildingId: 0, name: '', floor: 1, roomNumber: '', roomType: 'classroom', capacity: '', areaM2: '' }

export default function RoomsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const buildingId = params.get('buildingId') ? Number(params.get('buildingId')) : undefined
  const buildingName = params.get('buildingName') ?? undefined
  const orgName = params.get('orgName') ?? undefined
  const { canCreate, canDelete } = usePermission()

  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<Room | null>(null)
  const [form, setForm] = useState({ ...empty, buildingId: buildingId ?? 0 })
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [roomTypeFilter, setRoomTypeFilter] = useState('')
  const [sortBy, setSortBy] = useState('name_asc')

  const { data, isLoading } = useQuery({
    queryKey: ['rooms', buildingId, page],
    queryFn: () => api.get<PagedResult<Room>>('/rooms', { params: { page, pageSize: 50, activeOnly: true, ...(buildingId ? { buildingId } : {}) } }).then(r => r.data),
  })
  const allRooms = data?.items ?? []
  const totalCount = data?.totalCount ?? 0

  const rooms = useMemo(() => {
    let list = [...allRooms]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(r =>
        r.name.toLowerCase().includes(q) ||
        (r.roomNumber ?? '').toLowerCase().includes(q) ||
        (r.building?.name ?? '').toLowerCase().includes(q)
      )
    }
    if (roomTypeFilter) list = list.filter(r => r.roomType === roomTypeFilter)
    switch (sortBy) {
      case 'name_desc':    list.sort((a, b) => b.name.localeCompare(a.name)); break
      case 'floor_asc':    list.sort((a, b) => (a.floor ?? 0) - (b.floor ?? 0)); break
      case 'floor_desc':   list.sort((a, b) => (b.floor ?? 0) - (a.floor ?? 0)); break
      case 'sensors_desc': list.sort((a, b) => (b.sensorsCount ?? 0) - (a.sensorsCount ?? 0)); break
      default:             list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [allRooms, search, roomTypeFilter, sortBy])

  const hasFilter = search !== '' || roomTypeFilter !== '' || sortBy !== 'name_asc'

  const { data: buildingsData } = useQuery({
    queryKey: ['buildings-lookup'],
    queryFn: () => api.get<PagedResult<Building>>('/buildings').then(r => r.data?.items ?? []),
    enabled: !buildingId,
  })
  const buildings: Building[] = buildingsData ?? []

  const invalidate = () => qc.invalidateQueries({ queryKey: ['rooms'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/rooms', { buildingId: Number(d.buildingId), name: d.name, floor: Number(d.floor), roomNumber: d.roomNumber || null, roomType: d.roomType, capacity: d.capacity ? Number(d.capacity) : null, areaM2: d.areaM2 ? Number(d.areaM2) : null }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Xona yaratishda xatolik yuz berdi"),
  })

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/rooms/${selected!.id}`, { name: d.name, floor: Number(d.floor), roomNumber: d.roomNumber || null, roomType: d.roomType, capacity: d.capacity ? Number(d.capacity) : null, areaM2: d.areaM2 ? Number(d.areaM2) : null }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Xonani tahrirlashda xatolik yuz berdi"),
  })

  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/rooms/${selected!.id}`),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("O'chirishda xatolik yuz berdi. Ruxsat yo'q yoki server xatosi."),
  })

  function openCreate() { setForm({ ...empty, buildingId: buildingId ?? 0 }); setModal('create') }
  function openEdit(r: Room) {
    setSelected(r)
    setForm({ buildingId: r.buildingId, name: r.name, floor: r.floor, roomNumber: r.roomNumber ?? '', roomType: r.roomType ?? 'classroom', capacity: r.capacity?.toString() ?? '', areaM2: r.areaM2?.toString() ?? '' })
    setModal('edit')
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'buildingId' ? Number(e.target.value) : e.target.value }))

  const isBusy = createMut.isPending || editMut.isPending

  const roomTypeLabel: Record<string, string> = { classroom: 'Sinf xonasi', office: 'Idora', lab: 'Laboratoriya', gym: 'Sporzal', library: 'Kutubxona', other: 'Boshqa' }

  return (
    <div className="p-6">
      <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500 mb-4">
        <Link to="/organizations" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Tashkilotlar</Link>
        {orgName && (
          <>
            <span>/</span>
            <Link to={`/buildings?orgName=${encodeURIComponent(orgName)}`} className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">{orgName}</Link>
          </>
        )}
        {buildingName && <><span>/</span><span className="text-slate-700 dark:text-slate-200">{buildingName}</span></>}
      </div>

      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Xonalar</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {hasFilter ? `${rooms.length} / ${totalCount} ta xona` : `${totalCount} ta xona`}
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
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Xona nomini qidirish..."
              className={`${inputCls} w-full pl-9 ${search ? 'pr-8' : 'pr-3'}`}
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                <X size={13} />
              </button>
            )}
          </div>
          <select value={roomTypeFilter} onChange={e => setRoomTypeFilter(e.target.value)} className={inputCls}>
            {ROOM_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <ArrowUpDown size={14} className="text-slate-400" />
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className={inputCls}>
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setRoomTypeFilter(''); setSortBy('name_asc') }}
              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 transition-colors"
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
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-36 animate-pulse border border-white/70 dark:border-slate-600/50" />)}
        </div>
      ) : rooms.length === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">Hali xona yo'q</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rooms.map(r => (
            <div key={r.id} className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-[0_4px_24px_rgba(30,58,95,0.08)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.3)] hover:shadow-[0_8px_32px_rgba(30,58,95,0.12)] hover:-translate-y-0.5 transition-all duration-200">
              <div className="p-5 cursor-pointer" onClick={() => {
                const url = `/sensors?roomId=${r.id}&roomName=${encodeURIComponent(r.name)}${buildingName ? `&buildingName=${encodeURIComponent(buildingName)}` : ''}${orgName ? `&orgName=${encodeURIComponent(orgName)}` : ''}`
                navigate(url)
              }}>
                <div className="flex items-start gap-3 mb-3">
                  <div className="p-2 bg-indigo-50/80 dark:bg-indigo-900/20 rounded-lg flex-shrink-0">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-indigo-600">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{r.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{r.building?.name}</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    {r.roomNumber ?? `#${r.id}`}
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1"><Layers size={12} /> {r.floor}-qavat</span>
                  {r.areaM2 && <span>{r.areaM2} m²</span>}
                  <span className="flex items-center gap-1"><Activity size={12} /> {r.activeSensors}/{r.sensorsCount}</span>
                  {r.roomType && <span className="text-slate-400 dark:text-slate-500">{roomTypeLabel[r.roomType] ?? r.roomType}</span>}
                </div>
              </div>
              {(canCreate || canDelete) && (
                <div className="px-5 pb-4 flex gap-2 border-t border-white/60 dark:border-slate-700/60 pt-3">
                  {canCreate && (
                    <button onClick={e => { e.stopPropagation(); openEdit(r) }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                      <Pencil size={12} /> Tahrirlash
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={e => { e.stopPropagation(); setSelected(r); setModal('delete') }}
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
        <Modal title={modal === 'create' ? "Yangi xona" : "Xonani tahrirlash"} onClose={() => setModal(null)}>
          <div className="space-y-3">
            {modal === 'create' && !buildingId && (
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Bino *</label>
                <select value={form.buildingId} onChange={f('buildingId')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                  <option value={0}>— tanlang —</option>
                  {buildings.map(b => <option key={b.id} value={b.id}>{b.organization?.name ? `${b.organization.name} — ` : ''}{b.name}</option>)}
                </select>
              </div>
            )}
            <RField label="Xona nomi *" value={form.name} onChange={f('name')} placeholder="1-sinf xonasi" />
            <RField label="Qavat *" value={String(form.floor)} onChange={f('floor')} placeholder="1" type="number" />
            <RField label="Xona raqami" value={form.roomNumber} onChange={f('roomNumber')} placeholder="101" />
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Xona turi</label>
              <select value={form.roomType} onChange={f('roomType')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                <option value="classroom">Sinf xonasi</option>
                <option value="office">Idora</option>
                <option value="lab">Laboratoriya</option>
                <option value="gym">Sporzal</option>
                <option value="library">Kutubxona</option>
                <option value="other">Boshqa</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <RField label="Sig'imi (kishi)" value={form.capacity} onChange={f('capacity')} placeholder="30" type="number" />
              <RField label="Maydoni (m²)" value={form.areaM2} onChange={f('areaM2')} placeholder="48" type="number" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || (modal === 'create' && !buildingId && !form.buildingId) || isBusy}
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
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-5"><span className="font-semibold text-slate-800 dark:text-slate-100">{selected.name}</span> xonani nofaol qilasizmi?</p>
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

function RField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400" />
    </div>
  )
}
