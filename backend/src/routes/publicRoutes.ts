import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth } from '../middleware/auth';
import { db, save, uid } from '../store';
import { Contact, PaymentMethod, Priority, RouteDefinition, Shipment, WeightKey } from '../types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  activeRoutes,
  quote,
  resolveRouteForService,
  SERVICES,
  serviceKeyFor,
  STATUS_FLOW,
  WEIGHTS,
} from '../utils/tariff';
import { advanceTimeline, buildEmptyTimeline } from '../utils/timeline';
import {
  administrativeData,
  geocodeContact,
  isKnownMunicipality,
  isKnownProvince,
} from '../utils/geo';

const router = Router();

const contactSchema = z.object({
  name: z.string().min(2, 'Indique o nome.'),
  phone: z.string().min(6, 'Indique o telefone.'),
  address: z.string().min(3, 'Indique a morada.'),
  province: z.string().min(2, 'Seleccione a província.'),
  municipality: z.string().min(2, 'Seleccione o município.'),
  neighborhood: z.string().min(2, 'Indique o bairro.'),
  city: z.string().min(2).optional(),
});

const assertKnownLocation = (contact: Contact) => {
  if (!isKnownProvince(contact.province)) {
    throw new AppError('Província inválida. Seleccione uma província de Angola.', 400);
  }
  if (!isKnownMunicipality(contact.province, contact.municipality)) {
    throw new AppError(`Município inválido para a província de ${contact.province}.`, 400);
  }
};

const withResolvedCity = (contact: Contact): Contact => ({
  ...contact,
  city: contact.municipality || contact.city || '',
  province: contact.province?.trim(),
  municipality: contact.municipality?.trim(),
  neighborhood: contact.neighborhood?.trim(),
});

const createShipmentSchema = z.object({
  sender: contactSchema,
  receiver: contactSchema,
  service: z.string().optional(),
  serviceKey: z.string().optional(),
  route: z.string().min(1).optional(),
  weight: z.enum(['small', 'med', 'large', 'heavy']).optional(),
  priority: z.enum(['normal', 'urgent']).optional(),
  paymentMethod: z.enum([
    'Multicaixa Express',
    'Transferência Bancária',
    'Numerário',
    'Conta Empresarial',
  ]),
  codEnabled: z.boolean().optional(),
  codValue: z.coerce.number().nonnegative().optional(),
  declaredValue: z.coerce.number().nonnegative().optional(),
});

const generateCode = () => {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const code = `TCE-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
    if (!db.shipments.some((item) => item.code === code)) return code;
  }
  return `TCE-${year}-${Date.now().toString().slice(-4)}`;
};

const publicRoute = (route: RouteDefinition) => ({
  id: route.id,
  label: route.label,
  short: route.short,
  basePrice: route.basePrice,
  originProvince: route.originProvince,
  destinationProvince: route.destinationProvince,
  weightPrices: route.weightPrices,
  active: route.active,
});

router.get('/config', (_req, res) => {
  const routes = activeRoutes();
  const activeRouteIds = new Set(routes.map((route) => route.id));
  const items = db.items
    .filter((item) => item.active)
    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
    .map((item) => ({
      id: item.id,
      category: item.category,
      title: item.title,
      subtitle: item.subtitle,
      description: item.description,
      price: item.price || '',
      cta: item.cta || '',
      link: item.link || '',
      icon: item.icon || '',
      image: item.image || '',
      route: item.route && activeRouteIds.has(item.route) ? item.route : '',
      order: item.order,
    }));
  res.json({
    settings: db.settings,
    routes: routes.map(publicRoute),
    items,
  });
});

router.get('/geo/administrative', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=86400');
  res.json(administrativeData);
});

router.get('/assistant', (_req, res) => {
  const knowledge = [...db.knowledge]
    .filter((item) => item.active)
    .sort((a, b) => a.order - b.order);
  res.json(knowledge);
});

const quoteSchema = z.object({
  route: z.string().min(1, 'Seleccione uma rota.'),
  weight: z.enum(['small', 'med', 'large', 'heavy']),
  priority: z.enum(['normal', 'urgent']).default('normal'),
  codEnabled: z.boolean().default(false),
  codValue: z.coerce.number().nonnegative().default(0),
});

router.post('/tariffs/quote', (req, res) => {
  const data = quoteSchema.parse(req.body);
  res.json({ quote: quote(data) });
});

router.post(
  '/shipments',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const data = createShipmentSchema.parse(req.body);

    const serviceKey = data.serviceKey || serviceKeyFor(data.service || 'huambo_luanda');
    const service = SERVICES[serviceKey]?.label || data.service || 'Corredor Huambo ↔ Luanda';
    const requestedRoute = data.route
      ? db.routes.find((item) => item.id === data.route && item.active)
      : undefined;
    if (data.route && !requestedRoute) {
      throw new AppError('Rota inválida ou inactiva. Seleccione uma rota disponível.', 400);
    }
    const selectedRoute = requestedRoute || resolveRouteForService(serviceKey);
    if (!selectedRoute) {
      throw new AppError('Não existe nenhuma rota activa configurada.', 400);
    }
    const route = selectedRoute.id;
    const weight: WeightKey = data.weight || 'small';
    const priority: Priority = data.priority || 'normal';
    const codEnabled = Boolean(data.codEnabled);
    const codValue = Math.max(0, Math.round(data.codValue || 0));
    const declaredValue = Math.max(0, Math.round(data.declaredValue || 0));

    const fee = quote({ route, weight, priority, codEnabled, codValue }, selectedRoute);
    const code = generateCode();
    const now = new Date().toISOString();

    const sender = withResolvedCity(data.sender as Contact);
    const receiver = withResolvedCity(data.receiver as Contact);
    assertKnownLocation(sender);
    assertKnownLocation(receiver);

    const routeLabel =
      sender.province !== receiver.province
        ? `${sender.province} → ${receiver.province}`
        : sender.city !== receiver.city
          ? `${sender.city} → ${receiver.city}`
          : selectedRoute.short;

    let originGeo;
    let destinationGeo;
    try {
      [originGeo, destinationGeo] = await Promise.all([
        geocodeContact(sender),
        geocodeContact(receiver),
      ]);
    } catch (err) {
      throw new AppError(
        err instanceof Error
          ? err.message
          : 'Não foi possível localizar as moradas em Angola. Confirme província, município e bairro.',
        422
      );
    }

    const shipment: Shipment = {
      id: uid(),
      code,
      sender,
      receiver,
      serviceKey,
      service,
      route,
      routeLabel,
      weight,
      weightLabel: WEIGHTS[weight].label,
      priority,
      paymentMethod: data.paymentMethod as PaymentMethod,
      codEnabled,
      codValue,
      declaredValue,
      fee,
      statusIndex: 0,
      status: STATUS_FLOW[0],
      originGeo,
      destinationGeo,
      live: {
        lat: originGeo.lat,
        lng: originGeo.lng,
        heading: 0,
        speed: 0,
        at: now,
        source: 'assignment',
        courierName: 'Base Huambo',
      },
      timeline: advanceTimeline(buildEmptyTimeline(), 0),
      ownerId: req.user?.id,
      createdAt: now,
      updatedAt: now,
    };

    db.shipments.unshift(shipment);
    save();

    res.status(201).json({ shipment, code });
  })
);

router.get(
  '/shipments/track/:code',
  asyncHandler(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const shipment = db.shipments.find((item) => item.code.toUpperCase() === code);
    if (!shipment) {
      throw new AppError('Código de encomenda não encontrado. Confirme se está correcto.', 404);
    }
    res.json({ shipment });
  })
);

export default router;
