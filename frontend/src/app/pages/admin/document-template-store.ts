/**
 * แม่แบบเอกสารแบบมีเวอร์ชัน (prototype)
 *
 * กติกา:
 * 1. แต่ละแม่แบบ (code) มีหลาย TemplateVersion
 * 2. มีได้ทีละ 1 draft ที่ยังไม่เผยแพร่
 * 3. publish() ทำให้เวอร์ชันนั้นเป็น published และเลขเวอร์ชันเก่าเป็น superseded
 * 4. resolveLatestPublished(code) ใช้ตอน "ดึงไปใช้งาน" — ได้เฉพาะเวอร์ชันเผยแพร่ล่าสุด
 * 5. เมื่อสร้างเอกสารจริง ต้อง snapshot templateVersionId ไว้ที่เอกสาร
 *    (เอกสารเก่าไม่เปลี่ยนตามแม่แบบใหม่)
 */

export type TemplateKind = 'form' | 'notify' | 'meeting' | 'letter';
export type TemplateVersionStatus = 'draft' | 'published' | 'superseded';
export type TemplateActiveStatus = 'active' | 'retired';
export type TemplateReviewStatus = 'wait' | 'pass' | 'fail';
export type TemplateVariableGroup = 'applicant' | 'goods' | 'party' | 'margin' | 'case' | 'pledge' | 'other';

/** ตัวแปร merge ในไฟล์แม่แบบ — ใส่ในเอกสารเป็น {{key}} */
export type TemplateVariable = {
  key: string;
  labelTh: string;
  group: TemplateVariableGroup;
  /** ชี้ฟิลด์ในฟอร์มจริง เช่น por1.company */
  sourceField: string;
  sample: string;
  required: boolean;
  enabled: boolean;
  note: string;
};

export type DocumentTemplate = {
  id: string;
  code: string;
  nameTh: string;
  kind: TemplateKind;
  measures: string[];
  /** คณะประชุม — ใช้กับ meeting */
  bodyHint: string;
  active: TemplateActiveStatus;
  /** ชี้เวอร์ชันที่เผยแพร่ล่าสุด (ว่างถ้ายังไม่เคย publish) */
  latestPublishedVersionId: string;
  /** ตัวแปรที่แม่แบบนี้รองรับ */
  variables: TemplateVariable[];
};

export type TemplateFileRef = {
  fileName: string;
  fileSize: number;
  /** path ใน assets หรือ data URL จากอัปโหลด (prototype) */
  fileUrl: string;
  source: 'asset' | 'upload';
};

export type TemplateVersion = {
  id: string;
  templateId: string;
  version: number;
  status: TemplateVersionStatus;
  note: string;
  publishedAt: string;
  publishedBy: string;
  createdAt: string;
  /** ไฟล์แม่แบบของเวอร์ชันนี้ — บังคับก่อนเผยแพร่ */
  file: TemplateFileRef | null;
  /** ตรวจทานแบบหน้าฉบับร่าง ก่อนเผยแพร่ */
  reviewStatus: TemplateReviewStatus;
  reviewNote: string;
  reviewedAt: string;
};

export type TemplateReviewFinding = {
  title: string;
  detail: string;
  page: string;
  tone: 'ok' | 'issue';
};

export type TemplateUsageSnapshot = {
  templateCode: string;
  templateVersionId: string;
  version: number;
  fileName: string;
  fileUrl: string;
  usedAt: string;
  purpose: string;
};

/**
 * เอกสารตั้งต้นใน assets/templates แยกตามมาตรการ
 * - ad/  ปร.1–5 (+ samples/)
 * - ac/  ปร.6–8
 * - sg/  แบบคำขอ SG
 * ต้นฉบับ Word จาก document/แบบฟอร์ม/มาตรการ *
 */
export type TemplateAssetMeasure = 'ad' | 'ac' | 'sg';

export function templateAssetMeasure(code: string): TemplateAssetMeasure {
  if (code === 'FM-SG-APP' || code.startsWith('FM-SG')) return 'sg';
  if (code === 'FM-POR-6' || code === 'FM-POR-7' || code === 'FM-POR-8') return 'ac';
  return 'ad';
}

export function templateBlankUrl(code: string, fileName: string): string {
  return `assets/templates/${templateAssetMeasure(code)}/${fileName}`;
}

export function templatePreviewUrl(code: string): string {
  return `assets/templates/${templateAssetMeasure(code)}/preview/${code}.html`;
}

/** ตัวอย่างปร.1 จากเคส AD1046 (ฉบับเปิดเผย / PDF อ้างอิง) */
export const POR1_AD_SAMPLE_ASSET = 'assets/templates/ad/samples/FM-POR-1_AD_sample_public.pdf';

/**
 * Master แบบว่างทางการ — คัดลอกจาก document/แบบฟอร์ม/มาตรการ AD|AC|SG
 * ใช้เป็นต้นฉบับตั้งต้นใน wizard (ใส่แบบว่าง / seed เผยแพร่)
 */
export const POR_BLANK_ASSETS = {
  'FM-POR-1': { fileName: 'FM-POR-1_blank.docx', fileSize: 119_685, fileUrl: templateBlankUrl('FM-POR-1', 'FM-POR-1_blank.docx') },
  'FM-POR-2': { fileName: 'FM-POR-2_blank.doc', fileSize: 71_168, fileUrl: templateBlankUrl('FM-POR-2', 'FM-POR-2_blank.doc') },
  'FM-POR-2A': { fileName: 'FM-POR-2A_blank.doc', fileSize: 68_608, fileUrl: templateBlankUrl('FM-POR-2A', 'FM-POR-2A_blank.doc') },
  'FM-POR-3': { fileName: 'FM-POR-3_blank.doc', fileSize: 65_024, fileUrl: templateBlankUrl('FM-POR-3', 'FM-POR-3_blank.doc') },
  'FM-POR-3A': { fileName: 'FM-POR-3A_blank.doc', fileSize: 64_000, fileUrl: templateBlankUrl('FM-POR-3A', 'FM-POR-3A_blank.doc') },
  'FM-POR-4': { fileName: 'FM-POR-4_blank.doc', fileSize: 58_368, fileUrl: templateBlankUrl('FM-POR-4', 'FM-POR-4_blank.doc') },
  'FM-POR-5': { fileName: 'FM-POR-5_blank.doc', fileSize: 62_464, fileUrl: templateBlankUrl('FM-POR-5', 'FM-POR-5_blank.doc') },
  'FM-POR-6': { fileName: 'FM-POR-6_blank.docx', fileSize: 83_258, fileUrl: templateBlankUrl('FM-POR-6', 'FM-POR-6_blank.docx') },
  'FM-POR-7': { fileName: 'FM-POR-7_blank.docx', fileSize: 27_092, fileUrl: templateBlankUrl('FM-POR-7', 'FM-POR-7_blank.docx') },
  'FM-POR-8': { fileName: 'FM-POR-8_blank.docx', fileSize: 29_331, fileUrl: templateBlankUrl('FM-POR-8', 'FM-POR-8_blank.docx') },
  'FM-SG-APP': { fileName: 'FM-SG-APP_blank.docx', fileSize: 38_544, fileUrl: templateBlankUrl('FM-SG-APP', 'FM-SG-APP_blank.docx') },
} as const;

