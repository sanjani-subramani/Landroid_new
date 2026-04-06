import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useParcels } from '../../context/ParcelContext';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { getParcelById } = useParcels();
  
  const parcel = getParcelById(id as string);
  
  if (!parcel) return null;

  // Mocked AI Calculations
  const marketValue = parcel.area * 1250000; // ~12.5L per acre
  const appreciation = 12.5; // 12.5% YoY
  const yieldForecast = (parcel.area * 22).toFixed(1); // 22 quintals per acre
  const healthScore = parcel.status === 'healthy' ? 88 : 42;

  const renderChartBar = (label: string, value: number, maxValue: number, color: string) => (
    <View style={styles.chartBarContainer}>
      <View style={styles.chartHeader}>
        <Text style={styles.chartLabel}>{label}</Text>
        <Text style={styles.chartValue}>{value}%</Text>
      </View>
      <View style={styles.barBackground}>
        <LinearGradient
          colors={[color, color + '99']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.barFill, { width: `${(value / maxValue) * 100}%` }]}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />
      
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>AI Insights</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.content}>
          <Text style={styles.parcelName}>{parcel.name}</Text>
          <Text style={styles.location}>Kallapuram Cluster • {parcel.area} Acres</Text>

          {/* Market Valuation Card */}
          <BlurView intensity={20} tint="dark" style={styles.card}>
            <Text style={styles.cardTag}>MARKET VALUATION</Text>
            <Text style={styles.valuationAmount}>₹{(marketValue / 10000000).toFixed(2)} Cr</Text>
            <View style={styles.trendRow}>
              <Ionicons name="trending-up" size={16} color="#4CAF50" />
              <Text style={styles.trendText}>+{appreciation}% vs Last Year</Text>
            </View>
            
            <View style={styles.separator} />
            
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Regional Avg</Text>
                <Text style={styles.statValue}>₹{(marketValue * 0.8 / 10000000).toFixed(2)} Cr</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>AI Confidence</Text>
                <Text style={styles.statValue}>94%</Text>
              </View>
            </View>
          </BlurView>

          {/* AI Indicators Section */}
          <Text style={styles.sectionTitle}>Precision Metrics</Text>
          
          <View style={styles.metricCard}>
            {renderChartBar('Soil Health Index', healthScore, 100, '#4CAF50')}
            {renderChartBar('Organic Carbon Saturation', 74, 100, '#2196F3')}
            {renderChartBar('Yield Optimization', 68, 100, '#FFC107')}
          </View>

          {/* Yield Forecast Card */}
          <View style={styles.yieldCard}>
            <LinearGradient
              colors={['#4CAF50', '#2E7D32']}
              style={styles.yieldGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View>
                <Text style={styles.yieldTitle}>Yield Forecast</Text>
                <Text style={styles.yieldSubtitle}>Estimated harvest (Autumn 2026)</Text>
                <Text style={styles.yieldValue}>{yieldForecast} <Text style={styles.unit}>Quintals</Text></Text>
              </View>
              <Ionicons name="leaf" size={48} color="rgba(255,255,255,0.2)" />
            </LinearGradient>
          </View>

          {/* Recommendation */}
          <BlurView intensity={10} style={styles.recommendationCard}>
             <Ionicons name="bulb-outline" size={24} color="#FFC107" />
             <View style={styles.recContent}>
                <Text style={styles.recTitle}>AI Recommendation</Text>
                <Text style={styles.recText}>
                  Increase potash application by 12% in the North-West sector to improve moisture retention before the monsoon.
                </Text>
             </View>
          </BlurView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  backButton: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  content: { paddingHorizontal: 24 },
  parcelName: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 4 },
  location: { fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 24 },
  card: {
    borderRadius: 32,
    padding: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 32,
  },
  cardTag: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.4)', marginBottom: 12, letterSpacing: 1 },
  valuationAmount: { fontSize: 36, fontWeight: '800', color: '#fff', marginBottom: 8 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trendText: { color: '#4CAF50', fontWeight: '600', fontSize: 14 },
  separator: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: 20 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { gap: 4 },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: '600' },
  statValue: { fontSize: 18, fontWeight: '700', color: '#fff' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 16 },
  metricCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 24,
    padding: 24,
    gap: 20,
    marginBottom: 32,
  },
  chartBarContainer: { gap: 8 },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  chartLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  chartValue: { fontSize: 13, color: '#fff', fontWeight: '700' },
  barBackground: { height: 8, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  yieldCard: { borderRadius: 24, overflow: 'hidden', marginBottom: 24 },
  yieldGradient: {
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  yieldTitle: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  yieldSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.6)', marginBottom: 12 },
  yieldValue: { fontSize: 32, fontWeight: '800', color: '#fff' },
  unit: { fontSize: 14, fontWeight: '400', opacity: 0.6 },
  recommendationCard: {
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    gap: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,193,7,0.1)',
  },
  recContent: { flex: 1 },
  recTitle: { fontSize: 14, fontWeight: '700', color: '#FFC107', marginBottom: 4 },
  recText: { fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 18 },
});
