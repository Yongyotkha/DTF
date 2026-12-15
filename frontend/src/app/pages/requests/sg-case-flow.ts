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
    outcomeText:
      'ยุติการไต่สวน — คปป. มติ 9 ส.ค. 2564 · ประกาศ คปป. บน ThaiTR 4 ก.ย. 2564 (ยุติ ไม่มีการใช้มาตรการ) · อากร 0% · ไม่ใช้มาตรการชั่วคราว — แฟ้ม One Touch/42_SG/SG1006 + ThaiTR SG1006',
    filedOn: '24/01/2563',
    completeOn: '08/05/2563',
    acceptOn: '13/08/2563',
    openOn: '19/09/2563',
    qnOn: '30/10/2563',
    hearingOn: '18/06/2564',
    visitOn: '01/04/2564',
    prelimOn: '06/05/2564',
    draftOn: '17/05/2564',
    finalOn: '04/09/2564',
    amendRounds: [
      {
        pass: 1,
        noticedOn: '05/03/2563',
        dueOn: '05/04/2563',
        letterName: 'หนังสือแก้ไขคำขอฟอยล์อะลูมิเนียม ครั้งที่ 1.pdf',
        note: 'ยื่น 24 ม.ค. 2563 แล้วยังไม่ครบ — แจ้งแก้ไขครั้งที่ 1 (ตามรายงานอนุฯ คปป. 2/2564)',
      },
      {
        pass: 2,
        noticedOn: '10/04/2563',
        dueOn: '08/05/2563',
        letterName: 'หนังสือแก้ไขคำขอฟอยล์อะลูมิเนียม ครั้งที่ 2.pdf',
        note: 'แก้ไขครั้งที่ 2 แล้วส่งคำขอฉบับสมบูรณ์ 8 พ.ค. 2563',
      },
    ],
    filingRounds: [
      { round: 1, on: '24/01/2563', state: 'revision', folder: 'ยื่นคำขอครั้งแรก (24 ม.ค. 2563)' },
      { round: 2, on: '08/05/2563', state: 'review', folder: '1. คำขอ (ฉบับเปิดเผย).pdf — ฉบับสมบูรณ์ 8 พ.ค. 2563' },
    ],
    annex: [
      { group: 'แบบคำขอ', name: '1. คำขอ (ฉบับเปิดเผย).pdf' },
      { group: 'รับคำขอ', name: 'รับคำขอ - คปป. ครั้งที่ 3-2563 (2 มิ.ย. 63) — ให้ตรวจข้อมูลเพิ่ม (ยังไม่เปิด)' },
      { group: 'เปิดไต่สวน', name: '1. วาระ อนุ คปป - คำขอเปิดการไต่สวน 10 สค 63' },
      { group: 'เปิดไต่สวน', name: '2. วาระ คปป - คำขอเปิดการไต่สวน 13 สค 63 (คปป. 4/2563 — มีมติเปิดไต่สวน)' },
      { group: 'เปิดไต่สวน', name: '2. ประกาศเปิดไต่สวน.pdf (9 ก.ย. 2563 · ราชกิจจาฯ 18 ก.ย. 2563)' },
      { group: 'เอกสารประกอบ', name: 'รายชื่ออุตสาหกรรมภายใน+ผู้นำเข้า Aluminium Foil ในไทย (พี่กุ้ง).xlsx' },
      { group: 'แบบสอบถาม', name: '2.1 / 2.2 / 2.3 แบบสอบถามผู้ผลิต · ผู้นำเข้า-ผู้ใช้ · ผู้ส่งออก' },
      { group: 'ตรวจข้อเท็จจริง', name: 'โรงงานวโรปกรณ์ 1–2 เม.ย. 2564 · Zoom นิคเค/UACJ/ดิงลี/ดิงเฮง 21 เม.ย. 2564' },
      { group: 'ร่างผล', name: '3. วาระ อนุ คปป - ร่างผลการไต่สวน 6 พค 64' },
      { group: 'ร่างผล', name: '3. รายละเอียดข้อเท็จจริงฯ ร่างผล.pdf' },
      { group: 'ร่างผล', name: '4. วาระ คปป - ร่างผลการไต่สวน 17 พค 64 (+ ขยายไต่สวน 90 วัน)' },
      { group: 'Hearing ร่างผล', name: 'หนังสือแจ้งผลไต่สวน / Hearing · Zoom 18 มิ.ย. 2564' },
      { group: 'ชั้นที่สุด', name: 'อนุฯ คปป. 2/2564 (13 ก.ค. 2564) · คปป. 2/2564 (9 ส.ค. 2564) — ยุติ' },
      { group: 'ชั้นที่สุด', name: '4. ประกาศยุติการไต่สวน.pdf' },
      { group: 'ชั้นที่สุด', name: 'ประกาศ คปป. สินค้าฟอยล์ฯ (กม. ตรวจร่างแล้ว) - กันยายน 2564.docx' },
      { group: 'WTO', name: 'N9THA2.pdf' },
    ],
  },
  sg1004: {
    id: 'sg1004',
    code: 'SG1004',
    review: true,
    outcome: 'no-renew',
    outcomeText:
      'ทบทวนขยายเวลาครั้งที่ 2 — ไม่ขยาย/ไม่ต่ออายุมาตรการปกป้องเหล็กแผ่นรีดร้อนไม่เจือ (มติอนุฯ คปป. 2/2563 วันที่ 25 พ.ค. 2563) — จากแฟ้ม One Touch/42_SG/SG1004 เท่านั้น',
    filedOn: '27/06/2562',
    completeOn: '31/07/2562',
    acceptOn: '06/01/2563',
    openOn: '09/01/2563',
    qnOn: '17/02/2563',
    hearingOn: '12/02/2563',
    visitOn: '17/04/2563',
    prelimOn: '12/02/2563',
    draftOn: '01/05/2563',
    finalOn: '25/05/2563',
    filingRounds: [
      { round: 1, on: '27/06/2562', state: 'revision', folder: 'แบบคำขอต่ออายุ SG ไม่เจือ 27.06.62 (revised พิกัดสินค้า).doc' },
      {
        round: 2,
        on: '31/07/2562',
        state: 'review',
        folder: 'แบบคำขอต่ออายุ SG ไม่เจือ Rev.02_31.07.62 [ปรับปรุงข้อมูลตามตาราง 5.1]',
      },
    ],
    annex: [
      { group: 'แบบคำขอ', name: 'แบบคำขอต่ออายุ SG ไม่เจือ 27.06.62 (revised พิกัดสินค้า).doc' },
      { group: 'แบบคำขอ', name: 'แบบคำขอต่ออายุ SG ไม่เจือ Rev.02_31.07.62 [ปรับปรุงข้อมูลตามตาราง 5.1].pdf' },
      { group: 'แผนปรับตัว', name: 'แผนปรับตัว SG-เหล็กแผ่นรีดร้อนไม่เจือ' },
      { group: 'เปิดทบทวน', name: 'สรุปมติ คปป ครั้งที่ 1-2563 (6 ม.ค. 2563) — รับคำขอและเปิดทบทวน' },
      { group: 'เปิดทบทวน', name: 'ประกาศราชกิจจาฯ 9 ม.ค. 2563 (มีผล 10 ม.ค. 2563)' },
      { group: 'แบบสอบถาม', name: '7.3/7.4 แบบสอบถามผู้นำเข้า · ข้อมูล + แบบสอบถาม 4 บริษัท (17-02-2563)' },
      { group: 'Hearing', name: 'Hearing เปิดการทบทวนครั้งที่ 2 - SG-เหล็กไม่เจือ - 12 ก.พ. 2563' },
      { group: 'อนุไต่สวน', name: 'ประชุมอนุไต่สวน ครั้งที่ 1-2563 (17 เม.ย. 2563)' },
      { group: 'ร่างผล', name: 'ประชุม คปป. ครั้งที่ 2-2563 (1 พ.ค. 2563)' },
      { group: 'ชั้นที่สุด', name: 'สรุปมติ อนุฯ คปป. ครั้งที่ 2-2563 (25 พ.ค. 2563) — ไม่ขยาย' },
      { group: 'ชั้นที่สุด', name: 'ประกาศผลการทบทวน SG-เหล็กไม่เจือ ครั้งที่ 2 (ไม่ต่ออายุมาตรการ).pdf' },
      { group: 'ชั้นที่สุด', name: 'ประกาศกรมฯ แสดงรายละเอียดผลชั้นที่สุดทบทวน SG เหล็กไม่เจือ ครั้งที่ 2 (ราชกิจจาฯ).PDF' },
    ],
  },
  sg1003: {
    id: 'sg1003',
    code: 'SG1003',
    review: true,
    outcome: 'no-renew',
    outcomeText:
      'ทบทวนขยายเวลาครั้งที่ 2 — ไม่ขยายการบังคับใช้มาตรการปกป้อง มีผล 27 ก.พ. 2562 (ThaiTR: ยุติ · อากร 0%) — จากแฟ้ม One Touch/42_SG/SG1003 เท่านั้น',
    filedOn: '02/02/2561',
    completeOn: '07/03/2561',
    acceptOn: '18/06/2561',
    openOn: '03/07/2561',
    qnOn: '14/08/2561',
    hearingOn: '25/01/2562',
    visitOn: '29/10/2561',
    prelimOn: '13/11/2561',
    draftOn: '09/01/2562',
    finalOn: '27/02/2562',
    filingRounds: [
      {
        round: 1,
        on: '02/02/2561',
        state: 'revision',
        folder: '1. รับคำขอ/ใช้งาน/แบบคำขอ (ยื่น 2 ก.พ. 2561)',
      },
      {
        round: 2,
        on: '07/03/2561',
        state: 'review',
        folder: '1. รับคำขอ/ใช้งาน — ส่งเอกสารเพิ่มเติม 7 มี.ค. 2561',
      },
      {
        round: 3,
        on: '03/07/2561',
        state: 'review',
        folder: '2. เปิดไต่สวน/แบบคำขอ (Non-Confidential) แก้ไข 2_030761',
      },
    ],
    annex: [
      { group: 'แบบคำขอ', name: 'แบบคำขอ ฉบับเปิดเผย (ต่ออายุ)_แก้ไข 2_030761.doc' },
      { group: 'แผนปรับตัว', name: 'แผนปรับตัวปี 2562-2565 (SSI / GST / GJS / SPM)' },
      { group: 'งบการเงิน', name: 'งบการเงิน SSI / GSteel / GJ / SPM (โฟลเดอร์ 1. รับคำขอ/ใช้งาน)' },
      { group: 'เปิดทบทวน', name: 'ประกาศกรมฯ_เปิดไต่สวน.pdf' },
      { group: 'เปิดทบทวน', name: 'ประกาศในราชกิจจานุเบกษา เล่ม ๑๓๕ ตอนพิเศษ ๑๕๔ ง ลงวันที่ ๓ กรกฎาคม ๒๕๖๑.doc' },
      { group: 'แบบสอบถาม', name: '2. เปิดไต่สวน/Questionnaire' },
      { group: 'ตรวจข้อเท็จจริง', name: '2. เปิดไต่สวน/Verification · 29 ต.ค.–13 พ.ย. 2561 (อุตสาหกรรมภายใน 4 ราย)' },
      { group: 'แถลงการณ์', name: '2. เปิดไต่สวน/Public Hearing · 4. ชั้นที่สุด/Public Hearing' },
      { group: 'ระหว่างเคส', name: 'ถอนชื่ออียิปต์ออกจากรายชื่อ ปท. กำลังพัฒนา (ไม่ใช่ผลชั้นที่สุด)' },
      { group: 'ร่างผล', name: '3. ร่างผลฯ/แจ้ง WTO Notification · Final Disclosure 9–11 ม.ค. 2562' },
      { group: 'ชั้นที่สุด', name: 'รายละเอียดข้อมูลข้อเท็จจริง ผลชั้นที่สุด.docx — ไม่ขยาย มีผล 27 ก.พ. 2562' },
      { group: 'ชั้นที่สุด', name: 'แจ้งผลชั้นที่สุด_ผู้ส่งออก (Nippon / JFE / Kobe / Nisshin / Erdemir)' },
    ],
  },
  sg1008: {
    id: 'sg1008',
    code: 'SG1008',
    review: false,
    outcome: 'pending',
    outcomeText:
      'เปิดไต่สวนแล้ว — อยู่ขั้นแบบสอบถาม/รับคำตอบผู้มีส่วนได้เสีย (แฟ้ม 11. คำตอบแบบสอบถาม) ยังไม่มีผลขั้นต้น–ชั้นที่สุดในโฟลเดอร์',
    filedOn: '21/01/2568',
    completeOn: '26/08/2568',
    acceptOn: '15/09/2568',
    openOn: '15/09/2568',
    qnOn: '16/10/2568',
    prelimOn: '',
    draftOn: '',
    finalOn: '',
    amendRounds: [
      {
        pass: 1,
        noticedOn: '03/02/2568',
        dueOn: '25/02/2568',
        letterName: 'นส ขอให้แก้ไขเพิ่มเติม_SG_PP.pdf',
        note: 'ตรวจคำขอ PP แล้วยังไม่ครบ — แจ้งแก้ไขเพิ่มเติมครั้งที่ 1 (Sub 1 · ร่าง 3 ก.พ. 2568)',
      },
      {
        pass: 2,
        noticedOn: '10/04/2568',
        dueOn: '30/04/2568',
        letterName: 'หนังสือขอเอกสารเพิ่มเติม ครั้งที่ 2',
        note: 'ตรวจหลัง Sub 1 แล้วยังไม่ครบ — แจ้งแก้ไขครั้งที่ 2 (USB_amended2_10.04.2025) ก่อนฉบับสมบูรณ์ 26 ส.ค. 2568',
      },
    ],
    filingRounds: [
      { round: 1, on: '21/01/2568', state: 'revision', folder: '1. คำขอ (21มค68)' },
      { round: 2, on: '25/02/2568', state: 'revision', folder: '2. คำขอ (แก้ไขครั้งที่ 1)' },
      { round: 3, on: '10/04/2568', state: 'revision', folder: '3. คำขอ (แก้ไขครั้งที่ 2)' },
      { round: 4, on: '26/08/2568', state: 'review', folder: '4. คำขอฉบับสมบูรณ์ (USB 26 Aug 2025)' },
    ],
    annex: [
      { group: 'หนังสือนำส่ง', name: 'นส. นำส่งคำขอ (ลว 21 ม.ค. 68).pdf' },
      { group: 'แบบคำขอ', name: 'Application_(Final 15 Aug 2025) (NON-Confidential)_V2.docx' },
      { group: 'แบบคำขอ', name: 'Petition_(NON-Confidential) SG-PP.pdf' },
      { group: 'หนังสือมอบอำนาจ', name: 'HMC - POA_amended1.pdf' },
      { group: 'หนังสือมอบอำนาจ', name: 'TPE - POA_amended1.pdf' },
      { group: 'หนังสือมอบอำนาจ', name: 'IRPC - POA_amened1.pdf' },
      { group: 'งบการเงิน', name: 'HMC 2566.pdf' },
      { group: 'งบการเงิน', name: 'TPE 2566.pdf' },
      { group: 'งบการเงิน', name: 'IRPC 2566.pdf' },
      { group: 'แผนปรับตัว', name: 'แผนการปรับตัว_HMC Polymers_Submitted.docx' },
      { group: 'เอกสารประกอบ', name: 'Support 16_Table 4.1_4.1.1.xlsx' },
      { group: 'แบบสอบถาม', name: 'สรุปคำตอบ QN ผู้มีส่วนได้เสีย.xlsx' },
      { group: 'ความเห็น', name: 'อพ.056-2568 -จดหมายแสดงความคิดเห็นการเปิดไต่สวนการนำเข้าสินค้าโพลิโพรพิลีนที่เพิ่มขึ้น.pdf' },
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
