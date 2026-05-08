import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'light' | 'dark' | 'night'

const CYCLE: Theme[] = ['light', 'dark', 'night']

type ThemeStore = {
  theme: Theme
  toggle: () => void
  setTheme: (t: Theme) => void
}

function applyTheme(theme: Theme) {
  const html = document.documentElement
  html.classList.remove('dark', 'night')
  if (theme === 'dark') {
    html.classList.add('dark')
  } else if (theme === 'night') {
    html.classList.add('dark', 'night')
  }
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      theme: 'light',
      toggle: () => {
        const cur = get().theme
        const next = CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length]
        applyTheme(next)
        set({ theme: next })
      },
      setTheme: (t) => {
        applyTheme(t)
        set({ theme: t })
      },
    }),
    {
      name: 'smartcity-theme',
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme)
      },
    }
  )
)