export const POR1_BLANK_ASSET = POR_BLANK_ASSETS['FM-POR-1'].fileUrl;

const storageKey = 'dft-document-templates-v6';
const usageKey = 'dft-document-template-usage-v6';

export type PorBlankCode = keyof typeof POR_BLANK_ASSETS;

export function hasPorBlankAsset(code: string): code is PorBlankCode {
  return Object.prototype.hasOwnProperty.call(POR_BLANK_ASSETS, code);
}

/** ตัวแปรร่วมทุกแบบ ปร. — ผู้ยื่น / สินค้า / คดี / รับรอง */
function recommendedSharedFormVariables(prefix: string): TemplateVariable[] {
  return [
    { key: 'applicant.company', labelTh: 'ชื่อผู้ยื่นคำขอ', group: 'applicant', sourceField: `${prefix}.company`, sample: 'บมจ. สหวิริยาสตีลอินดัสตรี', required: true, enabled: true, note: 'ส่วนผู้ยื่น' },
    { key: 'applicant.address', labelTh: 'ที่อยู่ผู้ยื่น', group: 'applicant', sourceField: `${prefix}.address`, sample: '28/1 อาคารประภาวิทย์ … กรุงเทพฯ 10500', required: true, enabled: true, note: '' },
    { key: 'applicant.phone', labelTh: 'โทรศัพท์', group: 'applicant', sourceField: `${prefix}.phone`, sample: '02-000-0000', required: true, enabled: true, note: '' },
    { key: 'applicant.fax', labelTh: 'โทรสาร', group: 'applicant', sourceField: `${prefix}.fax`, sample: '', required: false, enabled: true, note: '' },
    { key: 'applicant.agent', labelTh: 'ผู้รับมอบอำนาจ', group: 'applicant', sourceField: `${prefix}.agent`, sample: 'นายประกิต กาญจนการไกร', required: false, enabled: true, note: 'กรณียื่นแทน' },
    { key: 'goods.name_th', labelTh: 'ชื่อสินค้า (ไทย)', group: 'goods', sourceField: `${prefix}.goodsDetail`, sample: 'เหล็กแผ่นรีดร้อน', required: true, enabled: true, note: '' },
    { key: 'goods.hs_codes', labelTh: 'พิกัดศุลกากร', group: 'goods', sourceField: `${prefix}.hs`, sample: '7208, 7211, 7225, 7226', required: true, enabled: true, note: '' },
    { key: 'goods.origin_countries', labelTh: 'ประเทศแหล่งกำเนิด', group: 'goods', sourceField: `${prefix}.countries`, sample: 'เวียดนาม, อียิปต์', required: true, enabled: true, note: '' },
    { key: 'case.ref', labelTh: 'เลขที่อ้างอิงคำขอ / เคสฐาน', group: 'case', sourceField: 'filing.ref', sample: 'AD1046', required: true, enabled: true, note: '' },
    { key: 'case.measure', labelTh: 'มาตรการ', group: 'case', sourceField: 'filing.measure', sample: 'AD', required: true, enabled: true, note: 'AD / CVD / SG / AC' },
    { key: 'case.base_ref', labelTh: 'เลขเคสฐาน (ทบทวน)', group: 'case', sourceField: 'filing.baseRef', sample: 'AD1046', required: false, enabled: true, note: 'ใช้เมื่อเป็นคำขอทบทวน' },
    { key: 'pledge.signer', labelTh: 'ผู้ลงนามรับรอง', group: 'pledge', sourceField: `${prefix}.pledgeSigner`, sample: 'นายประกิต กาญจนการไกร', required: true, enabled: true, note: '' },
  ];
}

/** ตัวแปรแนะนำสำหรับ ปร.1 AD — อิงฟิลด์ใน por1-page / เคส AD1046 */
export function recommendedPor1Variables(): TemplateVariable[] {
  return [
    ...recommendedSharedFormVariables('por1'),
    { key: 'applicant.nationality', labelTh: 'สัญชาติ', group: 'applicant', sourceField: 'por1.nationality', sample: 'ไทย', required: false, enabled: true, note: '' },
    { key: 'goods.name_en', labelTh: 'ชื่อสินค้า (อังกฤษ)', group: 'goods', sourceField: 'por1.goodsCompare', sample: 'Hot-rolled steel', required: false, enabled: true, note: '' },
    { key: 'goods.duty_rate', labelTh: 'อัตราอากรขาเข้า', group: 'goods', sourceField: 'por1.dutyRate', sample: '0–5%', required: false, enabled: true, note: '' },
    { key: 'party.domestic_producers', labelTh: 'ผู้ผลิตในประเทศ', group: 'party', sourceField: 'por1.makers', sample: '…', required: false, enabled: true, note: 'ส่วนที่ 3' },
    { key: 'party.foreign_producers', labelTh: 'ผู้ผลิตต่างประเทศ', group: 'party', sourceField: 'por1.parties.producers', sample: '…', required: false, enabled: true, note: '' },
    { key: 'party.importers', labelTh: 'ผู้นำเข้า', group: 'party', sourceField: 'por1.parties.importers', sample: '…', required: false, enabled: true, note: '' },
    { key: 'margin.unit', labelTh: 'หน่วยส่วนต่างราคา', group: 'margin', sourceField: 'por1.marginUnit', sample: 'บาท/ตัน', required: false, enabled: true, note: 'ส่วนที่ 5' },
    { key: 'margin.rows', labelTh: 'ตารางส่วนต่างราคา (รายประเทศ)', group: 'margin', sourceField: 'por1.marginCountries', sample: '[{name, normal, exportPrice, margin, cif, rate}]', required: false, enabled: true, note: 'อาร์เรย์' },
    { key: 'pledge.text', labelTh: 'ข้อความรับรอง', group: 'pledge', sourceField: 'por1.pledgeText', sample: 'ข้าพเจ้า… ขอรับรองว่า…', required: false, enabled: true, note: '' },
  ];
}

