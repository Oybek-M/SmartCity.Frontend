import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/auth'

interface Props {
  children: React.ReactNode
  roles?: string[]
}

export default function ProtectedRoute({ children, roles }: Props) {
  const { token, user } = useAuthStore()

  if (!token) return <Navigate to="/login" replace />

  if (roles && roles.length > 0) {
    const userRole = user?.role ?? ''
    if (!roles.includes(userRole)) {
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

  return <>{children}</>
}
