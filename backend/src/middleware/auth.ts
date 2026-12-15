import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { db } from '../store';
import { Role, User } from '../types';
import { AppError } from '../utils/AppError';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  accountType: string;
  city: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  storeName?: string;
  address?: string;
  documentNumber?: string;
  photo?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface TokenPayload {
  sub: string;
  role: Role;
}

const toAuthUser = (user: User): AuthUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  accountType: user.accountType,
  city: user.city,
  province: user.province,
  municipality: user.municipality,
  neighborhood: user.neighborhood,
  storeName: user.storeName,
  address: user.address,
  documentNumber: user.documentNumber,
  photo: user.photo,
});

export const signToken = (user: User) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });

const resolveUser = (req: Request) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
    const user = db.users.find((item) => item.id === payload.sub && item.active);
    return user ? toAuthUser(user) : null;
  } catch {
    return null;
  }
};

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const user = resolveUser(req);
  if (!user) {
    return next(new AppError('Sessão inválida ou expirada. Inicie sessão novamente.', 401));
  }
  req.user = user;
  next();
};

export const optionalAuth = (req: Request, _res: Response, next: NextFunction) => {
  const user = resolveUser(req);
  if (user) req.user = user;
  next();
};

export const requireRole = (...roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Sessão inválida. Inicie sessão novamente.', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Não tem permissões para esta acção.', 403));
    }
    next();
  };
};

export { toAuthUser };
