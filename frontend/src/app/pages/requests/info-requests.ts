import { ListedCase, caseNumberLabel } from './request-cases';
import { thaiToday } from './inquiry-actions';

/**
 * คำร้องขอข้อมูลข่าวสารตามคู่มือ e-TR บทที่ 8
 * 8.1 ยื่นคำร้อง (เลือกมาตรการ + Case ID + เพิ่มเอกสารที่ต้องการขอ + หนังสือนำส่ง)
 * 8.2 ชำระค่าธรรมเนียม (แนบหลักฐาน แล้วกด ส่ง)
 * 8.3 รับทราบเอกสารฉบับเปิดเผย (กด ส่ง)
 */
export type InfoState = 'wait' | 'fee' | 'docs' | 'done';

export type InfoLetter = {
  date: string;
  no: string;
  subject: string;
  ref: string;
  enclosed: string;
  detail: string;
  company: string;
  purpose: string;
  seal: string;
  letter: string;
};

export type InfoRequest = {
  id: string;
  caseId: string;
  measure: string;
  items: string[];
  sentOn: string;
  state: InfoState;
  seen: boolean;
  letter: InfoLetter;
  feeDue?: string;
  paidOn?: string;
  proof?: string;
  docs?: string[];
  ackOn?: string;
};

const key = 'dft-info-requests';

export const feeLaw = 'ตามประกาศกระทรวงพาณิชย์ เรื่อง การตอบโต้การทุ่มตลาดและการอุดหนุน (ฉบับที่ 6) พ.ศ. 2544 ลงวันที่ 26 มีนาคม พ.ศ. 2544';

export const infoStateLabel: Record<InfoState, string> = {
  wait: 'รอดำเนินการ',
  fee: 'รอชำระค่าธรรมเนียม',
  docs: 'รอรับทราบเอกสารฉบับเปิดเผย',
  done: 'รับทราบเอกสารแล้ว',
};

export function blankLetter(subject: string, ref: string): InfoLetter {
  const year = new Date().getFullYear() + 543;
  return {
    date: thaiToday(),
    no: `ที่ ${year}/002`,
    subject,
    ref,
    enclosed: '-',
    detail: 'ขอข้อมูลข่าวสารฉบับเปิดเผยตามรายการที่ระบุ',
    company: '',
    purpose: 'มีความประสงค์ขอให้กรมการค้าต่างประเทศพิจารณา',
    seal: 'ตราประทับบริษัท.png',
    letter: '',
  };
}

function openDocs(item: ListedCase): string[] {
  return item.documents.filter((file) => /เปิดเผย|แถลง/.test(file) && !/ไม่เปิดเผย|ปกปิด|ลับ/.test(file));
}

export function disclosedDocs(item: ListedCase): string[] {
  const rows = openDocs(item);
  return rows.length ? rows : item.documents.slice(0, 1);
}

function seeds(cases: ListedCase[]): InfoRequest[] {
  const pool = cases.filter((item) => openDocs(item).length > 0);
  const rows: InfoRequest[] = [];
  const a = pool.find((item) => item.status.includes('ประกาศ'));
  if (a) {
    const docs = disclosedDocs(a);
    rows.push({
      id: `seed-docs-${a.id}`,
      caseId: a.id,
      measure: a.measure,
      items: docs,
      sentOn: '02/06/2569',
      state: 'docs',
      seen: true,
      letter: { ...blankLetter('ขอข้อมูลข่าวสารฉบับเปิดเผย', `Case ID ${caseNumberLabel(a)}`), date: '02/06/2569', no: 'ที่ 2569/011' },
      feeDue: '09/06/2569',
      paidOn: '05/06/2569',
      proof: 'หลักฐานการชำระค่าธรรมเนียม.pdf',
      docs,
    });
  }
  const b = pool.find((item) => item.id !== a?.id);
  if (b) {
    rows.push({
      id: `seed-fee-${b.id}`,
      caseId: b.id,
      measure: b.measure,
      items: disclosedDocs(b),
      sentOn: thaiToday(-3),
      state: 'fee',
      seen: true,
      letter: { ...blankLetter('ขอข้อมูลข่าวสารฉบับเปิดเผย', `Case ID ${caseNumberLabel(b)}`), date: thaiToday(-3), no: 'ที่ 2569/012' },
      feeDue: thaiToday(4),
    });
  }
  return rows;
}

export function readInfoRequests(cases: ListedCase[]): InfoRequest[] {
  let rows: InfoRequest[] | null = null;
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null') as InfoRequest[] | null;
    if (Array.isArray(raw)) rows = raw;
  } catch {
    rows = null;
  }
  if (!rows) {
    rows = seeds(cases);
    localStorage.setItem(key, JSON.stringify(rows));
    return rows;
  }
  // จำลองเจ้าหน้าที่: คำร้องที่ส่งแล้วจะถูกประเมินค่าธรรมเนียมเมื่อเปิดรายการครั้งถัดไป
  let changed = false;
  rows = rows.map((row) => {
    if (row.state !== 'wait') return row;
    changed = true;
    return row.seen ? { ...row, state: 'fee' as InfoState, feeDue: row.feeDue || thaiToday(7) } : { ...row, seen: true };
  });
  if (changed) localStorage.setItem(key, JSON.stringify(rows));
  return rows;
}

export function writeInfoRequests(rows: InfoRequest[]): void {
  localStorage.setItem(key, JSON.stringify(rows));
}
