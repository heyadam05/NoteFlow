import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';

describe('api client', () => {
  afterEach(() => vi.restoreAllMocks());

  it('returns parsed successful responses and sends credentials', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ value: 42 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    await expect(api<{ value: number }>('/health')).resolves.toEqual({ value: 42 });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('normalizes API errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 'NOPE', message: 'No access.' } }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    await expect(api('/private')).rejects.toMatchObject({
      message: 'No access.',
      status: 403,
      code: 'NOPE',
    });
  });
});
