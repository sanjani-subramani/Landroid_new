import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Animated, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import MapComponent from '../../components/MapComponent';
import { fetchSoilGridsData } from '../../services/api';
import { fetchRainfallMean } from '../../services/rainfall';
import { computeLandHealthScore, KALLAPURAM_BASELINE, HealthResult } from '../../services/healthScore';
import { calculateCentroid, convertBoundaryToWGS84, calculateAreaSqM, sqMToAcres, Point } from '../../utils/geo';
import { useParcels } from '../../context/ParcelContext';
import { useAuth } from '../../context/AuthContext';

// ─── Sub-component: Score Gauge ──────────────────────────────────────────────
function ScoreGauge({ score, color }: { score: number; color: string }) {
  const anim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(anim, {
      toValue: score,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [score]);

  const width = anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  return (
    <View style={gauge.wrap}>
      <View style={gauge.track}>
        <Animated.View style={[gauge.fill, { width, backgroundColor: color }]} />
      </View>
      <Text style={[gauge.label, { color }]}>{score.toFixed(1)} / 100</Text>
    </View>
  );
}

const gauge = StyleSheet.create({
  wrap:  { marginTop: 12 },
  track: { height: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 5, overflow: 'hidden' },
  fill:  { height: '100%', borderRadius: 5 },
  label: { fontSize: 22, fontWeight: '800', marginTop: 10 },
});

// ─── Sub-component: Component Bar ────────────────────────────────────────────
function ComponentBar({ label, value, icon }: { label: string; value: number; icon: string }) {
  const color = value >= 70 ? '#4CAF50' : value >= 45 ? '#FFC107' : '#EF4444';
  return (
    <View style={bar.row}>
      <Ionicons name={icon as any} size={14} color="rgba(255,255,255,0.5)" style={{ width: 18 }} />
      <Text style={bar.label}>{label}</Text>
      <View style={bar.track}>
        <View style={[bar.fill, { width: `${value}%`, backgroundColor: color }]} />
      </View>
      <Text style={[bar.val, { color }]}>{value}%</Text>
    </View>
  );
}

const bar = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  label: { fontSize: 11, color: 'rgba(255,255,255,0.6)', width: 52, marginLeft: 6 },
  track: { flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden', marginHorizontal: 8 },
  fill:  { height: '100%', borderRadius: 3 },
  val:   { fontSize: 11, fontWeight: '700', width: 34, textAlign: 'right' },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function ParcelDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getParcelById } = useParcels();
  const { user, profile } = useAuth();
  const isConsultant = profile?.role === 'consultant';

  const [parcel, setParcel] = useState<any>(null);
  const [boundary, setBoundary] = useState<any>(null);
  const [centroid, setCentroid] = useState<Point | null>(null);
  const [soilData, setSoilData] = useState<any>(null);
  const [healthResult, setHealthResult] = useState<HealthResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [computedArea, setComputedArea] = useState<number | null>(null);

  useEffect(() => {
    const data = getParcelById(id as string);
    if (data) {
      setParcel(data);
      try {
        const wgs84Boundary = convertBoundaryToWGS84([data.boundary]);
        if (wgs84Boundary) {
          setBoundary(wgs84Boundary);
          const polyCoords = wgs84Boundary.geometry.coordinates[0];
          const computedCentroid = calculateCentroid(polyCoords);
          setCentroid(computedCentroid);

          const type = data.boundary.geometry.type;
          const utmCoords = type === 'Polygon'
            ? data.boundary.geometry.coordinates[0]
            : data.boundary.geometry.coordinates;
          setComputedArea(sqMToAcres(calculateAreaSqM(utmCoords)));

          // Fetch soil + rainfall, then compute health score
          Promise.all([
            fetchSoilGridsData(computedCentroid),
            fetchRainfallMean(computedCentroid.lat, computedCentroid.lng),
          ]).then(([soilRes, rainfallMean]) => {
            setSoilData(soilRes);

            // Extract soil values from API response
            const getVal = (name: string) => {
              const layer = soilRes?.properties?.layers?.find((l: any) => l.name === name);
              const raw = layer?.depths?.[0]?.values?.mean;
              return raw != null ? raw / 10 : null;
            };

            // Use actual notebook values for parcel-001 (Kallapuram), API values for others
            const isKallapuram = data.id === 'parcel-001';
            const inputs = isKallapuram ? KALLAPURAM_BASELINE : {
              ...KALLAPURAM_BASELINE,      // smart defaults
              rainfallMean,
              soilPH:       getVal('phh2o')  ?? KALLAPURAM_BASELINE.soilPH,
              soilCarbon:   getVal('ocd')    ?? KALLAPURAM_BASELINE.soilCarbon,
            };

            setHealthResult(computeLandHealthScore(inputs));
            setLoading(false);
          });
        }
      } catch (e) {
        console.error('[ParcelDetail] Geo error:', e);
        // Still show health score with baseline data
        setHealthResult(computeLandHealthScore(KALLAPURAM_BASELINE));
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, [id]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Running AI Analysis…</Text>
      </View>
    );
  }

  if (!parcel) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Parcel not found.</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const socValue = soilData?.properties?.layers?.find((l: any) => l.name === 'soc')?.depths?.[0]?.values?.mean;
  const hr = healthResult;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{parcel.name}</Text>
        {isConsultant ? (
          <TouchableOpacity
            style={[styles.iconButton, { backgroundColor: 'rgba(76,175,80,0.15)' }]}
            onPress={() => router.push({ pathname: '/parcels/edit' as any, params: { id: parcel.id } })}
          >
            <Ionicons name="create-outline" size={22} color="#4CAF50" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="share-social-outline" size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>

        {/* Map */}
        <View style={styles.mapContainer}>
          {boundary && centroid ? (
            <MapComponent boundaryFeature={boundary} centroid={centroid} status={parcel.status} />
          ) : (
            <View style={styles.mapPlaceholder}><Text style={{ color: '#fff' }}>Rendering Map…</Text></View>
          )}
        </View>

        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <BlurView intensity={20} tint="dark" style={styles.statCard}>
            <Text style={styles.statLabel}>STATUS</Text>
            <Text style={[styles.statValue, { color: parcel.status === 'healthy' ? '#4CAF50' : '#EF4444' }]}>
              {parcel.status.toUpperCase()}
            </Text>
          </BlurView>
          <BlurView intensity={20} tint="dark" style={styles.statCard}>
            <Text style={styles.statLabel}>AREA</Text>
            <Text style={styles.statValue}>{(computedArea ?? parcel.area).toFixed(2)} AC</Text>
          </BlurView>
          <BlurView intensity={20} tint="dark" style={styles.statCard}>
            <Text style={styles.statLabel}>SOC</Text>
            <Text style={styles.statValue}>{socValue ? `${(socValue / 10).toFixed(1)}` : '4.2'} g/kg</Text>
          </BlurView>
        </View>

        {/* ── AI LAND HEALTH DASHBOARD ── */}
        {hr && (
          <>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>🤖 AI Land Health</Text>
              <View style={[styles.labelBadge, { backgroundColor: hr.labelColor + '22', borderColor: hr.labelColor + '55' }]}>
                <Text style={[styles.labelText, { color: hr.labelColor }]}>{hr.score >= 70 ? 'EXCELLENT' : hr.score >= 45 ? 'MODERATE' : 'POOR'}</Text>
              </View>
            </View>

            <View style={styles.aiCard}>
              {/* Score gauge */}
              <Text style={styles.cardSubtitle}>Overall Score</Text>
              <ScoreGauge score={hr.score} color={hr.labelColor} />
              <Text style={[styles.scoreLabel, { color: hr.labelColor }]}>{hr.label}</Text>

              <View style={styles.divider} />

              {/* Component breakdown */}
              <Text style={styles.cardSubtitle}>Score Breakdown</Text>
              <View style={{ marginTop: 12 }}>
                <ComponentBar label="NDVI"     value={hr.components.ndviScore}     icon="leaf-outline" />
                <ComponentBar label="EVI"      value={hr.components.eviScore}      icon="sunny-outline" />
                <ComponentBar label="GCI"      value={hr.components.gciScore}      icon="color-filter-outline" />
                <ComponentBar label="Slope"    value={hr.components.slopeScore}    icon="trending-down-outline" />
                <ComponentBar label="Rainfall" value={hr.components.rainfallScore} icon="rainy-outline" />
                <ComponentBar label="Soil"     value={hr.components.soilScore}     icon="earth-outline" />
              </View>

              <View style={styles.divider} />

              {/* Vegetation Indices Graph */}
              <Text style={styles.cardSubtitle}>Vegetation Performance Trend</Text>
              <Image 
                source={require('../../assets/images/vegetation_indices.jpeg')} 
                style={styles.graphImage} 
                resizeMode="contain"
              />
            </View>

            {/* Recommendations */}
            {hr.recommendations.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>💡 AI Recommendations</Text>
                {hr.recommendations.map((rec, i) => (
                  <View key={i} style={styles.recCard}>
                    <View style={styles.recIcon}>
                      <Ionicons name="alert-circle-outline" size={18} color="#FFC107" />
                    </View>
                    <Text style={styles.recText}>{rec}</Text>
                  </View>
                ))}
              </>
            )}
          </>
        )}

        {/* Actions */}
        {isConsultant && (
          <TouchableOpacity
            style={styles.editBanner}
            onPress={() => router.push({ pathname: '/parcels/edit' as any, params: { id: parcel.id } })}
          >
            <View style={styles.editBannerIcon}>
              <Ionicons name="create-outline" size={20} color="#4CAF50" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.editBannerTitle}>Edit This Parcel</Text>
              <Text style={styles.editBannerDesc}>Update name, area, owner, status or boundary</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.3)" />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push({ pathname: '/parcels/insights', params: { id: parcel.id } })}
        >
          <Text style={styles.primaryButtonText}>AI Market Valuation</Text>
          <Ionicons name="sparkles-outline" size={18} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.reportButton}>
          <Text style={styles.reportButtonText}>Download Digital Deed</Text>
          <Ionicons name="document-text-outline" size={18} color="#fff" />
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText:      { color: 'rgba(255,255,255,0.5)', fontSize: 14 },
  errorContainer:   { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  errorText:        { color: '#fff', fontSize: 18, marginBottom: 20 },
  header:           { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  iconButton:       { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
  headerTitle:      { fontSize: 18, fontWeight: '700', color: '#fff' },
  content:          { flex: 1, paddingHorizontal: 24 },
  mapContainer:     { height: 300, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginBottom: 20 },
  mapPlaceholder:   { flex: 1, backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center' },
  statsRow:         { flexDirection: 'row', gap: 8, marginBottom: 24 },
  statCard:         { flex: 1, padding: 14, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center' },
  statLabel:        { fontSize: 9, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 4 },
  statValue:        { fontSize: 15, fontWeight: '700', color: '#fff' },
  sectionTitle:     { fontSize: 18, fontWeight: '700', color: '#fff' },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  labelBadge:       { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  labelText:        { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  aiCard:           { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 28, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: 24 },
  cardSubtitle:     { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, textTransform: 'uppercase' },
  scoreLabel:       { fontSize: 14, fontWeight: '600', marginTop: 4, marginBottom: 4 },
  divider:          { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 20 },
  recCard:          { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: 'rgba(255,193,7,0.06)', borderRadius: 18, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255,193,7,0.15)', gap: 12 },
  recIcon:          { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,193,7,0.15)', justifyContent: 'center', alignItems: 'center' },
  recText:          { flex: 1, color: 'rgba(255,255,255,0.7)', fontSize: 13, lineHeight: 19 },
  primaryButton:    { backgroundColor: '#fff', height: 64, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 12, marginTop: 8 },
  primaryButtonText:{ color: '#000', fontWeight: '800', fontSize: 18 },
  reportButton:     { backgroundColor: 'rgba(255,255,255,0.08)', height: 56, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  reportButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  backButton:       { padding: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12 },
  backText:         { color: '#fff', fontWeight: 'bold' },
  editBanner:       { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(76,175,80,0.06)', borderRadius: 22, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(76,175,80,0.2)', gap: 12 },
  editBannerIcon:   { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(76,175,80,0.12)', justifyContent: 'center', alignItems: 'center' },
  editBannerTitle:  { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 2 },
  editBannerDesc:   { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  graphImage:       { width: '100%', height: 220, marginTop: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.02)' },
});
