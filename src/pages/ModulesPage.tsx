import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { usePermission } from '../hooks/usePermission'
import { useAuthStore } from '../store/auth'
import { useThemeStore } from '../store/theme'
import { useModuleConfigStore, type CustomModule } from '../store/moduleConfig'
import {
  Search, X, LayoutGrid,
  Activity, Sprout, Eye, Wifi,
  Bell, TrendingUp, Cpu, Users, Archive, Settings, Map, MapPin,
  Smartphone, FileText, Building2,
  Phone, Heart, Trees, DollarSign,
  ShieldAlert, UserCheck, Trash2, BookOpen, Camera, Car, GraduationCap,
  Navigation, Siren, Stethoscope, HeartHandshake,
  SlidersHorizontal, EyeOff, Pencil, Plus, RotateCcw,
  Check, ChevronDown,
  Zap, Droplet, Flame, Server, Database, Globe, Shield, Home,
  Truck, Wrench, Factory, Battery, Sun, Thermometer, Gauge,
  Wallet, Package, Compass, Flag, Award, Clock, Calendar,
  MessageSquare, Mail, Video, Printer, Monitor, Cloud, Lock, Key,
  Landmark, Scale, ShoppingCart, Briefcase, Radio, HardDrive, Layers, QrCode,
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

// ── Icon registry (for picker) ───────────────────────────────────────────────
export const ICON_OPTIONS = [
  { key: 'Building2', Icon: Building2, label: 'Bino' },
  { key: 'Map', Icon: Map, label: 'Xarita' },
  { key: 'Activity', Icon: Activity, label: 'Aktivlik' },
  { key: 'Sprout', Icon: Sprout, label: "Ekin" },
  { key: 'Eye', Icon: Eye, label: "Ko'z" },
  { key: 'Wifi', Icon: Wifi, label: 'WiFi' },
  { key: 'Bell', Icon: Bell, label: 'Qo\'ngiroq' },
  { key: 'TrendingUp', Icon: TrendingUp, label: 'Tahlil' },
  { key: 'Cpu', Icon: Cpu, label: 'AI' },
  { key: 'Users', Icon: Users, label: 'Foydalanuvchi' },
  { key: 'Archive', Icon: Archive, label: 'Arxiv' },
  { key: 'Settings', Icon: Settings, label: 'Sozlamalar' },
  { key: 'Smartphone', Icon: Smartphone, label: 'Mobil' },
  { key: 'FileText', Icon: FileText, label: 'Hujjat' },
  { key: 'Phone', Icon: Phone, label: 'Telefon' },
  { key: 'Heart', Icon: Heart, label: 'Yurak' },
  { key: 'Trees', Icon: Trees, label: 'Daraxt' },
  { key: 'DollarSign', Icon: DollarSign, label: 'Moliya' },
  { key: 'ShieldAlert', Icon: ShieldAlert, label: 'Xavfsizlik' },
  { key: 'UserCheck', Icon: UserCheck, label: 'Yoshlar' },
  { key: 'Trash2', Icon: Trash2, label: 'Toza' },
  { key: 'BookOpen', Icon: BookOpen, label: 'Bilim' },
  { key: 'Camera', Icon: Camera, label: 'Kamera' },
  { key: 'Car', Icon: Car, label: "Yo'l" },
  { key: 'Navigation', Icon: Navigation, label: 'Hudud' },
  { key: 'Siren', Icon: Siren, label: 'Tez yordam' },
  { key: 'Stethoscope', Icon: Stethoscope, label: "Sog'liq" },
  { key: 'LayoutGrid', Icon: LayoutGrid, label: 'Grid' },
  { key: 'Zap', Icon: Zap, label: 'Elektr' },
  { key: 'Droplet', Icon: Droplet, label: 'Suv' },
  { key: 'Flame', Icon: Flame, label: 'Gaz' },
  { key: 'Server', Icon: Server, label: 'Server' },
  { key: 'Database', Icon: Database, label: 'Baza' },
  { key: 'Globe', Icon: Globe, label: 'Internet' },
  { key: 'Shield', Icon: Shield, label: 'Himoya' },
  { key: 'Home', Icon: Home, label: 'Uy' },
  { key: 'Truck', Icon: Truck, label: 'Transport' },
  { key: 'Wrench', Icon: Wrench, label: "Ta'mirlash" },
  { key: 'Factory', Icon: Factory, label: 'Zavod' },
  { key: 'Battery', Icon: Battery, label: 'Batareya' },
  { key: 'Sun', Icon: Sun, label: 'Quyosh' },
  { key: 'Thermometer', Icon: Thermometer, label: 'Harorat' },
  { key: 'Gauge', Icon: Gauge, label: "Ko'rsatkich" },
  { key: 'Wallet', Icon: Wallet, label: 'Byudjet' },
  { key: 'Package', Icon: Package, label: 'Paket' },
  { key: 'Compass', Icon: Compass, label: 'Kompas' },
  { key: 'Flag', Icon: Flag, label: 'Bayroq' },
  { key: 'Award', Icon: Award, label: 'Mukofot' },
  { key: 'Clock', Icon: Clock, label: 'Vaqt' },
  { key: 'Calendar', Icon: Calendar, label: 'Kalendar' },
  { key: 'MessageSquare', Icon: MessageSquare, label: 'Xabar' },
  { key: 'Mail', Icon: Mail, label: 'Pochta' },
  { key: 'Video', Icon: Video, label: 'Video' },
  { key: 'Printer', Icon: Printer, label: 'Printer' },
  { key: 'Monitor', Icon: Monitor, label: 'Monitor' },
  { key: 'Cloud', Icon: Cloud, label: 'Bulut' },
  { key: 'Lock', Icon: Lock, label: 'Qulf' },
  { key: 'Key', Icon: Key, label: 'Kalit' },
  { key: 'Landmark', Icon: Landmark, label: 'Hokimiyat' },
  { key: 'Scale', Icon: Scale, label: 'Adliya' },
  { key: 'ShoppingCart', Icon: ShoppingCart, label: 'Savdo' },
  { key: 'Briefcase', Icon: Briefcase, label: 'Ish' },
  { key: 'Radio', Icon: Radio, label: 'Aloqa' },
  { key: 'HardDrive', Icon: HardDrive, label: 'Xotira' },
  { key: 'Layers', Icon: Layers, label: 'Qatlamlar' },
  { key: 'QrCode', Icon: QrCode, label: 'QR kod' },
]

function getIcon(key: string) {
  return ICON_OPTIONS.find(o => o.key === key)?.Icon ?? LayoutGrid
}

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
  isCustom?: boolean
  groupKey?: string
}

