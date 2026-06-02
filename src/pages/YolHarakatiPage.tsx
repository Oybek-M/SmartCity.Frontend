// frontend/src/pages/YolHarakatiPage.tsx
// Task 10: Yo'l harakati nazorati — MVP
// Haqiqiy ma'lumotlar: Azizbekdan olinadi (kutilmoqda)
import { useState, useRef, useEffect } from 'react'
import { useThemeStore } from '../store/theme'
import {
  Car, AlertTriangle, Activity, CheckCircle2,
  Clock, MapPin, Info, TrendingUp, Eye,
  Navigation, Gauge, Wifi, WifiOff,
} from 'lucide-react'

// ── Mock ma'lumotlar (haqiqiy integratsiya kutilmoqda) ───────────────────────
const MONITORING_POINTS = [
  { id: 1, name: "Andijon–Namangan yo'li", lat: 40.7821, lng: 72.3442, status: 'active', cameras: 3, speed: 62, flow: 'normal' },
  { id: 2, name: 'Bobur ko\'chasi', lat: 40.7651, lng: 72.3521, status: 'active', cameras: 2, speed: 45, flow: 'slow' },
  { id: 3, name: "Asaka yo'li", lat: 40.6923, lng: 72.2741, status: 'active', cameras: 4, speed: 78, flow: 'normal' },
  { id: 4, name: 'Markaziy ko\'cha', lat: 40.7756, lng: 72.3467, status: 'inactive', cameras: 1, speed: 0, flow: 'unknown' },
  { id: 5, name: "Shahrixon yo'li", lat: 40.7234, lng: 72.4123, status: 'active', cameras: 2, speed: 55, flow: 'normal' },
  { id: 6, name: 'Navro\'z ko\'chasi', lat: 40.7812, lng: 72.3589, status: 'active', cameras: 3, speed: 38, flow: 'slow' },
  { id: 7, name: "Oltinko'l yo'li", lat: 40.8012, lng: 72.2934, status: 'inactive', cameras: 2, speed: 0, flow: 'unknown' },
  { id: 8, name: 'Ring yo\'li (G\'arb)', lat: 40.7534, lng: 72.3178, status: 'active', cameras: 5, speed: 71, flow: 'fast' },
]

const INCIDENTS = [
  { id: 1, type: 'accident', location: "Bobur ko'chasi, 14-uy yaqini", time: '14:32', status: 'active', priority: 'high' },
  { id: 2, type: 'congestion', location: 'Markaziy ko\'cha — bozor hududi', time: '15:10', status: 'active', priority: 'medium' },
  { id: 3, type: 'road-work', location: "Asaka yo'li km 3.2", time: '09:00', status: 'active', priority: 'low' },
  { id: 4, type: 'accident', location: 'Ring yo\'li, G\'arb kirish', time: '12:15', status: 'resolved', priority: 'high' },
]

// ── Flow badge ────────────────────────────────────────────────────────────────
function FlowBadge({ flow }: { flow: string }) {
  const c = flow === 'fast' ? { bg: '#dcfce7', color: '#16a34a', label: 'Erkin' }
    : flow === 'normal' ? { bg: '#dbeafe', color: '#1d4ed8', label: "Me'yoriy" }
    : flow === 'slow' ? { bg: '#fef3c7', color: '#d97706', label: 'Sekin' }
    : { bg: '#f3f4f6', color: '#6b7280', label: 'Noma\'lum' }

  return (
    <span style={{ fontSize: 11, fontWeight: 600, color: c.color, background: c.bg, borderRadius: 6, padding: '2px 8px' }}>
      {c.label}
    </span>
  )
}

// ── Incident badge ────────────────────────────────────────────────────────────
function IncidentIcon({ type }: { type: string }) {
  if (type === 'accident') return <AlertTriangle size={14} style={{ color: '#dc2626' }} />
  if (type === 'congestion') return <Clock size={14} style={{ color: '#d97706' }} />
  return <Navigation size={14} style={{ color: '#0369a1' }} />
}

