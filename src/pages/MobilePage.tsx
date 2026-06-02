import { useState } from 'react'
import {
  Smartphone, Battery, Wifi, WifiOff, MapPin,
  User, Bell, RefreshCw, CheckCircle2, AlertTriangle,
  Signal, BatteryLow, BatteryMedium,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'

// ── Static demo data ─────────────────────────────────────────────────────────
const DEVICES = [
  { id: 1, nom: 'Karimov Alisher',    lavozim: 'Nazoratchi',     holat: 'online',  batareya: 84, signal: 4, joy: 'Navro\'z MFY',        oxirgi: '30 s oldin',    bildirishnoma: 3, app: '2.4.1' },
  { id: 2, nom: 'Rahimov Bobur',      lavozim: 'Inspektorat',    holat: 'online',  batareya: 61, signal: 3, joy: 'Markaziy park',        oxirgi: '2 d oldin',     bildirishnoma: 0, app: '2.4.1' },
  { id: 3, nom: 'Toshmatov Sardor',   lavozim: 'Xavfsizlik',     holat: 'offline', batareya: 12, signal: 0, joy: 'Oxirgi: Bozor',        oxirgi: '3 soat oldin',  bildirishnoma: 7, app: '2.3.8' },
  { id: 4, nom: 'Xolmatov Jasur',     lavozim: 'Nazoratchi',     holat: 'online',  batareya: 95, signal: 5, joy: 'Bobur tumani',         oxirgi: '1 d oldin',     bildirishnoma: 1, app: '2.4.1' },
  { id: 5, nom: 'Mirzayev Otabek',    lavozim: 'Muhandis',       holat: 'online',  batareya: 43, signal: 2, joy: "Temiryo'l st.",        oxirgi: '8 d oldin',     bildirishnoma: 0, app: '2.4.0' },
  { id: 6, nom: 'Umarov Dilshod',     lavozim: 'Inspektorat',    holat: 'offline', batareya: 5,  signal: 0, joy: 'Oxirgi: Markaziy',     oxirgi: '1 kun oldin',   bildirishnoma: 12, app: '2.3.5' },
  { id: 7, nom: 'Ergashev Nodir',     lavozim: 'Nazoratchi',     holat: 'online',  batareya: 77, signal: 4, joy: 'Bahor MFY',            oxirgi: '5 d oldin',     bildirishnoma: 2, app: '2.4.1' },
  { id: 8, nom: "Yunusov G'ayrat",    lavozim: 'Xavfsizlik',     holat: 'online',  batareya: 29, signal: 3, joy: 'Shahar darvozasi',     oxirgi: '15 d oldin',    bildirishnoma: 0, app: '2.4.1' },
]

const NOTIFICATIONS = [
  { vaqt: '14:45', foydalanuvchi: 'Karimov A.',  xabar: 'Yangi ogohlantirish: Zona-3', tur: 'alert' },
  { vaqt: '13:20', foydalanuvchi: 'Toshmatov S.', xabar: 'Batareya past (12%)',         tur: 'battery' },
  { vaqt: '12:55', foydalanuvchi: 'Umarov D.',    xabar: "Qurilma uzildi (1 kun oldin)",tur: 'offline' },
  { vaqt: '11:30', foydalanuvchi: 'Xolmatov J.',  xabar: "Ilova yangilandi: v2.4.1",    tur: 'update' },
  { vaqt: '10:15', foydalanuvchi: 'Mirzayev O.',  xabar: 'Yangi task tayinlandi',        tur: 'task' },
  { vaqt: '09:00', foydalanuvchi: 'Ergashev N.',  xabar: 'Kunlik hisobot yuborildi',     tur: 'report' },
]

// ── helpers ───────────────────────────────────────────────────────────────────
function batteryIcon(level: number) {
  if (level <= 20) return BatteryLow
  if (level <= 50) return BatteryMedium
  return Battery
}

function batteryColor(level: number) {
  if (level <= 20) return '#dc2626'
  if (level <= 50) return '#d97706'
  return '#16a34a'
}

function signalBars(signal: number) {
  return Array.from({ length: 5 }, (_, i) => (
    <div
      key={i}
      style={{
        width: 3,
        height: 4 + i * 2,
        borderRadius: 1,
        background: i < signal ? '#16a34a' : 'rgba(148,163,184,0.3)',
      }}
    />
  ))
}

function notifColor(tur: string) {
  if (tur === 'alert') return { bg: '#fee2e2', text: '#dc2626' }
  if (tur === 'battery') return { bg: '#fef3c7', text: '#d97706' }
  if (tur === 'offline') return { bg: '#f1f5f9', text: '#64748b' }
  if (tur === 'update') return { bg: '#f0fdf4', text: '#16a34a' }
  return { bg: '#eff6ff', text: '#1e40af' }
}

// ── DeviceRow ──────────────────────────────────────────────────────────────
function DeviceRow({ d, dark }: { d: typeof DEVICES[0]; dark: boolean }) {
  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const BatIcon = batteryIcon(d.batareya)
  const batCol = batteryColor(d.batareya)
  const online = d.holat === 'online'

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr auto auto auto auto',
      alignItems: 'center', gap: 12,
      padding: '10px 14px',
      borderRadius: 10,
      background: dark ? 'rgba(30,41,59,0.6)' : '#f8fafc',
      border: `1px solid ${dark ? 'rgba(100,140,200,0.08)' : '#f1f5f9'}`,
    }}>
      {/* User info */}
      <div className="flex items-center gap-3">
        <div style={{
          width: 34, height: 34, borderRadius: '50%',
          background: online
            ? (dark ? 'rgba(22,163,74,0.18)' : '#dcfce7')
            : (dark ? 'rgba(100,116,139,0.2)' : '#f1f5f9'),
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <User size={16} strokeWidth={1.8} style={{ color: online ? '#16a34a' : '#94a3b8' }} />
        </div>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>{d.nom}</div>
          <div style={{ fontSize: 11, color: textSecondary }}>{d.lavozim}</div>
        </div>
      </div>

      {/* Location */}
      <div className="flex items-center gap-1.5">
        <MapPin size={11} style={{ color: textSecondary, flexShrink: 0 }} />
        <span style={{ fontSize: 11, color: textSecondary, whiteSpace: 'nowrap' }}>{d.joy}</span>
      </div>

      {/* Battery */}
      <div className="flex items-center gap-1" title={`${d.batareya}%`}>
        <BatIcon size={14} strokeWidth={1.8} style={{ color: batCol }} />
        <span style={{ fontSize: 11.5, fontWeight: 600, color: batCol, minWidth: 28 }}>{d.batareya}%</span>
      </div>

      {/* Signal */}
      <div className="flex items-end gap-0.5" title={`Signal: ${d.signal}/5`}>
        {signalBars(d.signal)}
      </div>

      {/* Status + notifications */}
      <div className="flex items-center gap-2">
        {d.bildirishnoma > 0 && (
          <div style={{
            fontSize: 10, fontWeight: 700,
            background: '#fee2e2', color: '#dc2626',
            borderRadius: '50%', width: 18, height: 18,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {d.bildirishnoma}
          </div>
        )}
        <div style={{
          fontSize: 10, fontWeight: 700,
          background: online ? '#dcfce7' : '#f1f5f9',
          color: online ? '#16a34a' : '#94a3b8',
          padding: '2px 8px', borderRadius: 5,
        }}>
          {online ? 'FAOL' : 'OFFLINE'}
        </div>
      </div>
    </div>
  )
}

// ── Main component ──────────────────────────────────────────────────────────
export default function MobilePage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const [filter, setFilter] = useState<'all' | 'online' | 'offline' | 'warning'>('all')

  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const cardBg = dark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)'
  const border = dark ? 'rgba(100,140,200,0.15)' : 'rgba(255,255,255,0.7)'

  const totalOnline = DEVICES.filter(d => d.holat === 'online').length
  const totalOffline = DEVICES.filter(d => d.holat === 'offline').length
  const lowBattery = DEVICES.filter(d => d.batareya <= 20).length
  const totalNotifs = DEVICES.reduce((a, d) => a + d.bildirishnoma, 0)

  const filtered = DEVICES.filter(d => {
    if (filter === 'online') return d.holat === 'online'
    if (filter === 'offline') return d.holat === 'offline'
    if (filter === 'warning') return d.batareya <= 20 || d.bildirishnoma > 0
    return true
  })

  const STATS = [
    { label: 'Jami qurilmalar', value: DEVICES.length, icon: Smartphone, color: '#6d28d9', bg: dark ? 'rgba(109,40,217,0.15)' : '#ede9fe' },
    { label: 'Faol', value: totalOnline, icon: Wifi, color: '#16a34a', bg: dark ? 'rgba(22,163,74,0.15)' : '#dcfce7' },
    { label: 'Offline', value: totalOffline, icon: WifiOff, color: '#dc2626', bg: dark ? 'rgba(220,38,38,0.15)' : '#fee2e2' },
    { label: "Bildirishnomalar", value: totalNotifs, icon: Bell, color: '#d97706', bg: dark ? 'rgba(217,119,6,0.15)' : '#fef3c7' },
  ]

  return (
    <div className="p-6 space-y-4">
      {/* ── Header ── */}
      <div
        className="backdrop-blur-md rounded-2xl px-6 py-4 flex items-center justify-between shadow-sm"
        style={{ background: cardBg, border: `1px solid ${border}` }}
      >
        <div className="flex items-center gap-3">
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: dark ? 'rgba(109,40,217,0.18)' : '#ede9fe',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Smartphone size={22} strokeWidth={1.8} style={{ color: '#6d28d9' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: dark ? '#e2e8f0' : '#1e293b' }}>
              Mobil nazorat
            </h1>
            <p className="text-sm" style={{ color: textSecondary }}>
              Xodimlarning mobil qurilmalari va faoliyati
            </p>
          </div>
        </div>
        <button
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '7px 14px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: dark ? 'rgba(109,40,217,0.15)' : '#ede9fe',
            color: '#6d28d9', fontSize: 13, fontWeight: 600,
          }}
        >
          <RefreshCw size={14} />
          Yangilash
        </button>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS.map(s => (
          <div
            key={s.label}
            className="backdrop-blur-md rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div style={{ width: 40, height: 40, borderRadius: 11, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <s.icon size={19} strokeWidth={1.8} style={{ color: s.color }} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 11.5, color: textSecondary, marginTop: 2 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Warnings ── */}
      {lowBattery > 0 && (
        <div style={{
          background: dark ? 'rgba(220,38,38,0.1)' : '#fef2f2',
          border: `1px solid ${dark ? 'rgba(220,38,38,0.2)' : '#fecaca'}`,
          borderRadius: 12, padding: '12px 16px',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <AlertTriangle size={16} style={{ color: '#dc2626', flexShrink: 0 }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#dc2626' }}>
            {lowBattery} ta qurilmaning batareyasi kritik darajada past (≤20%)
          </span>
        </div>
      )}

      {/* ── Main content ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Device list */}
        <div
          className="lg:col-span-2 backdrop-blur-md rounded-2xl p-4 shadow-sm"
          style={{ background: cardBg, border: `1px solid ${border}` }}
        >
          <div className="flex items-center justify-between mb-4">
            <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
              Qurilmalar ro'yxati ({filtered.length})
            </span>
            <div className="flex gap-1">
              {([['all', 'Barchasi'], ['online', 'Faol'], ['offline', 'Offline'], ['warning', "Ogohlantirish"]] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  style={{
                    padding: '4px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                    fontSize: 11.5, fontWeight: filter === key ? 700 : 500,
                    background: filter === key
                      ? 'linear-gradient(135deg, #6d28d9, #7c3aed)'
                      : (dark ? 'rgba(100,140,200,0.1)' : 'rgba(30,58,95,0.07)'),
                    color: filter === key ? '#fff' : textSecondary,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Table header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto auto auto auto',
            gap: 12, padding: '6px 14px', marginBottom: 6,
          }}>
            {['Xodim', 'Joylashuv', 'Batareya', 'Signal', 'Holat'].map(h => (
              <span key={h} style={{ fontSize: 11, fontWeight: 600, color: textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {h}
              </span>
            ))}
          </div>

          <div className="space-y-2">
            {filtered.map(d => (
              <DeviceRow key={d.id} d={d} dark={dark} />
            ))}
            {filtered.length === 0 && (
              <div className="flex flex-col items-center py-12 gap-2">
                <Smartphone size={32} style={{ color: textSecondary, opacity: 0.35 }} />
                <span style={{ fontSize: 13, color: textSecondary }}>Qurilma topilmadi</span>
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Battery status summary */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Battery size={15} style={{ color: '#6d28d9' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                Batareya holati
              </span>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Kritik (≤20%)', count: DEVICES.filter(d => d.batareya <= 20).length, color: '#dc2626', bg: '#fee2e2' },
                { label: "O'rta (21-50%)", count: DEVICES.filter(d => d.batareya > 20 && d.batareya <= 50).length, color: '#d97706', bg: '#fef3c7' },
                { label: 'Yaxshi (>50%)', count: DEVICES.filter(d => d.batareya > 50).length, color: '#16a34a', bg: '#dcfce7' },
              ].map(({ label, count, color, bg }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: textSecondary, flex: 1 }}>{label}</span>
                  <span style={{
                    fontSize: 12, fontWeight: 700, color,
                    background: bg, padding: '1px 8px', borderRadius: 5,
                  }}>
                    {count} ta
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* App versions */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Signal size={15} style={{ color: '#6d28d9' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                Ilova versiyalari
              </span>
            </div>
            <div className="space-y-2">
              {(() => {
                const versions: Record<string, number> = {}
                DEVICES.forEach(d => { versions[d.app] = (versions[d.app] || 0) + 1 })
                return Object.entries(versions).sort((a, b) => b[0].localeCompare(a[0])).map(([ver, cnt]) => (
                  <div key={ver} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderRadius: 8, background: dark ? 'rgba(100,140,200,0.06)' : '#f8fafc' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>v{ver}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {ver === '2.4.1' && (
                        <span style={{ fontSize: 10, background: '#dcfce7', color: '#16a34a', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>so'nggi</span>
                      )}
                      <span style={{ fontSize: 12, color: textSecondary }}>{cnt} ta</span>
                    </div>
                  </div>
                ))
              })()}
            </div>
          </div>

          {/* Recent notifications */}
          <div
            className="backdrop-blur-md rounded-2xl p-4 shadow-sm"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Bell size={15} style={{ color: '#d97706' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: dark ? '#e2e8f0' : '#1e293b' }}>
                So'nggi bildirishnomalar
              </span>
            </div>
            <div className="space-y-2">
              {NOTIFICATIONS.map((n, i) => {
                const col = notifColor(n.tur)
                return (
                  <div key={i} style={{ padding: '8px 10px', borderRadius: 8, background: dark ? 'rgba(100,140,200,0.06)' : '#f8fafc', border: `1px solid ${dark ? 'rgba(100,140,200,0.08)' : '#f1f5f9'}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: dark ? '#e2e8f0' : '#1e293b' }}>{n.foydalanuvchi}</span>
                      <span style={{ fontSize: 10, color: textSecondary }}>{n.vaqt}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: col.text, flexShrink: 0 }} />
                      <span style={{ fontSize: 11.5, color: textSecondary }}>{n.xabar}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Footer status ── */}
      <div
        className="backdrop-blur-md rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm"
        style={{ background: cardBg, border: `1px solid ${border}` }}
      >
        <CheckCircle2 size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
        <div className="flex items-center gap-6 flex-wrap">
          {[
            { label: 'Faol xodimlar', value: `${totalOnline}/${DEVICES.length}`, color: '#16a34a' },
            { label: 'O\'rtacha batareya', value: `${Math.round(DEVICES.reduce((a, d) => a + d.batareya, 0) / DEVICES.length)}%`, color: dark ? '#94a3b8' : '#1e293b' },
            { label: 'Sinxronizatsiya', value: 'Har 30 daqiqada', color: '#6d28d9' },
            { label: "So'nggi yangilanish", value: '14:47', color: dark ? '#94a3b8' : '#64748b' },
          ].map(({ label, value, color }) => (
            <div key={label}>
              <span style={{ fontSize: 11, color: textSecondary }}>{label}: </span>
              <span style={{ fontSize: 12.5, fontWeight: 700, color }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
