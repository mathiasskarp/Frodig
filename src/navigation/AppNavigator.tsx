import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import main screens
import HomeScreen from '../screens/HomeScreen';
import PlantDetailScreen from '../screens/PlantDetailScreen';
import AnalysisScreen from '../screens/AnalysisScreen';
import ResultScreen from '../screens/ResultScreen';
import MyCollectionScreen from '../screens/MyCollectionScreen';
import SettingsScreen from '../screens/SettingsScreen';

// Import onboarding screens
import WelcomeScreen from '../screens/Onboarding/WelcomeScreen';
import CameraPermissionScreen from '../screens/Onboarding/CameraPermissionScreen';
import NotificationPermissionScreen from '../screens/Onboarding/NotificationPermissionScreen';
import SignInScreen from '../screens/Onboarding/SignInScreen';
import CompletionScreen from '../screens/Onboarding/CompletionScreen';

// Import onboarding utilities
import { isOnboardingCompleted } from '../utils/onboarding';

// Dessa kommer att skapas senare
const TasksScreen = () => <></>;
const ExploreScreen = () => <></>;

// Define the root stack parameter list
export type RootStackParamList = {
  // Main screens
  Home: undefined;
  Analysis: { 
    imageUri: string;
    base64Image: string;
  };
  Result: { 
    imageUri: string;
    plantInfo: string;
    careInstructions: string;
    id?: string; // Add id property
  };
  PlantDetail: { 
    imageUri: string; 
    base64Image: string;
    plantInfo?: string;
    careInstructions?: string;
    plantId?: string;
    plantName?: string; // Add plantName property
    id?: string; // Add id property
  };
  MyCollection: undefined;
  Tasks: undefined;
  Explore: undefined;
  Settings: undefined;
  
  // Onboarding screens
  Welcome: undefined;
  CameraPermission: undefined;
  NotificationPermission: undefined;
  SignIn: undefined;
  Completion: undefined;
};

// Create the stack navigator
const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  const [isOnboardingComplete, setIsOnboardingComplete] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if onboarding has been completed before
    const checkOnboardingStatus = async () => {
      try {
        const completed = await isOnboardingCompleted();
        setIsOnboardingComplete(completed);
      } catch (error) {
        console.log('Error checking onboarding status', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkOnboardingStatus();
  }, []);

  if (isLoading) {
    // You could show a splash screen here
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={isOnboardingComplete ? "Home" : "Welcome"}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {/* Onboarding Flow */}
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="CameraPermission" component={CameraPermissionScreen} />
        <Stack.Screen name="NotificationPermission" component={NotificationPermissionScreen} />
        <Stack.Screen name="SignIn" component={SignInScreen} />
        <Stack.Screen name="Completion" component={CompletionScreen} />
        
        {/* Main App Flow */}
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Analysis" component={AnalysisScreen} />
        <Stack.Screen name="Result" component={ResultScreen} />
        <Stack.Screen name="PlantDetail" component={PlantDetailScreen} />
        <Stack.Screen name="MyCollection" component={MyCollectionScreen} />
        <Stack.Screen name="Tasks" component={TasksScreen} />
        <Stack.Screen name="Explore" component={ExploreScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;