import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth';
import { db, save, uid } from '../store';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { isKnownMunicipality, isKnownProvince } from '../utils/geo';

const router = Router();
router.use(authenticate);

const userShipments = (userId: string) =>
  db.shipments
    .filter((item) => item.ownerId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

router.get('/shipments', (req, res) => {
  res.json({ shipments: userShipments(req.user!.id) });
});

router.get('/wallet', (req, res) => {
  const shipments = userShipments(req.user!.id);
  const delivered = shipments.filter((item) => item.statusIndex === 7);
  const codDelivered = delivered.filter((item) => item.codEnabled);

  const codGross = codDelivered.reduce((sum, item) => sum + item.codValue, 0);
  const fees = codDelivered.reduce((sum, item) => sum + item.fee.total, 0);
  const net = Math.max(0, codGross - fees);

  const inTransitCount = shipments.filter(
    (item) => item.statusIndex >= 4 && item.statusIndex < 7
  ).length;
  const b2bOpen = shipments
    .filter((item) => item.paymentMethod === 'Conta Empresarial' && item.statusIndex < 7)
    .reduce((sum, item) => sum + item.fee.total, 0);

  res.json({
    codGross,
    fees,
    net,
    deliveredCount: delivered.length,
    inTransitCount,
    monthDelivered: delivered.length,
    b2bOpen,
    nextSettlement: net,
  });
});

router.get('/addresses', (req, res) => {
  res.json({
    addresses: db.addresses.filter((item) => item.userId === req.user!.id),
  });
});

const addressSchema = z.object({
  label: z.string().min(2),
  line1: z.string().min(3),
  province: z.string().min(2, 'Seleccione a província.'),
  municipality: z.string().min(2, 'Seleccione o município.'),
  neighborhood: z.string().min(2, 'Indique o bairro.'),
  city: z.string().min(2).optional(),
  contactName: z.string().min(2),
  phone: z.string().min(6),
});

router.post(
  '/addresses',
  asyncHandler(async (req, res) => {
    const data = addressSchema.parse(req.body);
    if (!isKnownProvince(data.province)) {
      throw new AppError('Província inválida. Seleccione uma província de Angola.', 400);
    }
    if (!isKnownMunicipality(data.province, data.municipality)) {
      throw new AppError(`Município inválido para a província de ${data.province}.`, 400);
    }
    const address = {
      id: uid(),
      userId: req.user!.id,
      ...data,
      city: data.municipality,
      neighborhood: data.neighborhood.trim(),
    };
    db.addresses.push(address);
    save();
    res.status(201).json({ address });
  })
);

router.delete('/addresses/:id', (req, res) => {
  const index = db.addresses.findIndex(
    (item) => item.id === req.params.id && item.userId === req.user!.id
  );
  if (index === -1) throw new AppError('Morada não encontrada.', 404);
  db.addresses.splice(index, 1);
  save();
  res.json({ ok: true });
});

export default router;
