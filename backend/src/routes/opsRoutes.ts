import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';
import { db, save, uid } from '../store';
import { RouteDefinition, SiteItem, User } from '../types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { normalizePhone } from '../utils/format';
import { advanceTimeline } from '../utils/timeline';
import { STATUS_FLOW } from '../utils/tariff';
import { geocodeContact } from '../utils/geo';

const router = Router();
router.use(authenticate, requireRole('operator', 'admin'));

const adminOnly = requireRole('admin');

const slugifyRoute = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'rota';

const cleanWeightPrices = (
  prices?: { small?: number; med?: number; large?: number }
): RouteDefinition['weightPrices'] => {
  if (!prices) return undefined;
  const cleaned: Partial<Record<'small' | 'med' | 'large', number>> = {};
  (['small', 'med', 'large'] as const).forEach((key) => {
    const value = prices[key];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      cleaned[key] = Math.round(value);
    }
  });
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
};

const routeSchema = z.object({
  label: z.string().trim().min(3, 'Indique o nome da rota.'),
  short: z.string().trim().min(2, 'Indique o nome curto da rota.'),
  basePrice: z.coerce.number().int().min(0, 'Indique um preço base válido.'),
  originProvince: z.string().trim().optional(),
  destinationProvince: z.string().trim().optional(),
  weightPrices: z
    .object({
      small: z.coerce.number().min(0).optional(),
      med: z.coerce.number().min(0).optional(),
      large: z.coerce.number().min(0).optional(),
    })
    .optional(),
  active: z.boolean().optional(),
});

const routeUpdateSchema = routeSchema.partial();

router.get('/routes', (_req, res) => {
  res.json({ routes: db.routes });
});

router.post(
  '/routes',
  asyncHandler(async (req, res) => {
    const data = routeSchema.parse(req.body);
    const baseSlug = slugifyRoute(data.label);
    let id = baseSlug;
    let suffix = 2;
    while (db.routes.some((route) => route.id === id)) {
      id = `${baseSlug}_${suffix}`;
      suffix += 1;
    }
    const now = new Date().toISOString();
    const route: RouteDefinition = {
      id,
      label: data.label.trim(),
      short: data.short.trim(),
      basePrice: Math.round(data.basePrice),
      originProvince: data.originProvince?.trim() || undefined,
      destinationProvince: data.destinationProvince?.trim() || undefined,
      weightPrices: cleanWeightPrices(data.weightPrices),
      active: data.active ?? true,
      createdAt: now,
      updatedAt: now,
    };
    db.routes.push(route);
    save();
    res.status(201).json({ route });
  })
);

router.patch(
  '/routes/:id',
  asyncHandler(async (req, res) => {
    const data = routeUpdateSchema.parse(req.body);
    const route = db.routes.find((item) => item.id === req.params.id);
    if (!route) throw new AppError('Rota não encontrada.', 404);

    if (data.active === false && route.active) {
      const activeCount = db.routes.filter((item) => item.active).length;
      if (activeCount <= 1) {
        throw new AppError('Não é possível desactivar a única rota activa.', 400);
      }
    }

    if (data.label !== undefined) route.label = data.label.trim();
    if (data.short !== undefined) route.short = data.short.trim();
    if (data.basePrice !== undefined) route.basePrice = Math.round(data.basePrice);
    if (data.originProvince !== undefined) route.originProvince = data.originProvince.trim() || undefined;
    if (data.destinationProvince !== undefined) {
      route.destinationProvince = data.destinationProvince.trim() || undefined;
    }
    if (data.weightPrices !== undefined) {
      route.weightPrices = cleanWeightPrices(data.weightPrices);
    }
    if (data.active !== undefined) route.active = data.active;
    route.updatedAt = new Date().toISOString();
    save();
    res.json({ route });
  })
);

