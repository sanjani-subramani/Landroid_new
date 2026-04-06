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
const MOCK_CREDENTIALS_KEY = 'landroid_mock_creds';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mockCredentials, setMockCredentials] = useState<Record<string, string>>({
    '+1111111111': '123456',
    '+2222222222': '654321'
  });

  // Sync Auth State and Load Profile
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // 1. Load Mock Credentials
        const storedMock = await SecureStore.getItemAsync(MOCK_CREDENTIALS_KEY);
        if (storedMock) {
          setMockCredentials(JSON.parse(storedMock));
        }
        // Listen for Auth changes and load the correct profile for that user
        const subscriber = onAuthStateChanged(auth, async (currentUser) => {
          setUser(currentUser);
          
          if (currentUser) {
            const userProfileKey = `profile_${currentUser.uid}`;
            const storedProfile = await SecureStore.getItemAsync(userProfileKey);
            if (storedProfile) {
              setProfile(JSON.parse(storedProfile));
            } else {
              setProfile(null);
            }
          } else {
            setProfile(null);
          }
          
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
    console.log("Mock Login Session for:", normalizedPhone);
    
    // We bypass Firebase entirely for the demo to avoid "Phone number not found" errors
    return { mock: true, phoneNumber: normalizedPhone };
  };

  const confirmOTP = async (confirmResult: any, code: string) => {
    if (confirmResult?.mock) {
      const phone = confirmResult.phoneNumber;
      
      // If this is a new number, the first OTP entered becomes the PIN
      if (!mockCredentials[phone]) {
         const newCreds = { ...mockCredentials, [phone]: code };
         setMockCredentials(newCreds);
         await SecureStore.setItemAsync(MOCK_CREDENTIALS_KEY, JSON.stringify(newCreds));
      } else {
        // If it's a returning number, verify the OTP matches
        if (mockCredentials[phone] !== code) {
          throw new Error(`Incorrect OTP for this account. Note: During demo, the first OTP you ever used for ${phone} was saved as your permanent code.`);
        }
      }

      // Login the mock user
      const role: Role = phone === '+1111111111' ? 'consultant' : 'landowner';
      const mockUser = {
        uid: 'demo-' + phone,
        phoneNumber: phone,
        displayName: 'Demo User (' + role + ')',
      } as any;
      
      setUser(mockUser);

      // Pre-set profile for hardcoded accounts
      if (phone === '+1111111111' || phone === '+2222222222') {
        const userProfileKey = `profile_demo-${phone}`;
        const mockProfile = {
          name: 'Demo ' + (role.charAt(0).toUpperCase() + role.slice(1)),
          role: role
        };
        setProfile(mockProfile);
        await SecureStore.setItemAsync(userProfileKey, JSON.stringify(mockProfile));
      }
      return;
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
      // We no longer delete the profile from SecureStore here 
      // so it persists for the next time this specific user logs in.
      setProfile(null);
      setUser(null);
    } catch (e) {
      console.error("Logout error", e);
    } finally {
      setIsLoading(false);
    }
  };

  const completeOnboarding = async (name: string, role: Role) => {
    if (!user) return;
    const userProfileKey = `profile_${user.uid}`;
    const newProfile = { name, role };
    setProfile(newProfile);
    await SecureStore.setItemAsync(userProfileKey, JSON.stringify(newProfile));
  };

  return (
    <AuthContext.Provider value={{ user, profile, isLoading, loginWithOTP, confirmOTP, signInWithGoogle, logout, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
