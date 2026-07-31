import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Navigation, MapPin, Users, Building2, Leaf, Phone,
  Mail, Clock, CheckCircle2, AlertTriangle, FileText,
  TrendingUp, Heart, Trash2, Activity, ChevronRight,
  Map, List,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import { api } from '../lib/api'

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
  "Jalaqudug' tumani":   '#d97706',
  'Marhamat tumani':     '#dc2626',
  "Oltinko'l tumani":    '#9333ea',
  'Paxtaobod tumani':    '#7c3aed',
  "Qo'rg'ontepa tumani": '#1e3a5f',
  'Shahrixon tumani':    '#db2777',
  "Ulug'nor tumani":     '#0e7490',
  "Xo'jaobod tumani":    '#ea580c',
  'Xonobod tumani':      '#be123c',
}
const DISTRICT_ORDER = Object.keys(DISTRICT_COLORS)

// GeoJSON'da chegara topilmagan tumanlar uchun taxminiy markaz nuqtasi
const FALLBACK_POINTS: Record<string, [number, number]> = {}

interface MfyItem { id: number; name: string; district: string; isActive: boolean }
interface DistrictInfo { name: string; color: string; mfyCount: number }
interface GeoFeature { type: 'Feature'; properties: { district: string | null }; geometry: any }
interface GeoCollection { type: 'FeatureCollection'; features: GeoFeature[] }
interface MfyGeoFeature { type: 'Feature'; properties: { n: string; d: string; dc?: string }; geometry: any }
interface MfyGeoCollection { type: 'FeatureCollection'; features: MfyGeoFeature[] }

// ── Helper functions ────────────────────────────────────────────────────────
function districtCodeFor(mg: MfyGeoCollection | null, districtName: string | null): string | null {
  if (!mg || !districtName) return null
  const f = mg.features.find(f => f.properties.d === districtName)
  return f?.properties.dc ?? null
}

