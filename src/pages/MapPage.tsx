import { useEffect, useRef, useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useThemeStore } from '../store/theme'
import { Map, Layers, AlertTriangle, CheckCircle, XCircle, MinusCircle, ExternalLink, X } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────
interface MapMarker {
  id: number
  name: string
  latitude: number
  longitude: number
  type: { name: string; icon: string | null; color: string | null }
  totalSensors: number
  onlineSensors: number
  status: 'ok' | 'warning' | 'critical' | 'no-sensors'
}

// ── Status config ─────────────────────────────────────────────────────────
const STATUS_CFG = {
  ok:           { label: "Yaxshi",       color: '#16a34a', bg: '#dcfce7', border: '#86efac', icon: CheckCircle },
  warning:      { label: "Ogoh",         color: '#d97706', bg: '#fef3c7', border: '#fcd34d', icon: AlertTriangle },
  critical:     { label: "Kritik",       color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', icon: XCircle },
  'no-sensors': { label: "Sensor yo'q",  color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', icon: MinusCircle },
}

// ── Yandex Maps 2.1 loader (API key talab qilmaydi) ──────────────────────
// Bir xil script ID — ModuleMap bilan parallel yashaydi
const YMAPS2_SCRIPT_ID = 'ymaps-2-script'
const YMAPS2_SRC       = 'https://api-maps.yandex.ru/2.1/?lang=uz_UZ&mode=release'

function loadYmaps2(): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window as any
    if (win.ymaps?.Map) { win.ymaps.ready(resolve); return }
    const existing = document.getElementById(YMAPS2_SCRIPT_ID)
    if (existing) {
      existing.addEventListener('load', () => win.ymaps.ready(resolve))
      existing.addEventListener('error', () => reject(new Error('Yandex Maps 2.1 yuklanmadi')))
      return
    }
    const s = document.createElement('script')
    s.id   = YMAPS2_SCRIPT_ID
    s.src  = YMAPS2_SRC
    s.async = true
    s.onload  = () => win.ymaps.ready(resolve)
    s.onerror = () => reject(new Error('Yandex Maps 2.1 yuklanmadi'))
    document.head.appendChild(s)
  })
}

