import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { COLORS, SPACING, RADIUS } from '../utils/theme';
import * as Device from 'expo-device';

interface CameraProps {
  onPictureTaken: (base64Image: string) => void;
  onClose: () => void;
}

const CameraComponent: React.FC<CameraProps> = ({ onPictureTaken, onClose }) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSimulator, setIsSimulator] = useState<boolean>(false);

  // Check if running on simulator
  const checkIsSimulator = (): boolean => {
    if (Platform.OS === 'ios') {
      // More reliable simulator check for iOS
      return Platform.constants.systemName ? 
             Platform.constants.systemName.toLowerCase().includes('simulator') : false;
    } else if (Platform.OS === 'android') {
      // Android simulator check (not 100% accurate)
      return !(/^\d+$/.test(Platform.constants.Serial || ''));
    }
    return false;
  };

  const openCamera = async () => {
    setIsLoading(true);
    
    try {
      // Använd både vår egen metod och Device.isDevice för att kontrollera om det är en simulator
      const isDeviceSimulator = checkIsSimulator();
      const isRealDevice = Device.isDevice;
      
      if (isDeviceSimulator || !isRealDevice) {
        setIsSimulator(true);
        setIsLoading(false);
        return;
      }

      // Request camera permissions
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Kameratillstånd',
          'Vi behöver kamerabehörighet för att ta bilder av växter.',
          [{ text: 'OK', onPress: onClose }]
        );
        return;
      }
      
      // Launch camera
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedImage = result.assets[0];
        
        // Resize and compress image to reduce file size before sending to API
        const manipulatedImage = await ImageManipulator.manipulateAsync(
          selectedImage.uri,
          [{ resize: { width: 800 } }],
          { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );
        
        if (manipulatedImage.base64) {
          onPictureTaken(manipulatedImage.base64);
        }
      } else {
        // User cancelled camera
        onClose();
      }
    } catch (error) {
      console.error('Error opening camera:', error);
      setIsSimulator(true); // Assume simulator if error occurs
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Simulate image selection for testing in simulator
  const simulatePhotoSelection = async () => {
    try {
      setIsLoading(true);
      
      // Use image picker to select from library instead
      const result = await ImagePicker.launchImageLibraryAsync({
        // Använder endast de egenskaper som definitivt finns
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedImage = result.assets[0];
        
        // If base64 is not available, get it via ImageManipulator
        if (!selectedImage.base64) {
          const manipulatedImage = await ImageManipulator.manipulateAsync(
            selectedImage.uri,
            [{ resize: { width: 800 } }],
            { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
          );
          
          if (manipulatedImage.base64) {
            onPictureTaken(manipulatedImage.base64);
          }
        } else {
          onPictureTaken(selectedImage.base64);
        }
      } else {
        // User cancelled selection
        onClose();
      }
    } catch (error) {
      Alert.alert('Fel', 'Kunde inte välja bild. Försök igen.');
      console.error('Error picking image:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Open camera immediately when component mounts
  React.useEffect(() => {
    openCamera();
  }, []);

  // Simulator view with option to pick from library instead
  if (isSimulator) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Simulatorläge</Text>
        <Text style={styles.text}>Kameran är inte tillgänglig i simulatorn.</Text>
        <Text style={styles.text}>Du kan välja en bild från ditt bildbibliotek istället:</Text>
        <TouchableOpacity 
          style={styles.bigButton} 
          onPress={simulatePhotoSelection}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Välj från bildbiblioteket</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={onClose}>
          <Text style={styles.buttonText}>Avbryt</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Loading view while opening camera
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.primaryGreen} />
      <Text style={styles.text}>Öppnar kameran...</Text>
      <TouchableOpacity style={styles.button} onPress={onClose}>
        <Text style={styles.buttonText}>Avbryt</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  title: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: SPACING.md,
  },
  button: {
    backgroundColor: COLORS.primaryGreen,
    padding: SPACING.md,
    borderRadius: RADIUS.button,
    marginTop: SPACING.lg,
    alignItems: 'center',
    minWidth: 120,
  },
  bigButton: {
    backgroundColor: COLORS.primaryGreen,
    padding: SPACING.lg,
    borderRadius: RADIUS.button,
    marginTop: SPACING.xl,
    alignItems: 'center',
    minWidth: 250,
  },
  buttonText: {
    fontSize: 18,
    color: 'white',
    textAlign: 'center',
  },
  text: {
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  }
});

export default CameraComponent;