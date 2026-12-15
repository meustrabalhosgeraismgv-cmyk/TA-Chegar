import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import api from './api';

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
  whatsappLink: string;
}

const SiteConfigContext = createContext<SiteConfigValue>({
  settings: fallbackSettings,
  whatsappLink: `https://wa.me/244923032816`,
});

export const SiteConfigProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<SiteSettings>(fallbackSettings);

  useEffect(() => {
    api
      .get<{ settings: SiteSettings }>('/config')
      .then(({ data }) => {
        if (data?.settings) setSettings({ ...fallbackSettings, ...data.settings });
      })
      .catch(() => undefined);
  }, []);

  const value = useMemo<SiteConfigValue>(() => {
    const digits = settings.whatsapp.replace(/[^\d]/g, '');
    return { settings, whatsappLink: `https://wa.me/${digits}` };
  }, [settings]);

  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
};

export const useSiteConfig = () => useContext(SiteConfigContext);

export const whatsappFor = (settings: SiteSettings, message?: string) => {
  const digits = settings.whatsapp.replace(/[^\d]/g, '');
  const suffix = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${suffix}`;
};
