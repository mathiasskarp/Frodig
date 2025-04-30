import OpenAI from 'openai';
import * as SecureStore from 'expo-secure-store';
import { OPENAI_API_KEY, APP_CONFIG } from './config';

// API Key management - in a real app, you should use environment variables or secure storage
const OPENAI_API_KEY_STORAGE = 'openai_api_key';

// Funktion för att hämta API-nyckel, först från config, sedan från SecureStore
export const getApiKey = async (): Promise<string | null> => {
  // Om API-nyckeln finns definierad i config-filen, använd den
  // Ändrat från exakt strängmatchning till mer generell kontroll 
  if (OPENAI_API_KEY && OPENAI_API_KEY.startsWith('sk-')) {
    return OPENAI_API_KEY;
  }
  
  // Annars försök hämta från SecureStore
  return await SecureStore.getItemAsync(OPENAI_API_KEY_STORAGE);
};

// Spara API-nyckel i SecureStore
export const saveApiKey = async (apiKey: string) => {
  await SecureStore.setItemAsync(OPENAI_API_KEY_STORAGE, apiKey);
};

// Validera API-nyckel
const validateApiKey = (apiKey: string): boolean => {
  // Standard OpenAI API nycklar börjar med 'sk-' och är minst 20 tecken långa
  // Projektnycklar kan börja med 'sk-proj-' eller 'sk-org-'
  return (apiKey.startsWith('sk-') && apiKey.length >= 20);
};

// Skapa OpenAI-klient med API-nyckel
export const createOpenAIClient = async (): Promise<OpenAI | null> => {
  const apiKey = await getApiKey();
  
  if (!apiKey) {
    throw new Error("Ingen API-nyckel hittades. Vänligen ange din OpenAI API-nyckel i inställningarna.");
  }

  if (!validateApiKey(apiKey)) {
    throw new Error("Felaktigt API-nyckelformat. OpenAI API-nycklar börjar vanligtvis med 'sk-' följt av en serie tecken.");
  }
  
  return new OpenAI({
    apiKey: apiKey,
    dangerouslyAllowBrowser: true // Note: In production, use a backend proxy instead
  });
};

// Alias för identifyPlantWithImage för användning i AnalysisScreen
export const analyzeImage = async (base64Image: string) => {
  return await identifyPlantWithImage(base64Image);
};

