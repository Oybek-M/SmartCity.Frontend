import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { usePermission } from '../hooks/usePermission'
import { useThemeStore } from '../store/theme'
import {
  Search, X, LayoutGrid,
  Thermometer, Droplets, Wind, Sprout, Waves, Wifi,
  Bell, AlertTriangle, Shield, BarChart3,
  TrendingUp, Cpu, Users, Archive, Settings, Map,
  Smartphone, FileText, Gauge, Zap, Home, Building2,
  DoorOpen, Eye, Phone, Flame, Heart, Trees, DollarSign,
  MessageSquare, Globe, PhoneCall, ShieldAlert, UserCheck,
  Briefcase, Trash2, BookOpen, Camera, Car, Lightbulb,
  Navigation, Siren, Stethoscope, Baby,
} from 'lucide-react'

// ── CSS for dark/night mode ModCard overrides ───────────────────────────────
const CSS = `
  html.dark .sc-modcard > div {
    background: rgba(30,41,59,0.88) !important;
    border-color: rgba(100,140,200,0.15) !important;
    box-shadow: 0 2px 12px rgba(0,0,0,0.25) !important;
  }
  html.dark .sc-modcard > div > div:nth-child(2) {
    color: #cbd5e1 !important;
  }
  html.night .sc-modcard > div {
    background: rgba(6,10,20,0.90) !important;
    border-color: rgba(80,120,180,0.14) !important;
    box-shadow: 0 2px 12px rgba(0,0,0,0.35) !important;
  }
  html.night .sc-modcard > div > div:nth-child(2) {
    color: #bae6fd !important;
  }
`

// ── Types ───────────────────────────────────────────────────────────────────
interface Module {
  key: string
  title: string
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>
  iconColor: string
  iconBg: string
  to: string
  comingSoon?: boolean
  adminOnly?: boolean
  category: string
}

// ── Categories ──────────────────────────────────────────────────────────────
const CATEGORIES = [
  { key: 'all',      label: 'Barchasi' },
  { key: 'infra',    label: 'Infratuzilma' },
  { key: 'sensor',   label: 'Sensorlar' },
  { key: 'iot',      label: 'IoT qurilmalar' },
  { key: 'security', label: 'Xavfsizlik' },
  { key: 'analytics',label: 'Tahlil' },
  { key: 'social',   label: 'Ijtimoiy' },
  { key: 'services', label: 'Xizmatlar' },
  { key: 'admin',    label: 'Boshqaruv' },
]

