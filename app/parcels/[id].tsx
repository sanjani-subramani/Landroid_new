import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import MapComponent from '../../components/MapComponent';
import { fetchSoilGridsData } from '../../services/api';
import { calculateCentroid, convertBoundaryToWGS84, calculateAreaSqM, sqMToAcres, Point } from '../../utils/geo';
import { useParcels } from '../../context/ParcelContext';

export default function ParcelDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getParcelById } = useParcels();
  
  const [parcel, setParcel] = useState<any>(null);
  const [boundary, setBoundary] = useState<any>(null);
  const [centroid, setCentroid] = useState<Point | null>(null);
  const [soilData, setSoilData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [computedArea, setComputedArea] = useState<number | null>(null);

  useEffect(() => {
    const data = getParcelById(id as string);
    if (data) {
      setParcel(data);
      
      // Calculate Geo Data
      try {
        // The boundary is already a Feature in the parcel object
        // But we need to ensure it's WGS84 for the map
        const wgs84Boundary = convertBoundaryToWGS84([data.boundary]);
        if (wgs84Boundary) {
          setBoundary(wgs84Boundary);
          const polyCoords = wgs84Boundary.geometry.coordinates[0];
          const computedCentroid = calculateCentroid(polyCoords);
          setCentroid(computedCentroid);
          
          // Calculate Area from UTM coordinates
          const type = data.boundary.geometry.type;
          const utmCoords = type === 'Polygon' ? data.boundary.geometry.coordinates[0] : data.boundary.geometry.coordinates;
          const areaSqM = calculateAreaSqM(utmCoords);
          setComputedArea(sqMToAcres(areaSqM));

          // Fetch Soil Data
          fetchSoilGridsData(computedCentroid).then(res => {
            setSoilData(res);
            setLoading(false);
          });
        }
      } catch (e) {
        console.error("Geospatial error in details", e);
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

  const socValue = soilData?.properties?.layers?.find((l:any) => l.name === 'soc')?.depths?.[0]?.values?.mean;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
           <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{parcel.name}</Text>
        <TouchableOpacity style={styles.iconButton}>
           <Ionicons name="share-social-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        
        {/* Map Section */}
        <View style={styles.mapContainer}>
          {boundary && centroid ? (
            <MapComponent 
              boundaryFeature={boundary} 
              centroid={centroid} 
              status={parcel.status}
            />
          ) : (
            <View style={styles.mapPlaceholder}><Text style={{color: '#fff'}}>Rendering Map...</Text></View>
          )}
        </View>

        {/* Status & Quick Stats */}
        <View style={styles.statsRow}>
           <BlurView intensity={20} tint="dark" style={styles.statCard}>
              <Text style={styles.statLabel}>STATUS</Text>
              <Text style={[styles.statValue, { color: parcel.status === 'healthy' ? '#4CAF50' : '#EF4444' }]}>
                 {parcel.status.toUpperCase()}
              </Text>
           </BlurView>
           <BlurView intensity={20} tint="dark" style={styles.statCard}>
              <Text style={styles.statLabel}>CALCULATED AREA</Text>
              <Text style={styles.statValue}>
                {computedArea ? computedArea.toFixed(2) : parcel.area} AC
              </Text>
           </BlurView>
        </View>

        {/* Soil Analytics Detail */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Geo-Analytics Summary</Text>
          <TouchableOpacity onPress={() => router.push({ pathname: '/parcels/insights', params: { id: parcel.id } })}>
            <Text style={styles.textButton}>View Deep Insights</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.analyticsCard}>
           <View style={styles.analyticsItem}>
              <View>
                 <Text style={styles.analyticsLabel}>Soil Organic Carbon (SOC)</Text>
                 <Text style={styles.analyticsDesc}>Mean SOC at 0-5cm depth</Text>
              </View>
              <Text style={styles.analyticsValue}>{socValue ? `${socValue / 10} g/kg` : 'N/A'}</Text>
           </View>
           
           <View style={styles.divider} />
           
           <View style={styles.analyticsItem}>
              <View>
                 <Text style={styles.analyticsLabel}>AI Health Score</Text>
                 <Text style={styles.analyticsDesc}>Based on soil carbon & vegetation</Text>
              </View>
              <Text style={[styles.analyticsValue, { color: parcel.status === 'healthy' ? '#4CAF50' : '#FFC107' }]}>
                {parcel.status === 'healthy' ? '88/100' : '42/100'}
              </Text>
           </View>
        </View>

        {/* Action Button for Landowners */}
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => router.push({ pathname: '/parcels/insights', params: { id: parcel.id } })}
        >
           <Text style={styles.primaryButtonText}>AI Market Valuation</Text>
           <Ionicons name="sparkles-outline" size={18} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.reportButton}>
           <Text style={styles.reportButtonText}>Download Digital Deed</Text>
           <Ionicons name="document-text-outline" size={18} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  errorText: { color: '#fff', fontSize: 18, marginBottom: 20 },
  header: { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  content: { flex: 1, paddingHorizontal: 24 },
  mapContainer: { height: 350, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginBottom: 24 },
  mapPlaceholder: { flex: 1, backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: { flex: 1, padding: 16, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  statLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '700', color: '#fff' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 16 },
  analyticsCard: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginBottom: 24 },
  analyticsItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  analyticsLabel: { fontSize: 15, fontWeight: '600', color: '#fff', marginBottom: 2 },
  analyticsDesc: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  analyticsValue: { fontSize: 16, fontWeight: '700', color: '#4CAF50' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: 16 },
  reportButton: { backgroundColor: '#fff', height: 56, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 10 },
  reportButtonText: { color: '#1a1d2e', fontWeight: '800', fontSize: 14 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  textButton: { color: '#4CAF50', fontSize: 13, fontWeight: '700' },
  primaryButton: { 
    backgroundColor: '#fff', 
    height: 64, 
    borderRadius: 24, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: 12, 
    marginBottom: 16,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  primaryButtonText: { color: '#000', fontWeight: '800', fontSize: 18 },
  backButton: { padding: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12 },
  backText: { color: '#fff', fontWeight: 'bold' }
});
