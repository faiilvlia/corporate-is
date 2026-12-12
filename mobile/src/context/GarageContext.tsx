import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as api from '../api';
import type { GarageCar, Product } from '../types/api';
import { useAuth } from './AuthContext';

interface GarageContextValue {
  cars: GarageCar[];
  loading: boolean;
  refreshGarage: () => Promise<void>;
  addCar: (carModelId: number, year: number) => Promise<GarageCar>;
  removeCar: (id: number) => Promise<void>;
  isCompatible: (product: Product) => boolean;
}

const GarageContext = createContext<GarageContextValue | null>(null);

export function useGarage(): GarageContextValue {
  const ctx = useContext(GarageContext);
  if (!ctx) {
    throw new Error('useGarage должен использоваться внутри GarageProvider');
  }
  return ctx;
}

export function GarageProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cars, setCars] = useState<GarageCar[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshGarage = useCallback(async () => {
    if (!user) {
      setCars([]);
      return;
    }
    setLoading(true);
    try {
      const list = await api.fetchGarage();
      setCars(list);
    } catch {
      // Если сервер временно недоступен, оставляем текущее состояние
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      return;
    }
    let ignore = false;
    api
      .fetchGarage()
      .then((list) => {
        if (!ignore) {
          setCars(list);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [user]);

  const effectiveCars = user ? cars : [];

  async function addCar(carModelId: number, year: number): Promise<GarageCar> {
    const created = await api.addGarageCar({ car_model_id: carModelId, year });
    setCars((prev) => [created, ...prev]);
    return created;
  }

  async function removeCar(id: number): Promise<void> {
    await api.deleteGarageCar(id);
    setCars((prev) => prev.filter((car) => car.id !== id));
  }

  function isCompatible(product: Product): boolean {
    if (effectiveCars.length === 0) {
      return true;
    }
    const modelIds = product.compatible_model_ids ?? [];
    return effectiveCars.some((car) => modelIds.includes(car.car_model_id));
  }

  return (
    <GarageContext.Provider
      value={{ cars: effectiveCars, loading, refreshGarage, addCar, removeCar, isCompatible }}
    >
      {children}
    </GarageContext.Provider>
  );
}
