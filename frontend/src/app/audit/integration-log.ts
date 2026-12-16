/**
 * Integration log — บันทึกทุก request/response ที่เชื่อมระบบภายนอก
 * (e-Office, SMTP, S3, ThaiTR, e-TR, Lookup API) สำหรับตรวจรับ–ส่งในหน้า Admin
 */

import { auditAction } from './audit-log';

export type IntegrationSystem = 'e-office' | 'smtp' | 's3' | 'thaitr' | 'e-tr' | 'lookup' | 'other';
export type IntegrationDirection = 'outbound' | 'inbound';

export type IntegrationEntry = {
  id: string;
  at: string;
  system: IntegrationSystem;
  direction: IntegrationDirection;
  method: string;
  endpoint: string;
  statusCode: number;
  ok: boolean;
  durationMs: number;
  correlationId: string;
  actorUsername: string;
  actorName: string;
  /** สรุปสั้นในตาราง */
  summary: string;
  /** เนื้อหาที่ส่ง */
  request: {
    headers?: Record<string, string>;
    query?: Record<string, string>;
    body?: unknown;
  };
  /** เนื้อหาที่ได้รับ */
  response: {
    headers?: Record<string, string>;
    body?: unknown;
    error?: string;
  };
  path?: string;
};

const storageKey = 'dft-integration-log-v1';
const seedFlag = 'dft-integration-seeded-v1';
const maxRows = 500;

type Listener = () => void;
const listeners = new Set<Listener>();

export const integrationSystemLabel: Record<IntegrationSystem, string> = {
  'e-office': 'e-Office',
  smtp: 'SMTP / อีเมล',
  s3: 'S3 / ที่เก็บไฟล์',
  thaitr: 'ThaiTR',
  'e-tr': 'e-TR',
  lookup: 'Lookup API',
  other: 'อื่น ๆ',
};

function nowIso(): string {
  return new Date().toISOString();
}

function actorFromSession(): { username: string; name: string } {
  try {
    const raw = JSON.parse(sessionStorage.getItem('dft-session') || '{}') as { username?: string; person?: string };
    return { username: (raw.username || '').trim(), name: (raw.person || '').trim() };
  } catch {
    return { username: '', name: '' };
  }
}

function readRaw(): IntegrationEntry[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '[]') as IntegrationEntry[];
    return Array.isArray(value) ? value.filter((row) => row?.id && row.endpoint) : [];
  } catch {
    return [];
  }
}

function writeRaw(rows: IntegrationEntry[]): void {
  localStorage.setItem(storageKey, JSON.stringify(rows.slice(0, maxRows)));
  listeners.forEach((fn) => fn());
}

