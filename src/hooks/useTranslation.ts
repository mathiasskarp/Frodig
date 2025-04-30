import { useTranslation as useI18nTranslation } from 'react-i18next';

// Simplified translation hook that only works with Swedish
export const useTranslation = () => {
  const { t, i18n } = useI18nTranslation();
  return { t, i18n };
};