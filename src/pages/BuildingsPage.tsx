import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Building, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Layers, Plus, Pencil, Trash2, DoorOpen, Activity } from 'lucide-react'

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

  const { data, isLoading } = useQuery({
    queryKey: ['buildings', orgId, page],
    queryFn: () => api.get<PagedResult<Building>>('/buildings', { params: { page, pageSize: 20, activeOnly: true, ...(orgId ? { orgId } : {}) } }).then(r => r.data),
  })
  const buildings = data?.items ?? []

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
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <Link to="/organizations" className="hover:text-white transition-colors">Tashkilotlar</Link>
        {orgName && <><span>/</span><span className="text-white">{orgName}</span></>}
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Binolar</h1>
          <p className="text-gray-400 text-sm mt-1">{data?.totalCount ?? 0} ta bino</p>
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
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-gray-800 rounded-xl h-40 animate-pulse border border-gray-700" />)}
        </div>
      ) : buildings.length === 0 ? (
        <div className="text-center py-20 text-gray-500">Hali bino yo'q</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {buildings.map(b => (
            <div key={b.id} className="bg-gray-800 rounded-xl border border-gray-700 hover:border-blue-600 transition-colors">
              <div className="p-5 cursor-pointer" onClick={() => navigate(`/rooms?buildingId=${b.id}&buildingName=${encodeURIComponent(b.name)}${orgName ? `&orgName=${encodeURIComponent(orgName)}` : ''}`)}>
                <div className="flex items-start gap-3 mb-3">
                  <div className="p-2 bg-blue-900/40 rounded-lg flex-shrink-0">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-blue-400">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{b.name}</p>
                    <p className="text-xs text-gray-400 truncate">{b.organization?.name}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${b.isActive ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
                    {b.isActive ? 'Aktiv' : 'Nofaol'}
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Layers size={12} /> {b.floors} qavat</span>
                  <span className="flex items-center gap-1"><DoorOpen size={12} /> {b.roomsCount} xona</span>
                  <span className="flex items-center gap-1"><Activity size={12} /> {b.activeSensors}/{b.totalSensors}</span>
                </div>
              </div>
              {(canCreate || canDelete) && (
                <div className="px-5 pb-4 flex gap-2">
                  {canCreate && (
                    <button onClick={e => { e.stopPropagation(); openEdit(b) }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">
                      <Pencil size={12} /> Tahrirlash
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={e => { e.stopPropagation(); setSelected(b); setModal('delete') }}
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
        <Modal title={modal === 'create' ? "Yangi bino" : "Binoni tahrirlash"} onClose={() => setModal(null)}>
          <div className="space-y-3">
            {modal === 'create' && !orgId && (
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Tashkilot *</label>
                <select value={form.orgId} onChange={f('orgId')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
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
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
              <button onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || (modal === 'create' && !orgId && !form.orgId) || isBusy}
                className="flex-1 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white transition-colors">
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-gray-300 text-sm mb-5"><span className="font-semibold text-white">{selected.name}</span> binoni nofaol qilasizmi?</p>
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

function BField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
    </div>
  )
}
