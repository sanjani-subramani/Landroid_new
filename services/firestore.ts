import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  getDocs,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';

// ─── User Profiles ───────────────────────────────────────────────────────────

export interface UserProfile {
  name: string;
  role: 'consultant' | 'landowner';
  createdAt?: Timestamp;
}

export const getUser = async (uid: string): Promise<UserProfile | null> => {
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (e) {
    console.error('[Firestore] getUser error:', e);
    return null;
  }
};

export const setUser = async (uid: string, profile: Omit<UserProfile, 'createdAt'>): Promise<void> => {
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      // Update only name/role if profile already exists
      await updateDoc(ref, { name: profile.name, role: profile.role });
    } else {
      await setDoc(ref, { ...profile, createdAt: serverTimestamp() });
    }
  } catch (e) {
    console.error('[Firestore] setUser error:', e);
  }
};

// ─── Parcels ─────────────────────────────────────────────────────────────────

export interface ParcelData {
  id?: string;
  name: string;
  ownerId: string | null;
  boundary: any;
  area: number;
  status: 'healthy' | 'at-risk' | 'unknown';
  lastUpdated: string;
}

export const seedInitialParcels = async (seedData: ParcelData[]): Promise<void> => {
  try {
    const parcelsCol = collection(db, 'parcels');
    const existing = await getDocs(parcelsCol);
    if (!existing.empty) return; // Already seeded

    for (const parcel of seedData) {
      const { id, boundary, ...rest } = parcel;
      await setDoc(doc(db, 'parcels', id ?? `parcel-${Date.now()}`), {
        ...rest,
        ownerId: rest.ownerId ?? '',
        // Firestore doesn't support nested arrays — serialize GeoJSON as a string
        boundary: JSON.stringify(boundary),
        lastUpdated: serverTimestamp(),
      });
    }
    console.log('[Firestore] Seeded initial parcels.');
  } catch (e) {
    console.error('[Firestore] seedInitialParcels error:', e);
  }
};

export const addParcelToFirestore = async (parcel: Omit<ParcelData, 'id'>): Promise<string> => {
  try {
    const parcelsCol = collection(db, 'parcels');
    const { boundary, ...rest } = parcel;
    const sanitized = {
      ...rest,
      ownerId: rest.ownerId ?? '',
      // Serialize GeoJSON to avoid Firestore nested-array rejection
      boundary: JSON.stringify(boundary),
      lastUpdated: serverTimestamp(),
    };
    console.log('[Firestore] Writing parcel:', sanitized.name, '| owner:', sanitized.ownerId);
    const docRef = await addDoc(parcelsCol, sanitized);
    console.log('[Firestore] Parcel saved with ID:', docRef.id);
    return docRef.id;
  } catch (e: any) {
    console.error('[Firestore] addParcelToFirestore error:', e?.message ?? e);
    throw e;
  }
};

export const subscribeToParcels = (
  callback: (parcels: ParcelData[]) => void
): (() => void) => {
  const q = query(collection(db, 'parcels'));
  return onSnapshot(q, (snapshot) => {
    const parcels: ParcelData[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...(data as Omit<ParcelData, 'id' | 'boundary'>),
        // Deserialize boundary back to an object
        boundary: typeof data.boundary === 'string' ? JSON.parse(data.boundary) : data.boundary,
        lastUpdated: data.lastUpdated?.toDate?.().toISOString?.() ?? new Date().toISOString(),
      };
    });
    callback(parcels);
  }, (err) => {
    console.error('[Firestore] subscribeToParcels error:', err);
  });
};

export const updateParcelInFirestore = async (
  parcelId: string,
  updates: Partial<Omit<ParcelData, 'id'>>
): Promise<void> => {
  try {
    const ref = doc(db, 'parcels', parcelId);
    const sanitized: Record<string, any> = {
      ...updates,
      lastUpdated: serverTimestamp(),
    };
    // Serialize boundary if present
    if (updates.boundary !== undefined) {
      sanitized.boundary = JSON.stringify(updates.boundary);
    }
    // Sanitize null ownerId
    if ('ownerId' in updates) {
      sanitized.ownerId = updates.ownerId ?? '';
    }
    console.log('[Firestore] Updating parcel:', parcelId, Object.keys(sanitized));
    await updateDoc(ref, sanitized);
    console.log('[Firestore] Parcel updated:', parcelId);
  } catch (e: any) {
    console.error('[Firestore] updateParcelInFirestore error:', e?.message ?? e);
    throw e;
  }
};

export const deleteParcelFromFirestore = async (parcelId: string): Promise<void> => {
  try {
    const ref = doc(db, 'parcels', parcelId);
    await deleteDoc(ref);
    console.log('[Firestore] Parcel deleted:', parcelId);
  } catch (e: any) {
    console.error('[Firestore] deleteParcelFromFirestore error:', e?.message ?? e);
    throw e;
  }
};
