import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useParcels, Parcel } from '../../context/ParcelContext';
import { useAuth } from '../../context/AuthContext';

export default function ParcelListScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { parcels, isLoading } = useParcels();
  const { user, profile } = useAuth();

  const normalize = (id: string | null | undefined) => id ? id.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() : '';

  const filteredParcels = profile?.role === 'landowner' 
    ? parcels.filter(p => normalize(p.ownerId) === normalize(user?.uid))
    : parcels;

  console.log("PARCEL LIST DEBUG:", {
    role: profile?.role,
    userUid: user?.uid,
    normalizedUser: normalize(user?.uid),
    totalParcels: parcels.length,
    filteredCount: filteredParcels.length,
    sampleParcelOwner: parcels[0] ? normalize(parcels[0].ownerId) : 'none'
  });

  const renderParcelCard = ({ item }: { item: Parcel }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => router.push(`/parcels/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardSubtitle}>{item.area} Acres • {item.lastUpdated.split('T')[0]}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: item.status === 'healthy' ? 'rgba(76,175,80,0.2)' : 'rgba(239,68,68,0.2)' }]}>
          <Text style={[styles.statusText, { color: item.status === 'healthy' ? '#4CAF50' : '#EF4444' }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>
      
      <View style={styles.cardFooter}>
         <View style={styles.footerItem}>
            <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.4)" />
            <Text style={styles.footerText}>Kallapuram</Text>
         </View>
         <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.2)" />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />
      
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
           <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Parcels</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={filteredParcels}
        renderItem={renderParcelCard}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 100 }]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="leaf-outline" size={48} color="rgba(255,255,255,0.1)" />
            <Text style={styles.emptyText}>No parcels found.</Text>
          </View>
        }
      />

      {profile?.role === 'consultant' && (
        <TouchableOpacity 
          style={[styles.fab, { bottom: insets.bottom + 20 }]}
          onPress={() => router.push('/parcels/add')}
        >
          <Ionicons name="add" size={32} color="#000" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  listContent: { paddingHorizontal: 24, paddingTop: 10 },
  card: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 4 },
  cardSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footerText: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  emptyContainer: { flex: 1, marginTop: 100, alignItems: 'center', opacity: 0.5 },
  emptyText: { color: '#fff', marginTop: 16, fontSize: 16 },
  fab: {
    position: 'absolute',
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  }
});
