import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { sv as svTranslations } from '../translations/sv';

const resources = {
  sv: {
    translation: svTranslations
  }
};

// Initialisera i18next med svenska som enda språk
i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'sv',
    compatibilityJSON: 'v4',
    interpolation: {
      escapeValue: false // React hanterar redan XSS
    }
  });

export default i18n;