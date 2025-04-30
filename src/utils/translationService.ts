/**
 * translationService.ts
 * Tjänst för automatisk översättning av text med LibreTranslate API
 */

// Standardkonfiguration för LibreTranslate API
const LIBRE_TRANSLATE_API_URL = 'https://libretranslate.com/translate';
// Hårdkodad API-nyckel för LibreTranslate - ersätt med din faktiska nyckel
const API_KEY = 'din-api-nyckel-här'; // Ersätt detta med din API-nyckel från LibreTranslate

// Cache för översatta texter för att undvika onödiga API-anrop
interface TranslationCache {
  [key: string]: {
    [targetLang: string]: string;
  };
}

// En enkel cache för tidigare översättningar
const translationCache: TranslationCache = {};

// Max antal misslyckade försök innan vi returnerar originaltexten
const MAX_RETRIES = 3;
let currentFailCount = 0;

// Hjälpfunktion för att få en cache-nyckel
const getCacheKey = (text: string, sourceLang: string): string => {
  return `${sourceLang}:${text}`;
};

// Hjälpfunktion för att kontrollera cache
const getCachedTranslation = (text: string, sourceLang: string, targetLang: string): string | null => {
  const cacheKey = getCacheKey(text, sourceLang);
  if (translationCache[cacheKey] && translationCache[cacheKey][targetLang]) {
    return translationCache[cacheKey][targetLang];
  }
  return null;
};

// Hjälpfunktion för att spara till cache
const cacheTranslation = (text: string, sourceLang: string, targetLang: string, translation: string): void => {
  const cacheKey = getCacheKey(text, sourceLang);
  
  if (!translationCache[cacheKey]) {
    translationCache[cacheKey] = {};
  }
  
  translationCache[cacheKey][targetLang] = translation;
};

// En kö för väntande översättningar för att undvika hastighetsbegränsningar
interface QueuedTranslation {
  text: string;
  sourceLang: string;
  targetLang: string;
  resolve: (result: string) => void;
  reject: (error: any) => void;
}

const translationQueue: QueuedTranslation[] = [];
let isProcessingQueue = false;
let requestsThisMinute = 0;
let lastRequestTime = Date.now();

// Återställ räknaren för förfrågningar varje minut
setInterval(() => {
  requestsThisMinute = 0;
  lastRequestTime = Date.now();
}, 60000); // 60 sekunder

// Fallback för lokal översättning om API-nyckel saknas
const localTranslations: Record<string, Record<string, string>> = {
  "sv": {
    "vattna": "water",
    "vatten": "water",
    "jord": "soil",
    "temperatur": "temperature",
    "beskärning": "pruning",
    "gödsling": "fertilizing",
    "gödsel": "fertilizer",
    "ljus": "light",
    "växt": "plant",
    "växter": "plants",
    "blomma": "flower",
    "blommor": "flowers",
    "träd": "tree",
    "träden": "trees",
    "frö": "seed",
    "frön": "seeds",
    "kräver": "requires",
    "behöver": "needs",
    "bladlöss": "aphids",
    "sjukdomar": "diseases",
    "parasiter": "parasites",
    "torr": "dry",
    "fuktig": "moist",
    "våt": "wet",
    "solig": "sunny",
    "skugga": "shade",
    "halvskugga": "partial shade",
    "inomhus": "indoor",
    "utomhus": "outdoor",
    "växtsäsong": "growing season",
    "vinter": "winter",
    "sommar": "summer",
    "vår": "spring",
    "höst": "autumn",
    "regelbundet": "regularly",
    "sparsamt": "sparingly"
  },
  "en": {
    "water": "vattna",
    "soil": "jord",
    "temperature": "temperatur",
    "pruning": "beskärning",
    "fertilizing": "gödsling",
    "fertilizer": "gödsel",
    "light": "ljus",
    "plant": "växt",
    "plants": "växter",
    "flower": "blomma",
    "flowers": "blommor",
    "tree": "träd",
    "trees": "träden",
    "seed": "frö",
    "seeds": "frön",
    "requires": "kräver",
    "needs": "behöver",
    "aphids": "bladlöss",
    "diseases": "sjukdomar",
    "parasites": "parasiter",
    "dry": "torr",
    "moist": "fuktig",
    "wet": "våt",
    "sunny": "solig",
    "shade": "skugga",
    "partial shade": "halvskugga",
    "indoor": "inomhus",
    "outdoor": "utomhus",
    "growing season": "växtsäsong",
    "winter": "vinter",
    "summer": "sommar",
    "spring": "vår",
    "autumn": "höst",
    "regularly": "regelbundet",
    "sparingly": "sparsamt"
  }
};

// Enkel lokal översättning som fallback när API-nyckel saknas
const translateLocally = (text: string, sourceLang: string, targetLang: string): string => {
  const sourceDict = localTranslations[sourceLang] || {};
  
  if (!sourceDict) {
    return text;
  }
  
  // Dela upp texten och översätt ord för ord om de finns i vår ordlista
  let result = text;
  
  Object.keys(sourceDict).forEach(word => {
    const translated = sourceDict[word];
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    result = result.replace(regex, translated);
  });
  
  return result;
};

