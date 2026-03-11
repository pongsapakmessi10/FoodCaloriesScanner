import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function MealDetailScreen({ route, navigation }) {
  const { meal } = route.params;

  const macros = meal.macros || { protein: 0, carbs: 0, fats: 0 };
  const totalMacroG = (macros.protein || 0) + (macros.carbs || 0) + (macros.fats || 0);

  const mealTime = meal.timestamp
    ? new Date(meal.timestamp).toLocaleString('th-TH', {
        weekday: 'short', year: 'numeric', month: 'short',
        day: 'numeric', hour: '2-digit', minute: '2-digit'
      })
    : 'ไม่ทราบเวลา';

  const MacroRow = ({ label, value, color, icon }) => {
    const pct = totalMacroG > 0 ? Math.round((value / totalMacroG) * 100) : 0;
    return (
      <View style={styles.macroRow}>
        <View style={[styles.macroIconDot, { backgroundColor: color + '22' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <View style={styles.macroTextGroup}>
          <Text style={styles.macroLabel}>{label}</Text>
          <View style={styles.macroBar}>
            <View style={[styles.macroBarFill, { width: `${pct}%`, backgroundColor: color }]} />
          </View>
        </View>
        <Text style={[styles.macroValue, { color }]}>{Math.round(value)}g</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>รายละเอียดมื้ออาหาร</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroIconCircle}>
            <Ionicons name="fast-food" size={40} color="#10B981" />
          </View>
          <Text style={styles.mealName}>{meal.name}</Text>
          <Text style={styles.mealTime}>{mealTime}</Text>
          <View style={styles.calBadge}>
            <Text style={styles.calNumber}>{Math.round(meal.calories)}</Text>
            <Text style={styles.calUnit}>kcal</Text>
          </View>
        </View>

        {/* Macros Breakdown Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>สารอาหารหลัก (Macros)</Text>
          <MacroRow label="โปรตีน (Protein)" value={macros.protein || 0} color="#3B82F6" icon="barbell-outline" />
          <MacroRow label="คาร์โบไฮเดรต (Carbs)" value={macros.carbs || 0} color="#F59E0B" icon="leaf-outline" />
          <MacroRow label="ไขมัน (Fats)" value={macros.fats || 0} color="#EF4444" icon="water-outline" />
        </View>

        {/* Summary Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>สรุปรวม</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNum}>{Math.round(macros.protein || 0)}g</Text>
              <Text style={styles.summaryLabel}>โปรตีน</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNum}>{Math.round(macros.carbs || 0)}g</Text>
              <Text style={styles.summaryLabel}>คาร์บ</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNum}>{Math.round(macros.fats || 0)}g</Text>
              <Text style={styles.summaryLabel}>ไขมัน</Text>
            </View>
          </View>
        </View>

        {/* Scan Again Button */}
        <TouchableOpacity
          style={styles.scanAgainBtn}
          onPress={() => {
            navigation.goBack();
            // Small delay for goBack to complete before Tab switch
            setTimeout(() => navigation.navigate('Scan'), 100);
          }}
        >
          <Ionicons name="camera" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.scanAgainText}>สแกนอาหารมื้อใหม่</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : 30,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 40, height: 40,
    borderRadius: 20, backgroundColor: '#F1F5F9',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17, fontWeight: '700', color: '#0F172A',
  },
  content: { padding: 20 },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28, padding: 28,
    alignItems: 'center', marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 4,
  },
  heroIconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#ECFDF5',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
  },
  mealName: {
    fontSize: 22, fontWeight: '800',
    color: '#0F172A', textAlign: 'center', marginBottom: 6,
  },
  mealTime: {
    fontSize: 13, color: '#94A3B8', marginBottom: 20,
  },
  calBadge: {
    flexDirection: 'row', alignItems: 'flex-end',
    backgroundColor: '#ECFDF5', paddingHorizontal: 24,
    paddingVertical: 12, borderRadius: 20,
  },
  calNumber: {
    fontSize: 40, fontWeight: '900', color: '#10B981', lineHeight: 44,
  },
  calUnit: {
    fontSize: 16, color: '#10B981', fontWeight: '600', marginBottom: 4, marginLeft: 4,
  },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 20,
    padding: 20, marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 3,
  },
  cardTitle: {
    fontSize: 16, fontWeight: '700',
    color: '#334155', marginBottom: 16,
  },
  macroRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 16,
  },
  macroIconDot: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  macroTextGroup: { flex: 1 },
  macroLabel: {
    fontSize: 14, color: '#475569', fontWeight: '500', marginBottom: 6,
  },
  macroBar: {
    height: 6, borderRadius: 3, backgroundColor: '#E2E8F0', overflow: 'hidden',
  },
  macroBarFill: { height: '100%', borderRadius: 3 },
  macroValue: {
    fontSize: 16, fontWeight: '700', marginLeft: 12, width: 48, textAlign: 'right',
  },
  summaryRow: {
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
  },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryNum: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  summaryLabel: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  summaryDivider: { width: 1, height: 40, backgroundColor: '#E2E8F0' },
  scanAgainBtn: {
    flexDirection: 'row', backgroundColor: '#10B981',
    borderRadius: 16, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center',
    marginTop: 4, marginBottom: 40,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  scanAgainText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
