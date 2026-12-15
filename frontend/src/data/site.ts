export const STATUS_FLOW = [
  'Pedido recebido',
  'Recolha agendada',
  'Recolhido',
  'Na base Huambo',
  'Em trânsito',
  'Recebido destino',
  'Em distribuição',
  'Entregue',
];

export const STATS = [
  { value: '> 95%', label: 'Entregas no prazo', tone: 'text-brand-navy' },
  { value: '1.500 Kz', label: 'Desde no Huambo', tone: 'text-light-secondary' },
  { value: '0 Perdas', label: 'Meta operacional', tone: 'text-success' },
];

export const PILLARS = [
  { title: 'Rapidez', text: 'Entregas no prazo, sem deslocações a terminais.', icon: 'bolt' },
  { title: 'Eficácia', text: 'Processos simples, conferência e manifesto organizado.', icon: 'check' },
  { title: 'Confiança', text: 'Parceria de longo prazo e atendimento por WhatsApp.', icon: 'handshake' },
  { title: 'Segurança', text: 'Proteção, integridade e prova de entrega assinada.', icon: 'shield' },
];

export const SERVICE_CARDS = [
  {
    title: 'Huambo Express',
    subtitle: 'Entregas urbanas na cidade do Huambo',
    description:
      'Recolha e entrega no mesmo dia por motorizada nas Zonas A (Centro), B (Intermédia) e C (Periferia), com duas rondas diárias.',
    price: '1.500 – 3.500 Kz',
    cta: 'Solicitar',
    serviceKey: 'huambo_express',
    icon: 'bike',
  },
  {
    title: 'Corredor Huambo ↔ Luanda',
    subtitle: 'Porta-a-porta em ambos os sentidos',
    description:
      'Envie encomendas para Luanda ou receba compras feitas em lojas e fornecedores de Luanda directamente à sua porta no Huambo.',
    price: 'Desde 5.000 Kz',
    cta: 'Solicitar',
    serviceKey: 'huambo_luanda',
    icon: 'swap',
  },
  {
    title: 'Documento Express',
    subtitle: 'Tratamento prioritário e alta segurança',
    description:
      'Transporte selado de contratos, processos escolares, procurações e documentos originais com entrega em mão e registo do recebedor.',
    price: 'Desde 5.000 Kz',
    cta: 'Solicitar',
    serviceKey: 'documento_express',
    icon: 'file',
  },
  {
    title: 'Logística Empresarial',
    subtitle: 'Contratos mensais e recolhas programadas',
    description:
      'Distribuição dedicada para escritórios, clínicas, farmácias, bancos, escolas e consultoras com facturação mensal em conta empresarial.',
    price: 'Planos B2B',
    cta: 'Pedir proposta',
    serviceKey: 'business_delivery',
    icon: 'building',
  },
  {
    title: 'DropLink & E-commerce',
    subtitle: 'Lojas online, WhatsApp e Pagamento na Entrega',
    description:
      'Recolha consolidada no fornecedor ou loja, entrega ao comprador final, cobrança na entrega (COD) e transferência diária ao comerciante.',
    price: 'COD + Dropshipping',
    cta: 'Ver modelo',
    serviceKey: 'droplink',
    icon: 'cart',
  },
  {
    title: 'Envio Aéreo & Rede Nacional',
    subtitle: 'Benguela, Bié, Huíla e carga urgente',
    description:
      'Ligação rápida para outras províncias e envios aéreos sob orçamento, com conferência de peso, etiquetagem e valor declarado.',
    price: 'Sob orçamento',
    cta: 'Cotar envio',
    serviceKey: 'aereo_nacional',
    icon: 'plane',
  },
];

export const DAILY_SCHEDULE = [
  { time: '08h00–11h30', label: '1.ª ronda urbana' },
  { time: '12h30', label: 'Fecho preliminar interprovincial' },
  { time: '13h00–16h30', label: '2.ª ronda urbana' },
  { time: '18h00', label: 'Expedição Huambo–Luanda' },
];

export const EXPEDITIONS = [
  { day: 'Segunda-feira', label: 'Expedição regular' },
  { day: 'Quarta-feira', label: 'Expedição regular' },
  { day: 'Sexta-feira', label: 'Expedição regular' },
  { day: 'Seg–Sáb', label: 'Expansão progressiva' },
];

export const ZONES = [
  { name: 'Zona A', detail: 'Centro e bairros próximos (1.500–2.000 Kz)' },
  { name: 'Zona B', detail: 'Bairros intermédios (2.000–2.500 Kz)' },
  { name: 'Zona C', detail: 'Periferia urbana (2.500–3.500 Kz)' },
];

export const FAQS = [
  {
    q: 'Quais são as formas de pagamento aceites?',
    a: 'Aceitamos pagamentos por Multicaixa Express, Transferência Bancária, Numerário no acto da recolha/entrega e Conta Empresarial mensal para clientes com contrato.',
  },
  {
    q: 'Como funciona a prova de entrega e a segurança?',
    a: 'No momento da entrega, o estafeta registra a hora exacta, o nome completo do recebedor e a assinatura ou código de confirmação, enviando a actualização ao remetente.',
  },
  {
    q: 'Posso enviar electrónicos, frágeis ou mercadorias de valor elevado?',
    a: 'Sim, mediante registo de valor declarado e acondicionamento adequado na conferência. Bens proibidos por lei, dinheiro vivo ou cargas não declaradas não são aceites.',
  },
  {
    q: 'Como funciona o Pagamento na Entrega (COD) para lojas online?',
    a: 'Cobramos ao comprador no momento da entrega, deduzimos a tarifa e a comissão DropLink e transferimos o valor líquido ao comerciante na prestação de contas diária.',
  },
];

export const TESTIMONIALS = [
  {
    quote:
      'Antes perdia vendas por não ter como entregar fora do centro. Hoje o DropLink recolhe, entrega e transfere o dinheiro no mesmo dia.',
    name: 'Joana Kapango',
    role: 'Loja de cosméticos · Huambo',
  },
  {
    quote:
      'Os processos chegam a Luanda no dia seguinte e com prova de entrega. Para o escritório, isso mudou a nossa rotina.',
    name: 'Dr. Adão Muteka',
    role: 'Escritório de advogados · Huambo',
  },
  {
    quote:
      'A farmácia depende de entregas rápidas e seguras. O rastreio e a conferência dão-nos tranquilidade todos os dias.',
    name: 'Farmácia Bem-Estar',
    role: 'Cliente empresarial · Huambo',
  },
];

export const EXAMPLE_CODES = ['TCE-2026-0842', 'HBL-2026-0319', 'TCE-2026-0915'];

export const COURIERS = ['Estafeta Rui', 'Estafeta Mateus', 'Transportador Parceiro #02'];

export const PICKUP_SERVICE_OPTIONS = [
  { key: 'huambo_express', label: 'Huambo Express (Urbano)' },
  { key: 'huambo_luanda', label: 'Corredor Huambo ↔ Luanda' },
  { key: 'documento_express', label: 'Documento Express' },
  { key: 'business_delivery', label: 'Logística Empresarial' },
  { key: 'droplink', label: 'DropLink & E-commerce (COD)' },
  { key: 'aereo_nacional', label: 'Envio Aéreo / Nacional' },
];
