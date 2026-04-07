import React, { createContext, useState, useContext, useEffect } from 'react';
import {
  subscribeToParcels,
  addParcelToFirestore,
  updateParcelInFirestore,
  deleteParcelFromFirestore,
  seedInitialParcels,
  ParcelData,
} from '../services/firestore';
import { DEMO_BOUNDARY_FEATURE } from '../constants/demoBoundary';

export interface Parcel {
  id: string;
  name: string;
  ownerId: string | null;
  boundary: any;
  area: number;
  status: 'healthy' | 'at-risk' | 'unknown';
  lastUpdated: string;
}

interface ParcelContextType {
  parcels: Parcel[];
  isLoading: boolean;
  addParcel: (parcel: Omit<Parcel, 'id' | 'status' | 'lastUpdated'>) => Promise<void>;
  updateParcel: (id: string, updates: Partial<Omit<Parcel, 'id'>>) => Promise<void>;
  deleteParcel: (id: string) => Promise<void>;
  getParcelsByOwner: (ownerId: string) => Parcel[];
  getParcelById: (id: string) => Parcel | undefined;
}

const ParcelContext = createContext<ParcelContextType>({} as ParcelContextType);

// Seed data: pre-assigned to the demo landowner
const SEED_PARCELS: ParcelData[] = [
  {
    id: 'parcel-001',
    name: 'Kallapuram Actual',
    ownerId: 'demo-+2222222222',
    boundary: DEMO_BOUNDARY_FEATURE,
    area: 4.2,
    status: 'healthy',
    lastUpdated: new Date().toISOString(),
  },
];

export const ParcelProvider = ({ children }: { children: React.ReactNode }) => {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const init = async () => {
      // Seed Firestore if it's empty (first-time setup)
      await seedInitialParcels(SEED_PARCELS);

      // Subscribe to real-time Firestore updates
      unsubscribe = subscribeToParcels((firestoreParcels) => {
        setParcels(firestoreParcels as Parcel[]);
        setIsLoading(false);
        console.log(`[Parcels] Loaded ${firestoreParcels.length} parcels from Firestore.`);
      });
    };

    init().catch((e) => {
      console.error('[Parcels] Init error:', e);
      setIsLoading(false);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const addParcel = async (newParcelData: Omit<Parcel, 'id' | 'status' | 'lastUpdated'>) => {
    await addParcelToFirestore({
      ...newParcelData,
      status: 'unknown',
      lastUpdated: new Date().toISOString(),
    });
    // No need to manually update state — the real-time listener handles it
  };

  const updateParcel = async (id: string, updates: Partial<Omit<Parcel, 'id'>>) => {
    await updateParcelInFirestore(id, updates);
  };

  const deleteParcel = async (id: string) => {
    await deleteParcelFromFirestore(id);
    // Real-time listener removes it from state automatically
  };

  const getParcelsByOwner = (ownerId: string) =>
    parcels.filter((p) => p.ownerId === ownerId);

  const getParcelById = (id: string) =>
    parcels.find((p) => p.id === id);

  return (
    <ParcelContext.Provider value={{ parcels, isLoading, addParcel, updateParcel, deleteParcel, getParcelsByOwner, getParcelById }}>
      {children}
    </ParcelContext.Provider>
  );
};

export const useParcels = () => useContext(ParcelContext);
