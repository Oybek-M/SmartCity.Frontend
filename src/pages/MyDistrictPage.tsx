import { useEffect, useRef, useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Navigation, MapPin, Users, Building2, Leaf, Phone,
  Mail, Clock, CheckCircle2, AlertTriangle, FileText,
  TrendingUp, Heart, Trash2, Activity, ChevronRight,
  Map, List,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import { api } from '../lib/api'
import TumanlarXaritaGL from '../components/TumanlarXaritaGL'
import type { BasemapKey, DistrictInfo, GeoCollection, MfyGeoCollection } from '../lib/mapData'
import { STREET_TYPE_COLORS } from '../lib/mapData'

// ── Static demo data ─────────────────────────────────────────────────────────
const HUDUD_INFO = {
  nom: 'Andijon viloyati',
  tuman: 'Andijon tumani',
  aholi: '2 861 500',
  maydon: '4 200 km²',
  mfy_soni: 642,
  korxona: 1840,
  tel: '+998 74 223-11-00',
  email: 'hokimiyat@andijon.uz',
  veb: 'andijon.uz',
}

const STATS = [
  { label: 'Aholi soni',       value: '2.86M', trend: '+1.2%', icon: Users,     color: '#1e40af', bg: '#dbeafe', up: true },
  { label: 'MFY soni',         value: '642',   trend: '0',     icon: MapPin,    color: '#0d9488', bg: '#ccfbf1', up: null },
  { label: 'Korxonalar',       value: '1,840', trend: '+87',   icon: Building2, color: '#7c3aed', bg: '#ede9fe', up: true },
  { label: 'Faol loyihalar',   value: '24',    trend: '+3',    icon: TrendingUp,color: '#d97706', bg: '#fef3c7', up: true },
]

const XIZMATLAR = [
  { nom: 'Tez yordam',       tel: '103',              ishlash: '24/7', icon: Heart,    color: '#dc2626' },
  { nom: "Yong'in xizmati",  tel: '101',              ishlash: '24/7', icon: AlertTriangle, color: '#d97706' },
  { nom: 'Milliy gvardiya',  tel: '102',              ishlash: '24/7', icon: CheckCircle2, color: '#1e40af' },
  { nom: 'Kommunal xizmat',  tel: '+998 74 225-00-00',ishlash: '08:00–18:00', icon: Trash2, color: '#16a34a' },
  { nom: 'Suv ta\'minoti',   tel: '+998 74 225-11-11',ishlash: '08:00–17:00', icon: Activity, color: '#0d9488' },
  { nom: 'Elektr ta\'minoti',tel: '+998 74 224-00-00',ishlash: '24/7', icon: Activity, color: '#6d28d9' },
]

const YANGILIKLAR = [
  { sana: '26.05.2026', sarlavha: "Andijon tumani 2026 yil birinchi yarim yillik rejalarini bajarishda yetakchi o'rinni egalladi", tur: 'success' },
  { sana: '24.05.2026', sarlavha: 'Navro\'z MFYda yangi bog\'cha binosi qurilishi boshlandi — 200 o\'rin', tur: 'info' },
  { sana: '22.05.2026', sarlavha: "Markaziy ko'chada yo'l ta'miri ishlari amalga oshirilmoqda — muqobil yo'nalish tavsiya etiladi", tur: 'warning' },
  { sana: '20.05.2026', sarlavha: "SmartCity tizimi 320 ta yangi sensor bilan to'ldirildi — nazorat kengaytirildi", tur: 'success' },
  { sana: '18.05.2026', sarlavha: "Obodonlashtirish dasturi doirasida 15 ko'cha yashillantiriladi", tur: 'info' },
]

const LOYIHALAR = [
  { nom: 'SmartCity IoT tarmog\'i', holat: 'faol', foiz: 78, rangBase: '#1e40af' },
  { nom: 'Markaziy ko\'cha rekonstruksiyasi', holat: 'qurilish', foiz: 45, rangBase: '#d97706' },
  { nom: 'Yangi maktab (23-maktab yonida)', holat: 'rejada', foiz: 12, rangBase: '#6d28d9' },
  { nom: "Yevropa yo'li ta'miri", holat: 'yakunlandi', foiz: 100, rangBase: '#16a34a' },
  { nom: 'Suv tozalash stantsiyasi', holat: 'faol', foiz: 62, rangBase: '#0d9488' },
]

// ── Andijon viloyati 16 tumani/shahri (Mfy.District bilan bir xil kanonik ro'yxat) ─
const DISTRICT_COLORS: Record<string, string> = {
  'Andijon shahar':      '#1e40af',
  'Andijon tumani':      '#2563eb',
  'Asaka tumani':        '#0891b2',
  'Baliqchi tumani':     '#0d9488',
  "Bo'ston tumani":      '#16a34a',
  'Buloqboshi tumani':   '#65a30d',
  'Izboskan tumani':     '#ca8a04',
  'Jalaquduq tumani':    '#d97706',  // Eski nom: "Jalaqudug' tumani"
  'Marxamat tumani':     '#dc2626',  // Eski nom: 'Marhamat tumani'
  "Oltinko'l tumani":    '#9333ea',
  'Paxtaobod tumani':    '#7c3aed',
  "Qo'rg'ontepa tumani": '#1e3a5f',
  'Shahrixon tumani':    '#db2777',
  "Ulug'nor tumani":     '#0e7490',
  "Xo'jaobod tumani":    '#ea580c',
  'Xonabod shahar':      '#be123c',  // Eski nom: 'Xonobod tumani'
}
const DISTRICT_ORDER = Object.keys(DISTRICT_COLORS)

interface MfyItem { id: number; name: string; district: string; isActive: boolean }

// ── helpers ─────────────────────────────────────────────────────────────────
function yangilikColor(tur: string) {
  if (tur === 'success') return { dot: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' }
  if (tur === 'warning') return { dot: '#d97706', bg: '#fffbeb', border: '#fde68a' }
  return { dot: '#1e40af', bg: '#eff6ff', border: '#bfdbfe' }
}

function holatColor(holat: string) {
  if (holat === 'faol') return { text: '#16a34a', bg: '#dcfce7' }
  if (holat === 'qurilish') return { text: '#d97706', bg: '#fef3c7' }
  if (holat === 'yakunlandi') return { text: '#1e40af', bg: '#dbeafe' }
  return { text: '#6d28d9', bg: '#ede9fe' }
}

// ── Main component ──────────────────────────────────────────────────────────
export default function MyDistrictPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null)
  const [selectedMfyId, setSelectedMfyId] = useState<number | null>(null)
  const [mapView, setMapView] = useState<'map' | 'list'>('map')
  const [mfySearch, setMfySearch] = useState<string>('')
  const [mfySortBy, setMfySortBy] = useState<'name' | 'area'>('name')
  const [basemap, setBasemap] = useState<BasemapKey>('xarita')
  const [view3d, setView3d] = useState<boolean>(true)
  const [districtSearch, setDistrictSearch] = useState<string>('')

  const { data: mfylar = [] } = useQuery<MfyItem[]>({
    queryKey: ['mfylar'],
    queryFn: () => api.get('/murojaatlar/mfylar').then(r => r.data),
  })

  const { data: geo = null } = useQuery<GeoCollection>({
    queryKey: ['geo-andijon-tumanlar'],
    queryFn: () => fetch('/geo/andijon-tumanlar.geojson').then(r => r.json()),
    staleTime: Infinity,
  })

  const { data: mfyGeo = null } = useQuery<MfyGeoCollection>({
    queryKey: ['geo-andijon-mahallalar'],
    queryFn: () => fetch('/geojson/andijon_mahallas.geojson').then(r => r.json()),
    staleTime: Infinity,
  })

  const districts: DistrictInfo[] = DISTRICT_ORDER.map(name => ({
    name,
    color: DISTRICT_COLORS[name],
    mfyCount: mfylar.filter(m => m.district === name).length,
  }))

  const filteredDistricts = districtSearch
    ? districts.filter(d => d.name.toLowerCase().includes(districtSearch.toLowerCase()))
    : districts

  // MFY maydon ma'lumotlarini performance uchun cache qil
  const mfyAreaMap = useMemo(() => {
    // Eslatma: `Map` nomi lucide-react ikonkasi bilan to'qnashadi — globalThis.Map ishlatiladi
    const map = new globalThis.Map<string, number>()
    mfyGeo?.features.forEach(f => {
      if (f.properties.n && f.properties.d) {
        const key = `${f.properties.n}|||${f.properties.d}`
        map.set(key, f.properties.a ?? 0)
      }
    })
    return map
  }, [mfyGeo])

  const getMfyArea = (name: string, district: string): number => {
    return mfyAreaMap.get(`${name}|||${district}`) ?? 0
  }

  const selectedTuman = districts.find(d => d.name === selectedDistrict) ?? null
  const selectedMfylar = selectedDistrict ? mfylar.filter(m => m.district === selectedDistrict) : []

  // Qidiruv va saralash
  const filteredAndSorted = useMemo(() => {
    let result = selectedMfylar.filter(m =>
      m.name.toLowerCase().includes(mfySearch.toLowerCase())
    )
    if (mfySortBy === 'area') {
      result.sort((a, b) => (getMfyArea(b.name, b.district) ?? 0) - (getMfyArea(a.name, a.district) ?? 0))
    } else {
      result.sort((a, b) => a.name.localeCompare(b.name))
    }
    return result
  }, [selectedMfylar, mfySearch, mfySortBy, mfyAreaMap])

  // Tanlangan tuman uchun umumiy maydon
  const totalAreaSelected = useMemo(() => {
    return selectedMfylar.reduce((sum, m) => sum + (getMfyArea(m.name, m.district) ?? 0), 0)
  }, [selectedMfylar, mfyAreaMap])

  const selectedMfy = selectedMfyId ? (mfylar.find(m => m.id === selectedMfyId) ?? null) : null

  const selectDistrict = (name: string | null) => {
    setSelectedDistrict(name)
    setSelectedMfyId(null)
  }

  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)'
  const border = dark ? 'rgba(100,140,200,0.15)' : 'rgba(255,255,255,0.7)'

  return (
    <div className="flex flex-col" style={{ minHeight: 'calc(100vh - 61px)', background: dark ? '#0f172a' : '#f8fafc' }}>
      {/* ── Header ── */}
      <div
        className="backdrop-blur-md px-6 py-4 shadow-sm border-b flex-shrink-0"
        style={{ background: cardBg, borderColor: dark ? 'rgba(100,140,200,0.12)' : 'rgba(0,0,0,0.06)' }}
      >
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: dark ? 'rgba(3,105,161,0.18)' : '#e0f2fe',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Navigation size={22} strokeWidth={1.8} style={{ color: '#0369a1' }} />
            </div>
            <div>
              <h1 className="text-xl font-bold" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
                {HUDUD_INFO.nom}
              </h1>
              <p className="text-xs mt-0.5" style={{ color: textSecondary }}>
                {HUDUD_INFO.tuman} • Aholi: {HUDUD_INFO.aholi}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <a
              href={`tel:${HUDUD_INFO.tel}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 9, textDecoration: 'none',
                background: dark ? 'rgba(3,105,161,0.15)' : '#e0f2fe',
                color: '#0369a1', fontSize: 12, fontWeight: 600,
              }}
            >
              <Phone size={13} /> Tel
            </a>
            <a
              href={`mailto:${HUDUD_INFO.email}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 9, textDecoration: 'none',
                background: dark ? 'rgba(30,64,175,0.12)' : '#dbeafe',
                color: '#1e40af', fontSize: 12, fontWeight: 600,
              }}
            >
              <Mail size={13} /> Email
            </a>
          </div>
        </div>
      </div>

      {/* ── Xarita va panel: to'liq kenglik bilan floating panel ─────────────────────────── */}
      <div className="relative flex-shrink-0"
        style={{ height: 'calc(100vh - 150px)', minHeight: 520, padding: 16 }}>
        {/* Xarita bloki — to'liq ekranda */}
        <div className="absolute inset-4 rounded-2xl shadow-sm overflow-hidden backdrop-blur-md"
          style={{ background: cardBg, border: `1px solid ${border}` }}>
          <div style={{ height: '100%', width: '100%' }}>
            <TumanlarXaritaGL
              districts={districts}
              geo={geo}
              selectedDistrict={selectedDistrict}
              onSelect={name => selectDistrict(name === selectedDistrict ? null : name)}
              mfyGeo={mfyGeo}
              selectedMfy={selectedMfy}
              onSelectMfy={(name, district) => {
                const found = mfylar.find(m => m.name === name && m.district === district)
                setSelectedMfyId(prev => (found ? (found.id === prev ? null : found.id) : prev))
              }}
              basemap={basemap}
              view3d={view3d}
            />
          </div>
        </div>

        {/* Chap panel — xarita ustida suzadi */}
        <div className="absolute top-4 left-4 bottom-4 flex flex-col rounded-xl overflow-hidden"
          style={{
            width: 'clamp(260px, 22vw, 360px)',
            zIndex: 1000,
            background: dark ? 'rgba(20,28,39,0.93)' : 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(8px)',
            border: `1px solid ${dark ? '#33455e' : 'rgba(0,0,0,0.08)'}`,
            boxShadow: dark ? '0 6px 24px rgba(0,0,0,.45)' : '0 6px 24px rgba(0,0,0,.12)',
          }}>
          {!selectedTuman ? (
            /* Barcha tumanlar ro'yxati */
            <div className="flex flex-col h-full">
              <div className="px-4 py-3 border-b font-semibold text-sm flex-shrink-0"
                style={{ borderColor: dark ? 'rgba(100,140,200,0.12)' : 'rgba(0,0,0,0.06)', color: dark ? '#e2e8f0' : '#1e293b' }}>
                <div>Andijon viloyati</div>
                <div style={{ fontSize: 11, fontWeight: 400, color: textSecondary, marginTop: 2 }}>
                  {districts.length} tuman · {mfylar.length} MFY
                </div>
              </div>
              <div className="px-3 py-2.5 border-b flex-shrink-0"
                style={{ borderColor: dark ? 'rgba(100,140,200,0.08)' : 'rgba(0,0,0,0.04)' }}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Tuman qidirish..."
                    value={districtSearch}
                    onChange={(e) => setDistrictSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 10px 6px 28px',
                      borderRadius: 8,
                      fontSize: 12,
                      border: `1px solid ${dark ? 'rgba(100,140,200,0.2)' : 'rgba(0,0,0,0.1)'}`,
                      background: dark ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                      color: dark ? '#e2e8f0' : '#1e293b',
                    }}
                  />
                  <svg style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: textSecondary }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  {districtSearch && (
                    <button onClick={() => setDistrictSearch('')}
                      style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', color: textSecondary, background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>
                      ✕
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto">
                {filteredDistricts.length === 0 ? (
                  <div className="px-4 py-8 text-center" style={{ color: textSecondary, fontSize: 12 }}>Tuman topilmadi</div>
                ) : filteredDistricts.map(d => (
                  <button key={d.name}
                    onClick={() => selectDistrict(d.name)}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-3 border-b transition-all hover:opacity-80"
                    style={{
                      borderColor: dark ? 'rgba(100,140,200,0.08)' : 'rgba(0,0,0,0.05)',
                      background: 'transparent'
                    }}>
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: d.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold truncate"
                        style={{ color: dark ? '#cbd5e1' : '#1e293b' }}>
                        {d.name}
                      </div>
                      <div className="text-xs" style={{ color: textSecondary }}>
                        {d.mfyCount} MFY
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Tanlangan tumanning MFY ro'yxati */
            <div className="flex flex-col h-full">
              {/* Header va orqaga tugmasi */}
              <div className="px-4 py-3 border-b flex items-center gap-2 flex-shrink-0"
                style={{ borderColor: dark ? 'rgba(100,140,200,0.12)' : 'rgba(0,0,0,0.06)' }}>
                <button onClick={() => selectDistrict(null)}
                  className="p-1 rounded-lg transition-colors hover:opacity-70"
                  style={{ color: selectedTuman.color }}>
                  ← Orqaga
                </button>
                <div className="flex-1">
                  <div className="text-xs font-bold" style={{ color: selectedTuman.color }}>
                    {selectedTuman.name}
                  </div>
                  <div style={{ fontSize: 11, color: textSecondary, marginTop: 2 }}>
                    {selectedMfylar.length} MFY · {totalAreaSelected.toFixed(1)} ga
                  </div>
                </div>
              </div>

              {/* Ko'cha turlari (+ POI, faqat Andijon shahar uchun) legendasi */}
              <div className="px-3 py-2 border-b flex-shrink-0 flex flex-wrap gap-x-2.5 gap-y-1"
                style={{ borderColor: dark ? 'rgba(100,140,200,0.08)' : 'rgba(0,0,0,0.04)' }}>
                {Object.entries(STREET_TYPE_COLORS).map(([label, color]) => (
                  <div key={label} className="flex items-center gap-1" style={{ fontSize: 10, color: textSecondary }}>
                    <span style={{ width: 10, height: 2, background: color, display: 'inline-block', borderRadius: 1 }} />
                    {label}
                  </div>
                ))}
              </div>

              {/* Qidiruv va saralash */}
              <div className="px-3 py-2.5 space-y-2 border-b flex-shrink-0"
                style={{ borderColor: dark ? 'rgba(100,140,200,0.08)' : 'rgba(0,0,0,0.04)' }}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Qidirish..."
                    value={mfySearch}
                    onChange={(e) => setMfySearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 10px 6px 28px',
                      borderRadius: 8,
                      fontSize: 12,
                      border: `1px solid ${dark ? 'rgba(100,140,200,0.2)' : 'rgba(0,0,0,0.1)'}`,
                      background: dark ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                      color: dark ? '#e2e8f0' : '#1e293b',
                    }}
                  />
                  <svg style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: textSecondary }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  {mfySearch && (
                    <button onClick={() => setMfySearch('')}
                      style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', color: textSecondary, background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>
                      ✕
                    </button>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setMfySortBy('name')}
                    className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors"
                    style={{
                      background: mfySortBy === 'name' ? selectedTuman.color + '20' : (dark ? 'rgba(255,255,255,0.04)' : '#f1f5f9'),
                      color: mfySortBy === 'name' ? selectedTuman.color : textSecondary,
                    }}>
                    Nom
                  </button>
                  <button
                    onClick={() => setMfySortBy('area')}
                    className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors"
                    style={{
                      background: mfySortBy === 'area' ? selectedTuman.color + '20' : (dark ? 'rgba(255,255,255,0.04)' : '#f1f5f9'),
                      color: mfySortBy === 'area' ? selectedTuman.color : textSecondary,
                    }}>
                    Maydon
                  </button>
                </div>
              </div>

              {/* MFY ro'yxati */}
              <div className="flex-1 overflow-y-auto" style={{
                scrollbarWidth: 'thin',
                scrollbarColor: dark ? 'rgba(100,140,200,0.3) transparent' : 'rgba(0,0,0,0.1) transparent',
              }}>
                {filteredAndSorted.length === 0 ? (
                  <div className="px-4 py-8 text-center" style={{ color: textSecondary }}>
                    <div style={{ fontSize: 12 }}>MFY topilmadi</div>
                  </div>
                ) : (
                  filteredAndSorted.map(m => {
                    const area = getMfyArea(m.name, m.district) ?? 0
                    return (
                      <button key={m.id}
                        onClick={() => setSelectedMfyId(m.id === selectedMfyId ? null : m.id)}
                        className="w-full text-left px-4 py-2.5 border-b transition-all hover:opacity-80"
                        style={{
                          borderColor: dark ? 'rgba(100,140,200,0.08)' : 'rgba(0,0,0,0.05)',
                          background: m.id === selectedMfyId ? selectedTuman.color + '12' : 'transparent',
                          borderLeft: m.id === selectedMfyId ? `3px solid ${selectedTuman.color}` : '3px solid transparent',
                        }}>
                        <div className="text-sm font-medium truncate"
                          style={{ color: m.id === selectedMfyId ? selectedTuman.color : (dark ? '#cbd5e1' : '#1e293b') }}>
                          {m.name}
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: textSecondary }}>
                          {area.toFixed(1)} ga
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* O'ng yuqorida statistika chiplari (Leaflet zoom tugmalari topright'da bo'lgani uchun pastroqdan boshlanadi) */}
        <div className="absolute right-4 flex flex-col gap-2" style={{ top: 84, zIndex: 1000, maxWidth: '300px' }}>
          <div
            className="backdrop-blur-md rounded-lg px-4 py-2 text-center shadow-sm"
            style={{
              background: dark ? 'rgba(20,28,39,0.93)' : 'rgba(255,255,255,0.95)',
              border: `1px solid ${dark ? '#33455e' : 'rgba(0,0,0,0.08)'}`,
            }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#1e40af', lineHeight: 1 }}>
              {selectedDistrict ? selectedMfylar.length : districts.length}
            </div>
            <div style={{ fontSize: 10, color: textSecondary, marginTop: 2 }}>
              {selectedDistrict ? 'MFY' : 'Tuman'}
            </div>
          </div>
          <div
            className="backdrop-blur-md rounded-lg px-4 py-2 text-center shadow-sm"
            style={{
              background: dark ? 'rgba(20,28,39,0.93)' : 'rgba(255,255,255,0.95)',
              border: `1px solid ${dark ? '#33455e' : 'rgba(0,0,0,0.08)'}`,
            }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#0d9488', lineHeight: 1 }}>
              {selectedDistrict ? totalAreaSelected.toFixed(1) : mfylar.length}
            </div>
            <div style={{ fontSize: 10, color: textSecondary, marginTop: 2 }}>
              {selectedDistrict ? 'Gektari' : 'MFY'}
            </div>
          </div>

          {/* Xarita qatlami: Xarita / Sputnik / Relyef */}
          <div className="backdrop-blur-md rounded-lg p-1 flex gap-1 shadow-sm"
            style={{
              background: dark ? 'rgba(20,28,39,0.93)' : 'rgba(255,255,255,0.95)',
              border: `1px solid ${dark ? '#33455e' : 'rgba(0,0,0,0.08)'}`,
            }}>
            {([
              { key: 'xarita' as const, label: 'Xarita' },
              { key: 'sputnik' as const, label: 'Sputnik' },
              { key: 'relyef' as const, label: 'Relyef' },
            ]).map(opt => (
              <button key={opt.key}
                onClick={() => setBasemap(opt.key)}
                className="flex-1 py-1.5 rounded-md text-xs font-medium transition-colors"
                style={{
                  background: basemap === opt.key ? '#1e40af' : 'transparent',
                  color: basemap === opt.key ? '#fff' : textSecondary,
                }}>
                {opt.label}
              </button>
            ))}
          </div>

          {/* 2D / 3D almashtirgich */}
          <div className="backdrop-blur-md rounded-lg p-1 flex gap-1 shadow-sm"
            style={{
              background: dark ? 'rgba(20,28,39,0.93)' : 'rgba(255,255,255,0.95)',
              border: `1px solid ${dark ? '#33455e' : 'rgba(0,0,0,0.08)'}`,
            }}>
            {([
              { key: false, label: '2D' },
              { key: true, label: '3D' },
            ]).map(opt => (
              <button key={opt.label}
                onClick={() => setView3d(opt.key)}
                className="flex-1 py-1.5 rounded-md text-xs font-medium transition-colors"
                style={{
                  background: view3d === opt.key ? '#1e40af' : 'transparent',
                  color: view3d === opt.key ? '#fff' : textSecondary,
                }}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pastki o'ng burchakda tanlangan MFY info kartochka */}
        {selectedMfy && (
          <div className="absolute bottom-4 right-4"
            style={{
              zIndex: 1000,
              background: dark ? 'rgba(20,28,39,0.93)' : 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(8px)',
              border: `1px solid ${dark ? '#33455e' : 'rgba(0,0,0,0.08)'}`,
              boxShadow: dark ? '0 6px 24px rgba(0,0,0,.45)' : '0 6px 24px rgba(0,0,0,.12)',
              borderRadius: 12,
              padding: 16,
              minWidth: 280,
            }}>
            <button onClick={() => setSelectedMfyId(null)}
              style={{ position: 'absolute', top: 8, right: 8, background: 'none', border: 'none', color: textSecondary, fontSize: 16, cursor: 'pointer' }}>
              ✕
            </button>
            <div style={{ fontSize: 14, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b', marginBottom: 4 }}>
              {selectedMfy.name}
            </div>
            <div style={{ fontSize: 12, color: textSecondary, marginBottom: 8 }}>
              {selectedTuman?.name}
            </div>
            <div style={{ fontSize: 11, color: dark ? '#cbd5e1' : '#1e293b' }}>
              <span style={{ color: textSecondary }}>Maydon: </span>
              <span style={{ fontWeight: 600 }}>{getMfyArea(selectedMfy.name, selectedMfy.district).toFixed(1)} ga</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Stat cards ── */}
      <div className="px-4 pb-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS.map(s => (
          <div
            key={s.label}
            className="backdrop-blur-md rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div style={{ width: 42, height: 42, borderRadius: 12, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <s.icon size={20} strokeWidth={1.8} style={{ color: s.color }} />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 11, color: textSecondary, marginTop: 2 }}>{s.label}</div>
              {s.trend !== '0' && (
                <div style={{ fontSize: 10, color: s.up ? '#16a34a' : '#dc2626', marginTop: 1, fontWeight: 600 }}>
                  {s.up ? '↑' : '↓'} {s.trend}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Main 3-column layout (yangiliklar, loyihalar, xizmatlar) ── */}
      <div className="px-4 pb-6 grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Column 1: Yangiliklar + Loyihalar */}
        <div className="lg:col-span-2 space-y-4">
          {/* Yangiliklar */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-4">
              <FileText size={16} style={{ color: '#1e40af' }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                So'nggi yangiliklar
              </span>
            </div>
            <div className="space-y-2.5">
              {YANGILIKLAR.map((y, i) => {
                const col = yangilikColor(y.tur)
                return (
                  <div
                    key={i}
                    style={{
                      display: 'flex', gap: 12, padding: '10px 12px',
                      borderRadius: 10, background: dark ? 'rgba(30,41,59,0.5)' : col.bg,
                      border: `1px solid ${dark ? 'rgba(100,140,200,0.1)' : col.border}`,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.dot, flexShrink: 0, marginTop: 4 }} />
                    <div className="flex-1 min-w-0">
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b', lineHeight: 1.4 }}>
                        {y.sarlavha}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <Clock size={10} style={{ color: textSecondary }} />
                        <span style={{ fontSize: 11, color: textSecondary }}>{y.sana}</span>
                      </div>
                    </div>
                    <ChevronRight size={14} style={{ color: textSecondary, flexShrink: 0, marginTop: 2 }} />
                  </div>
                )
              })}
            </div>
          </div>

          {/* Loyihalar */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={16} style={{ color: '#7c3aed' }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                Faol loyihalar
              </span>
            </div>
            <div className="space-y-3">
              {LOYIHALAR.map((l, i) => {
                const col = holatColor(l.holat)
                return (
                  <div key={i}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>
                        {l.nom}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: l.rangBase }}>{l.foiz}%</span>
                        <span style={{
                          fontSize: 10, fontWeight: 600, padding: '2px 7px',
                          borderRadius: 5, background: col.bg, color: col.text,
                        }}>
                          {l.holat}
                        </span>
                      </div>
                    </div>
                    <div style={{ height: 6, borderRadius: 4, background: dark ? 'rgba(100,140,200,0.12)' : '#f1f5f9' }}>
                      <div style={{
                        height: '100%', borderRadius: 4,
                        width: `${l.foiz}%`,
                        background: `linear-gradient(90deg, ${l.rangBase}, ${l.rangBase}bb)`,
                        transition: 'width 0.3s ease',
                      }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Column 2: Xizmatlar + Tezkor ma'lumotlar */}
        <div className="space-y-4">
          {/* Tezkor raqamlar */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Phone size={15} style={{ color: '#dc2626' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                Tezkor xizmatlar
              </span>
            </div>
            <div className="space-y-2">
              {XIZMATLAR.map((x, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '9px 12px', borderRadius: 9,
                    background: dark ? 'rgba(30,41,59,0.6)' : '#f8fafc',
                    border: `1px solid ${dark ? 'rgba(100,140,200,0.08)' : '#f1f5f9'}`,
                  }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 9,
                    background: `${x.color}18`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <x.icon size={15} strokeWidth={1.8} style={{ color: x.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontSize: 12, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>{x.nom}</div>
                    <div style={{ fontSize: 11, color: x.color, fontWeight: 700 }}>{x.tel}</div>
                  </div>
                  <div style={{ fontSize: 10, color: textSecondary, flexShrink: 0 }}>{x.ishlash}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hokimiyat ma'lumotlari */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Building2 size={15} style={{ color: '#0369a1' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                Hokimiyat
              </span>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Manzil', value: 'Andijon sh., Navro\'z ko\'chasi, 1', icon: MapPin },
                { label: 'Telefon', value: HUDUD_INFO.tel, icon: Phone },
                { label: 'Email', value: HUDUD_INFO.email, icon: Mail },
                { label: 'Veb-sayt', value: HUDUD_INFO.veb, icon: Navigation },
                { label: 'Ish vaqti', value: 'Du–Ju, 09:00–18:00', icon: Clock },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '5px 0', borderBottom: `1px solid ${dark ? 'rgba(100,140,200,0.07)' : '#f1f5f9'}` }}>
                  <Icon size={13} style={{ color: textSecondary, marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 10.5, color: textSecondary }}>{label}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>{value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ekologiya */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{
              background: dark ? 'rgba(22,163,74,0.08)' : 'rgba(240,253,244,0.95)',
              border: `1px solid ${dark ? 'rgba(22,163,74,0.18)' : '#bbf7d0'}`,
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Leaf size={15} style={{ color: '#16a34a' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#166534' }}>
                Ekologik holat
              </span>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Havo sifati', value: 'Yaxshi', color: '#16a34a' },
                { label: "Shovqin darajasi", value: '42 dB', color: '#0d9488' },
                { label: "Harorat (o'rtacha)", value: '+24°C', color: '#d97706' },
                { label: "CO₂ darajasi", value: 'Norma', color: '#16a34a' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, color: dark ? '#94a3b8' : '#166534' }}>{label}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
