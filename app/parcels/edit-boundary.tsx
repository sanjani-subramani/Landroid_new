import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, Platform,
} from 'react-native';
import MapView, {
  Polygon, Marker, PROVIDER_GOOGLE, PROVIDER_DEFAULT, MapPressEvent,
} from 'react-native-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import proj4 from 'proj4';
import { useParcels } from '../../context/ParcelContext';
import { convertBoundaryToWGS84, calculateCentroid, calculateAreaSqM, sqMToAcres } from '../../utils/geo';

proj4.defs('EPSG:32643', '+proj=utm +zone=43 +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:4326',  '+proj=longlat +datum=WGS84 +no_defs');

interface LatLng { latitude: number; longitude: number; }

type EditMode = 'move' | 'add' | 'delete';

function toUTM(lat: number, lng: number): number[] {
  return proj4('EPSG:4326', 'EPSG:32643', [lng, lat]);
}

/** Euclidean distance between two LatLng points in degrees (good enough for nearest-edge check) */
function dist(a: LatLng, b: LatLng) {
  const dx = a.latitude - b.latitude;
  const dy = a.longitude - b.longitude;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Find the index AFTER which to insert a new point so it lands on the nearest edge */
function nearestEdgeInsertIndex(tap: LatLng, verts: LatLng[]): number {
  let bestIdx = 0;
  let bestD = Infinity;
  const n = verts.length;
  for (let i = 0; i < n; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % n];
    // Midpoint of each edge — find the edge whose midpoint is closest to the tap
    const mid: LatLng = {
      latitude:  (a.latitude  + b.latitude)  / 2,
      longitude: (a.longitude + b.longitude) / 2,
    };
    const d = dist(mid, tap);
    if (d < bestD) { bestD = d; bestIdx = i; }
  }
  // Insert after bestIdx (i.e. between bestIdx and bestIdx+1)
  return bestIdx + 1;
}

const MODE_CONFIG = {
  move:   { color: '#4CAF50', bg: 'rgba(76,175,80,0.18)',   stroke: '#4CAF50', icon: 'hand-left-outline',  label: 'Move Vertices' },
  add:    { color: '#3B82F6', bg: 'rgba(59,130,246,0.18)',  stroke: '#3B82F6', icon: 'add-circle-outline',  label: 'Tap map to add a vertex' },
  delete: { color: '#EF4444', bg: 'rgba(239,68,68,0.18)',   stroke: '#EF4444', icon: 'trash-outline',       label: 'Tap a vertex to delete it' },
};

