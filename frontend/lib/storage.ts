export type EstimateRecord = {
  id: string;
  createdAt: string;
  procedure: string;
  hospitalType: string;
  total: number;
  rangeMin: number;
  rangeMax: number;
  confidence: 'high' | 'medium' | 'low';
};

const KEY = 'healthcare-estimates';
const MAX_SAVED = 20;

export function readEstimates(): EstimateRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return Array.isArray(raw) ? (raw as EstimateRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveEstimate(record: Omit<EstimateRecord, 'id' | 'createdAt'>): void {
  const next: EstimateRecord[] = [
    { ...record, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
    ...readEstimates(),
  ].slice(0, MAX_SAVED);
  localStorage.setItem(KEY, JSON.stringify(next));
}