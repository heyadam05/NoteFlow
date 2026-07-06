import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const enabled = Boolean(process.env.TEST_DATABASE_URL);
const suite = enabled ? describe : describe.skip;

suite('NoteFlow API integration', () => {
  let app: Express;
  let prisma: import('@prisma/client').PrismaClient;
  let agent: ReturnType<typeof request.agent>;
  const email = `test-${Date.now()}@noteflow.local`;

  beforeAll(async () => {
    const appModule = await import('./app.js');
    const libModule = await import('./lib.js');
    app = appModule.createApp();
    prisma = libModule.prisma;
    agent = request.agent(app);
  });

  afterAll(async () => {
    if (!enabled) return;
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it('registers, authenticates and completes the note trash lifecycle', async () => {
    const registration = await agent
      .post('/api/auth/register')
      .send({ name: 'API Test', email, password: 'StrongPass123!' })
      .expect(201);
    expect(registration.body.user.email).toBe(email);
    await agent.get('/api/auth/me').expect(200);

    const categories = await agent.get('/api/categories').expect(200);
    const created = await agent
      .post('/api/notes')
      .send({
        title: 'Integration note',
        content: { type: 'doc', content: [] },
        plainText: 'Lifecycle',
        categoryId: categories.body.categories[0].id,
        tagIds: [],
      })
      .expect(201);
    const id = created.body.note.id;
    await agent.patch(`/api/notes/${id}/pin`).expect(200);
    await agent.delete(`/api/notes/${id}`).expect(204);
    const trash = await agent.get('/api/notes?scope=trash').expect(200);
    expect(trash.body.notes).toHaveLength(1);
    await agent.post(`/api/notes/${id}/restore`).expect(200);
    await agent.delete(`/api/notes/${id}?permanent=true`).expect(204);
  });
});
