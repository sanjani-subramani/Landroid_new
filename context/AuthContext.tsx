import React, { createContext, useState, useEffect, useContext } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPhoneNumber, 
  signInWithCredential,
  GoogleAuthProvider,
  signOut, 
  User, 
  RecaptchaVerifier,
  AuthCredential
} from 'firebase/auth';
import { auth } from '../config/firebase';
import * as SecureStore from 'expo-secure-store';

type Role = 'consultant' | 'landowner' | null;

interface UserProfile {
  name: string;
  role: Role;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  loginWithOTP: (phoneNumber: string, recaptchaVerifier: RecaptchaVerifier) => Promise<any>;
  confirmOTP: (confirmResult: any, code: string) => Promise<void>;
  signInWithGoogle: (credential: AuthCredential) => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: (name: string, role: Role) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

// Helper keys for secure storage
const PROFILE_KEY = 'user_profile';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sync Auth State and Load Profile
  useEffect(() => {
    let authUnsubscribed = false;
    
    const initializeAuth = async () => {
      try {
        // 1. Load Profile first
        const storedProfile = await SecureStore.getItemAsync(PROFILE_KEY);
        if (storedProfile) {
          setProfile(JSON.parse(storedProfile));
        }

        // 2. Then listen for Auth changes
        const subscriber = onAuthStateChanged(auth, (currentUser) => {
          setUser(currentUser);
          setIsLoading(false);
        });

        return subscriber;
      } catch (e) {
        console.error("Initialization error", e);
        setIsLoading(false);
      }
    };

    const unsubscribePromise = initializeAuth();

    return () => {
      unsubscribePromise.then(unsubscribe => unsubscribe && unsubscribe());
    };
  }, []);

  const loginWithOTP = async (phoneNumber: string, recaptchaVerifier: RecaptchaVerifier) => {
    // Normalize phone for mock check
    const normalizedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
    console.log("Login Attempt:", normalizedPhone);

    // 2 Dummy Accounts for Hackathon Testing
    if (normalizedPhone === '+1111111111' || normalizedPhone === '+2222222222') {
      console.log("Mock Login Triggered for:", normalizedPhone);
      return { mock: true, phoneNumber: normalizedPhone };
    }

    try {
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
      return confirmation;
    } catch (error) {
      console.error("Phone Auth Error:", error);
      throw error;
    }
  };

  const confirmOTP = async (confirmResult: any, code: string) => {
    // Check for Dummy Account OTPs
    if (confirmResult?.mock) {
      if (
        (confirmResult.phoneNumber === '+1111111111' && code === '123456') ||
        (confirmResult.phoneNumber === '+2222222222' && code === '654321')
      ) {
        const role: Role = confirmResult.phoneNumber === '+1111111111' ? 'consultant' : 'landowner';
        const mockUser = {
          uid: 'demo-' + confirmResult.phoneNumber,
          phoneNumber: confirmResult.phoneNumber,
          displayName: 'Demo User (' + role + ')',
        } as any;
        
        setUser(mockUser);

        // Optional: Pre-set profile for these dummy accounts to skip onboarding
        const mockProfile = {
          name: 'Demo ' + (role.charAt(0).toUpperCase() + role.slice(1)),
          role: role
        };
        setProfile(mockProfile);
        await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(mockProfile));
        return;
      }
      throw new Error('Invalid verification code for demo account.');
    }

    try {
      await confirmResult.confirm(code);
    } catch (error) {
      console.error("OTP Confirmation Error:", error);
      throw error;
    }
  };

  const signInWithGoogle = async (credential: AuthCredential) => {
    try {
      await signInWithCredential(auth, credential);
    } catch (error) {
      console.error("Google Sign-In Error:", error);
      throw error;
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await signOut(auth);
      await SecureStore.deleteItemAsync(PROFILE_KEY);
      setProfile(null);
      setUser(null);
    } catch (e) {
      console.error("Logout error", e);
    } finally {
      setIsLoading(false);
    }
  };

  const completeOnboarding = async (name: string, role: Role) => {
    const newProfile = { name, role };
    setProfile(newProfile);
    await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(newProfile));
  };

  return (
    <AuthContext.Provider value={{ user, profile, isLoading, loginWithOTP, confirmOTP, signInWithGoogle, logout, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
