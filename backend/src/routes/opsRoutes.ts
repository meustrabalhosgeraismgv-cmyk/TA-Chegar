import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';
import { db, save, uid } from '../store';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { advanceTimeline } from '../utils/timeline';
import { STATUS_FLOW } from '../utils/tariff';
import { geocodeContact } from '../utils/geo';

const router = Router();
router.use(authenticate, requireRole('agent', 'admin'));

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
    const nextNumber = db.manifests.length + 49;
    const code = `MNF-${String(nextNumber).padStart(3, '0')}`;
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
