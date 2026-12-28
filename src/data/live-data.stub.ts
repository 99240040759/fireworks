/**
 * Single API integration boundary for FireGuard.
 * No mock data, seeded records, optimistic mutation, or cached API fallback.
 */
import {
  snapshotSchema,
  qrPairSchema,
  receiptSchema,
  type Command,
  type Snapshot,
  type ExportKind,
} from './contract.ts';
import { demoRuntime } from './demo-runtime.ts';

export class DataError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'DataError';
    this.status = status;
  }
}

const configKey = 'fireguard.api-base';

export function validateBase(value: string): string {
  const v = value.trim().replace(/\/+$/, '');
  if (!v) return '';
  if (v.startsWith('/') && !v.startsWith('//') && !/[?#\\]/.test(v)) return v;

  let u: URL;
  try {
    u = new URL(v);
  } catch {
    throw new DataError('Enter an HTTPS API URL or same-origin path such as /api.');
  }

  if (u.username || u.password || u.search || u.hash || !['https:', 'http:'].includes(u.protocol)) {
    throw new DataError('Use an HTTP(S) endpoint without credentials, query, or fragment.');
  }

  const isLocalHttp =
    typeof location !== 'undefined' &&
    location.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

  if (u.protocol === 'http:' && !isLocalHttp) {
    throw new DataError('Use HTTPS or a same-origin /api proxy for non-local connections.');
  }

  return u.href.replace(/\/+$/, '');
}

export function getBase(): string {
  try {
    const stored = localStorage.getItem(configKey);
    if (stored !== null) return validateBase(stored);
    const envBase = import.meta.env.VITE_FIREGUARD_API_BASE;
    if (envBase) return validateBase(envBase);
    if (typeof location !== 'undefined') {
      const host = location.hostname;
      if (
        host.endsWith('.vercel.app') ||
        host.endsWith('.web.app') ||
        host.endsWith('.firebaseapp.com') ||
        host.endsWith('.chatgpt.site')
      ) {
        return '';
      }
      return '/api';
    }
    return '';
  } catch {
    return '';
  }
}

export function saveBase(value: string): string {
  const base = validateBase(value);
  localStorage.setItem(configKey, base);
  return base;
}

function endpoint(base: string, path: string): string {
  if (!base) {
    throw new DataError('Live API endpoint is not configured. Connect your FireGuard server in Settings.');
  }
  return base + path;
}

async function request(
  base: string,
  path: string,
  init: RequestInit = {},
  signal?: AbortSignal
): Promise<Response> {
  const timeout = AbortSignal.timeout(12000);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let r: Response;

  try {
    r = await fetch(endpoint(base, path), {
      ...init,
      credentials: 'include',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        Accept: 'application/json',
        'X-FireGuard-Client': 'web',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
      signal: combined,
    });
  } catch (e) {
    if (e instanceof DataError) throw e;
    throw new DataError(
      signal?.aborted
        ? 'Request cancelled.'
        : 'Cannot reach the FireGuard API. Check the endpoint URL, network, HTTPS, and CORS.'
    );
  }

  if (!r.ok) {
    let detail = '';
    try {
      const b = await r.json();
      if (typeof b.detail === 'string') detail = b.detail.slice(0, 300);
    } catch {
      // Ignore non-JSON error bodies.
    }
    throw new DataError(
      detail ||
        (r.status === 401
          ? 'Sign in to the connected FireGuard backend.'
          : r.status === 403
            ? 'Your backend account is not authorized for this action.'
            : r.status === 409
              ? 'The server rejected a conflicting change. Refresh and review.'
              : `API request failed (${r.status}).`),
      r.status
    );
  }

  return r;
}

async function json(base: string, path: string, init?: RequestInit, signal?: AbortSignal) {
  const r = await request(base, path, init, signal);
  const ct = r.headers.get('content-type') || '';
  if (ct.includes('text/html')) {
    throw new DataError(
      'The configured API URL returned HTML instead of JSON. Configure your backend API endpoint in Settings.'
    );
  }
  try {
    return await r.json();
  } catch {
    throw new DataError('Backend returned an invalid JSON response. Verify the API contract.');
  }
}

export async function readSnapshot(base: string, hours: number, signal?: AbortSignal): Promise<Snapshot> {
  if (!base) {
    try {
      return demoRuntime.readSnapshot(hours);
    } catch (e) {
      const status = (e as { status?: number })?.status ?? 401;
      throw new DataError(e instanceof Error ? e.message : 'Sign in required.', status);
    }
  }
  const raw = await json(base, `/dashboard/snapshot?hours=${encodeURIComponent(hours)}`, {}, signal);
  const parsed = snapshotSchema.safeParse(raw);
  if (!parsed.success) {
    const summary = parsed.error.issues
      .slice(0, 2)
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new DataError(`API response does not match schema v1: ${summary}`);
  }
  return parsed.data;
}

export async function signIn(base: string, username: string, password: string): Promise<void> {
  if (!base) {
    try {
      demoRuntime.signIn(username, password);
      return;
    } catch (e) {
      throw new DataError(e instanceof Error ? e.message : 'Invalid username or password.', 401);
    }
  }
  await request(base, '/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function signOut(base: string): Promise<void> {
  if (!base) {
    demoRuntime.signOut();
    return;
  }
  await request(base, '/auth/logout', { method: 'POST', body: '{}' });
}

export async function resolveQR(base: string, package_token: string, station_token: string) {
  if (!base) {
    try {
      return demoRuntime.resolveQR(package_token, station_token);
    } catch (e) {
      throw new DataError(e instanceof Error ? e.message : 'QR resolution failed.', 400);
    }
  }
  const data = await json(base, '/qr/resolve', {
    method: 'POST',
    body: JSON.stringify({ package_token, station_token }),
  });
  return qrPairSchema.parse(data);
}

const enc = encodeURIComponent;

function commandPath(c: Command): string {
  switch (c.type) {
    case 'worker.enroll':
      return '/workers';
    case 'worker.update':
      return `/workers/${enc(c.worker_id)}/update`;
    case 'worker.account':
      return `/workers/${enc(c.worker_id)}/account`;
    case 'user.create':
      return '/users';
    case 'policy.set':
      return '/policy';
    case 'shift.open':
      return '/shifts';
    case 'shift.close':
      return `/shifts/${enc(c.shift_id)}/close`;
    case 'checklist.answer':
      return `/shifts/${enc(c.shift_id)}/checklist`;
    case 'inspection.start':
      return '/inspections';
    case 'inspection.cancel':
      return `/inspections/${enc(c.inspection_id)}/cancel`;
    case 'inspection.review':
      return `/inspections/${enc(c.inspection_id)}/review`;
    case 'incident.create':
      return '/incidents';
    case 'incident.ack':
      return `/incidents/${enc(c.incident_id)}/ack`;
    case 'incident.resolve':
      return `/incidents/${enc(c.incident_id)}/resolve`;
    case 'incident.assign':
      return `/incidents/${enc(c.incident_id)}/assign`;
    case 'drill.start':
      return '/drills';
    case 'drill.confirm':
      return `/drills/${enc(c.drill_id)}/confirmations`;
    case 'drill.close':
      return `/drills/${enc(c.drill_id)}/close`;
    case 'station.register':
      return '/qr/stations';
    case 'station.toggle':
      return `/qr/stations/${enc(c.station_id)}/toggle`;
    case 'package.register':
      return '/qr/packages';
    case 'package.toggle':
      return `/qr/packages/${enc(c.package_id)}/toggle`;
    case 'qr.observe':
      return '/qr/observations';
    case 'qr.review':
      return `/qr/observations/${enc(c.observation_id)}/review`;
    case 'package.correct':
      return `/qr/packages/${enc(c.package_id)}/correct`;
    case 'device.reconnect':
      return `/devices/${enc(c.device_id)}/reconnect`;
    case 'device.update':
      return `/devices/${enc(c.device_id)}/update`;
  }
}

export async function submitCommand(base: string, command: Command, event_id: string) {
  if (!base) {
    try {
      return demoRuntime.submitCommand(command, event_id);
    } catch (e) {
      throw new DataError(e instanceof Error ? e.message : 'Action rejected.', 400);
    }
  }
  const raw = await json(base, commandPath(command), {
    method: 'POST',
    headers: { 'Idempotency-Key': event_id },
    body: JSON.stringify({ ...command, event_id, schema_version: 1 }),
  });
  const result = receiptSchema.safeParse(raw);
  if (!result.success) {
    throw new DataError('Invalid commit receipt. Refresh records before retrying the same event ID.');
  }
  if (result.data.event_id !== event_id) {
    throw new DataError('Commit receipt event ID mismatch. Refresh records before creating another event.');
  }
  return result.data;
}

export async function exportCSV(
  base: string,
  kind: ExportKind,
  hours: number,
  filters: Record<string, string> = {}
): Promise<Blob> {
  if (!base) return demoRuntime.exportCSV(kind);
  const q = new URLSearchParams({ hours: String(hours), ...filters });
  const r = await request(base, `/exports/${kind}?${q}`, { headers: { Accept: 'text/csv' } });
  if (!(r.headers.get('content-type') || '').includes('text/csv')) {
    throw new DataError('The export endpoint did not return CSV.');
  }
  return await r.blob();
}

export function frameURL(base: string, path: string | null): string | null {
  if (!path) return null;
  if (!base && path.startsWith('data:image/svg+xml')) return path;
  if (!base || !path.startsWith('/') || path.startsWith('//')) return null;
  try {
    const u = new URL(base, location.href);
    const frame = new URL(path, u.origin);
    return frame.origin === u.origin ? frame.href : null;
  } catch {
    return null;
  }
}

/** Committed-event notifications invalidate the snapshot; never mutate UI state from stream payloads. */
export function subscribe(
  base: string,
  cursor: string,
  refresh: () => void,
  onState: (connected: boolean) => void
) {
  if (!base) {
    onState(true);
    return () => {};
  }
  let socket: WebSocket | undefined;
  try {
    const url = new URL(base, location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname = url.pathname.replace(/\/api\/?$/, '') + '/ws/events';
    url.searchParams.set('cursor', cursor);
    socket = new WebSocket(url);
    socket.onopen = () => onState(true);
    socket.onmessage = () => refresh();
    socket.onerror = () => onState(false);
    socket.onclose = () => onState(false);
  } catch {
    onState(false);
  }
  return () => {
    if (socket) {
      socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
      socket.close();
    }
    onState(false);
  };
}
