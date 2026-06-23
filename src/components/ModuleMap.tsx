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

// ── Truck PNG marker options ──────────────────────────────────────────────────
/**
 * Yandex Maps 2.1 uchun truck PNG marker options qaytaradi.
 * /public/icons/truck.png rasmni ishlatadi + rangli status badge (HTML overlay).
 */
function makeTruckPngOptions(
  color: string,
  isSelected: boolean,
  label: string,
  ymaps: any,
): Record<string, any> {
  const imgW = isSelected ? 56 : 44
  const imgH = isSelected ? 42 : 33
  const dotS = isSelected ? 13 : 10

  // Badge + optional label — image ustiga HTML overlay
  const badgeHtml =
    `<div style="position:relative;width:${imgW}px;height:${imgH}px;overflow:visible;">` +
    // Status dot: quyi-o'ng burchakda, yarim qismi tashqariga chiqadi
    `<span style="position:absolute;bottom:-${Math.floor(dotS / 2)}px;right:-${Math.floor(dotS / 2)}px;` +
    `width:${dotS}px;height:${dotS}px;border-radius:50%;` +
    `background:${color};border:2.5px solid white;display:block;` +
    `box-shadow:0 1px 3px rgba(0,0,0,0.35);"></span>` +
    // Tanlangan bo'lsa: mashina nomi pastda
    (isSelected
      ? `<div style="position:absolute;left:50%;transform:translateX(-50%);top:${imgH + 6}px;` +
        `padding:2px 9px;border-radius:4px;background:rgba(15,23,42,0.88);` +
        `color:#fff;font-size:11px;font-weight:600;white-space:nowrap;` +
        `box-shadow:0 2px 8px rgba(0,0,0,0.4);">${label}</div>`
      : '') +
    `</div>`

  const contentLayout = ymaps.templateLayoutFactory.createClass(badgeHtml)

  return {
    iconLayout:        'default#imageWithContent',
    iconImageHref:     '/icons/truck.png',
    iconImageSize:     [imgW, imgH],
    iconImageOffset:   [-Math.floor(imgW / 2), -imgH],
    iconContentOffset: [-Math.floor(imgW / 2), -imgH],
    iconContentLayout: contentLayout,
    zIndex:            isSelected ? 1000 : 1,
    zIndexHover:       isSelected ? 1001 : 2,
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// ── Types ─────────────────────────────────────────────────────────────────────
export interface ModuleMapMarker {
  id: number
  /** [latitude, longitude] — always geographic order regardless of map engine */
  coords: [number, number]
  color: string
  label: string
  balloonContent?: string
  /** true bo'lsa — rangli doira + oq truck SVG icon (Wialon uslubi) */
  vehicleIcon?: boolean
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
// Console error suppressor: Yandex Maps 2.1 "Invalid API key" xabarini yashiradi.
// Xarita API keysiz ham ishlaydi — bu faqat Yandex console log xabaridir.
function suppressYmapsApiKeyError() {
  if ((window as any).__ymapsConsoleSuppressed) return
  ;(window as any).__ymapsConsoleSuppressed = true
  const orig = console.error.bind(console)
  console.error = (...args: any[]) => {
    const msg = String(args[0] ?? '')
    if (msg.includes('Invalid API key') || msg.includes('Yandex Maps JS API')) return
    orig(...args)
  }
}

function loadYmaps2(): Promise<void> {
  suppressYmapsApiKeyError()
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

    let options: Record<string, any>

    if (m.vehicleIcon) {
      // Chiqindi mashina — haqiqiy PNG rasm + rangli status badge
      options = makeTruckPngOptions(m.color, isSelected, m.label, ymaps)
    } else {
      // Standart doira icon (zonalar uchun)
      options = {
        preset:              isSelected ? 'islands#circleDotIconWithCaption' : 'islands#circleIcon',
        iconColor:           m.color,
        iconCaptionMaxWidth: isSelected ? '150' : '0',
        ...(isSelected ? { iconCaption: m.label } : {}),
      }
    }

    // coords interface is [lat, lon] — ymaps 2.1 also uses [lat, lon], no conversion needed
    const pm = new ymaps.Placemark(
      m.coords,
      {
        hintContent:    m.label,
        balloonContent: m.balloonContent ?? m.label,
      },
      options,
    )
    pm.events.add('click', () => handler?.(m.id === sel ? null : m.id))

    // Hover effekti: vehicleIcon bo'lmagan (doira) markerlar uchun
    if (!m.vehicleIcon) {
      pm.events.add('mouseenter', () => pm.options.set('iconColor', '#f59e0b'))
      pm.events.add('mouseleave', () => pm.options.set('iconColor', m.color))
    }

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
