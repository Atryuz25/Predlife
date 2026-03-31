import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface HealthEntry {
  id: string;
  date: string;
  age: number;
  weight: number;
  height: number;
  sleepHours: number;
  exerciseDuration: number;
  waterIntake: number;
  calorieIntake: number;
  junkFoodConsumption: number;
  stressLevel: number;
  mood: string;
  smoking: boolean;
  alcoholConsumption: number;
}

export interface HealthData {
  entries: HealthEntry[];
  currentEntry: Partial<HealthEntry> | null;
}

interface HealthStore extends HealthData {
  addEntry: (entry: HealthEntry) => void;
  updateEntry: (id: string, entry: Partial<HealthEntry>) => void;
  deleteEntry: (id: string) => void;
  getEntries: () => HealthEntry[];
  setCurrentEntry: (entry: Partial<HealthEntry> | null) => void;
  getCurrentEntry: () => Partial<HealthEntry> | null;
  getLatestEntry: () => HealthEntry | null;
  setEntries: (entries: HealthEntry[]) => void;
  clearAll: () => void;
}

export const useHealthStore = create<HealthStore>()(
  persist(
    (set, get) => ({
      entries: [],
      currentEntry: null,

      addEntry: (entry: HealthEntry) => {
        set((state) => ({
          entries: [...state.entries, entry],
        }));
      },

      setEntries: (entries: HealthEntry[]) => {
        set({ entries });
      },

      updateEntry: (id: string, updatedData: Partial<HealthEntry>) => {
        set((state) => ({
          entries: state.entries.map((entry) =>
            entry.id === id ? { ...entry, ...updatedData } : entry
          ),
        }));
      },

      deleteEntry: (id: string) => {
        set((state) => ({
          entries: state.entries.filter((entry) => entry.id !== id),
        }));
      },

      getEntries: () => {
        return get().entries;
      },

      setCurrentEntry: (entry: Partial<HealthEntry> | null) => {
        set({ currentEntry: entry });
      },

      getCurrentEntry: () => {
        return get().currentEntry;
      },

      getLatestEntry: () => {
        const entries = get().entries;
        if (entries.length === 0) return null;
        return entries[entries.length - 1];
      },

      clearAll: () => {
        set({ entries: [], currentEntry: null });
      },
    }),
    {
      name: 'health-store',
    }
  )
);
