import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { Prisma, PrismaClient } from '@prisma/client';
import { buildDatabaseUrl } from './database-url.js';

export const prisma = new PrismaClient({
  datasources: { db: { url: buildDatabaseUrl(process.env.NODE_ENV === 'test') } },
});
export const SESSION_COOKIE = 'noteflow_session';
export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      userId: string;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined;
    if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.');
    const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!session || session.expiresAt <= new Date()) {
      throw new ApiError(401, 'SESSION_EXPIRED', 'Your session has expired.');
    }
    req.userId = session.userId;
    next();
  } catch (error) {
    next(error);
  }
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  void _next;
  if (error instanceof ApiError) {
    res.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details },
    });
    return;
  }
  if (
    typeof error === 'object' &&
    error &&
    'code' in error &&
    (error as { code: string }).code === 'P2002'
  ) {
    res.status(409).json({ error: { code: 'CONFLICT', message: 'That value already exists.' } });
    return;
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message:
          'Database connection failed. Check DATABASE_URL, DATABASE_USERNAME, DATABASE_PASSWORD and run the migrations.',
      },
    });
    return;
  }
  console.error(error);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } });
}
