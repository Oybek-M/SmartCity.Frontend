import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Sensor, Room, Building, Organization, PagedResult, SensorType } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Plus, Pencil, Trash2, Activity, WifiOff, Copy, RefreshCw, Check, Gauge, Clock, Search, ArrowUpDown, X, ChevronRight, BarChart3, Thermometer, Droplets, Wind, Waves } from 'lucide-react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend,
} from 'recharts'

// ── Sensor type metadata ───────────────────────────────────────────────────
const SENSOR_TYPE_META: Record<SensorType, { icon: string; label: string; colorClass: string }> = {
  DHT22:        { icon: '🌡', label: 'DHT22',        colorClass: 'text-amber-700 bg-amber-50 border-amber-200' },
  SoilMoisture: { icon: '🌱', label: 'Tuproq',       colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  WaterTemp:    { icon: '🌊', label: 'Suv harorat',  colorClass: 'text-teal-700 bg-teal-50 border-teal-200' },
  Gas:          { icon: '💨', label: 'Gaz',          colorClass: 'text-purple-700 bg-purple-50 border-purple-200' },
}

function SensorTypeBadge({ type }: { type: SensorType }) {
  const m = SENSOR_TYPE_META[type] ?? { icon: '📡', label: type, colorClass: 'text-gray-600 bg-gray-100 border-gray-200' }
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${m.colorClass}`}>
      {m.icon} {m.label}
    </span>
  )
}

function SensorReadingCell({ s }: { s: Sensor }) {
  function fmt(val: number | null | undefined, unit: string) {
    return val != null ? `${val.toFixed(1)}${unit}` : '—'
  }
  switch (s.sensorType) {
    case 'DHT22':
      return (
        <div className="flex items-center gap-1.5">
          <span className={s.latestTemp != null ? 'text-amber-600' : 'text-slate-400 dark:text-slate-500'}>
            🌡 {fmt(s.latestTemp, '°C')}
          </span>
          <span className="text-slate-400 dark:text-slate-500">/</span>
          <span className={s.latestHumidity != null ? 'text-sky-600' : 'text-slate-400 dark:text-slate-500'}>
            💧 {fmt(s.latestHumidity, '%')}
          </span>
        </div>
      )
    case 'SoilMoisture':
      return (
        <span className={s.latestSoilMoisture != null ? 'text-emerald-600' : 'text-slate-400 dark:text-slate-500'}>
          🌱 {fmt(s.latestSoilMoisture, '%')}
        </span>
      )
    case 'WaterTemp':
      return (
        <span className={s.latestWaterTemperature != null ? 'text-teal-600' : 'text-slate-400 dark:text-slate-500'}>
          🌊 {fmt(s.latestWaterTemperature, '°C')}
        </span>
      )
    case 'Gas':
      return (
        <span className={s.latestGasLevel != null ? 'text-purple-600' : 'text-slate-400 dark:text-slate-500'}>
          💨 {s.latestGasLevel != null ? `${Math.round(s.latestGasLevel)} ppm` : '—'}
        </span>
      )
    default:
      return <span className="text-slate-400 dark:text-slate-500">—</span>
  }
}

const SENSOR_TYPES: SensorType[] = ['DHT22', 'SoilMoisture', 'WaterTemp', 'Gas']

const SORT_OPTIONS = [
  { value: 'time_desc',   label: 'Vaqt: yangi → eski' },
  { value: 'time_asc',    label: 'Vaqt: eski → yangi' },
  { value: 'serial_asc',  label: 'Serial: A → Z' },
  { value: 'serial_desc', label: 'Serial: Z → A' },
  { value: 'online_first', label: 'Online birinchi' },
]

const STATUS_OPTIONS = [
  { value: '',        label: 'Barcha holat' },
  { value: 'online',  label: 'Online' },
  { value: 'offline', label: 'Oflayn' },
]

const inputCls = 'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

const empty = {
  roomId: null as number | null,
  serialNumber: '',
  sensorType: 'DHT22' as SensorType,
  locationDesc: '',
  firmwareVer: '',
  nvsSecret: '',
}

const POLL_OPTIONS = [
  { label: '2 sek', value: 2000 },
  { label: '5 sek', value: 5000 },
  { label: '10 sek', value: 10000 },
  { label: '30 sek', value: 30000 },
  { label: '1 daq', value: 60000 },
]

export default function SensorsPage() {
  const qc = useQueryClient()
  const [params] = useSearchParams()
  const roomId = params.get('roomId') ? Number(params.get('roomId')) : undefined
  const roomName = params.get('roomName') ?? undefined
  const buildingName = params.get('buildingName') ?? undefined
  const orgName = params.get('orgName') ?? undefined
  const sensorTypeFilter = (params.get('type') as SensorType | null) ?? undefined
  const { canCreate, canDelete, isOperatorUp } = usePermission()

  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | 'token' | 'detail' | null>(null)
  const [selected, setSelected] = useState<Sensor | null>(null)
  const [form, setForm] = useState({ ...empty, roomId: roomId ?? null as number | null })
  const [newToken, setNewToken] = useState<string | null>(null)
  const [copied, setCopied] = useState<number | null>(null)
  const [pollInterval, setPollInterval] = useState(5000)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('time_desc')

  // ── Cascading room picker state ────────────────────────────────────────────
  const [pickOrgId, setPickOrgId] = useState<number | null>(null)
  const [pickBuildingId, setPickBuildingId] = useState<number | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['sensors', roomId, sensorTypeFilter, page],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', {
      params: {
        page, pageSize: 50, activeOnly: true,
        ...(roomId ? { roomId } : {}),
        ...(sensorTypeFilter ? { sensorType: sensorTypeFilter } : {}),
      }
    }).then(r => r.data),
    refetchInterval: pollInterval,
  })
  const allSensors = data?.items ?? []
  const totalCount = data?.totalCount ?? 0

  const sensors = useMemo(() => {
    let list = [...allSensors]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(s =>
        s.serialNumber.toLowerCase().includes(q) ||
        (s.locationDesc ?? '').toLowerCase().includes(q) ||
        (s.roomName ?? '').toLowerCase().includes(q)
      )
    }
    if (statusFilter === 'online')  list = list.filter(s => s.isOnline)
    if (statusFilter === 'offline') list = list.filter(s => !s.isOnline)
    switch (sortBy) {
      case 'time_asc':     list.sort((a, b) => new Date(a.latestReadingAt ?? 0).getTime() - new Date(b.latestReadingAt ?? 0).getTime()); break
      case 'serial_asc':   list.sort((a, b) => a.serialNumber.localeCompare(b.serialNumber)); break
      case 'serial_desc':  list.sort((a, b) => b.serialNumber.localeCompare(a.serialNumber)); break
      case 'online_first': list.sort((a, b) => (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0)); break
      default:             list.sort((a, b) => new Date(b.latestReadingAt ?? 0).getTime() - new Date(a.latestReadingAt ?? 0).getTime())
    }
    return list
  }, [allSensors, search, statusFilter, sortBy])

  const hasFilter = search !== '' || statusFilter !== '' || sortBy !== 'time_desc'

  const { data: roomsData } = useQuery({
    queryKey: ['rooms-lookup'],
    queryFn: () => api.get<PagedResult<Room>>('/rooms', { params: { pageSize: 200 } }).then(r => r.data?.items ?? []),
  })
  const rooms: Room[] = roomsData ?? []

  // ── Cascading picker queries ───────────────────────────────────────────────
  const { data: orgsLookupData } = useQuery({
    queryKey: ['orgs-lookup-sensors'],
    queryFn: () => api.get<PagedResult<Organization>>('/organizations', { params: { pageSize: 200 } }).then(r => r.data?.items ?? []),
  })
  const orgsLookup: Organization[] = orgsLookupData ?? []

  const { data: buildingsForOrgData } = useQuery({
    queryKey: ['buildings-by-org', pickOrgId],
    queryFn: () => api.get<PagedResult<Building>>('/buildings', { params: { pageSize: 200, orgId: pickOrgId } }).then(r => r.data?.items ?? []),
    enabled: !!pickOrgId,
  })
  const buildingsForOrg: Building[] = buildingsForOrgData ?? []

  const { data: roomsForBuildingData } = useQuery({
    queryKey: ['rooms-by-building', pickBuildingId],
    queryFn: () => api.get<PagedResult<Room>>('/rooms', { params: { pageSize: 200, buildingId: pickBuildingId } }).then(r => r.data?.items ?? []),
    enabled: !!pickBuildingId,
  })
  const roomsForBuilding: Room[] = roomsForBuildingData ?? []

  const invalidate = () => qc.invalidateQueries({ queryKey: ['sensors'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/sensors', {
      roomId: Number(d.roomId),
      serialNumber: d.serialNumber,
      sensorType: d.sensorType || null,
      locationDesc: d.locationDesc || null,
      firmwareVer: d.firmwareVer || null,
      nvsSecret: d.nvsSecret || null,
    }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Sensor yaratishda xatolik yuz berdi"),
  })

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/sensors/${selected!.id}`, {
      roomId: d.roomId || null,
      sensorType: d.sensorType || null,
      locationDesc: d.locationDesc || null,
      firmwareVer: d.firmwareVer || null,
    }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Sensorni tahrirlashda xatolik yuz berdi"),
  })

  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/sensors/${selected!.id}`),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("O'chirishda xatolik yuz berdi. Ruxsat yo'q yoki server xatosi."),
  })

  const tokenMut = useMutation({
    mutationFn: () => api.post<{ sensorId: number; newToken: string }>(`/sensors/${selected!.id}/token`),
    onSuccess: (res) => { setNewToken(res.data.newToken); invalidate() },
    onError: () => setError("Token yangilashda xatolik yuz berdi"),
  })

  function openCreate() {
    setForm({ ...empty, roomId: roomId ?? null })
    setPickOrgId(null)
    setPickBuildingId(null)
    setModal('create')
  }
  function openEdit(s: Sensor) {
    setSelected(s)
    setForm({
      roomId: s.roomId,
      serialNumber: s.serialNumber,
      sensorType: s.sensorType ?? 'DHT22',
      locationDesc: s.locationDesc ?? '',
      firmwareVer: '',
      nvsSecret: '',
    })
    // Pre-populate cascading from existing rooms lookup
    if (s.roomId) {
      const room = rooms.find(r => r.id === s.roomId)
      if (room?.building?.id) {
        setPickBuildingId(room.buildingId)
        // Find org from the building via orgsLookup isn't direct — use buildings-by-org query
        // We fetch all buildings to find orgId; for now reset and user can re-pick if changing
        setPickOrgId(null)
      } else {
        setPickOrgId(null)
        setPickBuildingId(null)
      }
    } else {
      setPickOrgId(null)
      setPickBuildingId(null)
    }
    setModal('edit')
  }
  function openToken(s: Sensor) { setSelected(s); setNewToken(null); setModal('token') }

  function copyText(text: string, id: number) {
    navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: k === 'roomId' ? (e.target.value ? Number(e.target.value) : null) : e.target.value }))

  const isBusy = createMut.isPending || editMut.isPending
  const online = allSensors.filter(s => s.isOnline).length

  function formatTime(ts: string | null | undefined) {
    if (!ts) return '—'
    const now = Date.now()
    const diff = Math.floor((now - new Date(ts).getTime()) / 1000)
    if (diff < 60)  return `${diff}s oldin`
    if (diff < 3600) return `${Math.floor(diff / 60)}d oldin`
    if (diff < 86400) return `${Math.floor(diff / 3600)}s oldin`
    return new Date(ts).toLocaleDateString('uz-UZ')
  }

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
        {buildingName && (
          <>
            <span>/</span>
            <Link to={`/rooms?buildingName=${encodeURIComponent(buildingName)}${orgName ? `&orgName=${encodeURIComponent(orgName)}` : ''}`} className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">{buildingName}</Link>
          </>
        )}
        {roomName && <><span>/</span><span className="text-slate-700 dark:text-slate-200">{roomName}</span></>}
      </div>

      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex items-center justify-between shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Sensorlar</h1>
            {sensorTypeFilter && (
              <span className={`text-xs px-2 py-0.5 rounded-full border ${SENSOR_TYPE_META[sensorTypeFilter]?.colorClass ?? 'text-gray-600 bg-gray-100 border-gray-200'}`}>
                {SENSOR_TYPE_META[sensorTypeFilter]?.icon} {SENSOR_TYPE_META[sensorTypeFilter]?.label}
              </span>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {hasFilter ? `${sensors.length} / ${totalCount} ta sensor — ` : `${totalCount} ta sensor — `}
            <span className="text-green-600">{online} online</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-slate-400 dark:text-slate-500" />
            <select
              value={pollInterval}
              onChange={e => setPollInterval(Number(e.target.value))}
              className="bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400"
            >
              {POLL_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          {canCreate && (
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
              <Plus size={16} /> Qo'shish
            </button>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Serial, xona yoki joylashuv..."
              className={`${inputCls} w-full pl-9 ${search ? 'pr-8' : 'pr-3'}`}
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                <X size={13} />
              </button>
            )}
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={inputCls}>
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <ArrowUpDown size={14} className="text-slate-400" />
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className={inputCls}>
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setStatusFilter(''); setSortBy('time_desc') }}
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
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-16 animate-pulse border border-white/70 dark:border-slate-600/50" />)}
        </div>
      ) : sensors.length === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">Hali sensor yo'q</div>
      ) : (
        <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-[0_4px_24px_rgba(30,58,95,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] overflow-hidden overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-white/60 dark:border-slate-700/60 bg-slate-50/80 dark:bg-slate-700/60 backdrop-blur-sm">
                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Holat</th>
                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Serial / Tur</th>
                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Joylashuv</th>
                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">
                  <span className="flex items-center gap-1"><Gauge size={11} /> O'lchovlar</span>
                </th>
                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Vaqt</th>
                <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Token</th>
                <th className="text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide px-5 py-3">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/60 dark:divide-slate-700/60">
              {sensors.map(s => (
                <tr key={s.id} className="hover:bg-blue-50/50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-5 py-3">
                    {s.isOnline ? (
                      <span className="inline-flex items-center gap-1 text-xs bg-green-50/80 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full">
                        <Activity size={10} /> Online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs bg-gray-100/80 dark:bg-slate-700/80 text-gray-500 dark:text-slate-400 px-2 py-0.5 rounded-full">
                        <WifiOff size={10} /> Oflayn
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-slate-800 dark:text-slate-100 text-sm font-mono font-medium">{s.serialNumber}</p>
                    <div className="mt-1">
                      <SensorTypeBadge type={s.sensorType} />
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {s.roomId == null ? (
                      <span className="inline-flex items-center text-xs bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 px-2 py-0.5 rounded-full">Biriktirilmagan</span>
                    ) : (
                      <p className="text-slate-700 dark:text-slate-200 text-sm">{s.roomName ?? '—'}</p>
                    )}
                    <p className="text-slate-400 dark:text-slate-500 text-xs">{s.locationDesc ?? '—'}</p>
                  </td>
                  <td className="px-5 py-3 text-sm font-medium">
                    <SensorReadingCell s={s} />
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-slate-400 dark:text-slate-500 text-xs font-mono">{formatTime(s.latestReadingAt)}</p>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 dark:text-slate-500 truncate max-w-32">{s.token}</span>
                      <button onClick={() => copyText(s.token, s.id)} className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition-colors flex-shrink-0">
                        {copied === s.id ? <Check size={13} className="text-green-600" /> : <Copy size={13} />}
                      </button>
                      {isOperatorUp && (
                        <button onClick={() => openToken(s)} className="text-slate-400 dark:text-slate-500 hover:text-amber-600 transition-colors flex-shrink-0" title="Tokenni yangilash">
                          <RefreshCw size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => { setSelected(s); setModal('detail') }} className="flex items-center gap-1 px-2.5 py-1 text-xs bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 rounded-lg text-blue-600 dark:text-blue-400 transition-colors">
                        <BarChart3 size={11} /> Grafik
                      </button>
                      {canCreate && (
                        <button onClick={() => openEdit(s)} className="flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                          <Pencil size={11} /> Tahrir
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => { setSelected(s); setModal('delete') }} className="flex items-center gap-1 px-2.5 py-1 text-xs bg-red-50 dark:bg-red-900/20 hover:bg-red-100 rounded-lg text-red-600 dark:text-red-400 transition-colors">
                          <Trash2 size={11} /> O'chir
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />

      {modal === 'detail' && selected && (
        <SensorDetailModal sensor={selected} onClose={() => setModal(null)} />
      )}

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? 'Yangi sensor' : 'Sensorni tahrirlash'} onClose={() => setModal(null)}>
          <div className="space-y-3">
            {/* ── Cascading room picker ── */}
            {(modal === 'create' ? !roomId : true) && (
              <RoomCascadePicker
                modal={modal}
                selected={selected}
                pickOrgId={pickOrgId}
                pickBuildingId={pickBuildingId}
                formRoomId={form.roomId}
                orgsLookup={orgsLookup}
                buildingsForOrg={buildingsForOrg}
                roomsForBuilding={roomsForBuilding}
                onOrgChange={(id) => { setPickOrgId(id); setPickBuildingId(null); setForm(p => ({ ...p, roomId: null })) }}
                onBuildingChange={(id) => { setPickBuildingId(id); setForm(p => ({ ...p, roomId: null })) }}
                onRoomChange={(id) => setForm(p => ({ ...p, roomId: id }))}
              />
            )}

            {/* Sensor type for both create and edit */}
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Sensor turi *</label>
              <select value={form.sensorType} onChange={f('sensorType')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                {SENSOR_TYPES.map(t => (
                  <option key={t} value={t}>
                    {SENSOR_TYPE_META[t].icon} {t} — {
                      t === 'DHT22' ? 'Harorat + Namlik' :
                      t === 'SoilMoisture' ? 'Tuproq namligi' :
                      t === 'WaterTemp' ? 'Suv harorati (DS18B20)' :
                      'Gaz darajasi (MQ-135)'
                    }
                  </option>
                ))}
              </select>
            </div>

            {modal === 'create' && (
              <>
                <SField label="Seriya raqami *" value={form.serialNumber} onChange={f('serialNumber')} placeholder="SN-001" />
                <SField label="Dastur versiyasi" value={form.firmwareVer} onChange={f('firmwareVer')} placeholder="2.0.0" />
                <SField label="NVS Secret (ESP32 uchun)" value={form.nvsSecret} onChange={f('nvsSecret')} placeholder="esp32_device_secret_2026" />
              </>
            )}
            <SField label="Joylashuv tavsifi" value={form.locationDesc} onChange={f('locationDesc')} placeholder="Devor, janub tomoni" />
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button
                onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={modal === 'create' ? (!form.serialNumber || (!roomId && !form.roomId) || isBusy) : isBusy}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'token' && selected && (
        <Modal title="Tokenni yangilash" onClose={() => setModal(null)} size="sm">
          {newToken ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">Yangi token yaratildi. Uni qurilmaga kiriting:</p>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-2">
                <span className="text-sm font-mono text-green-700 dark:text-green-400 flex-1 break-all">{newToken}</span>
                <button onClick={() => copyText(newToken, -1)} className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 flex-shrink-0">
                  {copied === -1 ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                </button>
              </div>
              <button onClick={() => setModal(null)} className="w-full py-2 text-sm text-white rounded-lg transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>Yopish</button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-slate-600 dark:text-slate-300 text-sm"><span className="font-semibold text-slate-800 dark:text-slate-100">{selected.serialNumber}</span> sensori uchun token yangilanadi. Eski token ishlamay qoladi.</p>
              <div className="flex gap-3">
                <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
                <button onClick={() => tokenMut.mutate()} disabled={tokenMut.isPending} className="flex-1 py-2 text-sm bg-amber-500 hover:bg-amber-600 disabled:opacity-50 rounded-lg text-white transition-colors">
                  {tokenMut.isPending ? '...' : 'Yangilash'}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-5"><span className="font-semibold text-slate-800 dark:text-slate-100">{selected.serialNumber}</span> sensorini nofaol qilasizmi?</p>
          <div className="flex gap-3">
            <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
            <button onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending} className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg text-white transition-colors">
              {deleteMut.isPending ? '...' : "O'chirish"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function SField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string }) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400" />
    </div>
  )
}

// ── Cascading Room Picker ──────────────────────────────────────────────────────
function RoomCascadePicker({
  modal, selected,
  pickOrgId, pickBuildingId, formRoomId,
  orgsLookup, buildingsForOrg, roomsForBuilding,
  onOrgChange, onBuildingChange, onRoomChange,
}: {
  modal: 'create' | 'edit' | 'delete' | 'token' | null
  selected: Sensor | null
  pickOrgId: number | null
  pickBuildingId: number | null
  formRoomId: number | null
  orgsLookup: Organization[]
  buildingsForOrg: Building[]
  roomsForBuilding: Room[]
  onOrgChange: (id: number | null) => void
  onBuildingChange: (id: number | null) => void
  onRoomChange: (id: number | null) => void
}) {
  const selCls = 'w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400'

  return (
    <div className="space-y-2">
      {/* Section label */}
      <div className="flex items-center gap-1.5">
        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Xona{modal === 'create' ? ' *' : ''}
        </label>
        {/* Breadcrumb display of current selection */}
        {(pickOrgId || formRoomId) && (
          <span className="flex items-center gap-1 text-xs text-blue-500 dark:text-blue-400 ml-1">
            {pickOrgId && orgsLookup.find(o => o.id === pickOrgId)?.name}
            {pickBuildingId && <><ChevronRight size={10} />{buildingsForOrg.find(b => b.id === pickBuildingId)?.name}</>}
            {formRoomId && <><ChevronRight size={10} /><span className="font-medium text-blue-600 dark:text-blue-300">{roomsForBuilding.find(r => r.id === formRoomId)?.name}</span></>}
          </span>
        )}
      </div>

      {/* Current room info (edit mode) */}
      {modal === 'edit' && selected?.roomId && !pickOrgId && (
        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50/60 dark:bg-blue-900/20 border border-blue-200/60 dark:border-blue-700/40 rounded-lg">
          <span className="text-xs text-slate-500 dark:text-slate-400">Hozirgi xona:</span>
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{selected.roomName ?? `#${selected.roomId}`}</span>
        </div>
      )}

      {/* Step 1: Tashkilot */}
      <div>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-1">1. Tashkilot</p>
        <select
          value={pickOrgId ?? ''}
          onChange={e => onOrgChange(e.target.value ? Number(e.target.value) : null)}
          className={selCls}
        >
          <option value="">— Tashkilot tanlang —</option>
          {orgsLookup.map(o => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
      </div>

      {/* Step 2: Bino */}
      {pickOrgId && (
        <div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-1">2. Bino</p>
          <select
            value={pickBuildingId ?? ''}
            onChange={e => onBuildingChange(e.target.value ? Number(e.target.value) : null)}
            className={selCls}
          >
            <option value="">— Bino tanlang —</option>
            {buildingsForOrg.map(b => (
              <option key={b.id} value={b.id}>{b.name}{b.floors > 1 ? ` (${b.floors} qavat)` : ''}</option>
            ))}
          </select>
          {buildingsForOrg.length === 0 && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 pl-1">Bu tashkilotda bino yo'q</p>
          )}
        </div>
      )}

      {/* Step 3: Xona */}
      {pickBuildingId && (
        <div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-1">3. Xona</p>
          <select
            value={formRoomId ?? ''}
            onChange={e => onRoomChange(e.target.value ? Number(e.target.value) : null)}
            className={selCls}
          >
            <option value="">{modal === 'edit' ? '— biriktirilmagan —' : '— Xona tanlang —'}</option>
            {roomsForBuilding.map(r => (
              <option key={r.id} value={r.id}>
                {r.name}{r.floor ? ` — ${r.floor}-qavat` : ''}{r.roomNumber ? ` (${r.roomNumber})` : ''}
              </option>
            ))}
          </select>
          {roomsForBuilding.length === 0 && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 pl-1">Bu binoda xona yo'q</p>
          )}
        </div>
      )}
    </div>
  )
}

