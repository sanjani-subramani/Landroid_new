import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { BlurView } from 'expo-blur';
import { useParcels } from '../../context/ParcelContext';
import {
  convertBoundaryToWGS84,
  calculateCentroid,
} from '../../utils/geo';
import {
  runAIAnalysis,
  AIAnalysisResult,
} from '../../services/aiAnalysis';

const { width } = Dimensions.get('window');

// ─── Helpers ─────────────────────────────────────────────────────────────────

const trendColor = (trend: string) => {
  if (trend === 'Improving') return '#4CAF50';
  if (trend === 'Degrading') return '#EF4444';
  return '#FFC107';
};

const trendIcon = (trend: string): React.ComponentProps<typeof Ionicons>['name'] => {
  if (trend === 'Improving') return 'trending-up';
  if (trend === 'Degrading') return 'trending-down';
  return 'remove';
};

const scoreColor = (score: number) => {
  if (score >= 70) return '#4CAF50';
  if (score >= 45) return '#FFC107';
  return '#EF4444';
};

// ─── Sub-components ──────────────────────────────────────────────────────────

const ChartBar = ({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) => (
  <View style={styles.chartBarContainer}>
    <View style={styles.chartHeader}>
      <Text style={styles.chartLabel}>{label}</Text>
      <Text style={styles.chartValue}>{value.toFixed(1)}%</Text>
    </View>
    <View style={styles.barBackground}>
      <LinearGradient
        colors={[color, color + '99']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.barFill, { width: `${Math.min(value, 100)}%` }]}
      />
    </View>
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function InsightsScreen() {
  const insets  = useSafeAreaInsets();
  const router  = useRouter();
  const { id }  = useLocalSearchParams<{ id: string }>();
  const { getParcelById } = useParcels();

  const parcel = getParcelById(id);

  const [loading, setLoading] = useState(true);
  const [result,  setResult]  = useState<AIAnalysisResult | null>(null);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    if (!parcel) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        // Get parcel centroid in WGS84
        const features = Array.isArray(parcel.boundary)
          ? parcel.boundary
          : parcel.boundary?.features ?? [parcel.boundary];

        const wgs84 = convertBoundaryToWGS84(features);
        const ring  = wgs84?.geometry?.coordinates?.[0] ?? [];
        const centroid = ring.length > 0
          ? calculateCentroid(ring)
          : { lat: 10.4296, lng: 77.3042 }; // Kallapuram fallback

        const analysis = await runAIAnalysis(
          centroid.lat,
          centroid.lng,
          parcel.area,
          parcel.status,
        );
        setResult(analysis);
      } catch (e: any) {
        setError(e?.message ?? 'Analysis failed');
      } finally {
        setLoading(false);
      }
    })();
  }, [parcel]);

  if (!parcel) return null;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Insights</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}>
        <View style={styles.content}>
          <Text style={styles.parcelName}>{parcel.name}</Text>
          <Text style={styles.location}>
            Kallapuram Cluster • {parcel.area} Acres
          </Text>

          {/* ── LOADING / ERROR ─────────────────────────────────────────── */}
          {loading && (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#4CAF50" />
              <Text style={styles.loadingText}>
                Running AI analysis…{'\n'}
                Fetching rainfall & soil data
              </Text>
            </View>
          )}

          {error && (
            <BlurView intensity={15} tint="dark" style={styles.errorCard}>
              <Ionicons name="warning-outline" size={24} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </BlurView>
          )}

          {/* ── MODULE 1: LAND HEALTH SCORE ───────────────────────────── */}
          {result && (() => {
            const lh = result.landHealth;
            const sc = scoreColor(lh.score);
            return (
              <BlurView intensity={20} tint="dark" style={styles.card}>
                <Text style={styles.cardTag}>MODULE 1 — LAND HEALTH SCORE</Text>

                {/* Big score ring */}
                <View style={styles.scoreRow}>
                  <View style={[styles.scoreCircle, { borderColor: sc }]}>
                    <Text style={[styles.scoreNumber, { color: sc }]}>
                      {lh.score.toFixed(0)}
                    </Text>
                    <Text style={styles.scoreOutOf}>/100</Text>
                  </View>
                  <View style={styles.scoreMeta}>
                    <Text style={[styles.scoreLabel, { color: sc }]}>{lh.label}</Text>
                    <Text style={styles.confidenceText}>
                      Confidence: {lh.confidenceScore}
                    </Text>
                    <Text style={styles.dataSourceText} numberOfLines={2}>
                      Source: Sentinel-2 L2A + SoilGrids + Open-Meteo
                    </Text>
                  </View>
                </View>

                <View style={styles.separator} />

                {/* Component bars */}
                <Text style={styles.subTitle}>Component Scores</Text>
                <View style={styles.componentGrid}>
                  <ChartBar label="NDVI"     value={lh.components.ndviScore}     color="#4CAF50" />
                  <ChartBar label="EVI"      value={lh.components.eviScore}      color="#2196F3" />
                  <ChartBar label="GCI"      value={lh.components.gciScore}      color="#00BCD4" />
                  <ChartBar label="Slope"    value={lh.components.slopeScore}    color="#9C27B0" />
                  <ChartBar label="Rainfall" value={lh.components.rainfallScore} color="#3F51B5" />
                  <ChartBar label="Soil"     value={lh.components.soilScore}     color="#FF9800" />
                </View>

                {/* Recommendations */}
                {lh.recommendations.length > 0 && (
                  <>
                    <View style={styles.separator} />
                    <Text style={styles.subTitle}>Recommendations</Text>
                    {lh.recommendations.map((rec, i) => (
                      <View key={i} style={styles.recRow}>
                        <Ionicons name="bulb-outline" size={14} color="#FFC107" />
                        <Text style={styles.recText}>{rec}</Text>
                      </View>
                    ))}
                  </>
                )}
              </BlurView>
            );
          })()}

          {/* ── MODULE 2: PLANT HEALTH ZONES ──────────────────────────── */}
          {result && (() => {
            const pz = result.plantZones;
            return (
              <BlurView intensity={20} tint="dark" style={styles.card}>
                <Text style={styles.cardTag}>MODULE 2 — PLANT HEALTH ZONE MAP</Text>
                <View style={styles.zoneHeaderRow}>
                  <View>
                    <Text style={styles.zoneTitle}>{pz.dominantZone}</Text>
                    <Text style={styles.zoneSubtitle}>Dominant Zone</Text>
                  </View>
                  <Text style={[styles.confidenceText, { alignSelf: 'flex-start' }]}>
                    Confidence: {pz.confidenceScore}
                  </Text>
                </View>
                <Text style={styles.plantStatus}>{pz.plantStatus}</Text>

                <View style={styles.separator} />
                <Text style={styles.subTitle}>Zone Distribution (NDVI-based)</Text>
                <ChartBar
                  label={`Bare / Stressed   (NDVI < 0.2)`}
                  value={pz.zones.bareStressedPct}
                  color="#EF4444"
                />
                <View style={{ height: 12 }} />
                <ChartBar
                  label={`Sparse            (NDVI 0.2–0.4)`}
                  value={pz.zones.sparsePct}
                  color="#FF9800"
                />
                <View style={{ height: 12 }} />
                <ChartBar
                  label={`Healthy           (NDVI 0.4–0.6)`}
                  value={pz.zones.healthyPct}
                  color="#4CAF50"
                />
                <View style={{ height: 12 }} />
                <ChartBar
                  label={`Dense             (NDVI > 0.6)`}
                  value={pz.zones.densePct}
                  color="#1B5E20"
                />
              </BlurView>
            );
          })()}

          {/* ── MODULE 3: VEGETATION TREND ────────────────────────────── */}
          {result && (() => {
            const vt  = result.vegetationTrend;
            const col = trendColor(vt.trend);
            return (
              <BlurView intensity={20} tint="dark" style={styles.card}>
                <Text style={styles.cardTag}>MODULE 3 — VEGETATION TREND ANALYSIS</Text>
                <View style={styles.trendHeaderRow}>
                  <Ionicons name={trendIcon(vt.trend)} size={32} color={col} />
                  <View style={{ marginLeft: 12 }}>
                    <Text style={[styles.trendBig, { color: col }]}>{vt.trend}</Text>
                    <Text style={styles.trendChange}>
                      {vt.ndviChangePct > 0 ? '+' : ''}{vt.ndviChangePct}% over{' '}
                      {vt.monthsAnalyzed} months
                    </Text>
                  </View>
                  <Text style={[styles.confidenceText, { marginLeft: 'auto' }]}>
                    Confidence:{'\n'}{vt.confidenceScore}
                  </Text>
                </View>

                <View style={styles.separator} />

                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Slope / Month</Text>
                    <Text style={styles.statValue}>
                      {vt.slopePerMonth > 0 ? '+' : ''}{vt.slopePerMonth.toFixed(5)}
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>R²</Text>
                    <Text style={styles.statValue}>{vt.rSquared.toFixed(3)}</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>p-value</Text>
                    <Text style={styles.statValue}>{vt.pValue.toFixed(4)}</Text>
                  </View>
                </View>

                <View style={styles.separator} />

                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Peak NDVI Month</Text>
                    <Text style={styles.statValue}>{vt.peakVegetationMonth}</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Trough NDVI Month</Text>
                    <Text style={styles.statValue}>{vt.troughVegetationMonth}</Text>
                  </View>
                </View>

                <View style={styles.separator} />

                <View style={styles.recRow}>
                  <Ionicons name="bulb-outline" size={14} color="#FFC107" />
                  <Text style={styles.recText}>{vt.recommendation}</Text>
                </View>

                <Text style={styles.dataSourceText} numberOfLines={2}>
                  Source: Microsoft Planetary Computer — Sentinel-2 L2A (2022–2024, 67 scenes)
                </Text>
              </BlurView>
            );
          })()}

          {/* ── TREE & CANOPY COUNT ───────────────────────────────────── */}
          {result && (() => {
            const tc = result.treeCanopy;
            return (
              <BlurView intensity={20} tint="dark" style={styles.card}>
                <Text style={styles.cardTag}>TREE & CANOPY COUNT</Text>
                <View style={styles.treeRow}>
                  <Ionicons name="leaf" size={40} color="#4CAF50" />
                  <View style={{ marginLeft: 16 }}>
                    <Text style={styles.treeCount}>{tc.totalCanopyCount}</Text>
                    <Text style={styles.treeSubtitle}>canopies detected</Text>
                  </View>
                </View>

                <View style={styles.separator} />

                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Density</Text>
                    <Text style={styles.statValue}>{tc.densityPerAcre}/acre</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Stressed</Text>
                    <Text style={[styles.statValue, { color: tc.stressedCount > 0 ? '#EF4444' : '#4CAF50' }]}>
                      {tc.stressedCount}
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Median Area</Text>
                    <Text style={styles.statValue}>{tc.medianCanopyAreaM2} m²</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Confidence</Text>
                    <Text style={styles.statValue}>{tc.confidenceScorePct}%</Text>
                  </View>
                </View>

                <View style={styles.separator} />
                <Text style={styles.dataSourceText}>{tc.note}</Text>
              </BlurView>
            );
          })()}

          {/* ── RAW INPUTS CARD ──────────────────────────────────────── */}
          {result && (
            <BlurView intensity={10} tint="dark" style={[styles.card, { paddingVertical: 16 }]}>
              <Text style={styles.cardTag}>ANALYSIS INPUTS</Text>
              <View style={styles.inputsGrid}>
                {[
                  ['NDVI mean',      result.inputs.ndviMean.toFixed(4)],
                  ['EVI mean',       result.inputs.eviMean.toFixed(4)],
                  ['GCI mean',       result.inputs.gciMean.toFixed(4)],
                  ['Slope mean',     result.inputs.slopeMean.toFixed(4)],
                  ['Rainfall',       `${result.inputs.rainfallMeanMmPerMonth.toFixed(1)} mm/mo`],
                  ['Soil pH',        result.inputs.soilPH?.toFixed(1) ?? 'N/A'],
                  ['Soil OCD',       result.inputs.soilCarbonGPerKg != null ? `${result.inputs.soilCarbonGPerKg.toFixed(1)} g/kg` : 'N/A'],
                  ['Location',       `${result.inputs.lat.toFixed(4)}°N, ${result.inputs.lon.toFixed(4)}°E`],
                ].map(([k, v]) => (
                  <View key={k} style={styles.inputRow}>
                    <Text style={styles.inputKey}>{k}</Text>
                    <Text style={styles.inputVal}>{v}</Text>
                  </View>
                ))}
              </View>
            </BlurView>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  backButton:   { width: 40, height: 40, justifyContent: 'center' },
  headerTitle:  { fontSize: 18, fontWeight: '700', color: '#fff' },
  content:      { paddingHorizontal: 20 },
  parcelName:   { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 4 },
  location:     { fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 20 },

  // Loading / error
  loadingBox:   { alignItems: 'center', paddingVertical: 48, gap: 16 },
  loadingText:  { color: 'rgba(255,255,255,0.5)', textAlign: 'center', lineHeight: 22 },
  errorCard: {
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    marginBottom: 24,
    overflow: 'hidden',
  },
  errorText:    { color: '#EF4444', flex: 1 },

  // Card
  card: {
    borderRadius: 28,
    padding: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 20,
  },
  cardTag: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.35)',
    letterSpacing: 1.2,
    marginBottom: 16,
  },
  separator:    { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: 16 },
  subTitle:     { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.5)', marginBottom: 12 },

  // Module 1
  scoreRow:     { flexDirection: 'row', alignItems: 'center', gap: 16 },
  scoreCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber:  { fontSize: 30, fontWeight: '800' },
  scoreOutOf:   { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  scoreMeta:    { flex: 1, gap: 4 },
  scoreLabel:   { fontSize: 15, fontWeight: '700' },
  confidenceText: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  dataSourceText: { fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 8, lineHeight: 14 },
  componentGrid: { gap: 12 },
  recRow:       { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 6 },
  recText:      { flex: 1, fontSize: 12, color: 'rgba(255,255,255,0.6)', lineHeight: 18 },

  // Module 2
  zoneHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  zoneTitle:    { fontSize: 22, fontWeight: '800', color: '#fff' },
  zoneSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 4 },
  plantStatus:  { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 10, marginBottom: 4 },

  // Module 3
  trendHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  trendBig:     { fontSize: 24, fontWeight: '800' },
  trendChange:  { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 4 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statItem:     { minWidth: 80, gap: 4 },
  statLabel:    { fontSize: 10, color: 'rgba(255,255,255,0.3)', fontWeight: '600', letterSpacing: 0.5 },
  statValue:    { fontSize: 15, fontWeight: '700', color: '#fff' },

  // Tree count
  treeRow:      { flexDirection: 'row', alignItems: 'center' },
  treeCount:    { fontSize: 40, fontWeight: '800', color: '#fff' },
  treeSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },

  // Inputs
  inputsGrid:   { gap: 8 },
  inputRow:     { flexDirection: 'row', justifyContent: 'space-between' },
  inputKey:     { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  inputVal:     { fontSize: 12, color: '#fff', fontWeight: '600' },

  // Chart bar
  chartBarContainer: { gap: 6 },
  chartHeader:       { flexDirection: 'row', justifyContent: 'space-between' },
  chartLabel:        { fontSize: 12, color: 'rgba(255,255,255,0.55)', fontWeight: '500' },
  chartValue:        { fontSize: 12, color: '#fff', fontWeight: '700' },
  barBackground:     { height: 7, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' },
  barFill:           { height: '100%', borderRadius: 4 },
});