router.delete(
  '/routes/:id',
  asyncHandler(async (req, res) => {
    const index = db.routes.findIndex((item) => item.id === req.params.id);
    if (index === -1) throw new AppError('Rota não encontrada.', 404);
    const route = db.routes[index];
    if (db.shipments.some((shipment) => shipment.route === route.id)) {
      throw new AppError(
        'Esta rota já está associada a encomendas. Desactive-a em vez de eliminar.',
        409
      );
    }
    if (route.active && db.routes.filter((item) => item.active).length <= 1) {
      throw new AppError('Não é possível eliminar a única rota activa.', 400);
    }
    db.routes.splice(index, 1);
    save();
    res.json({ ok: true });
  })
);

const siteImageSchema = z
  .string()
  .trim()
  .max(900000, 'A imagem é demasiado grande. Utilize uma imagem mais leve.')
  .refine(
    (value) =>
      value === '' ||
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ||
      /^https?:\/\/\S+$/i.test(value) ||
      /^\/(?!\/)\S*$/.test(value),
    'Imagem inválida. Envie JPG, PNG ou WEBP, ou indique um URL válido.'
  );

const siteItemSchema = z.object({
  category: z.enum(['servico', 'zona', 'geral']),
  title: z.string().trim().min(2, 'Indique o título do item.').max(140),
  subtitle: z.string().trim().max(200).optional(),
  description: z.string().trim().max(2500).optional(),
  price: z.string().trim().max(80).optional(),
  cta: z.string().trim().max(60).optional(),
  link: z.string().trim().max(320).optional(),
  icon: z.string().trim().max(40).optional(),
  image: siteImageSchema.optional(),
  route: z.string().trim().max(80).optional(),
  active: z.boolean().optional(),
  order: z.coerce.number().int().min(0).max(9999).optional(),
});

const siteItemUpdateSchema = siteItemSchema.partial();

const assertItemRoute = (route?: string) => {
  const value = route?.trim();
  if (value && !db.routes.some((item) => item.id === value)) {
    throw new AppError('A rota associada não existe.', 400);
  }
};

router.get('/site-items', adminOnly, (_req, res) => {
  const items = [...db.items].sort(
    (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt)
  );
  res.json({ items });
});

router.post(
  '/site-items',
  adminOnly,
  asyncHandler(async (req, res) => {
    const data = siteItemSchema.parse(req.body);
    assertItemRoute(data.route);
    const baseSlug = `${data.category}_${slugifyRoute(data.title)}`;
    let id = baseSlug;
    let suffix = 2;
    while (db.items.some((item) => item.id === id)) {
      id = `${baseSlug}_${suffix}`;
      suffix += 1;
    }
    const now = new Date().toISOString();
    const item: SiteItem = {
      id,
      category: data.category,
      title: data.title.trim(),
      subtitle: data.subtitle?.trim() || '',
      description: data.description?.trim() || '',
      price: data.price?.trim() || undefined,
      cta: data.cta?.trim() || undefined,
      link: data.link?.trim() || undefined,
      icon: data.icon?.trim() || undefined,
      image: data.image?.trim() || undefined,
      route: data.route?.trim() || undefined,
      active: data.active ?? true,
      order: data.order ?? 0,
      createdAt: now,
      updatedAt: now,
    };
    db.items.push(item);
    save();
    res.status(201).json({ item });
  })
);

router.patch(
  '/site-items/:id',
  adminOnly,
  asyncHandler(async (req, res) => {
    const data = siteItemUpdateSchema.parse(req.body);
    const item = db.items.find((entry) => entry.id === req.params.id);
    if (!item) throw new AppError('Item do site não encontrado.', 404);
    if (data.route !== undefined) assertItemRoute(data.route);

    if (data.category !== undefined) item.category = data.category;
    if (data.title !== undefined) item.title = data.title.trim();
    if (data.subtitle !== undefined) item.subtitle = data.subtitle.trim();
    if (data.description !== undefined) item.description = data.description.trim();
    if (data.price !== undefined) item.price = data.price.trim() || undefined;
    if (data.cta !== undefined) item.cta = data.cta.trim() || undefined;
    if (data.link !== undefined) item.link = data.link.trim() || undefined;
    if (data.icon !== undefined) item.icon = data.icon.trim() || undefined;
    if (data.image !== undefined) item.image = data.image.trim() || undefined;
    if (data.route !== undefined) item.route = data.route.trim() || undefined;
    if (data.active !== undefined) item.active = data.active;
    if (data.order !== undefined) item.order = data.order;
    item.updatedAt = new Date().toISOString();
    save();
    res.json({ item });
  })
);

