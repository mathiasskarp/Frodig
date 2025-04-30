import React, { ReactNode } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, StatusBar } from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING } from '../../utils/theme';

interface OnboardingLayoutProps {
  title: string;
  description: string;
  buttonText: string;
  onButtonPress: () => void;
  children?: ReactNode;
  secondaryButton?: {
    text: string;
    onPress: () => void;
  };
}

const OnboardingLayout: React.FC<OnboardingLayoutProps> = ({
  title,
  description,
  buttonText,
  onButtonPress,
  children,
  secondaryButton,
}) => {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.softCream} />
      
      <View style={styles.logoContainer}>
        <Text style={styles.logoText}>Frodig</Text>
      </View>
      
      <View style={styles.contentContainer}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        
        {children && <View style={styles.childrenContainer}>{children}</View>}
      </View>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={onButtonPress}>
          <Text style={styles.buttonText}>{buttonText}</Text>
        </TouchableOpacity>
        
        {secondaryButton && (
          <TouchableOpacity style={styles.secondaryButton} onPress={secondaryButton.onPress}>
            <Text style={styles.secondaryButtonText}>{secondaryButton.text}</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.softCream,
  },
  logoContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    alignItems: 'center',
  },
  logoText: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primaryGreen,
    marginBottom: SPACING.lg,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  childrenContainer: {
    marginTop: SPACING.xl,
    width: '100%',
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.inkBlack,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkBlack,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  buttonContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  button: {
    backgroundColor: COLORS.primaryGreen,
    borderRadius: 12,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  buttonText: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.softCream,
  },
  secondaryButton: {
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...TYPOGRAPHY.body,
    color: COLORS.primaryGreen,
  },
});

export default OnboardingLayout;