import { apiGet } from './client';
import type { Hospital } from '../../app/hospitaldiscovery/data';

export type HospitalPage = {
  items: Hospital[];
  total: number;
  page: number;
  pageSize: number;
};

export type HospitalQuery = {
  specialty?: string;
  facility?: string;
  maxDistance?: number;
  maxCost?: number;
  services?: string[];
  pmjayOnly?: boolean;
  sort?: 'distance' | 'cost' | 'name';
  page?: number;
  pageSize?: number;
};

export function fetchHospitals(q: HospitalQuery): Promise<HospitalPage> {
  const p = new URLSearchParams();
  if (q.specialty) p.set('specialty', q.specialty);
  if (q.facility) p.set('facility', q.facility);
  if (q.maxDistance !== undefined) p.set('max_distance', String(q.maxDistance));
  if (q.maxCost !== undefined) p.set('max_cost', String(q.maxCost));
  q.services?.forEach((s) => p.append('services', s));
  if (q.pmjayOnly) p.set('pmjay_only', 'true');
  if (q.sort) p.set('sort', q.sort);
  if (q.page) p.set('page', String(q.page));
  if (q.pageSize) p.set('page_size', String(q.pageSize));
  return apiGet<HospitalPage>(`/hospitals?${p.toString()}`);
}

export function fetchHospital(id: number): Promise<Hospital> {
  return apiGet<Hospital>(`/hospitals/${id}`);
}