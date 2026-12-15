import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DB, Settings } from './types';

const dataDir = path.resolve(__dirname, '../data');
const dataFile = path.join(dataDir, 'db.json');

const defaultSettings: Settings = {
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

const emptyDb = (): DB => ({
  users: [],
  shipments: [],
  manifests: [],
  incidents: [],
  addresses: [],
  knowledge: [],
  checklists: [],
  settings: { ...defaultSettings },
});

const load = (): DB => {
  try {
    if (!fs.existsSync(dataFile)) return emptyDb();
    const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8')) as Partial<DB>;
    return {
      ...emptyDb(),
      ...parsed,
      settings: { ...defaultSettings, ...(parsed.settings || {}) },
    };
  } catch (error) {
    console.warn('[store] Não foi possível ler a base de dados. A reiniciar.', error);
    return emptyDb();
  }
};

export const db: DB = load();

let pendingTimer: NodeJS.Timeout | null = null;

export const save = () => {
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(dataFile, JSON.stringify(db, null, 2), 'utf8');
    } catch (error) {
      console.error('[store] Falha ao gravar a base de dados.', error);
    }
    pendingTimer = null;
  }, 30);
};

export const saveNow = () => {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(db, null, 2), 'utf8');
};

export const uid = () => crypto.randomUUID();

export const defaultSettingsExport = defaultSettings;
