import bcrypt from 'bcryptjs';
import { db, saveNow, uid } from './store';
import { env } from './config/env';
import {
  AccountType,
  GeoPoint,
  PaymentMethod,
  Priority,
  RouteKey,
  TimelineEvent,
  User,
  WeightKey,
} from './types';
import { quote, ROUTES, SERVICES, STATUS_FLOW, WEIGHTS } from './utils/tariff';

const SENDER_ADDRESS = 'Av. Norton de Matos, junto ao Jardim da Cultura, Huambo';
const SENDER_GEO: GeoPoint = {
  lat: -12.7786755,
  lng: 15.7389376,
  label: 'Av. Norton de Matos, junto ao Jardim da Cultura, Huambo',
  precision: 'endereco',
  geoSource: 'nominatim',
};
const SENDER_LOCATION = {
  province: 'Huambo',
  municipality: 'Huambo',
  neighborhood: 'Bairro de Fátima',
};

type LiveSeed = { lat: number; lng: number; heading: number; speed: number };

const buildTimeline = (statusIndex: number): TimelineEvent[] => {
  const now = Date.now();
  const start = now - 14 * 60 * 60 * 1000;
  return STATUS_FLOW.map((label, index) => {
    const done = index <= statusIndex;
    const at = done ? new Date(start + index * 95 * 60 * 1000).toISOString() : null;
    return { label, at, done };
  });
};

