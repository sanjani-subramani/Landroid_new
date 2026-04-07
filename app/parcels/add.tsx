import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useParcels } from '../../context/ParcelContext';

import { DEMO_BOUNDARY_FEATURE } from '../../constants/demoBoundary';

// Using the same boundary for simulation purposes in the demo
const demoBoundary = DEMO_BOUNDARY_FEATURE;

export default function AddParcelScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addParcel } = useParcels();
  
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!name || !area) {
      return Alert.alert('Error', 'Please fill in all fields.');
    }

    setLoading(true);
    try {
      await addParcel({
        name,
        area: parseFloat(area),
        ownerId: ownerId || null,
        boundary: demoBoundary, // Simulating a GeoJSON upload/selection
      });
      
      Alert.alert('Success', 'Parcel created successfully!', [
        { text: 'OK', onPress: () => router.replace('/parcels') }
      ]);
    } catch (e: any) {
      console.error('[AddParcel] Save failed:', e?.message ?? e);
      Alert.alert('Error', `Could not save parcel: ${e?.message ?? 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />
      
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
           <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Parcel</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading}>
           {loading ? <ActivityIndicator color="#4CAF50" /> : <Text style={styles.saveText}>Save</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Parcel Information</Text>
          <View style={styles.inputCard}>
             <Text style={styles.inputLabel}>Name</Text>
             <TextInput 
               style={styles.input}
               placeholder="e.g. Kallapuram North"
               placeholderTextColor="rgba(255,255,255,0.4)"
               value={name}
               onChangeText={setName}
             />
             
             <View style={styles.divider} />

             <Text style={styles.inputLabel}>Area (Acres)</Text>
             <TextInput 
               style={styles.input}
               placeholder="e.g. 5.5"
               placeholderTextColor="rgba(255,255,255,0.4)"
               keyboardType="decimal-pad"
               value={area}
               onChangeText={setArea}
             />
          </View>
        </View>

        <View style={styles.section}>
           <Text style={styles.sectionLabel}>Geospatial Boundary</Text>
           <TouchableOpacity style={styles.uploadCard}>
              <Ionicons name="cloud-upload-outline" size={32} color="#4CAF50" />
              <Text style={styles.uploadTitle}>Import GeoJSON / SHP</Text>
              <Text style={styles.uploadSubtitle}>Simulated for Hackathon Demo</Text>
           </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Assign to Landowner</Text>
          <View style={styles.inputCard}>
             <Text style={styles.inputLabel}>Landowner ID / Phone</Text>
             <TextInput 
               style={styles.input}
               placeholder="demo-+2222222222"
               placeholderTextColor="rgba(255,255,255,0.4)"
               value={ownerId}
               onChangeText={setOwnerId}
             />
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  saveText: { color: '#4CAF50', fontWeight: '700', fontSize: 16 },
  content: { flex: 1, paddingHorizontal: 24 },
  section: { marginBottom: 32 },
  sectionLabel: { fontSize: 14, color: 'rgba(255,255,255,0.4)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  inputCard: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  inputLabel: { fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 4 },
  input: { color: '#fff', fontSize: 16, height: 40 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: 12 },
  uploadCard: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 32, alignItems: 'center', borderStyle: 'dashed', borderWidth: 2, borderColor: 'rgba(76,175,80,0.3)' },
  uploadTitle: { fontSize: 16, color: '#fff', fontWeight: '700', marginTop: 12, marginBottom: 4 },
  uploadSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.4)' }
});
