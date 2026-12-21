export const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:8001/api/v1';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Options = {
  headers?: Record<string, string>;
  timeoutMs?: number;
};

async function request<T>(
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: unknown,
  opts: Options = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), opts.timeoutMs ?? 20000);

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...opts.headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!res.ok) throw new ApiError(res.status, `Request failed: ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export const apiGet = <T>(path: string, opts?: Options) =>
  request<T>('GET', path, undefined, opts);

export const apiPost = <T, B>(path: string, body: B, opts?: Options) =>
  request<T>('POST', path, body, opts);

export const apiPut = <T, B>(path: string, body: B, opts?: Options) =>
  request<T>('PUT', path, body, opts);