import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { PagedResult, User } from '../types'
import Modal from '../components/Modal'
import { usePermission } from '../hooks/usePermission'
import {
  Building2, Activity, WifiOff, Phone, MapPin, User2,
  Mail, ArrowLeft, Pencil, ChevronRight, CheckCircle2, ShieldCheck, Users,
} from 'lucide-react'

interface OrgDetail {
  id: number
  name: string
  fullName: string | null
  address: string | null
  phone: string | null
  responsible: string | null
  latitude: number | null
  longitude: number | null
  isActive: boolean
  employeesCount: number
  type: { id: number; name: string; icon: string | null; color: string | null } | null
  buildings: {
    id: number
    name: string
    floors: number
    totalRooms: number | null
    isActive: boolean
    roomsCount: number
    sensorsCount: number
  }[]
}

const ROLE_LABELS: Record<string, string> = {
  developer: 'Dasturchi',
  superadmin: 'Super Admin',
  admin: 'Admin',
  operator: 'Operator',
  viewer: 'Kuzatuvchi',
  orgresponsible: "Mas'ul shaxs",
}
const ROLE_COLORS: Record<string, string> = {
  developer: 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300',
  superadmin: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
  admin: 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300',
  operator: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  viewer: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  orgresponsible: 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300',
}

const emptyForm = { typeId: 1, name: '', fullName: '', address: '', phone: '', responsible: '' }

