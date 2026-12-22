import { API_BASE_URL } from './config';
import { fireSessionExpired } from './sessionBus';

const TOKEN_KEY = 'ks_token';

export const setStoredToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {  }
};

export const clearStoredToken = () => setStoredToken(null);

export const REQUEST_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(kind, message, status, detail) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.detail = detail;
  }
}

export const isApiError = (err) => err instanceof ApiError;

const buildUrl = (path, query) => {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  if (!query) return url;
  const qs = new URLSearchParams(
    Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')
  ).toString();
  return qs ? `${url}?${qs}` : url;
};

const kindForStatus = (status) => {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 422) return 'validation';
  return 'server';
};

const withTimeout = (signal) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  if (signal) signal.addEventListener('abort', () => controller.abort());
  return { signal: controller.signal, cancel: () => clearTimeout(timer) };
};

export const toApiError = (err) => {
  if (isApiError(err)) return err;
  if (err?.name === 'AbortError')
    return new ApiError('network', 'Request timed out.', undefined, null);
  return new ApiError('network', err?.message || 'Network request failed.', undefined, null);
};

const request = async (method, path, { body, query, raw = false, signal } = {}) => {
  const t = withTimeout(signal);
  try {
    const res = await fetch(buildUrl(path, query), {
      method,
      headers: (() => {
        const h = {};
        if (body !== undefined) h['Content-Type'] = 'application/json';
        try {
          const token = localStorage.getItem(TOKEN_KEY);
          if (token) h['Authorization'] = `Bearer ${token}`;
        } catch {  }
        return Object.keys(h).length ? h : undefined;
      })(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: t.signal,
      cache: 'no-store',
    });

    if (raw) return res;

    const contentType = res.headers?.get?.('content-type') || '';
    const parsed = contentType.includes('application/json')
      ? await res.json().catch(() => null)
      : null;

    if (!res.ok) {
      const kind = kindForStatus(res.status);
      const message = parsed?.detail || parsed?.message || `HTTP ${res.status}`;
      const err = new ApiError(kind, message, res.status, parsed);

      if (res.status === 401) {
        try {
          const sentToken = localStorage.getItem(TOKEN_KEY);
          if (sentToken) fireSessionExpired();
        } catch {  }
      }

      throw err;
    }
    return parsed;
  } catch (err) {
    throw toApiError(err);
  } finally {
    t.cancel();
  }
};

export const api = {
  get:    (path, opts)       => request('GET',    path, opts),
  post:   (path, body, opts) => request('POST',   path, { ...opts, body }),
  put:    (path, body, opts) => request('PUT',    path, { ...opts, body }),
  patch:  (path, body, opts) => request('PATCH',  path, { ...opts, body }),
  delete: (path, opts)       => request('DELETE', path, opts),
};

export default api;
