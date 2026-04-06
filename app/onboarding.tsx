import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function OnboardingScreen() {
  const [name, setName] = useState('');
  const [role, setRole] = useState<'consultant' | 'landowner' | null>(null);
  const { completeOnboarding, logout } = useAuth();
  const insets = useSafeAreaInsets();

  const handleComplete = async () => {
    if (!name.trim()) return Alert.alert('Error', 'Please enter your name');
    if (!role) return Alert.alert('Error', 'Please select a role');
    
    await completeOnboarding(name, role);
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />
      <View style={[styles.content, { paddingTop: insets.top + 40 }]}>
        <Text style={styles.title}>Complete Profile</Text>
        <Text style={styles.subtitle}>Tell us a bit about yourself.</Text>

        <TextInput
          style={styles.input}
          placeholder="Your Full Name"
          placeholderTextColor="rgba(255,255,255,0.4)"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Select your role (Final):</Text>
        <View style={styles.roleContainer}>
          <TouchableOpacity 
            style={[styles.roleCard, role === 'consultant' && styles.roleCardActive]}
            onPress={() => setRole('consultant')}
          >
            <Text style={[styles.roleText, role === 'consultant' && styles.roleTextActive]}>Consultant</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.roleCard, role === 'landowner' && styles.roleCardActive]}
            onPress={() => setRole('landowner')}
          >
            <Text style={[styles.roleText, role === 'landowner' && styles.roleTextActive]}>Landowner</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.button} onPress={handleComplete}>
          <Text style={styles.buttonText}>Complete Onboarding</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out & Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.6)', marginBottom: 32 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 12,
  },
  roleContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  roleCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  roleCardActive: {
    borderColor: '#4CAF50',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  roleText: {
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '600',
  },
  roleTextActive: {
    color: '#4CAF50',
  },
  button: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  logoutButton: {
    marginTop: 20,
    padding: 12,
    alignItems: 'center',
  },
  logoutText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