// ── Leaflet xarita (CDN) — useRef bilan memory leak oldini olindi ────────────
function TrafficMap({ dark }: { dark: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef       = useRef<any>(null)

  useEffect(() => {
    // Leaflet CSS
    if (!document.getElementById('leaflet-css-yol')) {
      const link = Object.assign(document.createElement('link'), {
        id: 'leaflet-css-yol', rel: 'stylesheet',
        href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
      })
      document.head.appendChild(link)
    }

    const buildMap = () => {
      const L  = (window as any).L
      const el = containerRef.current
      if (!L || !el || mapRef.current) return

      const map = L.map(el, { scrollWheelZoom: false }).setView([40.7721, 72.3456], 13)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map)

      MONITORING_POINTS.forEach(p => {
        const color = p.status === 'active'
          ? (p.flow === 'fast' ? '#16a34a' : p.flow === 'slow' ? '#d97706' : '#1d4ed8')
          : '#6b7280'
        L.circleMarker([p.lat, p.lng], { radius: 10, color, fillColor: color, fillOpacity: 0.85, weight: 2 })
          .addTo(map)
          .bindPopup(`<strong>${p.name}</strong><br/>Tezlik: ${p.speed > 0 ? `${p.speed} km/h` : "Noma'lum"}<br/>Kameralar: ${p.cameras} ta`)
      })

      INCIDENTS.filter(i => i.status === 'active').forEach(inc => {
        const pt = MONITORING_POINTS.find(p => p.name.includes(inc.location.split(',')[0].split(' ')[0]))
        if (!pt) return
        L.circleMarker([pt.lat + 0.003, pt.lng + 0.003], {
          radius: 8, color: '#dc2626', fillColor: '#fee2e2', fillOpacity: 0.9, weight: 3,
        }).addTo(map).bindPopup(`⚠️ <strong>Hodisa</strong><br/>${inc.location}<br/>Vaqt: ${inc.time}`)
      })

      mapRef.current = map
    }

    if ((window as any).L) {
      buildMap()
    } else {
      const scriptId = 'leaflet-js-yol'
      if (!document.getElementById(scriptId)) {
        const s = Object.assign(document.createElement('script'), {
          id: scriptId, src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', async: true,
        })
        s.onload = buildMap
        document.head.appendChild(s)
      } else {
        document.getElementById(scriptId)!.addEventListener('load', buildMap)
      }
    }

    return () => {
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null }
    }
  }, [])

  return (
    <div ref={containerRef} style={{
      width: '100%', height: '100%', borderRadius: 12,
      filter: dark ? 'brightness(0.82) saturate(0.85)' : 'none',
    }} />
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function YolHarakatiPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const [activeTab, setActiveTab] = useState<'overview' | 'points' | 'incidents'>('overview')

  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border  = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.1)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  const activePoints   = MONITORING_POINTS.filter(p => p.status === 'active').length
  const activeIncidents = INCIDENTS.filter(i => i.status === 'active').length
  const avgSpeed = Math.round(
    MONITORING_POINTS.filter(p => p.speed > 0).reduce((s, p) => s + p.speed, 0) /
    MONITORING_POINTS.filter(p => p.speed > 0).length
  )

  return (
    <div className="p-5 space-y-4">

      {/* Header */}
      <div style={{
        background: cardBg, border: `1px solid ${border}`, borderRadius: 16,
        padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14,
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{ width: 46, height: 46, borderRadius: 14, background: '#e0f2fe', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(3,105,161,0.2)' }}>
          <Car size={24} style={{ color: '#0369a1' }} strokeWidth={1.8} />
        </div>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: txtMain, margin: 0 }}>
            Yo'l harakati nazorati
          </h1>
          <p style={{ fontSize: 12.5, color: txtSub, margin: 0 }}>
            Andijon viloyati yo'l monitoring tizimi
          </p>
        </div>
        {/* Integratsiya xabari */}
        <div style={{
          marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8,
          background: dark ? 'rgba(217,119,6,0.1)' : '#fffbeb',
          border: `1px solid ${dark ? 'rgba(217,119,6,0.25)' : '#fde68a'}`,
          borderRadius: 10, padding: '7px 12px',
        }}>
          <Info size={14} style={{ color: '#d97706', flexShrink: 0 }} />
          <span style={{ fontSize: 11.5, color: dark ? '#fcd34d' : '#92400e' }}>
            Haqiqiy integratsiya: Azizbek ma'lumotlari kutilmoqda
          </span>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12 }}>
        {[
          { label: 'Kuzatuv nuqtalari', val: MONITORING_POINTS.length, color: '#1e40af', bg: '#dbeafe', icon: <MapPin size={18} /> },
          { label: 'Aktiv nuqtalar', val: activePoints, color: '#16a34a', bg: '#dcfce7', icon: <Wifi size={18} /> },
          { label: 'Nofaol', val: MONITORING_POINTS.length - activePoints, color: '#6b7280', bg: '#f3f4f6', icon: <WifiOff size={18} /> },
          { label: "O'rtacha tezlik", val: `${avgSpeed} km/h`, color: '#0891b2', bg: '#cffafe', icon: <Gauge size={18} /> },
          { label: 'Aktiv hodisalar', val: activeIncidents, color: '#dc2626', bg: '#fee2e2', icon: <AlertTriangle size={18} /> },
          { label: 'Jami kameralar', val: MONITORING_POINTS.reduce((s, p) => s + p.cameras, 0), color: '#7c3aed', bg: '#f3e8ff', icon: <Eye size={18} /> },
        ].map(st => (
          <div key={st.label} style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 14, padding: '14px 16px', backdropFilter: 'blur(8px)' }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: st.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8, color: st.color }}>
              {st.icon}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: st.color }}>{st.val}</div>
            <div style={{ fontSize: 11, color: txtSub, marginTop: 2 }}>{st.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)', borderRadius: 10, padding: 4 }}>
        {([['overview', 'Umumiy ko\'rinish', <Activity size={13} />], ['points', "Kuzatuv nuqtalari", <MapPin size={13} />], ['incidents', 'Hodisalar', <AlertTriangle size={13} />]] as const).map(([key, label, icon]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as any)}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '8px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontSize: 12.5, fontWeight: 600, transition: 'all 0.15s',
              background: activeTab === key ? (dark ? 'rgba(3,105,161,0.2)' : '#fff') : 'transparent',
              color: activeTab === key ? '#0369a1' : txtSub,
              boxShadow: activeTab === key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 12 }}>

          {/* Map */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, overflow: 'hidden', minHeight: 400 }}>
            <div style={{ padding: '12px 16px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Navigation size={14} style={{ color: '#0369a1' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>Xarita</span>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>
                {[
                  { color: '#16a34a', label: 'Erkin' },
                  { color: '#d97706', label: 'Sekin' },
                  { color: '#1d4ed8', label: "Me'yoriy" },
                  { color: '#dc2626', label: 'Hodisa' },
                ].map(l => (
                  <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.color }} />
                    <span style={{ fontSize: 10.5, color: txtSub }}>{l.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ height: 380 }}>
              <TrafficMap dark={dark} />
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Traffic flow chart */}
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: txtMain, marginBottom: 12 }}>
                Trafik oqimi
              </div>
              {(['fast', 'normal', 'slow'] as const).map(f => {
                const c = f === 'fast'
                  ? { label: 'Erkin', color: '#16a34a', bg: '#dcfce7' }
                  : f === 'normal' ? { label: "Me'yoriy", color: '#1d4ed8', bg: '#dbeafe' }
                  : { label: 'Sekin', color: '#d97706', bg: '#fef3c7' }
                const cnt = MONITORING_POINTS.filter(p => p.flow === f).length
                const pct = Math.round(cnt / activePoints * 100)
                return (
                  <div key={f} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: c.color }}>{c.label}</span>
                      <span style={{ fontSize: 12, color: txtSub }}>{cnt} nuqta ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 6, background: dark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: c.color, borderRadius: 6, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Aktiv hodisalar */}
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: txtMain, marginBottom: 10 }}>
                Aktiv hodisalar ({activeIncidents})
              </div>
              {INCIDENTS.filter(i => i.status === 'active').map(inc => (
                <div key={inc.id} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                  padding: '8px 0', borderBottom: `1px solid ${border}`,
                }}>
                  <div style={{ marginTop: 2, flexShrink: 0 }}>
                    <IncidentIcon type={inc.type} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: txtMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {inc.location}
                    </div>
                    <div style={{ fontSize: 11, color: txtSub }}>{inc.time}</div>
                  </div>
                  <div style={{ flexShrink: 0, marginLeft: 'auto' }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: inc.priority === 'high' ? '#dc2626' : inc.priority === 'medium' ? '#d97706' : '#6b7280', background: inc.priority === 'high' ? '#fee2e2' : inc.priority === 'medium' ? '#fef3c7' : '#f3f4f6', borderRadius: 5, padding: '2px 6px' }}>
                      {inc.priority === 'high' ? 'Yuqori' : inc.priority === 'medium' ? "O'rta" : 'Past'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Kuzatuv nuqtalari */}
      {activeTab === 'points' && (
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.04)' }}>
                {['#', 'Nuqta nomi', 'Holat', 'Tezlik', 'Trafik', 'Kameralar'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: txtSub, borderBottom: `1px solid ${border}` }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MONITORING_POINTS.map((p, i) => (
                <tr key={p.id} style={{ borderBottom: `1px solid ${border}` }}>
                  <td style={{ padding: '10px 14px', color: txtSub, fontSize: 11 }}>{i + 1}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: txtMain }}>{p.name}</td>
                  <td style={{ padding: '10px 14px' }}>
                    {p.status === 'active'
                      ? <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><div style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a' }} /><span style={{ fontSize: 12, color: '#16a34a' }}>Aktiv</span></span>
                      : <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><div style={{ width: 6, height: 6, borderRadius: '50%', background: '#6b7280' }} /><span style={{ fontSize: 12, color: txtSub }}>Nofaol</span></span>
                    }
                  </td>
                  <td style={{ padding: '10px 14px', color: txtMain, fontWeight: 600 }}>
                    {p.speed > 0 ? `${p.speed} km/h` : '—'}
                  </td>
                  <td style={{ padding: '10px 14px' }}><FlowBadge flow={p.flow} /></td>
                  <td style={{ padding: '10px 14px', color: txtSub }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Eye size={12} /> {p.cameras}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Hodisalar */}
      {activeTab === 'incidents' && (
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.04)' }}>
                {['Tur', 'Manzil', 'Vaqt', 'Ustuvorlik', 'Holat'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: txtSub, borderBottom: `1px solid ${border}` }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INCIDENTS.map(inc => (
                <tr key={inc.id} style={{ borderBottom: `1px solid ${border}` }}>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <IncidentIcon type={inc.type} />
                      <span style={{ fontSize: 12, color: txtSub }}>
                        {inc.type === 'accident' ? 'Avtohalokat' : inc.type === 'congestion' ? 'Tirbandlik' : "Yo'l ishi"}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '10px 14px', color: txtMain, fontWeight: 500 }}>{inc.location}</td>
                  <td style={{ padding: '10px 14px', color: txtSub }}>{inc.time}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{ fontSize: 11, fontWeight: 600, borderRadius: 6, padding: '2px 8px',
                      color: inc.priority === 'high' ? '#dc2626' : inc.priority === 'medium' ? '#d97706' : '#6b7280',
                      background: inc.priority === 'high' ? '#fee2e2' : inc.priority === 'medium' ? '#fef3c7' : '#f3f4f6',
                    }}>
                      {inc.priority === 'high' ? 'Yuqori' : inc.priority === 'medium' ? "O'rta" : 'Past'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    {inc.status === 'active'
                      ? <span style={{ fontSize: 11, fontWeight: 600, color: '#dc2626', background: '#fee2e2', borderRadius: 6, padding: '2px 8px' }}>Aktiv</span>
                      : <span style={{ fontSize: 11, fontWeight: 600, color: '#16a34a', background: '#dcfce7', borderRadius: 6, padding: '2px 8px', display: 'flex', alignItems: 'center', gap: 4, width: 'fit-content' }}>
                          <CheckCircle2 size={11} /> Hal qilindi
                        </span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Ma'lumot manba xabari */}
      <div style={{
        background: dark ? 'rgba(3,105,161,0.08)' : '#f0f9ff',
        border: `1px solid ${dark ? 'rgba(3,105,161,0.2)' : '#bae6fd'}`,
        borderRadius: 12, padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <TrendingUp size={15} style={{ color: '#0369a1', flexShrink: 0 }} />
        <p style={{ fontSize: 12, color: dark ? '#7dd3fc' : '#0369a1', margin: 0 }}>
          <strong>Integratsiya rejasi:</strong> Haqiqiy yo'l harakati ma'lumotlari Azizbek orqali
          ulash texnik imkoniyatlari aniqlanmoqda. Hozirda MVP ko'rinishi namoyish etilmoqda.
          Kameralar va real-time trafik ma'lumotlari integratsiyasidan so'ng yangilanadi.
        </p>
      </div>

    </div>
  )
}
