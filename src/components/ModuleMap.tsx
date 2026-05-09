import { useEffect, useRef } from 'react'

// ─────────────────────────────────────────────────────────────────────────────
// ModuleMap — unified map component for all SmartCity module pages.
//
// PUBLIC INTERFACE (stable — pages must NOT change when migrating map version):
//   ModuleMapMarker.coords = [latitude, longitude]   ← geographic order always
//
// CURRENT ENGINE: Yandex Maps 2.1 (no API key required)
//   Script: https://api-maps.yandex.ru/2.1/
//   Coords API: [lat, lon]  ← matches our interface directly
//
// FUTURE MIGRATION → Yandex Maps v3 (requires VITE_YANDEX_MAPS_KEY):
//   1. Change MAPS_ENGINE to 'v3'
//   2. Set YMAPS_V3_KEY = import.meta.env.VITE_YANDEX_MAPS_KEY
//   3. Implement the v3 branch in loadMap() / syncMarkers()
//      Note: v3 coords order is [lon, lat] — swap inside this file only,
//            pages stay untouched because the interface is [lat, lon].
//   4. Pages require zero changes — they all pass ModuleMapMarker[] as-is.
// ─────────────────────────────────────────────────────────────────────────────

// ── Config — change only this section when switching versions ─────────────────
type MapEngine = 'ymaps2' | 'ymaps3'
const MAPS_ENGINE: MapEngine = 'ymaps2'

// Yandex Maps 2.1 (active)
const YMAPS2_SCRIPT_ID = 'ymaps-2-script'
const YMAPS2_SRC       = 'https://api-maps.yandex.ru/2.1/?lang=uz_UZ&mode=release'

// Yandex Maps v3 (future — uncomment and fill when API key is available)
// const YMAPS_V3_KEY    = import.meta.env.VITE_YANDEX_MAPS_KEY ?? ''
// const YMAPS3_SCRIPT_ID = 'ymaps-3-script'
// const YMAPS3_SRC       = `https://api-maps.yandex.ru/v3/?lang=uz_UZ&apikey=${YMAPS_V3_KEY}`

// Default map center: Andijon viloyati
const DEFAULT_CENTER: [number, number] = [40.7683, 72.3523]
const DEFAULT_ZOOM = 13
// ─────────────────────────────────────────────────────────────────────────────

// ── Types ─────────────────────────────────────────────────────────────────────
export interface ModuleMapMarker {
  id: number
  /** [latitude, longitude] — always geographic order regardless of map engine */
  coords: [number, number]
  color: string
  label: string
  balloonContent?: string
}

interface Props {
  markers: ModuleMapMarker[]
  /** [latitude, longitude] */
  center?: [number, number]
  zoom?: number
  selectedId?: number | null
  onSelect?: (id: number | null) => void
  style?: React.CSSProperties
}

// ── ymaps 2.1 loader ──────────────────────────────────────────────────────────
function loadYmaps2(): Promise<void> {
  return new Promise(resolve => {
    const win = window as any
    if (win.ymaps?.Map) { win.ymaps.ready(resolve); return }
    if (!document.getElementById(YMAPS2_SCRIPT_ID)) {
      const s = document.createElement('script')
      s.id = YMAPS2_SCRIPT_ID
      s.src = YMAPS2_SRC
      s.async = true
      s.onload = () => win.ymaps.ready(resolve)
      document.head.appendChild(s)
    } else {
      document.getElementById(YMAPS2_SCRIPT_ID)!.addEventListener('load', () => win.ymaps.ready(resolve))
    }
  })
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ModuleMap({
  markers,
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  selectedId,
  onSelect,
  style,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef       = useRef<any>(null)
  const placemarkRef = useRef<any[]>([])
  // keep latest props in ref so callbacks don't stale-close
  const propsRef = useRef({ markers, selectedId, onSelect })
  propsRef.current = { markers, selectedId, onSelect }

  if (MAPS_ENGINE === 'ymaps2') {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return <Ymaps2Map
      containerRef={containerRef}
      mapRef={mapRef}
      placemarkRef={placemarkRef}
      propsRef={propsRef}
      center={center}
      zoom={zoom}
      markers={markers}
      selectedId={selectedId}
      style={style}
    />
  }

  // MAPS_ENGINE === 'ymaps3' — implement when API key is available
  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', ...style,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#ef4444', fontSize: 12, fontWeight: 600 }}>
      Yandex Maps v3: API key kerak (VITE_YANDEX_MAPS_KEY)
    </div>
  )
}

