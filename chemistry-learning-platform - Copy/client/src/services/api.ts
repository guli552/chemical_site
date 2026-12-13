export class ApiError extends Error {
  constructor(public status: number, public code: string, public fields?: Record<string, string>) { super(code); }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch('/api' + url, {
      method, credentials: 'include',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? (isForm ? (body as FormData) : JSON.stringify(body)) : undefined,
    });
  } catch { throw new ApiError(0, 'network'); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error || 'server_error', data?.fields);
  return data as T;
}

export const api = {
  get: <T,>(u: string) => request<T>('GET', u),
  post: <T,>(u: string, b?: unknown) => request<T>('POST', u, b ?? {}),
  put: <T,>(u: string, b?: unknown) => request<T>('PUT', u, b ?? {}),
  patch: <T,>(u: string, b?: unknown) => request<T>('PATCH', u, b ?? {}),
  del: <T,>(u: string) => request<T>('DELETE', u),
  upload: <T,>(u: string, f: FormData) => request<T>('POST', u, f),
};
