import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { buildDatabaseUrl } from '../api/database-url.js';

const prisma = new PrismaClient({
  datasources: { db: { url: buildDatabaseUrl(false) } },
});
const document = (text: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

async function main() {
  const passwordHash = await bcrypt.hash('Demo1234!', 12);
  const user = await prisma.user.upsert({
    where: { email: 'demo@noteflow.app' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@noteflow.app',
      passwordHash,
      settings: { create: {} },
    },
  });
  const programming = await prisma.category.upsert({
    where: { userId_name: { userId: user.id, name: 'Programming' } },
    update: {},
    create: { userId: user.id, name: 'Programming', color: '#8b5cf6' },
  });
  const react = await prisma.tag.upsert({
    where: { userId_name: { userId: user.id, name: 'react' } },
    update: {},
    create: { userId: user.id, name: 'react' },
  });
  if (
    !(await prisma.note.findFirst({ where: { userId: user.id, title: 'Welcome to NoteFlow' } }))
  ) {
    await prisma.note.create({
      data: {
        userId: user.id,
        categoryId: programming.id,
        title: 'Welcome to NoteFlow',
        plainText: 'Create, organize and find your ideas in one calm workspace.',
        content: document('Create, organize and find your ideas in one calm workspace.'),
        isPinned: true,
        tags: { create: { tagId: react.id } },
      },
    });
  }
}

main()
  .then(() => console.log('Seeded demo@noteflow.app / Demo1234!'))
  .finally(() => prisma.$disconnect());
