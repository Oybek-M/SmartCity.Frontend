import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Sensor, Room, PagedResult, SensorType } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Plus, Pencil, Trash2, Activity, WifiOff, Copy, RefreshCw, Check, Gauge, Clock, Search, ArrowUpDown, X } from 'lucide-react'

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
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | 'token' | null>(null)
  const [selected, setSelected] = useState<Sensor | null>(null)
  const [form, setForm] = useState({ ...empty, roomId: roomId ?? null as number | null })
  const [newToken, setNewToken] = useState<string | null>(null)
  const [copied, setCopied] = useState<number | null>(null)
  const [pollInterval, setPollInterval] = useState(5000)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('time_desc')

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

  function openCreate() { setForm({ ...empty, roomId: roomId ?? null }); setModal('create') }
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

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? 'Yangi sensor' : 'Sensorni tahrirlash'} onClose={() => setModal(null)}>
          <div className="space-y-3">
            {modal === 'create' && !roomId && (
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Xona *</label>
                <select value={form.roomId ?? ''} onChange={f('roomId')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                  <option value="">— tanlang —</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.building?.name ? `${r.building.name} — ` : ''}{r.name}</option>)}
                </select>
              </div>
            )}
            {modal === 'edit' && (
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Xona</label>
                <select value={form.roomId ?? ''} onChange={f('roomId')} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                  <option value="">— biriktirilmagan —</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.building?.name ? `${r.building.name} — ` : ''}{r.name}</option>)}
                </select>
              </div>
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
