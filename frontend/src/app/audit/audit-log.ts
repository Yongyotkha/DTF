/**
 * บันทึก log ทั้งระบบ (login + action) เก็บใน localStorage สำหรับต้นแบบ
 * หน้า Admin อ่านจากที่นี่ — ไม่ผูก backend จริงในรอบนี้
 */

export type AuditKind = 'login' | 'logout' | 'action';
export type AuditResult = 'success' | 'failure' | 'info';

export type AuditEntry = {
  id: string;
  at: string;
  kind: AuditKind;
  /** กลุ่มงาน เช่น auth, admin, case, inquiry, system */
  category: string;
  action: string;
  result: AuditResult;
  actorUsername: string;
  actorName: string;
  actorRole: string;
  target?: string;
  detail?: string;
  path?: string;
  ipHint?: string;
};

const storageKey = 'dft-audit-log-v1';
const maxRows = 800;

type Listener = () => void;
const listeners = new Set<Listener>();

function nowIso(): string {
  return new Date().toISOString();
}

function thaiStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear() + 543;
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  return `${day}/${month}/${year} ${h}:${m}:${s}`;
}

export function formatAuditAt(iso: string): string {
  return thaiStamp(iso);
}

function readRaw(): AuditEntry[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '[]') as AuditEntry[];
    return Array.isArray(value) ? value.filter((row) => row?.id && row.at && row.action) : [];
  } catch {
    return [];
  }
}

function writeRaw(rows: AuditEntry[]): void {
  localStorage.setItem(storageKey, JSON.stringify(rows.slice(0, maxRows)));
  listeners.forEach((fn) => fn());
}

