/**
 * การแจ้งและตอบกลับแบบสอบถามรายราย ใช้ร่วมกันสองมุมมอง
 * - ผู้ตอบที่มีบัญชีในระบบ: ได้รับแจ้งและตอบกลับในระบบ
 * - ผู้ตอบที่ไม่สะดวกใช้ระบบ: เจ้าหน้าที่แจ้งนอกระบบ แล้วอัปโหลดไฟล์ที่ได้รับกลับเข้าเคส
 * เก็บใน localStorage ให้หน้าเจ้าหน้าที่กับหน้าผู้มีส่วนได้เสียเห็นข้อมูลชุดเดียวกัน
 */
export type QnParty = 'importer' | 'domestic' | 'exporter';
export type QnVia = 'system' | 'outside';
export type QnStep = 'send' | 'extend-ask' | 'extend-grant' | 'extend-deny' | 'reply' | 'revise' | 'accept' | 'unrelated';
export type QnState = 'draft' | 'waiting' | 'extend' | 'replied' | 'revise' | 'done' | 'unrelated';
/** ประเภทเอกสารในทะเบียน: หนังสือขอขยายเวลา / แบบสอบถามและคำตอบ / หนังสือขอข้อมูลเพิ่มเติมหรือแก้ไข */
export type QnDocKind = 'extension' | 'answer' | 'info';

export type QnEvent = {
  id: string;
  step: QnStep;
  by: 'officer' | 'stakeholder';
  via: QnVia;
  at: string;
  note: string;
  files: string[];
  /** วันครบกำหนดใหม่ที่เกิดจากการส่ง ขอปรับปรุง หรืออนุมัติขยายเวลา */
  due?: string;
  /** ช่องทางที่ใช้เมื่อแจ้งนอกระบบ เช่น ไปรษณีย์ อีเมล */
  medium?: string;
};

export type QnThread = {
  id: string;
  caseId: string;
  party: QnParty;
  name: string;
  /** เลขบัญชีผู้ใช้ในระบบ ว่าง = ยังไม่มีบัญชี แจ้งได้เฉพาะนอกระบบ */
  username: string;
  via: QnVia;
  dueOn: string;
  events: QnEvent[];
};

export const qnPartyLabel: Record<QnParty, string> = {
  importer: 'ผู้นำเข้า/ผู้ใช้',
  domestic: 'อุตสาหกรรมภายใน',
  exporter: 'ผู้ส่งออก',
};

/** ผู้ตอบตัวอย่าง: แต่ละกลุ่มมีทั้งรายที่ใช้ระบบและรายที่ไม่ใช้ระบบ */
export const qnDemoRecipients: { slug: string; party: QnParty; name: string; username: string; via: QnVia }[] = [
  { slug: 'thaisteel', party: 'importer', name: 'บริษัท ไทยสตีล อิมปอร์ต จำกัด', username: '1000000000123', via: 'system' },
  { slug: 'thaweechok', party: 'importer', name: 'ทวีโชคพาณิช', username: '', via: 'outside' },
  { slug: 'ssi', party: 'domestic', name: 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)', username: '1000000000127', via: 'system' },
  { slug: 'gsteel', party: 'domestic', name: 'บริษัท จี สตีล จำกัด (มหาชน)', username: '', via: 'outside' },
  { slug: 'fhs', party: 'exporter', name: 'Formosa Ha Tinh Steel Corporation (FHS)', username: '', via: 'outside' },
  { slug: 'ezdk', party: 'exporter', name: 'Al Ezz Dekheila Steel Company – Alexandria (EZDK)', username: '', via: 'outside' },
];

const key = 'dft-qn-exchange';

export function qnToday(): string {
  return qnAddDays('', 0);
}

export function qnAddDays(value: string, days: number): string {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  const base = match ? new Date(Number(match[3]) - 543, Number(match[2]) - 1, Number(match[1])) : new Date();
  base.setDate(base.getDate() + days);
  return `${String(base.getDate()).padStart(2, '0')}/${String(base.getMonth() + 1).padStart(2, '0')}/${base.getFullYear() + 543}`;
}

export function readQn(): QnThread[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]') as QnThread[];
    return Array.isArray(value) ? value.filter((row) => row?.id && row.caseId && row.name && Array.isArray(row.events)) : [];
  } catch {
    return [];
  }
}

function writeQn(rows: QnThread[]): void {
  localStorage.setItem(key, JSON.stringify(rows));
}

export function qnForCase(caseId: string): QnThread[] {
  return readQn().filter((row) => row.caseId === caseId);
}

