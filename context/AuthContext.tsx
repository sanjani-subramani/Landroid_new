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
import { getUser, setUser as setUserInFirestore } from '../services/firestore';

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

// SecureStore is ONLY used to persist the mock session UID across restarts.
const MOCK_CREDENTIALS_KEY = 'landroid_mock_creds';
const LAST_MOCK_UID_KEY = 'landroid_last_mock_uid';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const userRef = React.useRef<User | null>(null);
  const [mockCredentials] = useState<Record<string, string>>({
    '+1111111111': '123456',
    '+2222222222': '654321',
  });

  const sanitizePhone = (phone: string) => phone.replace(/[^\d+]/g, '');

  // Initialize auth: restore mock session, then listen for Firebase changes
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // 1. Restore persistent mock session (using SecureStore for UID only)
        const lastMockUid = await SecureStore.getItemAsync(LAST_MOCK_UID_KEY);
        if (lastMockUid && lastMockUid.startsWith('demo-')) {
          console.log('[Auth] Restoring mock session:', lastMockUid);
          const phone = lastMockUid.replace('demo-', '');
          const role: Role = phone === '+1111111111' ? 'consultant' : 'landowner';
          const mockUser = {
            uid: lastMockUid,
            phoneNumber: phone,
            displayName: 'Demo User (' + role + ')',
          } as any;
          userRef.current = mockUser;
          setUser(mockUser);

          // Load profile from Firestore
          const firestoreProfile = await getUser(lastMockUid);
          setProfile(firestoreProfile as UserProfile | null);
          setIsLoading(false);
        }

        // 2. Listen for real Firebase auth changes (for non-mock users)
        const subscriber = onAuthStateChanged(auth, async (currentUser) => {
          // Guard: don't let a null Firebase state wipe out a mock user
          if (!currentUser && userRef.current?.uid?.startsWith('demo-')) {
            console.log('[Auth] Preserving mock user:', userRef.current.uid);
            return;
          }
          userRef.current = currentUser;
          setUser(currentUser);

          if (currentUser) {
            const firestoreProfile = await getUser(currentUser.uid);
            setProfile(firestoreProfile as UserProfile | null);
          } else {
            setProfile(null);
          }
          setIsLoading(false);
        });

        return subscriber;
      } catch (e) {
        console.error('[Auth] Initialization error:', e);
        setIsLoading(false);
      }
    };

    const unsubscribePromise = initializeAuth();
    return () => {
      unsubscribePromise.then(unsub => unsub && unsub());
    };
  }, []);

  const loginWithOTP = async (phoneNumber: string, recaptchaVerifier: RecaptchaVerifier) => {
    let normalizedPhone = sanitizePhone(phoneNumber);
    if (!normalizedPhone.startsWith('+')) normalizedPhone = `+${normalizedPhone}`;
    console.log('[Auth] Mock login for:', normalizedPhone);
    return { mock: true, phoneNumber: normalizedPhone };
  };

  const confirmOTP = async (confirmResult: any, code: string) => {
    if (confirmResult?.mock) {
      const phone = confirmResult.phoneNumber;
      const isDemo = phone === '+1111111111' || phone === '+2222222222';
      const demoOTP = phone === '+1111111111' ? '123456' : '654321';

      if (isDemo) {
        if (code !== demoOTP) throw new Error(`Invalid OTP. For demo, use: ${demoOTP}`);
      } else if (mockCredentials[phone] && mockCredentials[phone] !== code) {
        throw new Error('Invalid OTP');
      }

      const role: Role = phone === '+1111111111' ? 'consultant' : 'landowner';
      const uid = 'demo-' + phone;
      const mockUser = {
        uid,
        phoneNumber: phone,
        displayName: 'Demo User (' + role + ')',
      } as any;

      // Persist mock UID to SecureStore for session restoration on app restart
      await SecureStore.setItemAsync(LAST_MOCK_UID_KEY, uid);

      // Load or create profile in Firestore
      let firestoreProfile = await getUser(uid);
      if (!firestoreProfile && isDemo) {
        firestoreProfile = {
          name: 'Demo ' + (role!.charAt(0).toUpperCase() + role!.slice(1)),
          role,
        };
        await setUserInFirestore(uid, firestoreProfile as any);
      }

      setProfile(firestoreProfile as UserProfile | null);
      userRef.current = mockUser;
      setUser(mockUser);
      return;
    }

    // Real Firebase phone auth path
    try {
      await confirmResult.confirm(code);
    } catch (error) {
      console.error('[Auth] OTP Confirmation Error:', error);
      throw error;
    }
  };

  const signInWithGoogle = async (credential: AuthCredential) => {
    try {
      await signInWithCredential(auth, credential);
    } catch (error) {
      console.error('[Auth] Google Sign-In Error:', error);
      throw error;
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await signOut(auth);
      await SecureStore.deleteItemAsync(LAST_MOCK_UID_KEY);
      setProfile(null);
      userRef.current = null;
      setUser(null);
    } catch (e) {
      console.error('[Auth] Logout error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const completeOnboarding = async (name: string, role: Role) => {
    if (!user) return;
    const newProfile = { name, role: role! };
    setProfile(newProfile);
    await setUserInFirestore(user.uid, newProfile);
  };

  return (
    <AuthContext.Provider value={{ user, profile, isLoading, loginWithOTP, confirmOTP, signInWithGoogle, logout, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
