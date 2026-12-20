import osmData from '../../data/bhopal-hospitals.json';

export type Language = 'en' | 'hi';
export type ViewMode = 'split' | 'map' | 'list';
export type SortMode = 'distance' | 'cost' | 'name';

export type Hospital = {
  id: number;
  name: string;
  type: string;
  city: string;
  distance: number;
  specialties: string[];
  more: number;
  cost: number;
  pmJay: boolean;
  services: string[];
  image: string;
  coords: [number, number];
  description: string;
};

/* ---------------- Demo location aur helpers ---------------- */

// Discover page ka center (Bhopal). Distance isi se calculate hota hai.
export const USER_LOCATION: [number, number] = [23.2599, 77.4126];

export function distanceKm(from: [number, number], to: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(to[0] - from[0]);
  const dLng = toRad(to[1] - from[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from[0])) * Math.cos(toRad(to[0])) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export const formatCurrency = (value: number): string =>
  `₹${value.toLocaleString('en-IN')}`;

/* ---------------- Images ---------------- */

export const images = [
  'https://images.pexels.com/photos/32941663/pexels-photo-32941663.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/37186801/pexels-photo-37186801.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/13300192/pexels-photo-13300192.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/18587786/pexels-photo-18587786.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
];

/* ---------------- Filter lists ---------------- */

export const specialties = [
  'Cardiology', 'Neurology', 'Orthopedics', 'Oncology', 'Pediatrics',
  'Gynecology', 'General Medicine', 'Surgery', 'Dermatology', 'Nephrology',
];

export const services = ['ICU', 'Dialysis', 'Maternity', 'Surgery', 'Diagnostics', 'Pharmacy'];

/* ---------------- Synthetic values (OSM mein ye info nahi hoti) ---------------- */

const SPECIALTY_POOL = specialties;
const SERVICE_POOL = services;

// Same seed par hamesha same synthetic value aaye, taaki reload par data na badle
const rand = (seed: number, salt: number): number => {
  const x = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------------- OSM data se hospitals ---------------- */

type OsmHospital = {
  osmId: number;
  name: string;
  kind: string;
  operator: string | null;
  operatorType: string | null;
  lat: number;
  lng: number;
};

const GOVT_PATTERN = /govt|government|medical college|aiims|hamidia|district|civil/i;

export const allHospitals: Hospital[] = (osmData.hospitals as OsmHospital[]).map(
  (item, index) => {
    const seed = (item.osmId % 100000) + index;
    const coords: [number, number] = [item.lat, item.lng];

    const isGovt =
      (item.operatorType ?? '').toLowerCase().includes('government') ||
      GOVT_PATTERN.test(item.name);

    const type =
      item.kind === 'clinic'
        ? 'Clinic'
        : isGovt
          ? 'Government Hospital'
          : 'Private Hospital';

    const specStart = Math.floor(rand(seed, 1) * SPECIALTY_POOL.length);
    const svcStart = Math.floor(rand(seed, 2) * SERVICE_POOL.length);

    return {
      id: index + 1,
      name: item.name,
      type,
      city: 'Bhopal',
      distance: distanceKm(USER_LOCATION, coords),
      specialties: [0, 1, 2].map(
        (k) => SPECIALTY_POOL[(specStart + k) % SPECIALTY_POOL.length],
      ),
      more: 1 + Math.floor(rand(seed, 4) * 5),
      cost: 4000 + Math.round((rand(seed, 3) * 14000) / 50) * 50,
      pmJay: rand(seed, 5) > 0.4,
      services: [0, 1, 2].map((k) => SERVICE_POOL[(svcStart + k) % SERVICE_POOL.length]),
      image: images[index % images.length],
      coords,
      description:
        'Name and location are from OpenStreetMap. Cost, specialties, services and PM-JAY status are synthetic demo values.',
    };
  },
);