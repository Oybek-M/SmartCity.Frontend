import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/auth'

const ADMIN_ROLES = ['developer', 'superadmin', 'admin']

interface Props {
  children: React.ReactNode
  roles?: string[]
  module?: string
}

export default function ProtectedRoute({ children, roles, module }: Props) {
  const { token, user } = useAuthStore()

  if (!token) return <Navigate to="/login" replace />

  const isAdmin = ADMIN_ROLES.includes(user?.role ?? '')

  if (roles && roles.length > 0) {
    if (!roles.includes(user?.role ?? '')) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <p className="text-2xl font-bold text-white mb-2">Ruxsat yo'q</p>
            <p className="text-gray-400 text-sm">Bu sahifaga kirishga ruxsatingiz yo'q.</p>
          </div>
        </div>
      )
    }
  }

  if (module && !isAdmin && (user?.modules?.length ?? 0) > 0) {
    if (!user!.modules!.includes(module)) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <p className="text-2xl font-bold text-white mb-2">Ruxsat yo'q</p>
            <p className="text-gray-400 text-sm">Bu modul sizga biriktirilmagan.</p>
          </div>
        </div>
      )
    }
  }

  return <>{children}</>
}
