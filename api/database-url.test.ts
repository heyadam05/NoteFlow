import { afterEach, describe, expect, it } from 'vitest';
import { buildDatabaseUrl } from './database-url.js';

const original = { ...process.env };

afterEach(() => {
  process.env = { ...original };
});

describe('buildDatabaseUrl', () => {
  it('converts JDBC-style variables into a Prisma PostgreSQL URL', () => {
    process.env.DATABASE_URL = 'jdbc:postgresql://localhost:5432/noteflow';
    process.env.DATABASE_USERNAME = 'note user';
    process.env.DATABASE_PASSWORD = 'p@ss/word';

    expect(buildDatabaseUrl()).toBe(
      'postgresql://note%20user:p%40ss%2Fword@localhost:5432/noteflow?schema=public',
    );
  });

  it('uses isolated test variables when requested', () => {
    process.env.TEST_DATABASE_URL = 'jdbc:postgresql://localhost:5432/noteflow_test';
    process.env.TEST_DATABASE_USERNAME = 'tester';
    process.env.TEST_DATABASE_PASSWORD = 'secret';

    expect(buildDatabaseUrl(true)).toContain('tester:secret@localhost:5432/noteflow_test');
  });
});
