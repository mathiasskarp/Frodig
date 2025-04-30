import React from 'react';
import { StyleSheet, Platform, View, Image } from 'react-native';
import * as Notifications from 'expo-notifications';
import OnboardingLayout from './OnboardingLayout';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS } from '../../utils/theme';

type NotificationPermissionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'NotificationPermission'>;
};

const NotificationPermissionScreen: React.FC<NotificationPermissionScreenProps> = ({ navigation }) => {
  const requestNotificationPermission = async () => {
    if (Platform.OS === 'android') {
      // Android doesn't need explicit permission for notifications
      navigation.navigate('SignIn');
      return;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    // Move to next screen regardless of permission result
    navigation.navigate('SignIn');
  };

  return (
    <OnboardingLayout
      title="Aktivera påminnelser"
      description="Få regelbundna påminnelser när det är dags att vattna eller vårda dina växter."
      buttonText="Aktivera påminnelser"
      onButtonPress={requestNotificationPermission}
      secondaryButton={{
        text: "Hoppa över",
        onPress: () => navigation.navigate('SignIn')
      }}
    >
      <View style={styles.imageContainer}>
        <Image
          source={require('../../../assets/splash-icon.png')}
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
  },
});

export default NotificationPermissionScreen;