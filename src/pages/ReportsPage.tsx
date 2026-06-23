import { useSearchParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart3, Activity, Bell, Building2, Zap,
  Wifi, WifiOff, AlertTriangle, ChevronRight, ArrowLeft,
  Thermometer, Sprout, Waves, Wind, RefreshCw, Download,
  CheckCircle2, XCircle, TrendingUp,
} from 'lucide-react'
import { api } from '../lib/api'
import type { Sensor, Alert, Building, DashboardStats, PagedResult } from '../types'
import { useThemeStore } from '../store/theme'

// ─────────────────────────────────────────────────────────────────────────────
// CSV eksport yordamchi funksiyasi (xlsx paket kerak emas)
// Excel UTF-8 BOM bilan CSV ni to'g'ri ochadi
// ─────────────────────────────────────────────────────────────────────────────
function exportCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
) {
  const BOM = '﻿'
  const esc = (v: string | number | boolean | null | undefined) => {
    const s = v == null ? '' : String(v)
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [headers, ...rows].map(r => r.map(esc).join(',')).join('\r\n')
  const blob  = new Blob([BOM + lines], { type: 'text/csv;charset=utf-8;' })
  const url   = URL.createObjectURL(blob)
  const a     = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  URL.revokeObjectURL(url)
}

// ─────────────────────────────────────────────────────────────────────────────
// Report type registry
// ─────────────────────────────────────────────────────────────────────────────
const REPORT_TYPES = [
  { key: 'sensors',   label: 'Sensor hisoboti',   Icon: Activity,  color: '#0891b2', bg: '#cffafe',
    desc: 'Barcha sensorlar bo\'yicha to\'liq statistika va tahlil' },
  { key: 'alerts',    label: 'Ogohlantirishlar',   Icon: Bell,      color: '#dc2626', bg: '#fee2e2',
    desc: 'Signallar tarixi, turlari va tezkor javob ko\'rsatkichlari' },
  { key: 'buildings', label: 'Binolar hisoboti',   Icon: Building2, color: '#1e40af', bg: '#dbeafe',
    desc: 'Har bir bino uchun sensor holati va samaradorlik ko\'rsatkichlari' },
  { key: 'energy',    label: 'Energiya sarfi',     Icon: Zap,       color: '#d97706', bg: '#fef3c7',
    desc: 'Elektr energiya va issiqlik sarfi tahlili' },
]

// ─────────────────────────────────────────────────────────────────────────────
// Sensor hisoboti
// ─────────────────────────────────────────────────────────────────────────────
const SENSOR_TYPES: { key: string; label: string; icon: React.ReactNode; color: string; bg: string }[] = [
  { key: 'DHT22',        label: 'Harorat & Namlik', icon: <Thermometer size={16} />, color: '#b45309', bg: '#fef3c7' },
  { key: 'SoilMoisture', label: 'Tuproq namligi',   icon: <Sprout     size={16} />, color: '#15803d', bg: '#dcfce7' },
  { key: 'WaterTemp',    label: 'Suv harorati',      icon: <Waves      size={16} />, color: '#0f766e', bg: '#ccfbf1' },
  { key: 'Gas',          label: 'Gaz nazorati',      icon: <Wind       size={16} />, color: '#7c3aed', bg: '#f3e8ff' },
]

function SensorReport() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border  = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get<DashboardStats>('/dashboard/stats').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: sensorData, isLoading: sensorsLoading, refetch, isFetching } = useQuery({
    queryKey: ['report-all-sensors'],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', {
      params: { page: 1, pageSize: 200, activeOnly: true }
    }).then(r => r.data),
    refetchInterval: 60000,
  })

  const sensors = sensorData?.items ?? []
  const online  = sensors.filter(s => s.isOnline).length
  const offline = sensors.length - online

  // By sensor type breakdown
  const byType = SENSOR_TYPES.map(t => {
    const list = sensors.filter(s => s.sensorType === t.key)
    return {
      ...t,
      count: list.length,
      online: list.filter(s => s.isOnline).length,
    }
  })

  // By organization breakdown (top 6)
  const orgMap: Record<string, { name: string; total: number; online: number }> = {}
  sensors.forEach(s => {
    const name = s.orgName ?? 'Noaniq'
    if (!orgMap[name]) orgMap[name] = { name, total: 0, online: 0 }
    orgMap[name].total++
    if (s.isOnline) orgMap[name].online++
  })
  const topOrgs = Object.values(orgMap).sort((a, b) => b.total - a.total).slice(0, 6)

  // Offline sensors (warning list)
  const offlineSensors = sensors.filter(s => !s.isOnline).slice(0, 8)

  const isLoading = statsLoading || sensorsLoading

  if (isLoading) return (
    <div className="flex items-center justify-center py-24 gap-2">
      <Activity size={20} className="animate-spin text-blue-500" />
      <span style={{ color: txtSub, fontSize: 13 }}>Yuklanmoqda…</span>
    </div>
  )

  return (
    <div className="space-y-4">

      {/* Top stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
        {[
          { label: 'Jami sensorlar',  val: sensors.length,                               color: '#1e40af', bg: '#dbeafe',  icon: <Activity size={18} /> },
          { label: 'Online',           val: online,                                        color: '#16a34a', bg: '#dcfce7',  icon: <Wifi size={18} /> },
          { label: 'Oflayn',           val: offline,                                       color: '#dc2626', bg: '#fee2e2',  icon: <WifiOff size={18} /> },
          { label: 'Online %',         val: `${sensors.length ? Math.round(online / sensors.length * 100) : 0}%`, color: '#0891b2', bg: '#cffafe', icon: <BarChart3 size={18} /> },
          { label: "So'nggi 24s o'qish", val: statsData?.last24h.readingsCount ?? 0,       color: '#d97706', bg: '#fef3c7',  icon: <RefreshCw size={18} /> },
          { label: 'Aktiv signallar',  val: statsData?.alerts.active ?? 0,                 color: '#7c3aed', bg: '#f3e8ff',  icon: <Bell size={18} /> },
        ].map(st => (
          <div key={st.label} style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 14,
            padding: '16px', backdropFilter: 'blur(8px)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10, background: st.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 10, color: st.color,
            }}>
              {st.icon}
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: st.color }}>{st.val}</div>
            <div style={{ fontSize: 11.5, color: txtSub, marginTop: 2 }}>{st.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>

        {/* By sensor type */}
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, marginBottom: 14 }}>
            Sensor turi bo'yicha
          </div>
          <div className="space-y-3">
            {byType.map(t => {
              const pct = t.count ? Math.round(t.online / t.count * 100) : 0
              return (
                <div key={t.key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: t.color, fontSize: 12.5, fontWeight: 600 }}>
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 6, background: t.bg }}>
                        {t.icon}
                      </span>
                      {t.label}
                    </div>
                    <div style={{ fontSize: 12, color: txtSub }}>
                      <span style={{ fontWeight: 700, color: txtMain }}>{t.count}</span> ta
                      &nbsp;·&nbsp;
                      <span style={{ color: '#16a34a', fontWeight: 600 }}>{t.online}</span> online
                    </div>
                  </div>
                  <div style={{ height: 5, borderRadius: 5, background: dark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: t.color, borderRadius: 5, transition: 'width 0.5s' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* By organization */}
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, marginBottom: 14 }}>
            Tashkilotlar bo'yicha (top {topOrgs.length})
          </div>
          {topOrgs.length === 0 ? (
            <div style={{ color: txtSub, fontSize: 12, textAlign: 'center', paddingTop: 32 }}>Ma'lumot yo'q</div>
          ) : (
            <div className="space-y-2">
              {topOrgs.map((org, i) => {
                const pct = Math.round(org.online / org.total * 100)
                return (
                  <div key={org.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: txtSub, width: 14, flexShrink: 0 }}>
                      {i + 1}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 600, color: txtMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {org.name}
                        </span>
                        <span style={{ fontSize: 11, color: txtSub, flexShrink: 0, marginLeft: 6 }}>
                          {org.total} ta · <span style={{ color: pct >= 80 ? '#16a34a' : pct >= 50 ? '#d97706' : '#dc2626', fontWeight: 700 }}>{pct}%</span>
                        </span>
                      </div>
                      <div style={{ height: 4, borderRadius: 4, background: dark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', width: `${pct}%`,
                          background: pct >= 80 ? '#16a34a' : pct >= 50 ? '#d97706' : '#dc2626',
                          borderRadius: 4, transition: 'width 0.5s',
                        }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Offline sensors warning list */}
      {offlineSensors.length > 0 && (
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, padding: 20 }}>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={15} style={{ color: '#dc2626' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>
              Oflayn sensorlar ({offline} ta)
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 8 }}>
            {offlineSensors.map(s => (
              <div key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                background: dark ? 'rgba(220,38,38,0.06)' : '#fff8f8',
                border: `1px solid ${dark ? 'rgba(220,38,38,0.15)' : '#fecaca'}`,
                borderRadius: 10, padding: '9px 12px',
              }}>
                <WifiOff size={14} style={{ color: '#dc2626', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: txtMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.serialNumber}
                  </div>
                  <div style={{ fontSize: 11, color: txtSub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.orgName ?? '—'}{s.roomName ? ` · ${s.roomName}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {offline > 8 && (
            <div style={{ marginTop: 10, fontSize: 11.5, color: txtSub }}>
              va yana {offline - 8} ta oflayn sensor…
            </div>
          )}
        </div>
      )}

      {/* Last 24h from dashboard */}
      {statsData?.last24h && (
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, marginBottom: 14 }}>
            So'nggi 24 soat o'rtachasi
          </div>
          <div className="flex flex-wrap gap-6">
            <div>
              <div style={{ fontSize: 10.5, color: txtSub, marginBottom: 2 }}>O'rtacha harorat</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#b45309' }}>
                {statsData.last24h.avgTemperature != null
                  ? `${statsData.last24h.avgTemperature.toFixed(1)}°C`
                  : '—'}
              </div>
            </div>
            <div style={{ width: 1, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
            <div>
              <div style={{ fontSize: 10.5, color: txtSub, marginBottom: 2 }}>O'rtacha namlik</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#0369a1' }}>
                {statsData.last24h.avgHumidity != null
                  ? `${statsData.last24h.avgHumidity.toFixed(1)}%`
                  : '—'}
              </div>
            </div>
            <div style={{ width: 1, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }} />
            <div>
              <div style={{ fontSize: 10.5, color: txtSub, marginBottom: 2 }}>Jami o'qishlar</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#7c3aed' }}>
                {statsData.last24h.readingsCount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Amallar qatori */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Link
          to="/atrof-muhit"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 12.5, fontWeight: 600, color: '#0891b2',
            textDecoration: 'none', padding: '7px 14px',
            background: dark ? 'rgba(8,145,178,0.1)' : '#e0f7fa',
            borderRadius: 8, transition: 'opacity 0.15s',
          }}
        >
          Sensorlarni batafsil ko'rish <ChevronRight size={14} />
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const today = new Date().toISOString().slice(0, 10)
              exportCsv(`sensorlar_${today}.csv`,
                ['Seriya raqam', 'Tur', 'Holat', 'Tashkilot', 'Xona', 'So\'nggi ko\'rinish', 'Harorat', 'Namlik'],
                sensors.map(s => [
                  s.serialNumber, s.sensorType,
                  s.isOnline ? 'Online' : 'Oflayn',
                  s.orgName ?? '', s.roomName ?? '',
                  s.lastSeenAt ? new Date(s.lastSeenAt).toLocaleString('uz') : '',
                  s.latestTemp ?? '', s.latestHumidity ?? '',
                ]),
              )
            }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              fontSize: 12.5, fontWeight: 600, color: '#16a34a',
              background: dark ? 'rgba(22,163,74,0.1)' : '#f0fdf4',
              border: `1px solid ${dark ? 'rgba(22,163,74,0.2)' : '#bbf7d0'}`,
              borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
            }}
          >
            <Download size={13} /> Excel eksport
          </button>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              fontSize: 12.5, fontWeight: 600, color: txtSub,
              background: 'transparent', border: `1px solid ${border}`,
              borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
            }}
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            Yangilash
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Alerts report (real data)
// ─────────────────────────────────────────────────────────────────────────────
function AlertsReport() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border  = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  const { data, isLoading } = useQuery({
    queryKey: ['report-alerts'],
    queryFn: () => api.get<PagedResult<Alert>>('/alerts', {
      params: { page: 1, pageSize: 50, resolved: false }
    }).then(r => r.data),
    refetchInterval: 30000,
  })
  const alerts = data?.items ?? []

  const SEV_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    critical: { label: 'Kritik',         color: '#dc2626', bg: '#fee2e2' },
    high:     { label: 'Yuqori',          color: '#ea580c', bg: '#ffedd5' },
    medium:   { label: "O'rta",           color: '#d97706', bg: '#fef3c7' },
    low:      { label: 'Past',            color: '#16a34a', bg: '#dcfce7' },
  }

  const bySev = ['critical', 'high', 'medium', 'low'].map(k => ({
    ...SEV_CONFIG[k],
    key: k,
    count: alerts.filter(a => a.severity === k).length,
  }))

  if (isLoading) return (
    <div className="flex items-center justify-center py-20 gap-2">
      <Activity size={18} className="animate-spin text-blue-500" />
      <span style={{ color: txtSub, fontSize: 13 }}>Yuklanmoqda…</span>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Eksport tugmasi */}
      <div style={{ textAlign: 'right' }}>
        <button
          onClick={() => {
            const today = new Date().toISOString().slice(0, 10)
            exportCsv(`ogohlantirishlar_${today}.csv`,
              ['Sensor', 'Bino', 'Xabar', 'Daraja', 'Vaqt'],
              alerts.map(a => [
                a.sensorName, a.buildingName || '',
                a.message, a.severity,
                new Date(a.createdAt).toLocaleString('uz'),
              ]),
            )
          }}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 12.5, fontWeight: 600, color: '#16a34a',
            background: dark ? 'rgba(22,163,74,0.1)' : '#f0fdf4',
            border: `1px solid ${dark ? 'rgba(22,163,74,0.2)' : '#bbf7d0'}`,
            borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
          }}
        >
          <Download size={13} /> Excel eksport
        </button>
      </div>
      {/* Severity stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        {bySev.map(s => (
          <div key={s.key} style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 14,
            padding: '16px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.count}</div>
            <div style={{ fontSize: 11.5, color: txtSub, marginTop: 2 }}>{s.label}</div>
            <div style={{ marginTop: 6, height: 4, borderRadius: 4, background: dark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: alerts.length ? `${Math.round(s.count / alerts.length * 100)}%` : '0%', background: s.color, borderRadius: 4 }} />
            </div>
          </div>
        ))}
      </div>

      {/* Alert list */}
      <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, overflow: 'hidden' }}>
        {alerts.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <Bell size={28} style={{ color: '#16a34a', opacity: 0.5 }} />
            <p style={{ fontSize: 13, color: txtSub }}>Aktiv ogohlantirish yo'q</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.04)' }}>
                {['Sensor', 'Bino', 'Xabar', 'Daraja', 'Vaqt'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: txtSub, borderBottom: `1px solid ${border}` }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {alerts.map((a, i) => {
                const sev = SEV_CONFIG[a.severity] ?? { label: a.severity, color: '#64748b', bg: '#f1f5f9' }
                const ago = (() => {
                  const diff = Math.floor((Date.now() - new Date(a.createdAt).getTime()) / 1000)
                  if (diff < 60) return `${diff}s oldin`
                  if (diff < 3600) return `${Math.floor(diff / 60)}m oldin`
                  return `${Math.floor(diff / 3600)}h oldin`
                })()
                return (
                  <tr key={a.id} style={{ borderBottom: i < alerts.length - 1 ? `1px solid ${border}` : 'none' }}>
                    <td style={{ padding: '9px 14px', fontWeight: 600, color: txtMain }}>{a.sensorName}</td>
                    <td style={{ padding: '9px 14px', color: txtSub }}>{a.buildingName || '—'}</td>
                    <td style={{ padding: '9px 14px', color: txtSub, maxWidth: 200 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.message}</div>
                    </td>
                    <td style={{ padding: '9px 14px' }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: sev.color, background: dark ? `${sev.color}22` : sev.bg, borderRadius: 6, padding: '2px 8px' }}>
                        {sev.label}
                      </span>
                    </td>
                    <td style={{ padding: '9px 14px', color: txtSub, fontSize: 12 }}>{ago}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Buildings report
// ─────────────────────────────────────────────────────────────────────────────
function BuildingsReport() {
  const { theme } = useThemeStore()
  const dark   = theme === 'dark' || theme === 'night'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border  = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'
  const rowHover = dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.025)'

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['report-buildings'],
    queryFn: () => api.get<PagedResult<Building>>('/buildings', {
      params: { page: 1, pageSize: 200 }
    }).then(r => r.data),
    refetchInterval: 60_000,
  })

  const buildings = data?.items ?? []
  const totalSensors  = buildings.reduce((s, b) => s + b.totalSensors, 0)
  const activeSensors = buildings.reduce((s, b) => s + b.activeSensors, 0)
  const activeBldgs   = buildings.filter(b => b.isActive).length

  if (isLoading) return (
    <div className="flex items-center justify-center py-24 gap-2">
      <Activity size={20} className="animate-spin text-blue-500" />
      <span style={{ color: txtSub, fontSize: 13 }}>Yuklanmoqda…</span>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Umumiy statistika */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
        {[
          { label: 'Jami binolar',    val: buildings.length, color: '#1e40af', bg: '#dbeafe', icon: <Building2 size={18} /> },
          { label: 'Aktiv binolar',   val: activeBldgs,       color: '#16a34a', bg: '#dcfce7', icon: <CheckCircle2 size={18} /> },
          { label: 'Jami sensorlar',  val: totalSensors,      color: '#0891b2', bg: '#cffafe', icon: <Activity size={18} /> },
          { label: 'Aktiv sensorlar', val: activeSensors,     color: '#d97706', bg: '#fef3c7', icon: <Wifi size={18} /> },
          { label: 'Online %', val: totalSensors ? `${Math.round(activeSensors / totalSensors * 100)}%` : '—',
            color: '#7c3aed', bg: '#f3e8ff', icon: <TrendingUp size={18} /> },
        ].map(st => (
          <div key={st.label} style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 14,
            padding: '16px', backdropFilter: 'blur(8px)',
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10, background: st.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 10, color: st.color,
            }}>{st.icon}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: st.color }}>{st.val}</div>
            <div style={{ fontSize: 11.5, color: txtSub, marginTop: 2 }}>{st.label}</div>
          </div>
        ))}
      </div>

      {/* Binolar jadvali */}
      <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>Binolar ro'yxati ({buildings.length})</span>
          <button
            onClick={() => {
              const today = new Date().toISOString().slice(0, 10)
              exportCsv(`binolar_${today}.csv`,
                ['Nomi', 'Tashkilot', 'Qavatlar', 'Xonalar', 'Jami sensor', 'Aktiv sensor', 'Online %', 'Qurilgan'],
                buildings.map(b => [
                  b.name, b.organization?.name ?? '', b.floors, b.roomsCount,
                  b.totalSensors, b.activeSensors,
                  b.totalSensors ? Math.round(b.activeSensors / b.totalSensors * 100) + '%' : '—',
                  b.yearBuilt ?? '',
                ]),
              )
            }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              fontSize: 12, fontWeight: 600, color: '#16a34a',
              background: dark ? 'rgba(22,163,74,0.1)' : '#f0fdf4',
              border: `1px solid ${dark ? 'rgba(22,163,74,0.2)' : '#bbf7d0'}`,
              borderRadius: 8, padding: '5px 11px', cursor: 'pointer',
            }}
          >
            <Download size={12} /> Excel eksport
          </button>
        </div>

        {buildings.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <Building2 size={28} style={{ color: txtSub, opacity: 0.4 }} />
            <p style={{ fontSize: 13, color: txtSub }}>Binolar topilmadi</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.04)' }}>
                  {['#', 'Bino nomi', 'Tashkilot', 'Qavatlar', 'Xonalar', 'Sensor', 'Aktiv', 'Online %', 'Holat'].map(h => (
                    <th key={h} style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: txtSub, borderBottom: `1px solid ${border}`, whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {buildings.map((b, i) => {
                  const pct = b.totalSensors ? Math.round(b.activeSensors / b.totalSensors * 100) : null
                  const pctColor = pct == null ? txtSub : pct >= 80 ? '#16a34a' : pct >= 50 ? '#d97706' : '#dc2626'
                  return (
                    <tr key={b.id} style={{ borderBottom: `1px solid ${border}` }}
                      onMouseEnter={e => (e.currentTarget.style.background = rowHover)}
                      onMouseLeave={e => (e.currentTarget.style.background = '')}
                    >
                      <td style={{ padding: '9px 14px', color: txtSub, fontSize: 11 }}>{i + 1}</td>
                      <td style={{ padding: '9px 14px', fontWeight: 600, color: txtMain, whiteSpace: 'nowrap' }}>{b.name}</td>
                      <td style={{ padding: '9px 14px', color: txtSub, maxWidth: 180 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {b.organization?.name ?? '—'}
                        </div>
                      </td>
                      <td style={{ padding: '9px 14px', color: txtSub, textAlign: 'center' }}>{b.floors}</td>
                      <td style={{ padding: '9px 14px', color: txtSub, textAlign: 'center' }}>{b.roomsCount}</td>
                      <td style={{ padding: '9px 14px', color: txtMain, fontWeight: 600, textAlign: 'center' }}>{b.totalSensors}</td>
                      <td style={{ padding: '9px 14px', color: '#16a34a', fontWeight: 600, textAlign: 'center' }}>{b.activeSensors}</td>
                      <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                        {pct != null ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ flex: 1, height: 4, borderRadius: 4, background: dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0', overflow: 'hidden', minWidth: 40 }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: pctColor, borderRadius: 4 }} />
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: pctColor, flexShrink: 0 }}>{pct}%</span>
                          </div>
                        ) : <span style={{ color: txtSub, fontSize: 11 }}>—</span>}
                      </td>
                      <td style={{ padding: '9px 14px' }}>
                        {b.isActive
                          ? <span style={{ fontSize: 11, fontWeight: 600, color: '#16a34a', background: dark ? 'rgba(22,163,74,0.12)' : '#dcfce7', borderRadius: 6, padding: '2px 8px' }}>Aktiv</span>
                          : <span style={{ fontSize: 11, fontWeight: 600, color: '#dc2626', background: dark ? 'rgba(220,38,38,0.12)' : '#fee2e2', borderRadius: 6, padding: '2px 8px' }}>Nofaol</span>
                        }
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Refresh */}
      <div style={{ textAlign: 'right' }}>
        <button onClick={() => refetch()} disabled={isFetching} style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 12, fontWeight: 600, color: txtSub,
          background: 'transparent', border: `1px solid ${border}`,
          borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
        }}>
          <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} /> Yangilash
        </button>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Energy report (sensor o'qishlari asosida)
// ─────────────────────────────────────────────────────────────────────────────
function EnergyReport() {
  const { theme } = useThemeStore()
  const dark   = theme === 'dark' || theme === 'night'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'
  const border  = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.10)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  const { data: sensorData, isLoading } = useQuery({
    queryKey: ['energy-sensors'],
    queryFn: () => api.get<PagedResult<Sensor>>('/sensors', {
      params: { page: 1, pageSize: 200, activeOnly: true }
    }).then(r => r.data),
    refetchInterval: 60_000,
  })

  const sensors = sensorData?.items ?? []
  // DHT22 sensorlar — harorat/namlik (energiya sarfiga bog'liq)
  const dht = sensors.filter(s => s.sensorType === 'DHT22' && s.latestTemp != null)
  const avgTemp = dht.length ? dht.reduce((s, x) => s + (x.latestTemp ?? 0), 0) / dht.length : null
  const avgHum  = dht.length ? dht.reduce((s, x) => s + (x.latestHumidity ?? 0), 0) / dht.length : null

  // Bino bo'yicha o'rtacha harorat
  const bldgMap: Record<string, { name: string; count: number; sumTemp: number; online: number }> = {}
  dht.forEach(s => {
    const key = s.buildingName ?? 'Noaniq'
    if (!bldgMap[key]) bldgMap[key] = { name: key, count: 0, sumTemp: 0, online: 0 }
    bldgMap[key].count++
    bldgMap[key].sumTemp += s.latestTemp ?? 0
    if (s.isOnline) bldgMap[key].online++
  })
  const bldgList = Object.values(bldgMap)
    .map(b => ({ ...b, avgTemp: b.sumTemp / b.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  if (isLoading) return (
    <div className="flex items-center justify-center py-24 gap-2">
      <Activity size={20} className="animate-spin text-blue-500" />
      <span style={{ color: txtSub, fontSize: 13 }}>Yuklanmoqda…</span>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Xabar: haqiqiy energiya sensor integratsiyasi keyinchalik */}
      <div style={{
        background: dark ? 'rgba(217,119,6,0.08)' : '#fffbeb',
        border: `1px solid ${dark ? 'rgba(217,119,6,0.2)' : '#fde68a'}`,
        borderRadius: 12, padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <Zap size={16} style={{ color: '#d97706', flexShrink: 0 }} />
        <p style={{ fontSize: 12.5, color: dark ? '#fcd34d' : '#92400e', margin: 0 }}>
          Haqiqiy energiya (elektr/gaz) sensor integratsiyasi keyinchalik qo'shiladi.
          Hozirda mavjud DHT22 sensorlardan harorat/namlik ma'lumotlari ko'rsatilmoqda.
        </p>
      </div>

      {/* Umumiy ko'rsatkichlar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
        {[
          { label: "Harorat sensorlari", val: dht.length,  color: '#b45309', bg: '#fef3c7', icon: <Thermometer size={18} /> },
          { label: "O'rtacha harorat",   val: avgTemp != null ? `${avgTemp.toFixed(1)}°C` : '—', color: '#dc2626', bg: '#fee2e2', icon: <Thermometer size={18} /> },
          { label: "O'rtacha namlik",    val: avgHum  != null ? `${avgHum.toFixed(1)}%`  : '—', color: '#0891b2', bg: '#cffafe', icon: <Waves size={18} /> },
          { label: "Online sensorlar",   val: dht.filter(s => s.isOnline).length, color: '#16a34a', bg: '#dcfce7', icon: <Wifi size={18} /> },
        ].map(st => (
          <div key={st.label} style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 14, padding: '16px',
          }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: st.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10, color: st.color }}>
              {st.icon}
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: st.color }}>{st.val}</div>
            <div style={{ fontSize: 11.5, color: txtSub, marginTop: 2 }}>{st.label}</div>
          </div>
        ))}
      </div>

      {/* Bino bo'yicha harorat */}
      {bldgList.length > 0 && (
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, marginBottom: 14 }}>
            Binolar bo'yicha o'rtacha harorat
          </div>
          <div className="space-y-3">
            {bldgList.map(b => {
              // 15–35°C oralig'ida normalize qilamiz
              const pct = Math.min(100, Math.max(0, Math.round((b.avgTemp - 15) / 20 * 100)))
              const col = b.avgTemp > 28 ? '#dc2626' : b.avgTemp > 22 ? '#d97706' : '#0891b2'
              return (
                <div key={b.name}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: txtMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>
                      {b.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <span style={{ fontSize: 11, color: txtSub }}>{b.count} sensor</span>
                      <span style={{ fontSize: 13, fontWeight: 800, color: col }}>
                        {b.avgTemp.toFixed(1)}°C
                      </span>
                    </div>
                  </div>
                  <div style={{ height: 5, borderRadius: 5, background: dark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: col, borderRadius: 5, transition: 'width 0.5s' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Issiq / sovuq binolar */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, padding: 18 }}>
          <div className="flex items-center gap-2 mb-3">
            <XCircle size={15} style={{ color: '#dc2626' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>Issiq xonalar (&gt;28°C)</span>
          </div>
          {dht.filter(s => (s.latestTemp ?? 0) > 28).length === 0
            ? <p style={{ fontSize: 12, color: txtSub }}>Bunday sensor yo'q</p>
            : dht.filter(s => (s.latestTemp ?? 0) > 28).slice(0, 5).map(s => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: `1px solid ${border}` }}>
                <span style={{ fontSize: 12, color: txtSub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                  {s.serialNumber}{s.roomName ? ` · ${s.roomName}` : ''}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#dc2626', flexShrink: 0 }}>{s.latestTemp?.toFixed(1)}°C</span>
              </div>
            ))
          }
        </div>
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 16, padding: 18 }}>
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 size={15} style={{ color: '#0891b2' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>Sovuq xonalar (&lt;18°C)</span>
          </div>
          {dht.filter(s => (s.latestTemp ?? 99) < 18).length === 0
            ? <p style={{ fontSize: 12, color: txtSub }}>Bunday sensor yo'q</p>
            : dht.filter(s => (s.latestTemp ?? 99) < 18).slice(0, 5).map(s => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: `1px solid ${border}` }}>
                <span style={{ fontSize: 12, color: txtSub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                  {s.serialNumber}{s.roomName ? ` · ${s.roomName}` : ''}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#0891b2', flexShrink: 0 }}>{s.latestTemp?.toFixed(1)}°C</span>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
export default function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const type = params.get('type')
  const activeReport = REPORT_TYPES.find(r => r.key === type)

  return (
    <div className="p-6">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center gap-4 shadow-sm">
        {type && (
          <button
            onClick={() => setParams({}, { replace: true })}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 34, height: 34, borderRadius: 9, border: 'none', cursor: 'pointer',
              background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(30,58,95,0.06)',
              color: dark ? '#94a3b8' : '#64748b', flexShrink: 0,
            }}
          >
            <ArrowLeft size={16} />
          </button>
        )}
        <div className="p-2.5 rounded-xl" style={{ background: activeReport ? activeReport.bg : '#f0fdf4' }}>
          <BarChart3 size={22} style={{ color: activeReport ? activeReport.color : '#16a34a' }} strokeWidth={1.8} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            {activeReport ? activeReport.label : 'Hisobotlar'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {activeReport ? activeReport.desc : 'Tizim bo\'yicha to\'liq tahlil va statistika'}
          </p>
        </div>
      </div>

      {/* Report type cards (shown when no type selected) */}
      {!type && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
          {REPORT_TYPES.map(r => (
            <button
              key={r.key}
              onClick={() => setParams({ type: r.key }, { replace: true })}
              className="group bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 p-5 text-left cursor-pointer w-full"
              style={{ border: '1px solid rgba(255,255,255,0.7)' }}
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ background: r.bg }}>
                <r.Icon size={22} strokeWidth={1.8} style={{ color: r.color }} />
              </div>
              <div className="flex items-center justify-between mb-1">
                <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{r.label}</p>
                <ChevronRight size={15} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-left">{r.desc}</p>
            </button>
          ))}
        </div>
      )}

      {/* Report content */}
      {type === 'sensors'   && <SensorReport />}
      {type === 'alerts'    && <AlertsReport />}
      {type === 'buildings' && <BuildingsReport />}
      {type === 'energy'    && <EnergyReport />}

      {/* Default landing when no type */}
      {!type && <SensorReport />}
    </div>
  )
}
