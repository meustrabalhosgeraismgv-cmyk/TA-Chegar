import angolaData from '../data/angola.json';
import type { Contact, GeoPoint, GeoPrecision } from '../types.js';

export interface Municipality {
  id: string;
  name: string;
  lat: number;
  lng: number;
  bairros: string[];
}

export interface Province {
  id: string;
  name: string;
  seat: string;
  municipalities: Municipality[];
}

export interface AdministrativeDataset {
  version: string;
  source: string;
  totals: { provinces: number; municipalities: number };
  provinces: Province[];
}

export const administrativeData = angolaData as AdministrativeDataset;

export const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

const placeKey = (value: string) => {
  const key = normalize(value).replace(/\s+/g, ' ');
  return key === 'kuito' ? 'cuito' : key;
};

export const joinPlaces = (parts: (string | undefined)[]): string => {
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

export const findProvince = (name?: string): Province | undefined => {
  if (!name) return undefined;
  const key = placeKey(name);
  return administrativeData.provinces.find((province) => placeKey(province.name) === key);
};

export const findMunicipality = (
  provinceName?: string,
  municipalityName?: string
): { province: Province; municipality: Municipality } | undefined => {
  const province = findProvince(provinceName);
  if (!province || !municipalityName) return undefined;
  const key = placeKey(municipalityName);
  const municipality = province.municipalities.find((item) => placeKey(item.name) === key);
  return municipality ? { province, municipality } : undefined;
};

export const isKnownProvince = (name?: string) => Boolean(findProvince(name));

export const isKnownMunicipality = (provinceName?: string, municipalityName?: string) =>
  Boolean(findMunicipality(provinceName, municipalityName));

const locate = (contact: Contact) => {
  const provinceHint = contact.province?.trim();
  const municipalityHint = (contact.municipality || contact.city || '').trim();

  let province = findProvince(provinceHint);
  let municipality: Municipality | undefined;

  if (province && municipalityHint) {
    const key = placeKey(municipalityHint);
    municipality = province.municipalities.find((item) => placeKey(item.name) === key);
  }

  if (!municipality && municipalityHint) {
    const key = placeKey(municipalityHint);
    const matches = administrativeData.provinces.flatMap((item) =>
      item.municipalities
        .filter((candidate) => placeKey(candidate.name) === key)
        .map((candidate) => ({ province: item, municipality: candidate }))
    );
    if (matches.length === 1) {
      province = province || matches[0].province;
      municipality = matches[0].municipality;
    } else if (province) {
      municipality = province.municipalities.find((item) => placeKey(item.name) === key);
    }
  }

  if (!province && provinceHint) {
    province = administrativeData.provinces.find((item) => placeKey(item.seat) === placeKey(provinceHint));
  }

  if (!municipality && province) {
    const key = placeKey(municipalityHint || province.seat);
    const seatKey = placeKey(province.seat);
    municipality =
      province.municipalities.find((item) => placeKey(item.name) === key) ||
      province.municipalities.find((item) => placeKey(item.name) === seatKey) ||
      province.municipalities[0];
  }

  if (!province && municipality) {
    province = administrativeData.provinces.find((item) => item.municipalities.includes(municipality!));
  }

  return { province, municipality };
};

export const municipalityCenter = (
  provinceName?: string,
  municipalityName?: string
): GeoPoint | undefined => {
  const found = findMunicipality(provinceName, municipalityName);
  if (!found) return undefined;
  return {
    lat: found.municipality.lat,
    lng: found.municipality.lng,
    label: joinPlaces([found.municipality.name, found.province.name]),
    precision: 'municipio',
    geoSource: 'gazetteer',
  };
};

export const provinceCenter = (provinceName?: string): GeoPoint | undefined => {
  const province = findProvince(provinceName);
  if (!province) return undefined;
  const seat = province.municipalities.find((item) => placeKey(item.name) === placeKey(province.seat));
  if (!seat) return undefined;
  return {
    lat: seat.lat,
    lng: seat.lng,
    label: `${province.name} (${province.seat})`,
    precision: 'provincia',
    geoSource: 'gazetteer',
  };
};

interface NominatimHit {
  lat: string;
  lon: string;
  display_name: string;
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'TachegarExpress/1.0 (geral@tachegarexpress.ao)';
const MAX_CACHE = 500;
const geocodeCache = new Map<string, { lat: number; lng: number; label: string } | null>();
let requestChain: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;
let disabledUntil = 0;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const rateLimited = <T>(task: () => Promise<T>): Promise<T> => {
  const run = requestChain.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    return task();
  });
  requestChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
};

