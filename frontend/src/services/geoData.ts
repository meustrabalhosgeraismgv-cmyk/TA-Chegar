import { useEffect, useState } from 'react';
import api from './api';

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

export interface AdministrativeData {
  version: string;
  source: string;
  totals: { provinces: number; municipalities: number };
  provinces: Province[];
}

let cache: AdministrativeData | null = null;
let pending: Promise<AdministrativeData> | null = null;

export const loadAdministrativeData = (): Promise<AdministrativeData> => {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = api
      .get<AdministrativeData>('/geo/administrative')
      .then((response) => {
        cache = response.data;
        return response.data;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
  }
  return pending;
};

export const useAdministrativeData = () => {
  const [data, setData] = useState<AdministrativeData | null>(cache);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cache) return;
    let active = true;
    loadAdministrativeData()
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError('Não foi possível carregar as províncias e municípios de Angola.');
      });
    return () => {
      active = false;
    };
  }, []);

  const provinces = data?.provinces ?? [];
  const findProvince = (name?: string) =>
    provinces.find((province) => province.name === name) ??
    provinces.find((province) => province.seat === name);
  const municipalitiesFor = (provinceName?: string) =>
    findProvince(provinceName)?.municipalities ?? [];
  const findMunicipality = (provinceName?: string, municipalityName?: string) =>
    municipalitiesFor(provinceName).find((municipality) => municipality.name === municipalityName);
  const bairrosFor = (provinceName?: string, municipalityName?: string) =>
    findMunicipality(provinceName, municipalityName)?.bairros ?? [];
  const seatFor = (provinceName?: string) => findProvince(provinceName)?.seat ?? '';

  return {
    data,
    provinces,
    loading: !data && !error,
    error,
    findProvince,
    municipalitiesFor,
    findMunicipality,
    bairrosFor,
    seatFor,
  };
};
