import { useEffect } from 'react'
import { toast } from 'sonner'
import { useAuthStore } from '../store/auth'
import { parseJwtExpiry } from '../lib/api'

export function useJwtExpiry() {
  const { token, logout } = useAuthStore()

  useEffect(() => {
    if (!token) return
    const exp = parseJwtExpiry(token)
    if (!exp) return

    const now = Date.now()
    const msLeft = exp - now
    if (msLeft <= 0) { logout(); return }

    const timers: ReturnType<typeof setTimeout>[] = []

    if (msLeft > 5 * 60 * 1000) {
      timers.push(setTimeout(() => {
        toast.warning('Sessiya 5 daqiqada tugaydi. Iltimos, qayta kiring.')
      }, msLeft - 5 * 60 * 1000))
    }
    if (msLeft > 60 * 1000) {
      timers.push(setTimeout(() => {
        toast.error('Sessiya 1 daqiqada tugaydi!')
      }, msLeft - 60 * 1000))
    }
    timers.push(setTimeout(() => {
      toast.error('Sessiya tugadi. Qayta kiring.')
      logout()
    }, msLeft))

    return () => timers.forEach(clearTimeout)
  }, [token, logout])
}