const createShipment = (config: {
  code: string;
  sender: User;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  receiverProvince: string;
  receiverMunicipality: string;
  receiverNeighborhood: string;
  receiverGeo: GeoPoint;
  serviceKey: string;
  route: RouteKey;
  weight: WeightKey;
  priority?: Priority;
  paymentMethod: PaymentMethod;
  codEnabled?: boolean;
  codValue?: number;
  declaredValue?: number;
  statusIndex: number;
  courier?: string;
  zone?: string;
  manifestCode?: string;
  ownerId?: string;
  proof?: { receiver: string; code: string };
  liveGeo?: LiveSeed;
}) => {
  const {
    code,
    sender,
    serviceKey,
    route,
    weight,
    priority = 'normal',
    paymentMethod,
    codEnabled = false,
    codValue = 0,
    declaredValue = 0,
    statusIndex,
    courier,
    zone,
    manifestCode,
    ownerId,
    proof,
    liveGeo,
  } = config;

  const fee = quote({ route, weight, priority, codEnabled, codValue });
  const originGeo = SENDER_GEO;
  const destinationGeo = config.receiverGeo;
  const senderCity = sender.municipality || sender.city;
  const senderProvince = sender.province || 'Huambo';
  const live =
    statusIndex < 7
      ? {
          lat: liveGeo?.lat ?? originGeo.lat,
          lng: liveGeo?.lng ?? originGeo.lng,
          heading: liveGeo?.heading ?? 0,
          speed: liveGeo?.speed ?? 0,
          at: new Date(Date.now() - (7 - statusIndex) * 9 * 60 * 1000).toISOString(),
          source: 'seed' as const,
          courierName: courier,
        }
      : undefined;
  const routeLabel =
    senderProvince !== config.receiverProvince
      ? `${senderProvince} → ${config.receiverProvince}`
      : senderCity !== config.receiverMunicipality
        ? `${senderCity} → ${config.receiverMunicipality}`
        : ROUTES[route].short;

  return {
    id: uid(),
    code,
    sender: {
      name: sender.name,
      phone: sender.phone,
      address: SENDER_ADDRESS,
      city: senderCity,
      province: senderProvince,
      municipality: senderCity,
      neighborhood: sender.neighborhood || SENDER_LOCATION.neighborhood,
    },
    receiver: {
      name: config.receiverName,
      phone: config.receiverPhone,
      address: config.receiverAddress,
      city: config.receiverMunicipality,
      province: config.receiverProvince,
      municipality: config.receiverMunicipality,
      neighborhood: config.receiverNeighborhood,
    },
    serviceKey,
    service: SERVICES[serviceKey]?.label || 'Corredor Huambo ↔ Luanda',
    route,
    routeLabel,
    weight,
    weightLabel: WEIGHTS[weight].label,
    priority,
    paymentMethod,
    codEnabled,
    codValue,
    declaredValue,
    fee,
    statusIndex,
    status: STATUS_FLOW[statusIndex],
    zone,
    courier,
    manifestCode,
    originGeo,
    destinationGeo,
    live,
    timeline: buildTimeline(statusIndex),
    proof: proof
      ? {
          receiver: proof.receiver,
          code: proof.code,
          at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        }
      : undefined,
    ownerId,
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

const seedKnowledge = () => {
  const whatsapp = 'https://wa.me/244923032816';
  const entries = [
    {
      intent: 'saudacao',
      keywords: ['ola', 'olá', 'oi', 'bom dia', 'boa tarde', 'boa noite', 'hey'],
      answer:
        'Olá! Sou o Zito, apoio da Tá Chegar Express. Posso ajudar com tarifas, rastreio no mapa, recolhas, prazos do corredor Huambo–Luanda e pagamentos. O que precisa?',
      links: [
        { label: 'Simular tarifa', href: '/tarifas' },
        { label: 'Rastrear encomenda', href: '/rastreio' },
      ],
    },
    {
      intent: 'tarifas',
      keywords: ['preco', 'preço', 'tarifa', 'custo', 'quanto', 'valor', 'orcamento', 'orçamento', 'simulador'],
      answer:
        'As tarifas variam com a rota e o peso:\n\n• Huambo Urbano — Zona A: 1.800 Kz\n• Zona B: 2.500 Kz\n• Zona C: 3.200 Kz\n• Documento Huambo–Luanda: 5.000 Kz\n• Encomenda Huambo–Luanda: 6.000–12.500 Kz (até 10 kg)\n\nUrgência acresce 25% e o COD tem comissão de 5%. Acima de 10 kg é sob orçamento.',
      links: [
        { label: 'Abrir simulador', href: '/tarifas' },
        { label: 'Pedir recolha', href: '/contactos' },
      ],
    },
    {
      intent: 'rastreio',
      keywords: ['rastreio', 'rastrear', 'codigo', 'código', 'onde esta', 'onde está', 'estado', 'acompanhar', 'tracking'],
      answer:
        'Cada encomenda tem um código individual (ex.: TCE-2026-0842). Introduza o código no rastreio para ver a localização do estafeta no mapa em tempo real, a linha temporal de 8 estados e a prova de entrega.',
      links: [
        { label: 'Ir para o rastreio', href: '/rastreio' },
        { label: 'Minhas encomendas', href: '/portal' },
      ],
    },
    {
      intent: 'recolha',
      keywords: ['recolha', 'agendar', 'pedir', 'enviar', 'envio', 'recolher', 'estafeta', 'marcar'],
      answer:
        'A recolha é porta-a-porta. Preencha a ficha de recolha com morada de origem e destino, serviço e forma de pagamento. No fim, recebe na hora o código individual para rastrear.',
      links: [
        { label: 'Pedir recolha', href: '/contactos' },
        { label: 'Criar conta', href: '/entrar' },
      ],
    },
    {
      intent: 'corredor',
      keywords: ['huambo', 'luanda', 'corredor', 'interprovincial', 'prazo', 'demora', 'quando chega'],
      answer:
        'O corredor Huambo–Luanda funciona às segundas, quartas e sextas, com expedição às 18h00 na base do Huambo e receção prevista em Luanda na manhã seguinte. A entrega final é feita porta-a-porta.',
      links: [
        { label: 'Ver horários', href: '/cobertura' },
        { label: 'Simular tarifa', href: '/tarifas' },
      ],
    },
    {
      intent: 'pagamentos',
      keywords: ['pagamento', 'pagar', 'multicaixa', 'transferencia', 'transferência', 'numerario', 'numerário', 'empresarial', 'cod'],
      answer:
        'Aceitamos Multicaixa Express, Transferência Bancária, Numerário na recolha/entrega e Conta Empresarial mensal. O Pagamento na Entrega (COD) permite cobrar ao comprador e transferir o valor líquido ao comerciante, com comissão de 5%.',
      links: [
        { label: 'Simular com COD', href: '/tarifas' },
        { label: 'Conta empresarial', href: '/entrar' },
      ],
    },
    {
      intent: 'droplink',
      keywords: ['droplink', 'loja', 'ecommerce', 'e-commerce', 'whatsapp', 'instagram', 'comerciante', 'dropshipping', 'online'],
      answer:
        'O DropLink é para lojas online e vendedores de WhatsApp/Instagram: recolhemos no fornecedor, entregamos ao comprador e cobramos na entrega (COD), com prestação de contas diária e carteira no portal.',
      links: [
        { label: 'Abrir conta DropLink', href: '/entrar' },
        { label: 'Modelo DropLink', href: '/empresas' },
      ],
    },
    {
      intent: 'seguranca',
      keywords: ['seguranca', 'segurança', 'prova', 'entrega', 'assinatura', 'valor declarado', 'fragil', 'frágil', 'eletronicos', 'eletrónicos'],
      answer:
        'Na entrega registamos hora, nome completo do recebedor e assinatura ou código de confirmação. Encomendas de valor declarado são conferidas, fotografadas e seladas. Não aceitamos dinheiro vivo nem bens proibidos por lei.',
      links: [
        { label: 'Política de envio', href: '/contactos' },
        { label: 'Falar com a equipa', href: whatsapp, external: true },
      ],
    },
    {
      intent: 'cobertura',
      keywords: ['onde', 'zona', 'cobertura', 'benguela', 'bie', 'bié', 'huila', 'huíla', 'endereco', 'endereço', 'sede', 'base'],
      answer:
        'A base operacional está no Huambo e o ponto principal é em Luanda. A expansão progressiva cobre Benguela, Bié e Huíla. No Huambo trabalhamos por zonas A (Centro), B (Intermédia) e C (Periferia).',
      links: [
        { label: 'Horários e zonas', href: '/cobertura' },
        { label: 'Abrir localização', href: 'https://www.google.com/maps/search/?api=1&query=Huambo+Angola', external: true },
      ],
    },
    {
      intent: 'contactos',
      keywords: ['contacto', 'telefone', 'email', 'whatsapp', 'horario', 'horário', 'falar', 'atendimento', 'humano'],
      answer:
        'Atendimento Seg–Sáb, 08h00–18h00.\n\nTelefone/WhatsApp: +244 923 032 816\nEmail: geral@tachegarexpress.ao\nSede: Base Huambo, Cidade do Huambo.',
      links: [
        { label: 'WhatsApp', href: whatsapp, external: true },
        { label: 'Contactos', href: '/contactos' },
      ],
    },
  ];

  db.knowledge = entries.map((entry, index) => ({
    id: uid(),
    intent: entry.intent,
    keywords: entry.keywords,
    answer: entry.answer,
    links: entry.links,
    active: true,
    order: index,
  }));
};

const seedUsers = () => {
  const hash = (value: string) => bcrypt.hashSync(value, 10);
  const now = new Date().toISOString();

  const admin: User = {
    id: uid(),
    name: env.adminName,
    email: env.adminEmail.toLowerCase(),
    phone: '+244 923 032 816',
    passwordHash: hash(env.adminPassword),
    accountType: 'empresa',
    city: 'Huambo',
    province: 'Huambo',
    municipality: 'Huambo',
    neighborhood: 'Bairro de Fátima',
    address: 'Rua Comandante Kwenha, Bairro de Fátima',
    role: 'admin',
    active: true,
    createdAt: now,
  };

  const courier: User = {
    id: uid(),
    name: 'Estafeta Rui',
    email: env.courierEmail.toLowerCase(),
    phone: '+244 923 444 555',
    passwordHash: hash(env.courierPassword),
    accountType: 'particular',
    city: 'Huambo',
    province: 'Huambo',
    municipality: 'Huambo',
    neighborhood: 'Bairro Académico',
    address: 'Rua do Bairro Académico, casa 12',
    role: 'agent',
    active: true,
    createdAt: now,
  };

  const demo: User = {
    id: uid(),
    name: 'Boutique Kamba',
    storeName: 'Boutique Kamba',
    email: env.demoClientEmail.toLowerCase(),
    phone: '+244 923 111 222',
    passwordHash: hash(env.demoClientPassword),
    accountType: 'droplink' as AccountType,
    city: 'Huambo',
    province: 'Huambo',
    municipality: 'Huambo',
    neighborhood: 'Bairro de Fátima',
    address: 'Rua da Missão, junto à praça',
    role: 'client',
    active: true,
    createdAt: now,
  };

  db.users = [admin, courier, demo];
  return { admin, courier, demo };
};

const seedShipments = (demo: User, courier: User) => {
  const shipments = [
    createShipment({
      code: 'TCE-2026-0842',
      sender: demo,
      receiverName: 'Maria Tchissola',
      receiverPhone: '+244 924 700 100',
      receiverAddress: 'Bairro Alvalade, Rua Ho Chi Minh, Luanda',
      receiverProvince: 'Luanda',
      receiverMunicipality: 'Maianga',
      receiverNeighborhood: 'Alvalade',
      receiverGeo: {
        lat: -8.8307726,
        lng: 13.235761,
        label: 'Alvalade, Maianga, Luanda',
        precision: 'bairro',
        geoSource: 'nominatim',
      },
      serviceKey: 'huambo_luanda',
      route: 'enc_hl',
      weight: 'med',
      paymentMethod: 'Multicaixa Express',
      statusIndex: 4,
      courier: 'Transportador Parceiro #02',
      manifestCode: 'MNF-048',
      liveGeo: { lat: -10.864614, lng: 15.058592, heading: 324, speed: 46 },
      ownerId: demo.id,
    }),
    createShipment({
      code: 'HBL-2026-0319',
      sender: demo,
      receiverName: 'Dr. Carlos Mendes',
      receiverPhone: '+244 923 555 101',
      receiverAddress: 'Huambo Centro, junto ao Banco BAI',
      receiverProvince: 'Huambo',
      receiverMunicipality: 'Huambo',
      receiverNeighborhood: 'Bairro de Fátima',
      receiverGeo: {
        lat: -12.777874,
        lng: 15.7400221,
        label: 'Huambo Centro, Huambo',
        precision: 'endereco',
        geoSource: 'nominatim',
      },
      serviceKey: 'documento_express',
      route: 'doc_hl',
      weight: 'small',
      paymentMethod: 'Conta Empresarial',
      statusIndex: 7,
      courier: 'Estafeta Mateus',
      zone: 'Zona A',
      proof: { receiver: 'Dr. Carlos Mendes', code: '#8841' },
      ownerId: demo.id,
    }),
    createShipment({
      code: 'TCE-2026-0915',
      sender: demo,
      receiverName: 'Joana Kaputo',
      receiverPhone: '+244 924 888 202',
      receiverAddress: 'Bairro Académico, Rua 4, junto à Escola',
      receiverProvince: 'Huambo',
      receiverMunicipality: 'Huambo',
      receiverNeighborhood: 'Bairro Académico',
      receiverGeo: {
        lat: -12.7713631,
        lng: 15.7487207,
        label: 'Bairro Académico, Huambo',
        precision: 'bairro',
        geoSource: 'nominatim',
      },
      serviceKey: 'droplink',
      route: 'enc_hl',
      weight: 'small',
      priority: 'urgent',
      paymentMethod: 'Numerário',
      codEnabled: true,
      codValue: 27500,
      declaredValue: 27500,
      statusIndex: 6,
      courier: courier.name,
      zone: 'Zona B',
      liveGeo: { lat: -12.771187, lng: 15.746326, heading: 102, speed: 16 },
      ownerId: demo.id,
    }),
    createShipment({
      code: 'TCE-2026-0790',
      sender: demo,
      receiverName: 'Paulo Chitunda',
      receiverPhone: '+244 923 321 909',
      receiverAddress: 'Bairro Académico, Rua 9',
      receiverProvince: 'Huambo',
      receiverMunicipality: 'Huambo',
      receiverNeighborhood: 'Bairro Académico',
      receiverGeo: {
        lat: -12.7713631,
        lng: 15.7487207,
        label: 'Bairro Académico, Huambo',
        precision: 'bairro',
        geoSource: 'nominatim',
      },
      serviceKey: 'huambo_express',
      route: 'urbano_b',
      weight: 'small',
      paymentMethod: 'Numerário',
      codEnabled: true,
      codValue: 18000,
      statusIndex: 7,
      courier: courier.name,
      zone: 'Zona B',
      proof: { receiver: 'Paulo Chitunda', code: '#7215' },
      ownerId: demo.id,
    }),
    createShipment({
      code: 'HBL-2026-0322',
      sender: demo,
      receiverName: 'Clínica Planalto',
      receiverPhone: '+244 923 777 300',
      receiverAddress: 'Av. 28 de Maio, Bairro Militar, Huambo',
      receiverProvince: 'Huambo',
      receiverMunicipality: 'Huambo',
      receiverNeighborhood: 'Bairro Militar',
      receiverGeo: {
        lat: -12.7797685,
        lng: 15.7278959,
        label: 'Av. 28 de Maio, Bairro Militar, Huambo',
        precision: 'endereco',
        geoSource: 'nominatim',
      },
      serviceKey: 'documento_express',
      route: 'urbano_a',
      weight: 'small',
      priority: 'urgent',
      paymentMethod: 'Conta Empresarial',
      statusIndex: 3,
      courier: 'Estafeta Mateus',
      zone: 'Zona A',
      liveGeo: { lat: -12.777737, lng: 15.73788, heading: 289, speed: 16 },
      ownerId: demo.id,
    }),
    createShipment({
      code: 'HBL-2026-0325',
      sender: demo,
      receiverName: 'Fornecedor Kamba',
      receiverPhone: '+244 924 555 888',
      receiverAddress: 'Av. Norton de Matos, Huambo',
      receiverProvince: 'Huambo',
      receiverMunicipality: 'Huambo',
      receiverNeighborhood: 'Bairro de Fátima',
      receiverGeo: {
        lat: -12.7812098,
        lng: 15.7482577,
        label: 'Av. Norton de Matos, Huambo',
        precision: 'endereco',
        geoSource: 'nominatim',
      },
      serviceKey: 'droplink',
      route: 'urbano_a',
      weight: 'small',
      paymentMethod: 'Numerário',
      codEnabled: true,
      codValue: 32000,
      statusIndex: 2,
      courier: courier.name,
      zone: 'Zona A',
      liveGeo: { lat: -12.7786755, lng: 15.7389376, heading: 109, speed: 0 },
      ownerId: demo.id,
    }),
  ];

  db.shipments = shipments;
};

const seedManifestAndAddresses = (demo: User) => {
  const now = new Date();
  const dispatch = new Date(now);
  dispatch.setHours(18, 0, 0, 0);
  const eta = new Date(now.getTime() + 13 * 60 * 60 * 1000);

  db.manifests = [
    {
      id: uid(),
      code: 'MNF-048',
      route: 'Huambo → Luanda',
      shipmentCodes: ['TCE-2026-0842'],
      signedBy: 'António Gabriel (Base Huambo)',
      receivedBy: 'Agente Parceiro Luanda',
      status: 'Em trânsito',
      dispatchAt: dispatch.toISOString(),
      eta: eta.toISOString(),
      createdAt: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(),
    },
  ];

  db.addresses = [
    {
      id: uid(),
      userId: demo.id,
      label: 'Loja Principal — Huambo (Zona A)',
      line1: 'Av. Norton de Matos, junto ao Jardim da Cultura',
      city: 'Huambo',
      province: 'Huambo',
      municipality: 'Huambo',
      neighborhood: 'Bairro de Fátima',
      contactName: 'Boutique Kamba',
      phone: '+244 923 111 222',
    },
    {
      id: uid(),
      userId: demo.id,
      label: 'Fornecedor Parceiro — Luanda',
      line1: 'Bairro Alvalade, Rua Ho Chi Minh, Luanda',
      city: 'Maianga',
      province: 'Luanda',
      municipality: 'Maianga',
      neighborhood: 'Alvalade',
      contactName: 'Fornecedor Kamba',
      phone: '+244 924 555 888',
    },
  ];
};

export const seedInitialData = async () => {
  if (!db.settings) {
    db.settings = {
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
  }

  if (db.users.length === 0) {
    const { demo, courier } = seedUsers();
    if (db.shipments.length === 0) seedShipments(demo, courier);
    if (db.manifests.length === 0) seedManifestAndAddresses(demo);
    console.log('[seed] Utilizadores e encomendas de demonstração criados.');
  }

  if (db.knowledge.length === 0) {
    seedKnowledge();
    console.log('[seed] Base de conhecimento do assistente criada.');
  }

  await saveNow();
};

