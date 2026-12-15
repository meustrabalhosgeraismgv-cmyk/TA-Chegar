import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export const notFound = (_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError('Rota não encontrada.', 404));
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: error.issues[0]?.message || 'Dados inválidos.',
      issues: error.issues,
    });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ message: error.message });
  }

  console.error('[api] Erro não tratado:', error);
  return res.status(500).json({ message: 'Ocorreu um erro inesperado. Tente novamente.' });
};
