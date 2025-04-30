import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  Image, 
  Alert, 
  Modal,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated as RNAnimated,
  ScrollView,
  Dimensions,
  ImageBackground
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import CameraComponent from '../components/Camera';
import { saveApiKey, getApiKey } from '../utils/openai';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../utils/theme';
import MenuButton from '../components/Menu/MenuButton';
import { resetOnboarding } from '../utils/onboarding';
import { useTranslation } from '../hooks/useTranslation';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat, 
  withTiming,
  Easing
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Definiera typen för karusell-objektet utan title
interface CarouselItem {
  id: string;
  image: any; // För ImageRequireSource
}

// Fler bilder för jämnare flöde
const carouselImages: CarouselItem[] = [
  { id: '1', image: require('../../assets/carousel/plant1.jpg') },
  { id: '2', image: require('../../assets/carousel/plant2.jpg') },
  { id: '3', image: require('../../assets/carousel/plant1.jpg') },
  { id: '4', image: require('../../assets/carousel/plant2.jpg') },
  { id: '5', image: require('../../assets/carousel/plant1.jpg') },
  { id: '6', image: require('../../assets/carousel/plant2.jpg') },
  { id: '7', image: require('../../assets/carousel/plant1.jpg') },
  { id: '8', image: require('../../assets/carousel/plant2.jpg') },
];

