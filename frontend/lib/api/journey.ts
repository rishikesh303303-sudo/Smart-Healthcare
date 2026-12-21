import { apiPost } from './client';

export type JourneyStage = {
  key: string;
  title: string;
  timing: string;
  tests: string[];
  specialty: string;
  costMin: number;
  costMax: number;
  note: string;
};

export type JourneyResponse = {
  stages: JourneyStage[];
  disclaimer: string;
  redFlag: boolean;
  message: string | null;
};

export type JourneyRequest = {
  condition: string;
  city: string;
  budgetMax: number | null;
  language: 'en' | 'hi';
};

export const generateJourney = (body: JourneyRequest) =>
  apiPost<JourneyResponse, JourneyRequest>('/journey/generate', body, { timeoutMs: 45000 });