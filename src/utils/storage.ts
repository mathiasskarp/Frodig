import AsyncStorage from '@react-native-async-storage/async-storage';

// Nyckel för datalagring av användarens växtsamling
const PLANT_COLLECTION_KEY = 'frodig_plant_collection';

// Interface för en sparad växt
export interface SavedPlant {
  id: string;
  name: string;
  scientificName?: string;
  imageUri: string;
  plantInfo: string;
  careInstructions: string;
  dateAdded: number; // Timestamp
  lastWatered?: number; // Timestamp för senaste vattning
  nextWatering?: number; // Timestamp för nästa vattning
  notes?: string; // Användarens egna anteckningar
}

// Hämta hela växtsamlingen
export const getPlantCollection = async (): Promise<SavedPlant[]> => {
  try {
    const jsonValue = await AsyncStorage.getItem(PLANT_COLLECTION_KEY);
    if (jsonValue === null) {
      return []; // Tom samling om inget finns sparat
    }
    return JSON.parse(jsonValue);
  } catch (error) {
    console.error('Error fetching plant collection:', error);
    return [];
  }
};

// Kontrollera om en växt finns i samlingen
export const isPlantInCollection = async (idOrName: string, scientificName?: string): Promise<boolean> => {
  try {
    const collection = await getPlantCollection();
    
    // Om vi söker med ID
    if (!scientificName) {
      return collection.some(plant => plant.id === idOrName);
    }
    
    // Om vi söker med namn och vetenskapligt namn
    return collection.some(
      plant => 
        (plant.name && plant.name.toLowerCase() === idOrName.toLowerCase()) || 
        (plant.scientificName && plant.scientificName.toLowerCase() === scientificName.toLowerCase())
    );
  } catch (error) {
    console.error('Error checking if plant is in collection:', error);
    return false;
  }
};

// Lägg till en ny växt i samlingen
export const addPlantToCollection = async (plant: Omit<SavedPlant, 'id' | 'dateAdded'>): Promise<SavedPlant> => {
  try {
    const collection = await getPlantCollection();
    
    // Skapa ett nytt växt-objekt med unik ID och tidsstämpel
    const newPlant: SavedPlant = {
      ...plant,
      id: generateUniqueId(),
      dateAdded: Date.now(),
    };
    
    // Lägg till den nya växten i början av samlingen (för att visa nyaste först)
    const updatedCollection = [newPlant, ...collection];
    
    // Spara den uppdaterade samlingen
    await AsyncStorage.setItem(PLANT_COLLECTION_KEY, JSON.stringify(updatedCollection));
    
    return newPlant;
  } catch (error) {
    console.error('Error adding plant to collection:', error);
    throw new Error('Kunde inte lägga till växt i samlingen.');
  }
};

// Ta bort en växt från samlingen
export const removePlantFromCollection = async (plantId: string): Promise<void> => {
  try {
    const collection = await getPlantCollection();
    const updatedCollection = collection.filter(plant => plant.id !== plantId);
    await AsyncStorage.setItem(PLANT_COLLECTION_KEY, JSON.stringify(updatedCollection));
  } catch (error) {
    console.error('Error removing plant from collection:', error);
    throw new Error('Kunde inte ta bort växt från samlingen.');
  }
};

// Uppdatera information om en befintlig växt
export const updatePlant = async (updatedPlant: SavedPlant): Promise<void> => {
  try {
    const collection = await getPlantCollection();
    const updatedCollection = collection.map(plant => 
      plant.id === updatedPlant.id ? updatedPlant : plant
    );
    
    await AsyncStorage.setItem(PLANT_COLLECTION_KEY, JSON.stringify(updatedCollection));
  } catch (error) {
    console.error('Error updating plant:', error);
    throw new Error('Kunde inte uppdatera växtinformation.');
  }
};

// Hämta en specifik växt från samlingen baserat på ID
export const getPlantById = async (plantId: string): Promise<SavedPlant | null> => {
  try {
    const collection = await getPlantCollection();
    const plant = collection.find(p => p.id === plantId);
    return plant || null;
  } catch (error) {
    console.error('Error fetching plant by ID:', error);
    return null;
  }
};

// Uppdatera en växts vattningsstatus
export const updateWateringStatus = async (plantId: string): Promise<SavedPlant | null> => {
  try {
    const collection = await getPlantCollection();
    const plantIndex = collection.findIndex(p => p.id === plantId);
    
    if (plantIndex === -1) return null;
    
    const now = Date.now();
    // Antag att växten ska vattnas var 7:e dag (kan anpassas per växttyp senare)
    const nextWatering = now + (7 * 24 * 60 * 60 * 1000);
    
    collection[plantIndex] = {
      ...collection[plantIndex],
      lastWatered: now,
      nextWatering
    };
    
    await AsyncStorage.setItem(PLANT_COLLECTION_KEY, JSON.stringify(collection));
    return collection[plantIndex];
  } catch (error) {
    console.error('Error updating watering status:', error);
    return null;
  }
};

// Hjälpfunktion för att generera unik ID
const generateUniqueId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
};