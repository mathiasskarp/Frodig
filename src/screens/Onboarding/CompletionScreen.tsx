import React from 'react';
import { StyleSheet, View, Image } from 'react-native';
import OnboardingLayout from './OnboardingLayout';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS } from '../../utils/theme';
import { completeOnboarding } from '../../utils/onboarding';

type CompletionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Completion'>;
};

const CompletionScreen: React.FC<CompletionScreenProps> = ({ navigation }) => {
  const handleComplete = async () => {
    // Mark onboarding as completed using our utility function
    await completeOnboarding();
    
    // Navigate to Home screen and reset navigation stack
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  };

  return (
    <OnboardingLayout
      title="Allt är klart"
      description="Du kan nu börja använda Frodig. Fotografera en växt för att sätta igång."
      buttonText="Börja använda appen"
      onButtonPress={handleComplete}
    >
      <View style={styles.imageContainer}>
        <Image
          source={require('../../../assets/icon.png')}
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
  },
  image: {
    width: 160,
    height: 160,
    tintColor: COLORS.leafAccent,
  },
});

export default CompletionScreen;