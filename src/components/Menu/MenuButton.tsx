import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
  Modal,
  Animated,
  TouchableWithoutFeedback,
  Dimensions,
  Alert,
  Platform
} from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '../../utils/theme';
import { resetOnboarding } from '../../utils/onboarding';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTranslation } from '../../hooks/useTranslation';

type MenuButtonProps = {
  light?: boolean; // Om menyn ska visas på mörk bakgrund
};

const { width, height } = Dimensions.get('window');

const MenuButton: React.FC<MenuButtonProps> = ({ light = false }) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const { t } = useTranslation();
  
  // Animation references
  const animation = useRef(new Animated.Value(0)).current;
  const backdropAnimation = useRef(new Animated.Value(0)).current;
  const menuItemsAnimation = useRef(new Animated.Value(0)).current;
  
  // Reset menu state when screen changes focus
  useEffect(() => {
    if (isFocused && menuVisible) {
      closeMenu();
    }
  }, [isFocused]);
  
  // Open menu with animations
  const openMenu = () => {
    // Reset animation values before opening
    animation.setValue(0);
    backdropAnimation.setValue(0);
    menuItemsAnimation.setValue(0);
    
    setMenuVisible(true);
  };
  
  // Close menu with animations
  const closeMenu = () => {
    // Start closing animations first
    Animated.parallel([
      Animated.timing(backdropAnimation, {
        toValue: 0,
        duration: 250,  // Slightly faster for subtle effect
        useNativeDriver: true,
      }),
      Animated.timing(animation, {
        toValue: 0,
        duration: 350,  // Give the main panel animation more time
        useNativeDriver: true,
      }),
      Animated.timing(menuItemsAnimation, {
        toValue: 0,
        duration: 150,  // Quicker fade out for items
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Only hide the menu after animations complete
      setMenuVisible(false);
    });
  };
  
  // Toggle menu
  const toggleMenu = () => {
    if (menuVisible) {
      closeMenu();
    } else {
      openMenu();
    }
  };
  
  // Run animations when menu visibility changes (only for opening)
  useEffect(() => {
    if (menuVisible) {
      // Open menu animations
      Animated.parallel([
        // Backdrop animation
        Animated.timing(backdropAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        // Main menu animation
        Animated.timing(animation, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        // Menu items staggered animation
        Animated.timing(menuItemsAnimation, {
          toValue: 1,
          duration: 500,
          delay: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [menuVisible]);
  
  // Menu slide-in animation
  const menuAnimatedStyle = {
    transform: [
      { translateX: animation.interpolate({
        inputRange: [0, 1],
        outputRange: [width, 0]
      })}
    ],
    opacity: animation.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0.8, 0.9, 1]  // Subtle fade in/out
    })
  };
  
  // Backdrop opacity animation
  const backdropStyle = {
    opacity: backdropAnimation,
  };
  
  // Menu items staggered animation
  const getMenuItemStyle = (index: number) => {
    return {
      opacity: menuItemsAnimation,
      transform: [
        { translateX: menuItemsAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0]  // More subtle slide for items
        })},
        { scale: menuItemsAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [0.95, 1]  // More subtle scale for items
        })}
      ]
    };
  };
  
  // Hantera navigering
  const navigateTo = (screen: string) => {
    closeMenu();
    setTimeout(() => {
      navigation.navigate(screen as never);
    }, 400);  // Wait for animation to complete
  };

  // Hantera utloggning
  const handleLogout = () => {
    closeMenu();
    
    setTimeout(() => {
      Alert.alert(
        t('menu.signOut'),
        t('menu.signOutConfirmation'),
        [
          {
            text: t('common.cancel'),
            style: 'cancel'
          },
          {
            text: t('menu.signOut'),
            style: 'destructive',
            onPress: async () => {
              // Reset onboarding status to bring back to sign-in screen
              await resetOnboarding();
              
              // Navigate back to the SignIn screen in the onboarding flow
              navigation.reset({
                index: 0,
                routes: [{ name: 'SignIn' as never }],
              });
            }
          }
        ]
      );
    }, 300);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.iconButton}
        onPress={toggleMenu}
        activeOpacity={0.7}
      >
        <View style={styles.menuIconContainer}>
          {/* Static hamburger menu icon (no animation) */}
          <View style={[styles.menuLine, light && styles.menuLineLight]} />
          <View style={[styles.menuLine, light && styles.menuLineLight]} />
          <View style={[styles.menuLine, light && styles.menuLineLight]} />
        </View>
      </TouchableOpacity>

      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="none"
        statusBarTranslucent={true}
        onRequestClose={closeMenu}
      >
        <View style={styles.modalContainer}>
          {/* Backdrop with touch handler to close menu */}
          <TouchableWithoutFeedback onPress={closeMenu}>
            <Animated.View style={[styles.backdrop, backdropStyle]} />
          </TouchableWithoutFeedback>
          
          {/* Main menu panel */}
          <Animated.View style={[styles.menuPanel, menuAnimatedStyle]}>
            <View style={styles.menuHeader}>
              <View style={styles.profileSection}>
                <View style={styles.profileImageContainer}>
                  <View style={styles.profileImage}>
                    <Text style={styles.profileInitial}>M</Text>
                  </View>
                </View>
                <Text style={styles.menuHeaderTitle}>{t('menu.myAccount')}</Text>
              </View>
              <TouchableOpacity 
                style={styles.closeButton} 
                onPress={closeMenu}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.menuContent}>
              {/* Min samling Menu Item */}
              <TouchableOpacity 
                onPress={() => navigateTo('MyCollection')}
                style={styles.menuItemContainer}
                activeOpacity={0.8}
              >
                <Animated.View style={[styles.menuCard, getMenuItemStyle(0)]}>
                  <View style={[styles.menuIconCircle, styles.collectionIconCircle]}>
                    <MaterialCommunityIcons 
                      name="flower" 
                      size={26} 
                      color={COLORS.leafAccent} 
                    />
                  </View>
                  <View style={styles.menuItemTextContainer}>
                    <Text style={styles.menuItemTitle}>{t('menu.myCollection')}</Text>
                    <Text style={styles.menuItemSubtitle}>{t('menu.myCollectionDescription')}</Text>
                  </View>
                </Animated.View>
              </TouchableOpacity>
              
              {/* Settings Menu Item */}
              <TouchableOpacity 
                onPress={() => navigateTo('Settings')}
                style={styles.menuItemContainer}
                activeOpacity={0.8}
              >
                <Animated.View style={[styles.menuCard, getMenuItemStyle(1)]}>
                  <View style={[styles.menuIconCircle, styles.settingsIconCircle]}>
                    <Ionicons 
                      name="settings-outline" 
                      size={24} 
                      color={COLORS.successMint} 
                    />
                  </View>
                  <View style={styles.menuItemTextContainer}>
                    <Text style={styles.menuItemTitle}>{t('menu.settings')}</Text>
                    <Text style={styles.menuItemSubtitle}>{t('menu.settingsDescription')}</Text>
                  </View>
                </Animated.View>
              </TouchableOpacity>
              
              {/* Logga ut Menu Item */}
              <TouchableOpacity 
                onPress={handleLogout}
                style={styles.menuItemContainer}
                activeOpacity={0.8}
              >
                <Animated.View style={[styles.menuCard, styles.logoutCard, getMenuItemStyle(2)]}>
                  <View style={[styles.menuIconCircle, styles.logoutIconCircle]}>
                    <MaterialCommunityIcons 
                      name="logout" 
                      size={26} 
                      color={COLORS.errorRed} 
                    />
                  </View>
                  <View style={styles.menuItemTextContainer}>
                    <Text style={[styles.menuItemTitle, styles.logoutText]}>{t('menu.signOut')}</Text>
                    <Text style={[styles.menuItemSubtitle, styles.logoutSubtitle]}>{t('menu.signOutDescription')}</Text>
                  </View>
                </Animated.View>
              </TouchableOpacity>
            </View>
            
            <Animated.View style={[styles.menuFooter, getMenuItemStyle(3)]}>
              <Text style={styles.versionText}>{t('common.appName')} v1.0.0</Text>
              <Text style={styles.copyrightText}>© 2025 {t('common.appName')} AB</Text>
            </Animated.View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  iconButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  menuIconContainer: {
    width: 24,
    height: 18,
    justifyContent: 'space-between',
  },
  menuLine: {
    width: '100%',
    height: 2,
    backgroundColor: COLORS.inkBlack,
    borderRadius: 4,
  },
  menuLineLight: {
    backgroundColor: 'white',
  },
  modalContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  menuPanel: {
    width: '85%',
    height: '100%',
    backgroundColor: COLORS.softCream,
    position: 'absolute',
    right: 0,
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 20,
    paddingHorizontal: 0,
    justifyContent: 'flex-start',
    flexDirection: 'column',
  },
  menuHeader: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImageContainer: {
    marginRight: SPACING.md,
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primaryGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitial: {
    ...TYPOGRAPHY.h2,
    color: 'white',
    fontSize: 22,
  },
  menuHeaderTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.inkBlack,
    fontSize: 22,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: COLORS.inkBlack,
    fontWeight: '300',
    marginTop: -2,
  },
  menuContent: {
    flex: 1,
    paddingTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  menuItemContainer: {
    marginBottom: SPACING.sm, // Reduced spacing between cards
  },
  menuCard: {
    backgroundColor: 'white',
    borderRadius: RADIUS.card,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  menuIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  collectionIconCircle: {
    backgroundColor: 'rgba(94, 123, 78, 0.1)', // COLORS.leafAccent with opacity
  },
  settingsIconCircle: {
    backgroundColor: 'rgba(153, 201, 160, 0.2)', // COLORS.successMint with opacity
  },
  logoutIconCircle: {
    backgroundColor: 'rgba(213, 72, 62, 0.1)', // COLORS.errorRed with opacity
  },
  flowerIcon: {
    fontSize: 24,
  },
  menuItemIcon: {
    width: 30,
    height: 30,
    tintColor: COLORS.leafAccent,
  },
  settingsIcon: {
    fontSize: 24,
  },
  logoutIcon: {
    fontSize: 24,
  },
  menuItemTextContainer: {
    flex: 1,
  },
  menuItemTitle: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.inkBlack,
    marginBottom: 2,
  },
  menuItemSubtitle: {
    ...TYPOGRAPHY.caption,
    color: 'rgba(26, 26, 26, 0.6)', // COLORS.inkBlack with opacity
  },
  logoutCard: {
    backgroundColor: 'rgba(213, 72, 62, 0.05)', // Very light red background
    borderWidth: 0, // Removed border to match screenshot
  },
  logoutText: {
    color: COLORS.errorRed,
  },
  logoutSubtitle: {
    color: 'rgba(213, 72, 62, 0.6)', // COLORS.errorRed with opacity
  },
  menuFooter: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    alignItems: 'center',
  },
  versionText: {
    ...TYPOGRAPHY.caption,
    color: 'rgba(26, 26, 26, 0.4)', // COLORS.inkBlack with opacity
    marginBottom: 4,
  },
  copyrightText: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: 'rgba(26, 26, 26, 0.4)', // COLORS.inkBlack with opacity
  },
});

export default MenuButton;