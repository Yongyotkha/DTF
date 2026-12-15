import { auditAction } from '../../audit/audit-log';
import { ListedCase, caseKey } from './request-cases';

/**
 * กระบวนการไต่สวนฝั่งผู้ประกอบการตามคู่มือ e-TR บทที่ 6
 * 6.1–6.3 ต่อการเปิดการไต่สวน · 6.4–6.6 ต่อผลชั้นต้น · 6.7–6.9 ต่อร่างผลชั้นที่สุด
 * 6.11–6.13 ตอบแบบสอบถาม (หน้าแบบสอบถาม) · 6.14 ยืนยันตรวจสอบ ณ ที่ทำการ · 6.15 รับ–ส่งข้อมูลอื่น ๆ
 */
export type InquiryPhase = 'open' | 'prelim' | 'draft';
export type InquiryKind = 'intent' | 'attend' | 'opinion' | 'verify' | 'other';

export type InquiryDef = {
  id: string;
  clause: string;
  phase: InquiryPhase | 'any';
  kind: InquiryKind;
  label: string;
  hint: string;
  submit: string;
};

export const inquiryDefs: InquiryDef[] = [
  { id: 'open-intent', clause: '6.1', phase: 'open', kind: 'intent', label: 'แจ้งความจำนงรับฟังความคิดเห็นต่อการเปิดการไต่สวน', hint: 'แจ้งว่าจะเข้าร่วมรับฟังความคิดเห็นหรือไม่ และส่งความเห็นเป็นลายลักษณ์อักษร', submit: 'ส่ง' },
  { id: 'open-attend', clause: '6.2', phase: 'open', kind: 'attend', label: 'แจ้งยืนยันการเข้าร่วมรับฟังความคิดเห็น', hint: 'ยืนยันการเข้าร่วมตามวันเวลาที่เจ้าหน้าที่นัด', submit: 'รับทราบ' },
  { id: 'open-opinion', clause: '6.3', phase: 'open', kind: 'opinion', label: 'ส่งความเห็นเพิ่มเติม', hint: 'ส่งความเห็นเป็นลายลักษณ์อักษรหลังรับฟังความคิดเห็น', submit: 'ส่ง' },
  { id: 'prelim-intent', clause: '6.4', phase: 'prelim', kind: 'intent', label: 'แจ้งขอรับฟังความคิดเห็นต่อผลชั้นต้น', hint: 'แจ้งความจำนงภายในกำหนดหลังประกาศผลชั้นต้น', submit: 'ส่ง' },
  { id: 'prelim-attend', clause: '6.5', phase: 'prelim', kind: 'attend', label: 'แจ้งยืนยันการเข้าร่วมรับฟังความคิดเห็นขั้นต้น', hint: 'ยืนยันการเข้าร่วมตามวันเวลาที่เจ้าหน้าที่นัด', submit: 'รับทราบ' },
  { id: 'prelim-opinion', clause: '6.6', phase: 'prelim', kind: 'opinion', label: 'ส่งความเห็นเพิ่มเติม หลังรับฟังความคิดเห็นชั้นต้น', hint: 'ส่งความเห็นเป็นลายลักษณ์อักษรหลังรับฟังความคิดเห็น', submit: 'ส่ง' },
  { id: 'draft-intent', clause: '6.7', phase: 'draft', kind: 'intent', label: 'แจ้งเข้าร่วมรับฟังความคิดเห็นต่อร่างผลชั้นที่สุด', hint: 'แจ้งประเภทการเข้าร่วมและส่งความเห็นต่อร่างผล', submit: 'ส่ง' },
  { id: 'draft-attend', clause: '6.8', phase: 'draft', kind: 'attend', label: 'แจ้งยืนยันการเข้าร่วมรับฟังความคิดเห็นต่อร่างผลชั้นที่สุด', hint: 'ยืนยันการเข้าร่วมตามวันเวลาที่เจ้าหน้าที่นัด', submit: 'ส่ง' },
  { id: 'draft-opinion', clause: '6.9', phase: 'draft', kind: 'opinion', label: 'ส่งความเห็นเพิ่มเติม หลังรับฟังความคิดเห็นต่อร่างผลชั้นที่สุด', hint: 'ส่งความเห็นเป็นลายลักษณ์อักษรหลังรับฟังความคิดเห็น', submit: 'ส่ง' },
  { id: 'verify', clause: '6.14', phase: 'any', kind: 'verify', label: 'ยืนยันการตรวจสอบข้อมูล ณ ที่ทำการ', hint: 'ตอบรับหรือไม่ให้ตรวจสอบข้อมูล ณ ที่ทำการของผู้ประกอบการ', submit: 'ส่ง' },
  { id: 'other', clause: '6.15', phase: 'any', kind: 'other', label: 'รับ–ส่งข้อมูลอื่น ๆ', hint: 'ส่งเอกสารตามที่เจ้าหน้าที่ขอ', submit: 'ส่ง' },
];

export const intentTypes: { id: string; label: string; join: boolean }[] = [
  { id: 'speak', label: 'เข้าร่วมรับฟังความคิดเห็น แถลงการณ์ด้วยวาจา และส่งความเห็นเป็นลายลักษณ์อักษร', join: true },
  { id: 'write', label: 'เข้าร่วมรับฟังความคิดเห็น ไม่แถลงการณ์ด้วยวาจา แต่ส่งความเห็นเป็นลายลักษณ์อักษร', join: true },
  { id: 'paper', label: 'ไม่เข้าร่วมรับฟังความคิดเห็น แต่ส่งความเห็นเป็นลายลักษณ์อักษร', join: false },
];

