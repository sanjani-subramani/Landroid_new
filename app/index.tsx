import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useParcels } from '../context/ParcelContext';

const { width } = Dimensions.get('window');

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, profile, logout } = useAuth();
  const { parcels } = useParcels();

  // Scope stats to the current landowner's parcels; consultants see all
  const normalize = (id: string | null | undefined) => id ? id.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() : '';
  const visibleParcels = profile?.role === 'landowner'
    ? parcels.filter(p => normalize(p.ownerId) === normalize(user?.uid))
    : parcels;

  const totalArea = visibleParcels.reduce((acc, p) => acc + p.area, 0);
  const atRiskCount = visibleParcels.filter(p => p.status === 'at-risk').length;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a', '#020617']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <View>
          <Text style={styles.welcomeText}>Hello {profile?.name || 'User'}</Text>
          <Text style={styles.brandText}>Landroid AI</Text>
        </View>
        <TouchableOpacity onPress={logout}>
          <BlurView intensity={20} tint="dark" style={styles.profileBadge}>
            <Ionicons name="log-out-outline" size={24} color="#EF4444" />
          </BlurView>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        
        {/* Role Badge */}
        <View style={styles.roleContainer}>
           <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{profile?.role?.toUpperCase()} VIEW</Text>
           </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
           <BlurView intensity={20} tint="dark" style={styles.statBox}>
              <Text style={styles.statVal}>{visibleParcels.length}</Text>
              <Text style={styles.statLab}>Parcels</Text>
           </BlurView>
           <BlurView intensity={20} tint="dark" style={styles.statBox}>
              <Text style={styles.statVal}>{totalArea.toFixed(1)}</Text>
              <Text style={styles.statLab}>Total Acres</Text>
           </BlurView>
           <BlurView intensity={20} tint="dark" style={styles.statBox}>
              <Text style={[styles.statVal, { color: atRiskCount > 0 ? '#EF4444' : '#4CAF50' }]}>{atRiskCount}</Text>
              <Text style={styles.statLab}>At Risk</Text>
           </BlurView>
        </View>

        {/* Navigation Cards */}
        <TouchableOpacity style={styles.navCard} onPress={() => router.push('/parcels')}>
           <LinearGradient colors={['rgba(76,175,80,0.2)', 'rgba(76,175,80,0.05)']} style={styles.navGradient} start={{x:0, y:0}} end={{x:1, y:1}}>
              <View style={styles.navInfo}>
                 <Text style={styles.navTitle}>Parcel Management</Text>
                 <Text style={styles.navSubtitle}>View land map and soil analytics</Text>
              </View>
              <View style={styles.navIcon}>
                 <Ionicons name="map-outline" size={32} color="#4CAF50" />
              </View>
           </LinearGradient>
        </TouchableOpacity>

        {profile?.role === 'consultant' && (
           <TouchableOpacity style={styles.navCard} onPress={() => router.push('/parcels/add')}>
              <LinearGradient colors={['rgba(33,150,243,0.2)', 'rgba(33,150,243,0.05)']} style={styles.navGradient} start={{x:0, y:0}} end={{x:1, y:1}}>
                 <View style={styles.navInfo}>
                    <Text style={styles.navTitle}>New Configuration</Text>
                    <Text style={styles.navSubtitle}>Create new parcel and assign owners</Text>
                 </View>
                 <View style={styles.navIcon}>
                    <Ionicons name="add-circle-outline" size={32} color="#2196F3" />
                 </View>
              </LinearGradient>
           </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.navCard} onPress={() => router.push('/parcels')}>
           <LinearGradient colors={['rgba(255,152,0,0.2)', 'rgba(255,152,0,0.05)']} style={styles.navGradient} start={{x:0, y:0}} end={{x:1, y:1}}>
              <View style={styles.navInfo}>
                 <Text style={styles.navTitle}>Market Insights</Text>
                 <Text style={styles.navSubtitle}>AI-powered valuation and yield analysis</Text>
              </View>
              <View style={styles.navIcon}>
                 <Ionicons name="trending-up-outline" size={32} color="#FF9800" />
              </View>
           </LinearGradient>
        </TouchableOpacity>

        {/* Latest Alerts Section */}
        <View style={styles.alertsHeader}>
          <Text style={styles.sectionTitle}>Latest AI Alerts</Text>
          <TouchableOpacity>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.alertItem}>
           <View style={[styles.alertIcon, { backgroundColor: 'rgba(239,68,68,0.1)' }]}>
              <Ionicons name="warning-outline" size={20} color="#EF4444" />
           </View>
           <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>SOC Depletion Detected</Text>
              <Text style={styles.alertTime}>2 hours ago • Kallapuram-01</Text>
           </View>
        </View>

        <View style={styles.alertItem}>
           <View style={[styles.alertIcon, { backgroundColor: 'rgba(76,175,80,0.1)' }]}>
              <Ionicons name="trending-up-outline" size={20} color="#4CAF50" />
           </View>
           <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>Market Value Increase</Text>
              <Text style={styles.alertTime}>1 day ago • Regional Average</Text>
           </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  welcomeText: { fontSize: 16, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  brandText: { fontSize: 32, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  profileBadge: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  content: { flex: 1, paddingHorizontal: 24 },
  roleContainer: { marginBottom: 20 },
  roleBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(76,175,80,0.1)', borderWidth: 1, borderColor: 'rgba(76,175,80,0.3)' },
  roleText: { fontSize: 10, fontWeight: '800', color: '#4CAF50', letterSpacing: 1 },
  statsGrid: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  statBox: { flex: 1, padding: 20, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center' },
  statVal: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  statLab: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '700', textTransform: 'uppercase' },
  navCard: { borderRadius: 28, overflow: 'hidden', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  navGradient: { padding: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navInfo: { flex: 1, marginRight: 16 },
  navTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 4 },
  navSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  navIcon: { width: 56, height: 56, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
  alertsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 32, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  seeAllText: { fontSize: 13, color: '#4CAF50', fontWeight: '600' },
  alertItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  alertIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  alertContent: { flex: 1 },
  alertTitle: { fontSize: 15, fontWeight: '600', color: '#fff', marginBottom: 2 },
  alertTime: { fontSize: 12, color: 'rgba(255,255,255,0.3)' },
});
