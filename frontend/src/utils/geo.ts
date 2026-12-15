export type GeoPrecision = 'endereco' | 'bairro' | 'municipio' | 'provincia';

export interface GeoPoint {
  lat: number;
  lng: number;
  label?: string;
  precision?: GeoPrecision;
  geoSource?: 'nominatim' | 'gazetteer';
}

export interface LiveLocation extends GeoPoint {
  heading?: number;
  speed?: number;
  accuracy?: number;
  at: string;
  source: 'seed' | 'assignment' | 'courier';
  courierName?: string;
}

export interface LocationFields {
  city?: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
}

const placeKey = (value?: string) =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const joinPlaces = (parts: (string | undefined)[]): string => {
  const seen = new Set<string>();
  const values: string[] = [];
  for (const part of parts) {
    const value = part?.trim();
    if (!value) continue;
    const key = placeKey(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    values.push(value);
  }
  return values.join(', ');
};

export const locationLabel = (location: LocationFields): string => {
  const municipality = location.municipality || location.city || '';
  return joinPlaces([location.neighborhood, municipality]);
};

export const locationFull = (location: LocationFields): string => {
  const municipality = location.municipality || location.city || '';
  return joinPlaces([location.neighborhood, municipality, location.province]);
};

const toRadians = (value: number) => (value * Math.PI) / 180;

export const distanceKm = (from: GeoPoint, to: GeoPoint): number => {
  const earthRadius = 6371;
  const deltaLat = toRadians(to.lat - from.lat);
  const deltaLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(deltaLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const etaMinutes = (from: GeoPoint, to: GeoPoint, speedKmH = 28): number => {
  const km = distanceKm(from, to);
  return Math.max(4, Math.round((km / Math.max(8, speedKmH)) * 60));
};

export const estimateTrip = (
  from: GeoPoint,
  to: GeoPoint
): { distanceKm: number; minutes: number } => {
  const straightKm = distanceKm(from, to);
  const intercity = straightKm > 60;
  const roadKm = straightKm * (intercity ? 1.9 : 1.25);
  const speedKmH = intercity ? 65 : 28;
  return {
    distanceKm: roadKm,
    minutes: Math.max(4, Math.round((roadKm / speedKmH) * 60)),
  };
};

export const formatDistance = (km: number): string =>
  km < 1 ? `${Math.max(50, Math.round(km * 1000))} m` : `${km.toFixed(1)} km`;

export const formatDuration = (minutes: number): string => {
  const rounded = Math.max(1, Math.round(minutes));
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
};

export const formatRelative = (iso: string, now = Date.now()): string => {
  const diff = Math.max(0, now - new Date(iso).getTime());
  if (diff < 30000) return 'agora mesmo';
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `há ${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  return `há ${Math.floor(hours / 24)} d`;
};
