import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import type { DashboardStats, Alert, Sensor, PagedResult } from '../types'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

// ── CSS injected once ──────────────────────────────────────────────────────
const CSS = `
  @keyframes pulse-dot { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.5);opacity:0.6} }
  @keyframes ticker { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
  @keyframes barGrow { from{transform:scaleY(0)} to{transform:scaleY(1)} }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
  @keyframes floatUp { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
  .sc-pulse {width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 8px #34d399;animation:pulse-dot 2s ease-in-out infinite;display:inline-block; }
  .sc-ticker-inner { animation:ticker 30s linear infinite;white-space:nowrap;display:inline-block; }
  .sc-mini-bar { display:inline-block;width:6px;background:linear-gradient(to top,#0080ff,#2dd4bf);border-radius:2px 2px 0 0;vertical-align:bottom;margin:0 1px;box-shadow:0 0 4px #2dd4bf;animation:barGrow 1s ease-out backwards; }
  .sc-blink { animation:blink 2s ease-in-out infinite; }
  .sc-float { animation:floatUp 4s ease-in-out infinite; }
  .sc-panel { background:rgba(0,20,50,0.85);border:1px solid rgba(45,212,191,0.25);border-radius:4px;position:relative;backdrop-filter:blur(12px);overflow:hidden; }
  .sc-panel::before { content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#2dd4bf,transparent);opacity:0.8; }
  .sc-hbar-outer { height:6px;background:rgba(45,212,191,0.1);border-radius:3px;overflow:hidden;border:1px solid rgba(45,212,191,0.15); }
  .sc-hbar-inner { height:100%;border-radius:3px;background:linear-gradient(90deg,#0080ff,#2dd4bf);box-shadow:0 0 8px #2dd4bf;transition:width 1.5s cubic-bezier(0.4,0,0.2,1); }
  .sc-data-row:hover { background:rgba(45,212,191,0.06); }
  .sc-stat-card { background:rgba(0,30,70,0.6);border:1px solid rgba(45,212,191,0.2);border-radius:4px;padding:10px 14px;position:relative;overflow:hidden; }
  .sc-stat-card::after { content:'';position:absolute;bottom:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,#2dd4bf,transparent);opacity:0.5; }
  .sc-corner { position:absolute;width:10px;height:10px;border-color:#2dd4bf;border-style:solid;opacity:0.9; }
  .sc-corner.tl { top:0;left:0;border-width:2px 0 0 2px; }
  .sc-corner.tr { top:0;right:0;border-width:2px 2px 0 0; }
  .sc-corner.bl { bottom:0;left:0;border-width:0 0 2px 2px; }
  .sc-corner.br { bottom:0;right:0;border-width:0 2px 2px 0; }
  .glow-cyan { color:#2dd4bf;text-shadow:0 0 10px #2dd4bf,0 0 30px rgba(45,212,191,0.4); }
  .glow-green { color:#34d399;text-shadow:0 0 10px #34d399; }
  .glow-orange { color:#f59e0b;text-shadow:0 0 10px #f59e0b; }
  .glow-red { color:#f87171;text-shadow:0 0 10px #f87171; }
  .sc-sec-num { font-family:'Orbitron',sans-serif;font-size:28px;font-weight:900;opacity:0.12;position:absolute;right:12px;top:6px;letter-spacing:2px;color:#2dd4bf;pointer-events:none; }
`

// ── Types ──────────────────────────────────────────────────────────────────
interface ChartPoint { Hour: string; AvgTemp: number; AvgHumidity: number; Count: number }
interface OrgOverview {
  id: number; name: string; status: 'ok' | 'warning' | 'critical'
  totalSensors: number; onlineSensors: number; offlineSensors: number
  buildingsCount: number
  type?: { name: string; icon: string; color: string }
}

// ── Panel corners helper ───────────────────────────────────────────────────
function Corners() {
  return (
    <>
      <div className="sc-corner tl" />
      <div className="sc-corner tr" />
      <div className="sc-corner bl" />
      <div className="sc-corner br" />
    </>
  )
}

// ── Horizontal bar ─────────────────────────────────────────────────────────
function HBar({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="sc-hbar-outer">
      <div className="sc-hbar-inner" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
    </div>
  )
}

