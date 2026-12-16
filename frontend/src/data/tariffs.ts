export type RouteKey = string;
export type WeightKey = 'small' | 'med' | 'large' | 'heavy';
export type Priority = 'normal' | 'urgent';

export interface RouteDefinition {
  id: string;
  label: string;
  short: string;
  basePrice: number;
  originProvince?: string;
  destinationProvince?: string;
  weightPrices?: Partial<Record<'small' | 'med' | 'large', number>>;
  active?: boolean;
}

export interface FeeQuote {
  base: number;
  urgency: number;
  codFee: number;
  total: number;
  net: number;
  underQuote: boolean;
}

export const DEFAULT_ROUTES: RouteDefinition[] = [
  {
    id: 'urbano_a',
    label: 'Huambo Urbano — Zona A (Centro)',
    short: 'Huambo · Zona A',
    basePrice: 1800,
    originProvince: 'Huambo',
    destinationProvince: 'Huambo',
    active: true,
  },
  {
    id: 'urbano_b',
    label: 'Huambo Urbano — Zona B (Intermédia)',
    short: 'Huambo · Zona B',
    basePrice: 2500,
    originProvince: 'Huambo',
    destinationProvince: 'Huambo',
    active: true,
  },
  {
    id: 'urbano_c',
    label: 'Huambo Urbano — Zona C (Periferia)',
    short: 'Huambo · Zona C',
    basePrice: 3200,
    originProvince: 'Huambo',
    destinationProvince: 'Huambo',
    active: true,
  },
  {
    id: 'doc_hl',
    label: 'Documento Express (Huambo ↔ Luanda)',
    short: 'Documento Huambo ↔ Luanda',
    basePrice: 5000,
    originProvince: 'Huambo',
    destinationProvince: 'Luanda',
    active: true,
  },
  {
    id: 'enc_hl',
    label: 'Encomenda (Huambo ↔ Luanda)',
    short: 'Encomenda Huambo ↔ Luanda',
    basePrice: 6000,
    originProvince: 'Huambo',
    destinationProvince: 'Luanda',
    weightPrices: { small: 6000, med: 8500, large: 12500 },
    active: true,
  },
];

export const WEIGHTS: Record<WeightKey, { label: string; short: string }> = {
  small: { label: 'Encomenda pequena (até 2 kg)', short: 'até 2 kg' },
  med: { label: '2 kg – 5 kg', short: '2–5 kg' },
  large: { label: '5 kg – 10 kg', short: '5–10 kg' },
  heavy: { label: 'Acima de 10 kg (Sob orçamento)', short: '+10 kg' },
};

export const SERVICES: Record<string, { label: string; route: RouteKey }> = {
  ta_chegar_kwik_huambo: { label: 'Tá Chegar Kwik - Huambo', route: 'urbano_a' },
  ta_chegar_kwik_luanda: { label: 'Tá Chegar Kwik Luanda', route: 'enc_hl' },
  huambo_luanda: { label: 'Corredor Huambo ↔ Luanda', route: 'enc_hl' },
  documento_express: { label: 'Documento Express', route: 'doc_hl' },
  business_delivery: { label: 'Logística Empresarial', route: 'enc_hl' },
  droplink: { label: 'DropLink & E-commerce (COD)', route: 'enc_hl' },
  aereo_nacional: { label: 'Envio Aéreo / Nacional', route: 'enc_hl' },
};

export const PAYMENT_METHODS = [
  'Multicaixa Express',
  'Transferência Bancária',
  'Numerário',
  'Conta Empresarial',
] as const;

export const routePriceForWeight = (route: RouteDefinition, weight: WeightKey) => {
  if (weight === 'heavy') return 0;
  const specific = route.weightPrices?.[weight];
  return typeof specific === 'number' ? specific : route.basePrice;
};

export const quoteTariff = (
  input: {
    weight: WeightKey;
    priority: Priority;
    codEnabled: boolean;
    codValue: number;
  },
  route: RouteDefinition
): FeeQuote => {
  const codValue = Math.max(0, Math.round(input.codValue || 0));

  if (input.weight === 'heavy') {
    return { base: 0, urgency: 0, codFee: 0, total: 0, net: 0, underQuote: true };
  }

  const base = routePriceForWeight(route, input.weight);
  const urgency = input.priority === 'urgent' ? Math.round(base * 0.25) : 0;
  const codFee = input.codEnabled ? Math.round(codValue * 0.05) : 0;
  const total = base + urgency + codFee;
  const net = input.codEnabled ? Math.max(0, codValue - total) : 0;

  return { base, urgency, codFee, total, net, underQuote: false };
};

export const formatKz = (value: number) =>
  `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} Kz`;
