import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Platform } from 'react-native';
import MapView, { Polygon, Marker, PROVIDER_GOOGLE, PROVIDER_DEFAULT } from 'react-native-maps';
import { Point } from '../utils/geo';

interface MapComponentProps {
  boundaryFeature: any;
  centroid: Point;
}

export default function MapComponent({ boundaryFeature, centroid }: MapComponentProps) {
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

  return (
    <View style={styles.container}>
      <MapView
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        style={styles.map}
        mapType="satellite"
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
        {/* Parcel Boundary Polygon */}
        <Polygon
          coordinates={coordinates}
          strokeColor="#FF9800"
          fillColor="rgba(255, 152, 0, 0.2)"
          strokeWidth={3}
        />

        {/* Centroid Marker */}
        <Marker 
          coordinate={{ latitude: centroid.lat, longitude: centroid.lng }}
          title="Parcel Centroid"
        >
          <View style={styles.markerDot} />
        </Marker>
      </MapView>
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
  }
});
