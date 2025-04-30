import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import OnboardingLayout from './OnboardingLayout';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';

type WelcomeScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Welcome'>;
};

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ navigation }) => {
  return (
    <OnboardingLayout
      title="Välkommen till Frodig"
      description="Identifiera växter, få exakta skötselråd och håll dem levande med hjälp av vår smarta AI."
      buttonText="Kom igång"
      onButtonPress={() => navigation.navigate('CameraPermission')}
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
    width: 200,
    height: 200,
  },
});

export default WelcomeScreen;