import { ApiError, BASE_URL } from './client';

export type LabFlag = 'high' | 'low' | 'normal' | 'unknown';

export type LabTest = {
  name: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: LabFlag;
};

export type ReportResult = {
  tests: LabTest[];
  summary: string[];
  unclear: string[];
  source: 'live' | 'sample';
};

export async function analyzeReport(file: File, language: 'en' | 'hi'): Promise<ReportResult> {
  const form = new FormData();
  form.append('file', file);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 150000);

  try {
    const res = await fetch(`${BASE_URL}/reports/analyze?language=${language}`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text();
      let detail = body;
      try {
        detail = (JSON.parse(body) as { detail?: string }).detail ?? body;
      } catch {
       
      }
      throw new ApiError(res.status, detail);
    }

    const data = (await res.json()) as Omit<ReportResult, 'source'>;
    return { ...data, source: 'live' };
  } finally {
    window.clearTimeout(timer);
  }
}

export const SAMPLE_RESULT: ReportResult = {
  source: 'sample',
  tests: [
    { name: 'SODIUM', value: '134', unit: 'MMOL/L', referenceRange: '136-146', flag: 'low' },
    { name: 'POTASSIUM', value: '4.9', unit: 'MMOL/L', referenceRange: '3.8-4.8', flag: 'high' },
    { name: 'CHLORIDE', value: '102', unit: 'MMOL/L', referenceRange: '98-108', flag: 'normal' },
    { name: 'TOTAL CO2', value: '25.4', unit: 'MMOL/L', referenceRange: '24-32', flag: 'normal' },
    { name: 'GLUCOSE', value: '151', unit: 'MG/DL', referenceRange: '70-110', flag: 'high' },
    { name: 'BUN', value: '30', unit: 'MG/DL', referenceRange: '7-22', flag: 'high' },
    { name: 'CREATININE', value: '1.4', unit: 'MG/DL', referenceRange: '0.4-1.5', flag: 'normal' },
    { name: 'CALCIUM', value: '8.9', unit: 'MG/DL', referenceRange: '8.7-10.2', flag: 'normal' },
    { name: 'ALBUMIN', value: '3.0', unit: 'G/DL', referenceRange: '3.4-4.3', flag: 'low' },
    { name: 'GOT (AST)', value: '29', unit: 'U/L', referenceRange: '15-37', flag: 'normal' },
    { name: 'GPT (ALT)', value: '33', unit: 'U/L', referenceRange: '30-65', flag: 'normal' },
    { name: 'LDL CHOL', value: '83', unit: 'MG/DL', referenceRange: '<130', flag: 'normal' },
  ],
  summary: [
    'Several chemistry results are outside the normal range, including sodium, potassium, glucose, BUN and albumin.',
    'A doctor should review these results to decide what they mean for you.',
  ],
  unclear: [],
};