export function subscribeAudit(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readAuditLog(): AuditEntry[] {
  ensureAuditSeed();
  return readRaw();
}

export type WriteAuditInput = {
  kind: AuditKind;
  category: string;
  action: string;
  result?: AuditResult;
  actorUsername?: string;
  actorName?: string;
  actorRole?: string;
  target?: string;
  detail?: string;
  path?: string;
};

function actorFromSession(): { username: string; name: string; role: string } {
  try {
    const raw = JSON.parse(sessionStorage.getItem('dft-session') || '{}') as {
      username?: string;
      person?: string;
      role?: string;
    };
    return {
      username: (raw.username || '').trim(),
      name: (raw.person || '').trim(),
      role: (raw.role || '').trim(),
    };
  } catch {
    return { username: '', name: '', role: '' };
  }
}

export function writeAudit(input: WriteAuditInput): AuditEntry {
  ensureAuditSeed();
  const session = actorFromSession();
  const entry: AuditEntry = {
    id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: nowIso(),
    kind: input.kind,
    category: input.category,
    action: input.action,
    result: input.result || 'success',
    actorUsername: (input.actorUsername || session.username || '').trim(),
    actorName: (input.actorName || session.name || input.actorUsername || session.username || '').trim() || '—',
    actorRole: (input.actorRole || session.role || '').trim() || '—',
    target: input.target?.trim() || undefined,
    detail: input.detail?.trim() || undefined,
    path: input.path || (typeof location !== 'undefined' ? location.pathname : undefined),
    ipHint: 'prototype-local',
  };
  writeRaw([entry, ...readRaw()]);
  return entry;
}

/** ล็อกอินสำเร็จ / ล้มเหลว */
export function auditLogin(opts: {
  username: string;
  name?: string;
  role?: string;
  ok: boolean;
  detail?: string;
}): void {
  writeAudit({
    kind: 'login',
    category: 'auth',
    action: opts.ok ? 'เข้าสู่ระบบ' : 'เข้าสู่ระบบไม่สำเร็จ',
    result: opts.ok ? 'success' : 'failure',
    actorUsername: opts.username,
    actorName: opts.name || opts.username,
    actorRole: opts.role || '—',
    detail: opts.detail || (opts.ok ? 'ยืนยันรหัสผ่านผ่าน' : 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'),
  });
}

export function auditLogout(opts: { username: string; name?: string; role?: string }): void {
  writeAudit({
    kind: 'logout',
    category: 'auth',
    action: 'ออกจากระบบ',
    result: 'info',
    actorUsername: opts.username,
    actorName: opts.name || opts.username,
    actorRole: opts.role || '—',
  });
}

/** การกระทำทั่วไปในระบบ */
export function auditAction(opts: {
  category: string;
  action: string;
  result?: AuditResult;
  username?: string;
  name?: string;
  role?: string;
  target?: string;
  detail?: string;
}): void {
  writeAudit({
    kind: 'action',
    category: opts.category,
    action: opts.action,
    result: opts.result || 'success',
    actorUsername: opts.username,
    actorName: opts.name,
    actorRole: opts.role,
    target: opts.target,
    detail: opts.detail,
  });
}

export const auditCategoryLabel: Record<string, string> = {
  auth: 'การยืนยันตัวตน',
  admin: 'ผู้ดูแลระบบ',
  case: 'คำขอ / เคส',
  inquiry: 'กระบวนการไต่สวน',
  interest: 'ผู้มีส่วนได้เสีย',
  system: 'ระบบ',
};

export function auditKindLabel(kind: AuditKind): string {
  if (kind === 'login') return 'เข้าสู่ระบบ';
  if (kind === 'logout') return 'ออกจากระบบ';
  return 'การกระทำ';
}

export function auditResultLabel(result: AuditResult): string {
  if (result === 'success') return 'สำเร็จ';
  if (result === 'failure') return 'ไม่สำเร็จ';
  return 'ข้อมูล';
}

const seedFlag = 'dft-audit-seeded-v1';

function ensureAuditSeed(): void {
  if (typeof localStorage === 'undefined') return;
  if (localStorage.getItem(seedFlag) === '1' && readRaw().length) return;
  if (readRaw().length) {
    localStorage.setItem(seedFlag, '1');
    return;
  }
  const base = Date.now();
  const seed: AuditEntry[] = [
    {
      id: 'al-seed-1',
      at: new Date(base - 36e5 * 5).toISOString(),
      kind: 'login',
      category: 'auth',
      action: 'เข้าสู่ระบบ',
      result: 'success',
      actorUsername: '1000000000110',
      actorName: 'เจ้าหน้าที่ AD',
      actorRole: 'officer',
      detail: 'เข้าผ่านหน้า login',
      path: '/login',
      ipHint: 'prototype-local',
    },
    {
      id: 'al-seed-2',
      at: new Date(base - 36e5 * 4.5).toISOString(),
      kind: 'action',
      category: 'case',
      action: 'เปิดแฟ้มเคส',
      result: 'info',
      actorUsername: '1000000000110',
      actorName: 'เจ้าหน้าที่ AD',
      actorRole: 'officer',
      target: 'AD1046',
      detail: 'เข้าดูรายละเอียด Case ID',
      path: '/officer/filing',
      ipHint: 'prototype-local',
    },
    {
      id: 'al-seed-3',
      at: new Date(base - 36e5 * 3).toISOString(),
      kind: 'login',
      category: 'auth',
      action: 'เข้าสู่ระบบไม่สำเร็จ',
      result: 'failure',
      actorUsername: '0105538041238',
      actorName: '0105538041238',
      actorRole: '—',
      detail: 'รหัสผ่านไม่ถูกต้อง',
      path: '/login',
      ipHint: 'prototype-local',
    },
    {
      id: 'al-seed-4',
      at: new Date(base - 36e5 * 2).toISOString(),
      kind: 'login',
      category: 'auth',
      action: 'เข้าสู่ระบบ',
      result: 'success',
      actorUsername: '0105538041238',
      actorName: 'บริษัท ดาต้า มายนิ่ง จำกัด',
      actorRole: 'corporate',
      detail: 'ยืนยันรหัสผ่านผ่าน',
      path: '/login',
      ipHint: 'prototype-local',
    },
    {
      id: 'al-seed-5',
      at: new Date(base - 36e5 * 1.5).toISOString(),
      kind: 'action',
      category: 'interest',
      action: 'อนุมัติผู้มีส่วนได้เสีย',
      result: 'success',
      actorUsername: '1000000000102',
      actorName: 'ผู้อำนวยการ',
      actorRole: 'director',
      target: 'AC1002',
      detail: 'อนุมัติใบนำส่ง RN-DEMO-AC1002',
      path: '/requests/interest',
      ipHint: 'prototype-local',
    },
    {
      id: 'al-seed-6',
      at: new Date(base - 36e5).toISOString(),
      kind: 'action',
      category: 'admin',
      action: 'แก้ไขบุคลากร',
      result: 'success',
      actorUsername: '1000000000130',
      actorName: 'นางสาวอรุณี สุขสวัสดี',
      actorRole: 'admin',
      target: 'st-demo',
      detail: 'อัปเดตข้อมูลบุคลากร',
      path: '/admin/staff',
      ipHint: 'prototype-local',
    },
    {
      id: 'al-seed-7',
      at: new Date(base - 18e5).toISOString(),
      kind: 'logout',
      category: 'auth',
      action: 'ออกจากระบบ',
      result: 'info',
      actorUsername: '0105538041238',
      actorName: 'บริษัท ดาต้า มายนิ่ง จำกัด',
      actorRole: 'corporate',
      path: '/requests',
      ipHint: 'prototype-local',
    },
    {
      id: 'al-seed-8',
      at: new Date(base - 9e5).toISOString(),
      kind: 'login',
      category: 'auth',
      action: 'เข้าสู่ระบบ',
      result: 'success',
      actorUsername: '1000000000123',
      actorName: 'บริษัท ไทยสตีล อิมปอร์ต จำกัด',
      actorRole: 'interest',
      detail: 'ผู้มีส่วนได้เสียเข้าสู่ระบบ',
      path: '/login',
      ipHint: 'prototype-local',
    },
  ];
  writeRaw(seed);
  localStorage.setItem(seedFlag, '1');
}

export function clearAuditLog(): void {
  localStorage.removeItem(storageKey);
  localStorage.removeItem(seedFlag);
  writeRaw([]);
}