export function subscribeIntegration(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readIntegrationLog(): IntegrationEntry[] {
  ensureIntegrationSeed();
  return readRaw();
}

export function clearIntegrationLog(): void {
  localStorage.removeItem(storageKey);
  localStorage.removeItem(seedFlag);
  writeRaw([]);
}

function clipJson(value: unknown, max = 12000): unknown {
  try {
    const text = JSON.stringify(value);
    if (text.length <= max) return value;
    return { _truncated: true, preview: text.slice(0, max), length: text.length };
  } catch {
    return String(value);
  }
}

export type LogIntegrationInput = {
  system: IntegrationSystem;
  direction?: IntegrationDirection;
  method?: string;
  endpoint: string;
  statusCode?: number;
  ok?: boolean;
  durationMs?: number;
  summary?: string;
  request?: IntegrationEntry['request'];
  response?: IntegrationEntry['response'];
  correlationId?: string;
  username?: string;
  name?: string;
};

export function logIntegration(input: LogIntegrationInput): IntegrationEntry {
  ensureIntegrationSeed();
  const session = actorFromSession();
  const entry: IntegrationEntry = {
    id: `ig-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: nowIso(),
    system: input.system,
    direction: input.direction || 'outbound',
    method: (input.method || 'POST').toUpperCase(),
    endpoint: input.endpoint,
    statusCode: input.statusCode ?? (input.ok === false ? 500 : 200),
    ok: input.ok !== false && (input.statusCode == null || (input.statusCode >= 200 && input.statusCode < 400)),
    durationMs: Math.max(0, Math.round(input.durationMs ?? 0)),
    correlationId: input.correlationId || `corr-${Date.now().toString(36)}`,
    actorUsername: input.username || session.username,
    actorName: input.name || session.name || input.username || session.username || '—',
    summary: input.summary || `${input.method || 'POST'} ${input.endpoint}`,
    request: {
      headers: input.request?.headers,
      query: input.request?.query,
      body: clipJson(input.request?.body),
    },
    response: {
      headers: input.response?.headers,
      body: clipJson(input.response?.body),
      error: input.response?.error,
    },
    path: typeof location !== 'undefined' ? location.pathname : undefined,
  };
  writeRaw([entry, ...readRaw()]);
  auditAction({
    category: 'system',
    action: `Integrate ${integrationSystemLabel[entry.system]}`,
    result: entry.ok ? 'success' : 'failure',
    target: entry.endpoint,
    detail: `${entry.method} → ${entry.statusCode} (${entry.durationMs} ms) · ${entry.summary}`,
    username: entry.actorUsername,
    name: entry.actorName,
  });
  return entry;
}

/**
 * เรียก integration แบบจำลอง (prototype) — หน่วงเวลาแล้วคืน response พร้อมบันทึก request/response เสมอ
 */
export async function integrateCall<TReq = unknown, TRes = unknown>(opts: {
  system: IntegrationSystem;
  method?: string;
  endpoint: string;
  direction?: IntegrationDirection;
  request?: TReq;
  headers?: Record<string, string>;
  query?: Record<string, string>;
  summary?: string;
  /** จำลองผลลัพธ์ */
  mock: (req: TReq | undefined) => { statusCode?: number; body: TRes; error?: string };
  latencyMs?: number;
}): Promise<{ ok: boolean; statusCode: number; body: TRes; entry: IntegrationEntry }> {
  const started = performance.now();
  const latency = opts.latencyMs ?? 220 + Math.floor(Math.random() * 280);
  await new Promise((resolve) => window.setTimeout(resolve, latency));
  let statusCode = 200;
  let body: TRes;
  let error: string | undefined;
  try {
    const mocked = opts.mock(opts.request);
    statusCode = mocked.statusCode ?? 200;
    body = mocked.body;
    error = mocked.error;
  } catch (err) {
    statusCode = 500;
    body = { message: 'integration failed' } as TRes;
    error = err instanceof Error ? err.message : String(err);
  }
  const durationMs = performance.now() - started;
  const ok = statusCode >= 200 && statusCode < 400 && !error;
  const entry = logIntegration({
    system: opts.system,
    direction: opts.direction || 'outbound',
    method: opts.method || 'POST',
    endpoint: opts.endpoint,
    statusCode,
    ok,
    durationMs,
    summary: opts.summary,
    request: {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(opts.headers || {}),
      },
      query: opts.query,
      body: opts.request,
    },
    response: {
      headers: { 'Content-Type': 'application/json', 'X-Correlation-Id': `corr-${Date.now().toString(36)}` },
      body,
      error,
    },
  });
  return { ok, statusCode, body, entry };
}

function ensureIntegrationSeed(): void {
  if (typeof localStorage === 'undefined') return;
  if (localStorage.getItem(seedFlag) === '1' && readRaw().length) return;
  if (readRaw().length) {
    localStorage.setItem(seedFlag, '1');
    return;
  }
  const base = Date.now();
  const seed: IntegrationEntry[] = [
    {
      id: 'ig-seed-1',
      at: new Date(base - 36e5 * 4).toISOString(),
      system: 'e-office',
      direction: 'outbound',
      method: 'POST',
      endpoint: '/api/e-office/v1/letters',
      statusCode: 201,
      ok: true,
      durationMs: 412,
      correlationId: 'corr-seed-eo-1',
      actorUsername: '1000000000110',
      actorName: 'เจ้าหน้าที่ AD',
      summary: 'ส่งหนังสือเข้า e-Office',
      request: {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ***' },
        body: {
          subject: 'แจ้งเปิดไต่สวน AD1046',
          from: 'กองปกป้องและตอบโต้ทางการค้า',
          to: 'กลุ่มงานสารบรรณ',
          speed: 'ด่วนที่สุด',
          caseRef: 'AD1046',
        },
      },
      response: {
        headers: { 'Content-Type': 'application/json' },
        body: { letterNo: 'อว 1234/2569', status: 'accepted', queueId: 'EO-88921' },
      },
      path: '/officer/filing',
    },
    {
      id: 'ig-seed-2',
      at: new Date(base - 36e5 * 3).toISOString(),
      system: 'smtp',
      direction: 'outbound',
      method: 'POST',
      endpoint: '/api/smtp/v1/send',
      statusCode: 200,
      ok: true,
      durationMs: 268,
      correlationId: 'corr-seed-smtp-1',
      actorUsername: '1000000000130',
      actorName: 'นางสาวอรุณี สุขสวัสดี',
      summary: 'ส่งอีเมลเปิดใช้งานบุคลากร',
      request: {
        headers: { 'Content-Type': 'application/json' },
        body: {
          to: 'officer@dft.go.th',
          subject: 'เปิดใช้งานบัญชี DTF',
          template: 'staff-activate',
        },
      },
      response: { body: { messageId: '<seed-smtp-1@dft.go.th>', accepted: ['officer@dft.go.th'] } },
      path: '/admin/staff',
    },
    {
      id: 'ig-seed-3',
      at: new Date(base - 36e5 * 2).toISOString(),
      system: 's3',
      direction: 'outbound',
      method: 'PUT',
      endpoint: 's3://dft-prototype/cases/AD1046/disclosure.pdf',
      statusCode: 200,
      ok: true,
      durationMs: 640,
      correlationId: 'corr-seed-s3-1',
      actorUsername: '1000000000110',
      actorName: 'เจ้าหน้าที่ AD',
      summary: 'อัปโหลดไฟล์ฉบับเปิดเผย',
      request: {
        headers: { 'Content-Type': 'application/pdf', 'x-amz-acl': 'private' },
        body: { key: 'cases/AD1046/disclosure.pdf', bytes: 245760, contentType: 'application/pdf' },
      },
      response: { body: { etag: '"seed-etag-1"', versionId: 'v1' } },
      path: '/officer/filing',
    },
    {
      id: 'ig-seed-4',
      at: new Date(base - 36e5).toISOString(),
      system: 'e-office',
      direction: 'inbound',
      method: 'GET',
      endpoint: '/api/e-office/v1/letters/อว 1234/2569',
      statusCode: 200,
      ok: true,
      durationMs: 355,
      correlationId: 'corr-seed-eo-2',
      actorUsername: '1000000000110',
      actorName: 'เจ้าหน้าที่ AD',
      summary: 'ดึงสถานะหนังสือจาก e-Office',
      request: { headers: { Accept: 'application/json' }, query: { include: 'files' } },
      response: {
        body: { letterNo: 'อว 1234/2569', status: 'signed', signedAt: '15/12/2569 10:22', files: ['signed.pdf'] },
      },
      path: '/officer/filing',
    },
    {
      id: 'ig-seed-5',
      at: new Date(base - 18e5).toISOString(),
      system: 'thaitr',
      direction: 'outbound',
      method: 'POST',
      endpoint: '/api/thaitr/v1/notices',
      statusCode: 502,
      ok: false,
      durationMs: 1204,
      correlationId: 'corr-seed-tr-1',
      actorUsername: '1000000000110',
      actorName: 'เจ้าหน้าที่ AD',
      summary: 'เผยแพร่ประกาศบน ThaiTR',
      request: { body: { caseId: 'AD1046', noticeType: 'initiation', lang: 'th' } },
      response: { error: 'Bad Gateway', body: { message: 'upstream timeout' } },
      path: '/bureau/gazette',
    },
  ];
  writeRaw(seed);
  localStorage.setItem(seedFlag, '1');
}