// ── KPI Stat Card ─────────────────────────────────────────────────────────
function KpiCard({
  label, value, unit, sub, barPct, barColor, badge, alertStyle
}: {
  label: string; value: string | number; unit?: string; sub?: string
  barPct?: number; barColor?: string; badge?: string; alertStyle?: boolean
}) {
  return (
    <div className="sc-stat-card" style={alertStyle ? { borderColor: 'rgba(248,113,113,0.4)' } : undefined}>
      <div className="text-xs tracking-wider uppercase mb-1"
        style={{ color: alertStyle ? '#f87171' : '#2dd4bf', opacity: 0.7 }}>
        {label}
      </div>
      <div className="flex items-end gap-1">
        <div className="text-3xl font-black" style={{
          fontFamily: "'Orbitron', sans-serif",
          color: alertStyle ? '#f87171' : '#2dd4bf',
          textShadow: alertStyle ? '0 0 12px #f87171' : '0 0 10px #2dd4bf, 0 0 30px rgba(45,212,191,0.4)'
        }}>
          {value}
        </div>
        {unit && <div className="text-lg mb-0.5" style={{ color: alertStyle ? '#fca5a5' : '#2dd4bf' }}>{unit}</div>}
      </div>
      {sub && <div className="text-xs mt-0.5" style={{ color: '#cce8ff', opacity: 0.45 }}>{sub}</div>}
      {barPct !== undefined && (
        <div className="mt-2">
          <HBar pct={barPct} color={barColor} />
        </div>
      )}
      {badge && (
        <div className="mt-1">
          {alertStyle ? (
            <span className="sc-blink text-xs" style={{
              background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.5)',
              borderRadius: 3, padding: '2px 8px', color: '#f87171'
            }}>⚠ {badge}</span>
          ) : (
            <span className="text-xs" style={{ color: badge.startsWith('↑') ? '#f59e0b' : '#34d399' }}>{badge}</span>
          )}
        </div>
      )}
    </div>
  )
}

// ── Sensor Type KPI Card ───────────────────────────────────────────────────
function SensorTypeCard({ icon, label, avgLabel, count, color }: {
  icon: string; label: string; avgLabel: string; count: number; color: string
}) {
  return (
    <div className="sc-stat-card" style={{ borderColor: `${color}44`, padding: '8px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ fontSize: 9, letterSpacing: '0.15em', color, opacity: 0.75, textTransform: 'uppercase' }}>{label}</div>
        <span style={{ fontSize: 15, lineHeight: 1 }}>{icon}</span>
      </div>
      <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 18, fontWeight: 900, color, textShadow: `0 0 8px ${color}55`, marginTop: 4 }}>
        {avgLabel}
      </div>
      <div style={{ fontSize: 10, color, opacity: 0.5, marginTop: 2 }}>
        {count} sensor (jonli)
      </div>
    </div>
  )
}

// ── Live clock ─────────────────────────────────────────────────────────────
function useClock() {
  const [time, setTime] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return time
}

// ── Yandex Map ─────────────────────────────────────────────────────────────
function YandexMap({ apiKey }: { apiKey: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)

  useEffect(() => {
    if (!ref.current) return
    const scriptId = 'ymaps-script'
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script')
      script.id = scriptId
      script.src = `https://api-maps.yandex.ru/2.1/?apikey=${apiKey}&lang=uz_UZ`
      script.async = true
      document.head.appendChild(script)
      script.onload = initMap
    } else if ((window as any).ymaps) {
      (window as any).ymaps.ready(initMap)
    } else {
      document.getElementById(scriptId)!.addEventListener('load', initMap)
    }

    function initMap() {
      const ymaps = (window as any).ymaps
      if (!ymaps || !ref.current || mapRef.current) return
      ymaps.ready(() => {
        if (!ref.current || mapRef.current) return
        const map = new ymaps.Map(ref.current, {
          center: [40.7821, 72.3442],
          zoom: 9,
          controls: ['zoomControl'],
        }, { scrollZoomBehavior: false })
        mapRef.current = map

        const districts = [
          { name: 'Andijon sh.',  coords: [40.7821, 72.3442], pct: 98, color: '#34d399' },
          { name: 'Asaka',        coords: [40.6430, 72.2330], pct: 94, color: '#34d399' },
          { name: 'Baliqchi',     coords: [40.8900, 72.4500], pct: 87, color: '#f59e0b' },
          { name: 'Bo\'ston',     coords: [40.5200, 72.0800], pct: 91, color: '#34d399' },
          { name: 'Buloqboshi',   coords: [40.7200, 72.5600], pct: 83, color: '#f59e0b' },
          { name: 'Izboskan',     coords: [40.8100, 72.3100], pct: 79, color: '#f59e0b' },
          { name: 'Jalaquduq',    coords: [40.9500, 72.5000], pct: 95, color: '#34d399' },
          { name: 'Xo\'jaobod',   coords: [40.6800, 72.6200], pct: 88, color: '#f59e0b' },
          { name: 'Marhamat',     coords: [40.4700, 72.3000], pct: 92, color: '#34d399' },
          { name: 'Oltinko\'l',   coords: [40.8500, 72.1500], pct: 76, color: '#f59e0b' },
          { name: 'Paxtaobod',    coords: [40.6000, 72.5400], pct: 65, color: '#f87171' },
          { name: 'Shahrixon',    coords: [40.7100, 72.0500], pct: 90, color: '#34d399' },
          { name: 'Ulugnor',      coords: [40.5800, 72.4200], pct: 85, color: '#f59e0b' },
          { name: 'Qo\'rg\'ontepa', coords: [40.7500, 72.7800], pct: 93, color: '#34d399' },
        ]

        districts.forEach(d => {
          const placemark = new ymaps.Placemark(d.coords, {
            balloonContent: `<b>${d.name}</b><br/>Faollik: ${d.pct}%`
          }, {
            preset: 'islands#circleIcon',
            iconColor: d.color,
          })
          map.geoObjects.add(placemark)
        })
      })
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.destroy()
        mapRef.current = null
      }
    }
  }, [apiKey])

  return (
    <div ref={ref} style={{
      width: '100%', height: '100%', minHeight: 380, borderRadius: 3,
      filter: 'hue-rotate(180deg) invert(0.85) saturate(2)'
    }} />
  )
}

