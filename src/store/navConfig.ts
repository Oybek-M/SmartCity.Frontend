import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// hidden: true bo'lsa — sidebar da ko'rinmaydi
type NavConfigStore = {
  hidden: Record<string, boolean>
  setHidden: (key: string, value: boolean) => void
  resetAll: () => void
}

export const useNavConfigStore = create<NavConfigStore>()(
  persist(
    (set) => ({
      hidden: {},
      setHidden: (key, value) =>
        set((s) => ({ hidden: { ...s.hidden, [key]: value } })),
      resetAll: () => set({ hidden: {} }),
    }),
    { name: 'smartcity-nav-config' }
  )
)