export default function OrganizationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const orgId = Number(id)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { canCreate } = usePermission()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState<string | null>(null)

  const { data: org, isLoading } = useQuery<OrgDetail>({
    queryKey: ['org-detail', orgId],
    queryFn: () => api.get<OrgDetail>(`/organizations/${orgId}`).then(r => r.data),
    enabled: !!orgId,
  })

  const { data: typesData = [] } = useQuery({
    queryKey: ['org-types'],
    queryFn: () => api.get<{ id: number; name: string }[]>('/organizations/types').then(r => r.data),
    enabled: modal,
  })

  const { data: responsibleData } = useQuery<PagedResult<User>>({
    queryKey: ['org-responsible', orgId],
    queryFn: () =>
      api.get<PagedResult<User>>('/users', { params: { orgId, role: 'orgresponsible', pageSize: 5 } })
        .then(r => r.data),
    enabled: !!orgId,
  })
  const responsibles = responsibleData?.items ?? []

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/organizations/${orgId}`, d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org-detail', orgId] })
      qc.invalidateQueries({ queryKey: ['organizations'] })
      setModal(false)
      setError(null)
    },
    onError: () => setError('Tahrirlashda xatolik yuz berdi'),
  })

  function openEdit() {
    if (!org) return
    setForm({
      typeId: org.type?.id ?? 1,
      name: org.name,
      fullName: org.fullName ?? '',
      address: org.address ?? '',
      phone: org.phone ?? '',
      responsible: org.responsible ?? '',
    })
    setModal(true)
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'typeId' ? Number(e.target.value) : e.target.value }))

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="bg-white/85 dark:bg-slate-800/85 rounded-2xl h-40 animate-pulse border border-white/70 dark:border-slate-600/50" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white/85 dark:bg-slate-800/85 rounded-2xl h-24 animate-pulse border border-white/70 dark:border-slate-600/50" />
          ))}
        </div>
      </div>
    )
  }

  if (!org) {
    return (
      <div className="p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-5 text-red-700 dark:text-red-400">
          Tashkilot topilmadi.
        </div>
      </div>
    )
  }

  const totalSensors = org.buildings.reduce((s, b) => s + b.sensorsCount, 0)
  const typeIcon = org.type?.icon === 'school' ? '🏫' : org.type?.icon === 'baby' ? '🧒' : org.type?.icon === 'tree' ? '🌳' : '🏛️'

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500 mb-5">
        <Link to="/organizations" className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors flex items-center gap-1">
          <ArrowLeft size={14} /> Tashkilotlar
        </Link>
        <span>/</span>
        <span className="text-slate-700 dark:text-slate-200">{org.name}</span>
      </div>

      {/* Header card */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl p-6 mb-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
              style={{ background: org.type?.color ? `${org.type.color}22` : '#1e3a5f22' }}>
              {typeIcon}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">{org.name}</h1>
                {org.type && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                    {org.type.name}
                  </span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  org.isActive
                    ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}>
                  {org.isActive ? 'Aktiv' : 'Nofaol'}
                </span>
              </div>
              {org.fullName && <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{org.fullName}</p>}
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-500 dark:text-slate-400">
                {org.address && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={14} className="text-slate-400 dark:text-slate-500" />{org.address}
                  </span>
                )}
                {org.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone size={14} className="text-slate-400 dark:text-slate-500" />{org.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
          {canCreate && (
            <button onClick={openEdit}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-700 dark:text-slate-300 transition-colors flex-shrink-0">
              <Pencil size={14} /> Tahrirlash
            </button>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
        <StatCard icon={Building2} label="Binolar" value={org.buildings.length}
          color="text-blue-600 dark:text-blue-400" bg="bg-blue-50 dark:bg-blue-900/20" border="border-blue-100 dark:border-blue-900/50" />
        <StatCard icon={Activity} label="Xonalar" value={org.buildings.reduce((s, b) => s + b.roomsCount, 0)}
          color="text-indigo-600 dark:text-indigo-400" bg="bg-indigo-50 dark:bg-indigo-900/20" border="border-indigo-100 dark:border-indigo-900/50" />
        <StatCard icon={CheckCircle2} label="Sensorlar" value={totalSensors}
          color="text-green-600 dark:text-green-400" bg="bg-green-50 dark:bg-green-900/20" border="border-green-100 dark:border-green-900/50" />
        <StatCard icon={ShieldCheck} label="Mas'ullar" value={responsibles.length}
          color="text-purple-600 dark:text-purple-400" bg="bg-purple-50 dark:bg-purple-900/20" border="border-purple-100 dark:border-purple-900/50" />
        <StatCard icon={Users} label="Xodimlar" value={org.employeesCount}
          color="text-amber-600 dark:text-amber-400" bg="bg-amber-50 dark:bg-amber-900/20" border="border-amber-100 dark:border-amber-900/50"
          onClick={() => navigate(`/employees?orgId=${org.id}&orgName=${encodeURIComponent(org.name)}`)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Employees quick-access */}
        <div className="lg:col-span-3 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-5 py-4 shadow-sm flex items-center justify-between">
          <h2 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Users size={16} className="text-amber-500" /> Xodimlar — {org.employeesCount} ta
          </h2>
          <button
            onClick={() => navigate(`/employees?orgId=${org.id}&orgName=${encodeURIComponent(org.name)}`)}
            className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 transition-colors">
            Xodimlarni boshqarish (qo'shish / Excel import) <ChevronRight size={13} />
          </button>
        </div>

        {/* Buildings table */}
        <div className="lg:col-span-2 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-white/60 dark:border-slate-600/40 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Building2 size={16} className="text-blue-500" /> Binolar
            </h2>
            <button
              onClick={() => navigate(`/buildings?orgId=${org.id}&orgName=${encodeURIComponent(org.name)}`)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 transition-colors">
              Barchasi <ChevronRight size={13} />
            </button>
          </div>
          {org.buildings.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">Hali bino yo'q</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-700">
                  <th className="text-left text-xs text-slate-500 dark:text-slate-400 px-5 py-2.5 font-medium">Nomi</th>
                  <th className="text-center text-xs text-slate-500 dark:text-slate-400 px-3 py-2.5 font-medium">Qavat</th>
                  <th className="text-center text-xs text-slate-500 dark:text-slate-400 px-3 py-2.5 font-medium">Xona</th>
                  <th className="text-center text-xs text-slate-500 dark:text-slate-400 px-3 py-2.5 font-medium">Sensor</th>
                  <th className="text-right text-xs text-slate-500 dark:text-slate-400 px-5 py-2.5 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-700/50">
                {org.buildings.map(b => (
                  <tr key={b.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                    onClick={() => navigate(`/rooms?buildingId=${b.id}&buildingName=${encodeURIComponent(b.name)}&orgName=${encodeURIComponent(org.name)}`)}>
                    <td className="px-5 py-3">
                      <p className="text-sm text-slate-800 dark:text-slate-100 font-medium">{b.name}</p>
                      <span className={`text-xs ${b.isActive ? 'text-green-600 dark:text-green-500' : 'text-slate-400 dark:text-slate-500'}`}>
                        {b.isActive ? 'Aktiv' : 'Nofaol'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-sm text-slate-600 dark:text-slate-300">{b.floors}</td>
                    <td className="px-3 py-3 text-center text-sm text-slate-600 dark:text-slate-300">{b.roomsCount}</td>
                    <td className="px-3 py-3 text-center text-sm text-slate-600 dark:text-slate-300">{b.sensorsCount}</td>
                    <td className="px-5 py-3 text-right">
                      <ChevronRight size={14} className="text-slate-400 dark:text-slate-500 ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Responsible persons */}
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-white/60 dark:border-slate-600/40">
            <h2 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <User2 size={16} className="text-purple-500" /> Mas'ul shaxslar
            </h2>
          </div>
          {responsibles.length === 0 ? (
            <div className="px-5 py-4">
              {org.responsible ? (
                <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-700/40 rounded-lg">
                  <div className="w-9 h-9 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center flex-shrink-0">
                    <User2 size={16} className="text-purple-600 dark:text-purple-300" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{org.responsible}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Mas'ul shaxs</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400 py-6 text-center">Mas'ul shaxs biriktirilmagan</p>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
              {responsibles.map(u => (
                <div key={u.id} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center flex-shrink-0">
                      <User2 size={16} className="text-purple-600 dark:text-purple-300" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{u.name}</p>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full mt-0.5 inline-block ${ROLE_COLORS[u.role] ?? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        {ROLE_LABELS[u.role] ?? u.role}
                      </span>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Mail size={11} className="text-slate-400 dark:text-slate-500 flex-shrink-0" />
                          <span className="truncate">{u.email}</span>
                        </div>
                        {u.isActive ? (
                          <span className="text-xs text-green-600 dark:text-green-500 flex items-center gap-1">
                            <CheckCircle2 size={10} /> Faol
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
                            <WifiOff size={10} /> Nofaol
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit modal */}
      {modal && (
        <Modal title="Tashkilotni tahrirlash" onClose={() => setModal(false)}>
          <div className="space-y-3">
            {error && (
              <div className="px-3 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 text-xs">
                {error}
              </div>
            )}
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Turi</label>
              <select value={form.typeId} onChange={f('typeId')}
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                {typesData.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <Field label="Qisqa nomi *" value={form.name} onChange={f('name')} placeholder="1-maktab" />
            <Field label="To'liq nomi" value={form.fullName} onChange={f('fullName')} />
            <Field label="Manzil" value={form.address} onChange={f('address')} />
            <Field label="Telefon" value={form.phone} onChange={f('phone')} placeholder="+998 XX XXX XX XX" />
            <Field label="Mas'ul shaxs (FIO)" value={form.responsible} onChange={f('responsible')} />
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(false)}
                className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-700 dark:text-slate-300 transition-colors">
                Bekor
              </button>
              <button onClick={() => editMut.mutate(form)} disabled={!form.name || editMut.isPending}
                className="flex-1 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white transition-colors">
                {editMut.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color, bg, border, onClick }: {
  icon: React.ElementType; label: string; value: number; color: string; bg: string; border: string
  onClick?: () => void
}) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`${bg} border ${border} rounded-xl p-4 shadow-sm text-left w-full ${onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}>
      <Icon size={18} className={color} />
      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-2">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
    </Tag>
  )
}

function Field({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string
}) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400" />
    </div>
  )
}
