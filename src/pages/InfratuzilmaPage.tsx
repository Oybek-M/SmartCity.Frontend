import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { Organization, OrgType, Building, Room, PagedResult } from '../types/index'
import { useThemeStore } from '../store/theme'
import { usePermission } from '../hooks/usePermission'
import Modal from '../components/Modal'
import {
  Building2, Home, DoorOpen, ChevronRight, Search,
  Activity, MapPin, Layers, Users, Wifi, WifiOff,
  ChevronLeft, Hash, Plus, Pencil, Trash2, ArrowUpDown,
} from 'lucide-react'

// ── Theme helpers ─────────────────────────────────────────────────────────────
function useThemeVars() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  return {
    dark,
    card:    dark ? 'bg-slate-800/80 border-slate-700/50' : 'bg-white/80 border-white/70',
    txt:     dark ? 'text-slate-100' : 'text-slate-800',
    sub:     dark ? 'text-slate-400' : 'text-slate-500',
    divider: dark ? 'border-slate-700/50' : 'border-slate-200/80',
    hover:   dark ? 'hover:bg-slate-700/50' : 'hover:bg-slate-50',
  }
}

// ── Select helper (compact, theme-aware) ──────────────────────────────────────
function CompactSelect({ value, onChange, options, dark }: {
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  dark: boolean
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`flex-1 px-2 py-1 text-xs rounded-lg border focus:outline-none focus:border-blue-400 transition-colors ${
        dark
          ? 'bg-slate-700/60 border-slate-600/50 text-slate-200'
          : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

// ── Stat chip ─────────────────────────────────────────────────────────────────
function Chip({ icon: Icon, val, color }: {
  icon: React.ComponentType<{ size?: number }>
  val: string | number
  color: string
}) {
  return (
    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium"
      style={{ background: color + '18', color }}>
      <Icon size={10} />
      {val}
    </span>
  )
}

// ── Org detail card ───────────────────────────────────────────────────────────
function OrgDetail({ org, dark, card, txt, sub, divider }: {
  org: Organization; dark: boolean
  card: string; txt: string; sub: string; divider: string
}) {
  return (
    <div className={`backdrop-blur-md border rounded-2xl p-5 shadow-sm ${card}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center"
          style={{ background: dark ? 'rgba(30,64,175,0.18)' : '#dbeafe' }}>
          <Building2 size={22} style={{ color: '#1e40af' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold text-sm leading-tight ${txt}`}>{org.name}</div>
          {org.fullName && <div className={`text-xs mt-0.5 ${sub}`}>{org.fullName}</div>}
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold
          ${org.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
          {org.isActive ? 'Faol' : 'Nofaol'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-4">
        {[
          { label: 'Binolar',   val: org.buildingsCount,  icon: Home,     color: '#1e40af' },
          { label: 'Sensorlar', val: org.totalSensors,    icon: Wifi,     color: '#0891b2' },
          { label: 'Faol',      val: org.activeSensors,   icon: Activity, color: '#16a34a' },
          { label: 'Tur',       val: org.type?.name ?? '—', icon: Hash,   color: '#7c3aed' },
        ].map(({ label, val, icon: Icon, color }) => (
          <div key={label}
            className={`flex flex-col gap-1 p-3 rounded-xl border ${divider}`}
            style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
            <div className="flex items-center gap-1.5">
              <Icon size={12} style={{ color }} />
              <span className={`text-xs ${sub}`}>{label}</span>
            </div>
            <span className={`text-sm font-bold ${val === 0 ? sub : txt}`}>{val}</span>
          </div>
        ))}
      </div>
      {(org.address || org.phone || org.responsible) && (
        <div className={`flex flex-col gap-2 pt-3 border-t ${divider}`}>
          {org.address && (
            <div className="flex items-start gap-2">
              <MapPin size={12} style={{ color: '#64748b', marginTop: 2, flexShrink: 0 }} />
              <span className={`text-xs leading-snug ${sub}`}>{org.address}</span>
            </div>
          )}
          {org.responsible && (
            <div className="flex items-center gap-2">
              <Users size={12} style={{ color: '#64748b' }} />
              <span className={`text-xs ${sub}`}>{org.responsible}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Building detail card ──────────────────────────────────────────────────────
function BuildingDetail({ b, dark, card, txt, sub, divider }: {
  b: Building; dark: boolean
  card: string; txt: string; sub: string; divider: string
}) {
  return (
    <div className={`backdrop-blur-md border rounded-2xl p-5 shadow-sm ${card}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center"
          style={{ background: dark ? 'rgba(3,105,161,0.18)' : '#e0f2fe' }}>
          <Home size={22} style={{ color: '#0369a1' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold text-sm leading-tight ${txt}`}>{b.name}</div>
          {b.organization && (
            <div className={`text-xs mt-0.5 ${sub}`}>{b.organization.name}</div>
          )}
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold
          ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
          {b.isActive ? 'Faol' : 'Nofaol'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Qavatlar',  val: b.floors,        icon: Layers,   color: '#0369a1' },
          { label: 'Xonalar',   val: b.roomsCount,    icon: DoorOpen, color: '#0891b2' },
          { label: 'Sensorlar', val: b.totalSensors,  icon: Wifi,     color: '#0369a1' },
          { label: 'Faol',      val: b.activeSensors, icon: Activity, color: '#16a34a' },
        ].map(({ label, val, icon: Icon, color }) => (
          <div key={label}
            className={`flex flex-col gap-1 p-3 rounded-xl border ${divider}`}
            style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
            <div className="flex items-center gap-1.5">
              <Icon size={12} style={{ color }} />
              <span className={`text-xs ${sub}`}>{label}</span>
            </div>
            <span className={`text-sm font-bold ${val === 0 ? sub : txt}`}>{val}</span>
          </div>
        ))}
      </div>
      {b.yearBuilt && (
        <div className={`mt-3 pt-3 border-t text-xs ${divider} ${sub}`}>
          Qurilgan yil: <span className={`font-semibold ${txt}`}>{b.yearBuilt}</span>
        </div>
      )}
    </div>
  )
}

// ── Room detail card ──────────────────────────────────────────────────────────
function RoomDetailCard({ r, dark, card, txt, sub, divider }: {
  r: Room; dark: boolean
  card: string; txt: string; sub: string; divider: string
}) {
  return (
    <div className={`backdrop-blur-md border rounded-2xl p-5 shadow-sm ${card}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center"
          style={{ background: dark ? 'rgba(8,145,178,0.18)' : '#cffafe' }}>
          <DoorOpen size={22} style={{ color: '#0891b2' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold text-sm ${txt}`}>{r.name}</div>
          {r.roomNumber && <div className={`text-xs mt-0.5 ${sub}`}>№ {r.roomNumber}</div>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Qavat',     val: r.floor,          icon: Layers,   color: '#0891b2' },
          { label: 'Sensorlar', val: r.sensorsCount,   icon: Wifi,     color: '#0369a1' },
          { label: 'Faol',      val: r.activeSensors,  icon: Activity, color: '#16a34a' },
          { label: 'Tur',       val: r.roomType ?? '—', icon: Hash,    color: '#7c3aed' },
        ].map(({ label, val, icon: Icon, color }) => (
          <div key={label}
            className={`flex flex-col gap-1 p-3 rounded-xl border ${divider}`}
            style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
            <div className="flex items-center gap-1.5">
              <Icon size={12} style={{ color }} />
              <span className={`text-xs ${sub}`}>{label}</span>
            </div>
            <span className={`text-sm font-bold ${val === 0 ? sub : txt}`}>{val}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ icon: Icon, message, sub: subMsg, color }: {
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>
  message: string; sub: string; color: string
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3">
      <Icon size={36} style={{ color, opacity: 0.35 }} />
      <div className="text-center">
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{message}</p>
        <p className="text-xs text-slate-400 mt-1">{subMsg}</p>
      </div>
    </div>
  )
}

// ── Field helpers ─────────────────────────────────────────────────────────────
function IField({ label, value, onChange, placeholder, type = 'text' }: {
  label: string; value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  placeholder?: string; type?: string
}) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-400" />
    </div>
  )
}

// ── Sort options per level ────────────────────────────────────────────────────
const ORG_SORTS = [
  { value: 'name_asc',      label: 'Nomi A→Z' },
  { value: 'name_desc',     label: 'Nomi Z→A' },
  { value: 'sensors_desc',  label: 'Sensor ↓' },
  { value: 'buildings_desc',label: 'Bino ↓' },
]
const BUILD_SORTS = [
  { value: 'name_asc',     label: 'Nomi A→Z' },
  { value: 'name_desc',    label: 'Nomi Z→A' },
  { value: 'sensors_desc', label: 'Sensor ↓' },
  { value: 'rooms_desc',   label: 'Xona ↓' },
  { value: 'floors_desc',  label: 'Qavat ↓' },
]
const ROOM_SORTS = [
  { value: 'name_asc',     label: 'Nomi A→Z' },
  { value: 'name_desc',    label: 'Nomi Z→A' },
  { value: 'floor_asc',    label: 'Qavat ↑' },
  { value: 'floor_desc',   label: 'Qavat ↓' },
  { value: 'sensors_desc', label: 'Sensor ↓' },
]
const ACTIVE_FILTER = [
  { value: 'all',      label: 'Barchasi' },
  { value: 'active',   label: 'Faol' },
  { value: 'inactive', label: 'Nofaol' },
]
const ROOM_FILTER = [
  { value: 'all',  label: 'Barchasi' },
  { value: 'has',  label: 'Sensor bor' },
  { value: 'none', label: 'Sensor yo\'q' },
]

const emptyBuilding = { name: '', address: '', floors: 1, yearBuilt: '' }
const emptyRoom     = { name: '', floor: 1, roomNumber: '', roomType: 'classroom', capacity: '', areaM2: '' }
const emptyOrg      = { typeId: 1, name: '', fullName: '', address: '', phone: '', responsible: '' }

// ── Main page ─────────────────────────────────────────────────────────────────
export default function InfratuzilmaPage() {
  const { dark, card, txt, sub, divider, hover } = useThemeVars()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { canCreate, canDelete } = usePermission()

  // ── Modal state ──
  const [bModal, setBModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [rModal, setRModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [oModal, setOModal] = useState<'create' | 'edit' | 'delete' | null>(null)

  const [selBuilding, setSelBuilding] = useState<Building | null>(null)
  const [selRoom,     setSelRoom]     = useState<Room | null>(null)
  const [selOrgCrud,  setSelOrgCrud]  = useState<Organization | null>(null)

  const [bForm, setBForm] = useState({ ...emptyBuilding })
  const [rForm, setRForm] = useState({ ...emptyRoom })
  const [oForm, setOForm] = useState({ ...emptyOrg })
  const [crudError, setCrudError] = useState<string | null>(null)

  // ── Sort / filter state ──
  const [orgSort,    setOrgSort]    = useState('name_asc')
  const [buildSort,  setBuildSort]  = useState('name_asc')
  const [roomSort,   setRoomSort]   = useState('name_asc')
  const [orgFlt,     setOrgFlt]     = useState('all')
  const [buildFlt,   setBuildFlt]   = useState('all')
  const [roomFlt,    setRoomFlt]    = useState('all')

  // ── URL params ──
  const orgId      = params.get('orgId')      ? Number(params.get('orgId'))      : null
  const buildingId = params.get('buildingId') ? Number(params.get('buildingId')) : null
  const search     = params.get('q') ?? ''

  function setSearch(v: string) {
    setParams(p => { v ? p.set('q', v) : p.delete('q'); return p }, { replace: true })
  }
  function selectOrg(org: Organization) {
    setParams({ orgId: String(org.id) }, { replace: false })
  }
  function selectBuilding(b: Building) {
    setParams({ orgId: String(b.orgId), buildingId: String(b.id) }, { replace: false })
  }

  // ── Queries ──
  const { data: orgsData, isLoading: orgsLoading } = useQuery({
    queryKey: ['infra-orgs'],
    queryFn: () => api.get<PagedResult<Organization>>('/organizations', {
      params: { pageSize: 100 },
    }).then(r => r.data),
  })
  const allOrgs = orgsData?.items ?? []

  const { data: orgTypes = [] } = useQuery({
    queryKey: ['org-types'],
    queryFn: () => api.get<OrgType[]>('/organizations/types').then(r => r.data),
  })

  const { data: buildingsData, isLoading: buildingsLoading } = useQuery({
    queryKey: ['infra-buildings', orgId],
    queryFn: () => api.get<PagedResult<Building>>('/buildings', {
      params: { orgId, pageSize: 100 },
    }).then(r => r.data),
    enabled: !!orgId,
  })
  const allBuildings = buildingsData?.items ?? []

  const { data: roomsData, isLoading: roomsLoading } = useQuery({
    queryKey: ['infra-rooms', buildingId],
    queryFn: () => api.get<PagedResult<Room>>('/rooms', {
      params: { buildingId, pageSize: 100 },
    }).then(r => r.data),
    enabled: !!buildingId,
  })
  const allRooms = roomsData?.items ?? []

  // ── Derived ──
  const selectedOrg      = allOrgs.find(o => o.id === orgId)        ?? null
  const selectedBuilding = allBuildings.find(b => b.id === buildingId) ?? null
  const level            = buildingId ? 'rooms' : orgId ? 'buildings' : 'orgs'
  const q                = search.toLowerCase()

  // ── Filtered + sorted lists ──
  const filteredOrgs = useMemo(() => {
    let list = allOrgs.filter(o => !q || o.name.toLowerCase().includes(q))
    if (orgFlt === 'active')   list = list.filter(o => o.isActive)
    if (orgFlt === 'inactive') list = list.filter(o => !o.isActive)
    switch (orgSort) {
      case 'name_desc':      list = [...list].sort((a, b) => b.name.localeCompare(a.name)); break
      case 'sensors_desc':   list = [...list].sort((a, b) => (b.totalSensors ?? 0) - (a.totalSensors ?? 0)); break
      case 'buildings_desc': list = [...list].sort((a, b) => (b.buildingsCount ?? 0) - (a.buildingsCount ?? 0)); break
      default:               list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [allOrgs, q, orgSort, orgFlt])

  const filteredBuildings = useMemo(() => {
    let list = allBuildings.filter(b => !q || b.name.toLowerCase().includes(q))
    if (buildFlt === 'active')   list = list.filter(b => b.isActive)
    if (buildFlt === 'inactive') list = list.filter(b => !b.isActive)
    switch (buildSort) {
      case 'name_desc':    list = [...list].sort((a, b) => b.name.localeCompare(a.name)); break
      case 'sensors_desc': list = [...list].sort((a, b) => (b.totalSensors ?? 0) - (a.totalSensors ?? 0)); break
      case 'rooms_desc':   list = [...list].sort((a, b) => (b.roomsCount ?? 0) - (a.roomsCount ?? 0)); break
      case 'floors_desc':  list = [...list].sort((a, b) => (b.floors ?? 0) - (a.floors ?? 0)); break
      default:             list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [allBuildings, q, buildSort, buildFlt])

  const filteredRooms = useMemo(() => {
    let list = allRooms.filter(r => !q || r.name.toLowerCase().includes(q))
    if (roomFlt === 'has')  list = list.filter(r => (r.sensorsCount ?? 0) > 0)
    if (roomFlt === 'none') list = list.filter(r => (r.sensorsCount ?? 0) === 0)
    switch (roomSort) {
      case 'name_desc':    list = [...list].sort((a, b) => b.name.localeCompare(a.name)); break
      case 'floor_asc':    list = [...list].sort((a, b) => a.floor - b.floor); break
      case 'floor_desc':   list = [...list].sort((a, b) => b.floor - a.floor); break
      case 'sensors_desc': list = [...list].sort((a, b) => (b.sensorsCount ?? 0) - (a.sensorsCount ?? 0)); break
      default:             list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [allRooms, q, roomSort, roomFlt])

  const isLoading = orgsLoading || buildingsLoading || roomsLoading

  // ── Org mutations ──
  const invalidateOrgs = () => qc.invalidateQueries({ queryKey: ['infra-orgs'] })

  const createOrgMut = useMutation({
    mutationFn: (d: typeof oForm) => api.post('/organizations', d),
    onSuccess: () => { invalidateOrgs(); setOModal(null); setCrudError(null) },
    onError: () => setCrudError('Tashkilot yaratishda xatolik'),
  })
  const editOrgMut = useMutation({
    mutationFn: (d: typeof oForm) => api.put(`/organizations/${selOrgCrud!.id}`, d),
    onSuccess: () => { invalidateOrgs(); setOModal(null); setCrudError(null) },
    onError: () => setCrudError('Tashkilotni tahrirlashda xatolik'),
  })
  const deleteOrgMut = useMutation({
    mutationFn: () => api.delete(`/organizations/${selOrgCrud!.id}`),
    onSuccess: () => {
      invalidateOrgs(); setOModal(null); setCrudError(null)
      navigate('/infratuzilma')
    },
    onError: () => setCrudError("O'chirishda xatolik. Server xatosi yoki ruxsat yo'q."),
  })

  // ── Building mutations ──
  const invalidateBuildings = () => qc.invalidateQueries({ queryKey: ['infra-buildings'] })
  const invalidateRooms     = () => qc.invalidateQueries({ queryKey: ['infra-rooms'] })

  const createBuildingMut = useMutation({
    mutationFn: (d: typeof bForm) => api.post('/buildings', {
      orgId, name: d.name, address: d.address || null,
      floors: Number(d.floors), yearBuilt: d.yearBuilt ? Number(d.yearBuilt) : null,
    }),
    onSuccess: () => { invalidateBuildings(); setBModal(null); setCrudError(null) },
    onError: () => setCrudError('Bino yaratishda xatolik'),
  })
  const editBuildingMut = useMutation({
    mutationFn: (d: typeof bForm) => api.put(`/buildings/${selBuilding!.id}`, {
      name: d.name, address: d.address || null,
      floors: Number(d.floors), yearBuilt: d.yearBuilt ? Number(d.yearBuilt) : null,
    }),
    onSuccess: () => { invalidateBuildings(); setBModal(null); setCrudError(null) },
    onError: () => setCrudError('Binoni tahrirlashda xatolik'),
  })
  const deleteBuildingMut = useMutation({
    mutationFn: () => api.delete(`/buildings/${selBuilding!.id}`),
    onSuccess: () => {
      invalidateBuildings(); setBModal(null); setCrudError(null)
      setParams({ orgId: String(orgId!) })
    },
    onError: () => setCrudError("O'chirishda xatolik. Server xatosi yoki ruxsat yo'q."),
  })

  // ── Room mutations ──
  const createRoomMut = useMutation({
    mutationFn: (d: typeof rForm) => api.post('/rooms', {
      buildingId, name: d.name, floor: Number(d.floor),
      roomNumber: d.roomNumber || null, roomType: d.roomType,
      capacity: d.capacity ? Number(d.capacity) : null,
      areaM2: d.areaM2 ? Number(d.areaM2) : null,
    }),
    onSuccess: () => { invalidateRooms(); setRModal(null); setCrudError(null) },
    onError: () => setCrudError('Xona yaratishda xatolik'),
  })
  const editRoomMut = useMutation({
    mutationFn: (d: typeof rForm) => api.put(`/rooms/${selRoom!.id}`, {
      name: d.name, floor: Number(d.floor),
      roomNumber: d.roomNumber || null, roomType: d.roomType,
      capacity: d.capacity ? Number(d.capacity) : null,
      areaM2: d.areaM2 ? Number(d.areaM2) : null,
    }),
    onSuccess: () => { invalidateRooms(); setRModal(null); setCrudError(null) },
    onError: () => setCrudError('Xonani tahrirlashda xatolik'),
  })
  const deleteRoomMut = useMutation({
    mutationFn: () => api.delete(`/rooms/${selRoom!.id}`),
    onSuccess: () => { invalidateRooms(); setRModal(null); setCrudError(null) },
    onError: () => setCrudError("O'chirishda xatolik"),
  })

  // ── Open helpers: Orgs ──
  function openCreateOrg() {
    setOForm({ ...emptyOrg })
    setOModal('create')
  }
  function openEditOrg(o: Organization, e: React.MouseEvent) {
    e.stopPropagation()
    setSelOrgCrud(o)
    setOForm({ typeId: o.type?.id ?? 1, name: o.name, fullName: o.fullName ?? '', address: o.address ?? '', phone: o.phone ?? '', responsible: o.responsible ?? '' })
    setOModal('edit')
  }
  function openDeleteOrg(o: Organization, e: React.MouseEvent) {
    e.stopPropagation()
    setSelOrgCrud(o)
    setOModal('delete')
  }

  // ── Open helpers: Buildings ──
  function openCreateBuilding() { setBForm({ ...emptyBuilding }); setBModal('create') }
  function openEditBuilding(b: Building, e: React.MouseEvent) {
    e.stopPropagation(); setSelBuilding(b)
    setBForm({ name: b.name, address: (b as any).address ?? '', floors: b.floors, yearBuilt: b.yearBuilt?.toString() ?? '' })
    setBModal('edit')
  }
  function openDeleteBuilding(b: Building, e: React.MouseEvent) {
    e.stopPropagation(); setSelBuilding(b); setBModal('delete')
  }

  // ── Open helpers: Rooms ──
  function openCreateRoom() { setRForm({ ...emptyRoom }); setRModal('create') }
  function openEditRoom(r: Room, e: React.MouseEvent) {
    e.stopPropagation(); setSelRoom(r)
    setRForm({ name: r.name, floor: r.floor, roomNumber: r.roomNumber ?? '', roomType: r.roomType ?? 'classroom', capacity: r.capacity?.toString() ?? '', areaM2: r.areaM2?.toString() ?? '' })
    setRModal('edit')
  }
  function openDeleteRoom(r: Room, e: React.MouseEvent) {
    e.stopPropagation(); setSelRoom(r); setRModal('delete')
  }

  const of = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setOForm(p => ({ ...p, [k]: k === 'typeId' ? Number(e.target.value) : e.target.value }))
  const bf = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setBForm(p => ({ ...p, [k]: e.target.value }))
  const rf = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setRForm(p => ({ ...p, [k]: e.target.value }))

  // ── Breadcrumb ──
  const crumbs = [
    { label: 'Tashkilotlar', onClick: () => navigate('/infratuzilma') },
    ...(selectedOrg      ? [{ label: selectedOrg.name,      onClick: () => setParams({ orgId: String(orgId!) }) }] : []),
    ...(selectedBuilding ? [{ label: selectedBuilding.name, onClick: () => {} }] : []),
  ]

  // ── Level meta ──
  const levelMeta = {
    orgs:      { icon: Building2, color: '#1e40af', emptyMsg: 'Tashkilot topilmadi',  emptySubMsg: orgsLoading ? 'Yuklanmoqda...' : 'Hech qanday tashkilot mavjud emas' },
    buildings: { icon: Home,      color: '#0369a1', emptyMsg: 'Bino topilmadi',       emptySubMsg: buildingsLoading ? 'Yuklanmoqda...' : 'Bu tashkilotda bino mavjud emas' },
    rooms:     { icon: DoorOpen,  color: '#0891b2', emptyMsg: 'Xona topilmadi',       emptySubMsg: roomsLoading ? 'Yuklanmoqda...' : 'Bu binoda xona mavjud emas' },
  }[level]

  // ── Current sort+filter values for left panel ──
  const currentSort   = level === 'orgs' ? orgSort   : level === 'buildings' ? buildSort  : roomSort
  const currentFlt    = level === 'orgs' ? orgFlt    : level === 'buildings' ? buildFlt   : roomFlt
  const sortOptions   = level === 'orgs' ? ORG_SORTS : level === 'buildings' ? BUILD_SORTS : ROOM_SORTS
  const filterOptions = level === 'rooms' ? ROOM_FILTER : ACTIVE_FILTER
  const setCurrentSort = level === 'orgs' ? setOrgSort : level === 'buildings' ? setBuildSort : setRoomSort
  const setCurrentFlt  = level === 'orgs' ? setOrgFlt  : level === 'buildings' ? setBuildFlt  : setRoomFlt

  return (
    <div className="flex flex-col h-full p-4 gap-3">

      {/* ── Header ── */}
      <div className={`backdrop-blur-md border rounded-2xl px-5 py-3 shadow-sm flex items-center justify-between flex-shrink-0 ${card}`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: dark ? 'rgba(30,64,175,0.18)' : '#dbeafe' }}>
            <Building2 size={18} style={{ color: '#1e40af' }} />
          </div>
          <div>
            <h1 className={`text-lg font-bold leading-tight ${txt}`}>Infratuzilma</h1>
            <p className={`text-xs ${sub}`}>Tashkilotlar · Binolar · Xonalar</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Chip icon={Building2} val={`${allOrgs.length} tashkilot`}    color="#1e40af" />
          {orgId     && <Chip icon={Home}     val={`${allBuildings.length} bino`}  color="#0369a1" />}
          {buildingId && <Chip icon={DoorOpen} val={`${allRooms.length} xona`}     color="#0891b2" />}
        </div>
      </div>

      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap">
        {crumbs.map((c, i) => (
          <div key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={13} className={sub} />}
            <button
              onClick={c.onClick}
              className={`text-xs font-medium px-2.5 py-1 rounded-lg transition-colors ${
                i === crumbs.length - 1
                  ? (dark ? 'bg-blue-900/30 text-blue-300' : 'bg-blue-50 text-blue-700')
                  : `${sub} ${hover} rounded-lg`
              }`}
            >
              {c.label}
            </button>
          </div>
        ))}
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 gap-3 min-h-0">

        {/* LEFT: list */}
        <div className={`w-72 flex-shrink-0 flex flex-col gap-2 backdrop-blur-md border rounded-2xl shadow-sm overflow-hidden ${card}`}>

          {/* Search + Back */}
          <div className="px-3 pt-3 flex flex-col gap-2">
            {level !== 'orgs' && (
              <button
                onClick={() => navigate(-1)}
                className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors ${sub} ${hover}`}
              >
                <ChevronLeft size={13} /> Orqaga
              </button>
            )}
            <div className="relative">
              <Search size={13} className={`absolute left-2.5 top-1/2 -translate-y-1/2 ${sub} pointer-events-none`} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={`${level === 'orgs' ? 'Tashkilot' : level === 'buildings' ? 'Bino' : 'Xona'} qidirish...`}
                className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border transition-colors
                  ${dark
                    ? 'bg-slate-700/60 border-slate-600/50 text-slate-200 placeholder-slate-500 focus:border-blue-500/50'
                    : 'bg-slate-50 border-slate-200 text-slate-700 placeholder-slate-400 focus:border-blue-400'
                  } focus:outline-none`}
              />
            </div>

            {/* Sort + Filter row */}
            <div className="flex gap-1.5">
              <div className="flex items-center gap-1 flex-1">
                <ArrowUpDown size={10} className={sub} />
                <CompactSelect
                  value={currentSort}
                  onChange={setCurrentSort}
                  options={sortOptions}
                  dark={dark}
                />
              </div>
              <CompactSelect
                value={currentFlt}
                onChange={setCurrentFlt}
                options={filterOptions}
                dark={dark}
              />
            </div>
          </div>

          {/* Level label + Add button */}
          <div className="px-3 pb-1 flex items-center justify-between">
            <div className={`text-xs font-semibold ${sub}`}
              style={{ letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: 10 }}>
              {level === 'orgs'
                ? 'Tashkilotlar'
                : level === 'buildings'
                  ? `${selectedOrg?.name ?? ''} — Binolar`
                  : `${selectedBuilding?.name ?? ''} — Xonalar`}
            </div>
            {canCreate && level === 'orgs' && (
              <button onClick={openCreateOrg}
                className="flex items-center gap-1 px-2 py-1 text-xs text-white rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e40af, #2563eb)' }}>
                <Plus size={11} /> Tashkilot
              </button>
            )}
            {canCreate && level === 'buildings' && (
              <button onClick={openCreateBuilding}
                className="flex items-center gap-1 px-2 py-1 text-xs text-white rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)' }}>
                <Plus size={11} /> Bino
              </button>
            )}
            {canCreate && level === 'rooms' && (
              <button onClick={openCreateRoom}
                className="flex items-center gap-1 px-2 py-1 text-xs text-white rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #0369a1, #0891b2)' }}>
                <Plus size={11} /> Xona
              </button>
            )}
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto divide-y"
            style={{ borderColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}>
            {isLoading && (
              <div className={`p-6 text-center text-xs ${sub}`}>Yuklanmoqda...</div>
            )}

            {/* ORGS */}
            {level === 'orgs' && !orgsLoading && (
              filteredOrgs.length === 0
                ? <EmptyState icon={Building2} message={levelMeta.emptyMsg} sub={levelMeta.emptySubMsg} color={levelMeta.color} />
                : filteredOrgs.map(org => (
                  <div key={org.id}
                    className={`flex items-center gap-2 px-3 py-2.5 transition-colors ${hover}
                      ${orgId === org.id ? (dark ? 'bg-blue-900/20' : 'bg-blue-50') : ''}`}>
                    <button onClick={() => selectOrg(org)} className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: dark ? 'rgba(30,64,175,0.18)' : '#dbeafe' }}>
                        <Building2 size={14} style={{ color: '#1e40af' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-semibold truncate ${txt}`}>{org.name}</div>
                        <div className={`text-xs ${sub}`} style={{ fontSize: 10 }}>
                          {org.buildingsCount} bino · {org.totalSensors} sensor
                        </div>
                      </div>
                      {org.activeSensors > 0 && (
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                      )}
                      <ChevronRight size={12} className={sub} />
                    </button>
                    {(canCreate || canDelete) && (
                      <div className="flex gap-1 flex-shrink-0">
                        {canCreate && (
                          <button onClick={e => openEditOrg(org, e)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                            <Pencil size={11} />
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={e => openDeleteOrg(org, e)}
                            className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
            )}

            {/* BUILDINGS */}
            {level === 'buildings' && !buildingsLoading && (
              filteredBuildings.length === 0
                ? <EmptyState icon={Home} message={levelMeta.emptyMsg} sub={levelMeta.emptySubMsg} color={levelMeta.color} />
                : filteredBuildings.map(b => (
                  <div key={b.id}
                    className={`flex items-center gap-2 px-3 py-2.5 transition-colors ${hover}
                      ${buildingId === b.id ? (dark ? 'bg-blue-900/20' : 'bg-blue-50') : ''}`}>
                    <button onClick={() => selectBuilding(b)} className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: dark ? 'rgba(3,105,161,0.18)' : '#e0f2fe' }}>
                        <Home size={14} style={{ color: '#0369a1' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-semibold truncate ${txt}`}>{b.name}</div>
                        <div className={`text-xs ${sub}`} style={{ fontSize: 10 }}>
                          {b.floors} qavat · {b.roomsCount} xona · {b.totalSensors} sensor
                        </div>
                      </div>
                      {b.activeSensors > 0 && (
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                      )}
                      <ChevronRight size={12} className={sub} />
                    </button>
                    {(canCreate || canDelete) && (
                      <div className="flex gap-1 flex-shrink-0">
                        {canCreate && (
                          <button onClick={e => openEditBuilding(b, e)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                            <Pencil size={11} />
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={e => openDeleteBuilding(b, e)}
                            className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
            )}

            {/* ROOMS */}
            {level === 'rooms' && !roomsLoading && (
              filteredRooms.length === 0
                ? <EmptyState icon={DoorOpen} message={levelMeta.emptyMsg} sub={levelMeta.emptySubMsg} color={levelMeta.color} />
                : filteredRooms.map(r => (
                  <div key={r.id}
                    className={`flex items-center gap-2 px-3 py-2.5 border-b last:border-0 ${hover} ${divider}`}>
                    <button
                      onClick={() => navigate(`/sensors?roomId=${r.id}&roomName=${encodeURIComponent(r.name)}${selectedBuilding ? `&buildingName=${encodeURIComponent(selectedBuilding.name)}` : ''}${selectedOrg ? `&orgName=${encodeURIComponent(selectedOrg.name)}` : ''}`)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: dark ? 'rgba(8,145,178,0.18)' : '#cffafe' }}>
                        <DoorOpen size={14} style={{ color: '#0891b2' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-semibold truncate ${txt}`}>{r.name}</div>
                        <div className={`text-xs ${sub}`} style={{ fontSize: 10 }}>
                          {r.floor}-qavat{r.roomNumber ? ` · №${r.roomNumber}` : ''} · {r.sensorsCount} sensor
                        </div>
                      </div>
                      {r.activeSensors > 0
                        ? <Wifi size={11} style={{ color: '#16a34a', flexShrink: 0 }} />
                        : <WifiOff size={11} style={{ color: '#94a3b8', flexShrink: 0 }} />
                      }
                    </button>
                    {(canCreate || canDelete) && (
                      <div className="flex gap-1 flex-shrink-0">
                        {canCreate && (
                          <button onClick={e => openEditRoom(r, e)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                            <Pencil size={11} />
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={e => openDeleteRoom(r, e)}
                            className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>

        {/* RIGHT: detail */}
        <div className="flex-1 flex flex-col gap-3 overflow-y-auto min-h-0">

          {/* Org detail */}
          {selectedOrg && !selectedBuilding && (
            <OrgDetail org={selectedOrg} dark={dark} card={card} txt={txt} sub={sub} divider={divider} />
          )}

          {/* Building detail */}
          {selectedBuilding && (
            <BuildingDetail b={selectedBuilding} dark={dark} card={card} txt={txt} sub={sub} divider={divider} />
          )}

          {/* Empty: no selection */}
          {!selectedOrg && (
            <div className={`flex-1 backdrop-blur-md border rounded-2xl shadow-sm flex flex-col items-center justify-center gap-4 ${card}`}>
              <div className="flex gap-4">
                {[
                  { Icon: Building2, color: '#1e40af', bg: dark ? 'rgba(30,64,175,0.15)' : '#dbeafe', label: 'Tashkilotlar', val: allOrgs.length },
                  { Icon: Home,      color: '#0369a1', bg: dark ? 'rgba(3,105,161,0.15)'  : '#e0f2fe', label: 'Binolar',      val: allOrgs.reduce((s, o) => s + o.buildingsCount, 0) },
                  { Icon: DoorOpen,  color: '#0891b2', bg: dark ? 'rgba(8,145,178,0.15)'  : '#cffafe', label: 'Sensorlar',    val: allOrgs.reduce((s, o) => s + o.totalSensors, 0) },
                ].map(({ Icon, color, bg, label, val }) => (
                  <div key={label} className="flex flex-col items-center gap-2">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: bg }}>
                      <Icon size={28} style={{ color }} />
                    </div>
                    <div className={`text-xl font-bold ${txt}`}>{val}</div>
                    <div className={`text-xs ${sub}`}>{label}</div>
                  </div>
                ))}
              </div>
              <p className={`text-sm ${sub} mt-2`}>Batafsil ko'rish uchun tashkilotni tanlang</p>
              {canCreate && (
                <button onClick={openCreateOrg}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-white rounded-xl transition-colors hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #1e40af, #2563eb)' }}>
                  <Plus size={14} /> Yangi tashkilot qo'shish
                </button>
              )}
            </div>
          )}

          {/* Buildings grid (org selected, no building) */}
          {selectedOrg && !selectedBuilding && allBuildings.length > 0 && (
            <div className={`backdrop-blur-md border rounded-2xl shadow-sm ${card}`}>
              <div className={`px-4 py-3 border-b text-xs font-semibold ${txt} ${divider}`}>
                {selectedOrg.name} — Binolar ro'yxati
              </div>
              <div className="divide-y" style={{ borderColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}>
                {allBuildings.map(b => (
                  <button key={b.id} onClick={() => selectBuilding(b)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${hover}`}>
                    <Home size={15} style={{ color: '#0369a1', flexShrink: 0 }} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-semibold truncate ${txt}`}>{b.name}</div>
                      <div className={`text-xs ${sub}`}>{b.floors} qavat · {b.roomsCount} xona</div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs" style={{ color: '#16a34a' }}>{b.activeSensors} faol</span>
                      <ChevronRight size={14} className={sub} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Rooms grid (building selected) */}
          {selectedBuilding && allRooms.length > 0 && (
            <div className={`backdrop-blur-md border rounded-2xl shadow-sm ${card}`}>
              <div className={`px-4 py-3 border-b text-xs font-semibold ${txt} ${divider}`}>
                {selectedBuilding.name} — Xonalar ro'yxati
              </div>
              <div className="grid grid-cols-2 gap-0 divide-y"
                style={{ borderColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}>
                {allRooms.map(r => (
                  <div key={r.id} className={`flex items-center gap-2.5 px-4 py-3 border-b ${divider}`}>
                    <DoorOpen size={14} style={{ color: '#0891b2', flexShrink: 0 }} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-semibold truncate ${txt}`}>{r.name}</div>
                      <div className={`text-xs ${sub}`} style={{ fontSize: 10 }}>
                        {r.floor}-qavat{r.roomNumber ? ` · №${r.roomNumber}` : ''} · {r.sensorsCount} sensor
                      </div>
                    </div>
                    {r.activeSensors > 0
                      ? <Wifi size={11} style={{ color: '#16a34a' }} />
                      : <WifiOff size={11} style={{ color: '#94a3b8' }} />
                    }
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Summary panel */}
          {selectedBuilding && (
            <div className={`backdrop-blur-md border rounded-2xl shadow-sm p-4 ${card}`}>
              <p className={`text-xs ${sub} text-center`}>
                {allRooms.length > 0
                  ? `${allRooms.length} xona mavjud · umumiy ${allRooms.reduce((s, r) => s + (r.sensorsCount ?? 0), 0)} sensor`
                  : 'Bu binoda hali xonalar kiritilmagan'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          ── ORG MODALS ────────────────────────────────────────────────── */}

      {/* Create Org */}
      {oModal === 'create' && (
        <Modal title="Yangi tashkilot qo'shish" onClose={() => { setOModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tashkilot turi</label>
              <select value={oForm.typeId} onChange={of('typeId')}
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                {orgTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <IField label="Qisqa nomi *" value={oForm.name} onChange={of('name') as any} placeholder="Masalan: 1-maktab" />
            <IField label="To'liq nomi"  value={oForm.fullName} onChange={of('fullName') as any} placeholder="Muassasaning rasmiy nomi" />
            <IField label="Manzil"        value={oForm.address} onChange={of('address') as any} placeholder="Ko'cha, uy raqami" />
            <div className="grid grid-cols-2 gap-3">
              <IField label="Telefon"     value={oForm.phone} onChange={of('phone') as any} placeholder="+998 90 000 00 00" />
              <IField label="Mas'ul shaxs" value={oForm.responsible} onChange={of('responsible') as any} placeholder="F.I.O." />
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => { setOModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => createOrgMut.mutate(oForm)}
                disabled={!oForm.name || createOrgMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #1e40af, #2563eb)' }}>
                {createOrgMut.isPending ? 'Saqlanmoqda...' : "Qo'shish"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Org */}
      {oModal === 'edit' && selOrgCrud && (
        <Modal title={`Tashkilotni tahrirlash: ${selOrgCrud.name}`} onClose={() => { setOModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tashkilot turi</label>
              <select value={oForm.typeId} onChange={of('typeId')}
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                {orgTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <IField label="Qisqa nomi *"  value={oForm.name}        onChange={of('name') as any}        placeholder="Qisqa nom" />
            <IField label="To'liq nomi"   value={oForm.fullName}    onChange={of('fullName') as any}    placeholder="To'liq rasmiy nom" />
            <IField label="Manzil"         value={oForm.address}     onChange={of('address') as any}     placeholder="Manzil" />
            <div className="grid grid-cols-2 gap-3">
              <IField label="Telefon"      value={oForm.phone}       onChange={of('phone') as any}       placeholder="+998 ..." />
              <IField label="Mas'ul shaxs" value={oForm.responsible} onChange={of('responsible') as any} placeholder="F.I.O." />
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => { setOModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => editOrgMut.mutate(oForm)}
                disabled={!oForm.name || editOrgMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #1e40af, #2563eb)' }}>
                {editOrgMut.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Org */}
      {oModal === 'delete' && selOrgCrud && (
        <Modal title="Tashkilotni o'chirish" onClose={() => { setOModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/30">
              <Trash2 size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                  "{selOrgCrud.name}" tashkiloti o'chirilsinmi?
                </p>
                <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                  Bu tashkilotdagi barcha bino, xona va sensor ma'lumotlari ham o'chishi mumkin.
                </p>
              </div>
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={() => { setOModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => deleteOrgMut.mutate()}
                disabled={deleteOrgMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium bg-red-500 hover:bg-red-600 disabled:opacity-50">
                {deleteOrgMut.isPending ? "O'chirilmoqda..." : "O'chirish"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          ── BUILDING MODALS ───────────────────────────────────────────── */}

      {bModal === 'create' && (
        <Modal title="Yangi bino qo'shish" onClose={() => { setBModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-3">
            <IField label="Bino nomi *" value={bForm.name} onChange={bf('name')} placeholder="Masalan: Asosiy bino" />
            <IField label="Manzil" value={bForm.address} onChange={bf('address')} placeholder="Ko'cha, uy raqami" />
            <div className="grid grid-cols-2 gap-3">
              <IField label="Qavatlar soni *" value={String(bForm.floors)} onChange={bf('floors')} type="number" placeholder="1" />
              <IField label="Qurilgan yili" value={bForm.yearBuilt} onChange={bf('yearBuilt')} type="number" placeholder="2005" />
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => { setBModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => createBuildingMut.mutate(bForm)}
                disabled={!bForm.name || createBuildingMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)' }}>
                {createBuildingMut.isPending ? 'Saqlanmoqda...' : "Qo'shish"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {bModal === 'edit' && selBuilding && (
        <Modal title={`Binoni tahrirlash: ${selBuilding.name}`} onClose={() => { setBModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-3">
            <IField label="Bino nomi *" value={bForm.name} onChange={bf('name')} placeholder="Bino nomi" />
            <IField label="Manzil" value={bForm.address} onChange={bf('address')} placeholder="Ko'cha, uy raqami" />
            <div className="grid grid-cols-2 gap-3">
              <IField label="Qavatlar soni *" value={String(bForm.floors)} onChange={bf('floors')} type="number" placeholder="1" />
              <IField label="Qurilgan yili" value={bForm.yearBuilt} onChange={bf('yearBuilt')} type="number" placeholder="2005" />
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => { setBModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => editBuildingMut.mutate(bForm)}
                disabled={!bForm.name || editBuildingMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)' }}>
                {editBuildingMut.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {bModal === 'delete' && selBuilding && (
        <Modal title="Binoni o'chirish" onClose={() => { setBModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/30">
              <Trash2 size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                  "{selBuilding.name}" binosi o'chirilsinmi?
                </p>
                <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                  Bu bino ichidagi barcha xona va sensor ma'lumotlari ham o'chishi mumkin.
                </p>
              </div>
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={() => { setBModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => deleteBuildingMut.mutate()}
                disabled={deleteBuildingMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium bg-red-500 hover:bg-red-600 disabled:opacity-50">
                {deleteBuildingMut.isPending ? "O'chirilmoqda..." : "O'chirish"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          ── ROOM MODALS ───────────────────────────────────────────────── */}

      {rModal === 'create' && (
        <Modal title="Yangi xona qo'shish" onClose={() => { setRModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-3">
            <IField label="Xona nomi *" value={rForm.name} onChange={rf('name')} placeholder="Masalan: 101-xona" />
            <div className="grid grid-cols-2 gap-3">
              <IField label="Qavat *" value={String(rForm.floor)} onChange={rf('floor')} type="number" placeholder="1" />
              <IField label="Xona raqami" value={rForm.roomNumber} onChange={rf('roomNumber')} placeholder="101" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Xona turi</label>
              <select value={rForm.roomType} onChange={rf('roomType')}
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                <option value="classroom">Darsxona</option>
                <option value="office">Ofis</option>
                <option value="lab">Laboratoriya</option>
                <option value="hall">Zal</option>
                <option value="storage">Ombor</option>
                <option value="other">Boshqa</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <IField label="Sig'imi (kishi)" value={rForm.capacity} onChange={rf('capacity')} type="number" placeholder="30" />
              <IField label="Maydoni (m²)"    value={rForm.areaM2}   onChange={rf('areaM2')}   type="number" placeholder="45" />
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => { setRModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => createRoomMut.mutate(rForm)}
                disabled={!rForm.name || createRoomMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #0369a1, #0891b2)' }}>
                {createRoomMut.isPending ? 'Saqlanmoqda...' : "Qo'shish"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {rModal === 'edit' && selRoom && (
        <Modal title={`Xonani tahrirlash: ${selRoom.name}`} onClose={() => { setRModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-3">
            <IField label="Xona nomi *" value={rForm.name} onChange={rf('name')} placeholder="Xona nomi" />
            <div className="grid grid-cols-2 gap-3">
              <IField label="Qavat *" value={String(rForm.floor)} onChange={rf('floor')} type="number" placeholder="1" />
              <IField label="Xona raqami" value={rForm.roomNumber} onChange={rf('roomNumber')} placeholder="101" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Xona turi</label>
              <select value={rForm.roomType} onChange={rf('roomType')}
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                <option value="classroom">Darsxona</option>
                <option value="office">Ofis</option>
                <option value="lab">Laboratoriya</option>
                <option value="hall">Zal</option>
                <option value="storage">Ombor</option>
                <option value="other">Boshqa</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <IField label="Sig'imi (kishi)" value={rForm.capacity} onChange={rf('capacity')} type="number" placeholder="30" />
              <IField label="Maydoni (m²)"    value={rForm.areaM2}   onChange={rf('areaM2')}   type="number" placeholder="45" />
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => { setRModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => editRoomMut.mutate(rForm)}
                disabled={!rForm.name || editRoomMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #0369a1, #0891b2)' }}>
                {editRoomMut.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {rModal === 'delete' && selRoom && (
        <Modal title="Xonani o'chirish" onClose={() => { setRModal(null); setCrudError(null) }} size="sm">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/30">
              <Trash2 size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                  "{selRoom.name}" xonasi o'chirilsinmi?
                </p>
                <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                  Bu xonadagi barcha sensor ma'lumotlari ham o'chishi mumkin.
                </p>
              </div>
            </div>
            {crudError && <p className="text-xs text-red-500">{crudError}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={() => { setRModal(null); setCrudError(null) }}
                className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                Bekor qilish
              </button>
              <button
                onClick={() => deleteRoomMut.mutate()}
                disabled={deleteRoomMut.isPending}
                className="px-4 py-2 text-xs rounded-lg text-white font-medium bg-red-500 hover:bg-red-600 disabled:opacity-50">
                {deleteRoomMut.isPending ? "O'chirilmoqda..." : "O'chirish"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
