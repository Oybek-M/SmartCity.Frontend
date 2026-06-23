import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  TreePine, Bot, AlertTriangle,
  CheckCircle2, Clock, Filter, Mic, BarChart2, ChevronRight,
  DollarSign, Hammer, ShieldCheck, Leaf, Info, Search,
  MapPin, Flower2, Truck, Loader2,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import ModuleMap from '../components/ModuleMap'
import { api } from '../lib/api'

// ── Types ─────────────────────────────────────────────────────────────────────
interface ObodonStatistic {
  id: number; year: number
  irrigatedLandHa?: number; treeCount?: number; flowerCount?: number
  vehicleTotal?: number; vehicleWorking?: number
}
interface Cemetery {
  id: number; name: string; district: string; address?: string
  lat?: number; lon?: number; areaHa?: number; graveCount?: number
  managerName?: string; managerPhone?: string; notes?: string
}
interface CemeteryPage { total: number; page: number; pageSize: number; items: Cemetery[] }
interface ObodonProject {
  id: number; name: string; type?: string; status: string
  progress: number; budget?: number; spent?: number
  location?: string; lat?: number; lon?: number
  deadline?: string; responsible?: string
}
interface ProtectedTree {
  id: number; treeType: string; location?: string; age?: number
  heightM?: number; trunkCm?: number; status: string
  reason?: string; ecoNumber?: string; lat?: number; lon?: number
}

// ── Color configs (backend status keys) ──────────────────────────────────────
const HOLAT_CLR: Record<string, { dot: string; bg: string; text: string }> = {
  active:    { dot: '#3b82f6', bg: '#eff6ff', text: 'Jarayonda'   },
  completed: { dot: '#22c55e', bg: '#f0fdf4', text: 'Tugatilgan'  },
  planned:   { dot: '#8b5cf6', bg: '#f5f3ff', text: 'Rejalashgan' },
  delayed:   { dot: '#ef4444', bg: '#fef2f2', text: 'Kechikish'   },
}
const HOLAT_FALLBACK = { dot: '#94a3b8', bg: '#f8fafc', text: '—' }

const TREE_HOLAT: Record<string, { dot: string; bg: string; text: string }> = {
  healthy:  { dot: '#22c55e', bg: '#f0fdf4', text: "Sog'lom"      },
  at_risk:  { dot: '#f59e0b', bg: '#fffbeb', text: 'Xavf ostida'  },
  sick:     { dot: '#f97316', bg: '#fff7ed', text: 'Kasalmand'     },
  removed:  { dot: '#ef4444', bg: '#fef2f2', text: "Yo'q qilingan" },
}
const TREE_FALLBACK = { dot: '#22c55e', bg: '#f0fdf4', text: 'Noma\'lum' }

function fmt(n?: number | null) {
  if (n == null) return '—'
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} mln`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)} ming`
  return String(n)
}

function Spin({ sub }: { sub: string }) {
  return (
    <div className={`flex items-center justify-center h-32 gap-2 ${sub}`}>
      <Loader2 size={18} className="animate-spin opacity-50" />
      <span className="text-xs">Yuklanmoqda...</span>
    </div>
  )
}