type RootStackParamList = {
  Home: undefined;
  Analysis: { 
    imageUri: string; 
    base64Image: string;
  };
};

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isApiKeyModalVisible, setIsApiKeyModalVisible] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [showDebugOptions, setShowDebugOptions] = useState(false);
  const { t } = useTranslation();
  
  // Animation values för app animationer
  const logoScale = useRef(new RNAnimated.Value(0.9)).current;
  const leafRotation = useRef(new RNAnimated.Value(0)).current;
  const buttonScale = useRef(new RNAnimated.Value(1)).current;
  
  // Animation values för karusellen
  const scrollX = useSharedValue(0);
  
  useEffect(() => {
    checkApiKey();
    startAppAnimations();
    
    // Starta den automatiska sömlösa rullningen för karusellen
    scrollX.value = 0; // Börja från position 0
    scrollX.value = withRepeat(
      withTiming(-SCREEN_WIDTH * 4, { 
        duration: 30000, // Ökar till 30 sekunder för långsammare rullning (var 20000)
        easing: Easing.linear // Linjär easing för jämn hastighet
      }),
      -1, // Oändlig upprepning
      false // Ingen "bounce" effekt
    );
  }, []);

  const startAppAnimations = () => {
    // Logo animation
    RNAnimated.sequence([
      RNAnimated.timing(logoScale, {
        toValue: 1.05,
        duration: 800,
        useNativeDriver: true,
      }),
      RNAnimated.timing(logoScale, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      // Leaf animation
      RNAnimated.timing(leafRotation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Button pulse animation
    RNAnimated.sequence([
      RNAnimated.delay(1200),
      RNAnimated.timing(buttonScale, {
        toValue: 1.05,
        duration: 300,
        useNativeDriver: true,
      }),
      RNAnimated.timing(buttonScale, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };
  
  // Skapa animerad stil för kontinuerlig rullning av karusellen
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: scrollX.value }],
      display: 'flex',
      flexDirection: 'row',
    };
  });

  const checkApiKey = async () => {
    const key = await getApiKey();
    setHasApiKey(!!key);
    if (!key) {
      setTimeout(() => {
        setIsApiKeyModalVisible(true);
      }, 500);
    }
  };

  const handleSaveApiKey = async () => {
    if (apiKey.trim().length < 10) {
      Alert.alert(t('common.invalidApiKey'), t('common.enterValidApiKey'));
      return;
    }
    
    await saveApiKey(apiKey.trim());
    setHasApiKey(true);
    setIsApiKeyModalVisible(false);
    
    Alert.alert(
      t('common.done'), 
      t('common.apiKeySaved'),
      [{ text: t('common.ok') }]
    );
  };

  const handleOpenCamera = () => {
    if (!hasApiKey) {
      setIsApiKeyModalVisible(true);
      return;
    }
    setIsCameraOpen(true);
  };

  const handlePictureTaken = (base64Image: string) => {
    setIsCameraOpen(false);

    // Create a local URI for the image
    const imageUri = `data:image/jpeg;base64,${base64Image}`;
    
    // Navigate to the Analysis screen with the image
    navigation.navigate('Analysis', {
      imageUri,
      base64Image,
    });
  };

  const handleResetOnboarding = () => {
    Alert.alert(
      t('common.resetOnboarding'), 
      t('common.resetOnboardingConfirmation'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { 
          text: t('common.reset'), 
          style: 'destructive',
          onPress: async () => {
            await resetOnboarding();
            Alert.alert(
              t('common.done'), 
              t('common.onboardingReset'),
              [{ text: t('common.ok') }]
            );
          }
        }
      ]
    );
  };

  const toggleDebugOptions = () => {
    setShowDebugOptions(!showDebugOptions);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {/* Updated header to match ResultScreen */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('common.appName')}</Text>
        <View style={styles.menuButtonContainer}>
          <MenuButton light />
        </View>
      </View>
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Sömlös rullande karusell */}
        <View style={styles.carouselWrapper}>
          {/* Vänster gradient */}
          <LinearGradient
            colors={['rgba(247, 246, 241, 1)', 'rgba(247, 246, 241, 0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.2, y: 0 }}
            style={styles.gradientLeft}
          />
          
          {/* Höger gradient */}
          <LinearGradient
            colors={['rgba(247, 246, 241, 0)', 'rgba(247, 246, 241, 1)']}
            start={{ x: 0.8, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientRight}
          />
          
          {/* Container med overflow hidden för rullande bilder */}
          <View style={styles.carouselContainer}>
            <Animated.View style={animatedStyle}>
              {/* Dubbla upp bilderna för sömlös loop */}
              {[...carouselImages, ...carouselImages, ...carouselImages].map((item, index) => (
                <View key={`${item.id}-${index}`} style={styles.carouselItem}>
                  <Image 
                    source={item.image} 
                    style={styles.carouselImage}
                    resizeMode="cover"
                  />
                </View>
              ))}
            </Animated.View>
          </View>
        </View>

        <Text style={styles.welcomeText}>
          {t('home.welcomeMessage')}
        </Text>

        <Text style={styles.valueProposition}>
          Frodig hjälper dig identifiera och ta hand om dina växter – på bara några sekunder.
        </Text>

        <RNAnimated.View style={{
          transform: [{ scale: buttonScale }]
        }}>
          <TouchableOpacity 
            style={styles.cameraButton}
            onPress={handleOpenCamera}
          >
            <Text style={styles.buttonText}>{t('home.takePicture')}</Text>
          </TouchableOpacity>
        </RNAnimated.View>

        {/* Debug area that can be activated with a triple tap */}
        <TouchableOpacity 
          style={styles.debugArea}
          onPress={toggleDebugOptions}
          delayLongPress={1000}
          onLongPress={toggleDebugOptions}
        >
          <Text style={styles.versionText}>{t('common.appName')} v1.0.0</Text>
        </TouchableOpacity>

        {showDebugOptions && (
          <View style={styles.debugOptions}>
            <TouchableOpacity 
              style={styles.debugButton}
              onPress={handleResetOnboarding}
            >
              <Text style={styles.debugButtonText}>{t('common.resetOnboarding')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Camera Modal */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={isCameraOpen}
        onRequestClose={() => setIsCameraOpen(false)}
      >
        <CameraComponent 
          onPictureTaken={handlePictureTaken} 
          onClose={() => setIsCameraOpen(false)} 
        />
      </Modal>

      {/* API Key Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isApiKeyModalVisible}
        onRequestClose={() => setIsApiKeyModalVisible(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('common.openaiApiKey')}</Text>
            
            <Text style={styles.modalText}>
              {t('common.enterApiKeyDescription')}
            </Text>
            
            <TextInput
              style={styles.input}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="sk-..." 
              placeholderTextColor="#999"
              autoCapitalize="none"
              secureTextEntry={true}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setIsApiKeyModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveApiKey}
              >
                <Text style={styles.saveButtonText}>{t('common.save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  scrollContent: {
    alignItems: 'center',
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxl,
    width: '100%',
  },
  illustration: {
    width: '70%',
    height: 120,
    marginBottom: SPACING.md,
    opacity: 0.8,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: SPACING.md,
  },
  welcomeText: {
    ...TYPOGRAPHY.h1,
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: SPACING.md,
    color: COLORS.inkBlack,
    paddingHorizontal: SPACING.xl,
  },
  valueProposition: {
    ...TYPOGRAPHY.body,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: SPACING.xxl,
    color: COLORS.primaryGreen,
    paddingHorizontal: SPACING.xl,
  },
  cameraButton: {
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: 16,
    paddingHorizontal: SPACING.xl,
    borderRadius: 16,
    width: 260,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    marginBottom: SPACING.xl,
  },
  buttonText: {
    color: 'white',
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    fontSize: 18,
  },
  debugArea: {
    position: 'absolute',
    bottom: 10,
    alignItems: 'center',
    padding: 10,
    width: '100%',
  },
  versionText: {
    ...TYPOGRAPHY.caption,
    color: '#999',
  },
  debugOptions: {
    position: 'absolute',
    bottom: 40,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    width: '80%',
    alignItems: 'center',
  },
  debugButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  debugButtonText: {
    ...TYPOGRAPHY.caption,
    color: 'white',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: RADIUS.card,
    padding: SPACING.xl,
    width: '90%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    marginBottom: SPACING.md,
    color: COLORS.primaryGreen,
  },
  modalText: {
    ...TYPOGRAPHY.body,
    marginBottom: SPACING.lg,
    textAlign: 'center',
    color: COLORS.inkBlack,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: RADIUS.button,
    padding: SPACING.md,
    ...TYPOGRAPHY.body,
    marginBottom: SPACING.lg,
    backgroundColor: '#F9F9F9',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.button,
    minWidth: '45%',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#DDD',
  },
  cancelButtonText: {
    color: '#666',
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: COLORS.primaryGreen,
  },
  saveButtonText: {
    color: 'white',
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  carouselWrapper: {
    position: 'relative',
    width: SCREEN_WIDTH,
    height: 160,
    marginVertical: SPACING.lg,
    marginBottom: SPACING.xxl, // Ökar från xl till xxl för mer mellanrum
    overflow: 'hidden',
  },
  carouselContainer: {
    width: SCREEN_WIDTH,
    height: 160, // Minskad från 200 till 160
    overflow: 'hidden',
  },
  carouselItem: {
    width: SCREEN_WIDTH / 2.2, // Två bilder synliga samtidigt
    height: 160, // Minskad från 200 till 160
    marginHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  carouselImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  gradientLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 60,
    zIndex: 1,
  },
  gradientRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 60,
    zIndex: 1,
  },
});

export default HomeScreen;