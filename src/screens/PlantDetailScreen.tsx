import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  Image, 
  TouchableOpacity, 
  ScrollView,
  SafeAreaView,
  ActivityIndicator
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../utils/theme';
import { getPlantById, updateWateringStatus } from '../utils/storage';
import MenuButton from '../components/Menu/MenuButton';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from '../hooks/useTranslation';
import { useLanguage } from '../utils/languageContext';
import { translateCareInstructions, translatePlantInfo } from '../utils/translationService';

type PlantDetailScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'PlantDetail'>;
  route: RouteProp<RootStackParamList, 'PlantDetail'>;
};

const PlantDetailScreen: React.FC<PlantDetailScreenProps> = ({ navigation, route }) => {
  const { imageUri, plantInfo = '', careInstructions = '', plantId } = route.params;
  const [activeTab, setActiveTab] = useState('info');
  const [isFromCollection, setIsFromCollection] = useState(false);
  const [lastWatered, setLastWatered] = useState<Date | null>(null);
  const [nextWatering, setNextWatering] = useState<Date | null>(null);
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [formattedCareInfo, setFormattedCareInfo] = useState({
    vattning: '',
    jord: '',
    temperatur: '',
    beskärning: '',
    gödsling: ''
  });
  const [formattedPlantInfo, setFormattedPlantInfo] = useState('');
  const [plantName, setPlantName] = useState('');
  const [shortPlantName, setShortPlantName] = useState('');
  const [latinName, setLatinName] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isHeartPressed, setIsHeartPressed] = useState(false);

  const formatCareInstructions = useCallback((text: string) => {
    if (!text) {
      return {
        vattning: t('plantDetail.noSpecificInfo'),
        jord: t('plantDetail.noSpecificInfo'),
        temperatur: t('plantDetail.noSpecificInfo'),
        beskärning: t('plantDetail.noSpecificInfo'),
        gödsling: t('plantDetail.noSpecificInfo')
      };
    }
    
    const careInfo = {
      vattning: t('plantDetail.noSpecificInfo'),
      jord: t('plantDetail.noSpecificInfo'),
      temperatur: t('plantDetail.noSpecificInfo'),
      beskärning: t('plantDetail.noSpecificInfo'),
      gödsling: t('plantDetail.noSpecificInfo')
    };
    
    const cleanText = text
      .replace(/DEL \d+ - SKÖTSELRÅD:/gi, '')
      .replace(/SKÖTSELRÅD:/gi, '')
      .trim();
    
    const vattningMatch = cleanText.match(/Vattning:([^.]+\.[^-]*)/i);
    if (vattningMatch && vattningMatch[1]) {
      careInfo.vattning = vattningMatch[1].trim().replace(/^(- )?Vattning:?\s*/i, '');
    }
    
    const jordMatch = cleanText.match(/Jord:([^.]+\.[^-]*)/i);
    if (jordMatch && jordMatch[1]) {
      careInfo.jord = jordMatch[1].trim().replace(/^(- )?Jord:?\s*/i, '');
    }
    
    const temperaturMatch = cleanText.match(/Temperatur:([^.]+\.[^-]*)/i);
    if (temperaturMatch && temperaturMatch[1]) {
      careInfo.temperatur = temperaturMatch[1].trim().replace(/^(- )?Temperatur:?\s*/i, '');
    }
    
    const beskarningMatch = cleanText.match(/Beskärning:([^.]+\.[^-]*)/i);
    if (beskarningMatch && beskarningMatch[1]) {
      careInfo.beskärning = beskarningMatch[1].trim().replace(/^(- )?Beskärning:?\s*/i, '');
    }
    
    const godslingMatch = cleanText.match(/Gödsling:([^.]+\.[^-]*)/i);
    if (godslingMatch && godslingMatch[1]) {
      careInfo.gödsling = godslingMatch[1].trim().replace(/^(- )?Gödsling:?\s*/i, '');
    }
    
    return careInfo;
  }, [t]);
  
  const formatPlantInfo = useCallback((text: string) => {
    if (!text) {
      return t('plantDetail.noSpecificInfo');
    }
    
    let formatted = text
      .replace(/^DEL 1 - INFO:|^INFO:/gi, '')
      .trim();
    
    if (!formatted || formatted.trim() === '') {
      return t('plantDetail.noSpecificInfo');
    }

    const sentences = formatted.split(/(?<=[.!?])\s+/);
    const paragraphs: string[] = [];
    let currentParagraph: string[] = [];

    const firstLineMatch = sentences[0]?.match(/^[^(]+\([^)]+\)/);
    if (firstLineMatch) {
      sentences.shift();
    }

    sentences.forEach((sentence, index) => {
      const trimmedSentence = sentence.trim();
      if (trimmedSentence) {
        if (
          trimmedSentence.toLowerCase().includes('dessa växter') ||
          trimmedSentence.toLowerCase().includes('kräver') ||
          trimmedSentence.toLowerCase().includes('populära')
        ) {
          if (currentParagraph.length > 0) {
            paragraphs.push(currentParagraph.join(' '));
            currentParagraph = [];
          }
        }
        currentParagraph.push(trimmedSentence);
      }
    });

    if (currentParagraph.length > 0) {
      paragraphs.push(currentParagraph.join(' '));
    }

    return paragraphs.join('\n\n');
  }, [t]);
  
  const translateContent = useCallback(async () => {
    if (language === 'sv') {
      const careInfo = formatCareInstructions(careInstructions);
      const info = formatPlantInfo(plantInfo);
      
      setFormattedCareInfo(careInfo);
      setFormattedPlantInfo(info);
      return;
    }
    
    try {
      setIsTranslating(true);
      
      const swedishCareInfo = {
        vattning: '',
        jord: '',
        temperatur: '',
        beskärning: '',
        gödsling: ''
      };
      
      if (careInstructions) {
        const cleanText = careInstructions
          .replace(/DEL \d+ - SKÖTSELRÅD:/gi, '')
          .replace(/SKÖTSELRÅD:/gi, '')
          .trim();
        
        const vattningMatch = cleanText.match(/Vattning:([^.]+\.[^-]*)/i);
        if (vattningMatch && vattningMatch[1]) {
          swedishCareInfo.vattning = vattningMatch[1].trim().replace(/^(- )?Vattning:?\s*/i, '');
        }
        
        const jordMatch = cleanText.match(/Jord:([^.]+\.[^-]*)/i);
        if (jordMatch && jordMatch[1]) {
          swedishCareInfo.jord = jordMatch[1].trim().replace(/^(- )?Jord:?\s*/i, '');
        }
        
        const temperaturMatch = cleanText.match(/Temperatur:([^.]+\.[^-]*)/i);
        if (temperaturMatch && temperaturMatch[1]) {
          swedishCareInfo.temperatur = temperaturMatch[1].trim().replace(/^(- )?Temperatur:?\s*/i, '');
        }
        
        const beskarningMatch = cleanText.match(/Beskärning:([^.]+\.[^-]*)/i);
        if (beskarningMatch && beskarningMatch[1]) {
          swedishCareInfo.beskärning = beskarningMatch[1].trim().replace(/^(- )?Beskärning:?\s*/i, '');
        }
        
        const godslingMatch = cleanText.match(/Gödsling:([^.]+\.[^-]*)/i);
        if (godslingMatch && godslingMatch[1]) {
          swedishCareInfo.gödsling = godslingMatch[1].trim().replace(/^(- )?Gödsling:?\s*/i, '');
        }
      }
      
      let swedishInfo = '';
      if (plantInfo) {
        let formatted = plantInfo
          .replace(/^DEL 1 - INFO:|^INFO:/gi, '')
          .trim();
        
        if (formatted && formatted.trim() !== '') {
          const sentences = formatted.split(/(?<=[.!?])\s+/);
          const paragraphs = [];
          let currentParagraph: string[] = [];

          const firstLineMatch = sentences[0]?.match(/^[^(]+\([^)]+\)/);
          if (firstLineMatch) {
            sentences.shift();
          }

          sentences.forEach((sentence) => {
            const trimmedSentence = sentence.trim();
            if (trimmedSentence) {
              if (
                trimmedSentence.toLowerCase().includes('dessa växter') ||
                trimmedSentence.toLowerCase().includes('kräver') ||
                trimmedSentence.toLowerCase().includes('populära')
              ) {
                if (currentParagraph.length > 0) {
                  paragraphs.push(currentParagraph.join(' '));
                  currentParagraph = [];
                }
              }
              currentParagraph.push(trimmedSentence);
            }
          });

          if (currentParagraph.length > 0) {
            paragraphs.push(currentParagraph.join(' '));
          }

          swedishInfo = paragraphs.join('\n\n');
        }
      }
      
      const translatedCareInfo = await translateCareInstructions(
        swedishCareInfo,
        'sv',
        language
      );
      
      const translatedInfo = await translatePlantInfo(swedishInfo, 'sv', language);
      
      setFormattedCareInfo(translatedCareInfo);
      setFormattedPlantInfo(translatedInfo);
    } catch (error) {
      console.error('Error translating content:', error);
      
      const careInfo = formatCareInstructions(careInstructions);
      const info = formatPlantInfo(plantInfo);
      
      setFormattedCareInfo(careInfo);
      setFormattedPlantInfo(info);
    } finally {
      setIsTranslating(false);
    }
  }, [language, careInstructions, plantInfo]);

  useEffect(() => {
    const loadPlantDetails = async () => {
      if (plantId) {
        const plant = await getPlantById(plantId);
        if (plant) {
          setIsFromCollection(true);
          if (plant.lastWatered) {
            setLastWatered(new Date(plant.lastWatered));
          }
          if (plant.nextWatering) {
            setNextWatering(new Date(plant.nextWatering));
          }
        }
      }
    };
    
    loadPlantDetails();
  }, [plantId]);

  useEffect(() => {
    if (plantInfo || careInstructions) {
      translateContent();
    }
  }, [language, translateContent]);

  useEffect(() => {
    try {
      let name = '';
      if (route.params?.plantName) {
        name = route.params.plantName;
      } else if (plantInfo) {
        // Extrahera växtnamn från plantInfo, liknande ResultScreen
        const nameMatch = plantInfo.match(/^(.*?)\s*\((.*?)\)/);
        if (nameMatch && nameMatch[1] && nameMatch[2]) {
          name = nameMatch[1].trim();
          setLatinName(nameMatch[2].trim());
        } else {
          const firstLine = plantInfo.split('\n')[0];
          name = firstLine.replace(/^(Art|Namn): /i, '').split('(')[0].trim();
        }
      }
      
      if (!name) {
        name = t('plantDetail.defaultName'); // Använd "Min växt" bara om vi inte har ett namn
      }

      setPlantName(name);
      
      // Sätt shortPlantName baserat på namn (utan latinsk del)
      const words = name.split(' ');
      if (words.length > 2) {
        setShortPlantName(words.slice(0, 2).join(' '));
      } else {
        setShortPlantName(name);
      }
      
      if (!isHeartPressed && !plantInfo && !route.params?.plantName) {
        navigation.navigate('Result', {
          imageUri,
          plantInfo: plantInfo || '',
          careInstructions: careInstructions || '',
        });
      }
    } catch (e) {
      console.error('Error in PlantDetailScreen useEffect:', e);
      setPlantName(t('plantDetail.defaultName'));
      setShortPlantName(t('plantDetail.defaultName'));
    }
  }, [plantInfo, route.params, t, navigation, isHeartPressed, imageUri, careInstructions]);

  const handleWaterPlant = async () => {
    if (plantId) {
      const updatedPlant = await updateWateringStatus(plantId);
      if (updatedPlant && updatedPlant.lastWatered) {
        setLastWatered(new Date(updatedPlant.lastWatered));
      }
      if (updatedPlant && updatedPlant.nextWatering) {
        setNextWatering(new Date(updatedPlant.nextWatering));
      }
    }
  };

  const renderContent = () => {
    if (isTranslating) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primaryGreen} />
          <Text style={styles.loadingText}>{t('plantDetail.translating')}</Text>
        </View>
      );
    }
    
    switch(activeTab) {
      case 'skötsel':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.careTitle}>{t('plantDetail.careInstructions')}</Text>
            
            <View style={styles.careCard}>
              <View style={styles.careIconContainer}>
                <Ionicons name="water-outline" size={22} color={COLORS.primaryGreen} />
              </View>
              <View style={styles.careTextContainer}>
                <Text style={styles.sectionTitle}>{t('careInstructions.watering')}</Text>
                <Text style={styles.sectionContent}>{formattedCareInfo.vattning || '-'}</Text>
              </View>
            </View>
            
            <View style={styles.careCard}>
              <View style={styles.careIconContainer}>
                <MaterialCommunityIcons name="flower-tulip-outline" size={22} color={COLORS.primaryGreen} />
              </View>
              <View style={styles.careTextContainer}>
                <Text style={styles.sectionTitle}>{t('careInstructions.soil')}</Text>
                <Text style={styles.sectionContent}>{formattedCareInfo.jord || '-'}</Text>
              </View>
            </View>
            
            <View style={styles.careCard}>
              <View style={styles.careIconContainer}>
                <MaterialCommunityIcons name="thermometer" size={22} color={COLORS.primaryGreen} />
              </View>
              <View style={styles.careTextContainer}>
                <Text style={styles.sectionTitle}>{t('careInstructions.temperature')}</Text>
                <Text style={styles.sectionContent}>{formattedCareInfo.temperatur || '-'}</Text>
              </View>
            </View>
            
            <View style={styles.careCard}>
              <View style={styles.careIconContainer}>
                <MaterialCommunityIcons name="scissors-cutting" size={22} color={COLORS.primaryGreen} />
              </View>
              <View style={styles.careTextContainer}>
                <Text style={styles.sectionTitle}>{t('careInstructions.pruning')}</Text>
                <Text style={styles.sectionContent}>{formattedCareInfo.beskärning || '-'}</Text>
              </View>
            </View>
            
            {formattedCareInfo.gödsling && (
              <View style={styles.careCard}>
                <View style={styles.careIconContainer}>
                  <MaterialCommunityIcons name="bottle-tonic" size={22} color={COLORS.primaryGreen} />
                </View>
                <View style={styles.careTextContainer}>
                  <Text style={styles.sectionTitle}>{t('careInstructions.fertilizing')}</Text>
                  <Text style={styles.sectionContent}>{formattedCareInfo.gödsling}</Text>
                </View>
              </View>
            )}
          </View>
        );
      case 'info':
        return (
          <View style={styles.tabContent}>
            <View style={styles.infoCard}>
              <Text style={styles.tabText}>{formattedPlantInfo}</Text>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.headerBackButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>{shortPlantName || t('plantDetail.plantInfo')}</Text>
        <View style={styles.menuButtonContainer}>
          <MenuButton light />
        </View>
      </View>
      
      <ScrollView style={styles.scrollView}>
        <Image 
          source={{ uri: imageUri }} 
          style={styles.heroImage}
          resizeMode="cover"
        />
        
        <View style={styles.content}>
          <View style={styles.plantCard}>
            <Text style={styles.plantName}>{shortPlantName || t('plantDetail.defaultName')}</Text>
            {latinName && <Text style={styles.latinName}>{latinName}</Text>}
            
            {isFromCollection && (
              <View style={styles.wateringSection}>
                <View style={styles.wateringTitleRow}>
                  <View style={styles.wateringIconContainer}>
                    <Ionicons name="water-outline" size={14} color={COLORS.primaryGreen} />
                  </View>
                  <Text style={styles.wateringTitle}>{t('plantDetail.wateringStatus')}</Text>
                </View>
                
                <View style={styles.wateringInfoContainer}>
                  {lastWatered && (
                    <View style={styles.wateringRow}>
                      <Text style={styles.wateringLabel}>{t('plantDetail.lastWatered')}:</Text>
                      <Text style={styles.wateringValue}>
                        {lastWatered.toLocaleDateString(language === 'sv' ? 'sv-SE' : 'en-US')}
                      </Text>
                    </View>
                  )}
                  
                  {nextWatering && (
                    <View style={styles.wateringRow}>
                      <Text style={styles.nextWateringLabel}>{t('plantDetail.nextWatering')}:</Text>
                      <Text style={styles.nextWateringDate}>
                        {nextWatering.toLocaleDateString(language === 'sv' ? 'sv-SE' : 'en-US')}
                      </Text>
                    </View>
                  )}
                </View>
                
                <TouchableOpacity 
                  style={styles.waterButton}
                  onPress={handleWaterPlant}
                >
                  <Ionicons name="water" size={14} color="white" style={styles.buttonIcon} />
                  <Text style={styles.waterButtonText}>{t('plantDetail.markAsWatered')}</Text>
                </TouchableOpacity>
              </View>
            )}
            
            <View style={styles.tabsContainer}>
              <TouchableOpacity 
                style={[
                  styles.tab,
                  activeTab === 'info' && styles.activeTab
                ]}
                onPress={() => setActiveTab('info')}
              >
                <Text 
                  style={[
                    styles.tabLabel,
                    activeTab === 'info' && styles.activeTabLabel
                  ]}
                >
                  {t('plantDetail.info')}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.tab,
                  activeTab === 'skötsel' && styles.activeTab
                ]}
                onPress={() => setActiveTab('skötsel')}
              >
                <Text 
                  style={[
                    styles.tabLabel,
                    activeTab === 'skötsel' && styles.activeTabLabel
                  ]}
                >
                  {t('plantDetail.care')}
                </Text>
              </TouchableOpacity>
            </View>
            
            {renderContent()}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.softCream,
  },
  header: {
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    height: 56,
  },
  headerBackButton: {
    position: 'absolute',
    left: SPACING.md,
    zIndex: 10,
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  menuButtonContainer: {
    position: 'absolute',
    right: SPACING.md,
    height: '100%',
    justifyContent: 'center',
    zIndex: 10,
  },
  scrollView: {
    flex: 1,
  },
  heroImage: {
    width: '100%',
    height: 300,
  },
  content: {
    padding: 0,
  },
  plantCard: {
    backgroundColor: 'white',
    borderRadius: 0,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  plantName: {
    ...TYPOGRAPHY.h1,
    marginBottom: 2,
    color: COLORS.inkBlack,
  },
  latinName: {
    ...TYPOGRAPHY.body,
    fontSize: 14,
    fontStyle: 'italic',
    color: '#666666',
    marginBottom: SPACING.md,
    letterSpacing: 0.2,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  tab: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginRight: SPACING.md,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primaryGreen,
  },
  tabLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkBlack,
  },
  activeTabLabel: {
    fontWeight: '600',
    color: COLORS.primaryGreen,
  },
  tabContent: {
    paddingTop: SPACING.md,
  },
  tabText: {
    ...TYPOGRAPHY.body,
    lineHeight: 24,
    color: COLORS.inkBlack,
  },
  careTitle: {
    ...TYPOGRAPHY.h2,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primaryGreen,
    marginBottom: SPACING.md,
  },
  careCard: {
    flexDirection: 'row',
    backgroundColor: '#F7F9F7',
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  infoCard: {
    backgroundColor: '#F7F9F7',
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  careIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(61, 127, 82, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  careTextContainer: {
    flex: 1,
  },
  sectionTitle: {
    ...TYPOGRAPHY.body,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primaryGreen,
    marginBottom: SPACING.xs,
  },
  sectionContent: {
    ...TYPOGRAPHY.body,
    lineHeight: 22,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    display: 'none',
  },
  backButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.button,
    alignSelf: 'flex-start',
    display: 'none',
  },
  wateringSection: {
    marginVertical: SPACING.sm,
    borderRadius: RADIUS.card,
    backgroundColor: '#F7F9F7',
    borderWidth: 1,
    borderColor: '#EAEEE9',
    marginBottom: SPACING.md,
  },
  wateringTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingBottom: 6,
  },
  wateringIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(61, 127, 82, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  wateringTitle: {
    ...TYPOGRAPHY.bodyMedium,
    fontSize: 14,
    color: COLORS.primaryGreen,
  },
  wateringInfoContainer: {
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#EAEEE9',
    padding: SPACING.md,
  },
  wateringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 26,
  },
  wateringLabel: {
    ...TYPOGRAPHY.body,
    color: '#757575',
    width: 120,
    fontSize: 13,
    marginRight: SPACING.sm,
  },
  wateringValue: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkBlack,
    fontSize: 13,
  },
  nextWateringLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.primaryGreen,
    fontSize: 15,
    fontWeight: '600',
    marginRight: SPACING.sm,
  },
  nextWateringDate: {
    ...TYPOGRAPHY.body,
    color: COLORS.primaryGreen,
    fontSize: 15,
    fontWeight: '600',
  },
  waterButton: {
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: -1,
    borderBottomLeftRadius: RADIUS.card,
    borderBottomRightRadius: RADIUS.card,
  },
  buttonIcon: {
    marginRight: 6,
  },
  waterButtonText: {
    ...TYPOGRAPHY.bodyMedium,
    fontSize: 14,
    color: 'white',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  loadingText: {
    marginTop: SPACING.sm,
    ...TYPOGRAPHY.body,
    color: COLORS.primaryGreen,
  },
});

export default PlantDetailScreen;