// ── Categories ──────────────────────────────────────────────────────────────
const CATEGORIES = [
  { key: 'all',       label: 'Barchasi' },
  { key: 'infra',     label: 'Infratuzilma' },
  { key: 'sensor',    label: 'Sensorlar' },
  { key: 'iot',       label: 'IoT qurilmalar' },
  { key: 'security',  label: 'Xavfsizlik' },
  { key: 'analytics', label: 'Tahlil' },
  { key: 'social',    label: 'Ijtimoiy' },
  { key: 'services',  label: 'Xizmatlar' },
  { key: 'admin',     label: 'Boshqaruv' },
]

// ── Base module definitions ──────────────────────────────────────────────────
const BASE_MODULES: Module[] = [
  { key: 'infra',      title: 'Infratuzilma',         Icon: Building2,    iconColor: '#1e40af', iconBg: '#dbeafe', to: '/infratuzilma', category: 'infra',     groupKey: 'infrastructure' },
  { key: 'elektr',     title: 'Elektr tarmoqlari',    Icon: Zap,          iconColor: '#d97706', iconBg: '#fef3c7', to: '/', comingSoon: true, category: 'infra', groupKey: 'infrastructure' },
  { key: 'geomap',     title: 'Viloyat xaritasi',     Icon: Map,          iconColor: '#0d9488', iconBg: '#ccfbf1', to: '/map',          category: 'infra',     groupKey: 'hudud' },
  { key: 'atrof',      title: 'Atrof-muhit nazorati', Icon: Activity,     iconColor: '#0d9488', iconBg: '#ccfbf1', to: '/atrof-muhit',  category: 'sensor',    groupKey: 'monitoring' },
  { key: 'crops',      title: "Ekinlar nazorati",     Icon: Sprout,       iconColor: '#16a34a', iconBg: '#dcfce7', to: '/atrof-muhit?tab=ekinlar', category: 'sensor', groupKey: 'monitoring' },
  { key: 'realtime',   title: 'Doimiy nazorat',       Icon: Eye,          iconColor: '#059669', iconBg: '#d1fae5', to: '/dashboard',    category: 'sensor',    groupKey: 'monitoring' },
  { key: 'mobile',     title: 'Mobil nazorat',        Icon: Smartphone,   iconColor: '#6d28d9', iconBg: '#ede9fe', to: '/mobile',       category: 'iot',       groupKey: 'infrastructure' },
  { key: 'alerts',     title: 'Ogohlantirishlar',     Icon: Bell,         iconColor: '#dc2626', iconBg: '#fee2e2', to: '/alerts',       category: 'security',  groupKey: 'alerts' },
  { key: 'camera',     title: 'Kamera nazorati',      Icon: Camera,       iconColor: '#1e3a5f', iconBg: '#dbeafe', to: '/camera',       category: 'security',  groupKey: 'alerts' },
  { key: 'ai',         title: "Sun'iy intellekt",     Icon: Cpu,          iconColor: '#7c3aed', iconBg: '#f3e8ff', to: '/ai-assistant', comingSoon: false, category: 'analytics', groupKey: 'services' },
  { key: 'economy',    title: 'Iqtisodiy tahlil',     Icon: DollarSign,   iconColor: '#0f766e', iconBg: '#ccfbf1', to: '/', comingSoon: true, category: 'analytics', groupKey: 'reports' },
  { key: 'invest',     title: 'Investitsiya markazi', Icon: TrendingUp,   iconColor: '#047857', iconBg: '#d1fae5', to: '/', comingSoon: true, category: 'analytics', groupKey: 'reports' },
  { key: 'traffic',    title: "Yo'l harakati",        Icon: Car,          iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/yol-harakati', comingSoon: false, category: 'analytics', groupKey: 'services' },
  { key: 'health',     title: "Sog'liq nazorati",     Icon: Stethoscope,  iconColor: '#059669', iconBg: '#d1fae5', to: '/', comingSoon: true, category: 'social',    groupKey: 'services' },
  { key: 'welfare',    title: 'Farovon hayot',        Icon: Heart,        iconColor: '#dc2626', iconBg: '#fee2e2', to: '/', comingSoon: true, category: 'social',    groupKey: 'services' },
  { key: 'youth',      title: 'Yoshlar nazorati',     Icon: UserCheck,    iconColor: '#6d28d9', iconBg: '#ede9fe', to: '/', comingSoon: true, category: 'social',    groupKey: 'services' },
  { key: 'narco',      title: 'Giyohvandlik nazorati',Icon: ShieldAlert,  iconColor: '#7c3aed', iconBg: '#f3e8ff', to: '/', comingSoon: true, category: 'social',    groupKey: 'services' },
  { key: 'ambulance',  title: 'Tez yordam 24',        Icon: Siren,        iconColor: '#dc2626', iconBg: '#fee2e2', to: '/', comingSoon: true, category: 'social',    groupKey: 'services' },
  { key: 'greenery',   title: 'Obodonlashtirish',     Icon: Trees,        iconColor: '#15803d', iconBg: '#dcfce7', to: '/obodonlashtirish', category: 'social',  groupKey: 'hudud' },
  { key: 'clean',      title: 'Toza hudud',           Icon: Trash2,       iconColor: '#0f766e', iconBg: '#ccfbf1', to: '/toza-hudud',       category: 'social',  groupKey: 'hudud' },
  { key: 'callcenter', title: '24/7 murojaat',        Icon: Phone,        iconColor: '#1e3a5f', iconBg: '#dbeafe', to: '/murojaat', comingSoon: false, category: 'services', groupKey: 'services' },
  { key: 'noroziKayfiyat', title: 'Norozi kayfiyat', Icon: HeartHandshake, iconColor: '#dc2626', iconBg: '#fee2e2', to: '/norozi-kayfiyat', comingSoon: false, category: 'social', groupKey: 'services' },
  { key: 'mydistrict', title: 'Mening hududim',       Icon: Navigation,   iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/my-district',      category: 'services', groupKey: 'services' },
  { key: 'knowledge',  title: 'Bilim markazi',        Icon: BookOpen,     iconColor: '#1d4ed8', iconBg: '#dbeafe', to: '/bilim-markazi', comingSoon: false, category: 'services', groupKey: 'services' },
  { key: 'maktablarDavomat', title: 'Maktablar davomat', Icon: GraduationCap, iconColor: '#7c3aed', iconBg: '#ede9fe', to: '/maktablar-davomat', comingSoon: false, category: 'services', groupKey: 'services' },
  { key: 'users',      title: 'Foydalanuvchilar',     Icon: Users,        iconColor: '#1e3a5f', iconBg: '#dbeafe', to: '/users',        adminOnly: true, category: 'admin', groupKey: 'admin' },
  { key: 'archive',    title: 'Arxiv',                Icon: Archive,      iconColor: '#4b5563', iconBg: '#f3f4f6', to: '/archive',       adminOnly: true, category: 'admin', groupKey: 'admin' },
  { key: 'mfyboshqaruv', title: 'MFY boshqaruvi',     Icon: MapPin,       iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/mfy-boshqaruv', adminOnly: true, category: 'admin', groupKey: 'admin' },
  { key: 'navsettings',title: 'Tizim sozlamalari',    Icon: Settings,     iconColor: '#374151', iconBg: '#f3f4f6', to: '/nav-settings',  adminOnly: true, category: 'admin', groupKey: 'settings' },
  { key: 'reports',    title: 'Hisobotlar',           Icon: FileText,     iconColor: '#0369a1', iconBg: '#e0f2fe', to: '/reports',          category: 'admin',    groupKey: 'reports' },
]

// ── Icon color presets ───────────────────────────────────────────────────────
const COLOR_PRESETS = [
  { color: '#1e40af', bg: '#dbeafe' },
  { color: '#0d9488', bg: '#ccfbf1' },
  { color: '#16a34a', bg: '#dcfce7' },
  { color: '#dc2626', bg: '#fee2e2' },
  { color: '#7c3aed', bg: '#f3e8ff' },
  { color: '#0369a1', bg: '#e0f2fe' },
  { color: '#059669', bg: '#d1fae5' },
  { color: '#1e3a5f', bg: '#dbeafe' },
  { color: '#0f766e', bg: '#ccfbf1' },
  { color: '#374151', bg: '#f3f4f6' },
]

// ── ModCard ──────────────────────────────────────────────────────────────────
function ModCard({ m, onEdit, onToggleHide, onDelete, adminMode }: {
  m: Module
  onEdit?: () => void
  onToggleHide?: () => void
  onDelete?: () => void
  adminMode?: boolean
}) {
  const inner = (
    <div
      style={{
        background: 'rgba(255,255,255,0.88)',
        border: '1px solid rgba(255,255,255,0.7)',
        borderRadius: 16,
        padding: '22px 12px 18px',
        cursor: m.comingSoon && !adminMode ? 'default' : 'pointer',
        opacity: m.comingSoon && !adminMode ? 0.65 : 1,
        transition: 'transform 0.18s ease, box-shadow 0.18s ease',
        boxShadow: '0 2px 12px rgba(30,58,95,0.06)',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        textAlign: 'center', gap: 10, position: 'relative', overflow: 'hidden',
        backdropFilter: 'blur(12px)',
        height: '100%',
      }}
      onMouseEnter={e => {
        ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 28px rgba(30,58,95,0.13)'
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
      {m.comingSoon && !adminMode && (
        <div style={{
          position: 'absolute', top: 8, right: 8,
          fontSize: 8.5, fontWeight: 600, color: '#94a3b8',
          background: 'rgba(148,163,184,0.12)',
          borderRadius: 4, padding: '2px 6px', letterSpacing: '0.04em',
        }}>
          tez kunda
        </div>
      )}
      {/* Admin mode overlay */}
      {adminMode && (
        <div style={{
          position: 'absolute', top: 6, right: 6,
          display: 'flex', gap: 3,
        }}>
          {onEdit && (
            <button
              onClick={e => { e.preventDefault(); e.stopPropagation(); onEdit() }}
              style={{ background: 'rgba(30,64,175,0.9)', border: 'none', borderRadius: 5, padding: '3px 5px', cursor: 'pointer' }}>
              <Pencil size={10} style={{ color: '#fff' }} />
            </button>
          )}
          {onToggleHide && (
            <button
              onClick={e => { e.preventDefault(); e.stopPropagation(); onToggleHide() }}
              style={{ background: 'rgba(100,116,139,0.9)', border: 'none', borderRadius: 5, padding: '3px 5px', cursor: 'pointer' }}>
              <EyeOff size={10} style={{ color: '#fff' }} />
            </button>
          )}
          {onDelete && m.isCustom && (
            <button
              onClick={e => { e.preventDefault(); e.stopPropagation(); onDelete() }}
              style={{ background: 'rgba(220,38,38,0.9)', border: 'none', borderRadius: 5, padding: '3px 5px', cursor: 'pointer' }}>
              <Trash2 size={10} style={{ color: '#fff' }} />
            </button>
          )}
        </div>
      )}
    </div>
  )

  if (adminMode || m.comingSoon) {
    return <div className="sc-modcard" style={{ height: '100%' }}>{inner}</div>
  }
  return (
    <Link to={m.to} style={{ textDecoration: 'none', display: 'block', height: '100%' }} className="sc-modcard">
      {inner}
    </Link>
  )
}

// ── Empty form ───────────────────────────────────────────────────────────────
const emptyCustom: Omit<CustomModule, 'key'> = {
  title: '',
  iconKey: 'LayoutGrid',
  iconColor: '#1e40af',
  iconBg: '#dbeafe',
  to: '/',
  comingSoon: false,
  adminOnly: false,
  category: 'services',
}

// ── Reusable field ──────────────────────────────────────────────────────────
// DIQQAT: bu komponent ModulesPage tashqarisida bo'lishi SHART — aks holda
// har bir tugma bosilganda (state o'zgarishida) React uni yangi komponent deb
// hisoblab, <input>ni qayta yaratadi va fokus yo'qoladi (bitta harfdan keyin
// input "unfocus" bo'lib qolgan bug shundan edi).
function MField({ label, value, onChange, placeholder, type = 'text' }: {
  label: string; value: string
  onChange: (v: string) => void
  placeholder?: string; type?: string
}) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} type={type}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-400" />
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
export default function ModulesPage() {
  const { isAdminUp } = usePermission()
  const { user } = useAuthStore()
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const cfg = useModuleConfigStore()

  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [adminMode, setAdminMode] = useState(false)

  // Manage panel state
  const [showManage, setShowManage] = useState(false)
  const [editTarget, setEditTarget] = useState<Module | null>(null)
  const [editForm, setEditForm] = useState<typeof emptyCustom>({ ...emptyCustom })
  const [addForm, setAddForm] = useState<typeof emptyCustom>({ ...emptyCustom })
  const [showAdd, setShowAdd] = useState(false)
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [showAddIconPicker, setShowAddIconPicker] = useState(false)

  const textSecondary = dark ? '#94a3b8' : '#64748b'

  // ── Merge base + custom modules with overrides ──
  const allModules: Module[] = useMemo(() => {
    const base = BASE_MODULES.map(m => ({
      ...m,
      title: cfg.titleOverrides[m.key] ?? m.title,
      comingSoon: cfg.comingSoonOverrides[m.key] !== undefined ? cfg.comingSoonOverrides[m.key] : m.comingSoon,
    }))
    const custom: Module[] = cfg.customModules.map(cm => ({
      key: cm.key,
      title: cm.title,
      Icon: getIcon(cm.iconKey),
      iconColor: cm.iconColor,
      iconBg: cm.iconBg,
      to: cm.to,
      comingSoon: cm.comingSoon,
      adminOnly: cm.adminOnly,
      category: cm.category,
      isCustom: true,
    }))
    return [...base, ...custom]
  }, [cfg.titleOverrides, cfg.comingSoonOverrides, cfg.customModules])

  const visibleModules = useMemo(() => {
    const userModules = user?.modules ?? []
    const hasModuleRestriction = !isAdminUp && userModules.length > 0

    let list = allModules.filter(m => {
      if (m.adminOnly && !isAdminUp) return false
      if (!adminMode && cfg.hidden[m.key]) return false
      if (hasModuleRestriction && m.groupKey && !userModules.includes(m.groupKey)) return false
      return true
    })

    if (activeCategory !== 'all') {
      list = list.filter(m => m.category === activeCategory)
    }

    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(m => m.title.toLowerCase().includes(q))
    }

    return list
  }, [allModules, isAdminUp, adminMode, cfg.hidden, activeCategory, search, user])

  const totalVisible = allModules.filter(m => !(m.adminOnly && !isAdminUp) && !cfg.hidden[m.key]).length
  const hasFilter = search !== '' || activeCategory !== 'all'

  function startEdit(m: Module) {
    setEditTarget(m)
    setEditForm({
      title: m.title,
      iconKey: ICON_OPTIONS.find(o => o.Icon === m.Icon)?.key ?? 'LayoutGrid',
      iconColor: m.iconColor,
      iconBg: m.iconBg,
      to: m.to,
      comingSoon: m.comingSoon ?? false,
      adminOnly: m.adminOnly ?? false,
      category: m.category,
    })
    setShowManage(true)
    setShowAdd(false)
  }

  function saveEdit() {
    if (!editTarget) return
    if (editTarget.isCustom) {
      cfg.updateCustomModule(editTarget.key, {
        title: editForm.title, iconKey: editForm.iconKey,
        iconColor: editForm.iconColor, iconBg: editForm.iconBg,
        to: editForm.to, comingSoon: editForm.comingSoon, category: editForm.category,
      })
    } else {
      if (editForm.title !== editTarget.title) cfg.setTitleOverride(editTarget.key, editForm.title)
      cfg.setComingSoonOverride(editTarget.key, editForm.comingSoon)
    }
    setEditTarget(null)
  }

  function saveAdd() {
    const key = `custom_${Date.now()}`
    cfg.addCustomModule({ ...addForm, key })
    setAddForm({ ...emptyCustom })
    setShowAdd(false)
  }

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
        <div className="flex items-center gap-2">
          {isAdminUp && (
            <>
              <button
                onClick={() => { setAdminMode(!adminMode); setShowManage(!adminMode ? false : showManage) }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-all ${
                  adminMode
                    ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-700/40'
                    : 'bg-slate-50 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600/50'
                }`}
              >
                <SlidersHorizontal size={13} />
                {adminMode ? 'Tahrir rejimi' : 'Boshqarish'}
              </button>
              {adminMode && (
                <button
                  onClick={() => { setShowManage(!showManage); setShowAdd(false); setEditTarget(null) }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-700/40"
                >
                  <Settings size={13} /> Panel
                </button>
              )}
            </>
          )}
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
      </div>

      {/* ── Admin banner ── */}
      {adminMode && (
        <div className="flex items-center gap-3 mb-3 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40">
          <SlidersHorizontal size={14} className="text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-300 flex-1">
            Tahrir rejimi faol. Har bir modulning ustiga sichqoncha olib boring — tahrirlovchi tugmalar ko'rinadi.
          </p>
          <button onClick={() => { setAdminMode(false); setShowManage(false) }}
            className="text-xs text-amber-600 dark:text-amber-400 hover:underline">
            Yopish
          </button>
        </div>
      )}

      {/* ── Main layout ── */}
      <div className={`flex gap-3 ${showManage ? '' : ''}`}>

        {/* Left column: search + grid */}
        <div className="flex-1 min-w-0">
          {/* Search */}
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
                  <button onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X size={13} />
                  </button>
                )}
              </div>
              {hasFilter && (
                <button onClick={() => { setSearch(''); setActiveCategory('all') }}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 whitespace-nowrap">
                  <X size={12} /> Tozalash
                </button>
              )}
            </div>
          </div>

          {/* Category tabs */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {CATEGORIES.map(cat => (
              <button key={cat.key} onClick={() => setActiveCategory(cat.key)}
                style={{
                  padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer',
                  fontSize: 12.5, fontWeight: activeCategory === cat.key ? 700 : 500,
                  background: activeCategory === cat.key
                    ? 'linear-gradient(135deg, #1e3a5f, #2d6a9f)'
                    : (dark ? 'rgba(100,140,200,0.1)' : 'rgba(30,58,95,0.06)'),
                  color: activeCategory === cat.key ? '#fff' : textSecondary,
                  transition: 'all 0.15s',
                  boxShadow: activeCategory === cat.key ? '0 2px 8px rgba(30,58,95,0.25)' : 'none',
                }}>
                {cat.label}
              </button>
            ))}
          </div>

          {/* Module grid */}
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
                <div key={m.key} style={{ position: 'relative', opacity: adminMode && cfg.hidden[m.key] ? 0.4 : 1 }}>
                  <ModCard
                    m={m}
                    adminMode={adminMode}
                    onEdit={() => startEdit(m)}
                    onToggleHide={() => cfg.setHidden(m.key, !cfg.hidden[m.key])}
                    onDelete={() => cfg.removeCustomModule(m.key)}
                  />
                  {adminMode && cfg.hidden[m.key] && (
                    <div style={{
                      position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      borderRadius: 16, background: 'rgba(0,0,0,0.08)', pointerEvents: 'none',
                    }}>
                      <EyeOff size={16} style={{ color: '#94a3b8' }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Right panel: Manage ── */}
        {showManage && adminMode && (
          <div className={`w-80 flex-shrink-0 flex flex-col gap-3 ${dark ? 'bg-slate-800/90' : 'bg-white/90'} backdrop-blur-md border ${dark ? 'border-slate-700/50' : 'border-white/70'} rounded-2xl shadow-lg p-4`}
            style={{ maxHeight: 'calc(100vh - 180px)', overflowY: 'auto' }}>

            <div className="flex items-center justify-between flex-shrink-0">
              <h2 className={`text-sm font-bold ${dark ? 'text-slate-100' : 'text-slate-800'}`}>
                Modullarni boshqarish
              </h2>
              <div className="flex gap-2">
                <button onClick={() => { if (confirm("Barcha o'zgartirishlarni bekor qilasizmi?")) cfg.reset() }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors" title="Asl holatga qaytarish">
                  <RotateCcw size={13} />
                </button>
                <button onClick={() => setShowManage(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Add new module */}
            <button onClick={() => { setShowAdd(!showAdd); setEditTarget(null) }}
              className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium rounded-xl text-white"
              style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)' }}>
              <Plus size={13} /> Yangi modul qo'shish
              <ChevronDown size={11} style={{ marginLeft: 'auto', transform: showAdd ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {showAdd && (
              <div className={`rounded-xl border p-3 flex flex-col gap-2.5 ${dark ? 'bg-slate-700/50 border-slate-600/50' : 'bg-slate-50 border-slate-200'}`}>
                <MField label="Nomi *" value={addForm.title} onChange={v => setAddForm(p => ({ ...p, title: v }))} placeholder="Modul nomi" />
                <MField label="URL yo'li *" value={addForm.to} onChange={v => setAddForm(p => ({ ...p, to: v }))} placeholder="/my-page" />

                {/* Icon picker */}
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Ikonka</label>
                  <button onClick={() => setShowAddIconPicker(!showAddIconPicker)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-slate-700'}`}>
                    {(() => { const I = getIcon(addForm.iconKey); return <I size={14} style={{ color: addForm.iconColor }} /> })()}
                    {ICON_OPTIONS.find(o => o.key === addForm.iconKey)?.label ?? addForm.iconKey}
                    <ChevronDown size={11} style={{ marginLeft: 'auto' }} />
                  </button>
                  {showAddIconPicker && (
                    <div className={`mt-1 grid grid-cols-6 gap-1 p-2 rounded-xl border ${dark ? 'bg-slate-700 border-slate-600' : 'bg-white border-gray-200'}`}>
                      {ICON_OPTIONS.map(({ key, Icon: Ic, label }) => (
                        <button key={key} title={label}
                          onClick={() => { setAddForm(p => ({ ...p, iconKey: key })); setShowAddIconPicker(false) }}
                          className={`p-1.5 rounded-lg flex items-center justify-center hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors ${addForm.iconKey === key ? 'bg-blue-100 dark:bg-blue-900/30' : ''}`}>
                          <Ic size={14} style={{ color: addForm.iconColor }} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Color presets */}
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Rang</label>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PRESETS.map(({ color, bg }) => (
                      <button key={color}
                        onClick={() => setAddForm(p => ({ ...p, iconColor: color, iconBg: bg }))}
                        className="w-6 h-6 rounded-full border-2 transition-all"
                        style={{ background: color, borderColor: addForm.iconColor === color ? '#1e40af' : 'transparent' }}
                      />
                    ))}
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Kategoriya</label>
                  <select value={addForm.category} onChange={e => setAddForm(p => ({ ...p, category: e.target.value }))}
                    className={`w-full rounded-lg border px-3 py-1.5 text-xs ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-slate-700'} focus:outline-none`}>
                    {CATEGORIES.filter(c => c.key !== 'all').map(c => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                </div>

                {/* Flags */}
                <div className="flex gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={addForm.comingSoon}
                      onChange={e => setAddForm(p => ({ ...p, comingSoon: e.target.checked }))}
                      className="rounded" />
                    Tez kunda
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={addForm.adminOnly}
                      onChange={e => setAddForm(p => ({ ...p, adminOnly: e.target.checked }))}
                      className="rounded" />
                    Admin only
                  </label>
                </div>

                <button onClick={saveAdd} disabled={!addForm.title}
                  className="w-full py-1.5 text-xs text-white font-medium rounded-lg disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)' }}>
                  <Plus size={11} style={{ display: 'inline', marginRight: 4 }} /> Qo'shish
                </button>
              </div>
            )}

            {/* Edit target */}
            {editTarget && (
              <div className={`rounded-xl border p-3 flex flex-col gap-2.5 ${dark ? 'bg-blue-900/20 border-blue-700/40' : 'bg-blue-50 border-blue-200'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                    Tahrirlash: {editTarget.title}
                  </span>
                  <button onClick={() => setEditTarget(null)} className="text-slate-400 hover:text-slate-600">
                    <X size={12} />
                  </button>
                </div>

                <MField label="Nomi" value={editForm.title} onChange={v => setEditForm(p => ({ ...p, title: v }))} />

                {editTarget.isCustom && (
                  <>
                    <MField label="URL yo'li" value={editForm.to} onChange={v => setEditForm(p => ({ ...p, to: v }))} placeholder="/my-page" />

                    {/* Icon picker for edit */}
                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Ikonka</label>
                      <button onClick={() => setShowIconPicker(!showIconPicker)}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-slate-700'}`}>
                        {(() => { const I = getIcon(editForm.iconKey); return <I size={14} style={{ color: editForm.iconColor }} /> })()}
                        {ICON_OPTIONS.find(o => o.key === editForm.iconKey)?.label ?? editForm.iconKey}
                        <ChevronDown size={11} style={{ marginLeft: 'auto' }} />
                      </button>
                      {showIconPicker && (
                        <div className={`mt-1 grid grid-cols-6 gap-1 p-2 rounded-xl border ${dark ? 'bg-slate-700 border-slate-600' : 'bg-white border-gray-200'}`}>
                          {ICON_OPTIONS.map(({ key, Icon: Ic, label }) => (
                            <button key={key} title={label}
                              onClick={() => { setEditForm(p => ({ ...p, iconKey: key })); setShowIconPicker(false) }}
                              className={`p-1.5 rounded-lg flex items-center justify-center hover:bg-blue-50 dark:hover:bg-blue-900/20 ${editForm.iconKey === key ? 'bg-blue-100 dark:bg-blue-900/30' : ''}`}>
                              <Ic size={14} style={{ color: editForm.iconColor }} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Color presets edit */}
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_PRESETS.map(({ color, bg }) => (
                        <button key={color}
                          onClick={() => setEditForm(p => ({ ...p, iconColor: color, iconBg: bg }))}
                          className="w-5 h-5 rounded-full border-2 transition-all"
                          style={{ background: color, borderColor: editForm.iconColor === color ? '#1e40af' : 'transparent' }}
                        />
                      ))}
                    </div>

                    {/* Category edit */}
                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Kategoriya</label>
                      <select value={editForm.category} onChange={e => setEditForm(p => ({ ...p, category: e.target.value }))}
                        className={`w-full rounded-lg border px-3 py-1.5 text-xs ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-slate-700'} focus:outline-none`}>
                        {CATEGORIES.filter(c => c.key !== 'all').map(c => (
                          <option key={c.key} value={c.key}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={editForm.comingSoon}
                    onChange={e => setEditForm(p => ({ ...p, comingSoon: e.target.checked }))}
                    className="rounded" />
                  "Tez kunda" belgisi
                </label>

                <button onClick={saveEdit}
                  className="w-full py-1.5 text-xs text-white font-medium rounded-lg"
                  style={{ background: 'linear-gradient(135deg, #059669, #047857)' }}>
                  <Check size={11} style={{ display: 'inline', marginRight: 4 }} /> Saqlash
                </button>
              </div>
            )}

            {/* Module list with hide/show toggles */}
            <div className="flex-shrink-0">
              <p className={`text-xs font-semibold mb-2 ${dark ? 'text-slate-400' : 'text-slate-500'}`} style={{ letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: 10 }}>
                Ko'rinish boshqaruvi
              </p>
              <div className="flex flex-col gap-1">
                {allModules
                  .filter(m => !(m.adminOnly && !isAdminUp))
                  .map(m => {
                    const isHidden = cfg.hidden[m.key] ?? false
                    return (
                      <div key={m.key} className={`flex items-center gap-2 px-2.5 py-2 rounded-xl transition-colors ${dark ? 'hover:bg-slate-700/50' : 'hover:bg-slate-50'} ${isHidden ? 'opacity-50' : ''}`}>
                        <div className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
                          style={{ background: m.iconBg }}>
                          <m.Icon size={11} style={{ color: m.iconColor }} />
                        </div>
                        <span className={`text-xs flex-1 truncate ${dark ? 'text-slate-300' : 'text-slate-700'}`}>{m.title}</span>
                        {m.isCustom && (
                          <span className="text-xs px-1 py-0.5 rounded" style={{ background: '#dbeafe', color: '#1e40af', fontSize: 8 }}>yangi</span>
                        )}
                        <div className="flex gap-1 flex-shrink-0">
                          <button onClick={() => startEdit(m)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Tahrirlash">
                            <Pencil size={10} />
                          </button>
                          <button onClick={() => cfg.setHidden(m.key, !isHidden)}
                            className={`p-1 rounded transition-colors ${isHidden ? 'text-slate-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600/30'}`}
                            title={isHidden ? "Ko'rsatish" : 'Yashirish'}>
                            {isHidden ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                          {m.isCustom && (
                            <button onClick={() => cfg.removeCustomModule(m.key)}
                              className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="O'chirish">
                              <Trash2 size={10} />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
              </div>
            </div>

            {/* Category breakdown */}
            <div className="flex-shrink-0 mt-1 pt-3 border-t border-slate-200 dark:border-slate-700/50">
              <p className={`text-xs font-semibold mb-2 ${dark ? 'text-slate-400' : 'text-slate-500'}`} style={{ letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: 10 }}>
                Kategoriyalar
              </p>
              {CATEGORIES.filter(c => c.key !== 'all').map(cat => {
                const count = allModules.filter(m => m.category === cat.key && !(m.adminOnly && !isAdminUp)).length
                const hiddenCount = allModules.filter(m => m.category === cat.key && !(m.adminOnly && !isAdminUp) && cfg.hidden[m.key]).length
                if (count === 0) return null
                return (
                  <div key={cat.key} className="flex items-center justify-between py-1">
                    <span className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{cat.label}</span>
                    <span className={`text-xs font-medium ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {count - hiddenCount}/{count}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