/** รายการที่ผู้ใช้คนนี้ต้องตอบในระบบ ไม่รวมรายที่ยังไม่ส่งและรายที่เจ้าหน้าที่แจ้งนอกระบบ */
export function qnForUser(username: string): QnThread[] {
  if (!username) return [];
  return readQn().filter((row) => row.username === username && row.via === 'system' && row.events.length > 0);
}

/** ใส่ผู้ตอบตัวอย่างของเคส ถ้าเคสนี้ยังไม่มีรายการ */
export function qnSeed(caseId: string): void {
  if (!caseId) return;
  const rows = readQn();
  if (rows.some((row) => row.caseId === caseId)) return;
  const added: QnThread[] = qnDemoRecipients.map((row) => ({
    id: `${caseId}:${row.slug}`,
    caseId,
    party: row.party,
    name: row.name,
    username: row.username,
    via: row.via,
    dueOn: '',
    events: [],
  }));
  writeQn([...rows, ...added]);
}

/**
 * เติมแบบสอบถามรอตอบให้บัญชีผู้มีส่วนได้เสียเดโม (เช่น ไทยสตีล)
 * เพื่อให้เมนูแบบสอบถามใช้งานได้ครบตาม flow e-TR
 */
export function ensureInterestQnDemo(username: string): void {
  if (!username) return;
  const demoCases = ['ac1002', 'sg1008'];
  for (const caseId of demoCases) {
    qnSeed(caseId);
    const mine = readQn().find((row) => row.caseId === caseId && row.username === username && row.via === 'system');
    if (!mine) continue;
    if (mine.events.some((event) => event.step === 'send' || event.step === 'revise')) continue;
    qnAct(mine.id, {
      step: 'send',
      by: 'officer',
      via: 'system',
      at: qnToday(),
      note: 'ส่งแบบสอบถามผู้มีส่วนได้เสียผ่านระบบ (เดโม e-TR)',
      due: qnAddDays('', 30),
      files: [`แบบสอบถาม_${qnPartyLabel[mine.party]}_${caseId.toUpperCase()}.docx`],
    });
  }
}

export function qnReset(caseId: string): void {
  writeQn(readQn().filter((row) => row.caseId !== caseId));
}

export function qnSetVia(id: string, via: QnVia): void {
  writeQn(readQn().map((row) => (row.id === id && !row.events.length ? { ...row, via: via === 'system' && !row.username ? 'outside' : via } : row)));
}

export type QnAct = { step: QnStep; by: QnEvent['by']; via: QnVia; at: string; note: string; files?: string[]; due?: string; medium?: string };

export function qnAct(id: string, act: QnAct): void {
  const rows = readQn().map((row) => {
    if (row.id !== id) return row;
    const event: QnEvent = {
      id: `${id}:${row.events.length + 1}`,
      step: act.step,
      by: act.by,
      via: act.via,
      at: act.at,
      note: act.note,
      files: act.files ?? [],
      ...(act.due ? { due: act.due } : {}),
      ...(act.medium ? { medium: act.medium } : {}),
    };
    return {
      ...row,
      via: act.step === 'send' ? act.via : row.via,
      dueOn: act.due && ['send', 'revise', 'extend-grant'].includes(act.step) ? act.due : row.dueOn,
      events: [...row.events, event],
    };
  });
  writeQn(rows);
}

export function qnState(row: QnThread): QnState {
  const last = row.events.at(-1);
  if (!last) return 'draft';
  const lastAt = (step: QnStep) => row.events.map((event) => event.step).lastIndexOf(step);
  if (last.step === 'unrelated') return 'unrelated';
  if (last.step === 'accept') return 'done';
  if (last.step === 'reply') return 'replied';
  if (last.step === 'extend-ask') return 'extend';
  return lastAt('revise') > lastAt('reply') ? 'revise' : 'waiting';
}

export function qnStateLabel(state: QnState): string {
  if (state === 'draft') return 'ยังไม่ส่ง';
  if (state === 'waiting') return 'รอตอบ';
  if (state === 'revise') return 'รอตอบฉบับปรับปรุง';
  if (state === 'extend') return 'ขอขยายเวลา รอพิจารณา';
  if (state === 'replied') return 'ตอบแล้ว รอตรวจ';
  if (state === 'unrelated') return 'ไม่เกี่ยวข้อง (เก็บเป็นหลักฐาน)';
  return 'ผ่านแล้ว';
}

export function qnStateTone(state: QnState): 'success' | 'warning' | 'info' | 'neutral' {
  if (state === 'done') return 'success';
  if (state === 'draft' || state === 'unrelated') return 'neutral';
  if (state === 'replied') return 'info';
  return 'warning';
}

