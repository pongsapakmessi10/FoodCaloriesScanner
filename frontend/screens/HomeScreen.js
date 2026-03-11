import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  ActivityIndicator, 
  TouchableOpacity,
  RefreshControl,
  Platform,
  Animated,
  Easing
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import useAuthStore from '../store/authStore';
import { API_URL } from '../config/api';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function HomeScreen({ navigation }) {
  const { user, logout, token } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dailyData, setDailyData] = useState(null);
  
  // Animation value
  const animatedProgress = React.useRef(new Animated.Value(0)).current;

  const triggerAnimations = () => {
    animatedProgress.setValue(0);
    Animated.timing(animatedProgress, {
      toValue: 1,
      duration: 1200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  const fetchTodayData = async () => {
    try {
      const response = await fetch(`${API_URL}/diary/today`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      if (response.ok) {
        setDailyData(data);
        triggerAnimations();
      }
    } catch (error) {
      console.error('Failed to fetch daily data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // useFocusEffect runs every time the screen comes into focus
  // e.g. when jumping back from ScanScreen after saving a meal
  useFocusEffect(
    useCallback(() => {
      fetchTodayData();
    }, [token])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTodayData();
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  // Safe checks for data mounting
  const safeData = dailyData || { log: { totals: { calories: 0, macros: { protein: 0, carbs: 0, fats: 0 } }, meals: [] }, target: { calories: 2000, macros: { protein: 150, carbs: 200, fats: 65 } } };
  
  const currentCals = Math.round(safeData.log.totals.calories);
  const targetCals = safeData.target.calories;
  
  // Macros safe extraction
  const curP = Math.round(safeData.log.totals.macros.protein);
  const curC = Math.round(safeData.log.totals.macros.carbs);
  const curF = Math.round(safeData.log.totals.macros.fats);
  
  const tarP = safeData.target.macros.protein || 150;
  const tarC = safeData.target.macros.carbs || safeData.target.macros.carb || 200;
  const tarF = safeData.target.macros.fats || safeData.target.macros.fat || 65;

  // Render SVG Circular Progress Bar Logic
  const renderCircularProgress = () => {
    const size = 180;
    const strokeWidth = 15;
    const center = size / 2;
    const radius = size / 2 - strokeWidth / 2;
    const circumference = 2 * Math.PI * radius;
    
    // Cap at 1 (100%) so the circle doesn't over-wrap strangely
    let progress = currentCals / targetCals;
    if (progress > 1) progress = 1;
    
    const strokeDashoffsetTarget = circumference - progress * circumference;

    const animatedStrokeDashoffset = animatedProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [circumference, strokeDashoffsetTarget]
    });

    return (
      <View style={styles.circularProgressContainer}>
        <Svg width={size} height={size}>
          {/* Background Circle */}
          <Circle
            stroke="#E2E8F0"
            cx={center}
            cy={center}
            r={radius}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress Circle with Animation */}
          <AnimatedCircle
            stroke="#10B981"
            cx={center}
            cy={center}
            r={radius}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={animatedStrokeDashoffset}
            strokeLinecap="round"
            fill="none"
            transform={`rotate(-90 ${center} ${center})`}
          />
        </Svg>
        <View style={styles.circularProgressTextContainer}>
          <Text style={styles.calConsumedText}>{currentCals}</Text>
          <Text style={styles.calLabelText}>/ {targetCals} kcal</Text>
        </View>
      </View>
    );
  };

  // Render Straight Progress Line Component
  const renderMacroLine = (label, current, target, color) => {
    let percentage = (current / target) * 100;
    if (percentage > 100) percentage = 100;
    
    const animatedWidth = animatedProgress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0%', `${percentage}%`]
    });

    return (
      <View style={styles.macroCol}>
         <Text style={styles.macroLabel}>{label}</Text>
         <Text style={styles.macroFractions}>{current} / {target}g</Text>
         <View style={styles.macroLineBackground}>
            <Animated.View style={[styles.macroLineProgress, { width: animatedWidth, backgroundColor: color }]} />
         </View>
      </View>
    );
  };

  // Get nicely formatted today date
  const todayDateString = new Date().toLocaleDateString('th-TH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const hasMeals = safeData.log.meals.length > 0;

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>สวัสดี, {user?.email?.split('@')[0]}</Text>
          <Text style={styles.dateText}>{todayDateString}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={24} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981"/>
        }
      >
        {!hasMeals ? (
          // === Elegant Empty State ===
          <View style={styles.fullEmptyState}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="fast-food-outline" size={64} color="#10B981" />
            </View>
            <Text style={styles.emptyTitle}>จานยังว่างเปล่า!</Text>
            <Text style={styles.emptyDesc}>วันนี้คุณยังไม่ได้บันทึกมื้ออาหารเลย ไปสแกนอาหารมื้อแรกกันเถอะ</Text>
            <TouchableOpacity 
              style={styles.scanShortcutBtn} 
              onPress={() => navigation.navigate('Scan')} // Will trigger tab switch
            >
              <Ionicons name="camera" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.scanShortcutBtnText}>สแกนอาหารทันที</Text>
            </TouchableOpacity>
          </View>
        ) : (
          // === Render Charts & Timeline ===
          <>
            {/* === Section 1: Calories Circle === */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Calories วันนี้</Text>
              {renderCircularProgress()}
            </View>

            {/* === Section 2: Macros Breakdown === */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>สารอาหาร</Text>
              <View style={styles.macrosRow}>
                {renderMacroLine('Protein', curP, tarP, '#3B82F6')}
                {renderMacroLine('Carbs', curC, tarC, '#F59E0B')}
                {renderMacroLine('Fats', curF, tarF, '#EF4444')}
              </View>
            </View>

            {/* === Section 3: Meal History === */}
            <View style={[styles.card, styles.lastCard]}>
              <View style={styles.mealHeaderRow}>
                <Text style={styles.cardTitle}>Meal History</Text>
              </View>
              
              {/* Reverse list to show newest on top */}
              {[...safeData.log.meals].reverse().map((meal, index) => (
                <TouchableOpacity key={index} style={styles.mealItem} onPress={() => navigation.navigate('MealDetail', { meal })} activeOpacity={0.7}>
                  <View style={styles.mealIcon}>
                    <Ionicons name="fast-food" size={20} color="#10B981" />
                  </View>
                  <View style={styles.mealInfo}>
                    <Text style={styles.mealName}>{meal.name}</Text>
                    <Text style={styles.mealTime}>
                      {new Date(meal.timestamp).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <View style={styles.mealStats}>
                    <Text style={styles.mealCals}>{Math.round(meal.calories)} kcal</Text>
                    <Ionicons name="chevron-forward" size={16} color="#CBD5E1" style={{ marginTop: 2 }} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 24,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  dateText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  logoutBtn: {
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  lastCard: {
    marginBottom: 40,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 20,
  },
  circularProgressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  circularProgressTextContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  calConsumedText: {
    fontSize: 36,
    fontWeight: '800',
    color: '#0F172A',
  },
  calLabelText: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 4,
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroCol: {
    flex: 1,
    marginHorizontal: 8,
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  macroFractions: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
    marginBottom: 8,
  },
  macroLineBackground: {
    width: '100%',
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  macroLineProgress: {
    height: '100%',
    borderRadius: 4,
  },
  mealHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyStateText: {
    marginTop: 12,
    color: '#94A3B8',
    fontSize: 15,
  },
  fullEmptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
    backgroundColor: '#FFFFFF',
    padding: 32,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  emptyDesc: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  scanShortcutBtn: {
    flexDirection: 'row',
    backgroundColor: '#10B981',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  scanShortcutBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  mealItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  mealIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  mealInfo: {
    flex: 1,
  },
  mealName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  mealTime: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
  },
  mealStats: {
    alignItems: 'flex-end',
  },
  mealCals: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  }
});