export default function EditBoundaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { getParcelById, updateParcel } = useParcels();

  const [vertices, setVertices]           = useState<LatLng[]>([]);
  const [originalVerts, setOriginalVerts] = useState<LatLng[]>([]);
  const [centroid, setCentroid]           = useState<LatLng | null>(null);
  const [activeIdx, setActiveIdx]         = useState<number | null>(null);
  const [mode, setMode]                   = useState<EditMode>('move');
  const [saving, setSaving]               = useState(false);
  const [notFound, setNotFound]           = useState(false);
  const [hasChanges, setHasChanges]       = useState(false);

  const mapRef = useRef<MapView>(null);

  // ── Live area calculation ─────────────────────────────────────────────────
  // Convert WGS84 vertices → UTM → run Shoelace formula → acres
  const computedAreaAcres = useMemo(() => {
    if (vertices.length < 3) return null;
    try {
      const utmCoords = vertices.map(v => toUTM(v.latitude, v.longitude));
      return sqMToAcres(calculateAreaSqM(utmCoords));
    } catch {
      return null;
    }
  }, [vertices]);

  useEffect(() => {
    const parcel = getParcelById(id);
    if (!parcel) { setNotFound(true); return; }
    try {
      const wgs84 = convertBoundaryToWGS84([parcel.boundary]);
      if (!wgs84) throw new Error('null boundary');
      const ring: number[][] = wgs84.geometry.coordinates[0];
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

  // ── Handlers ──────────────────────────────────────────────────────────────

  const onMarkerDragEnd = useCallback((idx: number, coord: LatLng) => {
    if (mode !== 'move') return;
    setVertices(prev => { const n = [...prev]; n[idx] = coord; return n; });
    setHasChanges(true);
    setActiveIdx(null);
  }, [mode]);

  const onMarkerPress = useCallback((idx: number) => {
    if (mode !== 'delete') return;
    if (vertices.length <= 3) {
      return Alert.alert('Cannot Delete', 'A polygon must have at least 3 vertices.');
    }
    Alert.alert('Delete Vertex', `Remove vertex ${idx + 1}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        setVertices(prev => prev.filter((_, i) => i !== idx));
        setHasChanges(true);
      }},
    ]);
  }, [mode, vertices.length]);

  const onMapPress = useCallback((e: MapPressEvent) => {
    if (mode !== 'add') return;
    const tap = e.nativeEvent.coordinate;
    setVertices(prev => {
      const insertAt = nearestEdgeInsertIndex(tap, prev);
      const next = [...prev];
      next.splice(insertAt, 0, tap);
      return next;
    });
    setHasChanges(true);
  }, [mode]);

  const handleReset = () => {
    Alert.alert('Reset Boundary', 'Discard all changes?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => {
        setVertices(originalVerts.map(v => ({ ...v })));
        setHasChanges(false);
        setMode('move');
      }},
    ]);
  };

  const handleSave = async () => {
    if (vertices.length < 3) return Alert.alert('Error', 'A boundary needs at least 3 points.');
    setSaving(true);
    try {
      const utmCoords = vertices.map(v => toUTM(v.latitude, v.longitude));
      const closedRing = [...utmCoords, utmCoords[0]];
      const parcel = getParcelById(id);
      if (!parcel) throw new Error('Parcel not found');
      const updatedBoundary = {
        ...parcel.boundary,
        geometry: { ...parcel.boundary.geometry, type: 'Polygon', coordinates: [closedRing] },
      };
      // Persist boundary + auto-recalculated area together
      const autoArea = sqMToAcres(calculateAreaSqM(utmCoords));
      await updateParcel(id, { boundary: updatedBoundary, area: parseFloat(autoArea.toFixed(4)) });
      Alert.alert('Saved', `Boundary updated.\nNew area: ${autoArea.toFixed(2)} acres`, [
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // ── Guards ─────────────────────────────────────────────────────────────────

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

  const mc = MODE_CONFIG[mode];

  return (
    <View style={styles.container}>

      {/* ── Map ── */}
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
        onPress={onMapPress}
      >
        {/* Live polygon */}
        <Polygon
          coordinates={vertices}
          strokeColor={mc.stroke}
          fillColor={mc.bg}
          strokeWidth={2.5}
          tappable={false}
        />

        {/* Mid-point "add here" markers in Add mode */}
        {mode === 'add' && vertices.map((v, i) => {
          const next = vertices[(i + 1) % vertices.length];
          const mid: LatLng = {
            latitude:  (v.latitude  + next.latitude)  / 2,
            longitude: (v.longitude + next.longitude) / 2,
          };
          return (
            <Marker
              key={`mid-${i}`}
              coordinate={mid}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={() => {
                setVertices(prev => {
                  const next2 = [...prev];
                  next2.splice(i + 1, 0, mid);
                  return next2;
                });
                setHasChanges(true);
              }}
            >
              <View style={styles.midpoint}>
                <Ionicons name="add" size={11} color="#fff" />
              </View>
            </Marker>
          );
        })}

        {/* Vertex markers */}
        {vertices.map((v, i) => (
          <Marker
            key={`v-${i}-${vertices.length}`}
            coordinate={v}
            draggable={mode === 'move'}
            anchor={{ x: 0.5, y: 0.5 }}
            onDragStart={() => setActiveIdx(i)}
            onDragEnd={e => onMarkerDragEnd(i, e.nativeEvent.coordinate)}
            onPress={() => onMarkerPress(i)}
          >
            <View style={[
              styles.vertex,
              mode === 'delete' && styles.vertexDelete,
              mode === 'move' && activeIdx === i && styles.vertexActive,
              { borderColor: mode === 'delete' ? '#EF4444' : '#fff' },
            ]}>
              {mode === 'delete'
                ? <Ionicons name="close" size={11} color="#fff" />
                : <Text style={styles.vertexLabel}>{i + 1}</Text>}
            </View>
          </Marker>
        ))}
      </MapView>

      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <BlurView intensity={50} tint="dark" style={styles.headerBlur}>
          <TouchableOpacity onPress={() => {
            if (hasChanges) {
              Alert.alert('Unsaved Changes', 'Leave without saving?', [
                { text: 'Stay', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: () => router.back() },
              ]);
            } else router.back();
          }} style={styles.iconBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>

          <View style={{ alignItems: 'center' }}>
            <Text style={styles.headerTitle}>Edit Boundary</Text>
            <Text style={styles.headerSub}>
              {vertices.length} vertices
              {computedAreaAcres !== null
                ? `  •  ${computedAreaAcres.toFixed(2)} ac`
                : ''}
            </Text>
          </View>

          <TouchableOpacity onPress={handleReset} style={styles.iconBtn} disabled={!hasChanges}>
            <Ionicons name="refresh-outline" size={22} color={hasChanges ? '#FFC107' : 'rgba(255,255,255,0.2)'} />
          </TouchableOpacity>
        </BlurView>
      </View>

      {/* ── Mode hint chip ── */}
      <View style={[styles.hintWrap, { top: insets.top + 80 }]}>
        <BlurView intensity={60} tint="dark" style={[styles.hintBlur, { borderColor: mc.color + '55' }]}>
          <Ionicons name={mc.icon as any} size={13} color={mc.color} />
          <Text style={[styles.hintText, { color: mc.color }]}>{mc.label}</Text>
        </BlurView>
      </View>

      {/* ── Mode toolbar + Save ── */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <BlurView intensity={60} tint="dark" style={styles.footerBlur}>

          {/* Mode selector */}
          <View style={styles.modeRow}>
            {(['move', 'add', 'delete'] as EditMode[]).map(m => {
              const cfg = MODE_CONFIG[m];
              const active = mode === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.modeBtn, active && { backgroundColor: cfg.color + '33', borderColor: cfg.color }]}
                  onPress={() => { setMode(m); setActiveIdx(null); }}
                >
                  <Ionicons name={cfg.icon as any} size={18} color={active ? cfg.color : 'rgba(255,255,255,0.45)'} />
                  <Text style={[styles.modeBtnLabel, { color: active ? cfg.color : 'rgba(255,255,255,0.45)' }]}>
                    {m.charAt(0).toUpperCase() + m.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Save */}
          <TouchableOpacity
            style={[styles.saveBtn, (!hasChanges || saving) && { opacity: 0.45 }]}
            onPress={handleSave}
            disabled={saving || !hasChanges}
          >
            {saving
              ? <ActivityIndicator color="#000" size="small" />
              : <>
                  <Ionicons name="checkmark-circle" size={20} color="#000" />
                  <Text style={styles.saveBtnText}>Save Boundary</Text>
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

  header:       { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16 },
  headerBlur:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 20, overflow: 'hidden', padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  iconBtn:      { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', justifyContent: 'center', alignItems: 'center' },
  headerTitle:  { fontSize: 15, fontWeight: '700', color: '#fff' },
  headerSub:    { fontSize: 11, color: 'rgba(255,255,255,0.4)' },

  hintWrap:     { position: 'absolute', left: 16, right: 16 },
  hintBlur:     { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, overflow: 'hidden', padding: 10, paddingHorizontal: 14, borderWidth: 1 },
  hintText:     { fontSize: 12, fontWeight: '600' },

  // Vertex pins
  vertex:       { width: 30, height: 30, borderRadius: 15, backgroundColor: '#4CAF50', borderWidth: 2.5, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 6 },
  vertexActive: { backgroundColor: '#FFC107', transform: [{ scale: 1.3 }] },
  vertexDelete: { backgroundColor: '#EF4444' },
  vertexLabel:  { fontSize: 9, fontWeight: '800', color: '#fff' },
  midpoint:     { width: 20, height: 20, borderRadius: 10, backgroundColor: '#3B82F6', borderWidth: 1.5, borderColor: '#fff', justifyContent: 'center', alignItems: 'center', opacity: 0.85 },

  // Footer
  footer:       { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 14 },
  footerBlur:   { borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', padding: 16, gap: 14 },

  modeRow:      { flexDirection: 'row', gap: 10 },
  modeBtn:      { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.04)' },
  modeBtnLabel: { fontSize: 11, fontWeight: '700' },

  saveBtn:      { backgroundColor: '#4CAF50', height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  saveBtnText:  { color: '#000', fontWeight: '800', fontSize: 15 },
});