const remember = (key: string, value: { lat: number; lng: number; label: string } | null) => {
  if (geocodeCache.size >= MAX_CACHE) {
    const oldest = geocodeCache.keys().next().value;
    if (oldest !== undefined) geocodeCache.delete(oldest);
  }
  geocodeCache.set(key, value);
};

const nominatim = async (query: string) => {
  const key = normalize(query);
  if (geocodeCache.has(key)) return geocodeCache.get(key) ?? null;
  if (Date.now() < disabledUntil) return null;

  try {
    const result = await rateLimited(async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const params = new URLSearchParams({
          q: query,
          format: 'jsonv2',
          limit: '1',
          countrycodes: 'ao',
          addressdetails: '1',
          'accept-language': 'pt',
        });
        const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
          headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'pt' },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Nominatim ${response.status}`);
        const payload = (await response.json()) as NominatimHit[];
        if (!Array.isArray(payload) || payload.length === 0) return null;
        const first = payload[0];
        const lat = Number(first.lat);
        const lng = Number(first.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return { lat, lng, label: first.display_name };
      } finally {
        clearTimeout(timer);
      }
    });

    remember(key, result);
    return result;
  } catch {
    disabledUntil = Date.now() + 30000;
    remember(key, null);
    return null;
  }
};

export const geocodeContact = async (contact: Contact): Promise<GeoPoint> => {
  const { province, municipality } = locate(contact);
  const provinceName = contact.province?.trim() || province?.name;
  const municipalityName = contact.municipality?.trim() || municipality?.name || contact.city?.trim();
  const neighborhood = contact.neighborhood?.trim();
  const address = contact.address?.trim();

  const tail = [municipalityName, provinceName, 'Angola'].filter(Boolean) as string[];
  const queries: { q: string; precision: GeoPrecision; label: string }[] = [];
  const seen = new Set<string>();
  const addQuery = (parts: (string | undefined)[], precision: GeoPrecision, label: string) => {
    const q = parts.filter(Boolean).join(', ');
    const key = normalize(q);
    if (!q || !key || seen.has(key)) return;
    seen.add(key);
    queries.push({ q, precision, label });
  };

  if (address) {
    addQuery(
      [address, neighborhood, ...tail],
      'endereco',
      joinPlaces([address, neighborhood || municipalityName, provinceName])
    );
  }
  if (neighborhood) {
    addQuery(
      [neighborhood, ...tail],
      'bairro',
      joinPlaces([neighborhood, municipalityName, provinceName])
    );
  }
  if (municipalityName) {
    addQuery(tail, 'municipio', joinPlaces([municipalityName, provinceName]));
  }

  for (const query of queries) {
    const hit = await nominatim(query.q);
    if (!hit) continue;
    return {
      lat: Number(hit.lat.toFixed(6)),
      lng: Number(hit.lng.toFixed(6)),
      label: query.label,
      precision: query.precision,
      geoSource: 'nominatim',
    };
  }

  if (municipality && province) {
    return {
      lat: municipality.lat,
      lng: municipality.lng,
      label: joinPlaces([municipality.name, province.name]),
      precision: 'municipio',
      geoSource: 'gazetteer',
    };
  }

  const fallback = provinceCenter(provinceName || municipalityName);
  if (fallback) return fallback;

  throw new Error(
    `Não foi possível localizar "${[address, neighborhood, municipalityName, provinceName].filter(Boolean).join(', ')}" em Angola.`
  );
};

export const pointAlong = (from: GeoPoint, to: GeoPoint, progress: number): GeoPoint => {
  const ratio = Math.min(1, Math.max(0, progress));
  return {
    lat: Number((from.lat + (to.lat - from.lat) * ratio).toFixed(6)),
    lng: Number((from.lng + (to.lng - from.lng) * ratio).toFixed(6)),
  };
};

const toRadians = (value: number) => (value * Math.PI) / 180;
const toDegrees = (value: number) => (value * 180) / Math.PI;

export const bearing = (from: GeoPoint, to: GeoPoint): number => {
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const deltaLng = toRadians(to.lng - from.lng);
  const y = Math.sin(deltaLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
};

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

