import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { useAuthStore } from '../store/auth'
import { parseJwtExpiry, api } from '../lib/api'

// Token muddati tugashidan 10 daqiqa oldin avtomatik yangilaydi.
// Agar yangilash muvaffaqiyatsiz bo'lsa — foydalanuvchini ogohlantiradi.
export function useJwtExpiry() {
  const { token, setAuth, logout } = useAuthStore()
  const refreshedRef = useRef(false)

  useEffect(() => {
    if (!token) return
    const exp = parseJwtExpiry(token)
    if (!exp) return

    const now     = Date.now()
    const msLeft  = exp - now
    if (msLeft <= 0) { logout(); return }

    refreshedRef.current = false
    const timers: ReturnType<typeof setTimeout>[] = []

    // 10 daqiqa qolganda avtomatik refresh
    const refreshIn = msLeft - 10 * 60 * 1000
    if (refreshIn > 0) {
      timers.push(setTimeout(async () => {
        if (refreshedRef.current) return
        try {
          const res = await api.post('/auth/refresh')
          const d = res.data as {
            token: string; userId: number; name: string; email: string; role: string
            orgId?: number | null; modules: string[]; districts: string[]; canViewAttenxPii: boolean
          }
          setAuth(d.token, {
            id: d.userId, name: d.name, email: d.email,
            role: d.role as any, isActive: true, orgId: d.orgId ?? undefined,
            modules: d.modules, districts: d.districts, canViewAttenxPii: d.canViewAttenxPii,
          })
          refreshedRef.current = true
          toast.success('Sessiya muvaffaqiyatli yangilandi', { duration: 2000 })
        } catch {
          // Refresh muvaffaqiyatsiz — foydalanuvchiga xabar ber
          toast.warning('Sessiya 10 daqiqada tugaydi. Qayta kiring yoki saqlang.')
        }
      }, refreshIn))
    }

    // 5 daqiqa qolsa — ogohlantirish
    if (msLeft > 5 * 60 * 1000) {
      timers.push(setTimeout(() => {
        if (refreshedRef.current) return
        toast.warning('Sessiya 5 daqiqada tugaydi.')
      }, msLeft - 5 * 60 * 1000))
    }

    // 1 daqiqa qolsa — xato xabari
    if (msLeft > 60 * 1000) {
      timers.push(setTimeout(() => {
        if (refreshedRef.current) return
        toast.error('Sessiya 1 daqiqada tugaydi!', { duration: 10_000 })
      }, msLeft - 60 * 1000))
    }

    // Muddati tugasa — chiqish
    timers.push(setTimeout(() => {
      if (refreshedRef.current) return
      toast.error('Sessiya tugadi. Qayta kiring.', { duration: 0 })
      logout()
    }, msLeft))

    return () => timers.forEach(clearTimeout)
  }, [token, setAuth, logout])
}
