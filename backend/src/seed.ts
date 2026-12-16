import bcrypt from 'bcryptjs';
import { env } from './config/env';
import { db, saveNow, uid } from './store';
import { Settings, SiteItem, User } from './types';
import { DEFAULT_ROUTES } from './utils/tariff';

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

const seedRoutes = () => {
  if (db.routes.length > 0) return;
  const now = new Date().toISOString();
  db.routes = DEFAULT_ROUTES.map((route) => ({
    ...route,
    createdAt: now,
    updatedAt: now,
  }));
  console.log('[seed] Rotas base criadas.');
};

const DEFAULT_SITE_ITEMS: Array<
  Omit<SiteItem, 'createdAt' | 'updatedAt' | 'active'> & { active?: boolean }
> = [
  {
    id: 'ta_chegar_kwik_huambo',
    category: 'servico',
    title: 'Tá Chegar Kwik - Huambo',
    subtitle: 'Entregas urbanas na cidade do Huambo',
    description:
      'Recolha e entrega no mesmo dia por motorizada nas Zonas A (Centro), B (Intermédia) e C (Periferia), com duas rondas diárias.',
    price: '1.500 – 3.500 Kz',
    cta: 'Solicitar',
    icon: 'bike',
    route: 'urbano_a',
    order: 0,
  },
  {
    id: 'ta_chegar_kwik_luanda',
    category: 'servico',
    title: 'Tá Chegar Kwik Luanda',
    subtitle: 'Recolhas e entregas na cidade de Luanda',
    description:
      'Serviço rápido de recolha e entrega em Luanda, com acompanhamento por WhatsApp e prova de entrega à porta.',
    price: 'Sob consulta',
    cta: 'Solicitar',
    icon: 'swap',
    route: 'enc_hl',
    order: 1,
  },
  {
    id: 'huambo_luanda',
    category: 'servico',
    title: 'Corredor Huambo ↔ Luanda',
    subtitle: 'Porta-a-porta em ambos os sentidos',
    description:
      'Envie encomendas para Luanda ou receba compras feitas em lojas e fornecedores de Luanda directamente à sua porta no Huambo.',
    price: 'Desde 5.000 Kz',
    cta: 'Solicitar',
    icon: 'swap',
    route: 'enc_hl',
    order: 2,
  },
  {
    id: 'documento_express',
    category: 'servico',
    title: 'Documento Express',
    subtitle: 'Tratamento prioritário e alta segurança',
    description:
      'Transporte selado de contratos, processos escolares, procurações e documentos originais com entrega em mão e registo do recebedor.',
    price: 'Desde 5.000 Kz',
    cta: 'Solicitar',
    icon: 'file',
    route: 'doc_hl',
    order: 3,
  },
  {
    id: 'business_delivery',
    category: 'servico',
    title: 'Logística Empresarial',
    subtitle: 'Contratos mensais e recolhas programadas',
    description:
      'Distribuição dedicada para escritórios, clínicas, farmácias, bancos, escolas e consultoras com facturação mensal em conta empresarial.',
    price: 'Planos B2B',
    cta: 'Pedir proposta',
    icon: 'building',
    route: 'enc_hl',
    order: 4,
  },
  {
    id: 'droplink',
    category: 'servico',
    title: 'DropLink & E-commerce',
    subtitle: 'Lojas online, WhatsApp e Pagamento na Entrega',
    description:
      'Recolha consolidada no fornecedor ou loja, entrega ao comprador final, cobrança na entrega (COD) e transferência diária ao comerciante.',
    price: 'COD + Dropshipping',
    cta: 'Ver modelo',
    icon: 'cart',
    route: 'enc_hl',
    order: 5,
  },
  {
    id: 'aereo_nacional',
    category: 'servico',
    title: 'Envio Aéreo & Rede Nacional',
    subtitle: 'Benguela, Bié, Huíla e carga urgente',
    description:
      'Ligação rápida para outras províncias e envios aéreos sob orçamento, com conferência de peso, etiquetagem e valor declarado.',
    price: 'Sob orçamento',
    cta: 'Cotar envio',
    icon: 'plane',
    route: 'enc_hl',
    order: 6,
  },
  {
    id: 'zona_a',
    category: 'zona',
    title: 'Zona A',
    subtitle: 'Centro e bairros próximos',
    description: 'Centro e bairros próximos (1.500–2.000 Kz)',
    order: 10,
  },
  {
    id: 'zona_b',
    category: 'zona',
    title: 'Zona B',
    subtitle: 'Bairros intermédios',
    description: 'Bairros intermédios (2.000–2.500 Kz)',
    order: 11,
  },
  {
    id: 'zona_c',
    category: 'zona',
    title: 'Zona C',
    subtitle: 'Periferia urbana',
    description: 'Periferia urbana (2.500–3.500 Kz)',
    order: 12,
  },
];

const seedSiteItems = () => {
  if (db.meta?.siteItemsSeeded) return;
  const now = new Date().toISOString();
  if (db.items.length === 0) {
    db.items = DEFAULT_SITE_ITEMS.map((item) => ({
      ...item,
      active: item.active ?? true,
      createdAt: now,
      updatedAt: now,
    }));
    console.log('[seed] Itens do site criados.');
  }
  db.meta = { ...(db.meta || {}), siteItemsSeeded: true };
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
        'As tarifas variam com a rota e o peso. Consulte o simulador em /tarifas para ver os valores atualizados, a urgência (+25%) e a comissão de COD (5%).',
      links: [
        { label: 'Abrir simulador', href: '/tarifas' },
        { label: 'Pedir recolha', href: '/contactos' },
      ],
    },
    {
      intent: 'rastreio',
      keywords: ['rastreio', 'rastrear', 'codigo', 'código', 'onde esta', 'onde está', 'estado', 'acompanhar', 'tracking'],
      answer:
        'Cada encomenda tem um código individual. Introduza o código no rastreio para ver a localização do estafeta no mapa em tempo real, a linha temporal de 8 estados e a prova de entrega.',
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
  console.log('[seed] Base de conhecimento do assistente criada.');
};

const seedMasterOperator = () => {
  const email = env.adminEmail.toLowerCase().trim();
  const existing = db.users.find((user) => user.email.toLowerCase() === email);

  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      existing.active = true;
      console.log(`[seed] Conta TI promovida para administrador: ${email}`);
    }
    return;
  }

  const admin: User = {
    id: uid(),
    name: env.adminName.trim() || 'Operador TI',
    email,
    phone: '+244 923 032 816',
    passwordHash: bcrypt.hashSync(env.adminPassword, 10),
    accountType: 'empresa',
    city: 'Huambo',
    province: 'Huambo',
    municipality: 'Huambo',
    neighborhood: 'Sede',
    address: 'Tá Chegar Express — Base Huambo',
    role: 'admin',
    active: true,
    createdAt: new Date().toISOString(),
  };

  db.users.push(admin);
  console.log(`[seed] Operador TI único criado: ${email}`);
};

export const seedInitialData = async () => {
  if (!db.settings) {
    db.settings = { ...defaultSettings };
  }

  seedRoutes();
  seedSiteItems();

  if (db.knowledge.length === 0) {
    seedKnowledge();
  }

  seedMasterOperator();

  await saveNow();
};