export function qnStepLabel(step: QnStep): string {
  if (step === 'send') return 'ส่งแบบสอบถาม';
  if (step === 'extend-ask') return 'ขอขยายเวลา';
  if (step === 'extend-grant') return 'อนุมัติขยายเวลา';
  if (step === 'extend-deny') return 'ไม่อนุมัติขยายเวลา';
  if (step === 'reply') return 'ส่งคำตอบ';
  if (step === 'revise') return 'ขอให้ปรับปรุง';
  if (step === 'unrelated') return 'แจ้งว่าไม่เกี่ยวข้อง';
  return 'ตรวจแล้วผ่าน';
}

export function qnViaLabel(via: QnVia): string {
  return via === 'system' ? 'ในระบบ' : 'นอกระบบ';
}

/** ผู้ทำรายการ เช่น "เจ้าหน้าที่ · ในระบบ" หรือ "เจ้าหน้าที่บันทึกแทน · ไปรษณีย์" */
export function qnWho(event: QnEvent): string {
  if (event.via === 'system') return event.by === 'officer' ? 'เจ้าหน้าที่ · ในระบบ' : 'ผู้ตอบ · ในระบบ';
  return `เจ้าหน้าที่บันทึก · นอกระบบ${event.medium ? ` (${event.medium})` : ''}`;
}

export const qnFormRoot = 'assets/samples/ad1046/qn/';

export function qnDocKind(step: QnStep): QnDocKind {
  if (step === 'extend-ask' || step === 'extend-grant' || step === 'extend-deny') return 'extension';
  if (step === 'revise') return 'info';
  return 'answer';
}

export const qnDocKindLabel: Record<QnDocKind, string> = {
  extension: 'หนังสือขอขยายเวลา',
  answer: 'แบบสอบถามและคำตอบ',
  info: 'หนังสือขอข้อมูลเพิ่มเติม/แก้ไข',
};

/** เอกสารที่กรมออก (เรา → บริษัท) หรือบริษัทส่งมา */
export function qnDirection(event: QnEvent): 'out' | 'in' {
  if (event.step === 'send' || event.step === 'extend-grant' || event.step === 'extend-deny' || event.step === 'revise' || event.step === 'accept') return 'out';
  if (event.step === 'unrelated') return 'in';
  return 'in';
}

/** จำนวนวันจาก a ถึง b (บวก = b อยู่หลัง a) ใช้วันที่ไทย dd/mm/yyyy พ.ศ. */
export function qnDaysBetween(a: string, b: string): number {
  const parse = (value: string): number | null => {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
    return match ? Date.UTC(Number(match[3]) - 543, Number(match[2]) - 1, Number(match[1])) : null;
  };
  const from = parse(a);
  const to = parse(b);
  if (from === null || to === null) return 0;
  return Math.round((to - from) / 86400000);
}

/** เพดานการขยายเวลา: รวมไม่เกิน 30 วันต่อบริษัท แบ่งขยายเป็นงวดได้ */
export const qnExtendLimit = 30;
/** ขอขยายเวลาก่อนครบกำหนดน้อยกว่า 7 วัน ให้เตือนและขอการยืนยัน */
export const qnExtendNoticeDays = 7;

export type QnLedger = { limit: number; used: number; left: number; asks: number; grants: number; denies: number };

/** ตารางวันที่ขยายไปแล้วและคงเหลือของบริษัทนี้ นับจากวันครบกำหนดก่อนหน้าถึงวันครบกำหนดใหม่ที่อนุมัติ */
export function qnLedger(row: QnThread): QnLedger {
  let current = '';
  let used = 0;
  let asks = 0;
  let grants = 0;
  let denies = 0;
  for (const event of row.events) {
    if ((event.step === 'send' || event.step === 'revise') && event.due) current = event.due;
    if (event.step === 'extend-ask') asks += 1;
    if (event.step === 'extend-deny') denies += 1;
    if (event.step === 'extend-grant' && event.due) {
      used += Math.max(0, qnDaysBetween(current || row.dueOn, event.due));
      current = event.due;
      grants += 1;
    }
  }
  return { limit: qnExtendLimit, used, left: Math.max(0, qnExtendLimit - used), asks, grants, denies };
}

/** ใส่ผู้ตอบของเคสตามรายชื่อที่กำหนด (ใช้กับเคสตัวอย่างที่มีรายชื่อจริง) */
export function qnSeedWith(caseId: string, list: { slug: string; party: QnParty; name: string; username?: string }[]): void {
  if (!caseId) return;
  const rows = readQn();
  if (rows.some((row) => row.caseId === caseId)) return;
  writeQn([
    ...rows,
    ...list.map((row) => ({ id: `${caseId}:${row.slug}`, caseId, party: row.party, name: row.name, username: row.username ?? '', via: 'outside' as QnVia, dueOn: '', events: [] })),
  ]);
}
