import React, { useState, useEffect } from 'react';
import { StyleSheet, Platform, View, Image, Alert, BackHandler } from 'react-native';
import { Camera } from 'expo-camera';
import OnboardingLayout from './OnboardingLayout';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS } from '../../utils/theme';

type CameraPermissionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CameraPermission'>;
};

const CameraPermissionScreen: React.FC<CameraPermissionScreenProps> = ({ navigation }) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  // Lägg till en effekt för att kontrollera om användaren har avvisat kamerabehörigheten
  useEffect(() => {
    // Om vi redan vet att användaren har nekat behörighet, visa varningen igen
    if (hasPermission === false) {
      showCameraRequiredAlert();
    }
  }, [hasPermission]);

  // Visa varning om att kamerabehörighet är obligatorisk
  const showCameraRequiredAlert = () => {
    Alert.alert(
      'Kameraåtkomst krävs',
      'För att använda Frodig behöver du tillåta åtkomst till kameran. Appen används för att identifiera växter via fotografier.',
      [
        { 
          text: 'Försök igen', 
          onPress: requestCameraPermission 
        },
        {
          text: 'Öppna inställningar',
          onPress: () => {
            // På en riktig enhet skulle detta öppna app-inställningarna
            if (Platform.OS === 'ios') {
              // För iOS, Linking.openURL('app-settings:');
              console.log('Öppna iOS-inställningar');
            } else {
              // För Android, Linking.openSettings();
              console.log('Öppna Android-inställningar');
            }
          }
        }
      ],
      { cancelable: false }
    );
  };

  const requestCameraPermission = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    const granted = status === 'granted';
    setHasPermission(granted);
    
    if (granted) {
      // Endast fortsätt till nästa steg om behörigheten beviljats
      navigation.navigate('NotificationPermission');
    } else {
      // Visa obligatoriskt meddelande om att kamerabehörighet krävs
      showCameraRequiredAlert();
    }
  };

  return (
    <OnboardingLayout
      title="Tillåt åtkomst till kameran"
      description="Fota dina växter för att identifiera dem och få personliga skötselråd direkt i mobilen. Kameraåtkomst är nödvändigt för att kunna använda appen."
      buttonText="Tillåt kameraåtkomst"
      onButtonPress={requestCameraPermission}
    >
      <View style={styles.imageContainer}>
        <Image
          source={require('../../../assets/adaptive-icon.png')}
          style={styles.image}
          resizeMode="contain"
        />
      </View>
    </OnboardingLayout>
  );
};

const styles = StyleSheet.create({
  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 30,
    backgroundColor: COLORS.softCream,
  },
  image: {
    width: 160,
    height: 160,
  },
});

export default CameraPermissionScreen;