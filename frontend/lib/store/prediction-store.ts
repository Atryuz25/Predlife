import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface PredictionResult {
  id: string;
  timestamp: string;
  healthScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  predictedDiseases: {
    name: string;
    probability: number;
  }[];
  recommendations: string[];
  confidence: number;
  featureImportance: {
    feature: string;
    importance: number;
  }[];
  trend?: 'improving' | 'stable' | 'worsening';
  activityLevel?: string;
  sleepDisorder?: string;
}

export interface PredictionState {
  predictions: PredictionResult[];
  currentPrediction: PredictionResult | null;
  isLoading: boolean;
  error: string | null;
}

interface PredictionStore extends PredictionState {
  addPrediction: (prediction: PredictionResult) => void;
  setPrediction: (prediction: PredictionResult | null) => void;
  getPredictions: () => PredictionResult[];
  getLatestPrediction: () => PredictionResult | null;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setPredictions: (predictions: PredictionResult[]) => void;
  clearAll: () => void;
}

export const usePredictionStore = create<PredictionStore>()(
  persist(
    (set, get) => ({
      predictions: [],
      currentPrediction: null,
      isLoading: false,
      error: null,

      addPrediction: (prediction: PredictionResult) => {
        set((state) => ({
          predictions: [...state.predictions, prediction],
          currentPrediction: prediction,
        }));
      },

      setPrediction: (prediction: PredictionResult | null) => {
        set({ currentPrediction: prediction });
      },

      getPredictions: () => {
        return get().predictions;
      },

      getLatestPrediction: () => {
        const predictions = get().predictions;
        if (predictions.length === 0) return null;
        return predictions[predictions.length - 1];
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      setError: (error: string | null) => {
        set({ error });
      },

      setPredictions: (predictions: PredictionResult[]) => {
        set({ predictions });
      },

      clearAll: () => {
        set({
          predictions: [],
          currentPrediction: null,
          isLoading: false,
          error: null,
        });
      },
    }),
    {
      name: 'prediction-store',
    }
  )
);
