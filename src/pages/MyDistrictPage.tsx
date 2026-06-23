import { useEffect, useRef, useState } from 'react'
import {
  Navigation, MapPin, Users, Building2, Leaf, Phone,
  Mail, Clock, CheckCircle2, AlertTriangle, FileText,
  TrendingUp, Heart, Trash2, Activity, ChevronRight,
  Map, List,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'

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

// ── Andijon viloyati 14 tumani ────────────────────────────────────────────────
const TUMANLAR = [
  { id:  1, nom: 'Andijon shahar',  coords: [40.7821, 72.3442] as [number,number], mfy: 89,  aholi: '420 000', color: '#1e40af' },
  { id:  2, nom: 'Asaka',           coords: [40.6430, 72.2330] as [number,number], mfy: 46,  aholi: '165 000', color: '#0891b2' },
  { id:  3, nom: 'Baliqchi',        coords: [40.8900, 72.4500] as [number,number], mfy: 34,  aholi: '120 000', color: '#0d9488' },
  { id:  4, nom: "Bo'ston",         coords: [40.5200, 72.0800] as [number,number], mfy: 42,  aholi: '150 000', color: '#16a34a' },
  { id:  5, nom: 'Buloqboshi',      coords: [40.7200, 72.5600] as [number,number], mfy: 38,  aholi: '130 000', color: '#65a30d' },
  { id:  6, nom: 'Izboskan',        coords: [40.8100, 72.3100] as [number,number], mfy: 31,  aholi: '115 000', color: '#ca8a04' },
  { id:  7, nom: 'Jalaquduq',       coords: [40.9500, 72.5000] as [number,number], mfy: 44,  aholi: '160 000', color: '#d97706' },
  { id:  8, nom: "Xo'jaobod",       coords: [40.6800, 72.6200] as [number,number], mfy: 29,  aholi: '105 000', color: '#ea580c' },
  { id:  9, nom: 'Marhamat',        coords: [40.4700, 72.3000] as [number,number], mfy: 52,  aholi: '185 000', color: '#dc2626' },
  { id: 10, nom: "Oltinko'l",       coords: [40.8500, 72.1500] as [number,number], mfy: 37,  aholi: '130 000', color: '#9333ea' },
  { id: 11, nom: 'Paxtaobod',       coords: [40.6000, 72.5400] as [number,number], mfy: 33,  aholi: '118 000', color: '#7c3aed' },
  { id: 12, nom: 'Shahrixon',       coords: [40.7100, 72.0500] as [number,number], mfy: 55,  aholi: '195 000', color: '#db2777' },
  { id: 13, nom: 'Ulugnor',         coords: [40.5800, 72.4200] as [number,number], mfy: 41,  aholi: '145 000', color: '#0369a1' },
  { id: 14, nom: "Qo'rg'ontepa",   coords: [40.7500, 72.7800] as [number,number], mfy: 71,  aholi: '250 000', color: '#1e3a5f' },
]

// ── Leaflet Map Component ─────────────────────────────────────────────────────
function TumanlarXarita({ selectedId, onSelect }: {
  selectedId: number | null
  onSelect: (id: number) => void
}) {
  const ref    = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const markersRef = useRef<Record<number, any>>({})

  useEffect(() => {
    if (!ref.current) return

    // Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }

    function init() {
      const L = (window as any).L
      if (!L || !ref.current || mapRef.current) return

      const map = L.map(ref.current, {
        center: [40.72, 72.35],
        zoom: 10,
        scrollWheelZoom: false,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 17,
      }).addTo(map)

      TUMANLAR.forEach(t => {
        const circle = L.circleMarker(t.coords, {
          radius: 14,
          fillColor: t.color,
          color: '#fff',
          weight: 2.5,
          fillOpacity: 0.9,
        })

        const tooltip = L.tooltip({ permanent: true, direction: 'top', offset: [0, -16],
          className: 'leaflet-tuman-label' })
          .setContent(`<b style="font-size:11px;color:${t.color}">${t.nom}</b>`)

        circle.bindTooltip(tooltip)
        circle.bindPopup(
          `<div style="min-width:160px">
            <b style="color:${t.color};font-size:13px">${t.nom}</b><br/>
            <span style="font-size:11px;color:#64748b">MFY: <b>${t.mfy} ta</b></span><br/>
            <span style="font-size:11px;color:#64748b">Aholi: <b>${t.aholi}</b></span>
          </div>`
        )
        circle.on('click', () => onSelect(t.id))
        circle.addTo(map)
        markersRef.current[t.id] = circle
      })

      mapRef.current = map
    }

    if (!(window as any).L) {
      if (!document.getElementById('leaflet-js')) {
        const s = document.createElement('script')
        s.id = 'leaflet-js'
        s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
        s.onload = init
        document.head.appendChild(s)
      } else {
        document.getElementById('leaflet-js')!.addEventListener('load', init)
      }
    } else {
      init()
    }

    return () => {
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; markersRef.current = {} }
    }
  }, [])

  // Tanlangan tumanni highlight qilish
  useEffect(() => {
    if (!mapRef.current) return
    TUMANLAR.forEach(t => {
      const m = markersRef.current[t.id]
      if (!m) return
      const isSelected = t.id === selectedId
      m.setStyle({ radius: isSelected ? 18 : 14, weight: isSelected ? 4 : 2.5, fillOpacity: isSelected ? 1 : 0.9 })
      if (isSelected) mapRef.current.setView(t.coords, 12, { animate: true })
    })
  }, [selectedId])

  return <div ref={ref} style={{ width: '100%', height: '100%' }} />
}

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

  const [selectedTumanId, setSelectedTumanId] = useState<number | null>(null)
  const [mapView, setMapView] = useState<'map' | 'list'>('map')

  const selectedTuman = TUMANLAR.find(t => t.id === selectedTumanId) ?? null

  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)'
  const border = dark ? 'rgba(100,140,200,0.15)' : 'rgba(255,255,255,0.7)'

  return (
    <div className="p-6 space-y-4">
      {/* ── Header ── */}
      <div
        className="backdrop-blur-md rounded-2xl px-6 py-5 shadow-sm"
        style={{ background: cardBg, border: `1px solid ${border}` }}
      >
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: dark ? 'rgba(3,105,161,0.18)' : '#e0f2fe',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Navigation size={24} strokeWidth={1.8} style={{ color: '#0369a1' }} />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
                {HUDUD_INFO.nom}
              </h1>
              <p className="text-sm mt-0.5" style={{ color: textSecondary }}>
                {HUDUD_INFO.tuman} • Aholi: {HUDUD_INFO.aholi} • Maydon: {HUDUD_INFO.maydon}
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <a
              href={`tel:${HUDUD_INFO.tel}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 14px', borderRadius: 10, textDecoration: 'none',
                background: dark ? 'rgba(3,105,161,0.15)' : '#e0f2fe',
                color: '#0369a1', fontSize: 13, fontWeight: 600,
              }}
            >
              <Phone size={14} /> {HUDUD_INFO.tel}
            </a>
            <a
              href={`mailto:${HUDUD_INFO.email}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 14px', borderRadius: 10, textDecoration: 'none',
                background: dark ? 'rgba(30,64,175,0.12)' : '#dbeafe',
                color: '#1e40af', fontSize: 13, fontWeight: 600,
              }}
            >
              <Mail size={14} /> Email
            </a>
          </div>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 11.5, color: textSecondary, marginTop: 2 }}>{s.label}</div>
              {s.trend !== '0' && (
                <div style={{ fontSize: 10.5, color: s.up ? '#16a34a' : '#dc2626', marginTop: 1, fontWeight: 600 }}>
                  {s.up ? '↑' : '↓'} {s.trend} (bu yil)
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Xarita: Barcha tumanlar ─────────────────────────────────────────── */}
      <div className="backdrop-blur-md rounded-2xl shadow-sm overflow-hidden"
        style={{ background: cardBg, border: `1px solid ${border}` }}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: dark ? 'rgba(100,140,200,0.12)' : 'rgba(0,0,0,0.06)' }}>
          <div className="flex items-center gap-2">
            <Map size={16} style={{ color: '#1e40af' }} />
            <span className="font-semibold text-sm" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
              Andijon viloyati — {TUMANLAR.length} tuman, {TUMANLAR.reduce((s, t) => s + t.mfy, 0)} ta MFY
            </span>
            {selectedTuman && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: selectedTuman.color + '18', color: selectedTuman.color }}>
                {selectedTuman.nom}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setMapView('map')}
              className="p-1.5 rounded-lg transition-colors"
              style={{ background: mapView === 'map' ? '#1e40af18' : 'transparent', color: mapView === 'map' ? '#1e40af' : textSecondary }}>
              <Map size={15} />
            </button>
            <button onClick={() => setMapView('list')}
              className="p-1.5 rounded-lg transition-colors"
              style={{ background: mapView === 'list' ? '#1e40af18' : 'transparent', color: mapView === 'list' ? '#1e40af' : textSecondary }}>
              <List size={15} />
            </button>
            {selectedTuman && (
              <button onClick={() => setSelectedTumanId(null)}
                className="text-xs px-2 py-1 rounded-lg ml-2"
                style={{ background: dark ? 'rgba(255,255,255,0.06)' : '#f1f5f9', color: textSecondary }}>
                ✕ Bekor
              </button>
            )}
          </div>
        </div>

        {mapView === 'map' ? (
          /* ── Xarita ko'rinishi ── */
          <div className="flex" style={{ height: 420 }}>
            {/* Leaflet map */}
            <div className="flex-1">
              <TumanlarXarita
                selectedId={selectedTumanId}
                onSelect={setSelectedTumanId}
              />
            </div>
            {/* Tuman ro'yxati — o'ngda */}
            <div className="w-52 flex-shrink-0 overflow-y-auto border-l"
              style={{ borderColor: dark ? 'rgba(100,140,200,0.1)' : 'rgba(0,0,0,0.06)' }}>
              {TUMANLAR.map(t => (
                <button key={t.id}
                  onClick={() => setSelectedTumanId(t.id === selectedTumanId ? null : t.id)}
                  className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 border-b transition-colors hover:opacity-80"
                  style={{
                    borderColor: dark ? 'rgba(100,140,200,0.08)' : 'rgba(0,0,0,0.05)',
                    background: t.id === selectedTumanId
                      ? (dark ? t.color + '22' : t.color + '12')
                      : 'transparent'
                  }}>
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: t.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate"
                      style={{ color: t.id === selectedTumanId ? t.color : (dark ? '#cbd5e1' : '#1e293b') }}>
                      {t.nom}
                    </div>
                    <div className="text-xs" style={{ color: textSecondary }}>
                      {t.mfy} MFY • {t.aholi}
                    </div>
                  </div>
                  <MapPin size={11} style={{ color: t.id === selectedTumanId ? t.color : textSecondary, flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* ── Ro'yxat ko'rinishi ── */
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 p-4">
            {TUMANLAR.map(t => (
              <button key={t.id}
                onClick={() => { setSelectedTumanId(t.id); setMapView('map') }}
                className="rounded-xl p-3 text-left border transition-all hover:scale-[1.02]"
                style={{
                  background: dark ? t.color + '12' : t.color + '08',
                  borderColor: dark ? t.color + '30' : t.color + '25',
                }}>
                <div className="w-8 h-8 rounded-lg mb-2 flex items-center justify-center"
                  style={{ background: t.color + '20' }}>
                  <MapPin size={15} style={{ color: t.color }} />
                </div>
                <div className="text-xs font-bold mb-1 truncate" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
                  {t.nom}
                </div>
                <div className="text-xs" style={{ color: textSecondary }}>
                  <span className="font-semibold" style={{ color: t.color }}>{t.mfy}</span> ta MFY
                </div>
                <div className="text-xs mt-0.5" style={{ color: textSecondary }}>{t.aholi}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Main 3-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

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