export const identifyPlantWithImage = async (
  base64Image: string
): Promise<{ plantInfo: string; careInstructions: string }> => {
  try {
    const client = await createOpenAIClient();
    
    if (!client) {
      throw new Error("OpenAI-klienten är inte initierad. Vänligen ange din API-nyckel först.");
    }

    const response = await client.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Du är en växtidentifieringsexpert för Frodig-appen. Analysera bilden och identifiera växtarten.

Formatera ditt svar i exakt två tydligt separerade delar enligt strukturen nedan:

DEL 1 - INFO:
Kort och koncis information om växten. Börja med växtens namn, följt av vetenskapligt namn inom parentes. Beskriv sedan växtens utseende, ursprung och egenskaper i en sammanhängande text, max 5-6 meningar. Denna text kommer visas i Info-fliken.

DEL 2 - SKÖTSELRÅD:
Strukturera detta i exakt fem kategorier med rubriker och exakt en kort mening under varje rubrik:
- Vattning: [En kortfattad mening om hur växten ska vattnas]
- Jord: [En kortfattad mening om vilken typ av jord som passar]
- Temperatur: [En kortfattad mening om temperaturkrav]
- Beskärning: [En kortfattad mening om beskärning]
- Gödsling: [En kortfattad mening om gödsling]

Svara endast på svenska i ett enkelt, tydligt språk utan smileys eller markdown-syntax. Alla sektioner måste vara med och ha exakt det format som specificerats.`
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Identifiera den här växten och ge skötselråd enligt det specificerade formatet." },
            { 
              type: "image_url", 
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`
              }
            }
          ]
        }
      ],
      max_tokens: 1000,
    });

    const content = response.choices[0].message.content;
    
    if (!content) {
      throw new Error("Inget innehåll returnerades från OpenAI");
    }

    // Förbättrad uppdelning av innehåll i växtinfo och skötselråd
    let plantInfo = '';
    let careInstructions = '';

    // Sök efter standardiserade rubriker
    const infoDelIndex = content.indexOf('DEL 1 - INFO:');
    const careDelIndex = content.indexOf('DEL 2 - SKÖTSELRÅD:');

    // Alternativa rubriker som kan förekomma
    const altCareIndex1 = content.indexOf('SKÖTSELRÅD:');
    const altCareIndex2 = content.indexOf('Skötselråd:');
    const altCareIndex3 = content.indexOf('Vattning:');

    // Hitta index för skötseldelens början
    let careIndex = -1;
    if (careDelIndex !== -1) {
      careIndex = careDelIndex;
    } else if (altCareIndex1 !== -1) {
      careIndex = altCareIndex1;
    } else if (altCareIndex2 !== -1) {
      careIndex = altCareIndex2;
    } else if (altCareIndex3 !== -1) {
      careIndex = altCareIndex3;
    }

    // Hämta info-delen baserat på om vi hittade standard rubriker eller inte
    if (infoDelIndex !== -1 && careIndex !== -1) {
      // Om vi har båda standardrubrikerna
      plantInfo = content.substring(infoDelIndex + 'DEL 1 - INFO:'.length, careIndex).trim();
    } else if (careIndex !== -1) {
      // Om vi bara har skötselråd-rubriken
      plantInfo = content.substring(0, careIndex).trim();
    } else {
      // Ingen tydlig struktur hittades
      plantInfo = content.trim();
    }

    // Hämta eller skapa skötselråd
    if (careIndex !== -1) {
      careInstructions = content.substring(careIndex).trim();

      // Om skötselråden börjar med en rubrik, ta bort den
      careInstructions = careInstructions
        .replace(/^DEL 2 - SKÖTSELRÅD:/i, '')
        .replace(/^SKÖTSELRÅD:/i, '')
        .trim();

      // Om Vattning: inte är först, lägg till det
      if (!careInstructions.startsWith('Vattning:')) {
        careInstructions = 'Vattning: ' + careInstructions;
      }
    } else {
      // Inga skötselråd hittades, använd standardtexten
      careInstructions = `Vattning: Ingen specifik information tillgänglig.
Jord: Ingen specifik information tillgänglig.
Temperatur: Ingen specifik information tillgänglig.
Beskärning: Ingen specifik information tillgänglig.
Gödsling: Ingen specifik information tillgänglig.`;
    }

    // Validera att vi har alla nödvändiga skötselkategorier
    const requiredCategories = ['Vattning:', 'Jord:', 'Temperatur:', 'Beskärning:'];
    const missingCategories = requiredCategories.filter(cat => !careInstructions.includes(cat));
    
    if (missingCategories.length > 0) {
      // Lägg till saknade kategorier
      let completeInstructions = careInstructions;
      
      missingCategories.forEach(category => {
        if (!completeInstructions.includes(category)) {
          completeInstructions += `\n${category} Ingen specifik information tillgänglig.`;
        }
      });
      
      // Lägg till gödsling om den saknas
      if (!completeInstructions.includes('Gödsling:')) {
        completeInstructions += '\nGödsling: Ingen specifik information tillgänglig.';
      }
      
      careInstructions = completeInstructions;
    }

    // Kontrollera att vi har något plantInfo, annars använd standardtext
    if (!plantInfo || plantInfo.trim() === '' || plantInfo.length < 10) {
      plantInfo = "Tyvärr kunde vi inte identifiera denna växt med tillräcklig säkerhet. Prova att ta en ny bild med bättre belysning och fokus på blad och eventuella blommor för bättre resultat.";
    }

    return { plantInfo, careInstructions };
  } catch (error: any) {
    console.error('Error identifying plant:', error);
    
    // Anpassa felmeddelanden för bättre användarupplevelse
    if (error.status === 401) {
      throw new Error("Felaktig API-nyckel: Kontrollera att du har angett rätt OpenAI API-nyckel.");
    } else if (error.status === 429) {
      throw new Error("API-nyckelns användningsgräns överskriden. Försök igen senare.");
    } else if (error.message) {
      throw new Error(`Fel vid identifiering av växt: ${error.message}`);
    } else {
      throw new Error("Ett okänt fel inträffade vid identifiering av växten.");
    }
  }
};