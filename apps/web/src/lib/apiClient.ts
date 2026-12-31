export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
export const MEDIA_WS_URL = process.env.NEXT_PUBLIC_MEDIA_WS_URL ?? 'ws://localhost:4001';

export interface AuthSession {
  accessToken: string;
  user: {
    id: string;
    email: string;
    displayName: string;
  };
}

export interface MeetingJoinResponse {
  roomId: string;
  token: string;
  role: 'host' | 'participant' | 'guest';
  e2eeEnabled: boolean;
  canRecord: boolean;
  canBroadcast: boolean;
}

export interface TurnCredentials {
  username: string;
  credential: string;
  ttl: number;
  urls: string[];
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
}): Promise<AuthSession> {
  return apiFetch<AuthSession>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthSession> {
  return apiFetch<AuthSession>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createMeeting(
  input: { title: string; e2eeEnabled?: boolean; waitingRoomEnabled?: boolean },
  accessToken: string,
): Promise<{ id: string; title: string; e2eeEnabled: boolean; waitingRoomEnabled: boolean }> {
  return apiFetch(
    '/api/meetings',
    { method: 'POST', body: JSON.stringify(input) },
    accessToken,
  );
}

export async function getMeetingJoinToken(
  meetingId: string,
  accessToken: string,
): Promise<MeetingJoinResponse> {
  return apiFetch<MeetingJoinResponse>(
    `/api/meetings/${encodeURIComponent(meetingId)}/join-token`,
    { method: 'POST' },
    accessToken,
  );
}

export async function getTurnCredentials(accessToken: string): Promise<TurnCredentials> {
  return apiFetch<TurnCredentials>('/api/turn/credentials', {}, accessToken);
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, { cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}
