import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import type { DashboardStats, Alert, Sensor, PagedResult } from '../types'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

// ── CSS injected once ──────────────────────────────────────────────────────
const CSS = `
  /* ── Light mode tokens ── */
  :root {
    --sc-bg:          #f1f5f9;
    --sc-panel:       #ffffff;
    --sc-border:      #e2e8f0;
    --sc-header-bg:   #ffffff;
    --sc-ticker-bg:   #f8fafc;
    --sc-stat-bg:     #f8fafc;
    --sc-hover:       #f8fafc;
    --sc-divider:     #f1f5f9;
    --sc-separator:   #cbd5e1;
    --sc-overlay:     rgba(255,255,255,0.92);
    --sc-brand:       #1e3a5f;
    --sc-brand-mid:   #2d6a9f;
    --sc-text-1:      #1e3a5f;
    --sc-text-2:      #64748b;
    --sc-text-3:      #94a3b8;
    --sc-text-4:      #334155;
    --sc-text-5:      #475569;
    --sc-text-6:      #92400e;
  }
  /* ── Dark mode tokens ── */
  .dark {
    --sc-bg:          #0f172a;
    --sc-panel:       #1e293b;
    --sc-border:      #334155;
    --sc-header-bg:   #1e293b;
    --sc-ticker-bg:   #0f172a;
    --sc-stat-bg:     #0f172a;
    --sc-hover:       #334155;
    --sc-divider:     #1e293b;
    --sc-separator:   #475569;
    --sc-overlay:     rgba(15,23,42,0.92);
    --sc-brand:       #93c5fd;
    --sc-brand-mid:   #60a5fa;
    --sc-text-1:      #93c5fd;
    --sc-text-2:      #94a3b8;
    --sc-text-3:      #64748b;
    --sc-text-4:      #cbd5e1;
    --sc-text-5:      #94a3b8;
    --sc-text-6:      #fbbf24;
  }
  /* ── Night mode tokens (deepest dark, cold blue tones) ── */
  .night {
    --sc-bg:          #05080f;
    --sc-panel:       rgba(6,10,20,0.95);
    --sc-border:      rgba(80,120,180,0.14);
    --sc-header-bg:   rgba(5,8,15,0.97);
    --sc-ticker-bg:   #030608;
    --sc-stat-bg:     #040810;
    --sc-hover:       rgba(80,120,180,0.08);
    --sc-divider:     rgba(5,8,15,0.95);
    --sc-separator:   rgba(80,120,180,0.22);
    --sc-overlay:     rgba(4,8,14,0.97);
    --sc-brand:       #7dd3fc;
    --sc-brand-mid:   #38bdf8;
    --sc-text-1:      #7dd3fc;
    --sc-text-2:      #94a3b8;
    --sc-text-3:      #475569;
    --sc-text-4:      #bae6fd;
    --sc-text-5:      #7ea8c8;
    --sc-text-6:      #fbbf24;
  }

  @keyframes pulse-dot { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.5);opacity:0.6} }
  @keyframes ticker { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
  @keyframes barGrow { from{transform:scaleY(0)} to{transform:scaleY(1)} }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
  @keyframes floatUp { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
  .sc-pulse {width:8px;height:8px;border-radius:50%;background:#16a34a;box-shadow:0 0 4px #16a34a;animation:pulse-dot 2s ease-in-out infinite;display:inline-block; }
  .sc-ticker-inner { animation:ticker 30s linear infinite;white-space:nowrap;display:inline-block; }
  .sc-mini-bar { display:inline-block;width:6px;background:linear-gradient(to top,#1e3a5f,#2d6a9f);border-radius:2px 2px 0 0;vertical-align:bottom;margin:0 1px;animation:barGrow 1s ease-out backwards; }
  .sc-blink { animation:blink 2s ease-in-out infinite; }
  .sc-float { animation:floatUp 4s ease-in-out infinite; }
  .sc-panel { background:var(--sc-panel);border:1px solid var(--sc-border);border-radius:8px;position:relative;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.07); }
  .sc-panel::before { content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#1e3a5f,transparent);opacity:0.15; }
  .sc-hbar-outer { height:6px;background:var(--sc-border);border-radius:3px;overflow:hidden; }
  .sc-hbar-inner { height:100%;border-radius:3px;background:linear-gradient(90deg,#1e3a5f,#2d6a9f);transition:width 1.5s cubic-bezier(0.4,0,0.2,1); }
  .sc-data-row:hover { background:var(--sc-hover); }
  .sc-stat-card { background:var(--sc-stat-bg);border:1px solid var(--sc-border);border-radius:6px;padding:10px 14px;position:relative;overflow:hidden; }
  .sc-stat-card::after { content:'';position:absolute;bottom:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,#1e3a5f,transparent);opacity:0.12; }
  .sc-corner { position:absolute;width:10px;height:10px;border-color:#1e3a5f;border-style:solid;opacity:0.25; }
  .sc-corner.tl { top:0;left:0;border-width:2px 0 0 2px; }
  .sc-corner.tr { top:0;right:0;border-width:2px 2px 0 0; }
  .sc-corner.bl { bottom:0;left:0;border-width:0 0 2px 2px; }
  .sc-corner.br { bottom:0;right:0;border-width:0 2px 2px 0; }
  .glow-cyan { color:var(--sc-brand);font-weight:700; }
  .glow-green { color:#16a34a;font-weight:700; }
  .glow-orange { color:#d97706;font-weight:700; }
  .glow-red { color:#dc2626;font-weight:700; }
  .sc-sec-num { font-size:28px;font-weight:900;opacity:0.05;position:absolute;right:12px;top:6px;letter-spacing:2px;color:var(--sc-brand);pointer-events:none; }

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
    <div className="sc-stat-card" style={alertStyle ? { borderColor: '#fca5a5' } : undefined}>
      <div className="text-xs tracking-wider uppercase mb-1"
        style={{ color: alertStyle ? '#dc2626' : 'var(--sc-text-5)', opacity: 0.8 }}>
        {label}
      </div>
      <div className="flex items-end gap-1">
        <div className="text-3xl font-black" style={{
          color: alertStyle ? '#dc2626' : 'var(--sc-brand)',
        }}>
          {value}
        </div>
        {unit && <div className="text-lg mb-0.5" style={{ color: alertStyle ? '#ef4444' : 'var(--sc-brand-mid)' }}>{unit}</div>}
      </div>
      {sub && <div className="text-xs mt-0.5" style={{ color: 'var(--sc-text-2)' }}>{sub}</div>}
      {barPct !== undefined && (
        <div className="mt-2">
          <HBar pct={barPct} color={barColor} />
        </div>
      )}
      {badge && (
        <div className="mt-1">
          {alertStyle ? (
            <span className="sc-blink text-xs" style={{
              background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.3)',
              borderRadius: 3, padding: '2px 8px', color: '#dc2626'
            }}>⚠ {badge}</span>
          ) : (
            <span className="text-xs" style={{ color: badge.startsWith('↑') ? '#d97706' : '#16a34a' }}>{badge}</span>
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
        <div style={{ fontSize: 9, letterSpacing: '0.15em', color, opacity: 0.85, textTransform: 'uppercase' }}>{label}</div>
        <span style={{ fontSize: 15, lineHeight: 1 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 18, fontWeight: 900, color, marginTop: 4 }}>
        {avgLabel}
      </div>
      <div style={{ fontSize: 10, color, opacity: 0.55, marginTop: 2 }}>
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

// ── Yandex Maps 2.1 — Dashboard uchun ────────────────────────────────────────
const DISTRICTS = [
  { name: 'Andijon sh.',    coords: [40.7821, 72.3442] as [number,number], pct: 98 },
  { name: 'Asaka',          coords: [40.6430, 72.2330] as [number,number], pct: 94 },
  { name: 'Baliqchi',       coords: [40.8900, 72.4500] as [number,number], pct: 87 },
  { name: "Bo'ston",        coords: [40.5200, 72.0800] as [number,number], pct: 91 },
  { name: 'Buloqboshi',     coords: [40.7200, 72.5600] as [number,number], pct: 83 },
  { name: 'Izboskan',       coords: [40.8100, 72.3100] as [number,number], pct: 79 },
  { name: 'Jalaquduq',      coords: [40.9500, 72.5000] as [number,number], pct: 95 },
  { name: "Xo'jaobod",     coords: [40.6800, 72.6200] as [number,number], pct: 88 },
  { name: 'Marhamat',       coords: [40.4700, 72.3000] as [number,number], pct: 92 },
  { name: "Oltinko'l",      coords: [40.8500, 72.1500] as [number,number], pct: 76 },
  { name: 'Paxtaobod',      coords: [40.6000, 72.5400] as [number,number], pct: 65 },
  { name: 'Shahrixon',      coords: [40.7100, 72.0500] as [number,number], pct: 90 },
  { name: 'Ulugnor',        coords: [40.5800, 72.4200] as [number,number], pct: 85 },
  { name: "Qo'rg'ontepa",  coords: [40.7500, 72.7800] as [number,number], pct: 93 },
]

function districtColor(pct: number) {
  if (pct >= 90) return '#16a34a'
  if (pct >= 75) return '#d97706'
  return '#dc2626'
}

const YMAPS2_SCRIPT_ID = 'ymaps-2-script'
const YMAPS2_SRC       = 'https://api-maps.yandex.ru/2.1/?lang=uz_UZ&mode=release'

function suppressYmapsErr() {
  if ((window as any).__ymapsSuppressed) return
  ;(window as any).__ymapsSuppressed = true
  const orig = console.error.bind(console)
  console.error = (...a: any[]) => {
    const m = String(a[0] ?? '')
    if (m.includes('Invalid API key') || m.includes('Yandex Maps JS API')) return
    orig(...a)
  }
}

function loadYmaps2(): Promise<void> {
  suppressYmapsErr()
  return new Promise(resolve => {
    const win = window as any
    if (win.ymaps?.Map) { win.ymaps.ready(resolve); return }
    if (!document.getElementById(YMAPS2_SCRIPT_ID)) {
      const s  = document.createElement('script')
      s.id     = YMAPS2_SCRIPT_ID
      s.src    = YMAPS2_SRC
      s.async  = true
      s.onload = () => win.ymaps.ready(resolve)
      document.head.appendChild(s)
    } else {
      document.getElementById(YMAPS2_SCRIPT_ID)!
        .addEventListener('load', () => win.ymaps.ready(resolve))
    }
  })
}

function YandexMap() {
  const ref    = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)

  useEffect(() => {
    if (!ref.current) return
    let destroyed = false

    loadYmaps2().then(() => {
      if (destroyed || !ref.current || mapRef.current) return
      const ymaps = (window as any).ymaps

      const map = new ymaps.Map(ref.current, {
        center: [40.7683, 72.3523],
        zoom:   9,
        controls: ['zoomControl'],
      }, { suppressMapOpenBlock: true })

      DISTRICTS.forEach(d => {
        const color = districtColor(d.pct)
        const pm = new ymaps.Placemark(d.coords, {
          hintContent:   d.name,
          balloonContent:`<b>${d.name}</b><br/>Faollik: <b style="color:${color}">${d.pct}%</b>`,
        }, {
          preset:          'islands#circleDotIcon',
          iconColor:        color,
          iconImageSize:   [12, 12],
        })
        map.geoObjects.add(pm)
      })

      mapRef.current = map
    })

    return () => {
      destroyed = true
      if (mapRef.current) {
        try { mapRef.current.destroy() } catch { /* ignore */ }
        mapRef.current = null
      }
    }
  }, [])

  return (
    <div ref={ref} style={{
      width: '100%', height: '100%', minHeight: 380, borderRadius: 6,
    }} />
  )
}

// ── Tooltip ────────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--sc-panel)', border: '1px solid var(--sc-border)', borderRadius: 6, padding: '8px 14px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
      <p style={{ color: 'var(--sc-brand)', marginBottom: 4, fontWeight: 600, fontSize: 13 }}>{label}</p>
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
          <span style={{ color: '#d97706' }}>
            🌡 {s.latestTemp != null
              ? <b style={{ fontFamily: "monospace" }}>{s.latestTemp}°C</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
          <span style={{ color: '#0369a1' }}>
            💧 {s.latestHumidity != null
              ? <b style={{ fontFamily: "monospace" }}>{s.latestHumidity}%</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
        </div>
      )
    case 'SoilMoisture':
      return (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ color: '#16a34a' }}>
            🌱 {s.latestSoilMoisture != null
              ? <b style={{ fontFamily: "monospace" }}>{s.latestSoilMoisture}%</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
        </div>
      )
    case 'WaterTemp':
      return (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ color: '#0d9488' }}>
            🌊 {s.latestWaterTemperature != null
              ? <b style={{ fontFamily: "monospace" }}>{s.latestWaterTemperature}°C</b>
              : <span style={{ opacity: 0.4 }}>—</span>}
          </span>
        </div>
      )
    case 'Gas':
      return (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ color: '#7c3aed' }}>
            💨 {s.latestGasLevel != null
              ? <b style={{ fontFamily: "monospace" }}>{s.latestGasLevel} ppm</b>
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
  useClock()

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


  return (
    <div style={{
      minHeight: '100%',
      background: 'var(--sc-bg)',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      color: 'var(--sc-text-4)',
      position: 'relative',
    }}>
      <style>{CSS}</style>

      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* ══ KPI ROW ══ */}
        <section style={{ padding: '12px 16px 0' }}>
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
              barColor="linear-gradient(90deg,#1e3a5f,#2d6a9f)"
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
              barColor="linear-gradient(90deg,#1e3a5f,#d97706)"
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
              barColor="linear-gradient(90deg,#dc2626,#d97706)"
              badge="DIQQAT"
              alertStyle={(stats?.alerts.active ?? 0) > 0}
            />
          </div>
        </section>

        {/* ══ SENSOR TYPE ROW ══ */}
        <section style={{ padding: '8px 16px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
            <SensorTypeCard
              icon="🌡"
              label="DHT22 — Harorat / Namlik"
              avgLabel={avgTemp ? `${avgTemp}°C / ${avgHum ?? '—'}%` : '—'}
              count={dht22Sensors.length}
              color="#d97706"
            />
            <SensorTypeCard
              icon="🌱"
              label="Tuproq namligi"
              avgLabel={avgSoil ? `${avgSoil}%` : '—'}
              count={soilSensors.length}
              color="#16a34a"
            />
            <SensorTypeCard
              icon="🌊"
              label="Suv harorati (DS18B20)"
              avgLabel={avgWater ? `${avgWater}°C` : '—'}
              count={waterSensors.length}
              color="#0d9488"
            />
            <SensorTypeCard
              icon="💨"
              label="Gaz darajasi (MQ-135)"
              avgLabel={avgGas ? `${avgGas} ppm` : '—'}
              count={gasSensors.length}
              color="#7c3aed"
            />
          </div>
        </section>

        {/* ══ MAIN 3-COL GRID ══ */}
        <main style={{ padding: '8px 16px 0', display: 'grid', gridTemplateColumns: '200px 1fr 260px', gap: 8 }}>

          {/* LEFT: District table */}
          <div className="sc-panel" style={{ maxHeight: 440, display: 'flex', flexDirection: 'column' }}>
            <Corners />
            <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid var(--sc-border)' }}>
              <div className="sc-sec-num">01</div>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Tumanlar</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)' }}>Reytingi</div>
            </div>
            <div style={{ overflowY: 'auto', flex: 1, scrollbarWidth: 'none' }}>
              <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ color: 'var(--sc-text-3)' }}>
                    <th style={{ textAlign: 'left', padding: '4px 8px', fontWeight: 500 }}>#</th>
                    <th style={{ textAlign: 'left', padding: '4px 0', fontWeight: 500 }}>Tuman</th>
                    <th style={{ textAlign: 'right', padding: '4px 8px', fontWeight: 500 }}>Org</th>
                  </tr>
                </thead>
                <tbody>
                  {districts.map((d, i) => (
                    <tr key={d.name} className="sc-data-row" style={{ borderBottom: '1px solid var(--sc-divider)', transition: 'background 0.2s' }}>
                      <td style={{ padding: '5px 8px', color: 'var(--sc-brand)', fontWeight: 700 }}>{i + 1}</td>
                      <td style={{ padding: '5px 0', color: 'var(--sc-text-4)' }}>{d.name}</td>
                      <td style={{ padding: '5px 8px', textAlign: 'right', fontFamily: "monospace", color: 'var(--sc-text-5)' }}>{d.orgs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* CENTER: Andijon viloyati xaritasi (Yandex Maps 2.1) */}
          <div className="sc-panel" style={{ position: 'relative', minHeight: 440 }}>
            <Corners />
            {/* Map title overlay */}
            <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 20, background: 'var(--sc-overlay)', padding: '6px 12px', borderLeft: '3px solid #1e3a5f', borderRadius: 4, boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }}>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Geospatial</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)' }}>Andijon Viloyati Xaritasi</div>
            </div>
            {/* Map legend */}
            <div style={{ position: 'absolute', bottom: 10, right: 10, zIndex: 20, background: 'var(--sc-overlay)', padding: '8px 12px', border: '1px solid var(--sc-border)', borderRadius: 6, fontSize: 11, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
              {[['#16a34a', 'Faol (95%+)'], ['#d97706', 'Qisman (70-94%)'], ['#dc2626', 'Muammo (<70%)']].map(([c, l]) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />
                  <span style={{ color: 'var(--sc-text-4)' }}>{l}</span>
                </div>
              ))}
            </div>
            <YandexMap />
          </div>

          {/* RIGHT: 3 stacked panels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

            {/* 02: Org type donut */}
            <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
              <Corners />
              <div className="sc-sec-num">02</div>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Tashkilot turlari</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)', marginBottom: 8 }}>Sektor tahlili</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="90" height="90" viewBox="0 0 90 90" style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx="45" cy="45" r="35" fill="none" stroke="var(--sc-border)" strokeWidth="12" />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="var(--sc-brand)" strokeWidth="12" strokeDasharray="92.4 219.9" strokeDashoffset="0" />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="#16a34a" strokeWidth="12" strokeDasharray="61.6 219.9" strokeDashoffset="-92.4" />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="#d97706" strokeWidth="12" strokeDasharray="39.6 219.9" strokeDashoffset="-154" />
                    <circle cx="45" cy="45" r="35" fill="none" stroke="#7c3aed" strokeWidth="12" strokeDasharray="26.4 219.9" strokeDashoffset="-193.6" />
                  </svg>
                  <div style={{ position: 'absolute', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--sc-brand)' }}>{stats?.organizations.total ?? '—'}</div>
                    <div style={{ fontSize: 9, color: 'var(--sc-text-2)' }}>tashkilot</div>
                  </div>
                </div>
                <div style={{ fontSize: 11, flex: 1 }}>
                  {[['#1e3a5f', "Ta'lim", '42%'], ['#16a34a', "Sog'liqni s.", '28%'], ['#d97706', "Ma'muriy", '18%'], ['#7c3aed', 'Sport/Boshqa', '12%']].map(([c, l, p]) => (
                    <div key={l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <div style={{ width: 7, height: 7, borderRadius: '50%', background: c }} />
                        <span style={{ color: 'var(--sc-text-4)' }}>{l}</span>
                      </div>
                      <span style={{ color: c, fontFamily: "monospace", fontWeight: 700 }}>{p}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 03: Temp & Humidity gauges */}
            <div className="sc-panel" style={{ padding: 12, position: 'relative' }}>
              <Corners />
              <div className="sc-sec-num">03</div>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Sensor Ma'lumotlari</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)', marginBottom: 8 }}>Harorat & Namlik</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, textAlign: 'center' }}>
                {/* Temp arc */}
                <div>
                  <svg width="100" height="60" viewBox="0 0 100 60">
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="rgba(217,119,6,0.15)" strokeWidth="10" strokeLinecap="round" />
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="#d97706" strokeWidth="10" strokeLinecap="round"
                      strokeDasharray="125.6" strokeDashoffset={stats?.last24h.avgTemperature != null ? 125.6 - (stats.last24h.avgTemperature / 50) * 125.6 : 60} />
                  </svg>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#d97706', marginTop: -8 }}>
                    {stats?.last24h.avgTemperature != null ? `${stats.last24h.avgTemperature}°` : '—'}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--sc-text-6)' }}>Harorat (°C)</div>
                </div>
                {/* Humidity arc */}
                <div>
                  <svg width="100" height="60" viewBox="0 0 100 60">
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="rgba(30,58,95,0.12)" strokeWidth="10" strokeLinecap="round" />
                    <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="var(--sc-brand)" strokeWidth="10" strokeLinecap="round"
                      strokeDasharray="125.6" strokeDashoffset={stats?.last24h.avgHumidity != null ? 125.6 - (stats.last24h.avgHumidity / 100) * 125.6 : 55} />
                  </svg>
                  <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--sc-brand)', marginTop: -8 }}>
                    {stats?.last24h.avgHumidity != null ? `${stats.last24h.avgHumidity}%` : '—'}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--sc-text-5)' }}>Namlik (%)</div>
                </div>
              </div>
            </div>

            {/* 04: Top orgs */}
            <div className="sc-panel" style={{ padding: 12, position: 'relative', flex: 1 }}>
              <Corners />
              <div className="sc-sec-num">04</div>
              <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Top tashkilotlar</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)', marginBottom: 8 }}>Sensor qamrovi</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
                {topOrgs.length === 0 ? (
                  overview.slice(0, 5).map((o, i) => (
                    <div key={o.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sc-text-4)', marginBottom: 2 }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>{o.name}</span>
                        <span style={{ fontFamily: "monospace" }}>—</span>
                      </div>
                      <HBar pct={80 - i * 8} />
                    </div>
                  ))
                ) : topOrgs.map(o => (
                  <div key={o.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sc-text-4)', marginBottom: 2 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>{o.name}</span>
                      <span style={{ fontFamily: "monospace", color: o.pct < 80 ? '#d97706' : 'var(--sc-brand)', fontWeight: 700 }}>{o.pct}%</span>
                    </div>
                    <HBar pct={o.pct} color={o.pct < 80 ? 'linear-gradient(90deg,#dc2626,#d97706)' : undefined} />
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
            <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Real vaqt</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              Sensor ma'lumotlari
              <span className="sc-pulse" style={{ verticalAlign: 'middle' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11 }}>
              {liveSensors.length === 0 ? (
                <div style={{ color: 'var(--sc-text-3)', padding: '8px 0' }}>Sensorlar yuklanmoqda...</div>
              ) : liveSensors.slice(0, 6).map(s => (
                <div key={s.id} style={{
                  background: s.isOnline ? 'rgba(22,163,74,0.05)' : 'rgba(220,38,38,0.05)',
                  border: `1px solid ${s.isOnline ? 'rgba(22,163,74,0.2)' : 'rgba(220,38,38,0.2)'}`,
                  borderRadius: 4, padding: '5px 8px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                    <span style={{
                      fontFamily: "monospace", fontSize: 10,
                      color: s.isOnline ? '#16a34a' : '#dc2626',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 100,
                    }} title={s.serialNumber}>{s.serialNumber}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{
                        fontSize: 8, padding: '1px 4px', borderRadius: 2,
                        background: 'rgba(30,58,95,0.08)', color: 'var(--sc-brand)',
                        fontFamily: "monospace",
                      }}>{s.sensorType}</span>
                      <span style={{
                        fontSize: 9, padding: '1px 5px', borderRadius: 2,
                        background: s.isOnline ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.1)',
                        color: s.isOnline ? '#16a34a' : '#dc2626',
                      }}>{s.isOnline ? 'ONLINE' : 'OFFLINE'}</span>
                    </div>
                  </div>
                  <SensorReading s={s} />
                  {s.roomName && (
                    <div style={{ fontSize: 10, color: 'var(--sc-text-3)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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
            <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Soatlik dinamika</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)', marginBottom: 8 }}>Datchik faolligi</div>
            {chart.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={80}>
                  <AreaChart data={chart.slice(-12)} margin={{ top: 4, right: 0, left: -30, bottom: 0 }}>
                    <defs>
                      <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1e3a5f" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#1e3a5f" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="Hour" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} interval={2} />
                    <YAxis tick={false} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="Count" stroke="var(--sc-brand)" strokeWidth={1.5} fill="url(#actGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 4 }}>
                  <span style={{ color: 'var(--sc-text-2)' }}>Eng faol: <span className="glow-cyan">10:00–12:00</span></span>
                  <span style={{ color: 'var(--sc-text-2)' }}>Faollik: <span className="glow-green">↑</span></span>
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
            <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Tizim xabarlari</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)', marginBottom: 8 }}>So'nggi hodisalar</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
              {recentAlerts.length === 0 ? (
                <div style={{ color: 'var(--sc-text-3)', fontSize: 12, padding: '8px 0' }}>Faol ogohlantirishlar yo'q</div>
              ) : recentAlerts.slice(0, 4).map(a => {
                const isCrit = a.severity === 'critical'
                const borderColor = isCrit ? '#dc2626' : '#d97706'
                const bg = isCrit ? 'rgba(220,38,38,0.05)' : 'rgba(217,119,6,0.05)'
                return (
                  <div key={a.id} style={{ background: bg, borderLeft: `3px solid ${borderColor}`, padding: '5px 8px', borderRadius: 3 }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                      <span className={isCrit ? 'sc-blink' : ''} style={{ color: borderColor, flexShrink: 0 }}>{isCrit ? '⚠' : '⚡'}</span>
                      <div>
                        <div style={{ color: isCrit ? '#dc2626' : '#92400e', fontWeight: 500 }}>{a.message}</div>
                        <div style={{ color: 'var(--sc-text-2)' }}>{a.sensorName} — {a.buildingName}</div>
                        <div style={{ color: 'var(--sc-text-3)', fontSize: 10 }}>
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
            <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>Tizim holati</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)', marginBottom: 8 }}>SmartRegion Status</div>
            {/* Circular gauge */}
            <div style={{ textAlign: 'center', position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <svg width="110" height="110" viewBox="0 0 110 110">
                <circle cx="55" cy="55" r="46" fill="none" stroke="var(--sc-border)" strokeWidth="10" />
                <circle cx="55" cy="55" r="46" fill="none" stroke="var(--sc-brand)" strokeWidth="10"
                  strokeDasharray={`${(onlinePct / 100) * 289} 289`}
                  strokeDashoffset="72"
                  style={{ transform: 'rotate(-90deg)', transformOrigin: '55px 55px' }} />
                <text x="55" y="50" textAnchor="middle" style={{ fontSize: 14, fontWeight: 900, fill: 'var(--sc-brand)' }}>{onlinePct}%</text>
                <text x="55" y="65" textAnchor="middle" style={{ fontSize: 9, fill: 'var(--sc-text-2)' }}>UPTIME</text>
              </svg>
            </div>
            {/* Mini stats grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8, fontSize: 11 }}>
              {[
                ['Online', stats?.sensors.online ?? '—', '#16a34a'],
                ['Offline', stats?.sensors.offline ?? '—', '#dc2626'],
                ['Kritik', stats?.alerts.critical ?? '—', '#d97706'],
                ['Jami', stats?.sensors.total ?? '—', 'var(--sc-brand)'],
              ].map(([label, val, color]) => (
                <div key={label} style={{ background: 'var(--sc-stat-bg)', border: '1px solid var(--sc-border)', borderRadius: 4, padding: '6px 8px' }}>
                  <div style={{ color: 'var(--sc-text-3)', fontSize: 10 }}>{label}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: color as string }}>{val}</div>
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
                <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'var(--sc-text-2)', textTransform: 'uppercase' }}>24 soatlik tahlil</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sc-brand)' }}>Harorat & Namlik Monitoring</div>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 11, color: 'var(--sc-text-2)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 14, height: 2, background: '#d97706', display: 'inline-block', borderRadius: 2 }} />Harorat
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 14, height: 2, background: '#1e3a5f', display: 'inline-block', borderRadius: 2 }} />Namlik
                </span>
              </div>
            </div>
            {chart.length > 0 ? (
              <ResponsiveContainer width="100%" height={130}>
                <AreaChart data={chart} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tempGradBot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d97706" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="humGradBot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1e3a5f" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#1e3a5f" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--sc-border)" />
                  <XAxis dataKey="Hour" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="AvgTemp" stroke="#d97706" strokeWidth={2} fill="url(#tempGradBot)" dot={false} />
                  <Area type="monotone" dataKey="AvgHumidity" stroke="var(--sc-brand)" strokeWidth={2} fill="url(#humGradBot)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 130, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sc-text-3)', fontSize: 13 }}>
                Ma'lumot yuklanmoqda...
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  )
}
