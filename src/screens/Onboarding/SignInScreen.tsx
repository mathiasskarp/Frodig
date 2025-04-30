import React from 'react';
import { StyleSheet, View, TouchableOpacity, Image, Text } from 'react-native';
import OnboardingLayout from './OnboardingLayout';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../utils/theme';

type SignInScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'SignIn'>;
};

const SignInScreen: React.FC<SignInScreenProps> = ({ navigation }) => {
  const handleSignIn = (method: string) => {
    // Here you would implement the specific sign-in logic
    console.log(`Sign in with ${method}`);
    // For now, we'll just proceed to the completion screen
    navigation.navigate('Completion');
  };

  const handleSkip = () => {
    // Skip sign-in and proceed to completion
    navigation.navigate('Completion');
  };

  // Development function to restart the onboarding flow
  const handleRestartOnboarding = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Welcome' }]
    });
  };

  return (
    <OnboardingLayout
      title="Logga in eller 
      skapa konto"
      description="Logga in eller skapa ett konto för att spara dina växter och komma åt dem från olika enheter."
      buttonText="Logga in med e-post"
      onButtonPress={() => handleSignIn('email')}
      secondaryButton={{
        text: 'Hoppa över och fortsätt utan konto',
        onPress: handleSkip,
      }}
    >
      <View style={styles.authButtonsContainer}>
        <TouchableOpacity
          style={styles.authButton}
          onPress={() => handleSignIn('Apple')}
        >
          <Image
            source={{ uri: 'https://developer.apple.com/assets/elements/icons/sign-in-with-apple/sign-in-with-apple-black-100x100.png' }}
            style={styles.authIcon}
            resizeMode="contain"
          />
          <Text style={styles.authButtonText}>Logga in med Apple</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.authButton}
          onPress={() => handleSignIn('Google')}
        >
          <Image
            source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }}
            style={styles.authIcon}
            resizeMode="contain"
          />
          <Text style={styles.authButtonText}>Logga in med Google</Text>
        </TouchableOpacity>
        
        {/* Development button to restart onboarding */}
        <TouchableOpacity
          style={styles.devButton}
          onPress={handleRestartOnboarding}
        >
          <Text style={styles.devButtonText}>🔄 Starta om från första skärmen (dev)</Text>
        </TouchableOpacity>
      </View>
    </OnboardingLayout>
  );
};

const styles = StyleSheet.create({
  authButtonsContainer: {
    width: '100%',
    marginBottom: SPACING.lg,
  },
  authButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: RADIUS.button,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  authIcon: {
    width: 24,
    height: 24,
    marginRight: SPACING.md,
  },
  authButtonText: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.inkBlack,
  },
  devButton: {
    marginTop: SPACING.xl,
    padding: SPACING.sm,
    backgroundColor: '#f0f0f0',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#999',
    alignItems: 'center',
  },
  devButtonText: {
    ...TYPOGRAPHY.caption,
    color: '#666',
  },
});

export default SignInScreen;