export const intentNote = 'หากต้องการให้ความเห็นมาใช้ในการพิจารณามาตรการฯ ต้องนำส่งความเห็นเป็นลายลักษณ์อักษร ฉบับเปิดเผย (ต้องมี) ฉบับปกปิด (หากมี)';

export type InquiryFile = { name: string; renamed: string };

export type InquiryCover = {
  date: string;
  no: string;
  to: string;
  subject: string;
  ref: string;
  enclosed: string;
  detail: string;
  company: string;
  purpose: string;
  seal: string;
  letter: string;
};

export type InquiryRecord = {
  id: string;
  state: 'draft' | 'sent';
  by: string;
  at: string;
  values: Record<string, string>;
  people: string[];
  publicFiles: InquiryFile[];
  secretFiles: InquiryFile[];
  cover: InquiryCover;
};

/** วันนี้เป็น dd/mm/พ.ศ. ตามที่ระบบ e-TR ใส่ให้อัตโนมัติ */
export function thaiToday(shift = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + shift);
  return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear() + 543}`;
}

export function inquiryDef(id: string): InquiryDef | undefined {
  return inquiryDefs.find((row) => row.id === id);
}

/** ระยะของเคสที่เปิดให้ผู้ประกอบการดำเนินการ; null เมื่อยังไม่เปิดไต่สวนหรือสิ้นสุดแล้ว */
export function inquiryPhase(item: ListedCase): InquiryPhase | null {
  const status = item.status;
  if (status.includes('ประกาศ') || status === 'ไม่เปิดการไต่สวน' || status === 'ยุติการไต่สวน') return null;
  if (/ร่างผล/.test(status)) return 'draft';
  if (/ขั้นต้น|ชั้นต้น|รับฟัง/.test(status)) return 'prelim';
  if (/เปิด|แบบสอบถาม/.test(status)) return 'open';
  return null;
}

export function inquiryClosed(item: ListedCase): boolean {
  return item.status.includes('ประกาศ');
}

function storeKey(item: ListedCase | string): string {
  return `dft-inquiry:${typeof item === 'string' ? item : caseKey(item)}`;
}

export function readInquiries(item: ListedCase | string): Record<string, InquiryRecord> {
  try {
    const value = JSON.parse(sessionStorage.getItem(storeKey(item)) || '{}') as Record<string, InquiryRecord>;
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

export function saveInquiry(item: ListedCase | string, record: InquiryRecord): void {
  const all = readInquiries(item);
  all[record.id] = record;
  sessionStorage.setItem(storeKey(item), JSON.stringify(all));
  const def = inquiryDef(record.id);
  auditAction({
    category: 'inquiry',
    action: record.state === 'sent' ? `ส่ง${def?.label || record.id}` : `บันทึกร่าง${def?.label || record.id}`,
    target: typeof item === 'string' ? item : item.code,
    detail: record.by,
  });
}

export type InquiryRow = {
  def: InquiryDef;
  state: 'ready' | 'draft' | 'sent' | 'locked';
  note: string;
  record?: InquiryRecord;
};

const intentJoins = (record?: InquiryRecord): boolean => !!record && record.state === 'sent' && record.values['status'] !== 'none' && !!intentTypes.find((row) => row.id === record.values['type'])?.join;

/** รายการ 6.1–6.9 ของระยะปัจจุบัน พร้อมสถานะตามลำดับ: แจ้งความจำนง → ยืนยันเข้าร่วม → ส่งความเห็นเพิ่มเติม */
export function inquiryRows(item: ListedCase): InquiryRow[] {
  const phase = inquiryPhase(item);
  if (!phase) return [];
  const records = readInquiries(item);
  const intent = records[`${phase}-intent`];
  const attend = records[`${phase}-attend`];
  const intentSent = intent?.state === 'sent';
  const declined = intentSent && intent.values['status'] === 'none';
  return inquiryDefs
    .filter((def) => def.phase === phase)
    .map((def): InquiryRow => {
      const record = records[def.id];
      if (record?.state === 'sent') return { def, state: 'sent', note: `ส่งแล้ว ${record.at}`, record };
      let locked = '';
      if (def.kind === 'attend') {
        if (!intentSent) locked = 'ต้องแจ้งความจำนงก่อน';
        else if (declined) locked = 'แจ้งว่าไม่ประสงค์เข้าร่วม';
        else if (!intentJoins(intent)) locked = 'ไม่ได้เลือกเข้าร่วมรับฟังความคิดเห็น';
      }
      if (def.kind === 'opinion') {
        if (!intentSent) locked = 'ต้องแจ้งความจำนงก่อน';
        else if (declined) locked = 'แจ้งว่าไม่ประสงค์ส่งความเห็น';
        else if (intentJoins(intent) && attend?.state !== 'sent') locked = 'ต้องยืนยันการเข้าร่วมก่อน';
      }
      if (locked) return { def, state: 'locked', note: locked, record };
      if (record) return { def, state: 'draft', note: `บันทึกร่างแล้ว ${record.at}`, record };
      return { def, state: 'ready', note: def.hint };
    });
}

/** รายการที่ผู้ประกอบการควรทำถัดไปในคอลัมน์ "กระบวนการไต่สวน" */
export function inquiryNext(item: ListedCase): InquiryRow | undefined {
  return inquiryRows(item).find((row) => row.state === 'ready' || row.state === 'draft');
}

export function inquiryProgress(item: ListedCase): { sent: number; total: number } {
  const rows = inquiryRows(item);
  return { sent: rows.filter((row) => row.state === 'sent').length, total: rows.length };
}
