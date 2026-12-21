const INACTIVITY_LIMIT_MS = 24 * 60 * 60 * 1000;
const ACCESS_KEY = 'smz_access_token';
const REFRESH_KEY = 'smz_refresh_token';
const ACTIVITY_KEY = 'smz_last_activity';

let memoryToken: string | null = null;
let refreshPromise: Promise<string> | null = null;

function safeGetStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

export function touchActivity() {
  safeSetStorage(ACTIVITY_KEY, String(Date.now()));
}

export function isSessionExpiredByInactivity(): boolean {
  const raw = safeGetStorage(ACTIVITY_KEY);
  if (!raw) return false;
  const last = Number(raw);
  if (!Number.isFinite(last)) return false;
  return Date.now() - last > INACTIVITY_LIMIT_MS;
}

export function getAccessToken(): string | null {
  if (!memoryToken) {
    memoryToken = safeGetStorage(ACCESS_KEY);
  }
  return memoryToken;
}

export function setAccessToken(token: string | null) {
  memoryToken = token;
  safeSetStorage(ACCESS_KEY, token);
  if (token) touchActivity();
}

export function getRefreshToken(): string | null {
  return safeGetStorage(REFRESH_KEY);
}

export function setRefreshToken(token: string | null) {
  safeSetStorage(REFRESH_KEY, token);
}

export function clearSessionTokens() {
  memoryToken = null;
  safeSetStorage(ACCESS_KEY, null);
  safeSetStorage(REFRESH_KEY, null);
  safeSetStorage(ACTIVITY_KEY, null);
}

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

const API_URL =
  typeof window !== 'undefined' &&
  RAW_API_URL.includes('localhost') &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? '/api'
    : RAW_API_URL;

export function getApiBaseUrl(): string {
  return API_URL;
}

export async function uploadFormData<T>(path: string, formData: FormData): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers,
    body: formData,
    credentials: 'include',
  });

  if (response.status === 401) {
    const newAccessToken = await refreshAccessToken();
    headers['Authorization'] = `Bearer ${newAccessToken}`;
    response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers,
      body: formData,
      credentials: 'include',
    });
  }

  if (!response.ok) {
    let errorMessage = 'Error al subir el archivo';
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
      if (Array.isArray(errorMessage)) {
        errorMessage = errorMessage.join(', ');
      }
    } catch {
      // ignore json parse errors
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  const token = getAccessToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  options.credentials = 'include';

  const controller = new AbortController();
  const timeoutMs = path === '/auth/refresh' ? 5000 : 15000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 401 && path !== '/auth/login' && path !== '/auth/refresh') {
    try {
      const newAccessToken = await refreshAccessToken();
      headers['Authorization'] = `Bearer ${newAccessToken}`;
      const retryResponse = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
      });

      if (!retryResponse.ok) {
        throw new Error('No autorizado tras refrescar token');
      }

      if (retryResponse.status === 204) {
        touchActivity();
        return {} as T;
      }
      touchActivity();
      return retryResponse.json();
    } catch {
      clearSessionTokens();
      throw new Error('Sesión expirada');
    }
  }

  if (!response.ok) {
    let errorMessage = 'Ha ocurrido un error inesperado';
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
      if (Array.isArray(errorMessage)) {
        errorMessage = errorMessage.join(', ');
      }
    } catch {}
    throw new Error(errorMessage);
  }

  touchActivity();
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const storedRefresh = getRefreshToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (storedRefresh) {
        headers['x-refresh-token'] = storedRefresh;
      }

      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers,
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error('No se pudo refrescar el token');
      }

      const data = await res.json();
      const token = data.accessToken;
      setAccessToken(token);
      if (data.refreshToken) {
        setRefreshToken(data.refreshToken);
      }
      touchActivity();
      return token;
    } catch (err) {
      clearSessionTokens();
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}