// ── Sensor Detail Modal — real-time grafik ────────────────────────────────────
interface ReadingDto {
  id: number
  temperature: number | null
  humidity: number | null
  soilMoisture: number | null
  waterTemperature: number | null
  gasLevel: number | null
  recordedAt: string
}

const RANGE_OPTIONS = [
  { label: '1 soat',  hours: 1 },
  { label: '6 soat',  hours: 6 },
  { label: '24 soat', hours: 24 },
  { label: '7 kun',   hours: 168 },
]

function SensorDetailModal({ sensor, onClose }: { sensor: Sensor; onClose: () => void }) {
  const [rangeHours, setRangeHours] = useState(24)

  const { data: readings = [], isLoading, refetch, isFetching } = useQuery<ReadingDto[]>({
    queryKey: ['sensor-readings', sensor.id, rangeHours],
    queryFn: async () => {
      const from = new Date(Date.now() - rangeHours * 3600 * 1000).toISOString()
      const res = await api.get<ReadingDto[]>(`/sensors/${sensor.id}/readings`, {
        params: { from, limit: 200 }
      })
      return res.data
    },
    refetchInterval: 30_000,
  })

  // Grafik uchun ma'lumotlarni formatlash
  const chartData = readings.map(r => ({
    t: new Date(r.recordedAt).toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' }),
    harorat:  r.temperature   != null ? +r.temperature.toFixed(1)   : null,
    namlik:   r.humidity      != null ? +r.humidity.toFixed(1)       : null,
    tuproq:   r.soilMoisture  != null ? +r.soilMoisture.toFixed(1)   : null,
    suv:      r.waterTemperature != null ? +r.waterTemperature.toFixed(1) : null,
    gaz:      r.gasLevel      != null ? +r.gasLevel.toFixed(0)       : null,
  }))

  // Sensor turiga qarab qaysi chiziqlarni ko'rsatish
  const lines: { key: string; label: string; color: string; unit: string }[] = []
  if (sensor.sensorType === 'DHT22') {
    lines.push(
      { key: 'harorat', label: 'Harorat', color: '#f59e0b', unit: '°C' },
      { key: 'namlik',  label: 'Namlik',  color: '#3b82f6', unit: '%'  },
    )
  } else if (sensor.sensorType === 'SoilMoisture') {
    lines.push({ key: 'tuproq', label: 'Tuproq namligi', color: '#10b981', unit: '%' })
  } else if (sensor.sensorType === 'WaterTemp') {
    lines.push({ key: 'suv', label: 'Suv harorati', color: '#06b6d4', unit: '°C' })
  } else if (sensor.sensorType === 'Gas') {
    lines.push({ key: 'gaz', label: 'Gaz darajasi', color: '#8b5cf6', unit: 'ppm' })
  }

  // Oxirgi qiymatlar
  const last = readings[readings.length - 1]

  const sensorIcon = sensor.sensorType === 'DHT22' ? <Thermometer size={16} />
    : sensor.sensorType === 'SoilMoisture' ? <Droplets size={16} />
    : sensor.sensorType === 'WaterTemp' ? <Waves size={16} />
    : <Wind size={16} />

  return (
    <Modal title={`📡 ${sensor.serialNumber} — grafik`} onClose={onClose}>
      <div style={{ minWidth: 560 }}>
        {/* Sensor info */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 14, padding: '10px 14px',
          background: sensor.isOnline ? 'rgba(22,163,74,0.06)' : 'rgba(220,38,38,0.06)',
          border: `1px solid ${sensor.isOnline ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: sensor.isOnline ? '#16a34a' : '#dc2626' }}>{sensorIcon}</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>{sensor.serialNumber}</div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                {sensor.roomName ?? '—'}{sensor.buildingName ? ` · ${sensor.buildingName}` : ''}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
              color: sensor.isOnline ? '#16a34a' : '#dc2626',
              background: sensor.isOnline ? '#dcfce7' : '#fee2e2',
            }}>
              {sensor.isOnline ? '● Online' : '○ Oflayn'}
            </span>
          </div>
        </div>

        {/* Oxirgi qiymatlar */}
        {last && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            {lines.map(l => {
              const val = (last as any)[l.key]
              return val != null ? (
                <div key={l.key} style={{
                  background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10,
                  padding: '8px 14px', textAlign: 'center', minWidth: 90,
                }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>{l.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: l.color }}>
                    {val}{l.unit}
                  </div>
                </div>
              ) : null
            })}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 14px', textAlign: 'center', minWidth: 90 }}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>O'qish soni</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#7c3aed' }}>{readings.length}</div>
            </div>
          </div>
        )}

        {/* Vaqt oralig'i */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          {RANGE_OPTIONS.map(r => (
            <button key={r.hours} onClick={() => setRangeHours(r.hours)}
              style={{
                padding: '5px 12px', borderRadius: 8, border: '1px solid',
                borderColor: rangeHours === r.hours ? '#3b82f6' : '#e2e8f0',
                background: rangeHours === r.hours ? '#eff6ff' : '#fff',
                color: rangeHours === r.hours ? '#1d4ed8' : '#64748b',
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}>
              {r.label}
            </button>
          ))}
          <button onClick={() => refetch()} disabled={isFetching}
            style={{
              marginLeft: 'auto', padding: '5px 10px', borderRadius: 8,
              border: '1px solid #e2e8f0', background: '#fff',
              fontSize: 12, color: '#64748b', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 4,
            }}>
            <RefreshCw size={11} className={isFetching ? 'animate-spin' : ''} />
            Yangilash
          </button>
        </div>

        {/* Grafik */}
        <div style={{ height: 260 }}>
          {isLoading ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: 13 }}>
              <Activity size={16} className="animate-spin" style={{ marginRight: 6 }} /> Yuklanmoqda...
            </div>
          ) : chartData.length === 0 ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: 13 }}>
              Bu davr uchun ma'lumot yo'q
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="t" tick={{ fontSize: 10, fill: '#94a3b8' }}
                  interval={Math.floor(chartData.length / 8)} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, border: '1px solid #e2e8f0', borderRadius: 8 }}
                  formatter={(val, name) => {
                    const l = lines.find(x => x.label === name)
                    return [`${val}${l?.unit ?? ''}`, name] as [string, string]
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {lines.map(l => (
                  <Line
                    key={l.key} type="monotone" dataKey={l.key} name={l.label}
                    stroke={l.color} strokeWidth={2} dot={false}
                    connectNulls activeDot={{ r: 4 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Yopish */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <button onClick={onClose}
            style={{ padding: '8px 20px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', fontSize: 13, cursor: 'pointer', color: '#64748b' }}>
            Yopish
          </button>
        </div>
      </div>
    </Modal>
  )
}
