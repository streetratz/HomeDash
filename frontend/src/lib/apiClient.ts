/**
 * T037: Frontend API client wrapper.
 * Thin fetch wrapper adding JSON content-type, error parsing,
 * and CSRF token forwarding for state-changing requests.
 */

export interface ApiError {
  error: string;
  message: string;
  details?: unknown;
}

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiError,
  ) {
    super(body.message || body.error || `HTTP ${status}`);
    this.name = 'ApiRequestError';
  }
}

/** Base URL for API calls. Vite dev server proxies /api → backend. */
const API_BASE = '';

/** CSRF token storage (populated after login or bootstrap). */
let _csrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  _csrfToken = token;
}

export function getCsrfToken(): string | null {
  return _csrfToken;
}

async function toApiError(response: Response): Promise<ApiRequestError> {
  let errorBody: ApiError;
  try {
    errorBody = (await response.json()) as ApiError;
  } catch {
    errorBody = {
      error: 'UNKNOWN',
      message: `HTTP ${response.status} ${response.statusText}`,
    };
  }
  return new ApiRequestError(response.status, errorBody);
}

/**
 * Core request function. Handles JSON serialisation, CSRF headers,
 * and typed error parsing.
 */
async function request<T = unknown>(
  method: string,
  path: string,
  body?: unknown,
  options?: RequestInit,
): Promise<T> {
  const url = `${API_BASE}${path}`;

  const headers = new Headers(options?.headers);

  // Only set Content-Type for requests that have a body
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  // Forward CSRF token for state-changing methods
  const stateMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
  if (stateMutating && _csrfToken) {
    headers.set('X-CSRF-Token', _csrfToken);
  }

  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...options,
    headers,
  });

  if (!response.ok) throw await toApiError(response);

  // 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  get: <T = unknown>(path: string, options?: RequestInit) =>
    request<T>('GET', path, undefined, options),

  post: <T = unknown>(path: string, body?: unknown, options?: RequestInit) =>
    request<T>('POST', path, body, options),

  put: <T = unknown>(path: string, body?: unknown, options?: RequestInit) =>
    request<T>('PUT', path, body, options),

  patch: <T = unknown>(path: string, body?: unknown, options?: RequestInit) =>
    request<T>('PATCH', path, body, options),

  delete: <T = unknown>(path: string, options?: RequestInit) =>
    request<T>('DELETE', path, undefined, options),

  /** Upload a file (multipart) — sets CSRF header but not Content-Type. */
  upload: async <T = unknown>(path: string, formData: FormData): Promise<T> => {
    const headers: Record<string, string> = {};
    if (_csrfToken) headers['X-CSRF-Token'] = _csrfToken;

    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: formData,
    });

    if (!response.ok) throw await toApiError(response);

    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  },

  /** GET a binary/file response (exports, backups) as a Blob. */
  download: async (path: string): Promise<Blob> => {
    const response = await fetch(`${API_BASE}${path}`, { credentials: 'same-origin' });
    if (!response.ok) throw await toApiError(response);
    return response.blob();
  },
};

/** Save a Blob as a browser download. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
