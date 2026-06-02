import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CustomModule {
  key: string
  title: string
  iconKey: string
  iconColor: string
  iconBg: string
  to: string
  comingSoon: boolean
  adminOnly: boolean
  category: string
}

type ModuleConfigStore = {
  hidden: Record<string, boolean>
  titleOverrides: Record<string, string>
  comingSoonOverrides: Record<string, boolean>
  customModules: CustomModule[]

  setHidden: (key: string, val: boolean) => void
  setTitleOverride: (key: string, title: string) => void
  setComingSoonOverride: (key: string, val: boolean) => void
  addCustomModule: (m: CustomModule) => void
  updateCustomModule: (key: string, m: Partial<CustomModule>) => void
  removeCustomModule: (key: string) => void
  reset: () => void
}

export const useModuleConfigStore = create<ModuleConfigStore>()(
  persist(
    (set) => ({
      hidden: {},
      titleOverrides: {},
      comingSoonOverrides: {},
      customModules: [],

      setHidden: (key, val) =>
        set(s => ({ hidden: { ...s.hidden, [key]: val } })),

      setTitleOverride: (key, title) =>
        set(s => ({ titleOverrides: { ...s.titleOverrides, [key]: title } })),

      setComingSoonOverride: (key, val) =>
        set(s => ({ comingSoonOverrides: { ...s.comingSoonOverrides, [key]: val } })),

      addCustomModule: (m) =>
        set(s => ({ customModules: [...s.customModules, m] })),

      updateCustomModule: (key, updated) =>
        set(s => ({
          customModules: s.customModules.map(m => m.key === key ? { ...m, ...updated } : m),
        })),

      removeCustomModule: (key) =>
        set(s => ({ customModules: s.customModules.filter(m => m.key !== key) })),

      reset: () => set({ hidden: {}, titleOverrides: {}, comingSoonOverrides: {}, customModules: [] }),
    }),
    { name: 'smartcity-module-config' }
  )
)