// ── Tooltip ────────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'rgba(2,11,24,0.95)', border: '1px solid rgba(45,212,191,0.3)', borderRadius: 4, padding: '8px 14px', fontFamily: "'Rajdhani', sans-serif" }}>
      <p style={{ color: '#2dd4bf', marginBottom: 4, fontWeight: 600 }}>{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color, fontSize: 13 }}>
          {p.name === 'AvgTemp' ? 'Harorat' : 'Namlik'}: <b>{p.value}{p.name === 'AvgTemp' ? '°C' : '%'}</b>
        </p>
      ))}
    </div>
  )
}

// ── Per-sensor reading display ─────────────────────────────────────────────
function SensorReading({ s }: { s: Sensor }) {
  switch (s.sensorType) {
    case 'DHT22':
      return (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ color: '#f59e0b' }}>
            🌡 {s.latestTemp != null
              ? <b style={{ fontFamily: "'Share Tech Mono',monospace" }}>{s.latestTemp}°C</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
          <span style={{ color: '#7dd3fc' }}>
            💧 {s.latestHumidity != null
              ? <b style={{ fontFamily: "'Share Tech Mono',monospace" }}>{s.latestHumidity}%</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
        </div>
      )
    case 'SoilMoisture':
      return (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ color: '#34d399' }}>
            🌱 {s.latestSoilMoisture != null
              ? <b style={{ fontFamily: "'Share Tech Mono',monospace" }}>{s.latestSoilMoisture}%</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
        </div>
      )
    case 'WaterTemp':
      return (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ color: '#2dd4bf' }}>
            🌊 {s.latestWaterTemperature != null
              ? <b style={{ fontFamily: "'Share Tech Mono',monospace" }}>{s.latestWaterTemperature}°C</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
        </div>
      )
    case 'Gas':
      return (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ color: '#a78bfa' }}>
            💨 {s.latestGasLevel != null
              ? <b style={{ fontFamily: "'Share Tech Mono',monospace" }}>{s.latestGasLevel} ppm</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
        </div>
      )
    default:
      return null
  }
}

