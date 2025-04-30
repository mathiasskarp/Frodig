import React, { createContext, useContext } from 'react';
import i18n from './i18n';

// Define context type
type LanguageContextType = {
  language: string;
};

// Create context with Swedish as default
const LanguageContext = createContext<LanguageContextType>({
  language: 'sv',
});

// Custom hook to use the language context
export const useLanguage = () => useContext(LanguageContext);

// Language provider component
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <LanguageContext.Provider value={{ language: 'sv' }}>
      {children}
    </LanguageContext.Provider>
  );
};