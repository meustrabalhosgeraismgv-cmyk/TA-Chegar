import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';
import { db, save, uid } from '../store';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { advanceTimeline, setNote } from '../utils/timeline';
import { STATUS_FLOW } from '../utils/tariff';

const router = Router();
router.use(authenticate, requireRole('agent', 'operator', 'admin'));

const checklistItems = [
  'Mota & Combustível',
  'Capacete & Colete',
  'Caixa de Carga',
  'Dados Móveis',
];

const findShipment = (code: string) => {
  const shipment = db.shipments.find(
    (item) => item.code.toUpperCase() === code.toUpperCase()
  );
  if (!shipment) throw new AppError('Encomenda não encontrada.', 404);
  return shipment;
};

router.get('/shipments', (req, res) => {
  const active = db.shipments
    .filter((item) => item.statusIndex >= 4 && item.statusIndex < 7)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const mine = active.filter(
    (item) => !item.courier || item.courier.toLowerCase().includes(req.user!.name.toLowerCase())
  );
  res.json({ shipments: mine.length ? mine : active });
});

router.get('/checklist', (req, res) => {
  const stored = db.checklists.find((item) => item.userId === req.user!.id);
  res.json({
    checklist: stored || {
      userId: req.user!.id,
      items: checklistItems.map((label) => ({ label, done: false })),
      at: new Date().toISOString(),
    },
  });
});

const checklistSchema = z.object({
  items: z.array(z.object({ label: z.string(), done: z.boolean() })),
});

router.post('/checklist', (req, res) => {
  const data = checklistSchema.parse(req.body);
  const existing = db.checklists.find((item) => item.userId === req.user!.id);
  if (existing) {
    existing.items = data.items;
    existing.at = new Date().toISOString();
  } else {
    db.checklists.push({
      userId: req.user!.id,
      items: data.items,
      at: new Date().toISOString(),
    });
  }
  save();
  res.json({ ok: true });
});

const podSchema = z.object({
  receiver: z.string().min(2, 'Indique o nome do recebedor.'),
  code: z.string().min(1, 'Indique o código de confirmação.'),
});

router.post(
  '/shipments/:code/pod',
  asyncHandler(async (req, res) => {
    const data = podSchema.parse(req.body);
    const shipment = findShipment(req.params.code);
    const at = new Date().toISOString();

    shipment.proof = {
      receiver: data.receiver.trim(),
      code: data.code.trim(),
      at,
    };
    shipment.statusIndex = 7;
    shipment.status = STATUS_FLOW[7];
    shipment.timeline = advanceTimeline(shipment.timeline, 7);
    delete shipment.live;
    shipment.updatedAt = at;
    save();

    res.json({ shipment });
  })
);

const failedSchema = z.object({
  reason: z.string().min(3, 'Indique o motivo da tentativa sem sucesso.'),
});

router.post(
  '/shipments/:code/failed',
  asyncHandler(async (req, res) => {
    const data = failedSchema.parse(req.body);
    const shipment = findShipment(req.params.code);
    const at = new Date().toISOString();

    shipment.timeline = setNote(
      shipment.timeline,
      shipment.statusIndex,
      `Tentativa sem sucesso: ${data.reason}`
    );
    shipment.updatedAt = at;

    const incident = {
      id: uid(),
      shipmentCode: shipment.code,
      type: 'Tentativa sem sucesso',
      description: data.reason,
      status: 'aberto' as const,
      declaredValue: shipment.declaredValue,
      createdAt: at,
    };
    db.incidents.unshift(incident);
    save();

    res.json({ shipment, incident });
  })
);

const locationSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  heading: z.coerce.number().min(0).max(360).optional(),
  speed: z.coerce.number().min(0).max(200).optional(),
  accuracy: z.coerce.number().min(0).optional(),
});

router.post(
  '/shipments/:code/location',
  asyncHandler(async (req, res) => {
    const data = locationSchema.parse(req.body);
    const shipment = findShipment(req.params.code);
    const userName = req.user!.name.toLowerCase();

    if (
      shipment.courier &&
      req.user!.role !== 'admin' &&
      !shipment.courier.toLowerCase().includes(userName)
    ) {
      throw new AppError('Esta encomenda está atribuída a outro estafeta.', 403);
    }
    if (shipment.statusIndex >= 7) {
      throw new AppError('A encomenda já foi entregue.', 409);
    }

    const at = new Date().toISOString();
    shipment.live = {
      lat: Number(data.lat.toFixed(6)),
      lng: Number(data.lng.toFixed(6)),
      heading: data.heading,
      speed: data.speed,
      accuracy: data.accuracy,
      at,
      source: 'courier',
      courierName: shipment.courier || req.user!.name,
    };
    shipment.updatedAt = at;
    save();

    res.json({ live: shipment.live });
  })
);

export default router;
