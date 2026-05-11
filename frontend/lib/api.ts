import type {
  AuthResponse,
  FeatureVector,
  HistoryListItem,
  HistoryRecord,
  ImageFeatureHints,
  PredictionResult,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('access_token');
}

function setToken(token: string): void {
  localStorage.setItem('access_token', token);
}

function clearToken(): void {
  localStorage.removeItem('access_token');
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    clearToken();
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
    );
  }
  return res.json() as Promise<T>;
}

export const api = {
  async signup(email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await handleResponse<AuthResponse>(res);
    setToken(data.access_token);
    return data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await handleResponse<AuthResponse>(res);
    setToken(data.access_token);
    return data;
  },

  async predict(features: FeatureVector): Promise<PredictionResult> {
    const res = await fetch(`${API_URL}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(features),
    });
    return handleResponse<PredictionResult>(res);
  },

  async getHistory(): Promise<HistoryListItem[]> {
    const res = await fetch(`${API_URL}/history`, {
      headers: authHeaders(),
    });
    return handleResponse<HistoryListItem[]>(res);
  },

  async getHistoryRecord(id: string): Promise<HistoryRecord> {
    const res = await fetch(`${API_URL}/history/${id}`, {
      headers: authHeaders(),
    });
    return handleResponse<HistoryRecord>(res);
  },

  async analyseImage(file: File): Promise<ImageFeatureHints> {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_URL}/analyse-image`, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    });
    return handleResponse<ImageFeatureHints>(res);
  },

  logout(): void {
    clearToken();
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  },
};
