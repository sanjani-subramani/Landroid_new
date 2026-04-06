import React, { createContext, useState, useContext, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

export interface Parcel {
  id: string;
  name: string;
  ownerId: string | null; // null if unassigned
  boundary: any; // GeoJSON Feature
  area: number; // in acres
  status: 'healthy' | 'at-risk' | 'unknown';
  lastUpdated: string;
}

interface ParcelContextType {
  parcels: Parcel[];
  isLoading: boolean;
  addParcel: (parcel: Omit<Parcel, 'id' | 'status' | 'lastUpdated'>) => Promise<void>;
  getParcelsByOwner: (ownerId: string) => Parcel[];
  getParcelById: (id: string) => Parcel | undefined;
}

const ParcelContext = createContext<ParcelContextType>({} as ParcelContextType);

const PARCELS_STORAGE_KEY = 'landroid_parcels';

// Initial Seed Data (from Boundary.geojson)
const initialSeed: Parcel[] = [
  {
    id: 'parcel-001',
    name: 'Kallapuram Actual',
    ownerId: 'demo-user-id-landowner', // Pre-assigned to demo landowner
    boundary: require('../data/Boundary.json').features[0],
    area: 4.2,
    status: 'healthy',
    lastUpdated: new Date().toISOString(),
  }
];

export const ParcelProvider = ({ children }: { children: React.ReactNode }) => {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadParcels = async () => {
      try {
        const stored = await SecureStore.getItemAsync(PARCELS_STORAGE_KEY);
        if (stored) {
          setParcels(JSON.parse(stored));
        } else {
          // Initialize with seed data if first time
          setParcels(initialSeed);
          await SecureStore.setItemAsync(PARCELS_STORAGE_KEY, JSON.stringify(initialSeed));
        }
      } catch (e) {
        console.error("Failed to load parcels", e);
      } finally {
        setIsLoading(false);
      }
    };
    loadParcels();
  }, []);

  const addParcel = async (newParcelData: Omit<Parcel, 'id' | 'status' | 'lastUpdated'>) => {
    const newParcel: Parcel = {
      ...newParcelData,
      id: `parcel-${Date.now()}`,
      status: 'unknown',
      lastUpdated: new Date().toISOString(),
    };
    const updatedParcels = [...parcels, newParcel];
    setParcels(updatedParcels);
    await SecureStore.setItemAsync(PARCELS_STORAGE_KEY, JSON.stringify(updatedParcels));
  };

  const getParcelsByOwner = (ownerId: string) => {
    return parcels.filter(p => p.ownerId === ownerId);
  };

  const getParcelById = (id: string) => {
    return parcels.find(p => p.id === id);
  };

  return (
    <ParcelContext.Provider value={{ parcels, isLoading, addParcel, getParcelsByOwner, getParcelById }}>
      {children}
    </ParcelContext.Provider>
  );
};

export const useParcels = () => useContext(ParcelContext);