// ── ymaps 2.1 implementation ──────────────────────────────────────────────────
function Ymaps2Map({
  containerRef,
  mapRef,
  placemarkRef,
  propsRef,
  center,
  zoom,
  markers,
  selectedId,
  style,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>
  mapRef:       React.MutableRefObject<any>
  placemarkRef: React.MutableRefObject<any[]>
  propsRef:     React.MutableRefObject<{ markers: ModuleMapMarker[]; selectedId?: number | null; onSelect?: (id: number | null) => void }>
  center:  [number, number]
  zoom:    number
  markers: ModuleMapMarker[]
  selectedId?: number | null
  style?:  React.CSSProperties
}) {
  // Init map once
  useEffect(() => {
    if (!containerRef.current) return
    let destroyed = false

    loadYmaps2().then(() => {
      if (destroyed || !containerRef.current) return
      const ymaps = (window as any).ymaps
      if (mapRef.current) { syncMarkers(ymaps, mapRef, placemarkRef, propsRef); return }

      const map = new ymaps.Map(containerRef.current, {
        center,
        zoom,
        controls: ['zoomControl'],
      }, { suppressMapOpenBlock: true })
      mapRef.current = map
      syncMarkers(ymaps, mapRef, placemarkRef, propsRef)
    })

    return () => {
      destroyed = true
      if (mapRef.current) {
        try { mapRef.current.destroy() } catch (_) {}
        mapRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-render markers on change
  useEffect(() => {
    const ymaps = (window as any).ymaps
    if (!mapRef.current || !ymaps?.ready) return
    ymaps.ready(() => syncMarkers(ymaps, mapRef, placemarkRef, propsRef))
  }, [markers, selectedId, mapRef, placemarkRef, propsRef])

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', ...style }} />
  )
}

// ── ymaps 2.1 marker sync ─────────────────────────────────────────────────────
function syncMarkers(
  ymaps: any,
  mapRef:       React.MutableRefObject<any>,
  placemarkRef: React.MutableRefObject<any[]>,
  propsRef:     React.MutableRefObject<{ markers: ModuleMapMarker[]; selectedId?: number | null; onSelect?: (id: number | null) => void }>,
) {
  const map = mapRef.current
  if (!map) return
  const { markers: ms, selectedId: sel, onSelect: handler } = propsRef.current

  // Remove old placemarks
  placemarkRef.current.forEach(p => map.geoObjects.remove(p))
  placemarkRef.current = []

  ms.forEach(m => {
    const isSelected = m.id === sel
    // coords interface is [lat, lon] — ymaps 2.1 also uses [lat, lon], no conversion needed
    const pm = new ymaps.Placemark(
      m.coords,
      {
        hintContent:    m.label,
        balloonContent: m.balloonContent ?? m.label,
      },
      {
        preset:              isSelected ? 'islands#circleDotIconWithCaption' : 'islands#circleIcon',
        iconColor:           m.color,
        iconCaptionMaxWidth: isSelected ? '150' : '0',
        ...(isSelected ? { iconCaption: m.label } : {}),
      },
    )
    pm.events.add('click', () => handler?.(m.id === sel ? null : m.id))
    map.geoObjects.add(pm)
    placemarkRef.current.push(pm)
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// HOW TO MIGRATE TO ymaps v3 (when API key is ready):
//
// Step 1 — Set the API key in .env:
//   VITE_YANDEX_MAPS_KEY=your_real_api_key_here
//
// Step 2 — Change engine at top of this file:
//   const MAPS_ENGINE: MapEngine = 'ymaps3'
//   Uncomment YMAPS_V3_KEY, YMAPS3_SCRIPT_ID, YMAPS3_SRC constants.
//
// Step 3 — Add loadYmaps3() function (similar to loadYmaps2 but uses YMAPS3_SRC).
//
// Step 4 — Implement Ymaps3Map component (similar to Ymaps2Map) with:
//   - new YMap(container, { location: { center: [lon, lat], zoom } })
//     NOTE: v3 coords are [lon, lat] — reverse from our interface!
//     Convert inside this file: [m.coords[1], m.coords[0]]
//   - new YMapMarker({ coordinates: [m.coords[1], m.coords[0]] }, domEl)
//   - addChild / removeChild instead of geoObjects.add / remove
//
// Step 5 — Route to Ymaps3Map in ModuleMap() instead of Ymaps2Map.
//
// Pages (UylarNazorat, IssiqlikNazorat, TozaHudud, Obodonlashtirish):
//   NO CHANGES NEEDED — they pass ModuleMapMarker[] with [lat, lon] always.
// ─────────────────────────────────────────────────────────────────────────────
