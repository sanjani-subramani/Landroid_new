import React from 'react';
import { StyleSheet, View, Text, Platform, TouchableOpacity } from 'react-native';
import MapView, { Polygon, Marker, PROVIDER_GOOGLE, PROVIDER_DEFAULT } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Point } from '../utils/geo';

interface MapComponentProps {
  boundaryFeature: any;
  centroid: Point;
  status?: 'healthy' | 'at-risk' | 'unknown';
}

export default function MapComponent({ boundaryFeature, centroid, status }: MapComponentProps) {
  const [mapMode, setMapMode] = React.useState<'satellite' | 'ndvi'>('satellite');

  if (!boundaryFeature || !centroid) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading Map Data...</Text>
      </View>
    );
  }

  // Convert WGS84 GeoJSON [lng, lat] to react-native-maps {latitude, longitude}
  const coordinates = boundaryFeature.geometry.coordinates[0].map((coord: number[]) => ({
    latitude: coord[1],
    longitude: coord[0],
  }));

  const getHealthColors = () => {
    if (mapMode === 'satellite') {
      return { stroke: '#FF9800', fill: 'rgba(255, 152, 0, 0.2)' };
    }
    
    // NDVI Mode Color Mapping
    switch (status) {
      case 'healthy':
        return { stroke: '#4CAF50', fill: 'rgba(76, 175, 80, 0.4)' };
      case 'at-risk':
        return { stroke: '#EF4444', fill: 'rgba(239, 68, 68, 0.4)' };
      default:
        return { stroke: '#FFC107', fill: 'rgba(255, 193, 7, 0.4)' };
    }
  };

  const colors = getHealthColors();

  // Simulated precision zones for NDVI mode (Part 5.2 of roadmap)
  // We take subsets of the polygon to show "hotspots"
  const atRiskZone = coordinates.slice(8, 18);
  const moderateZone = coordinates.slice(25, 35);

  return (
    <View style={styles.container}>
      <MapView
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        style={styles.map}
        mapType={mapMode === 'satellite' ? 'satellite' : 'standard'}
        initialRegion={{
          latitude: centroid.lat,
          longitude: centroid.lng,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
        showsUserLocation={true}
        loadingEnabled={true}
        loadingBackgroundColor="#1E293B"
      >
        {/* Main Parcel Boundary */}
        <Polygon
          coordinates={coordinates}
          strokeColor={colors.stroke}
          fillColor={mapMode === 'satellite' ? colors.fill : 'rgba(76, 175, 80, 0.2)'} // Base Green for NDVI
          strokeWidth={3}
        />

        {/* Sub-Zones (Only in NDVI mode) */}
        {mapMode === 'ndvi' && (
          <>
            <Polygon 
              coordinates={atRiskZone}
              fillColor="rgba(239, 68, 68, 0.6)"
              strokeColor="#EF4444"
              strokeWidth={2}
            />
            <Polygon 
              coordinates={moderateZone}
              fillColor="rgba(255, 193, 7, 0.6)"
              strokeColor="#FFC107"
              strokeWidth={2}
            />
          </>
        )}

        {/* Centroid Marker */}
        <Marker 
          coordinate={{ latitude: centroid.lat, longitude: centroid.lng }}
          title="Parcel Centroid"
        >
          <View style={styles.markerDot} />
        </Marker>
      </MapView>

      {/* Legend for NDVI */}
      {mapMode === 'ndvi' && (
        <BlurView intensity={60} tint="dark" style={styles.legendContainer}>
           <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
              <Text style={styles.legendText}>Healthy</Text>
           </View>
           <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#FFC107' }]} />
              <Text style={styles.legendText}>Moderate</Text>
           </View>
           <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
              <Text style={styles.legendText}>At Risk</Text>
           </View>
        </BlurView>
      )}

      {/* Layer Toggles */}
      <View style={styles.toggleContainer}>
        <BlurView intensity={40} tint="dark" style={styles.toggleGroup}>
          <TouchableOpacity 
            onPress={() => setMapMode('satellite')}
            style={[styles.toggleBtn, mapMode === 'satellite' && styles.toggleBtnActive]}
          >
            <Ionicons name="earth" size={16} color={mapMode === 'satellite' ? '#000' : '#fff'} />
            <Text style={[styles.toggleLabel, { color: mapMode === 'satellite' ? '#000' : '#fff' }]}>SAT</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setMapMode('ndvi')}
            style={[styles.toggleBtn, mapMode === 'ndvi' && styles.toggleBtnActive]}
          >
            <Ionicons name="leaf" size={16} color={mapMode === 'ndvi' ? '#000' : '#fff'} />
            <Text style={[styles.toggleLabel, { color: mapMode === 'ndvi' ? '#000' : '#fff' }]}>NDVI</Text>
          </TouchableOpacity>
        </BlurView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 24,
  },
  loadingText: {
    color: '#94A3B8',
  },
  markerDot: {
    width: 14,
    height: 14,
    backgroundColor: '#EF4444',
    borderRadius: 7,
    borderWidth: 2,
    borderColor: 'white',
  },
  toggleContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 4,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  toggleBtnActive: {
    backgroundColor: '#fff',
  },
  toggleLabel: {
    fontSize: 10,
    fontWeight: '800',
  },
  legendContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    padding: 12,
    borderRadius: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  }
});