router.delete(
  '/site-items/:id',
  adminOnly,
  asyncHandler(async (req, res) => {
    const index = db.items.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) throw new AppError('Item do site não encontrado.', 404);
    db.items.splice(index, 1);
    save();
    res.json({ ok: true });
  })
);

const settingsSchema = z.object({
  brandName: z.string().trim().min(1, 'Indique o nome da marca.'),
  legalName: z.string().trim().min(1, 'Indique a designação legal.'),
  tagline: z.string().trim().min(1, 'Indique o slogan.'),
  phone: z.string().trim().min(6, 'Indique o telefone.'),
  whatsapp: z.string().trim().min(6, 'Indique o WhatsApp.'),
  email: z.string().email('Indique um email válido.'),
  website: z.string().trim().min(1, 'Indique o website.'),
  base: z.string().trim().min(1, 'Indique a base.'),
  city: z.string().trim().min(1, 'Indique a cidade.'),
  hours: z.string().trim().min(1, 'Indique o horário.'),
  mapsUrl: z.string().url('Indique um URL de mapa válido.'),
});

router.get('/settings', adminOnly, (_req, res) => {
  res.json({ settings: db.settings });
});

router.put(
  '/settings',
  adminOnly,
  asyncHandler(async (req, res) => {
    const data = settingsSchema.parse(req.body);
    db.settings = { ...db.settings, ...data };
    save();
    res.json({ settings: db.settings });
  })
);

const publicOperator = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  active: user.active,
  createdAt: user.createdAt,
});

router.get('/staff', (_req, res) => {
  res.json({
    staff: db.users
      .filter((user) => user.active && ['agent', 'operator', 'admin'].includes(user.role))
      .map((user) => ({ id: user.id, name: user.name, role: user.role })),
  });
});

router.get('/operators', adminOnly, (_req, res) => {
  const order: Record<string, number> = { admin: 0, operator: 1, agent: 2 };
  const operators = db.users
    .filter((user) => ['admin', 'operator', 'agent'].includes(user.role))
    .sort((a, b) => {
      const byRole = (order[a.role] ?? 9) - (order[b.role] ?? 9);
      return byRole !== 0 ? byRole : a.name.localeCompare(b.name);
    })
    .map(publicOperator);
  res.json({ operators });
});

const createOperatorSchema = z.object({
  name: z.string().trim().min(2, 'Indique o nome do operador.'),
  email: z.string().email('Indique um email válido.'),
  phone: z.string().trim().min(6, 'Indique o telefone.'),
  password: z.string().min(6, 'A palavra-passe deve ter pelo menos 6 caracteres.'),
  role: z.enum(['operator', 'agent']).default('operator'),
});

