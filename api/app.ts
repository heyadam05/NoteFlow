import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { z } from 'zod';
import type { InputJsonValue } from '@prisma/client/runtime/library';
import { ApiError, errorHandler, hashToken, prisma, requireAuth, SESSION_COOKIE } from './lib.js';

const authSchema = z.object({
  email: z
    .string()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(100),
});
const registerSchema = authSchema.extend({ name: z.string().trim().min(2).max(60) });
const entitySchema = z.object({
  name: z.string().trim().min(1).max(40),
  color: z
    .string()
    .regex(/^#[\da-f]{6}$/i)
    .optional(),
});
const noteSchema = z.object({
  title: z.string().trim().min(1).max(160),
  content: z.record(z.string(), z.unknown()),
  plainText: z.string().max(100_000).default(''),
  categoryId: z.string().uuid().nullable().optional(),
  tagIds: z.array(z.string().uuid()).max(20).default([]),
  isPinned: z.boolean().optional(),
});
const settingsSchema = z.object({
  theme: z.enum(['dark', 'light']).optional(),
  accentColor: z
    .string()
    .regex(/^#[\da-f]{6}$/i)
    .optional(),
  autoSave: z.boolean().optional(),
  confirmBeforeDelete: z.boolean().optional(),
});

const parse = <T>(schema: z.ZodType<T>, body: unknown): T => {
  const result = schema.safeParse(body);
  if (!result.success)
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Please check the entered values.',
      result.error.flatten(),
    );
  return result.data;
};

const userView = { id: true, name: true, email: true } as const;
const noteInclude = { category: true, tags: { include: { tag: true } } } as const;

async function createSession(userId: string, res: express.Response) {
  const token = crypto.randomBytes(32).toString('base64url');
  const days = Number(process.env.SESSION_DAYS || 30);
  const expiresAt = new Date(Date.now() + days * 86_400_000);
  await prisma.session.create({ data: { tokenHash: hashToken(token), expiresAt, userId } });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    expires: expiresAt,
    path: '/',
  });
}

