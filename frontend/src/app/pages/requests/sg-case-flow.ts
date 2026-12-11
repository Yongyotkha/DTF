/** ไทม์ไลน์และผลชั้นที่สุดของแต่ละเคส SG — แยกตั้งแต่ยื่นถึงจบ ไม่ปนกัน */

export type SgOutcome = 'terminate' | 'no-renew' | 'renew' | 'continue' | 'pending';

export type SgCaseFlow = {
  id: string;
  code: string;
  review: boolean;
  outcome: SgOutcome;
  outcomeText: string;
  filedOn: string;
  completeOn: string;
  acceptOn: string;
  openOn: string;
  qnOn?: string;
  hearingOn?: string;
  visitOn?: string;
  prelimOn: string;
  draftOn: string;
  finalOn: string;
  amendRounds?: { pass: number; noticedOn: string; dueOn: string; letterName: string; note: string }[];
  filingRounds: { round: number; on: string; state: 'revision' | 'review'; folder: string }[];
  annex?: { group: string; name: string }[];
};

const FLOWS: Record<string, SgCaseFlow> = {
  sg1006: {
    id: 'sg1006',
    code: 'SG1006',
    review: false,
    outcome: 'terminate',
    outcomeText: 'ยุติการไต่สวน — ไม่กำหนดมาตรการปกป้องและไม่เรียกเก็บอากรปกป้อง',
    filedOn: '24/01/2563',
    completeOn: '08/05/2563',
    acceptOn: '02/06/2563',
    openOn: '13/08/2563',
    qnOn: '20/08/2563',
    visitOn: '01/03/2564',
    prelimOn: '15/01/2564',
    draftOn: '17/05/2564',
    finalOn: '31/05/2564',
    amendRounds: [
      {
        pass: 1,
        noticedOn: '05/03/2563',
        dueOn: '05/04/2563',
        letterName: 'หนังสือแก้ไขคำขอฟอยล์อะลูมิเนียม ครั้งที่ 1.pdf',
        note: 'ตรวจคำขอมาตรการปกป้องฟอยล์อะลูมิเนียมแล้วยังไม่ครบ — แจ้งแก้ไขเพิ่มเติมครั้งที่ 1',
      },
      {
        pass: 2,
        noticedOn: '10/04/2563',
        dueOn: '08/05/2563',
        letterName: 'หนังสือแก้ไขคำขอฟอยล์อะลูมิเนียม ครั้งที่ 2.pdf',
        note: 'ตรวจคำขอที่แก้ไขครั้งที่ 1 แล้วยังไม่ครบ — แจ้งแก้ไขครั้งที่ 2 ก่อนส่งฉบับสมบูรณ์ 8 พ.ค. 2563',
      },
    ],
    filingRounds: [
      { round: 1, on: '24/01/2563', state: 'revision', folder: '1. แบบคำขอครั้งที่ 1 (24มค63)' },
      { round: 2, on: '08/05/2563', state: 'review', folder: '2. คำขอฉบับสมบูรณ์หลังแก้ไข 2 ครั้ง (8พค63)' },
    ],
    annex: [
      { group: 'แบบคำขอ', name: '1. คำขอ (ฉบับเปิดเผย).pdf' },
      { group: 'เอกสารประกอบ', name: 'รายชื่ออุตสาหกรรมภายใน+ผู้นำเข้า Aluminium Foil ในไทย (พี่กุ้ง).xlsx' },
      { group: 'แบบสอบถาม', name: '2.1 แบบสอบถามสำหรับผู้ผลิตในประเทศ.doc' },
      { group: 'แบบสอบถาม', name: '2.2 แบบสอบถามสำหรับผู้นำเข้า-ผู้ใช้ในประเทศ.docx' },
      { group: 'แบบสอบถาม', name: '2.3 แบบสอบถามสำหรับผู้ส่งออกต่างประเทศ.docx' },
    ],
  },
  sg1004: {
    id: 'sg1004',
    code: 'SG1004',
    review: true,
    outcome: 'no-renew',
    outcomeText: 'ประกาศผลการทบทวน — ไม่ต่ออายุมาตรการปกป้องเหล็กแผ่นรีดร้อนไม่เจือ',
    filedOn: '27/06/2562',
    completeOn: '27/06/2562',
    acceptOn: '06/01/2563',
    openOn: '06/01/2563',
    qnOn: '20/01/2563',
    hearingOn: '12/02/2563',
    visitOn: '01/03/2563',
    prelimOn: '12/02/2563',
    draftOn: '01/05/2563',
    finalOn: '15/05/2563',
    filingRounds: [
      { round: 1, on: '27/06/2562', state: 'review', folder: '1. แบบคำขอต่ออายุมาตรการปกป้อง (27มิย62)' },
    ],
    annex: [
      { group: 'แบบคำขอ', name: 'แบบคำขอต่ออายุมาตรการปกป้อง 27/06/2562.pdf' },
      { group: 'แผนปรับตัว', name: 'แผนปรับตัวเหล็กแผ่นรีดร้อนไม่เจือ.pdf' },
      { group: 'แบบสอบถาม', name: 'แบบสอบถามผู้มีส่วนได้เสีย SG1004.pdf' },
    ],
  },
  sg1003: {
    id: 'sg1003',
    code: 'SG1003',
    review: true,
    outcome: 'continue',
    outcomeText:
      'ประกาศผลการทบทวนครั้งที่ 2 — ถอนชื่ออียิปต์จากรายชื่อประเทศกำลังพัฒนา และแจ้งผลชั้นที่สุดถึงผู้ส่งออก/สถานทูต',
    filedOn: '03/07/2561',
    completeOn: '03/07/2561',
    acceptOn: '15/08/2561',
    openOn: '15/08/2561',
    qnOn: '01/09/2561',
    hearingOn: '20/11/2561',
    visitOn: '15/10/2561',
    prelimOn: '10/11/2561',
    draftOn: '15/12/2561',
    finalOn: '28/12/2561',
    filingRounds: [
      {
        round: 1,
        on: '03/07/2561',
        state: 'review',
        folder: '1. คำขอทบทวนครั้งที่ 2 ฉบับเปิดเผยแก้ไขครั้งที่ 2 (3กค61)',
      },
    ],
    annex: [
      { group: 'แบบคำขอ', name: 'คำขอทบทวนครั้งที่ 2 ฉบับเปิดเผย แก้ไขครั้งที่ 2 วันที่ 03/07/2561.pdf' },
      { group: 'แผนปรับตัว', name: 'แผนปรับตัวเหล็กแผ่นรีดร้อนเจือ.pdf' },
      { group: 'แบบสอบถาม', name: 'แบบสอบถามผู้มีส่วนได้เสีย SG1003.pdf' },
    ],
  },
  sg1008: {
    id: 'sg1008',
    code: 'SG1008',
    review: false,
    outcome: 'pending',
    outcomeText: 'อยู่ขั้นตรวจสอบคำขอ — ยังไม่เปิดไต่สวนตามแฟ้มจริง',
    filedOn: '21/01/2568',
    completeOn: '26/08/2568',
    acceptOn: '',
    openOn: '',
    prelimOn: '',
    draftOn: '',
    finalOn: '',
    amendRounds: [
      {
        pass: 1,
        noticedOn: '10/03/2568',
        dueOn: '30/04/2568',
        letterName: 'นส ขอให้แก้ไขเพิ่มเติม_SG_PP.pdf',
        note: 'ตรวจคำขอมาตรการปกป้องสินค้า PP แล้วยังไม่ครบ — แจ้งแก้ไขเพิ่มเติมครั้งที่ 1 (Sub 1)',
      },
      {
        pass: 2,
        noticedOn: '15/06/2568',
        dueOn: '31/07/2568',
        letterName: 'นส ขอให้แก้ไขเพิ่มเติม ครั้งที่ 2 (SG-PP).pdf',
        note: 'ตรวจคำขอหลัง Sub 1 แล้วยังไม่ครบ — แจ้งแก้ไขเพิ่มเติมครั้งที่ 2 (Sub 2) ก่อนส่งฉบับสมบูรณ์ 26 ส.ค. 2568',
      },
    ],
    filingRounds: [
      { round: 1, on: '21/01/2568', state: 'revision', folder: '1. แบบคำขอครั้งที่ 1 (21มค68)' },
      { round: 2, on: '26/08/2568', state: 'review', folder: '2. คำขอฉบับสมบูรณ์หลัง Sub 1–2 (26สค68)' },
    ],
    annex: [
      { group: 'หนังสือมอบอำนาจ', name: 'HMC - POA_amended1.pdf' },
      { group: 'หนังสือมอบอำนาจ', name: 'TPE - POA_amended1.pdf' },
      { group: 'หนังสือมอบอำนาจ', name: 'IRPC - POA_amened1.pdf' },
      { group: 'งบการเงิน', name: 'HMC 2566.pdf' },
      { group: 'งบการเงิน', name: 'TPE 2566.pdf' },
      { group: 'งบการเงิน', name: 'IRPC 2566.pdf' },
      { group: 'แผนปรับตัว', name: 'แผนการปรับตัว_HMC Polymers_Submitted.docx' },
      { group: 'เอกสารประกอบ', name: 'Support 16_Table 4.1_4.1.1.xlsx' },
      { group: 'เอกสารประกอบ', name: 'Petition_(NON-Confidential) SG-PP.pdf' },
    ],
  },
};

export function sgCaseFlowOf(idOrCode: string): SgCaseFlow | null {
  const key = idOrCode.trim();
  return FLOWS[key] ?? FLOWS[key.toLowerCase()] ?? FLOWS[`sg${key.replace(/^SG/i, '').toLowerCase()}`] ?? null;
}

export function sgOutcomeStopsDuty(outcome: SgOutcome): boolean {
  return outcome === 'terminate' || outcome === 'no-renew' || outcome === 'pending';
}
