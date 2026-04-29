import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Toaster } from 'sonner'
import { useAuthStore } from '../store/auth'
import { useJwtExpiry } from '../hooks/useJwtExpiry'
import { usePermission } from '../hooks/usePermission'
import {
  LayoutDashboard,
  Building2,
  DoorOpen,
  Activity,
  Bell,
  LogOut,
  User,
  ChevronRight,
  Landmark,
  Users,
  Archive,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'

export default function Layout() {
  useJwtExpiry()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { isAdminUp } = usePermission()
  const [collapsed, setCollapsed] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  type NavItem = { to: string; label: string; icon: React.ComponentType<{ size?: number; className?: string }>; end?: boolean }

  const baseNavItems: NavItem[] = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/organizations', label: 'Tashkilotlar', icon: Landmark },
    { to: '/buildings', label: 'Binolar', icon: Building2 },
    { to: '/rooms', label: 'Xonalar', icon: DoorOpen },
    { to: '/sensors', label: 'Sensorlar', icon: Activity },
    { to: '/alerts', label: 'Ogohlantirishlar', icon: Bell },
  ]

  const adminNavItems: NavItem[] = isAdminUp
    ? [
        { to: '/users', label: 'Foydalanuvchilar', icon: Users },
        { to: '/archive', label: 'Arxiv', icon: Archive },
      ]
    : []

  const navItems = [...baseNavItems, ...adminNavItems]

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      <Toaster richColors position="top-right" />

      {/* Sidebar */}
      <aside
        className="bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-300 flex-shrink-0"
        style={{ width: collapsed ? 56 : 256 }}
      >
        {/* Logo + Toggle */}
        <div className="p-3 border-b border-gray-800 flex items-center justify-between gap-2 min-h-[64px]">
          {!collapsed && (
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm leading-tight truncate">SmartCity</p>
                <p className="text-xs text-gray-400 truncate">IoT Dashboard</p>
              </div>
            </div>
          )}
          {collapsed && (
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 mx-auto">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
              </svg>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="text-gray-500 hover:text-white transition-colors flex-shrink-0"
              title="Yopish"
            >
              <PanelLeftClose size={18} />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <div className="flex justify-center py-2 border-b border-gray-800">
            <button
              onClick={() => setCollapsed(false)}
              className="text-gray-500 hover:text-white transition-colors"
              title="Ochish"
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                } ${collapsed ? 'justify-center' : ''}`
              }
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate">{label}</span>
                  <ChevronRight size={14} className="opacity-50 flex-shrink-0" />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-2 border-t border-gray-800">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 py-1">
              <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                <User size={16} className="text-gray-400" />
              </div>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-red-400 transition-colors"
                title="Chiqish"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
              <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0">
                <User size={16} className="text-gray-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs text-gray-400 capitalize">{user?.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-red-400 transition-colors"
                title="Chiqish"
              >
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto min-w-0">
        <Outlet />
      </main>
    </div>
  )
}
