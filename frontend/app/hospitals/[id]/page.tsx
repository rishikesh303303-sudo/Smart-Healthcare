import { notFound } from 'next/navigation';
import type { Hospital } from '../../hospitaldiscovery/data';
import HospitalDetail from './HospitalDetail';


export const instant = false;

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:8001/api/v1';

export default async function HospitalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId < 1) notFound();

  const res = await fetch(`${API_BASE}/hospitals/${numericId}`, { cache: 'no-store' });

  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`Hospital load failed: ${res.status}`);

  const hospital = (await res.json()) as Hospital;
  return <HospitalDetail hospital={hospital} />;
}