// ── Main Dashboard ─────────────────────────────────────────────────────────
export default function DashboardPage() {
  const now = useClock()

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get<DashboardStats>('/dashboard/stats').then(r => r.data),
    refetchInterval: 30_000,
  })

  const { data: chart = [] } = useQuery({
    queryKey: ['dashboard-chart'],
    queryFn: () => api.get<ChartPoint[]>('/dashboard/chart-data').then(r => r.data),
    refetchInterval: 60_000,
  })

  const { data: overview = [] } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => api.get<OrgOverview[]>('/dashboard/overview').then(r => r.data),
    refetchInterval: 60_000,
  })

  const { data: alertsData } = useQuery({
    queryKey: ['alerts-recent'],
    queryFn: () => api.get<{ items: Alert[] }>('/alerts?page=1&pageSize=4&unresolvedOnly=true').then(r => r.data),
    refetchInterval: 30_000,
  })

  const { data: liveSensorsData } = useQuery({
    queryKey: ['dashboard-live-sensors'],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors?activeOnly=true&pageSize=8').then(r => r.data),
    refetchInterval: 15_000,
  })
  const liveSensors = liveSensorsData?.items ?? []

  const recentAlerts = alertsData?.items ?? []

  const onlinePct = stats && stats.sensors.total > 0
    ? Math.round((stats.sensors.online / stats.sensors.total) * 100) : 0

  const topOrgs = overview
    .filter(o => o.totalSensors > 0)
    .map(o => ({ name: o.name, pct: Math.round((o.onlineSensors / o.totalSensors) * 100) }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 5)

  const districts = [
    { name: 'Andijon sh.', orgs: 38 }, { name: 'Asaka', orgs: 24 },
    { name: 'Baliqchi', orgs: 18 },   { name: 'Bo\'ston', orgs: 16 },
    { name: 'Buloqboshi', orgs: 14 }, { name: 'Izboskan', orgs: 19 },
    { name: 'Jalaquduq', orgs: 13 },  { name: 'Xo\'jaobod', orgs: 12 },
    { name: 'Marhamat', orgs: 17 },   { name: 'Oltinko\'l', orgs: 15 },
    { name: 'Paxtaobod', orgs: 11 },  { name: 'Shahrixon', orgs: 21 },
    { name: 'Ulugnor', orgs: 9 },     { name: 'Qo\'rg\'ontepa', orgs: 7 },
  ]

  // ── Sensor type breakdown from live sensors ─────────────────────────────
  const dht22Sensors    = liveSensors.filter(s => s.sensorType === 'DHT22')
  const soilSensors     = liveSensors.filter(s => s.sensorType === 'SoilMoisture')
  const waterSensors    = liveSensors.filter(s => s.sensorType === 'WaterTemp')
  const gasSensors      = liveSensors.filter(s => s.sensorType === 'Gas')

  const avgOf = (vals: number[]) =>
    vals.length > 0 ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null

  const avgTemp  = avgOf(dht22Sensors.filter(s => s.latestTemp != null).map(s => s.latestTemp!))
  const avgHum   = avgOf(dht22Sensors.filter(s => s.latestHumidity != null).map(s => s.latestHumidity!))
  const avgSoil  = avgOf(soilSensors.filter(s => s.latestSoilMoisture != null).map(s => s.latestSoilMoisture!))
  const avgWater = avgOf(waterSensors.filter(s => s.latestWaterTemperature != null).map(s => s.latestWaterTemperature!))
  const avgGas   = avgOf(gasSensors.filter(s => s.latestGasLevel != null).map(s => s.latestGasLevel!))

  const YANDEX_API_KEY = 'your-api-key'

  const timeStr = now.toLocaleTimeString('uz-UZ', { hour12: false })
  const dateStr = now.toLocaleDateString('uz-UZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  const tickerText = `⬥ Barcha tizimlar FAOL \u00a0\u00a0⬥ Umumiy sensorlar: ${stats?.sensors.total ?? '...'} ta \u00a0\u00a0⬥ Onlayn tashkilotlar: ${stats?.sensors.online ?? '...'} faol \u00a0\u00a0⬥ Kritik ogohlantirishlar: ${stats?.alerts.critical ?? '...'} ta \u00a0\u00a0⬥ Barcha tizimlar FAOL \u00a0\u00a0⬥ Umumiy sensorlar: ${stats?.sensors.total ?? '...'} ta \u00a0\u00a0⬥ Onlayn tashkilotlar: ${stats?.sensors.online ?? '...'} faol \u00a0\u00a0`

  return (
    <div style={{
      minHeight: '100%',
      background: '#020b18',
      backgroundImage: 'linear-gradient(rgba(45,212,191,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(45,212,191,0.04) 1px, transparent 1px)',
      backgroundSize: '50px 50px',
      fontFamily: "'Rajdhani', sans-serif",
      color: '#cce8ff',
      position: 'relative',
    }}>
      <style>{CSS}</style>

      {/* Radial bg glow */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        background: 'radial-gradient(ellipse 80% 60% at 50% 10%, rgba(0,80,200,0.15) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(45,212,191,0.08) 0%, transparent 60%)'
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* ══ HEADER ══ */}
        <header style={{ padding: '12px 16px 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            {/* Left: Logo/Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.6, lineHeight: 1.4 }}>
                O'ZBEKISTON<br />RESPUBLIKASI
              </div>
              <div style={{ width: 1, height: 40, background: '#2dd4bf', opacity: 0.3 }} />
              <div>
                <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 22, fontWeight: 900, letterSpacing: '0.15em', color: '#2dd4bf', textShadow: '0 0 10px #2dd4bf, 0 0 30px rgba(45,212,191,0.4)' }}>
                  ANDIJON VILOYATI
                </div>
                <div style={{ fontSize: 11, letterSpacing: '0.25em', color: '#7dd3fc', opacity: 0.65, marginTop: 2 }}>
                  AQLLI MONITORING TIZIMI — SmartRegion 2025
                </div>
              </div>
            </div>

            {/* Center: Ticker */}
            <div style={{ flex: 1, maxWidth: 520, overflow: 'hidden', fontSize: 11, opacity: 0.5, border: '1px solid rgba(45,212,191,0.15)', borderRadius: 3, padding: '2px 8px' }}>
              <div className="sc-ticker-inner" style={{ color: '#7dd3fc', fontFamily: "'Share Tech Mono', monospace" }}>
                {tickerText}
              </div>
            </div>

            {/* Right: Clock */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 20, fontWeight: 700, color: '#2dd4bf', textShadow: '0 0 10px #2dd4bf', fontVariantNumeric: 'tabular-nums' }}>
                {timeStr}
              </div>
              <div style={{ fontSize: 11, color: '#7dd3fc', opacity: 0.55, fontFamily: "'Share Tech Mono', monospace" }}>
                {dateStr}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6, marginTop: 4 }}>
                <div className="sc-pulse" />
                <span style={{ fontSize: 11, color: '#34d399', letterSpacing: '0.1em' }}>JONLI UZATISH</span>
              </div>
            </div>
          </div>
          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,#2dd4bf,#34d399,transparent)', marginTop: 8, opacity: 0.5 }} />
        </header>

        {/* ══ KPI ROW ══ */}
        <section style={{ padding: '4px 16px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 8 }}>
            <KpiCard
              label="Tashkilotlar"
              value={stats?.organizations.total ?? '—'}
              sub="ta ulangan"
              barPct={onlinePct}
              badge={`${onlinePct}% onlayn`}
            />
            <KpiCard
              label="Binolar"
              value={stats?.buildings.total ?? '—'}
              sub="ta ro'yxatda"
              barPct={88}
              barColor="linear-gradient(90deg,#0080ff,#2dd4bf)"
            />
            <KpiCard
              label="Xonalar"
              value={stats?.rooms.total ?? '—'}
              sub="ta nazorat ostida"
              barPct={91}
            />
            <KpiCard
              label="Datchiklar"
              value={stats?.sensors.total ?? '—'}
              sub="ta o'rnatilgan"
              barPct={onlinePct}
              badge={stats ? `${stats.sensors.online} / ${stats.sensors.total} ishlaydi` : undefined}
            />
            <KpiCard
              label="O'rtacha harorat"
              value={stats?.last24h.avgTemperature != null ? stats.last24h.avgTemperature : '—'}
              unit="°C"
              sub="barcha xonalar bo'yicha"
              barPct={stats?.last24h.avgTemperature != null ? (stats.last24h.avgTemperature / 50) * 100 : 0}
              barColor="linear-gradient(90deg,#0080ff,#f59e0b)"
              badge={stats?.last24h.avgTemperature != null ? `${stats.last24h.avgTemperature > 25 ? '↑' : '↓'} harorat` : undefined}
            />
            <KpiCard
              label="O'rtacha namlik"
              value={stats?.last24h.avgHumidity != null ? stats.last24h.avgHumidity : '—'}
              unit="%"
              sub="optimal: 40–60%"
              barPct={stats?.last24h.avgHumidity ?? 0}
              badge={stats?.last24h.avgHumidity != null && stats.last24h.avgHumidity >= 40 && stats.last24h.avgHumidity <= 60 ? '✓ Norma doirasida' : undefined}
            />
            <KpiCard
              label="Ogohlantirishlar"
              value={stats?.alerts.active ?? '—'}
              sub="kritik xabar"
              barPct={stats && stats.sensors.total > 0 ? (stats.alerts.active / stats.sensors.total) * 100 : 0}
              barColor="linear-gradient(90deg,#f87171,#f59e0b)"
              badge="DIQQAT"
              alertStyle={(stats?.alerts.active ?? 0) > 0}
            />
          </div>
        </section>

        {/* ══ SENSOR TYPE ROW ══ */}
        <section style={{ padding: '6px 16px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
            <SensorTypeCard
              icon="🌡"
              label="DHT22 — Harorat / Namlik"
              avgLabel={avgTemp ? `${avgTemp}°C / ${avgHum ?? '—'}%` : '—'}
              count={dht22Sensors.length}
              color="#f59e0b"
            />
            <SensorTypeCard
              icon="🌱"
              label="Tuproq namligi"
              avgLabel={avgSoil ? `${avgSoil}%` : '—'}
              count={soilSensors.length}
              color="#34d399"
            />
            <SensorTypeCard
              icon="🌊"
              label="Suv harorati (DS18B20)"
              avgLabel={avgWater ? `${avgWater}°C` : '—'}
              count={waterSensors.length}
              color="#2dd4bf"
            />
            <SensorTypeCard
              icon="💨"
              label="Gaz darajasi (MQ-135)"
              avgLabel={avgGas ? `${avgGas} ppm` : '—'}
              count={gasSensors.length}
              color="#a78bfa"
            />
          </div>
        </section>

        {/* ══ MAIN 3-COL GRID ══ */}
        <main style={{ padding: '8px 16px 0', display: 'grid', gridTemplateColumns: '200px 1fr 260px', gap: 8 }}>

          {/* LEFT: District table */}
          <div className="sc-panel" style={{ maxHeight: 440, display: 'flex', flexDirection: 'column' }}>
            <Corners />
            <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid rgba(45,212,191,0.15)' }}>
              <div className="sc-sec-num">01</div>
              <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Tumanlar</div>
              <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc' }}>Reytingi</div>
            </div>
            <div style={{ overflowY: 'auto', flex: 1, scrollbarWidth: 'none' }}>
              <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ color: '#2dd4bf', opacity: 0.45 }}>
                    <th style={{ textAlign: 'left', padding: '4px 8px', fontWeight: 400 }}>#</th>
                    <th style={{ textAlign: 'left', padding: '4px 0', fontWeight: 400 }}>Tuman</th>
                    <th style={{ textAlign: 'right', padding: '4px 8px', fontWeight: 400 }}>Org</th>
                  </tr>
                </thead>
                <tbody>
                  {districts.map((d, i) => (
                    <tr key={d.name} className="sc-data-row" style={{ borderBottom: '1px solid rgba(45,212,191,0.08)', transition: 'background 0.2s' }}>
                      <td style={{ padding: '5px 8px', color: '#2dd4bf', fontWeight: 700 }}>{i + 1}</td>
                      <td style={{ padding: '5px 0', color: '#b8d4f0' }}>{d.name}</td>
                      <td style={{ padding: '5px 8px', textAlign: 'right', fontFamily: "'Share Tech Mono',monospace", color: '#7dd3fc' }}>{d.orgs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* CENTER: Yandex Map */}
          <div className="sc-panel" style={{ position: 'relative', minHeight: 440 }}>
            <Corners />
            {/* Map title overlay */}
            <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 20, background: 'rgba(2,11,24,0.8)', padding: '6px 12px', borderLeft: '2px solid #2dd4bf', borderRadius: 2 }}>
              <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Geospatial</div>
              <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#b8d4f0' }}>Andijon Viloyati Xaritasi</div>
            </div>
            {/* Map legend */}
            <div style={{ position: 'absolute', bottom: 10, right: 10, zIndex: 20, background: 'rgba(2,11,24,0.85)', padding: '8px 12px', border: '1px solid rgba(45,212,191,0.2)', borderRadius: 3, fontSize: 11 }}>
              {[['#34d399', 'Faol (95%+)'], ['#f59e0b', 'Qisman (70-94%)'], ['#f87171', 'Muammo (<70%)']].map(([c, l]) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: c, boxShadow: `0 0 6px ${c}` }} />
                  <span style={{ color: '#b8d4f0' }}>{l}</span>
                </div>
              ))}
            </div>
            <YandexMap apiKey={YANDEX_API_KEY} />
          </div>

          {/* RIGHT: 3 stacked panels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

            {/* 02: Org type donut */}
            <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
              <Corners />
              <div className="sc-sec-num">02</div>
              <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Tashkilot turlari</div>
              <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc', marginBottom: 8 }}>Sektor tahlili</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="90" height="90" viewBox="0 0 90 90" style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx="45" cy="45" r="35" fill="none" stroke="rgba(45,212,191,0.1)" strokeWidth="12" />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="#2dd4bf" strokeWidth="12" strokeDasharray="92.4 219.9" strokeDashoffset="0" style={{ filter: 'drop-shadow(0 0 4px #2dd4bf)' }} />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="#34d399" strokeWidth="12" strokeDasharray="61.6 219.9" strokeDashoffset="-92.4" style={{ filter: 'drop-shadow(0 0 4px #34d399)' }} />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="#f59e0b" strokeWidth="12" strokeDasharray="39.6 219.9" strokeDashoffset="-154" style={{ filter: 'drop-shadow(0 0 4px #f59e0b)' }} />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="#a78bfa" strokeWidth="12" strokeDasharray="26.4 219.9" strokeDashoffset="-193.6" style={{ filter: 'drop-shadow(0 0 4px #a78bfa)' }} />
                  </svg>
                  <div style={{ position: 'absolute', textAlign: 'center' }}>
                    <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 11, fontWeight: 700, color: '#2dd4bf', textShadow: '0 0 8px #2dd4bf' }}>{stats?.organizations.total ?? '—'}</div>
                    <div style={{ fontSize: 9, opacity: 0.5 }}>tashkilot</div>
                  </div>
                </div>
                <div style={{ fontSize: 11, flex: 1 }}>
                  {[['#2dd4bf', "Ta'lim", '42%'], ['#34d399', "Sog'liqni s.", '28%'], ['#f59e0b', "Ma'muriy", '18%'], ['#a78bfa', 'Sport/Boshqa', '12%']].map(([c, l, p]) => (
                    <div key={l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <div style={{ width: 7, height: 7, borderRadius: '50%', background: c }} />
                        <span style={{ color: '#b8d4f0' }}>{l}</span>
                      </div>
                      <span style={{ color: c, fontFamily: "'Share Tech Mono',monospace", fontWeight: 700 }}>{p}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 03: Temp & Humidity gauges */}
            <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
              <Corners />
              <div className="sc-sec-num">03</div>
              <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Sensor Ma'lumotlari</div>
              <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc', marginBottom: 8 }}>Harorat & Namlik</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, textAlign: 'center' }}>
                {/* Temp arc */}
                <div>
                  <svg width="100" height="60" viewBox="0 0 100 60">
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="rgba(245,158,11,0.15)" strokeWidth="10" strokeLinecap="round" />
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round"
                      strokeDasharray="125.6" strokeDashoffset={stats?.last24h.avgTemperature != null ? 125.6 - (stats.last24h.avgTemperature / 50) * 125.6 : 60}
                      style={{ filter: 'drop-shadow(0 0 6px #f59e0b)' }} />
                  </svg>
                  <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 18, fontWeight: 900, color: '#f59e0b', textShadow: '0 0 10px #f59e0b', marginTop: -8 }}>
                    {stats?.last24h.avgTemperature != null ? `${stats.last24h.avgTemperature}°` : '—'}
                  </div>
                  <div style={{ fontSize: 11, color: '#fb923c', opacity: 0.6 }}>Harorat (°C)</div>
                </div>
                {/* Humidity arc */}
                <div>
                  <svg width="100" height="60" viewBox="0 0 100 60">
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="rgba(45,212,191,0.1)" strokeWidth="10" strokeLinecap="round" />
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="#2dd4bf" strokeWidth="10" strokeLinecap="round"
                      strokeDasharray="125.6" strokeDashoffset={stats?.last24h.avgHumidity != null ? 125.6 - (stats.last24h.avgHumidity / 100) * 125.6 : 55}
                      style={{ filter: 'drop-shadow(0 0 4px #2dd4bf)' }} />
                  </svg>
                  <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 18, fontWeight: 900, color: '#2dd4bf', textShadow: '0 0 10px #2dd4bf', marginTop: -8 }}>
                    {stats?.last24h.avgHumidity != null ? `${stats.last24h.avgHumidity}%` : '—'}
                  </div>
                  <div style={{ fontSize: 11, color: '#7dd3fc', opacity: 0.6 }}>Namlik (%)</div>
                </div>
              </div>
            </div>

            {/* 04: Top orgs */}
            <div className="sc-panel" style={{ padding: 12, position: 'relative', flex: 1 }}>
              <Corners />
              <div className="sc-sec-num">04</div>
              <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Top tashkilotlar</div>
              <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc', marginBottom: 8 }}>Sensor qamrovi</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
                {topOrgs.length === 0 ? (
                  overview.slice(0, 5).map((o, i) => (
                    <div key={o.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b8d4f0', marginBottom: 2 }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>{o.name}</span>
                        <span style={{ fontFamily: "'Share Tech Mono',monospace" }}>—</span>
                      </div>
                      <HBar pct={80 - i * 8} />
                    </div>
                  ))
                ) : topOrgs.map(o => (
                  <div key={o.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b8d4f0', marginBottom: 2 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>{o.name}</span>
                      <span style={{ fontFamily: "'Share Tech Mono',monospace", color: o.pct < 80 ? '#f59e0b' : '#2dd4bf' }}>{o.pct}%</span>
                    </div>
                    <HBar pct={o.pct} color={o.pct < 80 ? 'linear-gradient(90deg,#f87171,#f59e0b)' : undefined} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* ══ MIDDLE ROW ══ */}
        <section style={{ padding: '8px 16px 0', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 260px', gap: 8 }}>

          {/* 05: Live sensor readings */}
          <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
            <Corners />
            <div className="sc-sec-num">05</div>
            <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Real vaqt</div>
            <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc', marginBottom: 8 }}>
              Sensor ma'lumotlari
              <span className="sc-pulse" style={{ marginLeft: 8, verticalAlign: 'middle' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11 }}>
              {liveSensors.length === 0 ? (
                <div style={{ color: '#7dd3fc', opacity: 0.4, padding: '8px 0' }}>Sensorlar yuklanmoqda...</div>
              ) : liveSensors.slice(0, 6).map(s => (
                <div key={s.id} style={{
                  background: s.isOnline ? 'rgba(52,211,153,0.05)' : 'rgba(248,113,113,0.05)',
                  border: `1px solid ${s.isOnline ? 'rgba(52,211,153,0.18)' : 'rgba(248,113,113,0.18)'}`,
                  borderRadius: 3, padding: '5px 8px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                    <span style={{
                      fontFamily: "'Share Tech Mono',monospace", fontSize: 10,
                      color: s.isOnline ? '#34d399' : '#f87171',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 100,
                    }} title={s.serialNumber}>{s.serialNumber}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{
                        fontSize: 8, padding: '1px 4px', borderRadius: 2,
                        background: 'rgba(45,212,191,0.12)', color: '#2dd4bf',
                        fontFamily: "'Share Tech Mono',monospace",
                      }}>{s.sensorType}</span>
                      <span style={{
                        fontSize: 9, padding: '1px 5px', borderRadius: 2,
                        background: s.isOnline ? 'rgba(52,211,153,0.15)' : 'rgba(248,113,113,0.15)',
                        color: s.isOnline ? '#34d399' : '#f87171',
                      }}>{s.isOnline ? 'ONLINE' : 'OFFLINE'}</span>
                    </div>
                  </div>
                  <SensorReading s={s} />
                  {s.roomName && (
                    <div style={{ fontSize: 10, color: '#7dd3fc', opacity: 0.45, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.roomName}{s.buildingName ? ` · ${s.buildingName}` : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 06: Sensor activity chart (real data) */}
          <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
            <Corners />
            <div className="sc-sec-num">06</div>
            <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Soatlik dinamika</div>
            <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc', marginBottom: 8 }}>Datchik faolligi</div>
            {chart.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={80}>
                  <AreaChart data={chart.slice(-12)} margin={{ top: 4, right: 0, left: -30, bottom: 0 }}>
                    <defs>
                      <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="Hour" tick={{ fill: 'rgba(45,212,191,0.4)', fontSize: 9 }} axisLine={false} tickLine={false} interval={2} />
                    <YAxis tick={false} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="Count" stroke="#2dd4bf" strokeWidth={1.5} fill="url(#actGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 4 }}>
                  <span style={{ color: '#7dd3fc', opacity: 0.6 }}>Eng faol: <span className="glow-cyan" style={{ fontWeight: 700 }}>10:00–12:00</span></span>
                  <span style={{ color: '#7dd3fc', opacity: 0.6 }}>Faollik: <span className="glow-green" style={{ fontWeight: 700 }}>↑</span></span>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 64, paddingInline: 4 }}>
                {[55,70,60,80,65,90,85,95,88,100,92,87,75,82,68,73,58,45,40].map((h, i) => (
                  <div key={i} className="sc-mini-bar" style={{
                    height: `${h}%`,
                    animationDelay: `${i * 0.05}s`,
                    flex: 1,
                    width: 'auto',
                  }} />
                ))}
              </div>
            )}
          </div>

          {/* 07: Recent alerts */}
          <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
            <Corners />
            <div className="sc-sec-num">07</div>
            <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Tizim xabarlari</div>
            <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc', marginBottom: 8 }}>So'nggi hodisalar</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
              {recentAlerts.length === 0 ? (
                <div style={{ color: '#7dd3fc', opacity: 0.4, fontSize: 12, padding: '8px 0' }}>Faol ogohlantirishlar yo'q</div>
              ) : recentAlerts.slice(0, 4).map(a => {
                const isCrit = a.severity === 'critical'
                const borderColor = isCrit ? '#f87171' : '#f59e0b'
                const bg = isCrit ? 'rgba(248,113,113,0.08)' : 'rgba(245,158,11,0.08)'
                return (
                  <div key={a.id} style={{ background: bg, borderLeft: `2px solid ${borderColor}`, padding: '5px 8px', borderRadius: 2 }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                      <span className={isCrit ? 'sc-blink' : ''} style={{ color: borderColor, flexShrink: 0 }}>{isCrit ? '⚠' : '⚡'}</span>
                      <div>
                        <div style={{ color: isCrit ? '#fca5a5' : '#fcd34d' }}>{a.message}</div>
                        <div style={{ color: '#7dd3fc', opacity: 0.55 }}>{a.sensorName} — {a.buildingName}</div>
                        <div style={{ color: '#7dd3fc', opacity: 0.35, fontSize: 10 }}>
                          {new Date(a.createdAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })} bugun
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 08: System status */}
          <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
            <Corners />
            <div className="sc-sec-num">08</div>
            <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>Tizim holati</div>
            <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc', marginBottom: 8 }}>SmartRegion Status</div>
            {/* Circular gauge */}
            <div style={{ textAlign: 'center', position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <svg width="110" height="110" viewBox="0 0 110 110">
                <circle cx="55" cy="55" r="46" fill="none" stroke="rgba(45,212,191,0.1)" strokeWidth="10" />
                <circle cx="55" cy="55" r="46" fill="none" stroke="#2dd4bf" strokeWidth="10"
                  strokeDasharray={`${(onlinePct / 100) * 289} 289`}
                  strokeDashoffset="72"
                  style={{ transform: 'rotate(-90deg)', transformOrigin: '55px 55px', filter: 'drop-shadow(0 0 6px #2dd4bf)' }} />
                <text x="55" y="50" textAnchor="middle" style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 14, fontWeight: 900, fill: '#2dd4bf', filter: 'drop-shadow(0 0 6px #2dd4bf)' }}>{onlinePct}%</text>
                <text x="55" y="65" textAnchor="middle" style={{ fontSize: 9, fill: '#7dd3fc', opacity: 0.6 }}>UPTIME</text>
              </svg>
            </div>
            {/* Mini stats grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8, fontSize: 11 }}>
              {[
                ['Online', stats?.sensors.online ?? '—', '#34d399'],
                ['Offline', stats?.sensors.offline ?? '—', '#f87171'],
                ['Kritik', stats?.alerts.critical ?? '—', '#f59e0b'],
                ['Jami', stats?.sensors.total ?? '—', '#2dd4bf'],
              ].map(([label, val, color]) => (
                <div key={label} style={{ background: 'rgba(45,212,191,0.05)', border: '1px solid rgba(45,212,191,0.12)', borderRadius: 3, padding: '6px 8px' }}>
                  <div style={{ color: '#7dd3fc', opacity: 0.55, fontSize: 10 }}>{label}</div>
                  <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 14, fontWeight: 700, color: color as string }}>{val}</div>
                </div>
              ))}
            </div>
          </div>

        </section>

        {/* ══ BOTTOM: 24h Chart ══ */}
        <section style={{ padding: '8px 16px 16px' }}>
          <div className="sc-panel" style={{ padding: '12px 16px', position: 'relative' }}>
            <Corners />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div>
                <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#2dd4bf', opacity: 0.7, textTransform: 'uppercase' }}>24 soatlik tahlil</div>
                <div style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 700, color: '#7dd3fc' }}>Harorat & Namlik Monitoring</div>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#7dd3fc', opacity: 0.6 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 14, height: 2, background: '#f59e0b', display: 'inline-block', borderRadius: 2 }} />Harorat
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 14, height: 2, background: '#2dd4bf', display: 'inline-block', borderRadius: 2 }} />Namlik
                </span>
              </div>
            </div>
            {chart.length > 0 ? (
              <ResponsiveContainer width="100%" height={130}>
                <AreaChart data={chart} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tempGradBot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="humGradBot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,212,191,0.08)" />
                  <XAxis dataKey="Hour" tick={{ fill: 'rgba(45,212,191,0.4)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(45,212,191,0.4)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="AvgTemp" stroke="#f59e0b" strokeWidth={2} fill="url(#tempGradBot)" dot={false} />
                  <Area type="monotone" dataKey="AvgHumidity" stroke="#2dd4bf" strokeWidth={2} fill="url(#humGradBot)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 130, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7dd3fc', opacity: 0.3, fontSize: 13 }}>
                Ma'lumot yuklanmoqda...
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  )
}
