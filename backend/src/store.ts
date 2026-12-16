import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Collection, Db, MongoClient } from 'mongodb';
import { env } from './config/env';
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
  base: 'Base Huambo – Cidade do Huambo, Angola',
  city: 'Huambo',
  hours: 'Seg–Sáb – 08h00–18h00',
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
  routes: [],
  items: [],
  settings: { ...defaultSettings },
  meta: {},
});

const normalizeDb = (parsed?: Partial<DB> | null): DB => ({
  ...emptyDb(),
  ...(parsed || {}),
  users: Array.isArray(parsed?.users) ? parsed!.users : [],
  shipments: Array.isArray(parsed?.shipments) ? parsed!.shipments : [],
  manifests: Array.isArray(parsed?.manifests) ? parsed!.manifests : [],
  incidents: Array.isArray(parsed?.incidents) ? parsed!.incidents : [],
  addresses: Array.isArray(parsed?.addresses) ? parsed!.addresses : [],
  knowledge: Array.isArray(parsed?.knowledge) ? parsed!.knowledge : [],
  checklists: Array.isArray(parsed?.checklists) ? parsed!.checklists : [],
  routes: Array.isArray(parsed?.routes) ? parsed!.routes : [],
  items: Array.isArray(parsed?.items) ? parsed!.items : [],
  settings: { ...defaultSettings, ...(parsed?.settings || {}) },
  meta: parsed?.meta && typeof parsed.meta === 'object' ? parsed.meta : {},
});

const loadFile = (): DB => {
  try {
    if (!fs.existsSync(dataFile)) return emptyDb();
    const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8')) as Partial<DB>;
    return normalizeDb(parsed);
  } catch (error) {
    console.warn('[store] Não foi possível ler a base de dados. A reiniciar.', error);
    return emptyDb();
  }
};

interface StateDocument {
  _id: string;
  data: DB;
  updatedAt: Date;
}

export const db: DB = emptyDb();

let mongoClient: MongoClient | null = null;
let stateCollection: Collection<StateDocument> | null = null;
let mongoMode = false;
let pendingTimer: NodeJS.Timeout | null = null;
let writeChain: Promise<void> = Promise.resolve();

export const initStore = async () => {
  if (env.mongoUri) {
    const client = new MongoClient(env.mongoUri, { serverSelectionTimeoutMS: 15000 });
    await client.connect();
    const database: Db = client.db(env.mongoDbName);
    const collection = database.collection<StateDocument>('app_state');
    const existing = await collection.findOne({ _id: 'main' });
    mongoClient = client;
    stateCollection = collection;
    mongoMode = true;
    Object.assign(db, normalizeDb(existing?.data));
    console.log(`[store] MongoDB ligado (base: ${env.mongoDbName}).`);
    return;
  }

  if (env.isProduction) {
    throw new Error('MONGODB_URI tem de estar definido em produção.');
  }

  Object.assign(db, loadFile());
  console.log('[store] Base de dados local (ficheiro JSON).');
};

const snapshot = (): DB => JSON.parse(JSON.stringify(db)) as DB;

const persist = async (data: DB) => {
  if (mongoMode && stateCollection) {
    await stateCollection.replaceOne(
      { _id: 'main' },
      { data, updatedAt: new Date() },
      { upsert: true }
    );
    return;
  }

  fs.mkdirSync(dataDir, { recursive: true });
  const temporary = `${dataFile}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(temporary, dataFile);
};

const enqueue = (data: DB): Promise<void> => {
  const pending = writeChain.then(() => persist(data));
  writeChain = pending.catch(() => undefined);
  return pending;
};

export const save = () => {
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => {
    pendingTimer = null;
    void enqueue(snapshot()).catch((error) => {
      console.error('[store] Falha ao gravar a base de dados.', error);
    });
  }, 40);
};

export const saveNow = async () => {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  await enqueue(snapshot());
};

export const closeStore = async () => {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
    await enqueue(snapshot());
  }
  await writeChain;
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = null;
    stateCollection = null;
    mongoMode = false;
  }
};

export const uid = () => crypto.randomUUID();

export const defaultSettingsExport = defaultSettings;
