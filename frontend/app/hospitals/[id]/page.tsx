import { notFound } from 'next/navigation';
import { allHospitals } from '../../hospitaldiscovery/data';
import HospitalDetail from './HospitalDetail';

export default async function HospitalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const hospital = allHospitals.find((item) => item.id === Number(id));

  if (!hospital) notFound();

  return <HospitalDetail hospital={hospital} />;
}