router.post(
  '/operators',
  adminOnly,
  asyncHandler(async (req, res) => {
    const data = createOperatorSchema.parse(req.body);
    const email = data.email.toLowerCase().trim();
    const phone = normalizePhone(data.phone);
    const existing = db.users.find(
      (user) => user.email.toLowerCase() === email || normalizePhone(user.phone) === phone
    );
    if (existing) {
      throw new AppError('Já existe uma conta com este email ou telefone.', 409);
    }

    const operator: User = {
      id: uid(),
      name: data.name.trim(),
      email,
      phone: data.phone.trim(),
      passwordHash: bcrypt.hashSync(data.password, 10),
      accountType: 'empresa',
      city: 'Huambo',
      province: 'Huambo',
      municipality: 'Huambo',
      neighborhood: 'Sede',
      address: 'Tá Chegar Express — Base Huambo',
      role: data.role,
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(operator);
    save();
    res.status(201).json({ operator: publicOperator(operator) });
  })
);

const updateOperatorSchema = z.object({
  name: z.string().trim().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().trim().min(6).optional(),
  password: z.string().min(6, 'A palavra-passe deve ter pelo menos 6 caracteres.').optional(),
  role: z.enum(['operator', 'agent']).optional(),
  active: z.boolean().optional(),
});

router.patch(
  '/operators/:id',
  adminOnly,
  asyncHandler(async (req, res) => {
    const data = updateOperatorSchema.parse(req.body);
    const operator = db.users.find(
      (user) => user.id === req.params.id && ['operator', 'agent'].includes(user.role)
    );
    if (!operator) throw new AppError('Operador não encontrado.', 404);

    if (data.email) {
      const email = data.email.toLowerCase().trim();
      const duplicate = db.users.find(
        (user) => user.id !== operator.id && user.email.toLowerCase() === email
      );
      if (duplicate) throw new AppError('Já existe uma conta com este email.', 409);
      operator.email = email;
    }
    if (data.phone) {
      const phone = normalizePhone(data.phone);
      const duplicate = db.users.find(
        (user) => user.id !== operator.id && normalizePhone(user.phone) === phone
      );
      if (duplicate) throw new AppError('Já existe uma conta com este telefone.', 409);
      operator.phone = data.phone.trim();
    }
    if (data.name !== undefined) operator.name = data.name.trim();
    if (data.role !== undefined) operator.role = data.role;
    if (data.active !== undefined) operator.active = data.active;
    if (data.password) operator.passwordHash = bcrypt.hashSync(data.password, 10);
    save();
    res.json({ operator: publicOperator(operator) });
  })
);

router.delete(
  '/operators/:id',
  adminOnly,
  asyncHandler(async (req, res) => {
    const index = db.users.findIndex(
      (user) => user.id === req.params.id && ['operator', 'agent'].includes(user.role)
    );
    if (index === -1) throw new AppError('Operador não encontrado.', 404);
    db.users.splice(index, 1);
    save();
    res.json({ ok: true });
  })
);

const findShipment = (code: string) => {
  const shipment = db.shipments.find(
    (item) => item.code.toUpperCase() === code.toUpperCase()
  );
  if (!shipment) throw new AppError('Encomenda não encontrada.', 404);
  return shipment;
};

router.get('/shipments', (_req, res) => {
  res.json({
    shipments: [...db.shipments].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  });
});

const assignSchema = z.object({
  courier: z.string().min(2),
  zone: z.string().optional(),
});

router.patch(
  '/shipments/:code/assign',
  asyncHandler(async (req, res) => {
    const data = assignSchema.parse(req.body);
    const shipment = findShipment(req.params.code);
    shipment.courier = data.courier;
    if (data.zone) shipment.zone = data.zone;
    if (!shipment.originGeo) shipment.originGeo = await geocodeContact(shipment.sender);
    if (!shipment.destinationGeo) {
      shipment.destinationGeo = await geocodeContact(shipment.receiver);
    }
    if (shipment.live?.source !== 'courier') {
      shipment.live = {
        lat: shipment.originGeo.lat,
        lng: shipment.originGeo.lng,
        heading: 0,
        speed: 0,
        at: new Date().toISOString(),
        source: 'assignment',
        courierName: data.courier,
      };
    }
    if (shipment.statusIndex < 6) {
      shipment.statusIndex = 6;
      shipment.status = STATUS_FLOW[6];
      shipment.timeline = advanceTimeline(shipment.timeline, 6);
    }
    shipment.updatedAt = new Date().toISOString();
    save();
    res.json({ shipment });
  })
);

const statusSchema = z.object({
  statusIndex: z.number().int().min(0).max(7),
});

router.patch(
  '/shipments/:code/status',
  asyncHandler(async (req, res) => {
    const data = statusSchema.parse(req.body);
    const shipment = findShipment(req.params.code);
    shipment.statusIndex = data.statusIndex;
    shipment.status = STATUS_FLOW[data.statusIndex];
    shipment.timeline = advanceTimeline(shipment.timeline, data.statusIndex);
    if (data.statusIndex === 7) delete shipment.live;
    if (data.statusIndex === 7 && !shipment.proof) {
      shipment.proof = {
        receiver: shipment.receiver.name,
        code: `#${Math.floor(1000 + Math.random() * 8999)}`,
        at: new Date().toISOString(),
      };
    }
    shipment.updatedAt = new Date().toISOString();
    save();
    res.json({ shipment });
  })
);

router.get('/manifests', (_req, res) => {
  res.json({
    manifests: [...db.manifests].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  });
});

const manifestSchema = z.object({
  route: z.string().min(3),
  shipmentCodes: z.array(z.string()).min(1, 'Seleccione pelo menos uma encomenda.'),
  signedBy: z.string().min(2),
  receivedBy: z.string().min(2),
});

router.post(
  '/manifests',
  asyncHandler(async (req, res) => {
    const data = manifestSchema.parse(req.body);
    let nextNumber = db.manifests.length + 1;
    let code = `MNF-${String(nextNumber).padStart(3, '0')}`;
    while (db.manifests.some((item) => item.code === code)) {
      nextNumber += 1;
      code = `MNF-${String(nextNumber).padStart(3, '0')}`;
    }
    const now = new Date();
    const dispatch = new Date(now);
    dispatch.setHours(18, 0, 0, 0);
    const eta = new Date(now.getTime() + 13 * 60 * 60 * 1000);

    const manifest = {
      id: uid(),
      code,
      route: data.route,
      shipmentCodes: data.shipmentCodes,
      signedBy: data.signedBy,
      receivedBy: data.receivedBy,
      status: 'Em trânsito',
      dispatchAt: dispatch.toISOString(),
      eta: eta.toISOString(),
      createdAt: now.toISOString(),
    };

    db.shipments.forEach((shipment) => {
      if (data.shipmentCodes.includes(shipment.code)) {
        shipment.manifestCode = code;
        if (shipment.statusIndex < 4) {
          shipment.statusIndex = 4;
          shipment.status = STATUS_FLOW[4];
          shipment.timeline = advanceTimeline(shipment.timeline, 4);
        }
        shipment.updatedAt = now.toISOString();
      }
    });

    db.manifests.unshift(manifest);
    save();
    res.status(201).json({ manifest });
  })
);

router.get('/reconciliation', (_req, res) => {
  const shipments = db.shipments;
  const received = shipments.length;
  const delivered = shipments.filter((item) => item.statusIndex === 7).length;
  const inTransit = shipments.filter(
    (item) => item.statusIndex >= 4 && item.statusIndex < 7
  ).length;
  const pending = shipments.filter((item) => item.statusIndex < 4).length;
  const revenue = shipments.reduce((sum, item) => sum + item.fee.total, 0);
  const codReceived = shipments
    .filter((item) => item.codEnabled && item.statusIndex === 7)
    .reduce((sum, item) => sum + item.codValue, 0);
  const codToStores = shipments
    .filter((item) => item.codEnabled && item.statusIndex === 7)
    .reduce((sum, item) => sum + Math.max(0, item.codValue - item.fee.total), 0);

  res.json({
    received,
    delivered,
    inTransit,
    pending,
    returned: 0,
    revenue,
    codReceived,
    codToStores,
    difference: 0,
  });
});

router.get('/incidents', (_req, res) => {
  res.json({
    incidents: [...db.incidents].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  });
});

const incidentSchema = z.object({
  shipmentCode: z.string().min(3),
  type: z.string().min(2),
  description: z.string().min(3),
  declaredValue: z.coerce.number().nonnegative().default(0),
});

router.post(
  '/incidents',
  asyncHandler(async (req, res) => {
    const data = incidentSchema.parse(req.body);
    const incident = {
      id: uid(),
      shipmentCode: data.shipmentCode.toUpperCase(),
      type: data.type,
      description: data.description,
      status: 'aberto' as const,
      declaredValue: data.declaredValue,
      createdAt: new Date().toISOString(),
    };
    db.incidents.unshift(incident);
    save();
    res.status(201).json({ incident });
  })
);

router.patch('/incidents/:id/resolve', (req, res) => {
  const incident = db.incidents.find((item) => item.id === req.params.id);
  if (!incident) throw new AppError('Incidente não encontrado.', 404);
  incident.status = 'resolvido';
  incident.resolvedAt = new Date().toISOString();
  save();
  res.json({ incident });
});

export default router;
