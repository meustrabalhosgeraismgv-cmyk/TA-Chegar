import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import api from './api';
import { DEFAULT_ROUTES, type RouteDefinition } from '../data/tariffs';

export interface SiteSettings {
  brandName: string;
  legalName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  base: string;
  city: string;
  hours: string;
  mapsUrl: string;
}

export const fallbackSettings: SiteSettings = {
  brandName: 'Tá Chegar Express',
  legalName: 'Logística e Distribuição, Lda.',
  tagline: 'Da sua porta até ao destino, com segurança, informação e confiança.',
  phone: '+244 923 032 816',
  whatsapp: '+244923032816',
  email: 'geral@tachegarexpress.ao',
  website: 'www.tachegarexpress.ao',
  base: 'Base Huambo · Cidade do Huambo, Angola',
  city: 'Huambo',
  hours: 'Seg–Sáb · 08h00–18h00',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Huambo+Angola',
};

interface SiteConfigValue {
  settings: SiteSettings;
  routes: RouteDefinition[];
  whatsappLink: string;
  refresh: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigValue>({
  settings: fallbackSettings,
  routes: DEFAULT_ROUTES,
  whatsappLink: `https://wa.me/244923032816`,
  refresh: async () => undefined,
});

export const SiteConfigProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<SiteSettings>(fallbackSettings);
  const [routes, setRoutes] = useState<RouteDefinition[]>(DEFAULT_ROUTES);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get<{ settings?: SiteSettings; routes?: RouteDefinition[] }>(
        '/config'
      );
      if (data?.settings) setSettings({ ...fallbackSettings, ...data.settings });
      if (Array.isArray(data?.routes) && data.routes.length > 0) {
        setRoutes(data.routes);
      }
    } catch {
      // mantém a configuração de reserva enquanto a API não responde
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<SiteConfigValue>(() => {
    const digits = settings.whatsapp.replace(/[^\d]/g, '');
    return { settings, routes, whatsappLink: `https://wa.me/${digits}`, refresh };
  }, [settings, routes, refresh]);

  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
};

export const useSiteConfig = () => useContext(SiteConfigContext);

export const whatsappFor = (settings: SiteSettings, message?: string) => {
  const digits = settings.whatsapp.replace(/[^\d]/g, '');
  const suffix = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${suffix}`;
};
