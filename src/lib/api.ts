import type { ApiErrorShape } from '../shared/types';

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (response.status === 204) return undefined as T;
  const body = (await response.json()) as T | ApiErrorShape;
  if (!response.ok) {
    const error = (body as ApiErrorShape).error;
    throw new ApiClientError(error?.message || 'Request failed.', response.status, error?.code);
  }
  return body as T;
}

export const json = (value: unknown): RequestInit => ({ body: JSON.stringify(value) });
