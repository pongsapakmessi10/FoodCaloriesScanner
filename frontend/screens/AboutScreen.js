import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  SafeAreaView,
  Linking,
  TouchableOpacity,
  ScrollView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function AboutScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>About Us</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <Image 
            source={{ uri: 'https://fw-fileupload-th.s3.ap-southeast-1.amazonaws.com/users/accf8af1-513d-4130-aeaa-fadea9d30e0f/profile/3cec31b8-7bf8-49fa-b71a-385403c78dc8.jpg' }} 
            style={styles.profileImage} 
            resizeMode="cover"
          />
          <Text style={styles.developerName}>พงศภัค จงสมสุข</Text>
          <Text style={styles.developerRole}>Developer & Creator</Text>
          
          <View style={styles.divider} />
          
        

          {/* Social Links (Optional Placeholders) */}
          <View style={styles.socialContainer}>
            <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL('https://github.com/pongsapakmessi10')}>
              <Ionicons name="logo-github" size={24} color="#334155" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialBtn}>
              <Ionicons name="mail-outline" size={24} color="#334155" />
            </TouchableOpacity>
          </View>
        </View>

        {/* App Info Footer */}
        <View style={styles.footerInfo}>
          <Ionicons name="heart" size={16} color="#EF4444" />
          <Text style={styles.footerText}>ทำด้วย React Native</Text>
          <Text style={styles.versionText}>Version 1.0.0</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    padding: 24,
    alignItems: 'center',
  },
  header: {
    width: '100%',
    paddingTop: Platform.OS === 'ios' ? 20 : 40,
    paddingBottom: 24,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
    marginTop: 20,
  },
  profileImage: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    borderColor: '#ECFDF5',
    marginBottom: 20,
  },
  developerName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  developerRole: {
    fontSize: 16,
    color: '#10B981',
    fontWeight: '600',
    marginBottom: 24,
  },
  divider: {
    width: '40%',
    height: 2,
    backgroundColor: '#E2E8F0',
    marginBottom: 24,
  },
  description: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  socialBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerInfo: {
    marginTop: 40,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 8,
  },
  versionText: {
    fontSize: 12,
    color: '#CBD5E1',
    marginTop: 4,
  }
});
