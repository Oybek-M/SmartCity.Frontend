import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { Organization, OrgType, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Building2, Plus, Pencil, Trash2, Activity, CheckCircle } from 'lucide-react'

const empty = { typeId: 1, name: '', fullName: '', address: '', phone: '', responsible: '' }

export default function OrganizationsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { canCreate, canDelete } = usePermission()
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<Organization | null>(null)
  const [form, setForm] = useState(empty)

  const [error, setError] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['organizations', page],
    queryFn: () => api.get<PagedResult<Organization>>('/organizations', { params: { page, pageSize: 20, activeOnly: true } }).then(r => r.data),
  })
  const orgs = data?.items ?? []

  const { data: types = [] } = useQuery({
    queryKey: ['org-types'],
    queryFn: () => api.get<OrgType[]>('/organizations/types').then(r => r.data),
  })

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
    setForm({ typeId: o.type?.id ?? 1, name: o.name, fullName: o.fullName ?? '', address: o.address ?? '', phone: o.phone ?? '', responsible: o.responsible ?? '' })
    setModal('edit')
  }
  function openDelete(o: Organization) { setSelected(o); setModal('delete') }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'typeId' ? Number(e.target.value) : e.target.value }))

  const isBusy = createMut.isPending || editMut.isPending

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Tashkilotlar</h1>
          <p className="text-gray-400 text-sm mt-1">{data?.totalCount ?? 0} ta tashkilot</p>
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
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="bg-gray-800 rounded-xl h-44 animate-pulse border border-gray-700" />)}
        </div>
      ) : orgs.length === 0 ? (
        <div className="text-center py-20 text-gray-500">Hali tashkilot yo'q</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orgs.map(o => (
            <div key={o.id} className="bg-gray-800 rounded-xl border border-gray-700 hover:border-blue-600 transition-colors">
              {/* Header */}
              <div
                className="p-5 cursor-pointer"
                onClick={() => navigate(`/organizations/${o.id}`)}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 text-lg"
                    style={{ background: o.type?.color ? `${o.type.color}22` : '#1e3a5f' }}>
                    {o.type?.icon === 'school' ? '🏫' : o.type?.icon === 'baby' ? '🧒' : '🏛️'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{o.name}</p>
                    {o.fullName && <p className="text-xs text-gray-400 truncate">{o.fullName}</p>}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${o.isActive ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
                    {o.isActive ? 'Aktiv' : 'Nofaol'}
                  </span>
                </div>
                {o.address && <p className="text-xs text-gray-400 mb-3 truncate">📍 {o.address}</p>}
                <div className="flex gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Building2 size={12} /> {o.buildingsCount} bino</span>
                  <span className="flex items-center gap-1"><Activity size={12} /> {o.totalSensors} sensor</span>
                  <span className="flex items-center gap-1"><CheckCircle size={12} className="text-green-500" /> {o.activeSensors} online</span>
                </div>
              </div>
              {/* Actions */}
              {(canCreate || canDelete) && (
                <div className="px-5 pb-4 flex gap-2">
                  {canCreate && (
                    <button onClick={e => { e.stopPropagation(); openEdit(o) }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">
                      <Pencil size={12} /> Tahrirlash
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={e => { e.stopPropagation(); openDelete(o) }}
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

      {/* Create / Edit modal */}
      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? "Yangi tashkilot" : "Tashkilotni tahrirlash"} onClose={() => setModal(null)}>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Turi *</label>
              <select value={form.typeId} onChange={f('typeId')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <Field label="Qisqa nomi *" value={form.name} onChange={f('name')} placeholder="1-maktab" />
            <Field label="To'liq nomi" value={form.fullName} onChange={f('fullName')} placeholder="Andijon 1-umumiy..." />
            <Field label="Manzil" value={form.address} onChange={f('address')} placeholder="Andijon sh., ..." />
            <Field label="Telefon" value={form.phone} onChange={f('phone')} placeholder="+998 XX XXX XX XX" />
            <Field label="Mas'ul shaxs" value={form.responsible} onChange={f('responsible')} placeholder="F.I.O." />
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
              <button
                onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || isBusy}
                className="flex-1 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white transition-colors">
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete confirm */}
      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-gray-300 text-sm mb-5">
            <span className="font-semibold text-white">{selected.name}</span> tashkilotini nofaol qilasizmi?
          </p>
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

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string }) {
  return (
    <div>
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
    </div>
  )
}
