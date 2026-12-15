import { FeeQuote, Priority, RouteKey, WeightKey } from '../types';

export const STATUS_FLOW = [
  'Pedido recebido',
  'Recolha agendada',
  'Recolhido',
  'Na base Huambo',
  'Em trânsito',
  'Recebido destino',
  'Em distribuição',
  'Entregue',
] as const;

export const ROUTES: Record<RouteKey, { label: string; short: string; base: number }> = {
  urbano_a: {
    label: 'Huambo Urbano — Zona A (Centro)',
    short: 'Huambo · Zona A',
    base: 1800,
  },
  urbano_b: {
    label: 'Huambo Urbano — Zona B (Intermédia)',
    short: 'Huambo · Zona B',
    base: 2500,
  },
  urbano_c: {
    label: 'Huambo Urbano — Zona C (Periferia)',
    short: 'Huambo · Zona C',
    base: 3200,
  },
  doc_hl: {
    label: 'Documento Express (Huambo ↔ Luanda)',
    short: 'Documento Huambo ↔ Luanda',
    base: 5000,
  },
  enc_hl: {
    label: 'Encomenda (Huambo ↔ Luanda)',
    short: 'Encomenda Huambo ↔ Luanda',
    base: 6000,
  },
};

export const WEIGHTS: Record<WeightKey, { label: string; short: string }> = {
  small: { label: 'Encomenda pequena (até 2 kg)', short: 'até 2 kg' },
  med: { label: '2 kg – 5 kg', short: '2–5 kg' },
  large: { label: '5 kg – 10 kg', short: '5–10 kg' },
  heavy: { label: 'Acima de 10 kg (Sob orçamento)', short: '+10 kg' },
};

export const SERVICES: Record<string, { label: string; route: RouteKey }> = {
  huambo_express: { label: 'Huambo Express (Urbano)', route: 'urbano_a' },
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

const encBase = (weight: WeightKey) => {
  if (weight === 'small') return 6000;
  if (weight === 'med') return 8500;
  if (weight === 'large') return 12500;
  return 0;
};

export interface QuoteInput {
  route: RouteKey;
  weight: WeightKey;
  priority: Priority;
  codEnabled: boolean;
  codValue: number;
}

export const quote = (input: QuoteInput): FeeQuote => {
  const codValue = Math.max(0, Math.round(input.codValue || 0));

  if (input.weight === 'heavy') {
    return { base: 0, urgency: 0, codFee: 0, total: 0, net: 0, underQuote: true };
  }

  const base = input.route === 'enc_hl' ? encBase(input.weight) : ROUTES[input.route].base;
  const urgency = input.priority === 'urgent' ? Math.round(base * 0.25) : 0;
  const codFee = input.codEnabled ? Math.round(codValue * 0.05) : 0;
  const total = base + urgency + codFee;
  const net = input.codEnabled ? Math.max(0, codValue - total) : 0;

  return { base, urgency, codFee, total, net, underQuote: false };
};

export const isRouteKey = (value: unknown): value is RouteKey =>
  typeof value === 'string' && value in ROUTES;

export const isWeightKey = (value: unknown): value is WeightKey =>
  typeof value === 'string' && value in WEIGHTS;

export const serviceKeyFor = (value: string): string => {
  if (value in SERVICES) return value;
  const entry = Object.entries(SERVICES).find(
    ([, item]) => item.label.toLowerCase() === value.toLowerCase()
  );
  return entry ? entry[0] : 'huambo_luanda';
};
