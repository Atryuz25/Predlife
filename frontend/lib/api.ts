/**
 * api.ts – Typed API client for the ML-Lab FastAPI backend.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

export interface DiseaseRisk {
  name: string;
  probability: number;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface PredictResponse {
  healthScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  trend: 'improving' | 'stable' | 'worsening';
  predictedDiseases: DiseaseRisk[];
  activityLevel: string;
  recommendations: string[];
  confidence: number;
  featureImportance: FeatureImportance[];
  cardioProb: number;
  diabetesProb: number;
  sleepDisorder: string;
}

export interface HealthPayload {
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
  user_id?: string;
}

export interface HistoryEntry {
  date: string;
  healthScore: number;
  riskLevel: string;
  cardioProb: number;
  diabetesProb: number;
  sleepDisorder: string;
  activity: string;
}

export interface HistorySummary {
  daily_logs: any[];
  seven_day_trend: number;
  status: string;
}

export interface BatchResult extends PredictResponse {
  row: number;
  error?: string;
}

export interface BatchResponse {
  count: number;
  results: BatchResult[];
}

export interface ModelInfo {
  [key: string]: {
    model: string;
    accuracy: number;
    classes: string[];
    features: string[] | string;
    feature_importance: FeatureImportance[];
  };
}

// ── API calls ────────────────────────────────────────────────────────────────

export async function healthCheck(): Promise<{ status: string; models_ready: boolean }> {
  const res = await fetch(`${API_URL}/health`);
  if (!res.ok) throw new Error('Backend unavailable');
  return res.json();
}

export async function predict(payload: HealthPayload): Promise<PredictResponse> {
  const res = await fetch(`${API_URL}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(err.detail ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export async function predictBatch(file: File): Promise<BatchResponse> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_URL}/predict/batch`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(err.detail ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export async function getHistory(userId = 'default'): Promise<HistorySummary> {
  const res = await fetch(`${API_URL}/history?user_id=${userId}`);
  if (!res.ok) throw new Error('Failed to fetch history');
  return res.json();
}

export async function getModelInfo(): Promise<ModelInfo> {
  const res = await fetch(`${API_URL}/model-info`);
  if (!res.ok) throw new Error('Failed to fetch model info');
  return res.json();
}
