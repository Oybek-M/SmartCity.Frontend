import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef, useCallback } from 'react'
import { Toaster } from 'sonner'
import { useAuthStore } from '../store/auth'
import { useNavConfigStore } from '../store/navConfig'
import { useThemeStore } from '../store/theme'
import type { Theme } from '../store/theme'
import { useLangStore } from '../store/lang'
import type { Lang } from '../store/lang'
import i18n from '../i18n'
import { useJwtExpiry } from '../hooks/useJwtExpiry'
import { usePermission } from '../hooks/usePermission'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { DashboardStats } from '../types'
import {
  Activity, Bell, Settings, Building2, Wifi,
  LogOut, User, Users, Archive, DoorOpen,
  Sun, Moon, CloudMoon, ChevronRight, ChevronDown,
  LayoutDashboard, Globe, BarChart3, SlidersHorizontal, LayoutGrid,
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────
interface SideItem {
  label: string
  to: string
  end?: boolean
  navKey?: string
}

interface SideGroup {
  key: string
  label: string
  Icon: React.ComponentType<{ size?: number; className?: string }>
  items: SideItem[]
  adminOnly?: boolean
}

// ── Sidebar guruhlari ────────────────────────────────────────────────────
const SIDE_GROUPS: SideGroup[] = [
  {
    key: 'monitoring', label: 'Monitoring', Icon: Activity,
    items: [
      { label: 'Dashboard',  to: '/dashboard', end: true, navKey: 'dashboard' },
      { label: 'Modullar',   to: '/modules',              navKey: 'modules' },
    ],
  },
  {
    key: 'infrastructure', label: 'Infratuzilma', Icon: Building2,
    items: [
      { label: 'Tashkilotlar', to: '/organizations', navKey: 'organizations' },
      { label: 'Binolar',      to: '/buildings',     navKey: 'buildings' },
      { label: 'Xonalar',      to: '/rooms',          navKey: 'rooms' },
    ],
  },
  {
    key: 'hudud', label: 'Hududlar', Icon: Globe,
    items: [
      { label: 'Viloyat xaritasi',     to: '/map',                     navKey: 'map' },
      { label: 'Tashkilot joylashuvi', to: '/map?view=organizations',  navKey: 'map' },
      { label: 'Bino joylashuvi',      to: '/map?view=buildings',      navKey: 'map' },
      { label: 'Sensor joylashuvi',    to: '/map?view=sensors',        navKey: 'map' },
    ],
  },
  {
    key: 'sensors', label: 'Sensorlar', Icon: Wifi,
    items: [
      { label: 'Barcha sensorlar', to: '/sensors',                   navKey: 'sensors' },
      { label: 'Harorat / Namlik', to: '/sensors?type=DHT22',        navKey: 'sensors' },
      { label: 'Tuproq namligi',   to: '/sensors?type=SoilMoisture', navKey: 'sensors' },
      { label: 'Suv harorati',     to: '/sensors?type=WaterTemp',    navKey: 'sensors' },
      { label: 'Gaz nazorati',     to: '/sensors?type=Gas',          navKey: 'sensors' },
    ],
  },
  {
    key: 'alerts', label: 'Ogohlantirishlar', Icon: Bell,
    items: [{ label: 'Faol signallar', to: '/alerts', navKey: 'alerts' }],
  },
  {
    key: 'services', label: 'Xizmatlar', Icon: LayoutGrid,
    items: [
      { label: '24/7 Murojaat',        to: '/murojaat',      navKey: 'murojaat' },
      { label: "Yo'l harakati",         to: '/yol-harakati',  navKey: 'yol-harakati' },
      { label: 'Xodimlar',              to: '/employees',     navKey: 'employees' },
      { label: "Sun'iy intellekt",      to: '/ai-assistant',  navKey: 'ai-assistant' },
      { label: 'Mening hududim',        to: '/my-district',   navKey: 'my-district' },
    ],
  },
  {
    key: 'reports', label: 'Hisobotlar', Icon: BarChart3,
    items: [
      { label: 'Umumiy hisobot',    to: '/reports',                navKey: 'reports' },
      { label: 'Sensor hisoboti',   to: '/reports?type=sensors',   navKey: 'reports' },
      { label: 'Binolar hisoboti',  to: '/reports?type=buildings', navKey: 'reports' },
      { label: 'Ogohlantirishlar',  to: '/reports?type=alerts',    navKey: 'reports' },
      { label: 'Energiya sarfi',    to: '/reports?type=energy',    navKey: 'reports' },
    ],
  },
  {
    key: 'admin', label: 'Boshqaruv', Icon: Settings, adminOnly: true,
    items: [
      { label: 'Foydalanuvchilar', to: '/users',   navKey: 'users' },
      { label: 'Arxiv',            to: '/archive', navKey: 'archive' },
    ],
  },
  {
    key: 'settings', label: 'Sozlamalar', Icon: SlidersHorizontal, adminOnly: true,
    items: [
      { label: 'Nav sozlamalari',    to: '/nav-settings',          navKey: 'nav-settings' },
      { label: 'Mahalla',            to: '/settings/mahalla',       navKey: 'settings-mahalla' },
      { label: 'Lavozimlar',         to: '/settings/lavozimlar',    navKey: 'settings-lavozimlar' },
      { label: "Ko'chalar",          to: '/settings/streets',       navKey: 'settings-streets' },
      { label: 'Yo\'l qoplamalari',  to: '/settings/road-types',   navKey: 'settings-road-types' },
      { label: 'Telegram bot',       to: '/settings/telegram',      navKey: 'settings-telegram' },
      { label: 'Wialon GPS',         to: '/settings/wialon',        navKey: 'settings-wialon' },
      { label: 'Hudud toifalari',    to: '/settings/categories',    navKey: 'settings-categories' },
      { label: "O'zgarishlar tarixi", to: '/settings/history',      navKey: 'settings-history' },
      { label: "Ma'lumotlar hajmi",  to: '/settings/storage',       navKey: 'settings-storage' },
    ],
  },
]

// ── CSS ──────────────────────────────────────────────────────────────────
const LAYOUT_CSS = `
  .sc-root {
    min-height: 100vh;
    background: linear-gradient(160deg, #e8f0fe 0%, #dae8fb 35%, #cce0f9 70%, #bcd5f6 100%);
    font-family: 'Inter', system-ui, sans-serif;
  }
  html:not(.night).dark .sc-root {
    background: linear-gradient(160deg, #080e1c 0%, #0b1525 35%, #0c1d33 70%, #091423 100%);
  }
  html.night .sc-root {
    background: linear-gradient(160deg, #05080f 0%, #080d18 35%, #06101e 70%, #040c16 100%);
  }

  /* Header */
  .sc-header {
    position: sticky; top: 0; z-index: 100;
    background: rgba(255,255,255,0.9);
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(219,234,254,0.9);
    box-shadow: 0 2px 16px rgba(30,58,95,0.08);
  }
  html.dark .sc-header {
    background: rgba(12,22,38,0.94);
    border-bottom-color: rgba(100,140,200,0.12);
    box-shadow: 0 2px 16px rgba(0,0,0,0.35);
  }

  /* Hamburger */
  .sc-hamburger {
    width: 36px; height: 36px; border: none; border-radius: 10px;
    cursor: pointer; background: transparent;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px;
    flex-shrink: 0; transition: background 0.15s;
  }
  .sc-hamburger:hover { background: rgba(30,58,95,0.08); }
  html.dark .sc-hamburger:hover { background: rgba(100,140,200,0.1); }
  .sc-hamburger span {
    display: block; width: 18px; height: 2px;
    background: currentColor; border-radius: 2px;
    transition: transform 0.25s ease, opacity 0.2s ease;
    transform-origin: center;
  }
  .sc-hamburger.active span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
  .sc-hamburger.active span:nth-child(2) { opacity: 0; transform: scaleX(0); }
  .sc-hamburger.active span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }

  /* Clock */
  .sc-clock {
    font-size: 14px; font-weight: 600; letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
  }

  /* Profile btn */
  .sc-profile-btn {
    display: flex; align-items: center; gap: 8px;
    padding: 5px 8px 5px 5px; border: none; border-radius: 12px;
    cursor: pointer; background: transparent; transition: background 0.15s;
    position: relative;
  }
  .sc-profile-btn:hover { background: rgba(30,58,95,0.07); }
  html.dark .sc-profile-btn:hover { background: rgba(100,140,200,0.1); }
  .sc-profile-avatar {
    width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0;
    background: linear-gradient(135deg, #1e3a5f, #2d6a9f);
    display: flex; align-items: center; justify-content: center;
  }

  /* Dropdown */
  .sc-dropdown {
    position: absolute; top: calc(100% + 8px); right: 0; width: 280px;
    background: rgba(255,255,255,0.97);
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255,255,255,0.8);
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(30,58,95,0.15);
    z-index: 200; overflow: hidden;
    transform-origin: top right;
    animation: sc-drop-in 0.18s ease;
  }
  html.dark .sc-dropdown {
    background: rgba(12,22,38,0.98);
    border-color: rgba(100,140,200,0.12);
    box-shadow: 0 8px 32px rgba(0,0,0,0.45);
  }
  @keyframes sc-drop-in {
    from { opacity: 0; transform: scale(0.95) translateY(-4px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
  }
  .sc-dd-user {
    padding: 14px 16px;
    border-bottom: 1px solid rgba(30,58,95,0.08);
    display: flex; align-items: center; gap: 10px;
  }
  html.dark .sc-dd-user { border-bottom-color: rgba(100,140,200,0.1); }
  .sc-dd-avatar {
    width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0;
    background: linear-gradient(135deg, #1e3a5f, #2d6a9f);
    display: flex; align-items: center; justify-content: center;
  }
  .sc-theme-section {
    padding: 10px 12px;
    border-bottom: 1px solid rgba(30,58,95,0.08);
  }
  html.dark .sc-theme-section { border-bottom-color: rgba(100,140,200,0.1); }
  .sc-theme-label {
    font-size: 10px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.07em; margin-bottom: 8px; padding: 0 4px;
  }
  .sc-theme-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
  .sc-theme-btn {
    display: flex; flex-direction: column; align-items: center; gap: 4px;
    padding: 8px 4px; border-radius: 10px; border: 1.5px solid transparent;
    cursor: pointer; font-size: 11px; font-weight: 500;
    background: rgba(30,58,95,0.04); transition: all 0.15s;
  }
  html.dark .sc-theme-btn { background: rgba(100,140,200,0.06); }
  .sc-theme-btn:hover { background: rgba(30,58,95,0.08); }
  html.dark .sc-theme-btn:hover { background: rgba(100,140,200,0.12); }
  .sc-theme-btn.active { border-color: #2d6a9f; background: rgba(45,106,159,0.1); }
  html.dark .sc-theme-btn.active { border-color: #60a5fa; background: rgba(96,165,250,0.12); }
  .sc-lang-section {
    padding: 10px 12px;
    border-bottom: 1px solid rgba(30,58,95,0.08);
  }
  html.dark .sc-lang-section { border-bottom-color: rgba(100,140,200,0.1); }
  .sc-lang-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .sc-lang-btn {
    display: flex; align-items: center; gap: 6px;
    padding: 7px 10px; border-radius: 10px; border: 1.5px solid transparent;
    cursor: pointer; font-size: 11.5px; font-weight: 500;
    background: rgba(30,58,95,0.04); transition: all 0.15s;
  }
  html.dark .sc-lang-btn { background: rgba(100,140,200,0.06); }
  .sc-lang-btn:hover { background: rgba(30,58,95,0.08); }
  html.dark .sc-lang-btn:hover { background: rgba(100,140,200,0.12); }
  .sc-lang-btn.active { border-color: #2d6a9f; background: rgba(45,106,159,0.1); }
  html.dark .sc-lang-btn.active { border-color: #60a5fa; background: rgba(96,165,250,0.12); }
  .sc-lang-flag { font-size: 14px; line-height: 1; }

  .sc-dd-items { padding: 8px; }
  .sc-dd-item {
    display: flex; align-items: center; gap: 10px;
    padding: 9px 12px; border-radius: 10px;
    font-size: 13px; font-weight: 500; cursor: pointer;
    border: none; background: transparent; width: 100%; text-align: left;
    text-decoration: none; transition: background 0.12s;
  }
  .sc-dd-item:hover { background: rgba(30,58,95,0.06); }
  html.dark .sc-dd-item:hover { background: rgba(100,140,200,0.1); }
  .sc-dd-item.danger:hover { background: rgba(220,38,38,0.07); color: #dc2626 !important; }
  .sc-dd-divider { height: 1px; background: rgba(30,58,95,0.07); margin: 4px 8px; }
  html.dark .sc-dd-divider { background: rgba(100,140,200,0.1); }

  /* Sidebar */
  .sc-sidebar {
    position: fixed; top: 0; left: 0; bottom: 0; width: 260px;
    background: rgba(255,255,255,0.94);
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border-right: 1px solid rgba(219,234,254,0.9);
    box-shadow: 4px 0 24px rgba(30,58,95,0.1);
    z-index: 80;
    display: flex; flex-direction: column;
    transition: transform 0.3s cubic-bezier(0.4,0,0.2,1),
                opacity 0.3s ease, visibility 0.3s ease;
  }
  html.dark .sc-sidebar {
    background: rgba(12,22,38,0.96);
    border-right-color: rgba(100,140,200,0.12);
    box-shadow: 4px 0 24px rgba(0,0,0,0.4);
  }
  .sc-sidebar.closed {
    transform: translateX(-100%);
    opacity: 0; visibility: hidden; pointer-events: none;
  }
  .sc-sidebar-inner { flex: 1; overflow-y: auto; padding: 10px 10px 20px; }
  .sc-sidebar-inner::-webkit-scrollbar { width: 3px; }
  .sc-sidebar-inner::-webkit-scrollbar-track { background: transparent; }
  .sc-sidebar-inner::-webkit-scrollbar-thumb { background: rgba(30,58,95,0.1); border-radius: 3px; }

  /* Backdrop */
  .sc-backdrop {
    position: fixed; inset: 0; z-index: 75;
    background: rgba(0,0,0,0.25);
    backdrop-filter: blur(2px);
    animation: sc-fade 0.2s ease;
  }
  @keyframes sc-fade { from { opacity: 0; } to { opacity: 1; } }

  /* Accordion */
  .sc-acc-btn {
    display: flex; align-items: center; justify-content: space-between;
    width: 100%; padding: 8px 10px; border-radius: 8px;
    font-size: 12.5px; font-weight: 600;
    transition: background 0.15s ease; cursor: pointer; border: none; background: transparent;
  }
  .sc-acc-btn:hover { background: rgba(30,58,95,0.07); }
  html.dark .sc-acc-btn:hover { background: rgba(100,140,200,0.1); }
  .sc-side-link {
    display: block; padding: 5px 10px 5px 30px; border-radius: 7px;
    font-size: 12px; transition: background 0.15s;
    text-decoration: none; color: inherit;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .sc-side-link:hover { background: rgba(30,58,95,0.07); }
  html.dark .sc-side-link:hover { background: rgba(100,140,200,0.1); }
  .sc-side-link.active-link { background: rgba(30,58,95,0.1); color: #1e3a5f; font-weight: 600; }
  html.dark .sc-side-link.active-link { background: rgba(100,140,200,0.18); color: #93c5fd; }

  /* Main */
  .sc-main-wrap {
    transition: padding-left 0.3s cubic-bezier(0.4,0,0.2,1);
    min-height: 100vh;
  }
  .sc-main-wrap.sidebar-open  { padding-left: 260px; }
  .sc-main-wrap.sidebar-closed { padding-left: 0; }

  @media (max-width: 768px) {
    .sc-main-wrap.sidebar-open { padding-left: 0; }
  }
`

// ── Theme icon ───────────────────────────────────────────────────────────
function ThemeIcon({ t, size = 15 }: { t: Theme; size?: number }) {
  if (t === 'dark') return <Moon size={size} />
  if (t === 'night') return <CloudMoon size={size} />
  return <Sun size={size} />
}

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Oddiy' },
  { value: 'dark',  label: 'Oy' },
  { value: 'night', label: 'Tungi' },
]

