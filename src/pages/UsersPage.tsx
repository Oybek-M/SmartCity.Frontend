import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { User, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { useAuthStore } from '../store/auth'
import { Plus, Pencil, Trash2, Key, ToggleLeft, Search, X } from 'lucide-react'

const emptyForm = { name: '', email: '', role: 'viewer', orgId: 0, password: '', canViewAttenxPii: false }

export default function UsersPage() {
  const qc = useQueryClient()
  const { isGlobalAdmin, isAdminUp, canDelete } = usePermission()
  const { user: me } = useAuthStore()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | 'password' | null>(null)
  const [selected, setSelected] = useState<User | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [pwdForm, setPwdForm] = useState({ password: '' })
  const [error, setError] = useState<string | null>(null)

  const resetPage = useCallback(() => setPage(1), [])

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search, roleFilter],
    queryFn: () => api.get<PagedResult<User>>('/users', {
      params: { page, pageSize: 20, search: search || undefined, role: roleFilter || undefined },
    }).then(r => r.data),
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
    mutationFn: (d: typeof form) => api.put(`/users/${selected!.id}`, { name: d.name, email: d.email, role: d.role, orgId: d.orgId || null, canViewAttenxPii: d.canViewAttenxPii }),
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
    developer: 'bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300',
    superadmin: 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400',
    admin: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
    operator: 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400',
    viewer: 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-400',
    orgresponsible: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
  }

  function openCreate() { setForm(emptyForm); setModal('create') }
  function openEdit(u: User) {
    setSelected(u)
    setForm({ name: u.name, email: u.email, role: u.role, orgId: u.orgId ?? 0, password: '', canViewAttenxPii: u.canViewAttenxPii ?? false })
    setModal('edit')
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'orgId' ? Number(e.target.value) : e.target.value }))

  const isBusy = createMut.isPending || editMut.isPending

  return (
    <div className="p-6">
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Foydalanuvchilar</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{data?.totalCount ?? 0} ta foydalanuvchi</p>
          </div>
          {isAdminUp && (
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
              <Plus size={16} /> Qo'shish
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); resetPage() }}
              placeholder="Ism yoki email bo'yicha qidirish..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-slate-700/60 border border-gray-200 dark:border-slate-600/50 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400 dark:focus:border-blue-500 transition-colors"
            />
            {search && (
              <button onClick={() => { setSearch(''); resetPage() }} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X size={14} />
              </button>
            )}
          </div>
          {/* Role filter */}
          <select
            value={roleFilter}
            onChange={e => { setRoleFilter(e.target.value); resetPage() }}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700/60 border border-gray-200 dark:border-slate-600/50 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 dark:focus:border-blue-500 transition-colors"
          >
            <option value="">Barcha rollar</option>
            {Object.entries(roleLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50/80 dark:bg-red-900/20 backdrop-blur-sm border border-red-200/80 dark:border-red-800/60 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 ml-4">✕</button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-16 animate-pulse border border-white/70 dark:border-slate-600/50" />)}</div>
      ) : users.length === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">Hali foydalanuvchi yo'q</div>
      ) : (
        <div className="overflow-x-auto bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-[0_4px_24px_rgba(30,58,95,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-500 dark:text-slate-400 border-b border-white/60 dark:border-slate-700/60 bg-slate-50/80 dark:bg-slate-700/60 backdrop-blur-sm">
                <th className="text-left py-3 px-4 font-medium uppercase text-xs tracking-wide">Ism</th>
                <th className="text-left py-3 px-4 font-medium uppercase text-xs tracking-wide">Email</th>
                <th className="text-left py-3 px-4 font-medium uppercase text-xs tracking-wide">Rol</th>
                <th className="text-left py-3 px-4 font-medium uppercase text-xs tracking-wide">Status</th>
                {isAdminUp && <th className="text-left py-3 px-4 font-medium uppercase text-xs tracking-wide">Amallar</th>}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-100/60 dark:border-slate-700/60 hover:bg-blue-50/50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="py-3 px-4 text-slate-800 dark:text-slate-100 font-medium">{u.name}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{u.email}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${roleColors[u.role] ?? 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-400'}`}>
                      {roleLabels[u.role] ?? u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-400'}`}>
                      {u.isActive ? 'Aktiv' : 'Nofaol'}
                    </span>
                  </td>
                  {isAdminUp && (
                    <td className="py-3 px-4">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(u)}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                          <Pencil size={11} /> Tahrirlash
                        </button>
                        <button onClick={() => { setSelected(u); setPwdForm({ password: '' }); setModal('password') }}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                          <Key size={11} /> Parol
                        </button>
                        <button onClick={() => toggleMut.mutate(u.id)}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                          <ToggleLeft size={11} /> {u.isActive ? 'Nofaol' : 'Aktiv'}
                        </button>
                        {canDelete && u.id !== me?.id && (
                          <button onClick={() => { setSelected(u); setModal('delete') }}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-red-50 dark:bg-red-900/20 hover:bg-red-100 rounded-lg text-red-600 dark:text-red-400 transition-colors">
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
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Rol *</label>
              <select value={form.role} onChange={f('role')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                {Object.entries(roleLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            {isGlobalAdmin && (
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">
                  Tashkilot{form.role === 'orgresponsible' ? ' *' : ''}
                </label>
                <select value={form.orgId} onChange={f('orgId')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                  {form.role !== 'orgresponsible' && <option value={0}>— global —</option>}
                  {form.role === 'orgresponsible' && form.orgId === 0 && <option value={0}>— tanlang —</option>}
                  {(orgs as Array<{ id: number; name: string }>).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                {form.role === 'orgresponsible' && form.orgId === 0 && (
                  <p className="text-xs text-red-500 mt-1">Mas'ul rolida tashkilot tanlash majburiy</p>
                )}
              </div>
            )}
            {isGlobalAdmin && modal === 'edit' && form.role !== 'developer' && (
              <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/40 rounded-lg px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.canViewAttenxPii}
                  onChange={e => setForm(p => ({ ...p, canViewAttenxPii: e.target.checked }))}
                  className="mt-0.5"
                />
                <span>
                  ATTENX o'quvchi shaxsiy ma'lumotlarini (FIO/PINFL/telefon) ko'rishga ruxsat
                  <span className="block text-[11px] opacity-70">Faqat "Maktablar davomat" moduli ichida, runtime'da — hech qachon saqlanmaydi</span>
                </span>
              </label>
            )}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={!form.name || !form.email || (modal === 'create' && !form.password) || (form.role === 'orgresponsible' && !form.orgId) || isBusy}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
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
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button onClick={() => pwdMut.mutate(pwdForm.password)} disabled={!pwdForm.password || pwdMut.isPending}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
                {pwdMut.isPending ? '...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-5"><span className="font-semibold text-slate-800 dark:text-slate-100">{selected.name}</span> ni o'chirasizmi?</p>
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

function UField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400" />
    </div>
  )
}