export function createApp() {
  const app = express();
  app.use(
    cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.post('/api/auth/register', async (req, res, next) => {
    try {
      const data = parse(registerSchema, req.body);
      const user = await prisma.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash: await bcrypt.hash(data.password, 12),
          settings: { create: {} },
          categories: {
            create: [
              { name: 'Programming', color: '#8b5cf6' },
              { name: 'Personal', color: '#22c55e' },
              { name: 'Ideas', color: '#f59e0b' },
            ],
          },
        },
        select: userView,
      });
      await createSession(user.id, res);
      res.status(201).json({ user });
    } catch (error) {
      next(error);
    }
  });
  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const data = parse(authSchema, req.body);
      const found = await prisma.user.findUnique({ where: { email: data.email } });
      if (!found || !(await bcrypt.compare(data.password, found.passwordHash))) {
        throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
      }
      await createSession(found.id, res);
      res.json({ user: { id: found.id, name: found.name, email: found.email } });
    } catch (error) {
      next(error);
    }
  });
  app.post('/api/auth/logout', requireAuth, async (req, res, next) => {
    try {
      const token = req.cookies[SESSION_COOKIE] as string;
      await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
      res.clearCookie(SESSION_COOKIE, { path: '/' });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });
  app.get('/api/auth/me', requireAuth, async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.userId }, select: userView });
      res.json({ user });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/notes', requireAuth, async (req, res, next) => {
    try {
      const scope = String(req.query.scope || 'all');
      const search = String(req.query.search || '').trim();
      const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
      const tagId = req.query.tagId ? String(req.query.tagId) : undefined;
      const notes = await prisma.note.findMany({
        where: {
          userId: req.userId,
          deletedAt: scope === 'trash' ? { not: null } : null,
          ...(scope === 'pinned' ? { isPinned: true } : {}),
          ...(categoryId ? { categoryId } : {}),
          ...(tagId ? { tags: { some: { tagId } } } : {}),
          ...(search
            ? {
                OR: [
                  { title: { contains: search, mode: 'insensitive' } },
                  { plainText: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        include: noteInclude,
        orderBy:
          scope === 'recent'
            ? { updatedAt: 'desc' }
            : [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
        ...(scope === 'recent' ? { take: 12 } : {}),
      });
      res.json({ notes });
    } catch (error) {
      next(error);
    }
  });
  app.get('/api/notes/:id', requireAuth, async (req, res, next) => {
    try {
      const note = await prisma.note.findFirst({
        where: { id: String(req.params.id), userId: req.userId },
        include: noteInclude,
      });
      if (!note) throw new ApiError(404, 'NOT_FOUND', 'Note not found.');
      res.json({ note });
    } catch (error) {
      next(error);
    }
  });
  app.post('/api/notes', requireAuth, async (req, res, next) => {
    try {
      const data = parse(noteSchema, req.body);
      if (
        data.categoryId &&
        !(await prisma.category.findFirst({ where: { id: data.categoryId, userId: req.userId } }))
      )
        throw new ApiError(400, 'INVALID_CATEGORY', 'Category not found.');
      const ownedTags = await prisma.tag.findMany({
        where: { id: { in: data.tagIds }, userId: req.userId },
      });
      if (ownedTags.length !== data.tagIds.length)
        throw new ApiError(400, 'INVALID_TAG', 'Tag not found.');
      const note = await prisma.note.create({
        data: {
          title: data.title,
          content: data.content as InputJsonValue,
          plainText: data.plainText,
          isPinned: data.isPinned,
          userId: req.userId,
          categoryId: data.categoryId,
          tags: { create: data.tagIds.map((tagId) => ({ tagId })) },
        },
        include: noteInclude,
      });
      res.status(201).json({ note });
    } catch (error) {
      next(error);
    }
  });
  app.put('/api/notes/:id', requireAuth, async (req, res, next) => {
    try {
      const data = parse(noteSchema, req.body);
      const owned = await prisma.note.findFirst({
        where: { id: String(req.params.id), userId: req.userId, deletedAt: null },
      });
      if (!owned) throw new ApiError(404, 'NOT_FOUND', 'Note not found.');
      if (
        data.categoryId &&
        !(await prisma.category.findFirst({ where: { id: data.categoryId, userId: req.userId } }))
      )
        throw new ApiError(400, 'INVALID_CATEGORY', 'Category not found.');
      const ownedTags = await prisma.tag.findMany({
        where: { id: { in: data.tagIds }, userId: req.userId },
      });
      if (ownedTags.length !== data.tagIds.length)
        throw new ApiError(400, 'INVALID_TAG', 'Tag not found.');
      const note = await prisma.note.update({
        where: { id: owned.id },
        data: {
          title: data.title,
          content: data.content as InputJsonValue,
          plainText: data.plainText,
          categoryId: data.categoryId,
          isPinned: data.isPinned,
          tags: { deleteMany: {}, create: data.tagIds.map((tagId) => ({ tagId })) },
        },
        include: noteInclude,
      });
      res.json({ note });
    } catch (error) {
      next(error);
    }
  });
  app.patch('/api/notes/:id/pin', requireAuth, async (req, res, next) => {
    try {
      const owned = await prisma.note.findFirst({
        where: { id: String(req.params.id), userId: req.userId, deletedAt: null },
      });
      if (!owned) throw new ApiError(404, 'NOT_FOUND', 'Note not found.');
      const note = await prisma.note.update({
        where: { id: owned.id },
        data: { isPinned: !owned.isPinned },
        include: noteInclude,
      });
      res.json({ note });
    } catch (error) {
      next(error);
    }
  });
  app.delete('/api/notes/:id', requireAuth, async (req, res, next) => {
    try {
      const owned = await prisma.note.findFirst({
        where: { id: String(req.params.id), userId: req.userId },
      });
      if (!owned) throw new ApiError(404, 'NOT_FOUND', 'Note not found.');
      if (req.query.permanent === 'true') await prisma.note.delete({ where: { id: owned.id } });
      else
        await prisma.note.update({
          where: { id: owned.id },
          data: { deletedAt: new Date(), isPinned: false },
        });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });
  app.post('/api/notes/:id/restore', requireAuth, async (req, res, next) => {
    try {
      const owned = await prisma.note.findFirst({
        where: { id: String(req.params.id), userId: req.userId, deletedAt: { not: null } },
      });
      if (!owned) throw new ApiError(404, 'NOT_FOUND', 'Note not found.');
      const note = await prisma.note.update({
        where: { id: owned.id },
        data: { deletedAt: null },
        include: noteInclude,
      });
      res.json({ note });
    } catch (error) {
      next(error);
    }
  });
  app.delete('/api/trash', requireAuth, async (req, res, next) => {
    try {
      const result = await prisma.note.deleteMany({
        where: { userId: req.userId, deletedAt: { not: null } },
      });
      res.json({ deleted: result.count });
    } catch (error) {
      next(error);
    }
  });

  const entities = [
    { path: 'categories', model: prisma.category },
    { path: 'tags', model: prisma.tag },
  ] as const;
  /* The generated Prisma delegates have incompatible overload unions; each call is still
     constrained by the two delegates above and validated before it reaches Prisma. */
  /* eslint-disable @typescript-eslint/no-explicit-any */
  for (const entity of entities) {
    app.get(`/api/${entity.path}`, requireAuth, async (req, res, next) => {
      try {
        const rows = await (entity.model as any).findMany({
          where: { userId: req.userId },
          include: { _count: { select: { notes: true } } },
          orderBy: { name: 'asc' },
        });
        res.json({ [entity.path]: rows });
      } catch (error) {
        next(error);
      }
    });
    app.post(`/api/${entity.path}`, requireAuth, async (req, res, next) => {
      try {
        const data = parse(entitySchema, req.body);
        const row = await (entity.model as any).create({
          data: {
            name: data.name,
            ...(entity.path === 'categories' ? { color: data.color } : {}),
            userId: req.userId,
          },
        });
        res.status(201).json({ [entity.path.slice(0, -1)]: row });
      } catch (error) {
        next(error);
      }
    });
    app.put(`/api/${entity.path}/:id`, requireAuth, async (req, res, next) => {
      try {
        const data = parse(entitySchema, req.body);
        const owned = await (entity.model as any).findFirst({
          where: { id: String(req.params.id), userId: req.userId },
        });
        if (!owned) throw new ApiError(404, 'NOT_FOUND', 'Item not found.');
        const row = await (entity.model as any).update({
          where: { id: owned.id },
          data: { name: data.name, ...(entity.path === 'categories' ? { color: data.color } : {}) },
        });
        res.json({ [entity.path.slice(0, -1)]: row });
      } catch (error) {
        next(error);
      }
    });
    app.delete(`/api/${entity.path}/:id`, requireAuth, async (req, res, next) => {
      try {
        const owned = await (entity.model as any).findFirst({
          where: { id: String(req.params.id), userId: req.userId },
        });
        if (!owned) throw new ApiError(404, 'NOT_FOUND', 'Item not found.');
        await (entity.model as any).delete({ where: { id: owned.id } });
        res.status(204).end();
      } catch (error) {
        next(error);
      }
    });
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  app.get('/api/settings', requireAuth, async (req, res, next) => {
    try {
      const settings = await prisma.userSettings.upsert({
        where: { userId: req.userId },
        update: {},
        create: { userId: req.userId },
      });
      res.json({ settings });
    } catch (error) {
      next(error);
    }
  });
  app.patch('/api/settings', requireAuth, async (req, res, next) => {
    try {
      const data = parse(settingsSchema, req.body);
      const settings = await prisma.userSettings.upsert({
        where: { userId: req.userId },
        update: data,
        create: { userId: req.userId, ...data },
      });
      res.json({ settings });
    } catch (error) {
      next(error);
    }
  });

  app.use((_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'Endpoint not found.')));
  app.use(errorHandler);
  return app;
}
