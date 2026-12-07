import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import tr from './tr.json'
import { read, write } from '../persistence/local'
i18n.on('languageChanged', (lang) => {
  document.documentElement.lang = lang
  write('language', lang)
})
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, tr: { translation: tr } },
  lng: read('language') === 'tr' ? 'tr' : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  initAsync: false,
})
