import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { Organization, Building, Room, PagedResult } from '../types/index'
import { useThemeStore } from '../store/theme'
import {
  Building2, Home, DoorOpen, ChevronRight, Search,
  Activity, MapPin, Layers, Users, Wifi, WifiOff,
  ChevronLeft, Hash,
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
          { label: 'Binolar',  val: org.buildingsCount, icon: Home,    color: '#1e40af' },
          { label: 'Sensorlar',val: org.totalSensors,   icon: Wifi,    color: '#0891b2' },
          { label: 'Faol',     val: org.activeSensors,  icon: Activity,color: '#16a34a' },
          { label: 'Tur',      val: org.type?.name ?? '—', icon: Hash, color: '#7c3aed' },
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
          { label: 'Qavatlar',  val: b.floors,           icon: Layers,   color: '#0369a1' },
          { label: 'Xonalar',   val: b.roomsCount,       icon: DoorOpen, color: '#0891b2' },
          { label: 'Sensorlar', val: b.totalSensors,     icon: Wifi,     color: '#0369a1' },
          { label: 'Faol',      val: b.activeSensors,    icon: Activity, color: '#16a34a' },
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
function RoomDetail({ r, dark, card, txt, sub, divider }: {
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
          { label: 'Qavat',     val: r.floor,       icon: Layers,   color: '#0891b2' },
          { label: 'Sensorlar', val: r.totalSensors,icon: Wifi,     color: '#0369a1' },
          { label: 'Faol',      val: r.activeSensors,icon: Activity, color: '#16a34a' },
          { label: 'Tur',       val: r.roomType ?? '—', icon: Hash, color: '#7c3aed' },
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
  message: string
  sub: string
  color: string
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

// ── Main page ─────────────────────────────────────────────────────────────────
export default function InfratuzilmaPage() {
  const { dark, card, txt, sub, divider, hover } = useThemeVars()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()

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
    queryFn:  () => api.get<PagedResult<Organization>>('/organizations', {
      params: { pageSize: 100, activeOnly: true },
    }).then(r => r.data),
  })
  const allOrgs = orgsData?.items ?? []

  const { data: buildingsData, isLoading: buildingsLoading } = useQuery({
    queryKey: ['infra-buildings', orgId],
    queryFn:  () => api.get<PagedResult<Building>>('/buildings', {
      params: { orgId, pageSize: 100 },
    }).then(r => r.data),
    enabled: !!orgId,
  })
  const allBuildings = buildingsData?.items ?? []

  const { data: roomsData, isLoading: roomsLoading } = useQuery({
    queryKey: ['infra-rooms', buildingId],
    queryFn:  () => api.get<PagedResult<Room>>('/rooms', {
      params: { buildingId, pageSize: 100 },
    }).then(r => r.data),
    enabled: !!buildingId,
  })
  const allRooms = roomsData?.items ?? []

  // ── Derived ──
  const selectedOrg      = allOrgs.find(o => o.id === orgId)      ?? null
  const selectedBuilding = allBuildings.find(b => b.id === buildingId) ?? null

  const level = buildingId ? 'rooms' : orgId ? 'buildings' : 'orgs'

  const q = search.toLowerCase()
  const filteredOrgs      = useMemo(() => allOrgs.filter(o => !q || o.name.toLowerCase().includes(q)), [allOrgs, q])
  const filteredBuildings = useMemo(() => allBuildings.filter(b => !q || b.name.toLowerCase().includes(q)), [allBuildings, q])
  const filteredRooms     = useMemo(() => allRooms.filter(r => !q || r.name.toLowerCase().includes(q)), [allRooms, q])

  const isLoading = orgsLoading || buildingsLoading || roomsLoading

  // ── Breadcrumb ──
  const crumbs = [
    { label: 'Tashkilotlar', onClick: () => navigate('/infratuzilma') },
    ...(selectedOrg ? [{ label: selectedOrg.name, onClick: () => setParams({ orgId: String(orgId!) }) }] : []),
    ...(selectedBuilding ? [{ label: selectedBuilding.name, onClick: () => {} }] : []),
  ]

  // ── List content ──
  const levelMeta = {
    orgs: {
      icon: Building2, color: '#1e40af', emptyMsg: 'Tashkilot topilmadi',
      emptySubMsg: orgsLoading ? 'Yuklanmoqda...' : 'Hech qanday tashkilot mavjud emas',
    },
    buildings: {
      icon: Home, color: '#0369a1', emptyMsg: 'Bino topilmadi',
      emptySubMsg: buildingsLoading ? 'Yuklanmoqda...' : "Bu tashkilotda bino mavjud emas",
    },
    rooms: {
      icon: DoorOpen, color: '#0891b2', emptyMsg: 'Xona topilmadi',
      emptySubMsg: roomsLoading ? 'Yuklanmoqda...' : "Bu binoda xona mavjud emas",
    },
  }[level]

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

        {/* Stats */}
        <div className="flex items-center gap-3">
          <Chip icon={Building2} val={`${allOrgs.length} tashkilot`}    color="#1e40af" />
          {orgId && <Chip icon={Home}     val={`${allBuildings.length} bino`}  color="#0369a1" />}
          {buildingId && <Chip icon={DoorOpen} val={`${allRooms.length} xona`} color="#0891b2" />}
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
          </div>

          {/* Level label */}
          <div className={`px-3 pb-1 text-xs font-semibold ${sub}`}
            style={{ letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: 10 }}>
            {level === 'orgs' ? 'Tashkilotlar' : level === 'buildings' ? `${selectedOrg?.name ?? ''} — Binolar` : `${selectedBuilding?.name ?? ''} — Xonalar`}
          </div>

          {/* Items */}
          <div className={`flex-1 overflow-y-auto divide-y`}
            style={{ borderColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}>
            {isLoading && (
              <div className={`p-6 text-center text-xs ${sub}`}>Yuklanmoqda...</div>
            )}

            {/* ORGS */}
            {level === 'orgs' && !orgsLoading && (
              filteredOrgs.length === 0
                ? <EmptyState icon={Building2} message={levelMeta.emptyMsg} sub={levelMeta.emptySubMsg} color={levelMeta.color} />
                : filteredOrgs.map(org => (
                  <button key={org.id} onClick={() => selectOrg(org)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${hover}
                      ${orgId === org.id ? (dark ? 'bg-blue-900/20' : 'bg-blue-50') : ''}`}>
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
                ))
            )}

            {/* BUILDINGS */}
            {level === 'buildings' && !buildingsLoading && (
              filteredBuildings.length === 0
                ? <EmptyState icon={Home} message={levelMeta.emptyMsg} sub={levelMeta.emptySubMsg} color={levelMeta.color} />
                : filteredBuildings.map(b => (
                  <button key={b.id} onClick={() => selectBuilding(b)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${hover}
                      ${buildingId === b.id ? (dark ? 'bg-blue-900/20' : 'bg-blue-50') : ''}`}>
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
                ))
            )}

            {/* ROOMS */}
            {level === 'rooms' && !roomsLoading && (
              filteredRooms.length === 0
                ? <EmptyState icon={DoorOpen} message={levelMeta.emptyMsg} sub={levelMeta.emptySubMsg} color={levelMeta.color} />
                : filteredRooms.map(r => (
                  <div key={r.id}
                    className={`flex items-center gap-2.5 px-3 py-2.5 border-b last:border-0 ${divider}`}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: dark ? 'rgba(8,145,178,0.18)' : '#cffafe' }}>
                      <DoorOpen size={14} style={{ color: '#0891b2' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-semibold truncate ${txt}`}>{r.name}</div>
                      <div className={`text-xs ${sub}`} style={{ fontSize: 10 }}>
                        {r.floor}-qavat{r.roomNumber ? ` · №${r.roomNumber}` : ''} · {r.totalSensors} sensor
                      </div>
                    </div>
                    {r.activeSensors > 0
                      ? <Wifi size={11} style={{ color: '#16a34a', flexShrink: 0 }} />
                      : <WifiOff size={11} style={{ color: '#94a3b8', flexShrink: 0 }} />
                    }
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
                  { Icon: Home,      color: '#0369a1', bg: dark ? 'rgba(3,105,161,0.15)' : '#e0f2fe', label: 'Binolar',      val: allOrgs.reduce((s, o) => s + o.buildingsCount, 0) },
                  { Icon: DoorOpen,  color: '#0891b2', bg: dark ? 'rgba(8,145,178,0.15)' : '#cffafe', label: 'Sensorlar',    val: allOrgs.reduce((s, o) => s + o.totalSensors, 0) },
                ].map(({ Icon, color, bg, label, val }) => (
                  <div key={label} className="flex flex-col items-center gap-2">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                      style={{ background: bg }}>
                      <Icon size={28} style={{ color }} />
                    </div>
                    <div className={`text-xl font-bold ${txt}`}>{val}</div>
                    <div className={`text-xs ${sub}`}>{label}</div>
                  </div>
                ))}
              </div>
              <p className={`text-sm ${sub} mt-2`}>Batafsil ko'rish uchun tashkilotni tanlang</p>
            </div>
          )}

          {/* Buildings grid (when org selected, no building) */}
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

          {/* Rooms grid (when building selected) */}
          {selectedBuilding && allRooms.length > 0 && (
            <div className={`backdrop-blur-md border rounded-2xl shadow-sm ${card}`}>
              <div className={`px-4 py-3 border-b text-xs font-semibold ${txt} ${divider}`}>
                {selectedBuilding.name} — Xonalar ro'yxati
              </div>
              <div className="grid grid-cols-2 gap-0 divide-y"
                style={{ borderColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}>
                {allRooms.map(r => (
                  <div key={r.id}
                    className={`flex items-center gap-2.5 px-4 py-3 border-b ${divider}`}>
                    <DoorOpen size={14} style={{ color: '#0891b2', flexShrink: 0 }} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-semibold truncate ${txt}`}>{r.name}</div>
                      <div className={`text-xs ${sub}`} style={{ fontSize: 10 }}>
                        {r.floor}-qavat{r.roomNumber ? ` · №${r.roomNumber}` : ''} · {r.totalSensors} sensor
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

          {/* Room detail panel */}
          {selectedBuilding && (
            <div className={`backdrop-blur-md border rounded-2xl shadow-sm p-4 ${card}`}>
              <p className={`text-xs ${sub} text-center`}>
                {allRooms.length > 0
                  ? `${allRooms.length} xona mavjud · umumiy ${allRooms.reduce((s, r) => s + r.totalSensors, 0)} sensor`
                  : 'Bu binoda hali xonalar kiritilmagan'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
