/**
 * config.ts - Hantering av API-nycklar och andra konfigurationsvärden
 * 
 * API-NYCKEL INSTRUKTION:
 * Ersätt värdet nedan med din faktiska OpenAI API-nyckel
 */

// ===== ANGE DIN OPENAI API-NYCKEL DIREKT HÄR =====
// API nyckeln ska börja med 'sk-' för standardnycklar eller 'sk-org-' för organisationsnycklar
export const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

// Övriga konfigurationsvariabler
export const APP_CONFIG = {
  apiEndpoint: 'https://api.openai.com/v1',
  apiVersion: '2023-05-15',
  appName: 'Frodig',
  debugMode: false
};