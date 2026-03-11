import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Animated
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from '../store/authStore';
import { API_URL } from '../config/api';

export default function ScanScreen({ navigation }) {
  // State for Camera & Permissions
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  
  // State for UI & Logic
  const [photoUri, setPhotoUri] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);

  // Get token from Zustand
  const token = useAuthStore(state => state.token);

  // --- Dynamic Loading Texts ---
  const loadingTexts = [
    "กำลังส่งรูปให้ AI...",
    "วิเคราะห์ส่วนผสม...",
    "คำนวณแคลอรี...",
    "จัดเตรียมผลลัพธ์..."
  ];
  const [loadingTextIdx, setLoadingTextIdx] = useState(0);

  useEffect(() => {
    let interval;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setLoadingTextIdx((prev) => (prev + 1) % loadingTexts.length);
      }, 1500); // Rotate text every 1.5s
    } else {
      setLoadingTextIdx(0);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // --- Custom Toast Config ---
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const toastAnimY = useRef(new Animated.Value(-100)).current;

  const showToast = (message) => {
    setToastMessage(message);
    setToastVisible(true);
    Animated.spring(toastAnimY, {
      toValue: Platform.OS === 'ios' ? 60 : 40,
      useNativeDriver: true,
      bounciness: 12
    }).start();

    // Auto hide after 3 seconds
    setTimeout(() => {
      Animated.timing(toastAnimY, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true
      }).start(() => {
        setToastVisible(false);
        setPhotoUri(null); // Reset camera after error
      });
    }, 3000);
  };

  useEffect(() => {
    // Optionally request photo library permissions on mount
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Sorry, we need camera roll permissions to make this work!');
        }
      }
    })();
  }, []);

  if (!permission) {
    // Camera permissions are still loading.
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    // Camera permissions are not granted yet.
    return (
      <View style={styles.permissionContainer}>
        <Text style={{ textAlign: 'center', marginBottom: 20 }}>
          We need your permission to show the camera
        </Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- Actions ---

  // 1. Capture Photo from Camera
  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
        setPhotoUri(photo.uri);
        analyzeFood(photo.uri);
      } catch (error) {
        Alert.alert('Error', 'Failed to take picture. Please try again.');
      }
    }
  };

  // 2. Pick Image from Gallery
  const pickImage = async () => {
    try {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPhotoUri(result.assets[0].uri);
        analyzeFood(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image from gallery.');
    }
  };

  // 3. Send to Backend API (Phase 2 Integration)
  const analyzeFood = async (uri) => {
    setIsAnalyzing(true);
    
    // Create FormData for the image
    const formData = new FormData();
    const filename = uri.split('/').pop() || 'photo.jpg';
    
    // Infer the type of the image
    const match = /\.(\w+)$/.exec(filename);
    let type = match ? `image/${match[1]}` : `image`;
    if (type === 'image/jpg') type = 'image/jpeg';

    formData.append('image', {
      uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
      name: filename,
      type: type
    });

    try {
      const response = await fetch(`${API_URL}/food/analyze`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          // IMPORTANT: Do not set Content-Type manually when using FormData in React Native.
          // fetch will automatically set it to multipart/form-data with the correct boundary.
        },
        body: formData,
      });

      // Instead of parsing directly, read as text first to avoid unexpected HTML crashes
      const responseText = await response.text();
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (err) {
        console.error("Backend Error Response:", responseText);
        let errorSnippet = responseText.substring(0, 100).replace(/\n/g, '');
        throw new Error(`การตั้งค่าเครือข่ายเซิร์ฟเวอร์ผิดพลาด: ${errorSnippet}...`);
      }

      if (!response.ok) {
        throw new Error(data.message || 'Failed to analyze image');
      }

      if (data.isFood === false) {
        showToast('มองไม่เห็นอาหารในรูปภาพ ลองถ่ายใหม่อีกครั้งนะ 😅');
      } else {
        setResult(data);
        setShowResultModal(true);
      }

    } catch (error) {
      console.error(error);
      Alert.alert('Network Error', 'Failed to connect to the AI server. ' + error.message);
      setPhotoUri(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startOver = () => {
    setShowResultModal(false);
    setResult(null);
    setPhotoUri(null);
  };

  // 4. Save Meal to Today's Diary (Phase 4)
  const saveMeal = async () => {
    if (!result) return;
    
    try {
      const response = await fetch(`${API_URL}/diary`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: result.name,
          calories: result.calories,
          macros: result.macros
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save meal');
      }

      Alert.alert('สำเร็จ! 🎉', 'บันทึกมื้ออาหารเรียบร้อยแล้ว', [
        { 
          text: 'OK', 
          onPress: () => {
            startOver();
            navigation.navigate('Dashboard'); // Go back to the unified Home Tab
          } 
        }
      ]);
      
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่');
    }
  };

  // --- Rendering UI ---

  return (
    <View style={styles.container}>
      {/* Custom Error Toast */}
      {toastVisible && (
        <Animated.View style={[styles.toastContainer, { transform: [{ translateY: toastAnimY }] }]}>
          <Ionicons name="warning" size={24} color="#FFFFFF" style={{ marginRight: 12 }} />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Animated.View>
      )}

      {/* Top Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Scan Meal</Text>
      </View>

      {/* Main Preview Area */}
      <View style={styles.previewContainer}>
        {photoUri ? (
          // Captured Image Preview
          <Image source={{ uri: photoUri }} style={styles.camera} />
        ) : (
          // Live Camera Preview
          <CameraView 
            style={styles.camera} 
            facing="back" 
            ref={cameraRef}
          />
        )}

        {/* Loading Overlay */}
        {isAnalyzing && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#10B981" />
            <Text style={styles.loadingText}>{loadingTexts[loadingTextIdx]}</Text>
          </View>
        )}
      </View>

      {/* Bottom Controls Area */}
      <View style={styles.controlsContainer}>
        {!isAnalyzing && !photoUri && (
          <View style={styles.actionsWrapper}>
            {/* Gallery Button */}
            <TouchableOpacity style={styles.iconButton} onPress={pickImage}>
              <Ionicons name="images" size={28} color="#64748B" />
              <Text style={styles.iconButtonText}>Gallery</Text>
            </TouchableOpacity>

            {/* Main Capture Button */}
            <View style={styles.captureButtonWrapper}>
              <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
                <View style={styles.captureButtonInner} />
              </TouchableOpacity>
            </View>

            {/* Spacer for symmetry or extra button */}
            <View style={{ width: 60 }} />
          </View>
        )}
      </View>

      {/* AI Result Bottom Sheet Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showResultModal}
        onRequestClose={startOver}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            
            {/* Result Header */}
            <Text style={styles.resultTitle}>{result?.name}</Text>
            <View style={styles.calorieBadge}>
              <Text style={styles.calorieText}>{result?.calories} kcal</Text>
            </View>

            {/* Macros Section */}
            <Text style={styles.sectionTitle}>Macros Breakdown</Text>
            <View style={styles.macrosContainer}>
              <View style={styles.macroCard}>
                <Text style={styles.macroValue}>{result?.macros?.protein}g</Text>
                <Text style={styles.macroLabel}>Protein</Text>
              </View>
              <View style={styles.macroCard}>
                <Text style={styles.macroValue}>{result?.macros?.carbs}g</Text>
                <Text style={styles.macroLabel}>Carbs</Text>
              </View>
              <View style={styles.macroCard}>
                <Text style={styles.macroValue}>{result?.macros?.fats}g</Text>
                <Text style={styles.macroLabel}>Fats</Text>
              </View>
            </View>

            {/* Ingredients Section */}
            <Text style={styles.sectionTitle}>Ingredients Identified</Text>
            <View style={styles.ingredientsContainer}>
              {result?.ingredients?.map((item, index) => (
                <View key={index} style={styles.ingredientBadge}>
                  <Text style={styles.ingredientText}>{item}</Text>
                </View>
              ))}
            </View>

            {/* Action Buttons */}
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={startOver}>
                <Text style={styles.secondaryBtnText}>ถ่ายรูปใหม่</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={saveMeal}>
                <Text style={styles.primaryBtnText}>บันทึกมื้อนี้</Text>
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  permissionButton: {
    backgroundColor: '#10B981',
    padding: 14,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  previewContainer: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0', // Placeholder color before camera loads
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  camera: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  controlsContainer: {
    height: 140,
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  actionsWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonText: {
    marginTop: 4,
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  captureButtonWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  captureButtonInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 20,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
    textAlign: 'center',
  },
  calorieBadge: {
    alignSelf: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 24,
  },
  calorieText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10B981',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  macrosContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  macroCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  macroValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  macroLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  ingredientsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 32,
  },
  ingredientBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  ingredientText: {
    fontSize: 14,
    color: '#334155',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
  },
  primaryBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#10B981',
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  }
});
