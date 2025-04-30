import React, { useEffect, useState, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  Image, 
  Animated, 
  Easing,
  SafeAreaView
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { COLORS, SPACING, TYPOGRAPHY } from '../utils/theme';
import { analyzeImage } from '../utils/openai';
import MenuButton from '../components/Menu/MenuButton';

type AnalysisScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Analysis'>;
  route: RouteProp<RootStackParamList, 'Analysis'>;
};

const AnalysisScreen: React.FC<AnalysisScreenProps> = ({ navigation, route }) => {
  const { imageUri, base64Image } = route.params;
  const [progress, setProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const spinValue = useRef(new Animated.Value(0)).current;
  
  // Roterande animation för AI-avatar
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  // Starta animationen
  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1200, // 1.2s enligt specifikationen
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();
  }, []);

  // Simulera progress-uppdatering
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        // När vi nå 90%, vänta på faktiskt resultat från API
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + Math.random() * 10;
      });
    }, 500);

    return () => clearInterval(interval);
  }, []);

  // Faktisk analys med OpenAI
  useEffect(() => {
    const doAnalysis = async () => {
      try {
        const result = await analyzeImage(base64Image);
        
        // När analysen är klar, sätt progress till 100%
        setProgress(100);
        
        // Vänta lite så användaren hinner se 100% färdigt
        setTimeout(() => {
          navigation.replace('Result', { 
            imageUri,
            plantInfo: result.plantInfo,
            careInstructions: result.careInstructions
          });
        }, 500);
        
      } catch (err: any) {
        setError(err.message || 'Ett fel uppstod vid analys av växten');
        setAnalyzing(false);
      }
    };

    doAnalysis();
  }, [base64Image]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.menuButtonContainer}>
        <MenuButton light />
      </View>
      
      <View style={styles.content}>
        <Image 
          source={{ uri: imageUri }} 
          style={styles.image}
          resizeMode="cover"
        />
        
        <View style={styles.analysisContainer}>
          <Animated.View 
            style={[
              styles.avatarContainer,
              { transform: [{ rotate: spin }] }
            ]}
          >
            <Image 
              source={require('../../assets/icon.png')} 
              style={styles.avatar} 
              resizeMode="contain"
            />
          </Animated.View>
          
          <Text style={styles.progressText}>
            Analyserar din växt... {Math.round(progress)}%
          </Text>
          
          <View style={styles.progressBarContainer}>
            <View 
              style={[
                styles.progressBar, 
                { width: `${progress}%` }
              ]} 
            />
          </View>

          {error && (
            <Text style={styles.errorText}>
              {error}
            </Text>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryGreen,
  },
  content: {
    flex: 1,
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '50%',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  analysisContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: SPACING.lg,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 50,
    height: 50,
  },
  progressText: {
    ...TYPOGRAPHY.body,
    color: 'white',
    marginBottom: SPACING.md,
  },
  progressBarContainer: {
    width: '80%',
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.successMint,
  },
  errorText: {
    ...TYPOGRAPHY.body,
    color: COLORS.errorRed,
    backgroundColor: 'rgba(255,255,255,0.8)',
    padding: SPACING.md,
    borderRadius: 8,
    marginTop: SPACING.lg,
    textAlign: 'center',
  },
  menuButtonContainer: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    zIndex: 100,
  },
});

export default AnalysisScreen;