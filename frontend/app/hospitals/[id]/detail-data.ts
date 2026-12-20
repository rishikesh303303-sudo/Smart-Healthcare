import type { Hospital } from '../../hospitaldiscovery/data';

export const STORAGE_KEY = 'healthcare-compare';

/* ---------------- Facts (synthetic demo values) ---------------- */

// OSM mein emergency, ambulance ya beds ki jaankari nahi hoti.
// Ye values type aur services ke basis par demo ke liye banayi gayi hain.
export function getFacts(hospital: Hospital) {
  const isFacility = hospital.type !== 'Clinic';

  return {
    emergency: isFacility,
    ambulance: isFacility && hospital.services.includes('ICU'),
    beds: isFacility ? 150 + (hospital.id % 5) * 40 : 0,
  };
}

/* ---------------- Doctors (synthetic demo schedule) ---------------- */

const doctorNames = [
  'Dr. A. Verma', 'Dr. S. Iyer', 'Dr. R. Khan',
  'Dr. N. Mehta', 'Dr. P. Joshi', 'Dr. K. Singh',
];

export type Doctor = { name: string; specialty: string; schedule: string };

export function getDoctors(hospital: Hospital): Doctor[] {
  return hospital.specialties.slice(0, 4).map((specialty, index) => ({
    name: doctorNames[(hospital.id + index) % doctorNames.length],
    specialty,
    schedule: index % 2 === 0 ? 'Mon–Sat, 10:00–13:00' : 'Tue, Thu, Sat, 16:00–19:00',
  }));
}

/* ---------------- Cost breakdown (synthetic split) ---------------- */

// Kul cost ko synthetic hisson mein baanta gaya hai. Total hamesha hospital.cost ke barabar rehta hai.
export function getCostBreakdown(hospital: Hospital) {
  const total = hospital.cost;
  const consultation = Math.round(total * 0.08);
  const diagnostics = Math.round(total * 0.22);
  const procedure = Math.round(total * 0.55);
  const medicines = total - consultation - diagnostics - procedure;

  return [
    { key: 'consultation', amount: consultation },
    { key: 'diagnostics', amount: diagnostics },
    { key: 'procedure', amount: procedure },
    { key: 'medicines', amount: medicines },
  ];
}

/* ---------------- Compare storage ---------------- */

export function readCompareIds(): number[] {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is number => typeof item === 'number')
      : [];
  } catch {
    return [];
  }
}