// ── Statistika Tab ────────────────────────────────────────────────────────────
function StatistikaTab({ dark, card, txt, sub, divider }: {
  dark: boolean; card: string; txt: string; sub: string; divider: string
}) {
  const { data: stat, isLoading } = useQuery<ObodonStatistic>({
    queryKey: ['obodon-statistika'],
    queryFn: () => api.get('/obodonlashtirish/statistika').then(r => r.data),
  })
  const { data: cemeteryPage } = useQuery<CemeteryPage>({
    queryKey: ['obodon-qabristonlar-count'],
    queryFn: () => api.get('/obodonlashtirish/qabristonlar?page=1&pageSize=1').then(r => r.data),
  })

  const kpis = [
    {
      label: "Sug'oriladigan yer",
      val: stat?.irrigatedLandHa != null ? `${stat.irrigatedLandHa} ga` : '—',
      icon: MapPin, color: '#3b82f6',
      bg: dark ? 'rgba(59,130,246,0.15)' : '#eff6ff',
      desc: '2026-yil ma\'lumoti',
    },
    {
      label: 'Daraxtlar',
      val: stat?.treeCount != null ? fmt(stat.treeCount) : '—',
      icon: TreePine, color: '#16a34a',
      bg: dark ? 'rgba(22,163,74,0.15)' : '#f0fdf4',
      desc: 'Barcha tumanlar',
    },
    {
      label: 'Gullar',
      val: stat?.flowerCount != null ? fmt(stat.flowerCount) : '—',
      icon: Flower2, color: '#ec4899',
      bg: dark ? 'rgba(236,72,153,0.15)' : '#fdf2f8',
      desc: 'Ekilgan gullar',
    },
    {
      label: 'Avtomobillar',
      val: stat?.vehicleTotal != null
        ? `${stat.vehicleWorking ?? 0}/${stat.vehicleTotal}`
        : '—',
      icon: Truck, color: '#f59e0b',
      bg: dark ? 'rgba(245,158,11,0.15)' : '#fffbeb',
      desc: 'Ishlamoqda / Jami',
    },
    {
      label: 'Qabristonlar',
      val: cemeteryPage?.total != null ? String(cemeteryPage.total) : '—',
      icon: MapPin, color: '#8b5cf6',
      bg: dark ? 'rgba(139,92,246,0.15)' : '#f5f3ff',
      desc: 'Ro\'yxatga olingan',
    },
  ]

  return (
    <div className="flex-1 flex flex-col gap-4 overflow-auto">
      {isLoading ? <Spin sub={sub} /> : (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-5 gap-3">
            {kpis.map(k => (
              <div key={k.label} className={`backdrop-blur-md border rounded-xl p-4 shadow-sm ${card}`}>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: k.bg }}>
                    <k.icon size={18} style={{ color: k.color }} />
                  </div>
                  <div className={`text-xs ${sub}`}>{k.label}</div>
                </div>
                <div className="text-2xl font-bold" style={{ color: k.color }}>{k.val}</div>
                <div className={`text-xs mt-1 ${sub}`}>{k.desc}</div>
              </div>
            ))}
          </div>

          {/* Yil info */}
          {stat && (
            <div className={`backdrop-blur-md border rounded-xl p-4 shadow-sm ${card}`}>
              <div className={`text-sm font-semibold mb-3 ${txt}`}>
                {stat.year}-yil obodonlashtirish ko'rsatkichlari
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className={`text-xs font-semibold mb-2 ${sub}`}>Avtomobil parki</div>
                  {stat.vehicleTotal != null && (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-3 rounded-full overflow-hidden"
                        style={{ background: dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                        <div className="h-full rounded-full"
                          style={{
                            width: `${Math.round(((stat.vehicleWorking ?? 0) / stat.vehicleTotal) * 100)}%`,
                            background: '#22c55e',
                          }} />
                      </div>
                      <span className={`text-xs font-bold ${txt}`}>
                        {Math.round(((stat.vehicleWorking ?? 0) / stat.vehicleTotal) * 100)}%
                      </span>
                    </div>
                  )}
                  <div className={`text-xs mt-1 ${sub}`}>
                    {stat.vehicleWorking} ta ishlamoqda, {(stat.vehicleTotal ?? 0) - (stat.vehicleWorking ?? 0)} ta ta'mirda
                  </div>
                </div>
                <div>
                  <div className={`text-xs font-semibold mb-2 ${sub}`}>Ma'lumot manbai</div>
                  <div className={`text-xs ${sub} leading-relaxed`}>
                    Andijon viloyati obodonlashtirish bo'limi {stat.year}-yil hisoboti
                    asosida kiritilgan. Ma'lumotlar Excel import orqali yangilanadi.
                  </div>
                </div>
              </div>
            </div>
          )}

          {!stat && !isLoading && (
            <div className={`text-center py-12 ${sub}`}>
              <TreePine size={40} className="mx-auto mb-3 opacity-20" />
              <div className="text-sm">Ma'lumot topilmadi</div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Qabristonlar Tab ──────────────────────────────────────────────────────────
function QabristonlarTab({ dark, card, txt, sub, divider }: {
  dark: boolean; card: string; txt: string; sub: string; divider: string
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [search, setSearch]         = useState('')
  const [district, setDistrict]     = useState('')
  const [page, setPage]             = useState(1)
  const PAGE_SIZE = 15

  const { data: geoData = [] } = useQuery<Cemetery[]>({
    queryKey: ['obodon-geo'],
    queryFn: () => api.get('/obodonlashtirish/qabristonlar/all-geo').then(r => r.data),
  })
  const { data: districts = [] } = useQuery<string[]>({
    queryKey: ['obodon-districts'],
    queryFn: () => api.get('/obodonlashtirish/qabristonlar/districts').then(r => r.data),
  })
  const { data: pageData, isLoading } = useQuery<CemeteryPage>({
    queryKey: ['obodon-qabristonlar', page, search, district],
    queryFn: () => api.get('/obodonlashtirish/qabristonlar', {
      params: { page, pageSize: PAGE_SIZE, search: search || undefined, district: district || undefined },
    }).then(r => r.data),
    placeholderData: prev => prev,
  })

  const markers = geoData
    .filter(c => c.lat != null && c.lon != null)
    .map(c => ({
      id: c.id,
      coords: [c.lat!, c.lon!] as [number, number],
      color: '#8b5cf6',
      label: c.name,
      balloonContent: `${c.name} (${c.district})`,
    }))

  const selected = pageData?.items.find(c => c.id === selectedId) ?? null
  const totalPages = pageData ? Math.ceil(pageData.total / PAGE_SIZE) : 1

  return (
    <>
      {/* LEFT */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2 overflow-auto">
        {/* KPI */}
        {[
          { label: 'Jami qabriston',  val: pageData?.total ?? '—', color: '#8b5cf6', icon: MapPin },
          { label: 'GPS bor',         val: geoData.length,          color: '#3b82f6', icon: MapPin },
          { label: 'Tumanlar soni',   val: districts.length,        color: '#22c55e', icon: TreePine },
        ].map(k => (
          <div key={k.label} className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
            <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: dark ? 'rgba(139,92,246,0.15)' : '#f5f3ff' }}>
              <k.icon size={13} style={{ color: k.color }} />
            </div>
            <div>
              <div className="text-lg font-bold leading-none" style={{ color: k.color }}>{k.val}</div>
              <div className={`text-xs mt-0.5 ${sub}`}>{k.label}</div>
            </div>
          </div>
        ))}

        {/* Tuman filter */}
        <div className={`backdrop-blur-md border rounded-xl p-2 shadow-sm flex-1 overflow-auto ${card}`}>
          <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
            <Filter size={11} className="text-violet-500" /> Tumanlar
          </div>
          <button
            onClick={() => { setDistrict(''); setPage(1) }}
            className={`w-full text-left text-xs px-2 py-1.5 rounded-lg mb-0.5 transition-colors ${
              district === '' ? 'bg-violet-500 text-white' : (dark ? 'hover:bg-white/5 text-slate-300' : 'hover:bg-slate-50 text-slate-600')
            }`}>
            Barchasi
          </button>
          {districts.map(d => (
            <button key={d}
              onClick={() => { setDistrict(d); setPage(1) }}
              className={`w-full text-left text-xs px-2 py-1.5 rounded-lg mb-0.5 transition-colors truncate ${
                district === d ? 'bg-violet-500 text-white' : (dark ? 'hover:bg-white/5 text-slate-300' : 'hover:bg-slate-50 text-slate-600')
              }`}>
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* CENTER */}
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        {/* Search */}
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
          <div className="flex items-center gap-1.5 flex-1 border rounded-lg px-2 py-1"
            style={{ borderColor: dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)', background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }}>
            <Search size={11} className={sub} />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Nom yoki tuman..."
              className={`flex-1 text-xs bg-transparent focus:outline-none ${txt}`}
            />
          </div>
          <span className={`text-xs ${sub}`}>{pageData?.total ?? 0} ta</span>
        </div>

        {/* Map */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-shrink-0 ${card}`}
          style={{ height: 200 }}>
          <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />
        </div>

        {/* Table */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-1 ${card}`}>
          <div className={`px-4 py-2 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
            <MapPin size={12} className="text-violet-500" /> Qabristonlar ro'yxati
          </div>
          {isLoading ? <Spin sub={sub} /> : (
            <>
              <div className="overflow-auto" style={{ maxHeight: 240 }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b ${divider}`}>
                      {['Nomi', 'Tuman', 'Maydon', 'Qabrlar', 'GPS'].map(h => (
                        <th key={h} className={`px-3 py-1.5 text-left font-semibold ${sub}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageData?.items.map(c => (
                      <tr key={c.id}
                        onClick={() => setSelectedId(c.id === selectedId ? null : c.id)}
                        className={`border-b cursor-pointer transition-colors ${divider} ${
                          selectedId === c.id ? 'bg-violet-500/10' : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                        }`}>
                        <td className={`px-3 py-2 font-medium ${txt}`} style={{ fontSize: 11 }}>{c.name}</td>
                        <td className={`px-3 py-2 ${sub}`} style={{ fontSize: 10.5 }}>{c.district}</td>
                        <td className={`px-3 py-2 ${sub}`}>{c.areaHa != null ? `${c.areaHa} ga` : '—'}</td>
                        <td className={`px-3 py-2 ${sub}`}>{c.graveCount ?? '—'}</td>
                        <td className="px-3 py-2">
                          <span className={`text-xs ${c.lat ? 'text-green-500' : sub}`}>
                            {c.lat ? '✓' : '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {!pageData?.items.length && (
                      <tr><td colSpan={5} className={`px-3 py-8 text-center text-xs ${sub}`}>Ma'lumot topilmadi</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {/* Pagination */}
              {totalPages > 1 && (
                <div className={`flex items-center justify-between px-3 py-2 border-t ${divider}`}>
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                    className={`text-xs px-2 py-1 rounded ${page === 1 ? 'opacity-40' : (dark ? 'hover:bg-white/10' : 'hover:bg-slate-100')} ${sub}`}>
                    ← Oldingi
                  </button>
                  <span className={`text-xs ${sub}`}>{page} / {totalPages}</span>
                  <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}
                    className={`text-xs px-2 py-1 rounded ${page === totalPages ? 'opacity-40' : (dark ? 'hover:bg-white/10' : 'hover:bg-slate-100')} ${sub}`}>
                    Keyingi →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* RIGHT */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2">
        {selected ? (
          <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}
            style={{ borderColor: '#8b5cf666' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: dark ? 'rgba(139,92,246,0.15)' : '#f5f3ff' }}>
                <MapPin size={18} style={{ color: '#8b5cf6' }} />
              </div>
              <div className={`text-xs font-bold ${txt}`} style={{ lineHeight: 1.35 }}>{selected.name}</div>
            </div>

            {[
              ['Tuman', selected.district],
              ['Manzil', selected.address],
              ['Maydon', selected.areaHa != null ? `${selected.areaHa} ga` : null],
              ["Qabrlar", selected.graveCount != null ? `${selected.graveCount} ta` : null],
              ["Mas'ul", selected.managerName],
              ['Telefon', selected.managerPhone],
            ].filter(([, v]) => v).map(([l, v]) => (
              <div key={String(l)} className={`flex items-start justify-between py-1 border-b last:border-0 ${divider}`}>
                <span className={`text-xs ${sub}`}>{l}</span>
                <span className={`text-xs font-semibold ${txt} ml-2 text-right`} style={{ maxWidth: 120 }}>{v}</span>
              </div>
            ))}

            {selected.notes && (
              <div className={`mt-2 text-xs p-2 rounded-lg ${dark ? 'bg-white/5' : 'bg-slate-50'} ${sub}`}>
                {selected.notes}
              </div>
            )}

            {selected.lat && (
              <div className={`mt-2 pt-2 border-t ${divider} font-mono text-xs ${sub}`}>
                <div>Lat: {selected.lat.toFixed(5)}</div>
                <div>Lon: {selected.lon?.toFixed(5)}</div>
              </div>
            )}
          </div>
        ) : (
          <div className={`backdrop-blur-md border rounded-xl p-5 shadow-sm flex flex-col items-center justify-center gap-3 ${card}`}
            style={{ minHeight: 200 }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: dark ? 'rgba(139,92,246,0.12)' : '#f5f3ff' }}>
              <MapPin size={22} style={{ color: '#8b5cf6', opacity: 0.5 }} />
            </div>
            <div className={`text-xs text-center ${sub}`}>
              Qabriston tanlang<br />batafsil ma'lumot uchun
            </div>
          </div>
        )}
      </div>
    </>
  )
}

// ── Loyihalar Tab ─────────────────────────────────────────────────────────────
function LoyihalarTab({ dark, card, txt, sub, divider }: {
  dark: boolean; card: string; txt: string; sub: string; divider: string
}) {
  const [selectedId, setSelectedId]   = useState<number | null>(null)
  const [filterStatus, setFilterStatus] = useState('')
  const [activeLayer, setActiveLayer]  = useState('loyihalar')

  const { data: projects = [], isLoading } = useQuery<ObodonProject[]>({
    queryKey: ['obodon-loyihalar', filterStatus],
    queryFn: () => api.get('/obodonlashtirish/loyihalar', {
      params: { status: filterStatus || undefined },
    }).then(r => r.data),
  })

  const markers = projects
    .filter(p => p.lat != null && p.lon != null)
    .map(p => {
      const cfg = HOLAT_CLR[p.status] ?? HOLAT_FALLBACK
      return {
        id: p.id,
        coords: [p.lat!, p.lon!] as [number, number],
        color: cfg.dot,
        label: `${p.name} ${p.progress}%`,
        balloonContent: `${p.name} — ${p.progress}%`,
      }
    })

  const selected = projects.find(p => p.id === selectedId) ?? null

  const LAYERS = [
    { key: 'loyihalar', label: 'Faol loyihalar', color: '#3b82f6' },
    { key: 'daraxtlar', label: 'Daraxtlar',       color: '#22c55e' },
    { key: 'parklar',   label: 'Parklar',          color: '#16a34a' },
    { key: 'maydonlar', label: 'Maydonlar',        color: '#8b5cf6' },
  ]

  const statusCounts = {
    active:    projects.filter(p => p.status === 'active').length,
    completed: projects.filter(p => p.status === 'completed').length,
    planned:   projects.filter(p => p.status === 'planned').length,
    delayed:   projects.filter(p => p.status === 'delayed').length,
  }

  return (
    <>
      {/* LEFT */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2">
        {(Object.entries(statusCounts) as [string, number][]).map(([status, cnt]) => {
          const cfg = HOLAT_CLR[status] ?? HOLAT_FALLBACK
          const icons: Record<string, typeof Hammer> = {
            active: Hammer, completed: CheckCircle2, planned: Clock, delayed: AlertTriangle,
          }
          const Ico = icons[status] ?? Hammer
          return (
            <div key={status} className={`backdrop-blur-md border rounded-xl px-3 py-2.5 shadow-sm ${card}`}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: cfg.bg }}>
                  <Ico size={15} style={{ color: cfg.dot }} />
                </div>
                <div>
                  <div className="text-xl font-bold leading-none" style={{ color: cfg.dot }}>{cnt}</div>
                  <div className={`text-xs mt-0.5 ${sub}`}>{cfg.text}</div>
                </div>
              </div>
            </div>
          )
        })}

        <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm flex-1 ${card}`}>
          <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
            <AlertTriangle size={11} className="text-red-500" /> Kechikish xavfi
          </div>
          {projects.filter(p => p.status === 'delayed' || (p.status === 'active' && p.progress < 30)).length === 0 ? (
            <div className={`text-xs text-center py-4 ${sub}`}>Hozircha yo'q</div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {projects.filter(p => p.status === 'delayed' || (p.status === 'active' && p.progress < 30)).map(p => {
                const cfg = HOLAT_CLR[p.status] ?? HOLAT_FALLBACK
                return (
                  <button key={p.id}
                    onClick={() => setSelectedId(p.id === selectedId ? null : p.id)}
                    className={`flex items-center gap-2 text-left p-2 rounded-lg transition-all ${
                      selectedId === p.id ? 'bg-blue-500/15 ring-1 ring-blue-500/40' : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                    }`}>
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.dot }} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-semibold truncate ${txt}`}>{p.name}</div>
                      <div className={`text-xs ${sub}`}>{p.progress}%</div>
                    </div>
                    <ChevronRight size={11} className="text-slate-400 flex-shrink-0" />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* CENTER */}
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        {/* Layer toggles */}
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex flex-wrap gap-1.5 ${card}`}>
          {LAYERS.map(l => (
            <button key={l.key} onClick={() => setActiveLayer(l.key)}
              className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
              style={{
                background: activeLayer === l.key ? l.color : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: activeLayer === l.key ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}>
              {l.label}
            </button>
          ))}
        </div>

        {/* Map */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-shrink-0 relative ${card}`}
          style={{ height: 200 }}>
          <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />
          {markers.length === 0 && (
            <div className={`absolute inset-0 flex items-center justify-center text-xs ${sub}`}>
              GPS koordinatalari yo'q
            </div>
          )}
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-2 flex-shrink-0">
          {[
            { label: 'Jami loyiha', val: String(projects.length), icon: TreePine,     color: '#3b82f6' },
            { label: 'Jami byudjet', val: projects.reduce((s, p) => s + (p.budget ?? 0), 0) > 0
                ? `${(projects.reduce((s, p) => s + (p.budget ?? 0), 0) / 1e9).toFixed(1)}B` : '—',
              icon: DollarSign, color: '#8b5cf6' },
            { label: "O'rtacha bajarildi", val: projects.length > 0
                ? `${Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length)}%` : '—',
              icon: BarChart2, color: '#22c55e' },
          ].map(s => (
            <div key={s.label} className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
              <s.icon size={13} style={{ color: s.color }} />
              <div>
                <div className={`text-sm font-bold ${txt}`}>{s.val}</div>
                <div className={`text-xs ${sub}`}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-1 ${card}`}>
          <div className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
            <TreePine size={13} className="text-blue-600" /> Loyihalar portfeli
          </div>
          {isLoading ? <Spin sub={sub} /> : (
            <div className="overflow-auto" style={{ maxHeight: 200 }}>
              <table className="w-full text-xs">
                <thead>
                  <tr className={`border-b ${divider}`}>
                    {['Loyiha', 'Holat', 'Bajarildi', 'Muddat', "Mas'ul"].map(h => (
                      <th key={h} className={`px-3 py-1.5 text-left font-semibold ${sub}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {projects.map(p => {
                    const cfg = HOLAT_CLR[p.status] ?? HOLAT_FALLBACK
                    return (
                      <tr key={p.id}
                        onClick={() => setSelectedId(p.id === selectedId ? null : p.id)}
                        className={`border-b cursor-pointer transition-colors ${divider} ${
                          selectedId === p.id ? 'bg-blue-500/10' : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                        }`}>
                        <td className={`px-3 py-2 font-medium ${txt}`}>{p.name}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: cfg.bg, color: cfg.dot }}>
                            {cfg.text}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <div className="w-12 h-1.5 rounded-full overflow-hidden"
                              style={{ background: dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                              <div className="h-full rounded-full"
                                style={{ width: `${p.progress}%`, background: cfg.dot }} />
                            </div>
                            <span className={`font-semibold ${txt}`}>{p.progress}%</span>
                          </div>
                        </td>
                        <td className={`px-3 py-2 ${sub}`}>
                          {p.deadline ? p.deadline.slice(0, 10) : '—'}
                        </td>
                        <td className={`px-3 py-2 ${sub}`}>{p.responsible ?? '—'}</td>
                      </tr>
                    )
                  })}
                  {!projects.length && (
                    <tr><td colSpan={5} className={`px-3 py-8 text-center text-xs ${sub}`}>
                      Loyihalar yo'q. Excel import orqali qo'shing.
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected detail */}
        {selected && (() => {
          const cfg = HOLAT_CLR[selected.status] ?? HOLAT_FALLBACK
          return (
            <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}
              style={{ borderColor: cfg.dot + '66' }}>
              <div className="flex items-center justify-between mb-2">
                <div className={`text-sm font-bold ${txt}`}>{selected.name}</div>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: cfg.bg, color: cfg.dot }}>{cfg.text}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['Joylashuv', selected.location],
                  ['Byudjet', selected.budget ? fmt(selected.budget) : null],
                  ['Sarflangan', selected.spent ? fmt(selected.spent) : null],
                  ['Muddat', selected.deadline ? selected.deadline.slice(0, 10) : null],
                  ["Mas'ul", selected.responsible],
                  ['Bajarildi', `${selected.progress}%`],
                ].map(([l, v]) => (
                  <div key={String(l)} className={`p-2 rounded-lg ${dark ? 'bg-white/5' : 'bg-slate-50'}`}>
                    <div className={`text-xs ${sub}`}>{l}</div>
                    <div className={`text-xs font-semibold ${txt}`}>{v ?? '—'}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex-1 h-2 rounded-full overflow-hidden"
                  style={{ background: dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${selected.progress}%`, background: cfg.dot }} />
                </div>
                <span className={`text-xs font-bold ${txt}`}>{selected.progress}%</span>
              </div>
            </div>
          )
        })()}
      </div>

      {/* RIGHT */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2">
        {/* AI assistant */}
        <div className="backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-1"
          style={{
            background: dark ? 'rgba(30,58,138,0.25)' : '#eff6ff',
            borderColor: dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.25)',
          }}>
          <div className="px-3 py-2.5 flex items-center gap-2 border-b"
            style={{ borderColor: dark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.2)' }}>
            <div className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{ background: dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.12)' }}>
              <Bot size={13} className="text-blue-600" />
            </div>
            <span className={`text-xs font-semibold ${txt}`}>AI Obodonlashtirish</span>
            <span className="ml-auto text-xs px-1.5 py-0.5 rounded-full font-medium"
              style={{ background: dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>
              Demo
            </span>
          </div>
          <div className="p-3">
            <div className={`text-xs font-semibold mb-2 ${sub}`}>Tez havolalar</div>
            {[
              "Kechikayotgan loyihalar",
              "Eng katta byudjetli loyiha",
              "Bugungi hodisalar",
            ].map((t, i) => (
              <button key={i} className="w-full text-left text-xs px-2 py-1.5 rounded-lg mb-1 flex items-center gap-2"
                style={{ background: dark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.07)', color: dark ? '#93c5fd' : '#1d4ed8' }}>
                <span className="text-blue-500">›</span> {t}
              </button>
            ))}
            <div className="flex gap-1.5 mt-3">
              <input placeholder="Savol yozing..."
                className="flex-1 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none"
                style={{
                  background: dark ? 'rgba(15,23,42,0.6)' : 'rgba(255,255,255,0.8)',
                  border: `1px solid ${dark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.2)'}`,
                  color: dark ? '#e2e8f0' : '#1e293b',
                }} />
              <button className="p-1.5 rounded-lg" style={{ background: '#3b82f6' }}>
                <Mic size={12} color="#fff" />
              </button>
            </div>
          </div>
        </div>

        {/* Loyiha holati umumiy */}
        <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
          <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
            <TreePine size={11} className="text-blue-600" /> Holat bo'yicha
          </div>
          {Object.entries(HOLAT_CLR).map(([k, v]) => {
            const cnt = projects.filter(p => p.status === k).length
            return (
              <div key={k} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${divider}`}>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: v.dot }} />
                  <span className={`text-xs ${sub}`}>{v.text}</span>
                </div>
                <span className={`text-xs font-bold ${txt}`}>{cnt}</span>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

// ── Daraxtlar Tab ─────────────────────────────────────────────────────────────
function DaraxtlarTab({ dark, card, txt, sub, divider }: {
  dark: boolean; card: string; txt: string; sub: string; divider: string
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [filterStatus, setFilterStatus] = useState('barchasi')
  const [search, setSearch]             = useState('')

  const { data: trees = [], isLoading } = useQuery<ProtectedTree[]>({
    queryKey: ['obodon-daraxtlar'],
    queryFn: () => api.get('/obodonlashtirish/daraxtlar').then(r => r.data),
  })

  const filtered = trees.filter(t => {
    const matchStatus = filterStatus === 'barchasi' || t.status === filterStatus
    const matchSearch = search === '' ||
      t.treeType.toLowerCase().includes(search.toLowerCase()) ||
      (t.location ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (t.ecoNumber ?? '').toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchSearch
  })

  const selected = trees.find(t => t.id === selectedId) ?? null

  const kpiGroups = Object.entries(TREE_HOLAT).map(([k, v]) => ({
    label: v.text, val: trees.filter(t => t.status === k).length, color: v.dot,
    bg: dark ? v.bg.replace('#', 'rgba(') + '22)' : v.bg,
  }))

  const markers = trees
    .filter(t => t.lat != null && t.lon != null)
    .map(t => {
      const cfg = TREE_HOLAT[t.status] ?? TREE_FALLBACK
      return {
        id: t.id,
        coords: [t.lat!, t.lon!] as [number, number],
        color: cfg.dot,
        label: `${t.ecoNumber ?? ''}: ${t.treeType.split(' ')[0]}`,
        balloonContent: `${t.ecoNumber} — ${t.treeType} (${t.age} yil)`,
      }
    })

  return (
    <>
      {/* LEFT */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2 overflow-auto">
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: dark ? 'rgba(22,163,74,0.15)' : '#f0fdf4' }}>
            <ShieldCheck size={13} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <div className="text-lg font-bold leading-none" style={{ color: '#16a34a' }}>{trees.length}</div>
            <div className={`text-xs mt-0.5 ${sub}`}>Jami daraxt</div>
          </div>
        </div>

        {kpiGroups.map(k => (
          <div key={k.label} className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex items-center gap-2 ${card}`}>
            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: k.color }} />
            <div className={`text-xs ${sub}`}>{k.label}</div>
            <div className="ml-auto text-sm font-bold" style={{ color: k.color }}>{k.val}</div>
          </div>
        ))}

        <div className={`backdrop-blur-md border rounded-xl p-2 shadow-sm flex-1 overflow-auto ${card}`}>
          <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
            <Leaf size={11} className="text-green-600" /> Daraxtlar ro'yxati
          </div>
          {isLoading ? <Spin sub={sub} /> : trees.length === 0 ? (
            <div className={`text-xs text-center py-4 ${sub}`}>Hali qo'shilmagan</div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {trees.map(t => {
                const cfg = TREE_HOLAT[t.status] ?? TREE_FALLBACK
                return (
                  <button key={t.id}
                    onClick={() => setSelectedId(t.id === selectedId ? null : t.id)}
                    className={`flex items-center gap-2 text-left px-2 py-1.5 rounded-lg transition-all ${
                      selectedId === t.id
                        ? 'ring-1 ring-green-500/40'
                        : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                    }`}
                    style={{ background: selectedId === t.id ? (dark ? 'rgba(22,163,74,0.12)' : '#f0fdf4') : undefined }}>
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.dot }} />
                    <div className="flex-1 min-w-0">
                      <div className={`font-semibold truncate ${txt}`} style={{ fontSize: 10.5 }}>
                        {t.treeType.split('(')[0].trim()}
                      </div>
                      <div className={`${sub} truncate`} style={{ fontSize: 9.5 }}>
                        {t.ecoNumber ?? '—'} · {t.age != null ? `${t.age} yil` : '—'}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* CENTER */}
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        {/* Filter bar */}
        <div className={`backdrop-blur-md border rounded-xl px-3 py-2 shadow-sm flex flex-wrap items-center gap-2 ${card}`}>
          <div className="flex items-center gap-1.5 flex-1 min-w-28 border rounded-lg px-2 py-1"
            style={{ borderColor: dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)', background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }}>
            <Search size={11} className={sub} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Tur, manzil, raqam..."
              className={`flex-1 text-xs bg-transparent focus:outline-none ${txt}`} />
          </div>
          <div className={`w-px h-4 ${dark ? 'bg-slate-600' : 'bg-slate-200'}`} />
          <button onClick={() => setFilterStatus('barchasi')}
            className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
            style={{
              background: filterStatus === 'barchasi' ? '#16a34a' : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
              color: filterStatus === 'barchasi' ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
            }}>Barchasi</button>
          {Object.entries(TREE_HOLAT).map(([k, v]) => (
            <button key={k} onClick={() => setFilterStatus(k)}
              className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
              style={{
                background: filterStatus === k ? v.dot : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: filterStatus === k ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}>{v.text}</button>
          ))}
        </div>

        {/* Map */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-shrink-0 relative ${card}`}
          style={{ height: 200 }}>
          <ModuleMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} />
          <div className="absolute bottom-2 left-2 flex gap-1.5 flex-wrap pointer-events-none" style={{ zIndex: 10 }}>
            {Object.entries(TREE_HOLAT).map(([k, v]) => (
              <div key={k} className="flex items-center gap-1 px-1.5 py-0.5 rounded"
                style={{ background: dark ? 'rgba(15,23,42,0.82)' : 'rgba(255,255,255,0.9)', fontSize: 9.5 }}>
                <div className="w-2 h-2 rounded-full" style={{ background: v.dot }} />
                <span style={{ color: dark ? '#cbd5e1' : '#475569' }}>{v.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className={`backdrop-blur-md border rounded-xl shadow-sm overflow-hidden flex-1 ${card}`}>
          <div className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center gap-2 ${divider} ${txt}`}>
            <ShieldCheck size={13} className="text-green-600" /> Himoya ostidagi daraxtlar
            <span className={`ml-auto ${sub}`}>{filtered.length} ta</span>
          </div>
          {isLoading ? <Spin sub={sub} /> : (
            <div className="overflow-auto" style={{ maxHeight: 220 }}>
              <table className="w-full text-xs">
                <thead>
                  <tr className={`border-b ${divider}`}>
                    {['Raqam', 'Tur', 'Yosh', 'Holat', 'Joylashuv'].map(h => (
                      <th key={h} className={`px-3 py-1.5 text-left font-semibold ${sub}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(t => {
                    const cfg = TREE_HOLAT[t.status] ?? TREE_FALLBACK
                    return (
                      <tr key={t.id}
                        onClick={() => setSelectedId(t.id === selectedId ? null : t.id)}
                        className={`border-b cursor-pointer transition-colors ${divider} ${
                          selectedId === t.id ? 'bg-green-500/10' : (dark ? 'hover:bg-white/5' : 'hover:bg-slate-50')
                        }`}>
                        <td className="px-3 py-2 font-mono font-semibold text-green-600" style={{ fontSize: 10 }}>
                          {t.ecoNumber ?? '—'}
                        </td>
                        <td className={`px-3 py-2 font-medium ${txt}`} style={{ fontSize: 10.5 }}>{t.treeType}</td>
                        <td className={`px-3 py-2 ${sub}`}>{t.age != null ? `${t.age} yil` : '—'}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: cfg.bg, color: cfg.dot }}>{cfg.text}</span>
                        </td>
                        <td className={`px-3 py-2 ${sub}`} style={{ fontSize: 10 }}>{t.location ?? '—'}</td>
                      </tr>
                    )
                  })}
                  {!filtered.length && (
                    <tr><td colSpan={5} className={`px-3 py-8 text-center text-xs ${sub}`}>
                      Ma'lumot topilmadi
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2">
        {selected ? (() => {
          const cfg = TREE_HOLAT[selected.status] ?? TREE_FALLBACK
          return (
            <>
              <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}
                style={{ borderColor: cfg.dot + '55' }}>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: cfg.bg }}>
                    <Leaf size={20} style={{ color: cfg.dot }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-bold ${txt}`} style={{ lineHeight: 1.35 }}>
                      {selected.treeType.split('(')[0].trim()}
                    </div>
                    <div className="text-xs italic" style={{ color: cfg.dot, fontSize: 9.5 }}>
                      {selected.treeType.match(/\(([^)]+)\)/)?.[1] ?? ''}
                    </div>
                  </div>
                </div>

                {selected.ecoNumber && (
                  <div className="text-xs font-mono font-bold mb-2 px-2 py-1 rounded-lg"
                    style={{ background: dark ? 'rgba(22,163,74,0.12)' : '#f0fdf4', color: '#16a34a' }}>
                    📋 {selected.ecoNumber}
                  </div>
                )}

                <div className="mb-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                    style={{ background: cfg.bg, color: cfg.dot }}>
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.dot }} />
                    {cfg.text}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 mb-3">
                  {[
                    ['Yoshi',     selected.age != null ? `${selected.age} yil` : null],
                    ['Balandlik', selected.heightM != null ? `${selected.heightM} m` : null],
                    ['Qalinlik',  selected.trunkCm != null ? `${selected.trunkCm} sm` : null],
                    ['Joylashuv', selected.location],
                  ].map(([l, v]) => (
                    <div key={String(l)} className={`p-1.5 rounded-lg ${dark ? 'bg-white/5' : 'bg-slate-50'}`}>
                      <div className={`${sub}`} style={{ fontSize: 9.5 }}>{l}</div>
                      <div className={`font-semibold ${txt}`} style={{ fontSize: 10.5 }}>{v ?? '—'}</div>
                    </div>
                  ))}
                </div>

                {selected.reason && (
                  <>
                    <div className={`text-xs font-semibold mb-1.5 flex items-center gap-1 ${txt}`}>
                      <Info size={10} className="text-green-600" /> Himoya sababi
                    </div>
                    <div className={`text-xs leading-relaxed p-2 rounded-lg ${dark ? 'bg-white/5' : 'bg-slate-50'} ${sub}`}>
                      {selected.reason}
                    </div>
                  </>
                )}

                {selected.lat && (
                  <div className={`mt-3 pt-2 border-t ${divider} font-mono text-xs ${sub}`}>
                    <div>Lat: {selected.lat.toFixed(4)}</div>
                    <div>Lon: {selected.lon?.toFixed(4)}</div>
                  </div>
                )}
              </div>

              {/* Ekologiya hisoboti */}
              <div className={`backdrop-blur-md border rounded-xl p-3 shadow-sm ${card}`}>
                <div className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${txt}`}>
                  <Leaf size={11} className="text-green-600" /> Ekologiya hisoboti
                </div>
                {Object.entries(TREE_HOLAT).map(([k, v]) => {
                  const cnt = trees.filter(t => t.status === k).length
                  return (
                    <div key={k} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${divider}`}>
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ background: v.dot }} />
                        <span className={`text-xs ${sub}`}>{v.text}</span>
                      </div>
                      <span className={`text-xs font-bold ${txt}`}>{cnt}</span>
                    </div>
                  )
                })}
              </div>
            </>
          )
        })() : (
          <div className={`backdrop-blur-md border rounded-xl p-5 shadow-sm flex flex-col items-center justify-center gap-3 ${card}`}
            style={{ minHeight: 220 }}>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{ background: dark ? 'rgba(22,163,74,0.12)' : '#f0fdf4' }}>
              <ShieldCheck size={26} style={{ color: '#16a34a', opacity: 0.55 }} />
            </div>
            <div className={`text-xs text-center ${sub}`}>
              Daraxt tanlang<br />batafsil ma'lumot ko'rish uchun
            </div>
          </div>
        )}
      </div>
    </>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ObodonlashtirishPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [activeTab, setActiveTab] = useState<'statistika' | 'qabristonlar' | 'loyihalar' | 'daraxtlar'>('statistika')

  const card    = dark ? 'bg-slate-800/80 border-slate-600/40' : 'bg-white/90 border-white/60'
  const txt     = dark ? 'text-slate-100' : 'text-slate-800'
  const sub     = dark ? 'text-slate-400' : 'text-slate-500'
  const divider = dark ? 'border-slate-700/60' : 'border-slate-200/70'

  const TABS = [
    { key: 'statistika'  as const, label: 'Statistika',   icon: BarChart2, color: '#3b82f6' },
    { key: 'qabristonlar' as const, label: 'Qabristonlar', icon: MapPin,    color: '#8b5cf6' },
    { key: 'loyihalar'   as const, label: 'Loyihalar',     icon: Hammer,    color: '#3b82f6' },
    { key: 'daraxtlar'   as const, label: 'Daraxtlar',     icon: Leaf,      color: '#16a34a' },
  ]

  return (
    <div className={`flex flex-col h-full overflow-hidden ${dark ? 'bg-slate-900/60' : 'bg-slate-50/80'}`}>

      {/* Top bar */}
      <div className={`mx-4 mt-4 mb-2 backdrop-blur-md border rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-sm ${card}`}>
        <div className="flex items-center gap-1.5 mr-2">
          <TreePine size={16} className="text-blue-600" />
          <span className={`font-semibold text-sm ${txt}`}>Obodonlashtirish</span>
        </div>
        <div className={`w-px h-5 ${dark ? 'bg-slate-600' : 'bg-slate-200'}`} />
        <span className={`text-xs ${sub}`}>Andijon viloyati · 2026</span>

        <div className="flex items-center gap-1 ml-auto">
          {TABS.map(t => (
            <button key={t.key}
              onClick={() => setActiveTab(t.key)}
              className="text-xs px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1.5"
              style={{
                background: activeTab === t.key ? t.color : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                color: activeTab === t.key ? '#fff' : (dark ? '#94a3b8' : '#64748b'),
              }}>
              <t.icon size={11} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 gap-3 px-4 pb-4 min-h-0 overflow-auto">
        {activeTab === 'statistika'   && <StatistikaTab   dark={dark} card={card} txt={txt} sub={sub} divider={divider} />}
        {activeTab === 'qabristonlar' && <QabristonlarTab dark={dark} card={card} txt={txt} sub={sub} divider={divider} />}
        {activeTab === 'loyihalar'    && <LoyihalarTab    dark={dark} card={card} txt={txt} sub={sub} divider={divider} />}
        {activeTab === 'daraxtlar'    && <DaraxtlarTab    dark={dark} card={card} txt={txt} sub={sub} divider={divider} />}
      </div>
    </div>
  )
}