// ── Module definitions ───────────────────────────────────────────────────────
const MODULES: Module[] = [
  // ── Infratuzilma ──
  { key: 'orgs',       title: 'Tashkilotlar',        Icon: Building2,    iconColor: '#1e40af', iconBg: '#dbeafe', to: '/organizations', category: 'infra' },
  { key: 'buildings',  title: 'Binolar',              Icon: Home,         iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/buildings',      category: 'infra' },
  { key: 'rooms',      title: 'Xonalar',              Icon: DoorOpen,     iconColor: '#0891b2', iconBg: '#cffafe', to: '/rooms',          category: 'infra' },
  { key: 'geomap',     title: 'Viloyat xaritasi',     Icon: Map,          iconColor: '#0d9488', iconBg: '#ccfbf1', to: '/map',            category: 'infra' },
  // ── Sensor nazorat ──
  { key: 'temperature',title: 'Harorat nazorati',     Icon: Thermometer,  iconColor: '#b45309', iconBg: '#fef3c7', to: '/sensors?type=DHT22',          category: 'sensor' },
  { key: 'humidity',   title: 'Namlik nazorati',      Icon: Droplets,     iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/sensors?type=DHT22',          category: 'sensor' },
  { key: 'soil',       title: 'Tuproq namligi',       Icon: Sprout,       iconColor: '#15803d', iconBg: '#dcfce7', to: '/sensors?type=SoilMoisture',   category: 'sensor' },
  { key: 'water',      title: 'Suv harorati',         Icon: Waves,        iconColor: '#0f766e', iconBg: '#ccfbf1', to: '/sensors?type=WaterTemp',      category: 'sensor' },
  { key: 'gas',        title: 'Gaz nazorati',         Icon: Wind,         iconColor: '#7c3aed', iconBg: '#ede9fe', to: '/sensors?type=Gas',            category: 'sensor' },
  { key: 'heat',       title: 'Issiqlik nazorati',    Icon: Flame,        iconColor: '#dc2626', iconBg: '#fee2e2', to: '/issiqlik-nazorati',            category: 'sensor' },
  { key: 'crops',      title: "Ekinlar nazorati",     Icon: Sprout,       iconColor: '#16a34a', iconBg: '#dcfce7', to: '/',       comingSoon: true,    category: 'sensor' },
  { key: 'realtime',   title: 'Doimiy nazorat',       Icon: Eye,          iconColor: '#059669', iconBg: '#d1fae5', to: '/dashboard',                   category: 'sensor' },
  // ── IoT qurilmalar ──
  { key: 'sensors',    title: 'IoT Sensorlar',        Icon: Wifi,         iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/sensors', category: 'iot' },
  { key: 'esp32',      title: 'ESP32 Qurilmalar',     Icon: Zap,          iconColor: '#b45309', iconBg: '#fef3c7', to: '/sensors', category: 'iot' },
  { key: 'gauge',      title: 'Sensor holati',        Icon: Gauge,        iconColor: '#0f766e', iconBg: '#ccfbf1', to: '/sensors', category: 'iot' },
  { key: 'mobile',     title: 'Mobil nazorat',        Icon: Smartphone,   iconColor: '#6d28d9', iconBg: '#ede9fe', to: '/', comingSoon: true, category: 'iot' },
  // ── Xavfsizlik ──
  { key: 'alerts',     title: 'Ogohlantirishlar',     Icon: Bell,         iconColor: '#dc2626', iconBg: '#fee2e2', to: '/alerts',  category: 'security' },
  { key: 'critical',   title: 'Kritik holat',         Icon: AlertTriangle,iconColor: '#ea580c', iconBg: '#ffedd5', to: '/alerts',  category: 'security' },
  { key: 'security',   title: 'Kirish nazorati',      Icon: Shield,       iconColor: '#1d4ed8', iconBg: '#dbeafe', to: '/', comingSoon: true, category: 'security' },
  { key: 'patrol',     title: 'Xavfsizlik patruli',   Icon: ShieldAlert,  iconColor: '#991b1b', iconBg: '#fee2e2', to: '/', comingSoon: true, category: 'security' },
  { key: 'conflict',   title: 'Janjal ogohlantirish', Icon: Siren,        iconColor: '#dc2626', iconBg: '#fff1f2', to: '/', comingSoon: true, category: 'security' },
  { key: 'camera',     title: 'Kamera nazorati',      Icon: Camera,       iconColor: '#1e3a5f', iconBg: '#dbeafe', to: '/', comingSoon: true, category: 'security' },
  // ── Tahlil ──
  { key: 'stats',      title: 'Statistika markazi',   Icon: BarChart3,    iconColor: '#1e3a5f', iconBg: '#dbeafe', to: '/dashboard',      category: 'analytics' },
  { key: 'trend',      title: 'Trend tahlili',        Icon: TrendingUp,   iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/dashboard',      category: 'analytics' },
  { key: 'ai',         title: "Sun'iy intellekt",     Icon: Cpu,          iconColor: '#7c3aed', iconBg: '#f3e8ff', to: '/', comingSoon: true, category: 'analytics' },
  { key: 'economy',    title: 'Iqtisodiy tahlil',     Icon: DollarSign,   iconColor: '#0f766e', iconBg: '#ccfbf1', to: '/', comingSoon: true, category: 'analytics' },
  { key: 'invest',     title: 'Investitsiya markazi', Icon: TrendingUp,   iconColor: '#047857', iconBg: '#d1fae5', to: '/', comingSoon: true, category: 'analytics' },
  { key: 'traffic',    title: "Yo'l harakati",        Icon: Car,          iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/', comingSoon: true, category: 'analytics' },
  // ── Ijtimoiy ──
  { key: 'health',     title: "Sog'liq nazorati",     Icon: Stethoscope,  iconColor: '#059669', iconBg: '#d1fae5', to: '/', comingSoon: true, category: 'social' },
  { key: 'welfare',    title: 'Farovon hayot',        Icon: Heart,        iconColor: '#dc2626', iconBg: '#fee2e2', to: '/', comingSoon: true, category: 'social' },
  { key: 'youth',      title: 'Yoshlar nazorati',     Icon: UserCheck,    iconColor: '#6d28d9', iconBg: '#ede9fe', to: '/', comingSoon: true, category: 'social' },
  { key: 'narco',      title: 'Giyohvandlik nazorati',Icon: ShieldAlert,  iconColor: '#7c3aed', iconBg: '#f3e8ff', to: '/', comingSoon: true, category: 'social' },
  { key: 'ambulance',  title: 'Tez yordam 24',        Icon: Siren,        iconColor: '#dc2626', iconBg: '#fee2e2', to: '/', comingSoon: true, category: 'social' },
  { key: 'kids',       title: 'Uylar nazorati',       Icon: Baby,         iconColor: '#0891b2', iconBg: '#cffafe', to: '/uylar-nazorati',               category: 'social' },
  { key: 'greenery',   title: 'Obodonlashtirish',     Icon: Trees,        iconColor: '#15803d', iconBg: '#dcfce7', to: '/obodonlashtirish',             category: 'social' },
  { key: 'clean',      title: 'Toza hudud',           Icon: Trash2,       iconColor: '#0f766e', iconBg: '#ccfbf1', to: '/toza-hudud',                   category: 'social' },
  // ── Xizmatlar ──
  { key: 'callcenter', title: '24/7 murojaat',        Icon: Phone,        iconColor: '#1e3a5f', iconBg: '#dbeafe', to: '/', comingSoon: true, category: 'services' },
  { key: 'calllog',    title: "Qo'ng'iroq yozuvi",    Icon: PhoneCall,    iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/', comingSoon: true, category: 'services' },
  { key: 'advisor',    title: 'Aqlli maslahat',       Icon: MessageSquare,iconColor: '#7c3aed', iconBg: '#f3e8ff', to: '/', comingSoon: true, category: 'services' },
  { key: 'career',     title: 'Kasb tanlash',         Icon: Briefcase,    iconColor: '#0f766e', iconBg: '#ccfbf1', to: '/', comingSoon: true, category: 'services' },
  { key: 'mydistrict', title: 'Mening hududim',       Icon: Navigation,   iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/', comingSoon: true, category: 'services' },
  { key: 'andijon',    title: 'Andijon ostonasida',   Icon: Globe,        iconColor: '#1e40af', iconBg: '#dbeafe', to: '/', comingSoon: true, category: 'services' },
  { key: 'lighting',   title: 'Aqlli yoritish',       Icon: Lightbulb,    iconColor: '#b45309', iconBg: '#fef3c7', to: '/', comingSoon: true, category: 'services' },
  { key: 'knowledge',  title: 'Bilim markazi',        Icon: BookOpen,     iconColor: '#1d4ed8', iconBg: '#dbeafe', to: '/', comingSoon: true, category: 'services' },
  // ── Boshqaruv (admin) ──
  { key: 'users',      title: 'Foydalanuvchilar',     Icon: Users,        iconColor: '#1e3a5f', iconBg: '#dbeafe', to: '/users',        adminOnly: true, category: 'admin' },
  { key: 'archive',    title: 'Arxiv',                Icon: Archive,      iconColor: '#4b5563', iconBg: '#f3f4f6', to: '/archive',       adminOnly: true, category: 'admin' },
  { key: 'navsettings',title: 'Tizim sozlamalari',    Icon: Settings,     iconColor: '#374151', iconBg: '#f3f4f6', to: '/nav-settings',  adminOnly: true, category: 'admin' },
  { key: 'reports',    title: 'Hisobotlar',           Icon: FileText,     iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/reports',                        category: 'admin' },
]

// ── ModCard ──────────────────────────────────────────────────────────────────
function ModCard({ m }: { m: Module }) {
  const inner = (
    <div
      style={{
        background: 'rgba(255,255,255,0.88)',
        border: '1px solid rgba(255,255,255,0.7)',
        borderRadius: 16,
        padding: '22px 12px 18px',
        cursor: m.comingSoon ? 'default' : 'pointer',
        opacity: m.comingSoon ? 0.65 : 1,
        transition: 'transform 0.18s ease, box-shadow 0.18s ease',
        boxShadow: '0 2px 12px rgba(30,58,95,0.06)',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        textAlign: 'center', gap: 10, position: 'relative', overflow: 'hidden',
        backdropFilter: 'blur(12px)',
        height: '100%',
      }}
      onMouseEnter={e => {
        if (!m.comingSoon) {
          (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'
          ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 28px rgba(30,58,95,0.13)'
        }
      }}
      onMouseLeave={e => {
        ;(e.currentTarget as HTMLDivElement).style.transform = 'none'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 12px rgba(30,58,95,0.06)'
      }}
    >
      <div style={{
        width: 52, height: 52, borderRadius: 14,
        background: m.iconBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
        boxShadow: `0 4px 12px ${m.iconColor}22`,
      }}>
        <m.Icon size={24} strokeWidth={1.8} style={{ color: m.iconColor }} />
      </div>
      <div style={{
        fontSize: 12.5, fontWeight: 600, color: '#1e293b',
        lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden',
        textOverflow: 'ellipsis', maxWidth: '100%',
      }}>
        {m.title}
      </div>
      {m.comingSoon && (
        <div style={{
          position: 'absolute', top: 8, right: 8,
          fontSize: 8.5, fontWeight: 600, color: '#94a3b8',
          background: 'rgba(148,163,184,0.12)',
          borderRadius: 4, padding: '2px 6px',
          letterSpacing: '0.04em',
        }}>
          tez kunda
        </div>
      )}
    </div>
  )

  if (m.comingSoon) return <div className="sc-modcard" style={{ height: '100%' }}>{inner}</div>
  return (
    <Link to={m.to} style={{ textDecoration: 'none', display: 'block', height: '100%' }} className="sc-modcard">
      {inner}
    </Link>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
export default function ModulesPage() {
  const { isAdminUp } = usePermission()
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')

  const textSecondary = dark ? '#94a3b8' : '#64748b'

  const visibleModules = useMemo(() => {
    let list = MODULES.filter(m => !(m.adminOnly && !isAdminUp))

    if (activeCategory !== 'all') {
      list = list.filter(m => m.category === activeCategory)
    }

    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(m => m.title.toLowerCase().includes(q))
    }

    return list
  }, [isAdminUp, activeCategory, search])

  const totalVisible = MODULES.filter(m => !(m.adminOnly && !isAdminUp)).length
  const hasFilter = search !== '' || activeCategory !== 'all'

  return (
    <div className="p-6">
      <style>{CSS}</style>

      {/* ── Header ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div style={{
            width: 40, height: 40, borderRadius: 11,
            background: dark ? 'rgba(30,64,175,0.18)' : '#dbeafe',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <LayoutGrid size={20} strokeWidth={1.8} style={{ color: '#1e40af' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Modullar</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              {hasFilter
                ? `${visibleModules.length} / ${totalVisible} ta modul`
                : 'SmartCity tizimi modullari va xizmatlari'}
            </p>
          </div>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 7,
          padding: '7px 14px', borderRadius: 10,
          background: dark ? 'rgba(30,64,175,0.12)' : '#dbeafe',
          border: '1px solid rgba(30,64,175,0.2)',
        }}>
          <LayoutGrid size={15} style={{ color: '#1e40af' }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#1e40af' }}>
            {totalVisible} modul
          </span>
        </div>
      </div>

      {/* ── Search ── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Modul nomini qidirish..."
              className={`w-full pl-9 ${search ? 'pr-8' : 'pr-3'} bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30`}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={13} />
              </button>
            )}
          </div>
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setActiveCategory('all') }}
              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 transition-colors whitespace-nowrap"
            >
              <X size={12} /> Tozalash
            </button>
          )}
        </div>
      </div>

      {/* ── Category tabs ── */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            style={{
              padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer',
              fontSize: 12.5, fontWeight: activeCategory === cat.key ? 700 : 500,
              background: activeCategory === cat.key
                ? 'linear-gradient(135deg, #1e3a5f, #2d6a9f)'
                : (dark ? 'rgba(100,140,200,0.1)' : 'rgba(30,58,95,0.06)'),
              color: activeCategory === cat.key ? '#fff' : textSecondary,
              transition: 'all 0.15s',
              boxShadow: activeCategory === cat.key ? '0 2px 8px rgba(30,58,95,0.25)' : 'none',
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* ── Module grid ── */}
      {visibleModules.length === 0 ? (
        <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-sm flex flex-col items-center justify-center py-20 gap-3">
          <LayoutGrid size={36} style={{ color: textSecondary, opacity: 0.4 }} />
          <p style={{ fontSize: 14, color: textSecondary }}>Modul topilmadi</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
          gap: 10,
        }}>
          {visibleModules.map(m => (
            <ModCard key={m.key} m={m} />
          ))}
        </div>
      )}
    </div>
  )
}