/** ตัวแปรแนะนำแบบทบทวน / คืนอากร (ปร.2–5) */
export function recommendedReviewFormVariables(prefix = 'porReview'): TemplateVariable[] {
  return [
    ...recommendedSharedFormVariables(prefix),
    { key: 'review.legal_article', labelTh: 'มาตราที่อ้าง (ม.56/57/58/59)', group: 'case', sourceField: `${prefix}.legalArticle`, sample: 'ม.56', required: true, enabled: true, note: '' },
    { key: 'review.reason', labelTh: 'เหตุผลที่ขอทบทวน', group: 'case', sourceField: `${prefix}.reason`, sample: 'เปลี่ยนแปลงพฤติการณ์…', required: true, enabled: true, note: '' },
    { key: 'duty.period', labelTh: 'ระยะบังคับใช้อากรปัจจุบัน', group: 'case', sourceField: `${prefix}.dutyPeriod`, sample: '5 ปี (ถึง พ.ศ. 2570)', required: false, enabled: true, note: 'ม.57 Sunset' },
  ];
}

export function recommendedVariablesForCode(code: string): TemplateVariable[] {
  if (code === 'FM-POR-1') return recommendedPor1Variables();
  if (
    code === 'FM-POR-2' ||
    code === 'FM-POR-2A' ||
    code === 'FM-POR-3' ||
    code === 'FM-POR-3A' ||
    code === 'FM-POR-4' ||
    code === 'FM-POR-5' ||
    code === 'FM-POR-7' ||
    code === 'FM-POR-8'
  ) {
    return recommendedReviewFormVariables(code.toLowerCase().replace(/-/g, ''));
  }
  return recommendedSharedFormVariables(code.toLowerCase().replace(/-/g, ''));
}

function emptyFile(): TemplateFileRef | null {
  return null;
}

function assetFile(fileName: string, fileSize: number, fileUrl: string): TemplateFileRef {
  return { fileName, fileSize, fileUrl, source: 'asset' };
}

type StoreState = {
  templates: DocumentTemplate[];
  versions: TemplateVersion[];
};

function nowIso(): string {
  return new Date().toISOString();
}

