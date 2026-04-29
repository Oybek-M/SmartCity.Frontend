import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Sensor, Room, PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { Plus, Pencil, Trash2, Activity, WifiOff, Copy, RefreshCw, Check, Thermometer, Droplets, Clock } from 'lucide-react'

const empty = { roomId: null as number | null, serialNumber: '', model: 'DHT22', locationDesc: '', firmwareVer: '', nvsSecret: '' }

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
  const { canCreate, canDelete, isOperatorUp } = usePermission()

  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | 'token' | null>(null)
  const [selected, setSelected] = useState<Sensor | null>(null)
  const [form, setForm] = useState({ ...empty, roomId: roomId ?? null as number | null })
  const [newToken, setNewToken] = useState<string | null>(null)
  const [copied, setCopied] = useState<number | null>(null)
  const [pollInterval, setPollInterval] = useState(5000)
  const [error, setError] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['sensors', roomId, page],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', { params: { page, pageSize: 20, activeOnly: true, ...(roomId ? { roomId } : {}) } }).then(r => r.data),
    refetchInterval: pollInterval,
  })
  const sensors = data?.items ?? []

  const { data: roomsData } = useQuery({
    queryKey: ['rooms-lookup'],
    queryFn: () => api.get<PagedResult<Room>>('/rooms', { params: { pageSize: 200 } }).then(r => r.data?.items ?? []),
  })
  const rooms: Room[] = roomsData ?? []

  const invalidate = () => qc.invalidateQueries({ queryKey: ['sensors'] })

  const createMut = useMutation({
    mutationFn: (d: typeof form) => api.post('/sensors', { roomId: Number(d.roomId), serialNumber: d.serialNumber, model: d.model || null, locationDesc: d.locationDesc || null, firmwareVer: d.firmwareVer || null, nvsSecret: d.nvsSecret || null }),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("Sensor yaratishda xatolik yuz berdi"),
  })

  const editMut = useMutation({
    mutationFn: (d: typeof form) => api.put(`/sensors/${selected!.id}`, { roomId: d.roomId || null, locationDesc: d.locationDesc || null, firmwareVer: d.firmwareVer || null }),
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
    setForm({ roomId: s.roomId, serialNumber: s.serialNumber, model: s.model ?? 'DHT22', locationDesc: s.locationDesc ?? '', firmwareVer: '', nvsSecret: '' })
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
  const online = sensors.filter(s => s.isOnline).length

  function formatReading(val: number | null | undefined, unit: string) {
    if (val == null) return '—'
    return `${val.toFixed(1)}${unit}`
  }

  function formatTime(ts: string | null | undefined) {
    if (!ts) return '—'
    const d = new Date(ts)
    return d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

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
        {buildingName && (
          <>
            <span>/</span>
            <Link to={`/rooms?buildingName=${encodeURIComponent(buildingName)}${orgName ? `&orgName=${encodeURIComponent(orgName)}` : ''}`} className="hover:text-white transition-colors">{buildingName}</Link>
          </>
        )}
        {roomName && <><span>/</span><span className="text-white">{roomName}</span></>}
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Sensorlar</h1>
          <p className="text-gray-400 text-sm mt-1">{data?.totalCount ?? 0} ta sensor — <span className="text-green-400">{online} online</span></p>
        </div>
        <div className="flex items-center gap-3">
          {/* Polling interval selector */}
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-gray-400" />
            <select
              value={pollInterval}
              onChange={e => setPollInterval(Number(e.target.value))}
              className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
            >
              {POLL_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          {canCreate && (
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
              <Plus size={16} /> Qo'shish
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-900/40 border border-red-700 rounded-lg text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-white ml-4">✕</button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="bg-gray-800 rounded-xl h-16 animate-pulse border border-gray-700" />)}
        </div>
      ) : sensors.length === 0 ? (
        <div className="text-center py-20 text-gray-500">Hali sensor yo'q</div>
      ) : (
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">Holat</th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">Serial / Model</th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">Joylashuv</th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">
                  <span className="flex items-center gap-1"><Thermometer size={11} /> Harorat</span>
                </th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">
                  <span className="flex items-center gap-1"><Droplets size={11} /> Namlik</span>
                </th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase px-5 py-3">Token</th>
                <th className="text-right text-xs font-medium text-gray-400 uppercase px-5 py-3">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {sensors.map(s => (
                <tr key={s.id} className="hover:bg-gray-700/30 transition-colors">
                  <td className="px-5 py-3">
                    {s.isOnline ? (
                      <span className="inline-flex items-center gap-1 text-xs bg-green-900/40 text-green-400 px-2 py-0.5 rounded-full">
                        <Activity size={10} /> Online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs bg-gray-700 text-gray-400 px-2 py-0.5 rounded-full">
                        <WifiOff size={10} /> Oflayn
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-white text-sm font-mono font-medium">{s.serialNumber}</p>
                    <p className="text-gray-500 text-xs">{s.model ?? '—'}</p>
                  </td>
                  <td className="px-5 py-3">
                    {s.roomId == null ? (
                      <span className="inline-flex items-center text-xs bg-yellow-900/40 text-yellow-400 px-2 py-0.5 rounded-full">Biriktirilmagan</span>
                    ) : (
                      <p className="text-gray-300 text-sm">{s.roomName ?? '—'}</p>
                    )}
                    <p className="text-gray-500 text-xs">{s.locationDesc ?? '—'}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className={`text-sm font-medium ${s.latestTemp != null ? 'text-orange-400' : 'text-gray-600'}`}>
                      {formatReading(s.latestTemp, '°C')}
                    </p>
                    {s.latestReadingAt && (
                      <p className="text-gray-600 text-xs">{formatTime(s.latestReadingAt)}</p>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <p className={`text-sm font-medium ${s.latestHumidity != null ? 'text-blue-400' : 'text-gray-600'}`}>
                      {formatReading(s.latestHumidity, '%')}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-400 truncate max-w-32">{s.token}</span>
                      <button onClick={() => copyText(s.token, s.id)} className="text-gray-500 hover:text-white transition-colors flex-shrink-0">
                        {copied === s.id ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                      </button>
                      {isOperatorUp && (
                        <button onClick={() => openToken(s)} className="text-gray-500 hover:text-yellow-400 transition-colors flex-shrink-0" title="Tokenni yangilash">
                          <RefreshCw size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2 justify-end">
                      {canCreate && (
                        <button onClick={() => openEdit(s)} className="flex items-center gap-1 px-2.5 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">
                          <Pencil size={11} /> Tahrir
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => { setSelected(s); setModal('delete') }} className="flex items-center gap-1 px-2.5 py-1 text-xs bg-red-900/40 hover:bg-red-900/70 rounded-lg text-red-400 transition-colors">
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
                <label className="text-xs text-gray-400 mb-1 block">Xona *</label>
                <select value={form.roomId ?? ''} onChange={f('roomId')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="">— tanlang —</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.building?.name ? `${r.building.name} — ` : ''}{r.name}</option>)}
                </select>
              </div>
            )}
            {modal === 'edit' && (
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Xona</label>
                <select value={form.roomId ?? ''} onChange={f('roomId')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="">— biriktirilmagan —</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.building?.name ? `${r.building.name} — ` : ''}{r.name}</option>)}
                </select>
              </div>
            )}
            {modal === 'create' && (
              <>
                <SField label="Seriya raqami *" value={form.serialNumber} onChange={f('serialNumber')} placeholder="SN-001" />
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Model</label>
                  <select value={form.model} onChange={f('model')} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                    <option value="DHT22">DHT22</option>
                    <option value="DHT11">DHT11</option>
                    <option value="SHT31">SHT31</option>
                    <option value="BME280">BME280</option>
                    <option value="other">Boshqa</option>
                  </select>
                </div>
                <SField label="Dastur versiyasi" value={form.firmwareVer} onChange={f('firmwareVer')} placeholder="1.0.0" />
                <SField label="NVS Secret (ESP32 uchun)" value={form.nvsSecret} onChange={f('nvsSecret')} placeholder="esp32_device_secret_2026" />
              </>
            )}
            <SField label="Joylashuv tavsifi" value={form.locationDesc} onChange={f('locationDesc')} placeholder="Devor, janub tomoni" />
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
              <button
                onClick={() => modal === 'create' ? createMut.mutate(form) : editMut.mutate(form)}
                disabled={modal === 'create' ? (!form.serialNumber || (!roomId && !form.roomId) || isBusy) : isBusy}
                className="flex-1 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white transition-colors">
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
              <p className="text-sm text-gray-400">Yangi token yaratildi. Uni qurilmaga kiriting:</p>
              <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                <span className="text-sm font-mono text-green-400 flex-1 break-all">{newToken}</span>
                <button onClick={() => copyText(newToken, -1)} className="text-gray-400 hover:text-white flex-shrink-0">
                  {copied === -1 ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                </button>
              </div>
              <button onClick={() => setModal(null)} className="w-full py-2 text-sm bg-blue-600 hover:bg-blue-700 rounded-lg text-white transition-colors">Yopish</button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-gray-300 text-sm"><span className="font-semibold text-white">{selected.serialNumber}</span> sensori uchun token yangilanadi. Eski token ishlamay qoladi.</p>
              <div className="flex gap-3">
                <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
                <button onClick={() => tokenMut.mutate()} disabled={tokenMut.isPending} className="flex-1 py-2 text-sm bg-yellow-600 hover:bg-yellow-700 disabled:opacity-50 rounded-lg text-white transition-colors">
                  {tokenMut.isPending ? '...' : 'Yangilash'}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-gray-300 text-sm mb-5"><span className="font-semibold text-white">{selected.serialNumber}</span> sensorini nofaol qilasizmi?</p>
          <div className="flex gap-3">
            <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors">Bekor</button>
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
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input value={value} onChange={onChange} placeholder={placeholder}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
    </div>
  )
}