// Processa kön av översättningar med hastighetsbegränsning
const processQueue = async () => {
  if (isProcessingQueue || translationQueue.length === 0) {
    return;
  }
  
  isProcessingQueue = true;
  
  // Kontrollera om vi har nått hastighetsbegränsningen
  if (requestsThisMinute >= 20) { // Sätt till 20 för att ha marginal
    const waitTime = 60000 - (Date.now() - lastRequestTime);
    if (waitTime > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTime + 1000)); // Lägg till extra sekund för säkerhet
      requestsThisMinute = 0;
      lastRequestTime = Date.now();
    }
  }
  
  const item = translationQueue.shift();
  if (!item) {
    isProcessingQueue = false;
    return;
  }
  
  const { text, sourceLang, targetLang, resolve, reject } = item;
  
  try {
    // Kontrollera cache först
    const cachedTranslation = getCachedTranslation(text, sourceLang, targetLang);
    if (cachedTranslation) {
      resolve(cachedTranslation);
    } else {
      // Gör API-anrop för att översätta
      requestsThisMinute++;
      
      const response = await fetch(LIBRE_TRANSLATE_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: text,
          source: sourceLang,
          target: targetLang,
          format: 'text',
          api_key: API_KEY,
        }),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Translation API error:', errorText);
        
        // Använd lokal översättning vid API-fel
        const localResult = translateLocally(text, sourceLang, targetLang);
        cacheTranslation(text, sourceLang, targetLang, localResult);
        resolve(localResult);
      } else {
        const result = await response.json();
        const translatedText = result.translatedText || text;
        
        // Spara i cache
        cacheTranslation(text, sourceLang, targetLang, translatedText);
        
        resolve(translatedText);
      }
    }
  } catch (error) {
    console.error('Error in translation process:', error);
    
    // Vid fel, använd lokal översättning
    const localResult = translateLocally(text, sourceLang, targetLang);
    cacheTranslation(text, sourceLang, targetLang, localResult);
    resolve(localResult);
  } finally {
    isProcessingQueue = false;
    
    // Processa nästa i kön
    setTimeout(() => {
      processQueue();
    }, 300); // Vänta 300ms mellan förfrågningar
  }
};

/**
 * Översätt text från ett språk till ett annat med hastighetsbegränsning och cache
 */
export const translateText = async (
  text: string, 
  sourceLang: string, 
  targetLang: string
): Promise<string> => {
  try {
    // Om källspråk och målspråk är samma, returnera ursprungstexten
    if (sourceLang === targetLang || !text.trim()) {
      return text;
    }
    
    // Kontrollera cache först
    const cachedTranslation = getCachedTranslation(text, sourceLang, targetLang);
    if (cachedTranslation) {
      return cachedTranslation;
    }
    
    // Lägg till i översättningskön
    return new Promise<string>((resolve, reject) => {
      translationQueue.push({
        text,
        sourceLang,
        targetLang,
        resolve,
        reject
      });
      
      processQueue();
    });
  } catch (error) {
    console.error('Error translating text:', error);
    return text; // Returnera ursprungstexten vid fel
  }
};

/**
 * Batchöversätt flera texter samtidigt med hastighetsbegränsning och cache
 */
export const batchTranslate = async (
  texts: string[],
  sourceLang: string,
  targetLang: string
): Promise<string[]> => {
  try {
    // Om språken är samma, returnera ursprungstexterna
    if (sourceLang === targetLang) {
      return texts;
    }
    
    // Översätt varje text individuellt, men med hastighetsbegränsning
    const translatePromises = texts.map(text => translateText(text, sourceLang, targetLang));
    return await Promise.all(translatePromises);
  } catch (error) {
    console.error('Error batch translating texts:', error);
    return texts; // Returnera ursprungstexterna vid fel
  }
};

/**
 * Hjälpfunktion för att översätta växtinformation
 */
export const translatePlantInfo = async (
  info: string,
  sourceLang: string,
  targetLang: string
): Promise<string> => {
  try {
    return await translateText(info, sourceLang, targetLang);
  } catch (error) {
    console.error('Error translating plant information:', error);
    return info;
  }
};

/**
 * Hjälpfunktion för att översätta skötselråd
 */
export const translateCareInstructions = async (
  careInfo: {
    vattning: string,
    jord: string,
    temperatur: string,
    beskärning: string,
    gödsling: string
  },
  sourceLang: string,
  targetLang: string
): Promise<{
  vattning: string,
  jord: string,
  temperatur: string,
  beskärning: string,
  gödsling: string
}> => {
  try {
    const textsToTranslate = [
      careInfo.vattning,
      careInfo.jord,
      careInfo.temperatur,
      careInfo.beskärning,
      careInfo.gödsling
    ];

    const translatedTexts = await batchTranslate(textsToTranslate, sourceLang, targetLang);

    return {
      vattning: translatedTexts[0],
      jord: translatedTexts[1],
      temperatur: translatedTexts[2],
      beskärning: translatedTexts[3],
      gödsling: translatedTexts[4]
    };
  } catch (error) {
    console.error('Error translating care instructions:', error);
    return careInfo;
  }
};