// ── Leaflet Map Component ─────────────────────────────────────────────────────
function TumanlarXarita({ districts, geo, selectedDistrict, onSelect, mfyGeo, selectedMfy }: {
  districts: DistrictInfo[]
  geo: GeoCollection | null
  selectedDistrict: string | null
  onSelect: (name: string) => void
  mfyGeo: MfyGeoCollection | null
  selectedMfy: { name: string; district: string } | null
}) {
  const ref      = useRef<HTMLDivElement>(null)
  const mapRef   = useRef<any>(null)
  const layerRef = useRef<any>(null)
  const mfyLayerRef = useRef<any>(null)
  const streetsLayerRef = useRef<any>(null)
  const selectedStreetRef = useRef<any>(null)
  const loadedStreetDcRef = useRef<Set<string>>(new Set())
  const stateRef = useRef({ districts, geo, selectedDistrict, onSelect, mfyGeo, selectedMfy })
  stateRef.current = { districts, geo, selectedDistrict, onSelect, mfyGeo, selectedMfy }

  function drawStreets(dc: string) {
    const L = (window as any).L
    const map = mapRef.current
    if (!L || !map) return
    const streetData = (window as any).STREET_GEO?.[dc]
    if (!streetData) return

    if (streetsLayerRef.current) { map.removeLayer(streetsLayerRef.current); streetsLayerRef.current = null }
    selectedStreetRef.current = null

    const renderer = L.canvas({ padding: 0.5 })
    const group = L.layerGroup()
    Object.keys(streetData).forEach(streetId => {
      const paths: [number, number][][] = streetData[streetId]
      paths.forEach(path => {
        const latlngs = path.map(([lon, lat]: [number, number]) => [lat, lon])
        const line = L.polyline(latlngs, { renderer, color: '#94a3b8', weight: 1.5, opacity: 0.6 })
        line.bindTooltip("Nomsiz ko'cha", { sticky: true })
        line.on('click', (e: any) => {
          if (e.originalEvent) L.DomEvent.stopPropagation(e)
          if (selectedStreetRef.current && selectedStreetRef.current !== line) {
            selectedStreetRef.current.setStyle({ color: '#94a3b8', weight: 1.5, opacity: 0.6 })
          }
          line.setStyle({ color: '#f59e0b', weight: 4, opacity: 1 })
          selectedStreetRef.current = line
        })
        line.addTo(group)
      })
    })
    group.addTo(map)
    streetsLayerRef.current = group
  }

  function render() {
    const L = (window as any).L
    const map = mapRef.current
    if (!L || !map) return
    const { districts: ds, geo: g, selectedDistrict: sel, onSelect: select, mfyGeo: mg, selectedMfy: selMfy } = stateRef.current

    if (layerRef.current) { map.removeLayer(layerRef.current); layerRef.current = null }
    const group = L.layerGroup()
    const toShow = sel ? ds.filter(d => d.name === sel) : ds

    toShow.forEach(info => {
      const feat = g?.features.find(f => f.properties.district === info.name)
      if (feat) {
        const layer = L.geoJSON(feat as any, {
          style: () => ({
            color: info.color,
            weight: sel ? 3 : 1.5,
            fillColor: info.color,
            fillOpacity: sel ? 0.28 : 0.15,
          }),
        })
        layer.bindTooltip(info.name, { sticky: true, className: 'leaflet-tuman-label' })
        layer.on('click', () => select(info.name))
        layer.addTo(group)
      } else if (FALLBACK_POINTS[info.name]) {
        const circle = L.circleMarker(FALLBACK_POINTS[info.name], {
          radius: sel ? 18 : 14, fillColor: info.color, color: '#fff', weight: 2.5, fillOpacity: 0.9,
        })
        circle.bindTooltip(info.name, { permanent: true, direction: 'top', offset: [0, -16], className: 'leaflet-tuman-label' })
        circle.on('click', () => select(info.name))
        circle.addTo(group)
      }
    })

    group.addTo(map)
    layerRef.current = group

    if (sel) {
      const feat = g?.features.find(f => f.properties.district === sel)
      if (feat) {
        const tmp = L.geoJSON(feat as any)
        map.fitBounds(tmp.getBounds(), { padding: [24, 24] })
      } else if (FALLBACK_POINTS[sel]) {
        map.setView(FALLBACK_POINTS[sel], 12, { animate: true })
      }
    } else if (g && g.features.length) {
      const all = L.geoJSON(g as any)
      map.fitBounds(all.getBounds(), { padding: [10, 10] })
    }

    // MFY poligonini ajratish
    if (mfyLayerRef.current) { map.removeLayer(mfyLayerRef.current); mfyLayerRef.current = null }
    if (selMfy && mg) {
      const mfyFeat = mg.features.find(f => f.properties.n === selMfy.name && f.properties.d === selMfy.district)
      if (mfyFeat) {
        const mfyLayer = L.geoJSON(mfyFeat as any, {
          className: 'mfy-highlight-poligon',
          style: () => ({
            color: '#f59e0b',
            weight: 3,
            fillColor: '#f59e0b',
            fillOpacity: 0.45,
          }),
        })
        mfyLayer.bindTooltip(selMfy.name, { sticky: true, className: 'leaflet-tuman-label' })
        mfyLayer.addTo(map)
        mfyLayer.bringToFront()
        mfyLayerRef.current = mfyLayer
        map.fitBounds(mfyLayer.getBounds(), { padding: [40, 40], maxZoom: 15 })
      }
    }

    // Ko'chalarni yuklash va chizish (tuman tanlanganda)
    if (sel) {
      const dc = districtCodeFor(mg, sel)
      if (dc) {
        if ((window as any).STREET_GEO?.[dc]) {
          drawStreets(dc)
        } else if (!loadedStreetDcRef.current.has(dc)) {
          loadedStreetDcRef.current.add(dc)
          ;(window as any).onStreetsLoaded = (loadedDc: string) => {
            const currentDc = districtCodeFor(stateRef.current.mfyGeo, stateRef.current.selectedDistrict)
            if (currentDc === loadedDc) drawStreets(loadedDc)
          }
          const script = document.createElement('script')
          script.src = `/geojson/streets/streets_d_${dc}.js`
          script.onload = () => { document.body.removeChild(script) }
          script.onerror = () => {
            loadedStreetDcRef.current.delete(dc)
            document.body.removeChild(script)
            console.error(`Ko'cha ma'lumotlari yuklanmadi: tuman kodi ${dc}`)
          }
          document.body.appendChild(script)
        }
      }
    } else {
      if (streetsLayerRef.current) { map.removeLayer(streetsLayerRef.current); streetsLayerRef.current = null }
      selectedStreetRef.current = null
    }
  }

  useEffect(() => {
    if (!ref.current) return

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }

    if (!document.getElementById('mfy-highlight-style')) {
      const style = document.createElement('style')
      style.id = 'mfy-highlight-style'
      style.textContent = `
        .mfy-highlight-poligon path {
          filter: drop-shadow(0 4px 6px rgba(245, 158, 11, 0.45));
        }
      `
      document.head.appendChild(style)
    }

    function init() {
      const L = (window as any).L
      if (!L || !ref.current || mapRef.current) return

      const map = L.map(ref.current, {
        center: [40.72, 72.35],
        zoom: 9,
        scrollWheelZoom: false,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 17,
      }).addTo(map)

      mapRef.current = map
      render()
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
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; layerRef.current = null; mfyLayerRef.current = null; streetsLayerRef.current = null; selectedStreetRef.current = null }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Ma'lumot yoki tanlov o'zgarganda qayta chizish
  useEffect(() => { render() }, [districts, geo, selectedDistrict, mfyGeo, selectedMfy])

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

  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null)
  const [selectedMfyId, setSelectedMfyId] = useState<number | null>(null)
  const [mapView, setMapView] = useState<'map' | 'list'>('map')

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

  const selectedTuman = districts.find(d => d.name === selectedDistrict) ?? null
  const selectedMfylar = selectedDistrict ? mfylar.filter(m => m.district === selectedDistrict) : []
  const selectedMfy = selectedMfyId ? (mfylar.find(m => m.id === selectedMfyId) ?? null) : null

  const selectDistrict = (name: string | null) => {
    setSelectedDistrict(name)
    setSelectedMfyId(null)
  }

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
              Andijon viloyati — {districts.length} tuman, {mfylar.length} ta MFY
            </span>
            {selectedTuman && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: selectedTuman.color + '18', color: selectedTuman.color }}>
                {selectedTuman.name}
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
              <button onClick={() => selectDistrict(null)}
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
            {/* Leaflet map — tuman tanlanganda faqat o'sha tuman bordered ko'rinadi */}
            <div className="flex-1">
              <TumanlarXarita
                districts={districts}
                geo={geo}
                selectedDistrict={selectedDistrict}
                onSelect={name => selectDistrict(name === selectedDistrict ? null : name)}
                mfyGeo={mfyGeo}
                selectedMfy={selectedMfy}
              />
            </div>
            {/* Tuman ro'yxati — o'ngda */}
            <div className="w-52 flex-shrink-0 overflow-y-auto border-l"
              style={{ borderColor: dark ? 'rgba(100,140,200,0.1)' : 'rgba(0,0,0,0.06)' }}>
              {districts.map(d => (
                <button key={d.name}
                  onClick={() => selectDistrict(d.name === selectedDistrict ? null : d.name)}
                  className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 border-b transition-colors hover:opacity-80"
                  style={{
                    borderColor: dark ? 'rgba(100,140,200,0.08)' : 'rgba(0,0,0,0.05)',
                    background: d.name === selectedDistrict
                      ? (dark ? d.color + '22' : d.color + '12')
                      : 'transparent'
                  }}>
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate"
                      style={{ color: d.name === selectedDistrict ? d.color : (dark ? '#cbd5e1' : '#1e293b') }}>
                      {d.name}
                    </div>
                    <div className="text-xs" style={{ color: textSecondary }}>
                      {d.mfyCount} MFY
                    </div>
                  </div>
                  <MapPin size={11} style={{ color: d.name === selectedDistrict ? d.color : textSecondary, flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* ── Ro'yxat ko'rinishi ── */
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 p-4">
            {districts.map(d => (
              <button key={d.name}
                onClick={() => { selectDistrict(d.name); setMapView('map') }}
                className="rounded-xl p-3 text-left border transition-all hover:scale-[1.02]"
                style={{
                  background: dark ? d.color + '12' : d.color + '08',
                  borderColor: dark ? d.color + '30' : d.color + '25',
                }}>
                <div className="w-8 h-8 rounded-lg mb-2 flex items-center justify-center"
                  style={{ background: d.color + '20' }}>
                  <MapPin size={15} style={{ color: d.color }} />
                </div>
                <div className="text-xs font-bold mb-1 truncate" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
                  {d.name}
                </div>
                <div className="text-xs" style={{ color: textSecondary }}>
                  <span className="font-semibold" style={{ color: d.color }}>{d.mfyCount}</span> ta MFY
                </div>
              </button>
            ))}
          </div>
        )}

        {/* ── Tanlangan tumanga mos MFY ro'yxati ── */}
        {selectedTuman && (
          <div className="border-t px-4 py-3" style={{ borderColor: dark ? 'rgba(100,140,200,0.12)' : 'rgba(0,0,0,0.06)' }}>
            <div className="flex items-center gap-2 mb-2.5">
              <Users size={14} style={{ color: selectedTuman.color }} />
              <span className="text-xs font-semibold" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
                {selectedTuman.name} — MFY ro'yxati ({selectedMfylar.length} ta)
              </span>
            </div>
            {selectedMfylar.length === 0 ? (
              <p className="text-xs" style={{ color: textSecondary }}>Bu tuman uchun MFY topilmadi</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {selectedMfylar.map(m => (
                  <button key={m.id}
                    onClick={() => setSelectedMfyId(m.id === selectedMfyId ? null : m.id)}
                    className="text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors truncate"
                    style={{
                      background: m.id === selectedMfyId ? selectedTuman.color + '20' : (dark ? 'rgba(255,255,255,0.04)' : '#f8fafc'),
                      color: m.id === selectedMfyId ? selectedTuman.color : (dark ? '#cbd5e1' : '#334155'),
                      fontWeight: m.id === selectedMfyId ? 700 : 500,
                      border: `1px solid ${m.id === selectedMfyId ? selectedTuman.color + '50' : 'transparent'}`,
                    }}>
                    {m.name}
                  </button>
                ))}
              </div>
            )}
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
