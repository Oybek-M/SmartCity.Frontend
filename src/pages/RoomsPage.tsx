import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Room, Building, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Layers, Plus, Pencil, Trash2, Activity } from 'lucide-react'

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

  const { data, isLoading } = useQuery({
    queryKey: ['rooms', buildingId, page],
    queryFn: () => api.get<PagedResult<Room>>('/rooms', { params: { page, pageSize: 20, activeOnly: true, ...(buildingId ? { buildingId } : {}) } }).then(r => r.data),
  })
  const rooms = data?.items ?? []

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
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <Link to="/organizations" className="hover:text-white transition-colors">Tashkilotlar</Link>
        {orgName && (
          <>
            <span>/</span>
            <Link to={`/buildings?orgName=${encodeURIComponent(orgName)}`} className="hover:text-white transition-colors">{orgName}</Link>
          </>
        )}
        {buildingName && <><span>/</span><span className="text-white">{buildingName}</span></>}
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Xonalar</h1>
          <p className="text-gray-400 text-sm mt-1">{data?.totalCount ?? 0} ta xona</p>
        </div>
        {canCreate && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
            <Plus size={16} /> Qo'shish
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-900/40 border border-red-700 rounded-lg text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-white ml-4">✕</button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-gray-800 rounded-xl h-36 animate-pulse border border-gray-700" />)}
        </div>
      ) : rooms.length === 0 ? (
        <div className="text-center py-20 text-gray-500">Hali xona yo'q</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rooms.map(r => (
            <div key={r.id} className="bg-gray-800 rounded-xl border border-gray-700 hover:border-indigo-600 transition-colors">
              <div className="p-5 cursor-pointer" onClick={() => {
                const url = `/sensors?roomId=${r.id}&roomName=${encodeURIComponent(r.name)}${buildingName ? `&buildingName=${encodeURIComponent(buildingName)}` : ''}${orgName ? `&orgName=${encodeURIComponent(orgName)}` : ''}`
                navigate(url)
              }}>
                <div className="flex items-start gap-3 mb-3">
                  <div className="p-2 bg-indigo-900/40 rounded-lg flex-shrink-0">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-indigo-400">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{r.name}</p>
                    <p className="text-xs text-gray-400">{r.building?.name}</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-900/40 text-indigo-400">
                    {r.roomNumber ?? `#${r.id}`}
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Layers size={12} /> {r.floor}-qavat</span>
                  {r.areaM2 && <span>{r.areaM2} m²</span>}
                  <span className="flex items-center gap-1"><Activity size={12} /> {r.activeSensors}/{r.sensorsCount}</span>
                  {r.roomType && <span className="text-gray-500">{roomTypeLabel[r.roomType] ?? r.roomType}</span>}
                </div>
              </div>
              {(canCreate || canDelete) && (
                <div className="px-5 pb-4 flex gap-2">
                  {canCreate && (
                    <button onClick={e => { e.stopPropagation(); openEdit(r) }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">
                      <Pencil size={12} /> Tahrirlash
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={e => { e.stopPropagation(); setSelected(r); setModal('delete') }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-red-900/40 hover:bg-red-900/70 rounded-lg text-red-400 transition-colors">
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
                <label className="text-xs text-gray-400 mb-1 block">Bino *</label>
                <select value={form.buildingId} onChange={f('buildingId')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value={0}>— tanlang —</option>
                  {buildings.map(b => <option key={b.id} value={b.id}>{b.organization?.name ? `${b.organization.name} — ` : ''}{b.name}</option>)}
                </select>
              </div>
            )}
            <RField label="Xona nomi *" value={form.name} onChange={f('name')} placeholder="1-sinf xonasi" />
            <RField label="Qavat *" value={String(form.floor)} onChange={f('floor')} placeholder="1" type="number" />
            <RField label="Xona raqami" value={form.roomNumber} onChange={f('roomNumber')} placeholder="101" />
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Xona turi</label>
              <select value={form.roomType} onChange={f('roomType')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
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
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
              <button onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || (modal === 'create' && !buildingId && !form.buildingId) || isBusy}
                className="flex-1 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white transition-colors">
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-gray-300 text-sm mb-5"><span className="font-semibold text-white">{selected.name}</span> xonani nofaol qilasizmi?</p>
          <div className="flex gap-3">
            <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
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
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
    </div>
  )
}
