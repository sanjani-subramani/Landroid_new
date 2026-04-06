import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, Platform,
} from 'react-native';
import MapView, {
  Polygon, Marker, PROVIDER_GOOGLE, PROVIDER_DEFAULT,
} from 'react-native-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import proj4 from 'proj4';
import { useParcels } from '../../context/ParcelContext';
import { convertBoundaryToWGS84, calculateCentroid } from '../../utils/geo';

// Ensure UTM Zone 43N is defined
proj4.defs('EPSG:32643', '+proj=utm +zone=43 +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:4326',  '+proj=longlat +datum=WGS84 +no_defs');

interface LatLng { latitude: number; longitude: number; }

/** Convert a WGS84 {lat, lng} back to UTM EPSG:32643 [x, y] */
function toUTM(lat: number, lng: number): number[] {
  return proj4('EPSG:4326', 'EPSG:32643', [lng, lat]);
}

export default function EditBoundaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { getParcelById, updateParcel } = useParcels();

  const [vertices, setVertices]         = useState<LatLng[]>([]);
  const [originalVerts, setOriginalVerts] = useState<LatLng[]>([]);
  const [centroid, setCentroid]         = useState<LatLng | null>(null);
  const [activeIdx, setActiveIdx]       = useState<number | null>(null);
  const [saving, setSaving]             = useState(false);
  const [notFound, setNotFound]         = useState(false);
  const [hasChanges, setHasChanges]     = useState(false);

  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    const parcel = getParcelById(id);
    if (!parcel) { setNotFound(true); return; }

    try {
      const wgs84 = convertBoundaryToWGS84([parcel.boundary]);
      if (!wgs84) throw new Error('convertBoundaryToWGS84 returned null');

      const ring: number[][] = wgs84.geometry.coordinates[0];
      // Drop the duplicate closing vertex (GeoJSON polygons repeat first coord at end)
      const open = ring[ring.length - 1][0] === ring[0][0] &&
                   ring[ring.length - 1][1] === ring[0][1]
                   ? ring.slice(0, -1)
                   : ring;

      const verts: LatLng[] = open.map(([lng, lat]) => ({ latitude: lat, longitude: lng }));
      setVertices(verts);
      setOriginalVerts(verts.map(v => ({ ...v })));

      const c = calculateCentroid(open);
      setCentroid({ latitude: c.lat, longitude: c.lng });
    } catch (e) {
      console.error('[EditBoundary] Parse error:', e);
      setNotFound(true);
    }
  }, [id]);

  const onMarkerDragEnd = (idx: number, coord: LatLng) => {
    setVertices(prev => {
      const next = [...prev];
      next[idx] = coord;
      return next;
    });
    setHasChanges(true);
    setActiveIdx(null);
  };

  const handleReset = () => {
    Alert.alert('Reset Boundary', 'Discard all changes and restore the original boundary?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => {
        setVertices(originalVerts.map(v => ({ ...v })));
        setHasChanges(false);
      }},
    ]);
  };

  const handleSave = async () => {
    if (vertices.length < 3) {
      return Alert.alert('Error', 'A boundary must have at least 3 points.');
    }
    setSaving(true);
    try {
      // Convert WGS84 vertices back to UTM for storage (same format as original)
      const utmCoords: number[][] = vertices.map(v => toUTM(v.latitude, v.longitude));
      // Close the ring (GeoJSON requires first === last)
      const closedRing = [...utmCoords, utmCoords[0]];

      const parcel = getParcelById(id);
      if (!parcel) throw new Error('Parcel not found');

      // Rebuild the boundary Feature preserving original properties
      const updatedBoundary = {
        ...parcel.boundary,
        geometry: {
          ...parcel.boundary.geometry,
          type: 'Polygon',
          coordinates: [closedRing],
        },
      };

      await updateParcel(id, { boundary: updatedBoundary });

      Alert.alert('Boundary Saved', 'The parcel boundary has been updated.', [
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      console.error('[EditBoundary] Save error:', e);
      Alert.alert('Error', `Could not save boundary: ${e?.message ?? 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  if (notFound) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Parcel not found or boundary is invalid.</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!centroid || vertices.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Loading boundary…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* Full-screen Map */}
      <MapView
        ref={mapRef}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        mapType="satellite"
        initialRegion={{
          latitude:      centroid.latitude,
          longitude:     centroid.longitude,
          latitudeDelta: 0.006,
          longitudeDelta: 0.006,
        }}
      >
        {/* Live Polygon — updates as user drags */}
        <Polygon
          coordinates={vertices}
          strokeColor={hasChanges ? '#FFC107' : '#4CAF50'}
          fillColor={hasChanges ? 'rgba(255,193,7,0.15)' : 'rgba(76,175,80,0.18)'}
          strokeWidth={2.5}
        />

        {/* Draggable Vertex Markers */}
        {vertices.map((v, i) => (
          <Marker
            key={`vertex-${i}`}
            coordinate={v}
            draggable
            anchor={{ x: 0.5, y: 0.5 }}
            onDragStart={() => setActiveIdx(i)}
            onDragEnd={(e) => onMarkerDragEnd(i, e.nativeEvent.coordinate)}
          >
            <View style={[
              styles.vertex,
              activeIdx === i && styles.vertexActive,
            ]}>
              <Text style={styles.vertexLabel}>{i + 1}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* ── Header bar ── */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <BlurView intensity={50} tint="dark" style={styles.headerBlur}>
          <TouchableOpacity onPress={() => {
            if (hasChanges) {
              Alert.alert('Unsaved Changes', 'You have unsaved changes. Are you sure you want to leave?', [
                { text: 'Stay', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: () => router.back() },
              ]);
            } else {
              router.back();
            }
          }} style={styles.iconBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>

          <View>
            <Text style={styles.headerTitle}>Edit Boundary</Text>
            <Text style={styles.headerSub}>{vertices.length} vertices • drag to reshape</Text>
          </View>

          <TouchableOpacity onPress={handleReset} style={styles.iconBtn} disabled={!hasChanges}>
            <Ionicons name="refresh-outline" size={22} color={hasChanges ? '#FFC107' : 'rgba(255,255,255,0.2)'} />
          </TouchableOpacity>
        </BlurView>
      </View>

      {/* ── Instructions chip ── */}
      {!hasChanges && (
        <View style={[styles.hint, { top: insets.top + 80 }]}>
          <BlurView intensity={60} tint="dark" style={styles.hintBlur}>
            <Ionicons name="hand-left-outline" size={14} color="#4CAF50" />
            <Text style={styles.hintText}>Drag the numbered pins to adjust the boundary</Text>
          </BlurView>
        </View>
      )}

      {/* ── Changed indicator ── */}
      {hasChanges && (
        <View style={[styles.hint, { top: insets.top + 80 }]}>
          <BlurView intensity={60} tint="dark" style={[styles.hintBlur, styles.hintWarning]}>
            <Ionicons name="warning-outline" size={14} color="#FFC107" />
            <Text style={[styles.hintText, { color: '#FFC107' }]}>Unsaved changes</Text>
          </BlurView>
        </View>
      )}

      {/* ── Save button ── */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <BlurView intensity={60} tint="dark" style={styles.footerBlur}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving || !hasChanges}
          >
            {saving
              ? <ActivityIndicator color="#000" size="small" />
              : <>
                  <Ionicons name="checkmark-circle" size={20} color="#000" />
                  <Text style={styles.saveBtnText}>Save New Boundary</Text>
                </>}
          </TouchableOpacity>
        </BlurView>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#0f172a' },
  center:       { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center', gap: 16 },
  errorText:    { color: '#fff', fontSize: 16, textAlign: 'center', paddingHorizontal: 24 },
  loadingText:  { color: 'rgba(255,255,255,0.5)', fontSize: 14 },
  backBtn:      { padding: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12 },
  backBtnText:  { color: '#fff', fontWeight: 'bold' },

  // Header
  header:       { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16 },
  headerBlur:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 20, overflow: 'hidden', padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  iconBtn:      { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', justifyContent: 'center', alignItems: 'center' },
  headerTitle:  { fontSize: 16, fontWeight: '700', color: '#fff', textAlign: 'center' },
  headerSub:    { fontSize: 11, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },

  // Hint
  hint:         { position: 'absolute', left: 16, right: 16 },
  hintBlur:     { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, overflow: 'hidden', padding: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: 'rgba(76,175,80,0.3)' },
  hintWarning:  { borderColor: 'rgba(255,193,7,0.3)' },
  hintText:     { fontSize: 12, color: 'rgba(255,255,255,0.7)', flex: 1 },

  // Vertex marker
  vertex:       { width: 30, height: 30, borderRadius: 15, backgroundColor: '#4CAF50', borderWidth: 2.5, borderColor: '#fff', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 5 },
  vertexActive: { backgroundColor: '#FFC107', transform: [{ scale: 1.3 }] },
  vertexLabel:  { fontSize: 9, fontWeight: '800', color: '#fff' },

  // Footer
  footer:       { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 16 },
  footerBlur:   { borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', padding: 16 },
  saveBtn:      { backgroundColor: '#4CAF50', height: 54, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  saveBtnText:  { color: '#000', fontWeight: '800', fontSize: 16 },
});
