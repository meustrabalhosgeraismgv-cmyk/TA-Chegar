import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { authenticate, signToken, toAuthUser } from '../middleware/auth';
import { db, save, uid } from '../store';
import { AccountType, User } from '../types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { normalizePhone } from '../utils/format';
import { isKnownMunicipality, isKnownProvince } from '../utils/geo';
import { addRegisteredContact, sendWelcomeEmail } from '../services/brevo';

const router = Router();

const photoSchema = z
  .string()
  .max(600000, 'A foto é demasiado grande. Escolha uma imagem mais leve.')
  .refine(
    (value) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value),
    'Foto inválida. Utilize JPG, PNG ou WEBP.'
  );

const registerSchema = z.object({
  name: z.string().min(2, 'Indique o nome.'),
  email: z.string().email('Indique um email válido.'),
  phone: z.string().min(6, 'Indique o telefone/WhatsApp.'),
  password: z.string().min(6, 'A palavra-passe deve ter pelo menos 6 caracteres.'),
  accountType: z.enum(['particular', 'droplink', 'empresa']),
  province: z.string().min(2, 'Seleccione a província.'),
  municipality: z.string().min(2, 'Seleccione o município.'),
  neighborhood: z.string().min(2, 'Indique o bairro.'),
  city: z.string().min(2).optional(),
  address: z.string().min(3, 'Indique a morada.'),
  documentNumber: z.string().max(60).optional(),
  photo: photoSchema.optional(),
  storeName: z.string().optional(),
});

const profileSchema = z.object({
  name: z.string().min(2, 'Indique o nome.'),
  email: z.string().email('Indique um email válido.'),
  phone: z.string().min(6, 'Indique o telefone/WhatsApp.'),
  province: z.string().min(2, 'Seleccione a província.'),
  municipality: z.string().min(2, 'Seleccione o município.'),
  neighborhood: z.string().min(2, 'Indique o bairro.'),
  city: z.string().min(2).optional(),
  address: z.string().min(3, 'Indique a morada.'),
  documentNumber: z.string().max(60).optional(),
  photo: photoSchema.nullable().optional(),
  accountType: z.enum(['particular', 'droplink', 'empresa']).optional(),
  storeName: z.string().optional(),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase().trim();
    const phone = normalizePhone(data.phone);

    if (!isKnownProvince(data.province)) {
      throw new AppError('Província inválida. Seleccione uma província de Angola.', 400);
    }
    if (!isKnownMunicipality(data.province, data.municipality)) {
      throw new AppError(`Município inválido para a província de ${data.province}.`, 400);
    }

    const existing = db.users.find(
      (user) => user.email === email || normalizePhone(user.phone) === phone
    );
    if (existing) {
      throw new AppError('Já existe uma conta com este email ou telefone.', 409);
    }

    const user: User = {
      id: uid(),
      name: data.name.trim(),
      storeName: data.accountType === 'particular' ? undefined : data.storeName?.trim() || data.name.trim(),
      email,
      phone: data.phone.trim(),
      passwordHash: bcrypt.hashSync(data.password, 10),
      accountType: data.accountType as AccountType,
      city: data.municipality,
      province: data.province,
      municipality: data.municipality,
      neighborhood: data.neighborhood.trim(),
      address: data.address.trim(),
      documentNumber: data.documentNumber?.trim() || undefined,
      photo: data.photo || undefined,
      role: 'client',
      active: true,
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    save();

    res.status(201).json({ token: signToken(user), user: toAuthUser(user) });

    if (env.brevoApiKey) {
      void sendWelcomeEmail(user)
        .then((result) => {
          if (result?.messageId) {
            console.log(`[brevo] Email de boas-vindas enviado (messageId=${result.messageId}).`);
          }
        })
        .catch((error) => {
          console.warn('[brevo] Falha ao enviar email de boas-vindas.', error);
        });
      void addRegisteredContact(user).catch((error) => {
        console.warn('[brevo] Falha ao adicionar contacto à lista.', error);
      });
    }
  })
);

const loginSchema = z.object({
  identifier: z.string().min(3, 'Indique o email ou telefone.'),
  password: z.string().min(1, 'Indique a palavra-passe.'),
});

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const identifier = data.identifier.trim();
    const phone = normalizePhone(identifier);

    const user = db.users.find(
      (item) =>
        item.email === identifier.toLowerCase() ||
        normalizePhone(item.phone) === phone
    );

    if (!user || !user.active) {
      throw new AppError('Credenciais inválidas.', 401);
    }

    const matches = bcrypt.compareSync(data.password, user.passwordHash);
    if (!matches) {
      throw new AppError('Credenciais inválidas.', 401);
    }

    res.json({ token: signToken(user), user: toAuthUser(user) });
  })
);

router.put(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = profileSchema.parse(req.body);
    const user = db.users.find((item) => item.id === req.user!.id);
    if (!user) throw new AppError('Conta não encontrada.', 404);

    const email = data.email.toLowerCase().trim();
    const phone = normalizePhone(data.phone);
    const existing = db.users.find(
      (item) =>
        item.id !== user.id && (item.email === email || normalizePhone(item.phone) === phone)
    );
    if (existing) {
      throw new AppError('Já existe uma conta com este email ou telefone.', 409);
    }
    if (!isKnownProvince(data.province)) {
      throw new AppError('Província inválida. Seleccione uma província de Angola.', 400);
    }
    if (!isKnownMunicipality(data.province, data.municipality)) {
      throw new AppError(`Município inválido para a província de ${data.province}.`, 400);
    }

    user.name = data.name.trim();
    user.email = email;
    user.phone = data.phone.trim();
    user.province = data.province;
    user.municipality = data.municipality;
    user.city = data.municipality;
    user.neighborhood = data.neighborhood.trim();
    user.address = data.address.trim();
    user.documentNumber = data.documentNumber?.trim() || undefined;
    if (data.photo !== undefined) user.photo = data.photo || undefined;

    if (user.role === 'client') {
      if (data.accountType) user.accountType = data.accountType as AccountType;
      user.storeName =
        user.accountType === 'particular'
          ? undefined
          : data.storeName?.trim() || user.name;
    }

    save();
    res.json({ user: toAuthUser(user) });
  })
);

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Indique a palavra-passe actual.'),
  newPassword: z.string().min(6, 'A nova palavra-passe deve ter pelo menos 6 caracteres.'),
});

router.put(
  '/password',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = changePasswordSchema.parse(req.body);
    const user = db.users.find((item) => item.id === req.user!.id);
    if (!user) throw new AppError('Conta não encontrada.', 404);

    const matches = bcrypt.compareSync(data.currentPassword, user.passwordHash);
    if (!matches) {
      throw new AppError('A palavra-passe actual não está correcta.', 400);
    }

    user.passwordHash = bcrypt.hashSync(data.newPassword, 10);
    save();
    res.json({ ok: true });
  })
);

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
