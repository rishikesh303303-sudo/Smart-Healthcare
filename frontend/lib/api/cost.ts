import { apiGet, apiPost } from './client';

export type HospitalType = 'Government Hospital' | 'Private Hospital' | 'Clinic';
export type Room = 'general' | 'semi_private' | 'private' | 'icu';
export type AgeGroup = 'Under 18' | '18-40' | '41-60' | '60+';
export type CityTier = 1 | 2 | 3;

export type CostBaseInput = {
  procedure: string;
  hospitalType: HospitalType;
  room: Room;
  nights: number;
  cityTier: CityTier;
  ageGroup: AgeGroup;
};

export type EstimateRequest = CostBaseInput & { includeFollowups: boolean };

export type EstimateItem = { key: string; amount: number };

export type EstimateResponse = {
  items: EstimateItem[];
  total: number;
  rangeMin: number;
  rangeMax: number;
  confidence: 'high' | 'medium' | 'low';
  sources: string[];
  disclaimer: string;
};

export type PredictResponse = {
  min: number;
  expected: number;
  max: number;
  confidence: 'high' | 'medium' | 'low';
  topFactors: string[];
  metrics: {
    rows: number;
    maeRupees: number;
    mapePercent: number;
    intervalCoveragePercent: number;
  };
  method: 'ml';
  disclaimer: string;
};

export const fetchProcedures = () => apiGet<string[]>('/cost/procedures');

export const estimateCost = (body: EstimateRequest) =>
  apiPost<EstimateResponse, EstimateRequest>('/cost/estimate', body);

export const predictCost = (body: CostBaseInput) =>
  apiPost<PredictResponse, CostBaseInput>('/cost/predict', body);