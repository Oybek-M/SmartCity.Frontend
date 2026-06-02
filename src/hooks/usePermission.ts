import { useAuthStore } from '../store/auth'

export function usePermission() {
  const { user } = useAuthStore()
  const role = user?.role ?? ''

  return {
    isGlobalAdmin: ['developer', 'superadmin'].includes(role),
    isAdminUp: ['developer', 'superadmin', 'admin'].includes(role),
    isOperatorUp: ['developer', 'superadmin', 'admin', 'operator'].includes(role),
    canDelete: ['developer', 'superadmin', 'admin'].includes(role),
    canCreate: ['developer', 'superadmin', 'admin', 'operator'].includes(role),
    canEdit:  ['developer', 'superadmin', 'admin', 'operator'].includes(role),
    role,
  }
}
