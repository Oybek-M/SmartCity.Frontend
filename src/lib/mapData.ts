// ── "Mening hududim" xaritasi uchun umumiy tiplar va konstantalar ──────────
// MyDistrictPage.tsx va TumanlarXaritaGL.tsx ikkalasi ham shulardan foydalanadi.

export type BasemapKey = 'xarita' | 'sputnik' | 'relyef'

export interface DistrictInfo { name: string; color: string; mfyCount: number }
export interface GeoFeature { type: 'Feature'; properties: { district: string | null }; geometry: any }
export interface GeoCollection { type: 'FeatureCollection'; features: GeoFeature[] }
export interface MfyGeoFeature { type: 'Feature'; properties: { n: string; d: string; dc?: string; a?: number }; geometry: any }
export interface MfyGeoCollection { type: 'FeatureCollection'; features: MfyGeoFeature[] }

export function districtCodeFor(mg: MfyGeoCollection | null, districtName: string | null): string | null {
  if (!mg || !districtName) return null
  const f = mg.features.find(f => f.properties.d === districtName)
  return f?.properties.dc ?? null
}

// Ko'cha turlari bo'yicha rang (vircity.uz bilan bir xil qiymatlar — js/layers.js TYPE_COLOR)
export const STREET_TYPE_COLORS: Record<string, string> = {
  "Shox ko'cha": '#ff6b6b',
  "Ko'cha": '#4da3ff',
  "Tor ko'cha": '#b07cff',
  "Berk ko'cha": '#ffa04d',
}
export const STREET_TYPE_DEFAULT = '#7d8fa6'

// POI (muassasa) toifalari bo'yicha rang+nom (faqat Andijon shahar uchun mavjud, dc=1703401)
export const POI_CATEGORIES: Record<string, { color: string; label: string }> = {
  pharmacy:     { color: '#16a34a', label: 'Dorixona' },
  clinic:       { color: '#0ea5e9', label: 'Poliklinika' },
  hospital:     { color: '#dc2626', label: 'Shifoxona' },
  school:       { color: '#2563eb', label: 'Maktab' },
  kindergarten: { color: '#f59e0b', label: "Bolalar bog'chasi" },
  university:   { color: '#7c3aed', label: 'OTM/kollej' },
  bus_stop:     { color: '#d97706', label: 'Bekat' },
  market:       { color: '#a855f7', label: "Do'kon/bozor" },
  bank:         { color: '#059669', label: 'Bank/bankomat' },
  sport:        { color: '#06b6d4', label: 'Sport' },
  fuel:         { color: '#78716c', label: 'Zapravka' },
  gov:          { color: '#475569', label: 'Davlat muassasasi' },
  worship:      { color: '#65a30d', label: 'Ibodatxona' },
  police:       { color: '#1d4ed8', label: 'Politsiya' },
  culture:      { color: '#db2777', label: 'Madaniyat' },
  park:         { color: '#22c55e', label: "Bog'" },
}
export const POI_DISTRICT_CODE = '1703401' // hozircha faqat Andijon shahar uchun POI ma'lumoti bor

export const LIBERTY_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'
export const OFM_GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf'

export function satelliteStyle(): any {
  return {
    version: 8,
    glyphs: OFM_GLYPHS,
    sources: {
      sat: {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Esri, Maxar, Earthstar Geographics',
      },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#0d1117' } },
      { id: 'sat', type: 'raster', source: 'sat' },
    ],
  }
}

export function relyefStyle(): any {
  return {
    version: 8,
    glyphs: OFM_GLYPHS,
    sources: {
      topo: {
        type: 'raster',
        tiles: [
          'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
          'https://b.tile.opentopomap.org/{z}/{x}/{y}.png',
          'https://c.tile.opentopomap.org/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 17,
        attribution: 'Map data: © OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)',
      },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#e8e4d8' } },
      { id: 'topo', type: 'raster', source: 'topo' },
    ],
  }
}
