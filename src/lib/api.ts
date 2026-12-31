const TOKEN_KEY = 'contilist_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getToken(): string | null {
  return API_BASE ? localStorage.getItem(TOKEN_KEY) : null;
}

export function setToken(token: string | null) {
  // On same-origin web, auth uses HttpOnly SameSite=Strict cookies (no localStorage token exposure).
  // Only store Bearer token when running as a cross-origin native mobile app (VITE_API_BASE_URL set).
  if (!API_BASE) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
