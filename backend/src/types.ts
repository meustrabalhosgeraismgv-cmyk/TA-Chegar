export type Role = 'client' | 'agent' | 'operator' | 'admin';
export type AccountType = 'particular' | 'droplink' | 'empresa';
export type RouteKey = string;
export type WeightKey = 'small' | 'med' | 'large' | 'heavy';
export type Priority = 'normal' | 'urgent';
export type PaymentMethod =
  | 'Multicaixa Express'
  | 'Transferência Bancária'
  | 'Numerário'
  | 'Conta Empresarial';

export interface Contact {
  name: string;
  phone: string;
  address: string;
  city: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
}

export interface TimelineEvent {
  label: string;
  at: string | null;
  done: boolean;
  note?: string;
}

export interface FeeQuote {
  base: number;
  urgency: number;
  codFee: number;
  total: number;
  net: number;
  underQuote: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  accountType: AccountType;
  city: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  role: Role;
  storeName?: string;
  address?: string;
  documentNumber?: string;
  photo?: string;
  active: boolean;
  createdAt: string;
}

export type GeoPrecision = 'endereco' | 'bairro' | 'municipio' | 'provincia';
export type GeoSource = 'nominatim' | 'gazetteer';

export interface GeoPoint {
  lat: number;
  lng: number;
  label?: string;
  precision?: GeoPrecision;
  geoSource?: GeoSource;
}

export interface LiveLocation extends GeoPoint {
  heading?: number;
  speed?: number;
  accuracy?: number;
  at: string;
  source: 'seed' | 'assignment' | 'courier';
  courierName?: string;
}

export interface RouteDefinition {
  id: string;
  label: string;
  short: string;
  basePrice: number;
  originProvince?: string;
  destinationProvince?: string;
  weightPrices?: Partial<Record<'small' | 'med' | 'large', number>>;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Shipment {
  id: string;
  code: string;
  sender: Contact;
  receiver: Contact;
  serviceKey: string;
  service: string;
  route: RouteKey;
  routeLabel: string;
  weight: WeightKey;
  weightLabel: string;
  priority: Priority;
  paymentMethod: PaymentMethod;
  codEnabled: boolean;
  codValue: number;
  declaredValue: number;
  fee: FeeQuote;
  statusIndex: number;
  status: string;
  zone?: string;
  courier?: string;
  manifestCode?: string;
  originGeo?: GeoPoint;
  destinationGeo?: GeoPoint;
  live?: LiveLocation;
  timeline: TimelineEvent[];
  proof?: { receiver: string; code: string; at: string };
  ownerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Manifest {
  id: string;
  code: string;
  route: string;
  shipmentCodes: string[];
  signedBy: string;
  receivedBy: string;
  status: string;
  dispatchAt: string;
  eta: string;
  createdAt: string;
}

export interface Incident {
  id: string;
  shipmentCode: string;
  type: string;
  description: string;
  status: 'aberto' | 'resolvido';
  declaredValue: number;
  createdAt: string;
  resolvedAt?: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  line1: string;
  city: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  contactName: string;
  phone: string;
}

export interface KnowledgeLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface AssistantKnowledge {
  id: string;
  intent: string;
  keywords: string[];
  answer: string;
  links: KnowledgeLink[];
  active: boolean;
  order: number;
}

export interface ShiftChecklist {
  userId: string;
  items: { label: string; done: boolean }[];
  at: string;
}

export type SiteItemCategory = 'servico' | 'zona' | 'geral';

export interface SiteItem {
  id: string;
  category: SiteItemCategory;
  title: string;
  subtitle: string;
  description: string;
  price?: string;
  cta?: string;
  link?: string;
  icon?: string;
  image?: string;
  route?: string;
  active: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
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

export interface DB {
  users: User[];
  shipments: Shipment[];
  manifests: Manifest[];
  incidents: Incident[];
  addresses: Address[];
  knowledge: AssistantKnowledge[];
  checklists: ShiftChecklist[];
  routes: RouteDefinition[];
  items: SiteItem[];
  settings: Settings;
  meta?: {
    siteItemsSeeded?: boolean;
  };
}
