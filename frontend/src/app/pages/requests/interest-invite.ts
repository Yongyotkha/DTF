const joinedKey = 'dft-interest-joined';

export type JoinedInterest = { caseId: string; name: string; org: string; username?: string };
export type InterestKind = 'importer' | 'domestic' | 'exporter' | 'agency';
export type InterestFilingStatus = 'pending' | 'fix' | 'conditional' | 'approved';
/** ขั้นที่ลงทะเบียน: ขั้นเปิดไต่สวน (ประกาศ/แถลงการณ์) หรือรอบร่างผลสิ้นสุด */
export type InterestPhase = 'inquiry' | 'draft';
/** จุดประสงค์ที่ผู้ลงทะเบียนแจ้งเข้ามาในระบบแทนกระดาษ */
export type InterestPurpose = 'hearing' | 'opinion' | 'questionnaire' | 'news';
export const interestPurposeLabel: Record<InterestPurpose, string> = {
  hearing: 'ขอเข้าร่วมแถลงการณ์',
  opinion: 'ส่งความเห็นเป็นหนังสือ',
  questionnaire: 'ขอรับแบบสอบถาม',
  news: 'รับข่าวสาร',
};
export const interestPurposes: InterestPurpose[] = ['hearing', 'opinion', 'questionnaire', 'news'];
export type InterestFiling = {
  id: string;
  caseId: string;
  /** ไม่ระบุ = ขั้นเปิดไต่สวน (ข้อมูลรุ่นก่อน) */
  phase?: InterestPhase;
  /** ไม่ระบุ = ข้อมูลรุ่นก่อนที่ยังไม่เก็บจุดประสงค์ */
  purposes?: InterestPurpose[];
  window: 'open' | 'late';
  name: string;
  taxId: string;
  kinds: InterestKind[];
  acceptDocs: boolean;
  signed: boolean;
  receipt: string;
  acting: boolean;
  company: string;
  companyKinds: InterestKind[];
  companyReceipt: string;
  status: InterestFilingStatus;
  group: InterestKind | '';
  fixNote: string;
  fixDue: string;
  /** ไม่ระบุ = ลงทะเบียนเองผ่านระบบ, outside = เจ้าหน้าที่คีย์ให้จากผู้ที่ติดต่อนอกระบบ */
  via?: InterestVia;
  /** ผู้ติดต่อของรายที่คีย์นอกระบบ */
  contact?: string;
  contactTel?: string;
  /** แถลงด้วย หรือเข้าร่วมเฉยๆ */
  speak?: boolean;
  headcount?: number;
  /** หนังสือมอบอำนาจที่สแกนแนบ (ชื่อไฟล์) และวันที่ใช้ ตอนลงทะเบียนครั้งเดียว */
  poaFile?: string;
  poaDate?: string;
  /** ไฟล์อื่นที่สแกนแนบ */
  files?: string[];
  note?: string;
  /** ประเภทผู้มีส่วนได้เสียตามฟอร์มลงทะเบียนใน e-TR (เลือกได้หลายประเภท) */
  partyTypes?: string[];
  phone?: string;
  /** ไฟล์ Digital Signature ของบริษัท (.p12) และรหัสสำหรับตรวจสอบ */
  p12?: string[];
  verifyCode?: string;
};

/** ประเภทผู้มีส่วนได้เสียตามหน้าจอลงทะเบียน e-TR คู่มือข้อ 5 พร้อมกลุ่มที่เจ้าหน้าที่ใช้จัดกลุ่ม */
export const partyTypeChoices: { label: string; kind: InterestKind }[] = [
  { label: 'ผู้ผลิตภายในประเทศ', kind: 'domestic' },
  { label: 'ผู้ผลิต/ผู้ส่งออกจากต่างประเทศ', kind: 'exporter' },
  { label: 'ผู้นำเข้า/ผู้ใช้ในประเทศ', kind: 'importer' },
  { label: 'รัฐบาลของประเทศแหล่งกำเนิด/ผู้ส่งออก', kind: 'agency' },
  { label: 'กลุ่มอุตสาหกรรมและสมาคมที่เกี่ยวข้อง (ผู้ผลิตในประเทศ)', kind: 'domestic' },
  { label: 'กลุ่มอุตสาหกรรมและสมาคมที่เกี่ยวข้อง (ผู้นำเข้า/ผู้ใช้)', kind: 'importer' },
  { label: 'ผู้ประกอบสินค้าตามมาตรา 71/1', kind: 'domestic' },
];

export type InterestVia = 'system' | 'outside';

/** แสดงเป็นข้อความ ไม่ใช้สีแยก */
export function interestViaLabel(via: InterestVia | undefined): string {
  return via === 'outside' ? 'นอกระบบ' : 'ในระบบ';
}

// เก็บใน localStorage เพื่อให้หน้าลงทะเบียนของผู้มีส่วนได้เสียกับหน้าเจ้าหน้าที่ใช้ข้อมูลชุดเดียวกันข้ามแท็บ
const filingKey = 'dft-interest-filings';

export function interestKindLabel(kind: InterestKind): string {
  if (kind === 'importer') return 'ผู้นำเข้า';
  if (kind === 'domestic') return 'อุตสาหกรรมภายใน';
  if (kind === 'exporter') return 'ผู้ส่งออก';
  return 'หน่วยงานที่เกี่ยวข้อง';
}

export function readInterestFilings(): InterestFiling[] {
  try {
    const value = JSON.parse(localStorage.getItem(filingKey) || '[]') as InterestFiling[];
    return Array.isArray(value) ? value.filter((item) => item?.id && item.caseId && item.name) : [];
  } catch {
    return [];
  }
}

export function saveInterestFiling(row: InterestFiling): void {
  const rows = readInterestFilings().filter((item) => item.id !== row.id);
  rows.push(row);
  localStorage.setItem(filingKey, JSON.stringify(rows));
}

export function updateInterestFiling(id: string, patch: Partial<InterestFiling>): void {
  const rows = readInterestFilings().map((item) => (item.id === id ? { ...item, ...patch } : item));
  localStorage.setItem(filingKey, JSON.stringify(rows));
}

export function removeInterestFilings(idPrefix: string): void {
  const rows = readInterestFilings().filter((item) => !item.id.startsWith(idPrefix));
  localStorage.setItem(filingKey, JSON.stringify(rows));
}

export function filingsFor(caseId: string): InterestFiling[] {
  return readInterestFilings().filter((item) => item.caseId === caseId);
}

export function invitePath(caseId: string): string {
  return `/join/${encodeURIComponent(caseId)}`;
}

export function rememberJoined(party: JoinedInterest): void {
  const rows = readJoined().filter((item) => !(item.caseId === party.caseId && item.name === party.name));
  rows.push(party);
  localStorage.setItem(joinedKey, JSON.stringify(rows));
}

export function joinedFor(caseId: string): JoinedInterest[] {
  return readJoined().filter((item) => item.caseId === caseId);
}

export function joinedCaseIds(username: string): Set<string> | null {
  if (!username) return null;
  const rows = readJoined().filter((item) => item.username === username);
  if (!rows.length) return null;
  return new Set(rows.map((item) => item.caseId));
}

function readJoined(): JoinedInterest[] {
  try {
    const value = JSON.parse(localStorage.getItem(joinedKey) || '[]') as JoinedInterest[];
    return Array.isArray(value) ? value.filter((item) => item?.caseId && item?.name) : [];
  } catch {
    return [];
  }
}
