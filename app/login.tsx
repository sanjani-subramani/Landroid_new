import { Ionicons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import { FirebaseRecaptchaVerifierModal } from 'expo-firebase-recaptcha';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { GoogleAuthProvider } from 'firebase/auth';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import app from '../config/firebase';
import { useAuth } from '../context/AuthContext';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [confirmResult, setConfirmResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { loginWithOTP, confirmOTP, signInWithGoogle } = useAuth();
  const insets = useSafeAreaInsets();
  const recaptchaVerifier = useRef(null);

  // Google Auth Request
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || 'dummy-web-id',
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || 'dummy-ios-id',
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || 'dummy-android-id',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      const credential = GoogleAuthProvider.credential(id_token);
      setLoading(true);
      signInWithGoogle(credential)
        .catch((e) => Alert.alert('Google Sign-In Error', e.message))
        .finally(() => setLoading(false));
    }
  }, [response]);

  const handleSendCode = async () => {
    if (!phoneNumber) return Alert.alert('Error', 'Please enter your phone number');
    setLoading(true);
    try {
      const confirmation = await loginWithOTP(phoneNumber, recaptchaVerifier.current!);
      setConfirmResult(confirmation);
      Alert.alert('OTP Sent', 'Check your messages for the verification code.');
    } catch (e: any) {
      Alert.alert('Phone Auth Error', e.message || 'Failed to send OTP. Check your Firebase config.');
      console.log(e);
    }
    setLoading(false);
  };

  const handleConfirmCode = async () => {
    if (!code) return Alert.alert('Error', 'Please enter the verification code');
    setLoading(true);
    try {
      await confirmOTP(confirmResult, code);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Invalid verification code.');
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <LinearGradient colors={['#1a1d2e', '#0f172a']} style={StyleSheet.absoluteFill} />

      <FirebaseRecaptchaVerifierModal
        ref={recaptchaVerifier}
        firebaseConfig={app.options}
        attemptInvisibleVerification={true}
      />

      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 40 }]}>
        <Text style={styles.title}>Landroid AI</Text>
        <Text style={styles.subtitle}>Sign in to access your dashboard</Text>

        <View style={styles.authSection}>
          {!confirmResult ? (
            <>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="+1 234 567 8900"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                />
              </View>
              <TouchableOpacity style={styles.button} onPress={handleSendCode} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send OTP</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Verification Code</Text>
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  keyboardType="number-pad"
                  value={code}
                  onChangeText={setCode}
                />
              </View>
              <TouchableOpacity style={styles.button} onPress={handleConfirmCode} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify Code</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.textButton} onPress={() => setConfirmResult(null)}>
                <Text style={styles.textButtonLabel}>Change Phone Number</Text>
              </TouchableOpacity>
            </>
          )}

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.divider} />
          </View>

          <TouchableOpacity
            style={styles.googleButton}
            onPress={() => promptAsync()}
            disabled={!request || loading}
          >
            <Ionicons name="logo-google" size={20} color="#000" style={{ marginRight: 8 }} />
            <Text style={styles.googleButtonText}>Sign in with Google</Text>
          </TouchableOpacity>

          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>Hackathon Testing (Phone + OTP)</Text>
            <Text style={styles.demoHint}>Consultant: +1111111111 / 123456  </Text>
            <Text style={[styles.demoHint, { marginBottom: 12 }]}> Landowner: +2222222222 / 654321  </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.6)', marginBottom: 40, textAlign: 'center' },
  authSection: { width: '100%' },
  inputContainer: { marginBottom: 20 },
  label: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginBottom: 8, fontWeight: '600' },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    color: '#fff',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    height: 56,
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  textButton: { marginTop: 16, alignSelf: 'center' },
  textButtonLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 14, textDecorationLine: 'underline' },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 30 },
  divider: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.1)' },
  dividerText: { color: 'rgba(255,255,255,0.3)', marginHorizontal: 16, fontSize: 12, fontWeight: 'bold' },
  googleButton: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  googleButtonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  demoSection: { marginTop: 32, alignItems: 'center' },
  demoTitle: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginBottom: 12, fontWeight: 'bold', textTransform: 'uppercase' },
  demoButtons: { flexDirection: 'row', gap: 12, width: '100%' },
  demoButton: { flex: 1, backgroundColor: '#4CAF50', padding: 12, borderRadius: 12, alignItems: 'center', opacity: 0.8 },
  demoButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  demoHint: { color: 'rgba(255,255,255,0.3)', fontSize: 13, textAlign: 'center' },
});