// ── Sensor marker SVG (rangli doira + sensor counts) ─────────────────────
function makeSensorSvg(color: string, online: number, total: number): string {
  const text = `${online}/${total}`
  const fs   = text.length > 4 ? 9 : text.length > 3 ? 10 : 12
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44">` +
    `<circle cx="22" cy="22" r="18" fill="${color}" stroke="white" stroke-width="3" ` +
    `style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.25))"/>` +
    `<text x="22" y="${22 + fs * 0.4}" text-anchor="middle" fill="white" ` +
    `font-size="${fs}" font-weight="700" font-family="Arial,sans-serif">${text}</text>` +
    `</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

// ── Main component ────────────────────────────────────────────────────────
export default function MapPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const navigate = useNavigate()

  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef  = useRef<any>(null)
  const placemarkRef    = useRef<any[]>([])

  const [selected,     setSelected]     = useState<MapMarker | null>(null)
  const [mapsReady,    setMapsReady]    = useState(false)
  const [mapsError,    setMapsError]    = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('all')

  // ── Data fetch ──────────────────────────────────────────────────────────
  const { data: markers = [], isLoading } = useQuery<MapMarker[]>({
    queryKey: ['map-markers'],
    queryFn: () =>
      api.get<MapMarker[]>('/organizations/map-markers').then(r => r.data),
    refetchInterval: 30_000,
  })

  const filteredMarkers = filterStatus === 'all'
    ? markers
    : markers.filter(m => m.status === filterStatus)

  // ── Load Yandex Maps 2.1 ────────────────────────────────────────────────
  useEffect(() => {
    loadYmaps2()
      .then(() => setMapsReady(true))
      .catch(err => setMapsError(err.message))
  }, [])

  // ── Init map ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapsReady || !mapContainerRef.current || mapInstanceRef.current) return

    const ymaps = (window as any).ymaps
    const first  = markers.find(m => m.latitude && m.longitude)
    const center: [number, number] = first
      ? [first.latitude, first.longitude]
      : [40.7683, 72.3523] // Andijon

    const map = new ymaps.Map(
      mapContainerRef.current,
      { center, zoom: 11, controls: ['zoomControl'] },
      { suppressMapOpenBlock: true },
    )
    mapInstanceRef.current = map

    return () => {
      try { map.destroy() } catch (_) {}
      mapInstanceRef.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapsReady])

  // ── Render markers ──────────────────────────────────────────────────────
  const renderMarkers = useCallback(() => {
    if (!mapsReady || !mapInstanceRef.current) return
    const ymaps = (window as any).ymaps
    if (!ymaps?.ready) return

    ymaps.ready(() => {
      const map = mapInstanceRef.current
      if (!map) return

      // Eski markerlarni o'chirish
      placemarkRef.current.forEach(p => { try { map.geoObjects.remove(p) } catch (_) {} })
      placemarkRef.current = []

      filteredMarkers.forEach(org => {
        if (!org.latitude || !org.longitude) return
        const cfg    = STATUS_CFG[org.status]
        const svgUrl = makeSensorSvg(cfg.color, org.onlineSensors, org.totalSensors)
        const size   = 44

        const pm = new ymaps.Placemark(
          [org.latitude, org.longitude],
          {
            hintContent:    org.name,
            balloonContent: `${org.name}: ${org.onlineSensors}/${org.totalSensors} sensor`,
          },
          {
            iconLayout:      'default#image',
            iconImageHref:   svgUrl,
            iconImageSize:   [size, size],
            iconImageOffset: [-size / 2, -size],
          },
        )

        pm.events.add('click', () => setSelected(s => s?.id === org.id ? null : org))
        map.geoObjects.add(pm)
        placemarkRef.current.push(pm)
      })
    })
  }, [mapsReady, filteredMarkers])

  useEffect(() => { renderMarkers() }, [renderMarkers])

  // ── Stats ───────────────────────────────────────────────────────────────
  const stats = {
    ok:           markers.filter(m => m.status === 'ok').length,
    warning:      markers.filter(m => m.status === 'warning').length,
    critical:     markers.filter(m => m.status === 'critical').length,
    'no-sensors': markers.filter(m => m.status === 'no-sensors').length,
  }

  const cardBg    = dark ? 'rgba(12,22,38,0.92)' : 'rgba(255,255,255,0.92)'
  const borderCol = dark ? 'rgba(100,140,200,0.14)' : 'rgba(255,255,255,0.7)'
  const textPri   = dark ? '#e2e8f0' : '#1e3a5f'
  const textSec   = dark ? '#94a3b8' : '#64748b'

  return (
    <div className="p-6 h-full flex flex-col" style={{ minHeight: 'calc(100vh - 80px)' }}>

      {/* ── Header ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center justify-between shadow-sm flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[11px] flex items-center justify-center"
            style={{ background: dark ? 'rgba(30,58,95,0.3)' : '#dbeafe' }}>
            <Map size={20} strokeWidth={1.8} style={{ color: '#1e3a5f' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Xarita</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              Tashkilotlar joylashuvi va sensor holati
            </p>
          </div>
        </div>

        {/* Stats badges */}
        <div className="flex items-center gap-2 flex-wrap">
          {(Object.keys(STATUS_CFG) as Array<keyof typeof STATUS_CFG>).map(key => {
            const cfg   = STATUS_CFG[key]
            const count = stats[key]
            if (count === 0) return null
            return (
              <button
                key={key}
                onClick={() => setFilterStatus(filterStatus === key ? 'all' : key)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '5px 10px', borderRadius: 20,
                  background: filterStatus === key ? cfg.color : (dark ? 'rgba(100,140,200,0.08)' : cfg.bg),
                  border: `1px solid ${filterStatus === key ? cfg.color : cfg.border}`,
                  color: filterStatus === key ? '#fff' : cfg.color,
                  fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <span style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: filterStatus === key ? '#fff' : cfg.color,
                  display: 'inline-block', flexShrink: 0,
                }} />
                {cfg.label}: {count}
              </button>
            )
          })}
          {filterStatus !== 'all' && (
            <button
              onClick={() => setFilterStatus('all')}
              style={{
                padding: '5px 10px', borderRadius: 20, border: 'none',
                background: dark ? 'rgba(100,140,200,0.15)' : 'rgba(30,58,95,0.08)',
                color: textSec, fontSize: 12, fontWeight: 500, cursor: 'pointer',
              }}
            >
              Barchasi
            </button>
          )}
        </div>
      </div>

      {/* ── Map container ── */}
      <div className="flex-1 relative" style={{ minHeight: 500 }}>

        {/* Map div */}
        <div
          ref={mapContainerRef}
          style={{
            position: 'absolute', inset: 0,
            borderRadius: 16, overflow: 'hidden',
            border: `1px solid ${borderCol}`,
            boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
          }}
        />

        {/* Loading overlay */}
        {(isLoading || (!mapsReady && !mapsError)) && (
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 16,
            background: cardBg, display: 'flex', alignItems: 'center',
            justifyContent: 'center', flexDirection: 'column', gap: 12,
            zIndex: 5,
          }}>
            <Layers size={32} style={{ color: textSec, opacity: 0.4 }} />
            <p style={{ fontSize: 14, color: textSec }}>
              {isLoading ? "Ma'lumotlar yuklanmoqda..." : 'Xarita yuklanmoqda...'}
            </p>
          </div>
        )}

        {/* Error overlay */}
        {mapsError && (
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 16,
            background: cardBg, display: 'flex', alignItems: 'center',
            justifyContent: 'center', flexDirection: 'column', gap: 12,
            zIndex: 5,
          }}>
            <AlertTriangle size={32} style={{ color: '#dc2626', opacity: 0.6 }} />
            <p style={{ fontSize: 13, color: '#dc2626', textAlign: 'center', maxWidth: 400 }}>
              {mapsError}
            </p>
          </div>
        )}

        {/* No markers */}
        {mapsReady && !mapsError && !isLoading && markers.length === 0 && (
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 16,
            background: cardBg, display: 'flex', alignItems: 'center',
            justifyContent: 'center', flexDirection: 'column', gap: 12,
            pointerEvents: 'none', zIndex: 5,
          }}>
            <Map size={40} style={{ color: textSec, opacity: 0.3 }} />
            <p style={{ fontSize: 14, color: textSec }}>
              Koordinatalari mavjud tashkilotlar topilmadi
            </p>
          </div>
        )}

        {/* Popup */}
        {selected && (
          <div style={{
            position: 'absolute', bottom: 20, left: 20,
            width: 280, zIndex: 10,
            background: cardBg,
            backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
            border: `1px solid ${borderCol}`,
            borderRadius: 16,
            boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
            padding: '16px',
          }}>
            {/* Close */}
            <button
              onClick={() => setSelected(null)}
              style={{
                position: 'absolute', top: 10, right: 10,
                width: 24, height: 24, borderRadius: 6, border: 'none',
                background: 'transparent', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: textSec,
              }}
            >
              <X size={14} />
            </button>

            {/* Status badge */}
            {(() => {
              const cfg = STATUS_CFG[selected.status]
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: cfg.color }}>{cfg.label}</span>
                  {selected.type?.name && (
                    <span style={{ fontSize: 11, color: textSec, marginLeft: 'auto', paddingRight: 24 }}>
                      {selected.type.name}
                    </span>
                  )}
                </div>
              )
            })()}

            {/* Name */}
            <p style={{ fontSize: 14, fontWeight: 700, color: textPri, margin: '0 0 10px', lineHeight: 1.3 }}>
              {selected.name}
            </p>

            {/* Sensor stats */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
              {[
                { label: 'Jami',    value: selected.totalSensors,                           color: textSec   },
                { label: 'Online',  value: selected.onlineSensors,                          color: '#16a34a' },
                { label: 'Offline', value: selected.totalSensors - selected.onlineSensors,  color: '#dc2626' },
              ].map(s => (
                <div key={s.label} style={{
                  flex: 1, textAlign: 'center', padding: '8px 4px', borderRadius: 10,
                  background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)',
                }}>
                  <p style={{ fontSize: 18, fontWeight: 700, color: s.color, margin: 0 }}>{s.value}</p>
                  <p style={{ fontSize: 10, color: textSec, margin: 0 }}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* Go to detail */}
            <button
              onClick={() => navigate(`/organizations/${selected.id}`)}
              style={{
                width: '100%', padding: '8px 0', borderRadius: 10,
                border: '1px solid rgba(30,58,95,0.2)',
                background: dark ? 'rgba(30,58,95,0.2)' : 'rgba(30,58,95,0.06)',
                color: dark ? '#93c5fd' : '#1e3a5f',
                fontSize: 12.5, fontWeight: 600,
                cursor: 'pointer', display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: 6,
                transition: 'background 0.15s',
              }}
            >
              <ExternalLink size={13} />
              Batafsil ko'rish
            </button>
          </div>
        )}

        {/* Legend */}
        {mapsReady && !mapsError && markers.length > 0 && (
          <div style={{
            position: 'absolute', top: 12, right: 12, zIndex: 10,
            background: cardBg,
            backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            border: `1px solid ${borderCol}`,
            borderRadius: 12, padding: '10px 14px',
            display: 'flex', flexDirection: 'column', gap: 7,
          }}>
            {(Object.entries(STATUS_CFG) as [string, typeof STATUS_CFG['ok']][]).map(([key, cfg]) => (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />
                <span style={{ fontSize: 11, color: textSec }}>{cfg.label}</span>
              </div>
            ))}
            <div style={{ borderTop: `1px solid ${borderCol}`, marginTop: 2, paddingTop: 6, fontSize: 10, color: textSec }}>
              Marker ichida: online/jami sensor
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