const LANG_OPTIONS: { value: Lang; label: string; flag: string }[] = [
  { value: 'uz-Latn', label: "O'zbek",   flag: '🇺🇿' },
  { value: 'uz-Cyrl', label: 'Ўзбек',   flag: '🇺🇿' },
  { value: 'ru',      label: 'Русский',  flag: '🇷🇺' },
  { value: 'en',      label: 'English',  flag: '🇬🇧' },
]

// ── Live clock ───────────────────────────────────────────────────────────
function useClock() {
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5))
  useEffect(() => {
    const id = setInterval(() => setTime(new Date().toTimeString().slice(0, 5)), 1000)
    return () => clearInterval(id)
  }, [])
  return time
}

// ── SideAccordion ────────────────────────────────────────────────────────
function SideAccordion({ group, textColor, subColor, hidden }: {
  group: SideGroup
  textColor: string
  subColor: string
  hidden: Record<string, boolean>
}) {
  const [open, setOpen] = useState(true)

  const visibleItems = group.items.filter(item =>
    item.navKey ? !hidden[item.navKey] : true
  )
  if (visibleItems.length === 0) return null

  return (
    <div style={{ marginBottom: 2 }}>
      <button className="sc-acc-btn" style={{ color: textColor }} onClick={() => setOpen(v => !v)}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <group.Icon size={13} />
          {group.label}
        </span>
        {open
          ? <ChevronDown size={12} style={{ opacity: 0.5 }} />
          : <ChevronRight size={12} style={{ opacity: 0.5 }} />}
      </button>
      {open && (
        <div style={{ paddingTop: 2, paddingBottom: 2 }}>
          {visibleItems.map(item => (
            <NavLink
              key={item.to + item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `sc-side-link${isActive ? ' active-link' : ''}`}
              style={{ color: subColor }}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Layout ───────────────────────────────────────────────────────────────
export default function Layout() {
  useJwtExpiry()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { isAdminUp } = usePermission()
  const { hidden } = useNavConfigStore()
  const { theme, setTheme } = useThemeStore()
  const { lang, setLang } = useLangStore()
  const clock = useClock()

  useEffect(() => { i18n.changeLanguage(lang) }, [lang])

  const [sideOpen, setSideOpen] = useState(true)
  const [dropOpen, setDropOpen] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)

  const dark = theme === 'dark' || theme === 'night'
  const textPrimary   = dark ? '#e2e8f0' : '#1e3a5f'
  const textSecondary = dark ? '#94a3b8' : '#64748b'
  const textTertiary  = dark ? '#64748b' : '#94a3b8'
  const borderColor   = dark ? 'rgba(100,140,200,0.14)' : 'rgba(219,234,254,0.9)'

  // Live stats
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn:  () => api.get('/dashboard/stats').then(r => r.data),
    refetchInterval: 30_000,
  })

  // Close dropdown on outside click
  const handleOutside = useCallback((e: MouseEvent) => {
    if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false)
  }, [])
  useEffect(() => {
    if (dropOpen) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [dropOpen, handleOutside])

  // Close sidebar on mobile resize
  useEffect(() => {
    const handler = () => { if (window.innerWidth <= 768) setSideOpen(false) }
    handler()
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  const handleLogout = () => { setDropOpen(false); logout(); navigate('/login') }

  const visibleGroups = SIDE_GROUPS.filter(g => !g.adminOnly || isAdminUp)

  return (
    <div className="sc-root">
      <style>{LAYOUT_CSS}</style>
      <Toaster richColors position="top-right" />

      {/* ── SIDEBAR BACKDROP ──────────────────────────────────────── */}
      {sideOpen && (
        <div className="sc-backdrop" onClick={() => setSideOpen(false)} />
      )}

      {/* ── SIDEBAR ───────────────────────────────────────────────── */}
      <aside className={`sc-sidebar${sideOpen ? '' : ' closed'}`}>
        {/* Logo */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '16px 14px',
          borderBottom: `1px solid ${borderColor}`,
          flexShrink: 0,
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(30,58,95,0.25)',
          }}>
            <LayoutDashboard size={17} style={{ color: '#fff' }} strokeWidth={2} />
          </div>
          <div>
            <p style={{ fontSize: 14, fontWeight: 800, color: textPrimary, lineHeight: 1.2 }}>SmartCity IoT</p>
            <p style={{ fontSize: 10, color: textTertiary, lineHeight: 1.2 }}>Andijon viloyati</p>
          </div>
        </div>

        {/* Nav accordion */}
        <div className="sc-sidebar-inner">
          {visibleGroups.map(g => (
            <SideAccordion
              key={g.key}
              group={g}
              textColor={dark ? '#cbd5e1' : '#334155'}
              subColor={textSecondary}
              hidden={hidden}
            />
          ))}

          <div style={{ height: 1, margin: '10px 0', background: borderColor }} />

          {/* Quick nav icons row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '4px 6px' }}>
            {[
              { Icon: LayoutDashboard, to: '/dashboard',  label: 'Dashboard',         navKey: 'dashboard' },
              { Icon: LayoutGrid,      to: '/modules',     label: 'Modullar',          navKey: 'modules' },
              { Icon: Building2,       to: '/buildings',   label: 'Binolar',           navKey: 'buildings' },
              { Icon: DoorOpen,        to: '/rooms',       label: 'Xonalar',           navKey: 'rooms' },
              { Icon: Globe,           to: '/map',         label: 'Xarita',            navKey: 'map' },
              { Icon: Activity,        to: '/sensors',     label: 'Sensorlar',         navKey: 'sensors' },
              { Icon: Bell,            to: '/alerts',      label: 'Ogohlantirishlar',  navKey: 'alerts' },
              { Icon: BarChart3,       to: '/reports',     label: 'Hisobotlar',        navKey: 'reports' },
              ...(isAdminUp ? [
                { Icon: Users,    to: '/users',        label: 'Foydalanuvchilar', navKey: 'users' },
                { Icon: Archive,  to: '/archive',      label: 'Arxiv',            navKey: 'archive' },
                { Icon: Settings, to: '/nav-settings', label: 'Sozlamalar',       navKey: 'nav-settings' },
              ] : []),
            ]
              .filter(item => !hidden[item.navKey])
              .map(({ Icon, to, label, navKey }) => (
                <NavLink
                  key={navKey}
                  to={to}
                  title={label}
                  style={({ isActive }) => ({
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: 32, height: 32, borderRadius: 8,
                    textDecoration: 'none',
                    background: isActive
                      ? (dark ? 'rgba(100,140,200,0.2)' : 'rgba(30,58,95,0.1)')
                      : 'transparent',
                    color: isActive ? (dark ? '#93c5fd' : '#1e3a5f') : textTertiary,
                    transition: 'background 0.15s',
                  })}
                >
                  <Icon size={15} strokeWidth={1.8} />
                </NavLink>
              ))}
          </div>
        </div>

        {/* Sidebar footer */}
        <div style={{
          borderTop: `1px solid ${borderColor}`,
          padding: '10px 12px',
          display: 'flex', alignItems: 'center', gap: 8,
          flexShrink: 0,
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <User size={13} style={{ color: '#fff' }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: textPrimary, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name}
            </p>
            <p style={{ fontSize: 10, color: textTertiary, lineHeight: 1.2, textTransform: 'capitalize' }}>
              {user?.role}
            </p>
          </div>
          <button
            onClick={handleLogout}
            title="Chiqish"
            style={{
              width: 26, height: 26, borderRadius: 7, border: 'none',
              background: 'transparent', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: textTertiary, flexShrink: 0, transition: 'color 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.color = '#dc2626')}
            onMouseLeave={e => (e.currentTarget.style.color = textTertiary)}
          >
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* ── MAIN WRAP ─────────────────────────────────────────────── */}
      <div className={`sc-main-wrap${sideOpen ? ' sidebar-open' : ' sidebar-closed'}`}>

        {/* ── HEADER ──────────────────────────────────────────────── */}
        <header className="sc-header">
          <div style={{
            display: 'flex', alignItems: 'center',
            padding: '10px 20px', gap: 12, maxWidth: '100%',
          }}>
            {/* Hamburger */}
            <button
              className={`sc-hamburger${sideOpen ? ' active' : ''}`}
              onClick={() => setSideOpen(v => !v)}
              style={{ color: textSecondary }}
              title={sideOpen ? 'Yopish' : 'Ochish'}
            >
              <span /><span /><span />
            </button>

            {/* Logo → /modules */}
            <NavLink
              to="/modules"
              style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', cursor: 'pointer' }}
              title="Modullar sahifasiga qaytish"
            >
              <div style={{
                width: 32, height: 32, borderRadius: 9, flexShrink: 0,
                background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(30,58,95,0.2)',
              }}>
                <LayoutDashboard size={16} style={{ color: '#fff' }} strokeWidth={2} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <p style={{ fontSize: 14, fontWeight: 800, color: textPrimary, lineHeight: 1.2, letterSpacing: '-0.01em' }}>
                  SmartCity IoT
                </p>
                <p style={{ fontSize: 10, color: textSecondary, lineHeight: 1.2 }}>
                  Andijon viloyati monitoring tizimi
                </p>
              </div>
            </NavLink>

            {/* Live stats */}
            {stats && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
                {[
                  { label: 'Sensorlar', val: stats.sensors.total,  accent: false,                         ok: false },
                  { label: 'Online',    val: stats.sensors.online, accent: false,                         ok: true  },
                  { label: 'Alertlar',  val: stats.alerts.active,  accent: stats.alerts.active > 0,       ok: false },
                ].map(item => (
                  <div
                    key={item.label}
                    style={{
                      padding: '4px 10px', borderRadius: 8, textAlign: 'center',
                      background: item.accent
                        ? 'rgba(220,38,38,0.08)'
                        : dark ? 'rgba(100,140,200,0.1)' : 'rgba(30,58,95,0.05)',
                      border: `1px solid ${item.accent ? 'rgba(220,38,38,0.2)' : borderColor}`,
                    }}
                  >
                    <p style={{
                      fontSize: 14, fontWeight: 800, lineHeight: 1,
                      color: item.accent ? '#dc2626' : item.ok ? '#16a34a' : textPrimary,
                    }}>{item.val}</p>
                    <p style={{ fontSize: 9, color: textTertiary, marginTop: 1 }}>{item.label}</p>
                  </div>
                ))}
                {stats.last24h.avgTemperature != null && (
                  <div style={{
                    padding: '4px 10px', borderRadius: 8, textAlign: 'center',
                    background: dark ? 'rgba(180,83,9,0.1)' : 'rgba(251,191,36,0.1)',
                    border: `1px solid ${dark ? 'rgba(180,83,9,0.2)' : 'rgba(251,191,36,0.3)'}`,
                  }}>
                    <p style={{ fontSize: 14, fontWeight: 800, lineHeight: 1, color: '#b45309' }}>
                      {stats.last24h.avgTemperature}°C
                    </p>
                    <p style={{ fontSize: 9, color: textTertiary, marginTop: 1 }}>O'rtacha</p>
                  </div>
                )}
              </div>
            )}

            {/* Spacer */}
            <div style={{ flex: 1 }} />

            {/* Clock */}
            <div className="sc-clock" style={{ color: textSecondary }}>{clock}</div>

            {/* Profile dropdown */}
            <div style={{ position: 'relative' }} ref={dropRef}>
              <button
                className="sc-profile-btn"
                onClick={() => setDropOpen(v => !v)}
                style={{ color: textSecondary }}
              >
                <div className="sc-profile-avatar">
                  <User size={14} style={{ color: '#fff' }} />
                </div>
                <span style={{
                  fontSize: 12.5, fontWeight: 600, color: textPrimary,
                  whiteSpace: 'nowrap', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {user?.name?.split(' ')[0] ?? 'Profil'}
                </span>
                <ChevronRight size={12} style={{
                  color: textTertiary,
                  transform: dropOpen ? 'rotate(90deg)' : 'none',
                  transition: 'transform 0.2s',
                }} />
              </button>

              {dropOpen && (
                <div className="sc-dropdown">
                  {/* User info */}
                  <div className="sc-dd-user">
                    <div className="sc-dd-avatar">
                      <User size={18} style={{ color: '#fff' }} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 700, color: textPrimary, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {user?.name}
                      </p>
                      <p style={{ fontSize: 11, color: textTertiary, lineHeight: 1.3, textTransform: 'capitalize' }}>
                        {user?.role}
                      </p>
                    </div>
                  </div>

                  {/* Theme switcher */}
                  <div className="sc-theme-section">
                    <p className="sc-theme-label" style={{ color: textTertiary }}>Ko'rinish</p>
                    <div className="sc-theme-grid">
                      {THEME_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          className={`sc-theme-btn${theme === opt.value ? ' active' : ''}`}
                          onClick={() => setTheme(opt.value)}
                          style={{ color: theme === opt.value ? (dark ? '#93c5fd' : '#1e3a5f') : textSecondary }}
                        >
                          <ThemeIcon t={opt.value} size={16} />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Language switcher */}
                  <div className="sc-lang-section">
                    <p className="sc-theme-label" style={{ color: textTertiary }}>Til</p>
                    <div className="sc-lang-grid">
                      {LANG_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          className={`sc-lang-btn${lang === opt.value ? ' active' : ''}`}
                          onClick={() => setLang(opt.value)}
                          style={{ color: lang === opt.value ? (dark ? '#93c5fd' : '#1e3a5f') : textSecondary }}
                        >
                          <span className="sc-lang-flag">{opt.flag}</span>
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Menu items */}
                  <div className="sc-dd-items">
                    {isAdminUp && (
                      <NavLink
                        to="/nav-settings"
                        className="sc-dd-item"
                        style={{ color: textSecondary }}
                        onClick={() => setDropOpen(false)}
                      >
                        <Settings size={15} />
                        <span>Nav boshqaruvi</span>
                      </NavLink>
                    )}
                    <div className="sc-dd-divider" />
                    <button className="sc-dd-item danger" style={{ color: textSecondary }} onClick={handleLogout}>
                      <LogOut size={15} />
                      <span>Chiqish</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── PAGE CONTENT ──────────────────────────────────────────── */}
        <main style={{ minHeight: 'calc(100vh - 61px)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