function id(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function baseTpl(
  partial: Omit<DocumentTemplate, 'variables'> & { variables?: TemplateVariable[] },
): DocumentTemplate {
  return { ...partial, variables: partial.variables ?? [] };
}

function seedState(): StoreState {
  const templates: DocumentTemplate[] = [
    baseTpl({
      id: 'tpl-por1',
      code: 'FM-POR-1',
      nameTh: 'ปร.1 คำขอเปิดไต่สวน AD/CVD',
      kind: 'form',
      measures: ['AD', 'CVD'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por1-2',
      variables: recommendedPor1Variables(),
    }),
    baseTpl({
      id: 'tpl-por2',
      code: 'FM-POR-2',
      nameTh: 'ปร.2 ทบทวน ม.56',
      kind: 'form',
      measures: ['AD', 'CVD'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por2-1',
      variables: recommendedReviewFormVariables('por2'),
    }),
    baseTpl({
      id: 'tpl-por2a',
      code: 'FM-POR-2A',
      nameTh: 'ปร.2ก ทบทวน ม.56 (ความตกลง)',
      kind: 'form',
      measures: ['AD', 'CVD'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por2a-1',
      variables: recommendedReviewFormVariables('por2a'),
    }),
    baseTpl({
      id: 'tpl-por3',
      code: 'FM-POR-3',
      nameTh: 'ปร.3 ทบทวน Sunset ม.57',
      kind: 'form',
      measures: ['AD', 'CVD'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por3-1',
      variables: recommendedReviewFormVariables('por3'),
    }),
    baseTpl({
      id: 'tpl-por3a',
      code: 'FM-POR-3A',
      nameTh: 'ปร.3ก ทบทวน ม.57 (ความตกลง)',
      kind: 'form',
      measures: ['AD', 'CVD'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por3a-1',
      variables: recommendedReviewFormVariables('por3a'),
    }),
    baseTpl({
      id: 'tpl-por4',
      code: 'FM-POR-4',
      nameTh: 'ปร.4 ผู้ส่งออกรายใหม่ ม.58',
      kind: 'form',
      measures: ['AD', 'CVD'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por4-1',
      variables: recommendedReviewFormVariables('por4'),
    }),
    baseTpl({
      id: 'tpl-por5',
      code: 'FM-POR-5',
      nameTh: 'ปร.5 ขอคืนอากร ม.59',
      kind: 'form',
      measures: ['AD', 'CVD'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por5-1',
      variables: recommendedReviewFormVariables('por5'),
    }),
    baseTpl({
      id: 'tpl-por6',
      code: 'FM-POR-6',
      nameTh: 'ปร.6 คำขอตอบโต้การหลีกเลี่ยง (AC)',
      kind: 'form',
      measures: ['AC'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por6-1',
      variables: recommendedSharedFormVariables('por6'),
    }),
    baseTpl({
      id: 'tpl-por7',
      code: 'FM-POR-7',
      nameTh: 'ปร.7 ทบทวน AC ม.71/17',
      kind: 'form',
      measures: ['AC'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por7-1',
      variables: recommendedReviewFormVariables('por7'),
    }),
    baseTpl({
      id: 'tpl-por8',
      code: 'FM-POR-8',
      nameTh: 'ปร.8 ขอคืนอากร AC ม.71/18',
      kind: 'form',
      measures: ['AC'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-por8-1',
      variables: recommendedReviewFormVariables('por8'),
    }),
    baseTpl({
      id: 'tpl-sg',
      code: 'FM-SG-APP',
      nameTh: 'แบบคำขอ SG',
      kind: 'form',
      measures: ['SG'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-sg-1',
      variables: recommendedSharedFormVariables('sg'),
    }),
    baseTpl({
      id: 'tpl-qn-dom',
      code: 'FM-QN-DOM',
      nameTh: 'แบบสอบถามผู้ผลิตภายในประเทศ',
      kind: 'form',
      measures: ['AD', 'CVD', 'SG', 'AC'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-qn-dom-2',
    }),
    baseTpl({
      id: 'tpl-qn-exp',
      code: 'FM-QN-EXP',
      nameTh: 'แบบสอบถามผู้ส่งออก (Exporter)',
      kind: 'form',
      measures: ['AD', 'CVD', 'SG'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-qn-exp-1',
    }),
    baseTpl({
      id: 'tpl-fee',
      code: 'NT-FEE-NOTIFY',
      nameTh: 'แจ้งชำระค่าธรรมเนียม',
      kind: 'notify',
      measures: ['AD', 'CVD', 'SG', 'AC'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-fee-1',
    }),
    baseTpl({
      id: 'tpl-open',
      code: 'NT-OPENING',
      nameTh: 'แจ้งเปิดไต่สวน/ทบทวน',
      kind: 'notify',
      measures: ['AD', 'CVD', 'SG', 'AC'],
      bodyHint: '',
      active: 'active',
      latestPublishedVersionId: 'ver-open-2',
    }),
    baseTpl({
      id: 'tpl-invite',
      code: 'MT-INVITE',
      nameTh: 'หนังสือเชิญประชุม',
      kind: 'meeting',
      measures: ['AD', 'CVD', 'SG', 'AC'],
      bodyHint: 'ทตอ./คปป./อนุฯ',
      active: 'active',
      latestPublishedVersionId: 'ver-invite-1',
    }),
    baseTpl({
      id: 'tpl-agenda',
      code: 'MT-AGENDA',
      nameTh: 'ระเบียบวาระ / เล่มวาระ',
      kind: 'meeting',
      measures: ['AD', 'CVD', 'SG', 'AC'],
      bodyHint: 'ทตอ./คปป./อนุฯ',
      active: 'active',
      latestPublishedVersionId: 'ver-agenda-1',
    }),
    baseTpl({
      id: 'tpl-minute',
      code: 'MT-MINUTES',
      nameTh: 'รายงานการประชุม',
      kind: 'meeting',
      measures: ['AD', 'CVD', 'SG', 'AC'],
      bodyHint: 'ทตอ./คปป./อนุฯ',
      active: 'active',
      latestPublishedVersionId: 'ver-minute-1',
    }),
  ];

  const reviewPass = {
    reviewStatus: 'pass' as TemplateReviewStatus,
    reviewNote: 'ตรวจผ่าน (ตัวอย่าง seed)',
    reviewedAt: '2026-12-01T10:00:00.000Z',
  };
  const reviewWait = {
    reviewStatus: 'wait' as TemplateReviewStatus,
    reviewNote: '',
    reviewedAt: '',
  };

  const por1Blank = assetFile(
    POR_BLANK_ASSETS['FM-POR-1'].fileName,
    POR_BLANK_ASSETS['FM-POR-1'].fileSize,
    POR_BLANK_ASSETS['FM-POR-1'].fileUrl,
  );
  const por1PdfSample = assetFile(
    'FM-POR-1_AD_sample_public.pdf',
    555_082,
    POR1_AD_SAMPLE_ASSET,
  );

  function blankOf(code: keyof typeof POR_BLANK_ASSETS): TemplateFileRef {
    const row = POR_BLANK_ASSETS[code];
    return assetFile(row.fileName, row.fileSize, row.fileUrl);
  }

  const versions: TemplateVersion[] = [
    {
      id: 'ver-por1-1',
      templateId: 'tpl-por1',
      version: 1,
      status: 'superseded',
      note: 'อ้างอิงฉบับกรอกจากเคส AD1046 (PDF)',
      publishedAt: '2026-10-01T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-09-20T09:00:00.000Z',
      file: por1PdfSample,
      ...reviewPass,
    },
    {
      id: 'ver-por1-2',
      templateId: 'tpl-por1',
      version: 2,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AD',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-28T10:00:00.000Z',
      file: por1Blank,
      ...reviewPass,
    },
    {
      id: 'ver-por2-1',
      templateId: 'tpl-por2',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AD',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-28T10:00:00.000Z',
      file: blankOf('FM-POR-2'),
      ...reviewPass,
    },
    {
      id: 'ver-por2a-1',
      templateId: 'tpl-por2a',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AD',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-28T10:00:00.000Z',
      file: blankOf('FM-POR-2A'),
      ...reviewPass,
    },
    {
      id: 'ver-por3-1',
      templateId: 'tpl-por3',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AD',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-28T10:00:00.000Z',
      file: blankOf('FM-POR-3'),
      ...reviewPass,
    },
    {
      id: 'ver-por3a-1',
      templateId: 'tpl-por3a',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AD',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-28T10:00:00.000Z',
      file: blankOf('FM-POR-3A'),
      ...reviewPass,
    },
    {
      id: 'ver-por4-1',
      templateId: 'tpl-por4',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AD',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-28T10:00:00.000Z',
      file: blankOf('FM-POR-4'),
      ...reviewPass,
    },
    {
      id: 'ver-por5-1',
      templateId: 'tpl-por5',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AD',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-28T10:00:00.000Z',
      file: blankOf('FM-POR-5'),
      ...reviewPass,
    },
    {
      id: 'ver-por6-1',
      templateId: 'tpl-por6',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AC',
      publishedAt: '2026-12-16T04:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-12-16T04:00:00.000Z',
      file: blankOf('FM-POR-6'),
      ...reviewPass,
    },
    {
      id: 'ver-por7-1',
      templateId: 'tpl-por7',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AC',
      publishedAt: '2026-12-16T04:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-12-16T04:00:00.000Z',
      file: blankOf('FM-POR-7'),
      ...reviewPass,
    },
    {
      id: 'ver-por8-1',
      templateId: 'tpl-por8',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ AC',
      publishedAt: '2026-12-16T04:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-12-16T04:00:00.000Z',
      file: blankOf('FM-POR-8'),
      ...reviewPass,
    },
    {
      id: 'ver-sg-1',
      templateId: 'tpl-sg',
      version: 1,
      status: 'published',
      note: 'Master จาก document/แบบฟอร์ม/มาตรการ SG',
      publishedAt: '2026-12-16T04:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-12-16T04:00:00.000Z',
      file: blankOf('FM-SG-APP'),
      ...reviewPass,
    },
    {
      id: 'ver-qn-dom-1',
      templateId: 'tpl-qn-dom',
      version: 1,
      status: 'superseded',
      note: 'ชุดแรก',
      publishedAt: '2026-09-01T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-08-20T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-qn-dom-2',
      templateId: 'tpl-qn-dom',
      version: 2,
      status: 'published',
      note: 'เพิ่มตารางแนบ xls',
      publishedAt: '2026-12-05T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-12-01T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-qn-exp-1',
      templateId: 'tpl-qn-exp',
      version: 1,
      status: 'published',
      note: 'Exporter + Appendix',
      publishedAt: '2026-11-20T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-11-18T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-fee-1',
      templateId: 'tpl-fee',
      version: 1,
      status: 'published',
      note: 'FEE_NOTIFY',
      publishedAt: '2026-10-10T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-10-08T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-open-1',
      templateId: 'tpl-open',
      version: 1,
      status: 'superseded',
      note: 'เวอร์ชันแรก',
      publishedAt: '2026-09-15T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-09-10T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-open-2',
      templateId: 'tpl-open',
      version: 2,
      status: 'published',
      note: 'ปรับข้อความ Pre-notify',
      publishedAt: '2026-12-08T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-12-06T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-invite-1',
      templateId: 'tpl-invite',
      version: 1,
      status: 'published',
      note: 'จากโฟลเดอร์ 74 หนังสือเชิญประชุม',
      publishedAt: '2026-11-01T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-10-28T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-agenda-1',
      templateId: 'tpl-agenda',
      version: 1,
      status: 'published',
      note: 'หน้าปก + วาระ 1-2-4',
      publishedAt: '2026-11-01T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-10-28T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
    {
      id: 'ver-minute-1',
      templateId: 'tpl-minute',
      version: 1,
      status: 'published',
      note: 'รายงานการประชุมมาตรฐาน',
      publishedAt: '2026-11-01T09:00:00.000Z',
      publishedBy: 'admin',
      createdAt: '2026-10-28T09:00:00.000Z',
      file: emptyFile(),
      ...reviewWait,
    },
  ];

  return { templates, versions };
}

function readState(): StoreState {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || 'null') as StoreState | null;
    if (!raw?.templates?.length) {
      const seed = seedState();
      writeState(seed);
      return seed;
    }
    return raw;
  } catch {
    const seed = seedState();
    writeState(seed);
    return seed;
  }
}

function writeState(state: StoreState): void {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

export function listTemplates(kind?: TemplateKind): DocumentTemplate[] {
  const rows = readState().templates;
  return kind ? rows.filter((row) => row.kind === kind) : rows;
}

export function listVersions(templateId: string): TemplateVersion[] {
  return readState()
    .versions.filter((row) => row.templateId === templateId)
    .sort((a, b) => b.version - a.version);
}

export function getTemplate(code: string): DocumentTemplate | null {
  return readState().templates.find((row) => row.code === code) ?? null;
}

/** ดึงเวอร์ชันที่เผยแพร่ล่าสุดเท่านั้น — ใช้ตอนสร้างเอกสาร/ส่งฟอร์ม */
export function resolveLatestPublished(code: string): { template: DocumentTemplate; version: TemplateVersion } | null {
  const state = readState();
  const template = state.templates.find((row) => row.code === code && row.active === 'active');
  if (!template?.latestPublishedVersionId) return null;
  const version = state.versions.find(
    (row) => row.id === template.latestPublishedVersionId && row.status === 'published',
  );
  if (!version) return null;
  return { template, version };
}

/** สร้างเอกสารจากแม่แบบ — snapshot เวอร์ชันที่ใช้จริง */
export function useLatestTemplate(code: string, purpose: string): TemplateUsageSnapshot | null {
  const resolved = resolveLatestPublished(code);
  if (!resolved) return null;
  if (!resolved.version.file?.fileUrl) return null;
  const snap: TemplateUsageSnapshot = {
    templateCode: resolved.template.code,
    templateVersionId: resolved.version.id,
    version: resolved.version.version,
    fileName: resolved.version.file.fileName,
    fileUrl: resolved.version.file.fileUrl,
    usedAt: nowIso(),
    purpose,
  };
  const history = readUsage();
  history.unshift(snap);
  localStorage.setItem(usageKey, JSON.stringify(history.slice(0, 100)));
  return snap;
}

export function readUsage(): TemplateUsageSnapshot[] {
  try {
    return (JSON.parse(localStorage.getItem(usageKey) || '[]') as TemplateUsageSnapshot[]) || [];
  } catch {
    return [];
  }
}

export function createDraftVersion(templateId: string, note: string): TemplateVersion | null {
  const state = readState();
  const template = state.templates.find((row) => row.id === templateId);
  if (!template) return null;
  if (state.versions.some((row) => row.templateId === templateId && row.status === 'draft')) {
    return null;
  }
  const max = state.versions
    .filter((row) => row.templateId === templateId)
    .reduce((n, row) => Math.max(n, row.version), 0);
  const draft: TemplateVersion = {
    id: id('ver'),
    templateId,
    version: max + 1,
    status: 'draft',
    note: note.trim() || `ร่างเวอร์ชัน ${max + 1}`,
    publishedAt: '',
    publishedBy: '',
    createdAt: nowIso(),
    file: null,
    reviewStatus: 'wait',
    reviewNote: '',
    reviewedAt: '',
  };
  state.versions.push(draft);
  writeState(state);
  return draft;
}

export function attachFileToVersion(versionId: string, file: TemplateFileRef): TemplateVersion | null {
  const state = readState();
  const version = state.versions.find((row) => row.id === versionId);
  if (!version || version.status !== 'draft') return null;
  version.file = file;
  version.reviewStatus = 'wait';
  version.reviewNote = '';
  version.reviewedAt = '';
  if (!version.note.includes(file.fileName)) {
    version.note = version.note ? `${version.note} · ไฟล์ ${file.fileName}` : `ไฟล์ ${file.fileName}`;
  }
  writeState(state);
  return version;
}

/** ใส่แบบฟอร์มว่างทางการ Word ปร.1 เข้าร่าง */
export function attachPor1BlankToDraft(versionId: string): TemplateVersion | null {
  const row = POR_BLANK_ASSETS['FM-POR-1'];
  return attachFileToVersion(versionId, assetFile(row.fileName, row.fileSize, row.fileUrl));
}

/** ใส่ PDF ตัวอย่างที่กรอกแล้วจาก AD1046 (อ้างอิง ไม่ใช่แม่แบบเติมค่า) */
export function attachPor1PdfSampleToDraft(versionId: string): TemplateVersion | null {
  return attachFileToVersion(
    versionId,
    assetFile('FM-POR-1_AD_sample_public.pdf', 555_082, POR1_AD_SAMPLE_ASSET),
  );
}

/** @deprecated ใช้ attachPor1BlankToDraft */
export function attachPor1SampleToDraft(versionId: string): TemplateVersion | null {
  return attachPor1BlankToDraft(versionId);
}

export function attachBlankPorToDraft(versionId: string, code: keyof typeof POR_BLANK_ASSETS): TemplateVersion | null {
  const row = POR_BLANK_ASSETS[code];
  return attachFileToVersion(versionId, assetFile(row.fileName, row.fileSize, row.fileUrl));
}

export function publishVersion(versionId: string, actor = 'admin'): { ok: true; version: TemplateVersion } | { ok: false; reason: string } {
  const state = readState();
  const version = state.versions.find((row) => row.id === versionId);
  if (!version || version.status !== 'draft') {
    return { ok: false, reason: 'เผยแพร่ไม่ได้ — ต้องเป็นสถานะร่างเท่านั้น' };
  }
  if (!version.file?.fileUrl) {
    return { ok: false, reason: 'ต้องอัปโหลดไฟล์แม่แบบในร่างก่อน จึงจะเผยแพร่ได้' };
  }
  if (version.reviewStatus !== 'pass') {
    return { ok: false, reason: 'ต้องตรวจทานผ่าน (เหมือนหน้าฉบับร่าง) ก่อนเผยแพร่' };
  }
  const template = state.templates.find((row) => row.id === version.templateId);
  const needsVars = !!template && (template.code === 'FM-POR-1' || (template.variables || []).length > 0);
  if (needsVars && !(template?.variables || []).some((v) => v.enabled)) {
    return { ok: false, reason: 'ต้องเปิดใช้ตัวแปรแม่แบบอย่างน้อย 1 รายการก่อนเผยแพร่' };
  }
  for (const row of state.versions) {
    if (row.templateId === version.templateId && row.status === 'published') {
      row.status = 'superseded';
    }
  }
  version.status = 'published';
  version.publishedAt = nowIso();
  version.publishedBy = actor;
  if (template) template.latestPublishedVersionId = version.id;
  writeState(state);
  return { ok: true, version };
}

export function listVariables(templateId: string): TemplateVariable[] {
  return readState().templates.find((row) => row.id === templateId)?.variables ?? [];
}

export function applyRecommendedPor1Variables(templateId: string): TemplateVariable[] {
  return applyRecommendedVariables(templateId);
}

/** ใส่ชุดตัวแปรแนะนำตามรหัสแม่แบบ (ปร.1 / ทบทวน ฯลฯ) */
export function applyRecommendedVariables(templateId: string): TemplateVariable[] {
  const state = readState();
  const template = state.templates.find((row) => row.id === templateId);
  if (!template) return [];
  template.variables = recommendedVariablesForCode(template.code);
  writeState(state);
  return template.variables;
}

export function getTemplateById(templateId: string): DocumentTemplate | null {
  return readState().templates.find((row) => row.id === templateId) ?? null;
}

export function setVariableEnabled(templateId: string, key: string, enabled: boolean): TemplateVariable | null {
  const state = readState();
  const template = state.templates.find((row) => row.id === templateId);
  const variable = template?.variables.find((row) => row.key === key);
  if (!variable) return null;
  variable.enabled = enabled;
  writeState(state);
  return variable;
}

export function setVariableRequired(templateId: string, key: string, required: boolean): TemplateVariable | null {
  const state = readState();
  const template = state.templates.find((row) => row.id === templateId);
  const variable = template?.variables.find((row) => row.key === key);
  if (!variable) return null;
  variable.required = required;
  writeState(state);
  return variable;
}

export function upsertVariable(
  templateId: string,
  input: Pick<TemplateVariable, 'key' | 'labelTh' | 'group' | 'sourceField' | 'sample' | 'required' | 'note'> & {
    enabled?: boolean;
  },
): TemplateVariable | null {
  const state = readState();
  const template = state.templates.find((row) => row.id === templateId);
  if (!template) return null;
  const key = input.key.trim().replace(/^\{\{|\}\}$/g, '');
  if (!key) return null;
  const existing = template.variables.find((row) => row.key === key);
  if (existing) {
    existing.labelTh = input.labelTh.trim() || existing.labelTh;
    existing.group = input.group;
    existing.sourceField = input.sourceField.trim();
    existing.sample = input.sample;
    existing.required = input.required;
    existing.note = input.note;
    if (typeof input.enabled === 'boolean') existing.enabled = input.enabled;
    writeState(state);
    return existing;
  }
  const created: TemplateVariable = {
    key,
    labelTh: input.labelTh.trim() || key,
    group: input.group,
    sourceField: input.sourceField.trim(),
    sample: input.sample,
    required: input.required,
    enabled: input.enabled ?? true,
    note: input.note,
  };
  template.variables.push(created);
  writeState(state);
  return created;
}

export function removeVariable(templateId: string, key: string): boolean {
  const state = readState();
  const template = state.templates.find((row) => row.id === templateId);
  if (!template) return false;
  const before = template.variables.length;
  template.variables = template.variables.filter((row) => row.key !== key);
  writeState(state);
  return template.variables.length < before;
}

/** สร้างผลการตรวจแบบหน้าฉบับร่าง จากสถานะไฟล์ + ตัวแปร */
export function buildReviewFindings(templateId: string, versionId: string): TemplateReviewFinding[] {
  const state = readState();
  const template = state.templates.find((row) => row.id === templateId);
  const version = state.versions.find((row) => row.id === versionId);
  if (!template || !version) return [];

  const findings: TemplateReviewFinding[] = [];
  const hasFile = !!version.file?.fileUrl;
  findings.push({
    title: 'มีไฟล์แม่แบบ',
    detail: hasFile ? `พบไฟล์ ${version.file?.fileName}` : 'ยังไม่มีไฟล์ในเวอร์ชันนี้',
    page: 'ไฟล์',
    tone: hasFile ? 'ok' : 'issue',
  });

  const vars = template.variables || [];
  const enabled = vars.filter((v) => v.enabled);
  const needsVars = template.code.startsWith('FM-POR') || template.code === 'FM-SG-APP' || vars.length > 0;
  findings.push({
    title: 'กำหนดตัวแปรแม่แบบ',
    detail: enabled.length
      ? `เปิดใช้ ${enabled.length} ตัว · บังคับ ${enabled.filter((v) => v.required).length} ตัว`
      : needsVars
        ? 'ยังไม่ได้เปิดใช้ตัวแปร — กด «ใส่ตัวแปรแนะนำ» หรือเพิ่มเอง'
        : 'ยังไม่กำหนดตัวแปร (ยังไม่บังคับกับแม่แบบนี้)',
    page: 'ตัวแปร',
    tone: enabled.length || !needsVars ? 'ok' : 'issue',
  });

  const working = getWorkingHtml(templateId);
  const requiredKeys = enabled.filter((v) => v.required).map((v) => v.key);
  if (working && requiredKeys.length) {
    const placed = countTokensInHtml(working, requiredKeys);
    findings.push({
      title: 'แทรกตัวแปรในเอกสารพรีวิว',
      detail: placed.missing.length
        ? `ยังไม่ได้แทรกตัวบังคับ: ${placed.missing.slice(0, 4).map((k) => tokenOf(k)).join(', ')}${placed.missing.length > 4 ? '…' : ''}`
        : `แทรกตัวบังคับครบ ${placed.found.length} ตัวในเอกสารพรีวิวแล้ว`,
      page: 'ตัวแปร',
      tone: placed.missing.length ? 'issue' : 'ok',
    });
  } else if (enabled.length) {
    findings.push({
      title: 'แทรกตัวแปรในเอกสารพรีวิว',
      detail: 'ยังไม่เปิดเอกสารพรีวิว — ไปขั้นตัวแปรแล้วกด «เปิดดู Master» เพื่อแทรกโทเคนให้ถูกตำแหน่ง',
      page: 'ตัวแปร',
      tone: 'issue',
    });
  }

  const requiredMissingSample = enabled.filter((v) => v.required && !String(v.sample || '').trim());
  findings.push({
    title: 'ค่าตัวอย่างตัวแปรบังคับ',
    detail: !enabled.length
      ? needsVars
        ? 'ยังไม่มีตัวแปรที่เปิดใช้'
        : 'ข้าม — ยังไม่ใช้ตัวแปร'
      : requiredMissingSample.length
        ? `ขาดตัวอย่าง: ${requiredMissingSample.map((v) => v.key).join(', ')}`
        : 'ตัวแปรบังคับมีค่าตัวอย่างครบ',
    page: 'ตัวแปร',
    tone: !enabled.length ? (needsVars ? 'issue' : 'ok') : requiredMissingSample.length ? 'issue' : 'ok',
  });

  const isPdf = !!version.file?.fileName.toLowerCase().endsWith('.pdf');
  findings.push({
    title: 'รูปแบบไฟล์สำหรับตรวจทาน',
    detail: !version.file
      ? 'อัปโหลดไฟล์ก่อน'
      : isPdf
        ? 'เป็น PDF — ดูตัวอย่างในแผงตรวจทานได้'
        : `เป็น ${version.file.fileName.split('.').pop()?.toUpperCase() || 'ไฟล์'} — เปิดแท็บใหม่เพื่อตรวจ`,
    page: 'หน้า 1',
    tone: version.file ? 'ok' : 'issue',
  });

  findings.push({
    title: 'สถานะตรวจทาน',
    detail:
      version.reviewStatus === 'pass'
        ? 'ผ่านแล้ว พร้อมเผยแพร่'
        : version.reviewStatus === 'fail'
          ? version.reviewNote || 'ไม่ผ่าน — ต้องแก้ไข'
          : 'รอตรวจทาน',
    page: 'สรุป',
    tone: version.reviewStatus === 'pass' ? 'ok' : 'issue',
  });

  return findings;
}

export function setVersionReview(
  versionId: string,
  reviewStatus: TemplateReviewStatus,
  reviewNote = '',
): { ok: true; version: TemplateVersion } | { ok: false; reason: string } {
  const state = readState();
  const version = state.versions.find((row) => row.id === versionId);
  if (!version) return { ok: false, reason: 'ไม่พบเวอร์ชัน' };
  if (reviewStatus === 'pass') {
    const gate = canPassReview(version.templateId, versionId);
    if (!gate.ok) return gate;
  }
  version.reviewStatus = reviewStatus;
  version.reviewNote = reviewNote.trim();
  version.reviewedAt = reviewStatus === 'wait' ? '' : nowIso();
  writeState(state);
  return { ok: true, version };
}

/** ผ่านตรวจได้เมื่อไม่มี finding ที่เป็น issue (ยกเว้นสถานะเอง) */
export function canPassReview(templateId: string, versionId: string): { ok: true } | { ok: false; reason: string } {
  const findings = buildReviewFindings(templateId, versionId).filter((f) => f.title !== 'สถานะตรวจทาน');
  const issue = findings.find((f) => f.tone === 'issue');
  if (issue) return { ok: false, reason: issue.detail };
  return { ok: true };
}

export function reviewStatusLabel(status: TemplateReviewStatus): string {
  if (status === 'pass') return 'ตรวจผ่าน';
  if (status === 'fail') return 'ไม่ผ่าน';
  return 'รอตรวจทาน';
}

export function variableGroupLabel(group: TemplateVariableGroup): string {
  if (group === 'applicant') return 'ผู้ยื่น';
  if (group === 'goods') return 'สินค้า';
  if (group === 'party') return 'คู่กรณี';
  if (group === 'margin') return 'ส่วนต่างราคา';
  if (group === 'case') return 'คดี/มาตรการ';
  if (group === 'pledge') return 'คำรับรอง';
  return 'อื่น ๆ';
}

export function tokenOf(key: string): string {
  return `{{${key}}}`;
}

/** อ่านค่าตาม path เช่น por1.company หรือ por1.parties.producers */
export function readSourcePath(bag: unknown, path: string): string {
  if (!path.trim()) return '';
  const parts = path.split('.').map((p) => p.trim()).filter(Boolean);
  let cur: unknown = bag;
  for (const part of parts) {
    if (cur == null || typeof cur !== 'object') return '';
    cur = (cur as Record<string, unknown>)[part];
  }
  if (cur == null) return '';
  if (typeof cur === 'string' || typeof cur === 'number' || typeof cur === 'boolean') return String(cur);
  if (Array.isArray(cur)) {
    return cur
      .map((row) => {
        if (typeof row === 'string') return row;
        if (row && typeof row === 'object' && 'name' in row) return String((row as { name?: string }).name || '');
        try {
          return JSON.stringify(row);
        } catch {
          return '';
        }
      })
      .filter(Boolean)
      .join(', ');
  }
  try {
    return JSON.stringify(cur);
  } catch {
    return '';
  }
}

/**
 * สร้างแผนที่ key → ค่า จากฟอร์มจริง ตาม sourceField ของแต่ละตัวแปร
 * ใช้ตอนดึงข้อมูลที่กรอกไปแทน {{key}} ในแม่แบบ
 */
export function buildMergeValues(
  variables: TemplateVariable[],
  formBag: unknown,
  fallback?: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of variables) {
    if (!row.enabled) continue;
    const fromForm = readSourcePath(formBag, row.sourceField).trim();
    const fromFallback = (fallback?.[row.key] ?? '').trim();
    const sample = (row.sample || '').trim();
    out[row.key] = fromForm || fromFallback || sample || '';
  }
  return out;
}

/** แทน {{key}} ใน HTML ด้วยค่าที่ merge แล้ว — ไม่แตะโทเคนที่ไม่มีค่าถ้า keepMissing */
export function mergeTemplateHtml(
  html: string,
  valuesByKey: Record<string, string>,
  opts?: { keepMissing?: boolean },
): string {
  return String(html || '').replace(/\{\{\s*([^}]+?)\s*\}\}/g, (full, rawKey: string) => {
    const key = String(rawKey).trim();
    if (Object.prototype.hasOwnProperty.call(valuesByKey, key)) {
      return valuesByKey[key] ?? '';
    }
    return opts?.keepMissing === false ? '' : full;
  });
}

/** HTML พรีวิวจาก Master — ใช้เปิดดูและแทรกตัวแปรในหน้า (iframe เต็มเอกสาร) */
export function masterPreviewHtmlUrl(code: string): string {
  return templatePreviewUrl(code);
}

/** ไฟล์ Word/Doc ต้นฉบับว่าง — เปิดเทียบ 100% กับต้นแบบ */
export function masterBlankFileUrl(code: string): string | null {
  if (!hasPorBlankAsset(code)) return null;
  return POR_BLANK_ASSETS[code as PorBlankCode].fileUrl;
}

/**
 * เก็บ HTML ทั้งเอกสาร (DOCTYPE+head+body) เพื่อให้สไตล์ Word ใช้งานได้เหมือนต้นแบบ
 * และแทนอักขระ Wingdings ที่เบราว์เซอร์ไม่มีฟอนต์
 */
export function normalizeMasterHtml(raw: string): string {
  let html = String(raw || '');
  const wingdings: Array<[string, string]> = [
    ['\uf0a3', '☐'],
    ['\uf052', '☑'],
    ['\uf0fe', '☑'],
    ['\uf063', '☐'],
    ['\uf0a8', '☐'],
    ['\uf0fc', '✓'],
    ['\uf0b3', '☐'],
    ['\uf0ee', '☐'],
  ];
  for (const [from, to] of wingdings) {
    html = html.split(from).join(to);
  }

  const fidelity = `<style id="dft-master-fidelity">
@page { size: A4; margin: 20mm 18mm; }
html, body {
  margin: 0;
  padding: 0;
  background: #ffffff;
  color: #000000;
}
body {
  box-sizing: border-box;
  width: 210mm;
  min-height: 297mm;
  padding: 20mm 18mm;
}
body, p, td, th, div, span, li {
  font-family: "TH Sarabun New", "TH SarabunPSK", "Cordia New", "Angsana New", "Times New Roman", Times, serif !important;
}
table { border-collapse: collapse; max-width: 100%; }
.Apple-tab-span { white-space: pre; }
.Apple-converted-space { white-space: pre-wrap; }
span.s8 { font-family: "Segoe UI Symbol", "Apple Symbols", sans-serif !important; }
</style>`;

  if (!html.includes('id="dft-master-fidelity"')) {
    if (/<\/head>/i.test(html)) {
      html = html.replace(/<\/head>/i, `${fidelity}</head>`);
    } else if (/<body[^>]*>/i.test(html)) {
      html = html.replace(/<body([^>]*)>/i, `<head>${fidelity}</head><body$1>`);
    } else {
      html = `<!DOCTYPE html><html><head><meta charset="utf-8">${fidelity}</head><body>${html}</body></html>`;
    }
  }
  return html;
}

const workingHtmlKey = 'dft-template-working-html-v5';

type WorkingHtmlMap = Record<string, string>;

function readWorkingHtmlMap(): WorkingHtmlMap {
  try {
    return (JSON.parse(localStorage.getItem(workingHtmlKey) || '{}') as WorkingHtmlMap) || {};
  } catch {
    return {};
  }
}

export function getWorkingHtml(templateId: string): string {
  return readWorkingHtmlMap()[templateId] || '';
}

export function setWorkingHtml(templateId: string, html: string): void {
  const map = readWorkingHtmlMap();
  map[templateId] = html;
  localStorage.setItem(workingHtmlKey, JSON.stringify(map));
}

export function clearWorkingHtml(templateId?: string): void {
  if (!templateId) {
    localStorage.removeItem(workingHtmlKey);
    return;
  }
  const map = readWorkingHtmlMap();
  delete map[templateId];
  localStorage.setItem(workingHtmlKey, JSON.stringify(map));
}

/** นับโทเคน {{key}} ที่อยู่ใน HTML ทำงาน */
export function countTokensInHtml(html: string, keys: string[]): { found: string[]; missing: string[] } {
  const found: string[] = [];
  const missing: string[] = [];
  for (const key of keys) {
    if (html.includes(tokenOf(key))) found.push(key);
    else missing.push(key);
  }
  return { found, missing };
}

export function draftOf(templateId: string): TemplateVersion | null {
  return readState().versions.find((row) => row.templateId === templateId && row.status === 'draft') ?? null;
}

export function resetDocumentTemplates(): StoreState {
  const seed = seedState();
  writeState(seed);
  localStorage.removeItem(usageKey);
  clearWorkingHtml();
  return seed;
}

export function versionStatusLabel(status: TemplateVersionStatus): string {
  if (status === 'published') return 'เผยแพร่แล้ว (ล่าสุดที่ใช้ได้)';
  if (status === 'draft') return 'ร่าง — ยังไม่ถูกดึงไปใช้';
  return 'ถูกแทนที่';
}

export function kindLabel(kind: TemplateKind): string {
  if (kind === 'form') return 'ฟอร์ม';
  if (kind === 'notify') return 'แจ้งเตือน';
  if (kind === 'meeting') return 'ประชุม บท.';
  return 'หนังสือ';
}
