import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, Switch,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useParcels } from '../../context/ParcelContext';

const STATUS_OPTIONS: Array<'healthy' | 'at-risk' | 'unknown'> = ['healthy', 'at-risk', 'unknown'];

const STATUS_COLORS: Record<string, string> = {
  healthy:  '#4CAF50',
  'at-risk': '#EF4444',
  unknown:  '#FFC107',
};

export default function EditParcelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getParcelById, updateParcel } = useParcels();

  const [name, setName]         = useState('');
  const [area, setArea]         = useState('');
  const [ownerId, setOwnerId]   = useState('');
  const [status, setStatus]     = useState<'healthy' | 'at-risk' | 'unknown'>('unknown');
  const [resetBoundary, setResetBoundary] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Populate form with existing parcel data
  useEffect(() => {
    const parcel = getParcelById(id);
    if (!parcel) { setNotFound(true); return; }
    setName(parcel.name);
    setArea(String(parcel.area));
    setOwnerId(parcel.ownerId ?? '');
    setStatus(parcel.status);
  }, [id]);

  const handleSave = async () => {
    if (!name.trim()) {
      return Alert.alert('Validation Error', 'Parcel name cannot be empty.');
    }
    const parsedArea = parseFloat(area);
    if (isNaN(parsedArea) || parsedArea <= 0) {
      return Alert.alert('Validation Error', 'Please enter a valid area in acres.');
    }

    setLoading(true);
    try {
      const updates: Record<string, any> = {
        name:    name.trim(),
        area:    parsedArea,
        ownerId: ownerId.trim() || null,
        status,
      };

      // If consultant chose to reset the boundary — re-use the demo boundary file
      // (in production this would accept a GeoJSON upload)
      if (resetBoundary) {
        const demoBoundary = require('../../data/Boundary.json').features[0];
        updates.boundary = demoBoundary;
      }

      await updateParcel(id, updates);

      Alert.alert('Saved', 'Parcel updated successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      console.error('[EditParcel] Update failed:', e?.message ?? e);
      Alert.alert('Error', `Could not update parcel: ${e?.message ?? 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Parcel',
      'This action cannot be undone. Are you sure you want to delete this parcel?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => Alert.alert('Coming Soon', 'Parcel deletion will be available in the next release.'),
        },
      ]
    );
  };

  if (notFound) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>Parcel not found.</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Parcel</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading} style={styles.saveBtn}>
          {loading
            ? <ActivityIndicator color="#000" size="small" />
            : <Text style={styles.saveBtnText}>Save</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 60 }}
      >

        {/* ─── Parcel Info ─────────────────────────────────────────── */}
        <Text style={styles.sectionLabel}>Parcel Information</Text>
        <View style={styles.card}>
          {/* Name */}
          <Text style={styles.fieldLabel}>Parcel Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Kallapuram North"
            placeholderTextColor="rgba(255,255,255,0.3)"
            returnKeyType="next"
          />

          <View style={styles.divider} />

          {/* Area */}
          <Text style={styles.fieldLabel}>Area (Acres)</Text>
          <TextInput
            style={styles.input}
            value={area}
            onChangeText={setArea}
            placeholder="e.g. 4.2"
            placeholderTextColor="rgba(255,255,255,0.3)"
            keyboardType="decimal-pad"
          />
        </View>

        {/* ─── Status ──────────────────────────────────────────────── */}
        <Text style={[styles.sectionLabel, { marginTop: 28 }]}>Health Status</Text>
        <View style={styles.statusRow}>
          {STATUS_OPTIONS.map((s) => {
            const active = status === s;
            const color  = STATUS_COLORS[s];
            return (
              <TouchableOpacity
                key={s}
                style={[
                  styles.statusChip,
                  { borderColor: active ? color : 'rgba(255,255,255,0.1)' },
                  active && { backgroundColor: color + '22' },
                ]}
                onPress={() => setStatus(s)}
              >
                <View style={[styles.statusDot, { backgroundColor: active ? color : 'rgba(255,255,255,0.2)' }]} />
                <Text style={[styles.statusText, { color: active ? color : 'rgba(255,255,255,0.5)' }]}>
                  {s.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ─── Owner ───────────────────────────────────────────────── */}
        <Text style={[styles.sectionLabel, { marginTop: 28 }]}>Assigned Landowner</Text>
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Landowner ID / Phone</Text>
          <TextInput
            style={styles.input}
            value={ownerId}
            onChangeText={setOwnerId}
            placeholder="demo-+2222222222"
            placeholderTextColor="rgba(255,255,255,0.3)"
            autoCapitalize="none"
          />
          <Text style={styles.hint}>
            Leave blank to create an unassigned parcel.
          </Text>
        </View>

        {/* ─── Boundary ────────────────────────────────────────────── */}
        <Text style={[styles.sectionLabel, { marginTop: 28 }]}>Geospatial Boundary</Text>
        <BlurView intensity={20} tint="dark" style={styles.boundaryCard}>
          <View style={styles.boundaryRow}>
            <View style={styles.boundaryIcon}>
              <Ionicons name="map-outline" size={22} color="#4CAF50" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.boundaryTitle}>Reset to Demo Boundary</Text>
              <Text style={styles.boundaryDesc}>
                Re-applies the Kallapuram GeoJSON boundary file.
                {'\n'}(Live boundary upload coming in v2.)
              </Text>
            </View>
            <Switch
              value={resetBoundary}
              onValueChange={setResetBoundary}
              trackColor={{ false: 'rgba(255,255,255,0.1)', true: '#4CAF5044' }}
              thumbColor={resetBoundary ? '#4CAF50' : 'rgba(255,255,255,0.4)'}
            />
          </View>

          {resetBoundary && (
            <View style={styles.warningBanner}>
              <Ionicons name="warning-outline" size={14} color="#FFC107" />
              <Text style={styles.warningText}>
                The existing boundary will be replaced on save.
              </Text>
            </View>
          )}
        </BlurView>

        {/* ─── Save Button ─────────────────────────────────────────── */}
        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#000" />
            : <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#000" />
                <Text style={styles.primaryBtnText}>Save Changes</Text>
              </>}
        </TouchableOpacity>

        {/* ─── Danger Zone ─────────────────────────────────────────── */}
        <Text style={[styles.sectionLabel, { marginTop: 28, color: '#EF4444' }]}>Danger Zone</Text>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
          <Text style={styles.deleteBtnText}>Delete this Parcel</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1 },
  center:         { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  notFoundText:   { color: '#fff', fontSize: 18, marginBottom: 20 },
  backBtn:        { padding: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12 },
  backBtnText:    { color: '#fff', fontWeight: 'bold' },

  header:         { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  iconBtn:        { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
  headerTitle:    { fontSize: 18, fontWeight: '700', color: '#fff' },
  saveBtn:        { backgroundColor: '#4CAF50', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 8, minWidth: 60, alignItems: 'center' },
  saveBtnText:    { color: '#000', fontWeight: '800', fontSize: 14 },

  content:        { flex: 1, paddingHorizontal: 24 },
  sectionLabel:   { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 12 },

  card:           { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  fieldLabel:     { fontSize: 11, color: 'rgba(255,255,255,0.35)', marginBottom: 6, letterSpacing: 0.5 },
  input:          { color: '#fff', fontSize: 16, height: 42, paddingVertical: 0 },
  divider:        { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: 14 },
  hint:           { fontSize: 11, color: 'rgba(255,255,255,0.25)', marginTop: 8 },

  statusRow:      { flexDirection: 'row', gap: 10 },
  statusChip:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, gap: 6 },
  statusDot:      { width: 7, height: 7, borderRadius: 4 },
  statusText:     { fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  boundaryCard:   { borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', padding: 20 },
  boundaryRow:    { flexDirection: 'row', alignItems: 'center', gap: 14 },
  boundaryIcon:   { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(76,175,80,0.12)', justifyContent: 'center', alignItems: 'center' },
  boundaryTitle:  { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  boundaryDesc:   { fontSize: 12, color: 'rgba(255,255,255,0.4)', lineHeight: 18 },
  warningBanner:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, backgroundColor: 'rgba(255,193,7,0.08)', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: 'rgba(255,193,7,0.2)' },
  warningText:    { fontSize: 12, color: '#FFC107', flex: 1 },

  primaryBtn:     { marginTop: 28, backgroundColor: '#fff', height: 60, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryBtnText: { color: '#000', fontWeight: '800', fontSize: 16 },

  deleteBtn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.3)', backgroundColor: 'rgba(239,68,68,0.06)' },
  deleteBtnText:  { color: '#EF4444', fontWeight: '700', fontSize: 14 },
});
