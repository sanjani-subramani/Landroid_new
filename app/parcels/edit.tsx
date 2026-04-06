import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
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
  const { getParcelById, updateParcel, deleteParcel } = useParcels();

  const [name, setName]         = useState('');
  const [area, setArea]         = useState('');
  const [ownerId, setOwnerId]   = useState('');
  const [status, setStatus]     = useState<'healthy' | 'at-risk' | 'unknown'>('unknown');
  const [loading, setLoading]   = useState(false);
  const [deleting, setDeleting] = useState(false);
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
      `Are you sure you want to permanently delete "${name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // Second confirmation for safety
            Alert.alert(
              'Confirm Delete',
              'This will permanently remove the parcel and all its data from the system.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete It',
                  style: 'destructive',
                  onPress: async () => {
                    setDeleting(true);
                    try {
                      await deleteParcel(id);
                      // Navigate back to parcel list — parcel no longer exists
                      router.replace('/parcels' as any);
                    } catch (e: any) {
                      setDeleting(false);
                      Alert.alert('Error', `Could not delete parcel: ${e?.message ?? 'Unknown error'}`);
                    }
                  },
                },
              ]
            );
          },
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
        <TouchableOpacity
          style={styles.boundaryBtn}
          onPress={() => router.push({ pathname: '/parcels/edit-boundary' as any, params: { id } })}
        >
          <View style={styles.boundaryIcon}>
            <Ionicons name="map" size={22} color="#4CAF50" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.boundaryTitle}>Edit Boundary on Map</Text>
            <Text style={styles.boundaryDesc}>
              Drag polygon vertices interactively on a satellite view
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.3)" />
        </TouchableOpacity>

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
        <TouchableOpacity
          style={[styles.deleteBtn, deleting && { opacity: 0.5 }]}
          onPress={handleDelete}
          disabled={deleting}
        >
          {deleting
            ? <ActivityIndicator color="#EF4444" size="small" />
            : <>
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
                <Text style={styles.deleteBtnText}>Delete this Parcel</Text>
              </>}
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

  boundaryBtn:    { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(76,175,80,0.06)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(76,175,80,0.2)', gap: 14 },
  boundaryIcon:   { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(76,175,80,0.12)', justifyContent: 'center', alignItems: 'center' },
  boundaryTitle:  { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  boundaryDesc:   { fontSize: 12, color: 'rgba(255,255,255,0.4)', lineHeight: 18 },

  primaryBtn:     { marginTop: 28, backgroundColor: '#fff', height: 60, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryBtnText: { color: '#000', fontWeight: '800', fontSize: 16 },

  deleteBtn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.3)', backgroundColor: 'rgba(239,68,68,0.06)' },
  deleteBtnText:  { color: '#EF4444', fontWeight: '700', fontSize: 14 },
});
