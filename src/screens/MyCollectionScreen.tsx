import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  Image, 
  FlatList, 
  TouchableOpacity, 
  Alert,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
  Animated,
  LayoutAnimation,
  UIManager,
  Platform,
  Easing,
  Modal
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../utils/theme';
import { SavedPlant, getPlantCollection, removePlantFromCollection } from '../utils/storage';
import MenuButton from '../components/Menu/MenuButton';
import { useTranslation } from '../hooks/useTranslation';
import { useLanguage } from '../utils/languageContext';
import { Ionicons } from '@expo/vector-icons';
import CameraComponent from '../components/Camera';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type MyCollectionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MyCollection'>;
  route: RouteProp<RootStackParamList, 'MyCollection'>;
};

const MyCollectionScreen: React.FC<MyCollectionScreenProps> = ({ navigation }) => {
  const [plants, setPlants] = useState<SavedPlant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);
  const { t } = useTranslation();
  const { language } = useLanguage();

  // Animation value for the floating button
  const floatingButtonAnim = useRef(new Animated.Value(0)).current;

  // Array to store animation values for each list item
  const listItemAnims = useRef<Animated.Value[]>([]);

  // Configure custom animation
  const configureLayoutAnimation = () => {
    LayoutAnimation.configureNext({
      duration: 300,
      create: { 
        type: LayoutAnimation.Types.easeInEaseOut, 
        property: LayoutAnimation.Properties.opacity,
      },
      update: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
      delete: { 
        type: LayoutAnimation.Types.easeInEaseOut, 
        property: LayoutAnimation.Properties.opacity,
      }
    });
  };

  // Hämta användarens växtsamling
  const fetchPlants = useCallback(async () => {
    try {
      setLoading(true);
      const plantCollection = await getPlantCollection();
      
      // Apply layout animation before updating state
      configureLayoutAnimation();
      setPlants(plantCollection);

      // Create animation values for each plant
      listItemAnims.current = plantCollection.map(() => new Animated.Value(0));

      // Animate list items with staggered delay
      Animated.stagger(
        60, 
        listItemAnims.current.map((anim) => 
          Animated.timing(anim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
            easing: Easing.out(Easing.quad)
          })
        )
      ).start();
    } catch (error) {
      console.error('Error fetching plants:', error);
      Alert.alert(t('common.error'), t('collection.fetchError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []); // Ta bort t från dependency-arrayen

  // Uppdatera när skärmen fokuseras så vi alltid visar senaste data
  useFocusEffect(
    useCallback(() => {
      fetchPlants();
      
      // Animate the floating button in
      Animated.spring(floatingButtonAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true
      }).start();
      
      return () => {
        // Reset animation value when screen loses focus
        floatingButtonAnim.setValue(0);
      };
    }, [fetchPlants, floatingButtonAnim])
  );

  // Pull-to-refresh funktion
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPlants();
  }, [fetchPlants]);

  // Ta bort en växt från samlingen
  const handleDeletePlant = (plant: SavedPlant) => {
    Alert.alert(
      t('collection.removePlant'),
      t('collection.removePlantConfirmation', { name: plant.name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { 
          text: t('collection.remove'), 
          style: 'destructive',
          onPress: async () => {
            try {
              // Apply layout animation before removal
              configureLayoutAnimation();
              await removePlantFromCollection(plant.id);
              fetchPlants(); 
            } catch (error) {
              Alert.alert(t('common.error'), t('collection.removeError'));
            }
          }
        }
      ]
    );
  };

  // Navigera till växtdetaljer
  const handleViewPlant = (plant: SavedPlant) => {
    navigation.navigate('PlantDetail', {
      plantId: plant.id,
      imageUri: plant.imageUri,
      base64Image: '', // Inte nödvändigt för sparade växter
      plantInfo: plant.plantInfo,
      careInstructions: plant.careInstructions
    });
  };

  // Öppna kameran direkt för att lägga till en ny växt
  const handleAddNewPlant = () => {
    setCameraVisible(true);
  };

  // Hantera stängning av kameran
  const handleCloseCamera = () => {
    setCameraVisible(false);
  };

  // Hantera bild som tagits med kameran
  const handlePictureTaken = (base64Image: string) => {
    setCameraVisible(false);
    
    // Skapa en lokal URI för bilden
    const imageUri = `data:image/jpeg;base64,${base64Image}`;
    
    // Navigera till Analysis-skärmen med bilden
    navigation.navigate('Analysis', {
      imageUri,
      base64Image,
    });
  };

  // Rendera varje växt-kort med animation
  const renderPlantCard = ({ item, index }: { item: SavedPlant; index: number }) => {
    // Get the animation value for this item or create one if needed
    const itemAnim = index < listItemAnims.current.length 
      ? listItemAnims.current[index]
      : new Animated.Value(1);
    
    // Calculate staggered entrance
    const translateY = itemAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [40, 0]
    });
    
    // Calculate opacity
    const opacity = itemAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1]
    });

    // Format date based on current language
    const dateFormat = language === 'sv' ? 'sv-SE' : 'en-US';
    const formattedDate = new Date(item.dateAdded).toLocaleDateString(dateFormat);

    return (
      <Animated.View 
        style={[
          styles.plantCard,
          {
            opacity,
            transform: [{ translateY }]
          }
        ]}
      >
        <TouchableOpacity 
          style={styles.cardTouchable}
          onPress={() => handleViewPlant(item)}
          activeOpacity={0.9}
        >
          <Image 
            source={{ uri: item.imageUri }} 
            style={styles.plantImage}
            resizeMode="cover"
          />
          <View style={styles.cardContent}>
            <Text style={styles.plantName}>{item.name}</Text>
            <Text style={styles.dateAdded}>
              {t('collection.added')}: {formattedDate}
            </Text>
            
            <View style={styles.deleteButtonContainer}>
              <TouchableOpacity 
                style={styles.deleteButton}
                onPress={(e) => {
                  e.stopPropagation(); // Förhindra att klicket bubblar till parent
                  handleDeletePlant(item);
                }}
              >
                <Ionicons name="trash" size={16} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.inkBlack} />
        </TouchableOpacity>
        <Text style={styles.title}>{t('collection.title')}</Text>
        <View style={styles.menuButtonContainer}>
          <MenuButton />
        </View>
      </View>
      
      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primaryGreen} />
          <Text style={styles.loadingText}>{t('collection.loading')}</Text>
        </View>
      ) : plants.length > 0 ? (
        <FlatList
          data={plants}
          renderItem={renderPlantCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              colors={[COLORS.primaryGreen]} 
            />
          }
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>{t('collection.emptyTitle')}</Text>
          <Text style={styles.emptyText}>
            {t('collection.emptyDescription')}
          </Text>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={handleAddNewPlant}
          >
            <Text style={styles.addButtonText}>{t('collection.addFirst')}</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {plants.length > 0 && (
        <Animated.View
          style={[
            styles.floatingButton,
            {
              transform: [
                {
                  scale: floatingButtonAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 1]
                  })
                }
              ]
            }
          ]}
        >
          <TouchableOpacity onPress={handleAddNewPlant}>
            <Ionicons name="camera" size={32} color="white" />
          </TouchableOpacity>
        </Animated.View>
      )}

      <Modal visible={cameraVisible} animationType="slide">
        <CameraComponent onClose={handleCloseCamera} onPictureTaken={handlePictureTaken} />
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.softCream,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.softCream,
    height: 56,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: SPACING.md,
    height: '100%',
    justifyContent: 'center',
    zIndex: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.inkBlack,
    textAlign: 'center',
  },
  menuButtonContainer: {
    position: 'absolute',
    right: SPACING.md,
    height: '100%',
    justifyContent: 'center',
    zIndex: 10,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.lg + 60, // Extra utrymme för floating button
  },
  plantCard: {
    backgroundColor: 'white',
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTouchable: {
    flex: 1,
    flexDirection: 'column',
  },
  plantImage: {
    width: '100%',
    height: 150,
  },
  cardContent: {
    padding: SPACING.md,
    position: 'relative',  // För att positionera delete-knappen absolut
  },
  plantName: {
    ...TYPOGRAPHY.h2,
    marginBottom: SPACING.xs,
    color: COLORS.inkBlack,
    paddingRight: 40, // Utrymme för delete-knappen
  },
  dateAdded: {
    ...TYPOGRAPHY.caption,
    color: '#666',
    marginBottom: SPACING.xs,
  },
  deleteButtonContainer: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
  },
  deleteButton: {
    backgroundColor: COLORS.errorRed,
    padding: SPACING.xs,
    borderRadius: 50, // Rund knapp
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkBlack,
    marginTop: SPACING.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.inkBlack,
    marginBottom: SPACING.md,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    textAlign: 'center',
    color: COLORS.inkBlack,
    marginBottom: SPACING.lg,
  },
  addButton: {
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.button,
    alignItems: 'center',
  },
  addButtonText: {
    ...TYPOGRAPHY.body,
    color: 'white',
    fontWeight: '600',
  },
  floatingButton: {
    position: 'absolute',
    bottom: SPACING.lg,
    right: SPACING.lg,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primaryGreen,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  floatingButtonText: {
    fontSize: 32,
    color: 'white',
    fontWeight: '400',
    lineHeight: 36,
  },
});

export default MyCollectionScreen;