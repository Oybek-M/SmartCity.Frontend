import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Lang = 'uz-Latn' | 'uz-Cyrl' | 'ru' | 'en'

interface LangStore {
  lang: Lang
  setLang: (lang: Lang) => void
}

export const useLangStore = create<LangStore>()(
  persist(
    (set) => ({
      lang: 'uz-Latn',
      setLang: (lang) => set({ lang }),
    }),
    { name: 'smartcity-lang' }
  )
)
