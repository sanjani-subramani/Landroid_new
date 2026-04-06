import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ParcelProvider } from '../context/ParcelContext';

function RootNavigation() {
  const { user, profile, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // Check if the user is in the auth flow natively
    const inAuthGroup = segments[0] === 'login';
    const onBoardingGroup = segments[0] === 'onboarding';

    if (!user && !inAuthGroup) {
      // User is not signed in and trying to access a secure screen
      router.replace('/login');
    } else if (user && !profile && !onBoardingGroup) {
      // Needs setup
      router.replace('/onboarding');
    } else if (user && profile && (inAuthGroup || onBoardingGroup)) {
      // User is fully authed and trying to access auth screens
      router.replace('/');
    }
  }, [user, profile, isLoading, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ title: 'Home' }} />
      <Stack.Screen name="login" options={{ title: 'Login' }} />
      <Stack.Screen name="onboarding" options={{ title: 'Onboarding' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <ParcelProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <RootNavigation />
          <StatusBar style="auto" />
        </ThemeProvider>
      </ParcelProvider>
    </AuthProvider>
  );
}
