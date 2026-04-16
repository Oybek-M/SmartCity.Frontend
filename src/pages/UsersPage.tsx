import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { User, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { useAuthStore } from '../store/auth'
import { Plus, Pencil, Trash2, Key, ToggleLeft } from 'lucide-react'

const emptyForm = { name: '', email: '', role: 'viewer', orgId: 0, password: '' }

export default function UsersPage() {
  const qc = useQueryClient()
  const { isGlobalAdmin, isAdminUp, canDelete } = usePermission()
  const { user: me } = useAuthStore()
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | 'password' | null>(null)
  const [selected, setSelected] = useState<User | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [pwdForm, setPwdForm] = useState({ password: '' })
  const [error, setError] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['users', page],
    queryFn: () => api.get<PagedResult<User>>('/users', { params: { page, pageSize: 20 } }).then(r => r.data),
  })
  const users: User[] = data?.items ?? []

  const { data: orgs = [] } = useQuery({
    queryKey: ['organizations-lookup'],
    queryFn: () => api.get<Array<{ id: number; name: string }>>('/organizations/lookup').then(r => r.data),
    enabled: isGlobalAdmin,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['users'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/users', { ...d, orgId: d.orgId || null }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Foydalanuvchi yaratishda xatolik"),
  })
  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/users/${selected!.id}`, { name: d.name, email: d.email, role: d.role, orgId: d.orgId || null }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Tahrirlashda xatolik"),
  })
  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/users/${selected!.id}`),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("O'chirishda xatolik"),
  })
  const pwdMut = useMutation({
    mutationFn: (p: string) => api.post(`/users/${selected!.id}/set-password`, { password: p }),
    onSuccess: () => { setModal(null); setError(null) },
    onError: () => setError("Parol o'zgartirishda xatolik"),
  })
  const toggleMut = useMutation({
    mutationFn: (id: number) => api.patch(`/users/${id}/toggle-active`),
    onSuccess: () => invalidate(),
  })

  const roleLabels: Record<string, string> = {
    developer: 'Developer', superadmin: 'SuperAdmin', admin: 'Admin',
    operator: 'Operator', viewer: 'Viewer', orgresponsible: "Mas'ul",
  }
  const roleColors: Record<string, string> = {
    developer: 'bg-purple-900/50 text-purple-400',
    superadmin: 'bg-red-900/50 text-red-400',
    admin: 'bg-blue-900/50 text-blue-400',
    operator: 'bg-green-900/50 text-green-400',
    viewer: 'bg-gray-700 text-gray-400',
    orgresponsible: 'bg-yellow-900/50 text-yellow-400',
  }

  function openCreate() { setForm(emptyForm); setModal('create') }
  function openEdit(u: User) {
    setSelected(u)
    setForm({ name: u.name, email: u.email, role: u.role, orgId: u.orgId ?? 0, password: '' })
    setModal('edit')
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'orgId' ? Number(e.target.value) : e.target.value }))

  const isBusy = createMut.isPending || editMut.isPending

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Foydalanuvchilar</h1>
          <p className="text-gray-400 text-sm mt-1">{data?.totalCount ?? 0} ta foydalanuvchi</p>
        </div>
        {isAdminUp && (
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
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="bg-gray-800 rounded-xl h-16 animate-pulse border border-gray-700" />)}</div>
      ) : users.length === 0 ? (
        <div className="text-center py-20 text-gray-500">Hali foydalanuvchi yo'q</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-700">
                <th className="text-left py-3 px-4">Ism</th>
                <th className="text-left py-3 px-4">Email</th>
                <th className="text-left py-3 px-4">Rol</th>
                <th className="text-left py-3 px-4">Status</th>
                {isAdminUp && <th className="text-left py-3 px-4">Amallar</th>}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="py-3 px-4 text-white">{u.name}</td>
                  <td className="py-3 px-4 text-gray-400">{u.email}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${roleColors[u.role] ?? 'bg-gray-700 text-gray-400'}`}>
                      {roleLabels[u.role] ?? u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
                      {u.isActive ? 'Aktiv' : 'Nofaol'}
                    </span>
                  </td>
                  {isAdminUp && (
                    <td className="py-3 px-4">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(u)}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">
                          <Pencil size={11} /> Tahrirlash
                        </button>
                        <button onClick={() => { setSelected(u); setPwdForm({ password: '' }); setModal('password') }}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">
                          <Key size={11} /> Parol
                        </button>
                        <button onClick={() => toggleMut.mutate(u.id)}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">
                          <ToggleLeft size={11} /> {u.isActive ? 'Nofaol' : 'Aktiv'}
                        </button>
                        {canDelete && u.id !== me?.id && (
                          <button onClick={() => { setSelected(u); setModal('delete') }}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-red-900/40 hover:bg-red-900/70 rounded-lg text-red-400 transition-colors">
                            <Trash2 size={11} /> O'chirish
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? "Yangi foydalanuvchi" : "Tahrirlash"} onClose={() => setModal(null)}>
          <div className="space-y-3">
            <UField label="Ism *" value={form.name} onChange={f('name')} placeholder="Ism Familiya" />
            <UField label="Email *" value={form.email} onChange={f('email')} placeholder="user@example.com" type="email" />
            {modal === 'create' && <UField label="Parol *" value={form.password} onChange={f('password')} placeholder="••••••••" type="password" />}
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Rol *</label>
              <select value={form.role} onChange={f('role')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                {Object.entries(roleLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            {isGlobalAdmin && (
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Tashkilot</label>
                <select value={form.orgId} onChange={f('orgId')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value={0}>— global —</option>
                  {(orgs as Array<{ id: number; name: string }>).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
              <button onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || !form.email || (modal === 'create' && !form.password) || isBusy}
                className="flex-1 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white transition-colors">
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'password' && selected && (
        <Modal title="Parol o'zgartirish" onClose={() => setModal(null)} size="sm">
          <div className="space-y-3">
            <UField label="Yangi parol *" value={pwdForm.password} onChange={e => setPwdForm({ password: e.target.value })} placeholder="••••••••" type="password" />
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
              <button onClick={() => pwdMut.mutate(pwdForm.password)} disabled={!pwdForm.password || pwdMut.isPending}
                className="flex-1 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white transition-colors">
                {pwdMut.isPending ? '...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-gray-300 text-sm mb-5"><span className="font-semibold text-white">{selected.name}</span> ni o'chirasizmi?</p>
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

function UField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
    </div>
  )
}
