import { useEffect, useRef } from 'react'
import { Map as MaplibreMap, NavigationControl, FullscreenControl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { BasemapKey, DistrictInfo, GeoCollection, MfyGeoCollection } from '../lib/mapData'
import {
  districtCodeFor, STREET_TYPE_COLORS, STREET_TYPE_DEFAULT,
  POI_CATEGORIES, POI_DISTRICT_CODE,
  LIBERTY_STYLE_URL, satelliteStyle, relyefStyle,
} from '../lib/mapData'

// Eski tuman-chegara GeoJSON'idagi nomlar yangi kanonik nomlardan farq qiladi
const BOUNDARY_ALIAS: Record<string, string> = {
  'Jalaquduq tumani': "Jalaqudug' tumani",
  'Marxamat tumani':  'Marhamat tumani',
  'Xonabod shahar':   'Xonobod tumani',
}
const boundaryName = (canonical: string): string => BOUNDARY_ALIAS[canonical] ?? canonical

// Mahalla uchun barqaror (id'ga bog'liq) rang — vircity.uz MAHALLA_PALETTE bilan bir xil
const MAHALLA_PALETTE = ['#4da3ff', '#57c98a', '#ffb454', '#b07cff', '#ff8fa3', '#4dd6d6', '#ffd166', '#9ad04f', '#ff9f6b', '#8fa8ff']
function mahallaColor(id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return MAHALLA_PALETTE[h % MAHALLA_PALETTE.length]
}

function geomBounds(geometry: any): [number, number, number, number] {
  const b: [number, number, number, number] = [180, 90, -180, -90]
  const walk = (a: any) => {
    if (typeof a[0] === 'number') {
      if (a[0] < b[0]) b[0] = a[0]
      if (a[1] < b[1]) b[1] = a[1]
      if (a[0] > b[2]) b[2] = a[0]
      if (a[1] > b[3]) b[3] = a[1]
    } else a.forEach(walk)
  }
  walk(geometry.coordinates)
  return b
}
function fcBounds(fc: { features: any[] }): [number, number, number, number] {
  const b: [number, number, number, number] = [180, 90, -180, -90]
  fc.features.forEach(f => {
    const fb = geomBounds(f.geometry)
    if (fb[0] < b[0]) b[0] = fb[0]
    if (fb[1] < b[1]) b[1] = fb[1]
    if (fb[2] > b[2]) b[2] = fb[2]
    if (fb[3] > b[3]) b[3] = fb[3]
  })
  return b
}

function styleFor(basemap: BasemapKey): any {
  if (basemap === 'sputnik') return satelliteStyle()
  if (basemap === 'relyef') return relyefStyle()
  return LIBERTY_STYLE_URL
}

interface Props {
  districts: DistrictInfo[]
  geo: GeoCollection | null
  selectedDistrict: string | null
  onSelect: (name: string) => void
  mfyGeo: MfyGeoCollection | null
  selectedMfy: { name: string; district: string } | null
  onSelectMfy: (name: string, district: string) => void
  basemap: BasemapKey
  view3d: boolean
}

export default function TumanlarXaritaGL({
  districts, geo, selectedDistrict, onSelect, mfyGeo, selectedMfy, onSelectMfy, basemap, view3d,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MaplibreMap | null>(null)
  const hoverIdRef = useRef<string | null>(null)
  const hoverDistrictRef = useRef<string | null>(null)
  const selStreetRef = useRef<string | null>(null)
  const loadedStreetDcRef = useRef<Set<string>>(new Set())
  const loadedStreetIdxDcRef = useRef<Set<string>>(new Set())
  const loadedPoiDcRef = useRef<Set<string>>(new Set())
  const eventsWiredRef = useRef(false)
  const prevBasemapRef = useRef(basemap)
  const stateRef = useRef({ districts, geo, selectedDistrict, onSelect, mfyGeo, selectedMfy, onSelectMfy, basemap, view3d })
  stateRef.current = { districts, geo, selectedDistrict, onSelect, mfyGeo, selectedMfy, onSelectMfy, basemap, view3d }

  // ── Provinsiya darajasi: barcha 16 tuman chegarasi ──────────────────────
  function buildProvinceSource(): any {
    const { districts: ds, geo: g } = stateRef.current
    const feats = ds.map(info => {
      const feat = g?.features.find(f => f.properties.district === boundaryName(info.name))
      if (!feat) return null
      return { type: 'Feature', geometry: feat.geometry, properties: { district: info.name, color: info.color } }
    }).filter(Boolean)
    return { type: 'FeatureCollection', features: feats }
  }

  // ── Tuman darajasi: shu tumanning MFY (mahalla) poligonlari ─────────────
  function buildMahallaSource(dc: string): any {
    const { mfyGeo: mg, selectedDistrict: sel } = stateRef.current
    const feats = (mg?.features ?? []).filter(f => f.properties.d === sel).map(f => ({
      type: 'Feature', geometry: f.geometry,
      properties: {
        id: f.properties.n + '|' + f.properties.d, // barqaror va noyob (haqiqiy id maydoni yo'q)
        name: f.properties.n, dist: f.properties.d, area: f.properties.a ?? 0,
        color: mahallaColor(f.properties.n + f.properties.d),
      },
    }))
    return { type: 'FeatureCollection', features: feats }
  }

  function buildStreetSource(dc: string): any {
    const idxRows: any[] = (window as any).STREET_IDX?.[dc] ?? []
    const streetData = (window as any).STREET_GEO?.[dc] ?? {}
    const feats = idxRows.map(row => {
      const [sid, name, type] = row
      const lines = streetData[sid]
      if (!lines || !lines.length) return null
      return {
        type: 'Feature', geometry: { type: 'MultiLineString', coordinates: lines },
        properties: { sid, name, type, color: STREET_TYPE_COLORS[type] ?? STREET_TYPE_DEFAULT },
      }
    }).filter(Boolean)
    return { type: 'FeatureCollection', features: feats }
  }

  function buildPoiSource(dc: string): any {
    const poiData = (window as any).POI_DATA?.[dc]
    return poiData ?? { type: 'FeatureCollection', features: [] }
  }

  // ── Xarita qatlamlarini (asosiy stil qayta yuklanganda ham) yaratish ────
  function buildOverlays() {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const { selectedDistrict: sel, mfyGeo: mg } = stateRef.current
    const dc = districtCodeFor(mg, sel)

    // eski manba/qatlamlarni tozalash (stil almashsa hammasi o'chib ketadi, lekin ehtiyot uchun)
    ;['province-fill', 'province-line', 'mahalla-fill', 'mahalla-line', 'mahalla-sel', 'mahalla-label',
      'street-line', 'street-sel', 'street-label', 'poi-dot']
      .forEach(id => { if (map.getLayer(id)) map.removeLayer(id) })
    ;['province', 'mahallas', 'streets', 'poi'].forEach(id => { if (map.getSource(id)) map.removeSource(id) })

    let beforeId: string | undefined
    const layers = map.getStyle().layers ?? []
    for (const l of layers) { if (l.type === 'symbol') { beforeId = l.id; break } }

    if (!sel) {
      // ── Provinsiya darajasi ──
      map.addSource('province', { type: 'geojson', data: buildProvinceSource(), promoteId: 'district' })
      map.addLayer({
        id: 'province-fill', type: 'fill', source: 'province',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['case',
            ['boolean', ['feature-state', 'hover'], false], 0.32,
            0.16,
          ],
        },
      }, beforeId)
      map.addLayer({
        id: 'province-line', type: 'line', source: 'province',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': 1.6, 'line-opacity': 0.9 },
      }, beforeId)
    } else if (dc) {
      // ── Tuman darajasi: mahalla + ko'cha qatlamlari ──
      map.addSource('mahallas', { type: 'geojson', data: buildMahallaSource(dc), promoteId: 'id' })
      map.addSource('streets', { type: 'geojson', data: buildStreetSource(dc), promoteId: 'sid' })

      map.addLayer({
        id: 'mahalla-fill', type: 'fill', source: 'mahallas',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['case',
            ['boolean', ['feature-state', 'selected'], false], 0.42,
            ['boolean', ['feature-state', 'hover'], false], 0.3,
            0.16,
          ],
        },
      }, beforeId)
      map.addLayer({
        id: 'mahalla-line', type: 'line', source: 'mahallas',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 14, 1.4, 17, 2.4], 'line-opacity': 0.9 },
      }, beforeId)
      map.addLayer({
        id: 'street-line', type: 'line', source: 'streets',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.5, 14, 1.4, 16, 2.6, 19, 6],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.55, 15, 0.85],
        },
      }, beforeId)
      map.addLayer({
        id: 'mahalla-sel', type: 'line', source: 'mahallas',
        filter: ['==', ['get', 'id'], ' none'],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2, 14, 3.2, 17, 4.5], 'line-opacity': 0.95 },
      }, beforeId)
      map.addLayer({
        id: 'street-sel', type: 'line', source: 'streets',
        filter: ['==', ['get', 'sid'], ' none'],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#facc15', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2.5, 16, 5, 19, 9], 'line-opacity': 1 },
      }, beforeId)
      map.addLayer({
        id: 'mahalla-label', type: 'symbol', source: 'mahallas', minzoom: 12.5,
        layout: {
          'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 12.5, 10, 16, 13.5],
          'text-max-width': 8, 'text-padding': 4, 'text-allow-overlap': false,
        },
        paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(10,16,24,.92)', 'text-halo-width': 1.6 },
      })
      map.addLayer({
        id: 'street-label', type: 'symbol', source: 'streets', minzoom: 15.5,
        layout: {
          'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 15.5, 9.5, 19, 12.5],
          'symbol-placement': 'line', 'text-padding': 2, 'text-max-angle': 40,
        },
        paint: { 'text-color': '#dce6f2', 'text-halo-color': 'rgba(10,16,24,.9)', 'text-halo-width': 1.4 },
      })

      if (dc === POI_DISTRICT_CODE) {
        map.addSource('poi', { type: 'geojson', data: buildPoiSource(dc) })
        map.addLayer({
          id: 'poi-dot', type: 'circle', source: 'poi',
          paint: {
            'circle-radius': 4.5,
            'circle-color': ['match', ['get', 'cat'],
              ...Object.entries(POI_CATEGORIES).flatMap(([k, v]) => [k, v.color]),
              '#64748b'] as any,
            'circle-stroke-color': '#fff', 'circle-stroke-width': 1,
          },
        })
      }

      // Selected mahalla holatini tiklash (stil almashgach feature-state yo'qoladi)
      if (selectedMfy && selectedMfy.district === sel) {
        const fid = selectedMfy.name + '|' + selectedMfy.district
        map.setFeatureState({ source: 'mahallas', id: fid }, { selected: true })
        map.setFilter('mahalla-sel', ['==', ['get', 'id'], fid])
      }
    }
  }

  function applySelectionHighlight() {
    const map = mapRef.current
    if (!map || !map.getLayer('mahalla-sel')) return
    const { selectedMfy, selectedDistrict: sel } = stateRef.current
    if (selectedMfy && selectedMfy.district === sel) {
      const fid = selectedMfy.name + '|' + selectedMfy.district
      map.setFilter('mahalla-sel', ['==', ['get', 'id'], fid])
    } else {
      map.setFilter('mahalla-sel', ['==', ['get', 'id'], ' none'])
    }
  }

  function wireEvents() {
    const map = mapRef.current
    if (!map || eventsWiredRef.current) return
    eventsWiredRef.current = true
    const canvas = map.getCanvas()

    map.on('mousemove', 'mahalla-fill', (e: any) => {
      if (!e.features?.length) return
      canvas.style.cursor = 'pointer'
      const id = e.features[0].properties.id
      if (hoverIdRef.current === id) return
      if (hoverIdRef.current != null) map.setFeatureState({ source: 'mahallas', id: hoverIdRef.current }, { hover: false })
      hoverIdRef.current = id
      map.setFeatureState({ source: 'mahallas', id }, { hover: true })
    })
    map.on('mouseleave', 'mahalla-fill', () => {
      canvas.style.cursor = ''
      if (hoverIdRef.current != null) map.setFeatureState({ source: 'mahallas', id: hoverIdRef.current }, { hover: false })
      hoverIdRef.current = null
    })
    map.on('click', 'mahalla-fill', (e: any) => {
      if (!e.features?.length) return
      const p = e.features[0].properties
      stateRef.current.onSelectMfy(p.name, p.dist)
    })
    map.on('click', 'street-line', (e: any) => {
      if (!e.features?.length) return
      const sid = e.features[0].properties.sid
      selStreetRef.current = sid
      map.setFilter('street-sel', ['==', ['get', 'sid'], sid])
    })

    map.on('mousemove', 'province-fill', (e: any) => {
      if (!e.features?.length) return
      canvas.style.cursor = 'pointer'
      const d = e.features[0].properties.district
      if (hoverDistrictRef.current === d) return
      if (hoverDistrictRef.current != null) map.setFeatureState({ source: 'province', id: hoverDistrictRef.current }, { hover: false })
      hoverDistrictRef.current = d
      map.setFeatureState({ source: 'province', id: d }, { hover: true })
    })
    map.on('mouseleave', 'province-fill', () => {
      canvas.style.cursor = ''
      if (hoverDistrictRef.current != null) map.setFeatureState({ source: 'province', id: hoverDistrictRef.current }, { hover: false })
      hoverDistrictRef.current = null
    })
    map.on('click', 'province-fill', (e: any) => {
      if (!e.features?.length) return
      stateRef.current.onSelect(e.features[0].properties.district)
    })
  }

  function loadDistrictData(dc: string, done: () => void) {
    let pending = 0
    let anyPending = false
    const tryDone = () => { pending--; if (pending === 0) done() }

    if (!(window as any).STREET_GEO?.[dc] && !loadedStreetDcRef.current.has(dc)) {
      loadedStreetDcRef.current.add(dc); anyPending = true; pending++
      const s = document.createElement('script')
      s.src = `/geojson/streets/streets_d_${dc}.js`
      s.onload = () => { document.body.removeChild(s); tryDone() }
      s.onerror = () => { loadedStreetDcRef.current.delete(dc); document.body.removeChild(s); tryDone() }
      document.body.appendChild(s)
    }
    if (!(window as any).STREET_IDX?.[dc] && !loadedStreetIdxDcRef.current.has(dc)) {
      loadedStreetIdxDcRef.current.add(dc); anyPending = true; pending++
      const s = document.createElement('script')
      s.src = `/geojson/streets_idx/d_${dc}.js`
      s.onload = () => { document.body.removeChild(s); tryDone() }
      s.onerror = () => { loadedStreetIdxDcRef.current.delete(dc); document.body.removeChild(s); tryDone() }
      document.body.appendChild(s)
    }
    if (dc === POI_DISTRICT_CODE && !(window as any).POI_DATA?.[dc] && !loadedPoiDcRef.current.has(dc)) {
      loadedPoiDcRef.current.add(dc); anyPending = true; pending++
      const s = document.createElement('script')
      s.src = `/geojson/poi/d_${dc}.js`
      s.onload = () => { document.body.removeChild(s); tryDone() }
      s.onerror = () => { loadedPoiDcRef.current.delete(dc); document.body.removeChild(s); tryDone() }
      document.body.appendChild(s)
    }
    if (!anyPending) done()
  }

  function render(fly: boolean) {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const { selectedDistrict: sel, geo: g, mfyGeo: mg } = stateRef.current
    const dc = districtCodeFor(mg, sel)

    if (!sel) {
      buildOverlays()
      wireEvents()
      if (g && g.features.length) {
        const b = fcBounds(g as any)
        map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 40, duration: fly ? 900 : 0 })
      }
      return
    }
    if (!dc) return

    loadDistrictData(dc, () => {
      buildOverlays()
      wireEvents()
      applySelectionHighlight()
      const mahallaFC = buildMahallaSource(dc)
      if (mahallaFC.features.length) {
        const b = fcBounds(mahallaFC)
        map.fitBounds([[b[0], b[1]], [b[2], b[3]]], {
          padding: 60, duration: fly ? 900 : 0, pitch: stateRef.current.view3d ? 55 : 0,
        })
      }
    })
  }

  // ── Xarita yaratish (bir marta) ──────────────────────────────────────────
  useEffect(() => {
    if (!ref.current || mapRef.current) return

    const map = new MaplibreMap({
      container: ref.current,
      style: styleFor(basemap),
      center: [72.35, 40.72],
      zoom: 9,
      pitch: view3d ? 45 : 0,
      bearing: 0,
      maxPitch: 80,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.on('error', (e: any) => console.error('MapLibre xatosi:', e?.error ?? e))

    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    map.addControl(new FullscreenControl(), 'top-right')

    map.once('style.load', () => render(false))
    map.on('idle', () => { if (!map.getSource('mahallas') && !map.getSource('province')) render(false) })

    const ro = new ResizeObserver(() => map.resize())
    ro.observe(ref.current)
    ;(map as any)._scResizeObserver = ro

    return () => {
      ;(map as any)._scResizeObserver?.disconnect()
      map.remove()
      mapRef.current = null
      eventsWiredRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Ma'lumot/tanlov o'zgarsa qayta chizish ──────────────────────────────
  useEffect(() => { render(true) }, [districts, geo, selectedDistrict, mfyGeo, selectedMfy])

  // ── Bazaviy qatlam (Xarita/Sputnik/Relyef) o'zgarsa stilni almashtirish ──
  // (birinchi mount'da ham ishga tushadi — shu paytda xarita hali ilk stilni
  // yuklab bo'lmagan bo'ladi, shuning uchun haqiqatan o'zgargandagina setStyle chaqiramiz)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (prevBasemapRef.current === basemap) return
    prevBasemapRef.current = basemap
    eventsWiredRef.current = false
    map.setStyle(styleFor(basemap))
    map.once('style.load', () => render(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basemap])

  // ── 2D/3D almashtirish ───────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.easeTo({ pitch: view3d ? 55 : 0, duration: 500 })
  }, [view3d])

  return <div ref={ref} style={{ width: '100%', height: '100%' }} />
}
