import type { LiveAirStation } from './aqi';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export const UB_CENTER: LatLngPoint = {
  lat: 47.9185,
  lng: 106.9177,
};

export const UB_DISTRICT_BOUNDS = {
  north: 47.985,
  south: 47.845,
  east: 107.045,
  west: 106.765,
};

export function haversineDistanceKm(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function findNearestStation(
  point: LatLngPoint,
  stations: LiveAirStation[]
): { station: LiveAirStation; distanceKm: number } | null {
  if (stations.length === 0) return null;
  let best = stations[0];
  let bestDist = haversineDistanceKm(point, { lat: best.lat, lng: best.lon });

  for (let i = 1; i < stations.length; i += 1) {
    const candidate = stations[i];
    const dist = haversineDistanceKm(point, {
      lat: candidate.lat,
      lng: candidate.lon,
    });
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }

  return { station: best, distanceKm: bestDist };
}

export function isWithinUlaanbaatar(point: LatLngPoint): boolean {
  return (
    point.lat >= 47.65 &&
    point.lat <= 48.2 &&
    point.lng >= 106.4 &&
    point.lng <= 107.6
  );
}
