import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  Platform,
  Linking,
  AppState,
  AppStateStatus
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '../utils/theme';
import MenuButton from '../components/Menu/MenuButton';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { resetOnboarding } from '../utils/onboarding';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from '../hooks/useTranslation';

type RootStackParamList = {
  Home: undefined;
  SignIn: undefined;
};

type SettingsScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

// Key for storing notification preferences
const NOTIFICATION_ENABLED_KEY = 'notification_enabled';

const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const { t } = useTranslation();
  
  // App state monitoring to detect when coming back from settings
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);

  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    // When app comes back to foreground, check notification permission status
    if (nextAppState === 'active') {
      checkNotificationPermissions();
    }
  };
  
  // Load notification settings when the component mounts
  useEffect(() => {
    loadNotificationSettings();
    checkNotificationPermissions();
  }, []);
  
  // Check notification permissions and sync UI
  const checkNotificationPermissions = async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      const isGranted = status === 'granted';
      setHasPermission(isGranted);
      
      // Always sync the UI state with the actual permission status
      // If permissions are NOT granted, ensure the switch is OFF
      if (!isGranted) {
        setNotificationsEnabled(false);
        await AsyncStorage.setItem(NOTIFICATION_ENABLED_KEY, 'false');
      } else {
        // If permissions ARE granted, ensure switch is ON
        setNotificationsEnabled(true);
        await AsyncStorage.setItem(NOTIFICATION_ENABLED_KEY, 'true');
      }
    } catch (error) {
      console.error('Error checking notification permissions:', error);
      setHasPermission(false);
    }
  };
  
  // Load notification settings from AsyncStorage and check system permission
  const loadNotificationSettings = async () => {
    try {
      // First check actual system permission - this is the source of truth
      const { status } = await Notifications.getPermissionsAsync();
      const isGranted = status === 'granted';
      setHasPermission(isGranted);
      
      // Always set UI based on actual system permissions
      setNotificationsEnabled(isGranted);
      
      // Update stored preference to match system state
      await AsyncStorage.setItem(NOTIFICATION_ENABLED_KEY, isGranted.toString());
    } catch (error) {
      console.error('Failed to load notification settings:', error);
    }
  };
  
  // Open app settings for iOS
  const openAppSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };
  
  // Handle notification toggle
  const handleToggleNotifications = async (value: boolean) => {
    try {
      if (value) {
        // Request notification permissions if enabling
        const { status: currentStatus } = await Notifications.getPermissionsAsync();
        
        if (currentStatus !== 'granted') {
          const { status: newStatus } = await Notifications.requestPermissionsAsync({
            ios: {
              allowAlert: true,
              allowBadge: true,
              allowSound: true,
              allowDisplayInCarPlay: false,
              allowCriticalAlerts: false,
              provideAppNotificationSettings: true,
              allowProvisional: true,
            }
          });
          
          if (newStatus !== 'granted') {
            // Permission denied, show alert with option to open settings
            Alert.alert(
              t('permissionsMissing'),
              t('notificationsPermissionsDescription'),
              [
                { text: t('cancel'), style: 'cancel' },
                { 
                  text: t('openSettings'), 
                  onPress: openAppSettings 
                }
              ]
            );
            setNotificationsEnabled(false);
            await AsyncStorage.setItem(NOTIFICATION_ENABLED_KEY, 'false');
            return;
          }
          
          setHasPermission(true);
        }
        
        // Register for push notifications on iOS
        if (Platform.OS === 'ios') {
          try {
            const { data: token } = await Notifications.getExpoPushTokenAsync();
            
            if (token) {
              // Here you would send this token to your server
              console.log('Push token:', token);
            }
          } catch (err) {
            console.log('Error getting push token', err);
          }
        }
        
        // Schedule an example notification
        if (__DEV__) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: t('notificationsEnabled'),
              body: t('notificationsEnabledDescription'),
              sound: true, // Important for iOS
            },
            trigger: null, // Deliver immediately
          });
        }
      } else {
        // User is trying to turn OFF notifications - direct to iOS settings
        if (Platform.OS === 'ios') {
          Alert.alert(
            t('disableNotifications'),
            t('disableNotificationsDescription'),
            [
              { text: t('cancel'), style: 'cancel' },
              { 
                text: t('openSettings'), 
                onPress: openAppSettings 
              }
            ]
          );
          // Don't update the switch state - keep it ON since we don't know if they'll actually turn off notifications
          return;
        }
        
        // For Android, we can handle disabling within the app
        setNotificationsEnabled(false);
        await AsyncStorage.setItem(NOTIFICATION_ENABLED_KEY, 'false');
      }
      
      // Update the state and save to storage (only reached if turning ON, or on Android)
      setNotificationsEnabled(value);
      await AsyncStorage.setItem(NOTIFICATION_ENABLED_KEY, value.toString());
      
    } catch (error) {
      console.error('Failed to handle notification toggle:', error);
      Alert.alert(
        t('somethingWentWrong'),
        t('notificationsSettingsError')
      );
    }
  };
  
  // Handle delete account action
  const handleDeleteAccount = () => {
    Alert.alert(
      t('settings.deleteAccountTitle'),
      t('settings.deleteAccountMessage'),
      [
        {
          text: t('common.cancel'),
          style: 'cancel',
        },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            // Here you would implement the actual account deletion logic
            
            // Reset onboarding status to ensure we go through onboarding again
            await resetOnboarding();
            
            Alert.alert(t('settings.deleteAccountTitle'), t('settings.deleteAccountMessage'));
            
            // Navigate to SignIn screen instead of Home
            navigation.reset({
              index: 0,
              routes: [{ name: 'SignIn' }],
            });
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('settings.title')}</Text>
        <View style={styles.rightHeaderPlaceholder} />
      </View>
      
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          {/* Account Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.account')}</Text>
            
            <View style={styles.settingsCard}>
              <TouchableOpacity 
                style={styles.settingRow}
                onPress={handleDeleteAccount}
              >
                <Text style={styles.settingText}>{t('settings.deleteAccount')}</Text>
                <Ionicons name="trash-outline" size={22} color={COLORS.errorRed} />
              </TouchableOpacity>
            </View>
          </View>
          
          {/* Notifications Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.notifications')}</Text>
            
            <View style={styles.settingsCard}>
              <View style={styles.settingRow}>
                <View style={styles.settingTextContainer}>
                  <Text style={styles.settingText}>{t('settings.enableNotifications')}</Text>
                  <Text style={styles.settingDescription}>
                    {Platform.OS === 'ios' ? t('settings.notificationWarning') : ''}
                  </Text>
                </View>
                
                <Switch
                  value={notificationsEnabled}
                  onValueChange={handleToggleNotifications}
                  trackColor={{ false: '#E0E0E0', true: 'rgba(94, 123, 78, 0.4)' }}
                  thumbColor={notificationsEnabled ? COLORS.primaryGreen : '#FFF'}
                  ios_backgroundColor="#E0E0E0"
                  disabled={Platform.OS === 'ios' && !hasPermission}
                />
              </View>
              
              {Platform.OS === 'ios' && !hasPermission && (
                <TouchableOpacity 
                  style={styles.notificationWarningContainer}
                  onPress={openAppSettings}
                >
                  <View style={styles.warningIconContainer}>
                    <Ionicons name="warning-outline" size={18} color="#FF9500" />
                  </View>
                  <Text style={styles.notificationWarningText}>
                    {t('settings.notificationWarning')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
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
    justifyContent: 'space-between',
    position: 'relative',
    height: 56,
  },
  backButton: {
    padding: SPACING.xs,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  rightHeaderPlaceholder: {
    width: 30,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.inkBlack,
    marginBottom: SPACING.sm,
    paddingLeft: SPACING.xs,
  },
  settingsCard: {
    backgroundColor: 'white',
    borderRadius: RADIUS.card,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  settingTextContainer: {
    flex: 1,
    paddingRight: SPACING.md,
  },
  settingText: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkBlack,
  },
  settingDescription: {
    ...TYPOGRAPHY.caption,
    color: '#666666',
    marginTop: 2,
  },
  deleteAccount: {
    color: COLORS.errorRed,
  },
  notificationWarningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  warningIconContainer: {
    marginRight: SPACING.sm,
  },
  notificationWarningText: {
    ...TYPOGRAPHY.caption,
    color: '#FF9500',
    flex: 1,
  }
});

export default SettingsScreen;