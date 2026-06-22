import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import uzLatn from './locales/uz-Latn.json'
import uzCyrl from './locales/uz-Cyrl.json'
import ru    from './locales/ru.json'
import en    from './locales/en.json'

i18n
  .use(initReactI18next)
  .init({
    resources: {
      'uz-Latn': { translation: uzLatn },
      'uz-Cyrl': { translation: uzCyrl },
      ru:        { translation: ru },
      en:        { translation: en },
    },
    lng:          'uz-Latn',
    fallbackLng:  'uz-Latn',
    interpolation: { escapeValue: false },
  })

export default i18n
