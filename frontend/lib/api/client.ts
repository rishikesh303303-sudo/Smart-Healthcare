const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiPost<TResponse, TBody>(
  path: string,
  body: TBody,
  timeoutMs = 20000,
): Promise<TResponse> {
  const url = `${BASE_URL}${path}`;
  console.log('[api] POST', url, body);

  const controller = new AbortController();
  const timer = window.setTimeout(() => {
    console.warn('[api] timeout, aborting', url);
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    console.log('[api] status', res.status, url);

    if (!res.ok) {
      const text = await res.text();
      console.error('[api] error body', text);
      throw new ApiError(res.status, `Request failed: ${res.status}`);
    }

    const json = (await res.json()) as TResponse;
    console.log('[api] response', json);
    return json;
  } catch (err) {
    console.error('[api] fetch failed', err);
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function apiGet<TResponse>(path: string): Promise<TResponse> {
  const url = `${BASE_URL}${path}`;
  console.log('[api] GET', url);

  const res = await fetch(url);
  console.log('[api] status', res.status, url);

  if (!res.ok) throw new ApiError(res.status, `Request failed: ${res.status}`);
  return (await res.json()) as TResponse;
}