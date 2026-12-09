import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectorRef, Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DftButton } from '../../button/button';
import { ThaiDateField } from '../../fields/thai-date-field';
import { FilingTabs } from './filing-tabs';
import { FilledUpload } from './filled-upload';
import { fillApplicant, fillKnown, valueIsWrong, wrongHint } from './form-extract';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag } from '../../status-tag/status-tag';
import { StepsMenuSection } from '../../steps-menu/steps-menu';
import { TopHeader } from '../../top-header/top-header';
import { dutyFromEntry, filingMeasureTitle } from './filing-intent';
import { downloadFormTemplate } from './form-template';
import { caseForForm, measureInForce, type ListedCase, type MeasureInForce } from './request-cases';
import { filingRefId } from './case-status';

const liveRefId = filingRefId;

/** สถานะการตรวจสอบคำขอ ปร. 2 ใช้ลำดับเดียวกับการยื่นครั้งแรก (ตรวจ 3 รอบ ไม่ผ่าน แล้วรอบที่ 4 ผ่าน) */
type FlowCheck = { label: string; pass: boolean; note: string; detail: string; place: string; step: string };
type FlowState = { state: 'checking' | 'fix' | 'receive'; round: number; passed: boolean; items: FlowCheck[]; until: number; official?: { on: string; eoffice: string } };

/** ลำดับหลังยื่นแบบทางการ ตามแผนภาพขั้นตอนการยื่นคำขอและตรวจสอบ (การทบทวน 56) */
const afterOfficialStages = [
  'งานสารบรรณลงเลขรับ และส่งเข้า e-Office',
  'ผู้อำนวยการกองมอบหมายงาน',
  'หัวหน้ากลุ่มมอบหมายงาน',
  'เจ้าหน้าที่ตรวจสอบและอนุมัติ',
  'เปิดไต่สวน (Ref Case ID)',
];

const flowKey = 'dft-por2-flow';
const checkLevels = ['ความครบถ้วน', 'ความสอดคล้อง', 'ความถูกต้องตามเงื่อนไข'];
const roundFindings: { place: string; step: string; title: string; detail: string }[][] = [
  [
    { place: 'ส่วนที่ 1 ผู้ยื่นคำขอ', step: 'ข้อมูลและเอกสารประกอบ', title: 'ยังไม่ได้แนบหนังสือรับรองบริษัทและงบการเงินของผู้ยื่น', detail: 'แนบหนังสือรับรองบริษัทและงบการเงินที่ผู้สอบบัญชีรับรองในหัวข้อ ข้อมูลและเอกสารประกอบ' },
    { place: 'ส่วนที่ 2 รายการที่ขอให้ทบทวน', step: 'สินค้า ประกาศ และเหตุที่เปลี่ยนแปลง', title: 'ประกาศที่ใช้ไม่ตรงกับเลขที่ประกาศของมาตรการ', detail: 'ตรวจเลขที่และวันที่ประกาศให้ตรงกับประกาศที่ใช้บังคับ' },
    { place: 'ส่วนที่ 3 วัตถุประสงค์การทบทวน', step: 'วัตถุประสงค์และพยานหลักฐาน', title: 'ยังไม่แนบพยานหลักฐานการเปลี่ยนแปลงให้ครบ', detail: 'แนบพยานหลักฐานตามข้อ 2 ให้ครบทุกรายการที่เลือก' },
  ],
  [
    { place: 'ส่วนที่ 4 คำรับรองและลงนาม', step: 'คำรับรองและลงนาม', title: 'ยังไม่ได้แนบรูปตราประทับบริษัท', detail: 'แนบไฟล์ตราประทับบริษัทในส่วนคำรับรองและลงนาม' },
    { place: 'หนังสือนำส่ง', step: 'หนังสือนำส่ง', title: 'เลขที่หนังสือนำส่งไม่ตรงกับเอกสารแนบ', detail: 'ตรวจเลขที่และวันที่หนังสือนำส่งให้ตรงกับหนังสือที่ลงนามแล้ว' },
    { place: 'ส่วนที่ 1 ผู้ยื่นคำขอ', step: 'ข้อมูลและเอกสารประกอบ', title: 'ข้อมูลติดต่อผู้ยื่นยังไม่ครบ', detail: 'กรอกเบอร์โทรศัพท์และไปรษณีย์อิเล็กทรอนิกส์ของผู้ยื่นให้ครบ' },
  ],
  [
    { place: 'เอกสารผนวก', step: 'เอกสารผนวก', title: 'ภาคผนวกพิกัดศุลกากรยังไม่ใช่ฉบับที่ใช้บังคับ', detail: 'เปลี่ยนไฟล์พิกัดศุลกากรเป็นฉบับที่ใช้บังคับของปีนั้น' },
    { place: 'ส่วนที่ 2 รายการที่ขอให้ทบทวน', step: 'สินค้า ประกาศ และเหตุที่เปลี่ยนแปลง', title: 'ยังไม่ระบุเหตุที่เปลี่ยนแปลงให้ครบ', detail: 'เลือกเหตุที่เปลี่ยนแปลงทั้งหมดที่คำขอต้องการให้พิจารณา' },
    { place: 'เอกสารอื่นๆ', step: 'เอกสารอื่นๆ', title: 'ไฟล์ข้อมูลประกอบส่วนที่ 4-5 ยังไม่ได้แนบ', detail: 'แนบไฟล์ข้อมูลประกอบมูลค่าปกติและราคาส่งออกในหัวข้อเอกสารอื่นๆ' },
  ],
];

function readFlow(): FlowState | null {
  try {
    const raw = sessionStorage.getItem(flowKey);
    return raw ? (JSON.parse(raw) as FlowState) : null;
  } catch {
    return null;
  }
}

function writeFlow(value: FlowState): void {
  sessionStorage.setItem(flowKey, JSON.stringify(value));
}
import { scrollFormToTop } from './form-scroll';

type DocKind = 'letter' | 'form';

/** บล็อกเอกสารแบบ Word ตามรูปแบบฉบับปกปิดของแบบ ปร. (เหมือน por1) */
type PorWordBlock =
  | { kind: 'head'; title: string; lines: string[] }
  | { kind: 'measure'; ad: boolean; cvd: boolean }
  | { kind: 'section'; text: string }
  | { kind: 'item'; text: string }
  | { kind: 'fill'; label: string; value: string }
  | { kind: 'check'; on: boolean; label: string }
  | { kind: 'para'; text: string }
  | { kind: 'sign'; name: string; role: string; date: string };

/** ข้อความคำรับรองเดียวกับส่วนที่ 4 ของแบบ */
const pledgeText = 'ข้าพเจ้าขอรับรองว่า ข้อความข้างต้นนี้ตลอดจนข้อความในเอกสารผนวกที่แนบและเอกสารหลักฐานที่นำมาประกอบคำขอฉบับนี้เป็นความจริงและถูกต้องทุกประการ และหากข้อมูลและเอกสารหลักฐานที่ปรากฏในคำขอฉบับนี้เป็นข้อมูลเท็จ ข้าพเจ้าขอรับผิดตามกฎหมายแต่เพียงผู้เดียวและขอรับรองว่าข้าพเจ้าได้รับมอบหมายให้ดำเนินการแทนผู้ร้องเรียนรายอื่นดังกล่าวในฐานะผู้ยื่นคำขอ';

type DocItem = { key: string; title: string; hint?: string; required?: boolean; excel?: boolean };

type Applicant = {
  open: boolean;
  filing: '' | 'self' | 'behalf';
  behalf: string;
  specify: string;
  name: string;
  nation: string;
  address: string;
  province: string;
  district: string;
  subdistrict: string;
  postcode: string;
  phone: string;
  fax: string;
  email: string;
  foreign: boolean;
  files: Record<string, string>;
};

const behalfLeft = [
  { value: 'government', label: 'รัฐบาลของประเทศแหล่งกำเนิดหรือประเทศผู้ส่งออก' },
  { value: 'partial', label: 'ผู้ผลิตภายในประเทศบางส่วน' },
  { value: 'exporter', label: 'ผู้ส่งออกจากต่างประเทศ' },
  { value: 'other', label: 'บุคคลอื่นตามที่รัฐมนตรีว่าการกระทรวงพาณิชย์ประกาศกำหนด' },
];

const behalfRight = [
  { value: 'all', label: 'ผู้ผลิตภายในประเทศทั้งหมด' },
  { value: 'foreign', label: 'ผู้ผลิตในต่างประเทศ' },
  { value: 'importer', label: 'ผู้นำเข้าในประเทศ' },
];

const mainDocs: DocItem[] = [
  { key: 'proxy', title: 'ผู้ยื่นคำขอกระทำการแทน', excel: true },
  { key: 'cert', title: '(1) หนังสือรับรองบริษัท', required: true },
  { key: 'finance', title: '(2) งบการเงินที่ผู้สอบบัญชีรับอนุญาตรับรอง', required: true },
  { key: 'power', title: '(3) หนังสือมอบอำนาจ' },
  { key: 'goods', title: '(4) รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย' },
];

/** ยื่นในนามของตนเอง แบบกำหนดให้แสดงเพียง 3 รายการ */
const selfDocs: DocItem[] = [
  { key: 'cert', title: '(1) หนังสือรับรองบริษัท', required: true },
  { key: 'finance', title: '(2) งบการเงินที่ผู้สอบบัญชีรับอนุญาตรับรอง', required: true },
  { key: 'goods', title: '(3) รายการสินค้าที่ผลิตและ/หรือจำหน่าย' },
];

const foreignDocs: DocItem[] = [
  {
    key: 'legal',
    title: 'หลักฐานรับรองการเป็นนิติบุคคล',
    hint: '(รับรองโดยโนตารีพับบลิค สถานกงสุลไทย หรือสถานเอกอัครราชทูตไทยประจำประเทศนั้น)',
  },
  { key: 'passport', title: 'สำเนาหนังสือเดินทางของผู้มีอำนาจกระทำการแทนที่ลงชื่อในคำขอ' },
];

function blankApplicant(open = true): Applicant {
  return {
    open,
    filing: '',
    behalf: '',
    specify: '',
    name: '',
    nation: '',
    address: '',
    province: '',
    district: '',
    subdistrict: '',
    postcode: '',
    phone: '',
    fax: '',
    email: '',
    foreign: false,
    files: {},
  };
}

@Component({
  selector: 'app-por2-page',
  imports: [TopHeader, SideNav, RouterLink, DftButton, StatusTag, ThaiDateField, FilledUpload, FilingTabs, NgTemplateOutlet],
  templateUrl: './por2-page.html',
  styleUrl: './por1-page.css',
})
export class Por2Page {
  protected readonly filingTitle = filingMeasureTitle();
  protected readonly measureLocked = dutyFromEntry() !== '';
  protected measure: 'dumping' | 'subsidy' = dutyFromEntry() || 'dumping';
  protected role = '';
  protected step = 'รายละเอียดการใช้มาตรการของสินค้า';
  protected goods = '';
  protected inForce?: MeasureInForce;
  protected notice = '';
  protected readonly changeReasons = [
    { key: 'normal', label: 'มูลค่าปกติ' },
    { key: 'injury', label: 'ความเสียหายของอุตสาหกรรมภายใน' },
    { key: 'exportPrice', label: 'ราคาส่งออก' },
    { key: 'benefit', label: 'ประโยชน์ที่ได้รับจากการอุดหนุน' },
  ] as const;
  protected reasons: Record<string, boolean> = { normal: false, injury: false, exportPrice: false, benefit: false };
  protected aim = '';
  protected evidence = [
    'พยานหลักฐานและข้อมูลรายละเอียดการเปลี่ยนแปลง-1.pdf',
    'พยานหลักฐานและข้อมูลรายละเอียดการเปลี่ยนแปลง-2.pdf',
  ];
  protected evidenceReady = true;
  protected ack = false;
  protected signer = '';
  protected roleTitle = '';
  protected signedOn = '';
  protected signatureUrl = '';
  protected signatureName = '';
  protected annexes: { title: string; hint: string; files: string[] }[] = [
    { title: 'เอกสารผนวก', hint: 'เอกสารผนวกที่อ้างถึงในคำขอและคำรับรอง', files: [] },
  ];
  protected otherDocs: string[] = [];
  protected letterNo = '';
  protected letterDate = '';
  protected letterSubject = '';
  protected letterTo = '';
  protected letterRef = '';
  protected letterBody = '';
  protected letterPurpose = '';
  protected letterSignUrl = '';
  protected letterSignName = '';
  protected letterSigner = '';
  protected letterRole = '';
  protected docView: DocKind | null = null;
  protected docViewFull = false;
  protected issuedDocs: { kind: DocKind; title: string; code: string; at: string }[] = [];
  /** ชื่อหัวข้อสุดท้าย: ฉบับรวมที่ประกอบทุกส่วนเป็นแบบ ปร. 2 ฉบับปกปิด */
  protected readonly fullLabel = 'แบบ ปร. 2 ฉบับปกปิด (รวมทุกส่วน)';
  protected readonly showFullForm = false;
  protected readonly liveRefId = liveRefId;
  protected flow: FlowState | null = readFlow();
  private checkTimer = 0;
  protected letterSealUrl = '';
  protected letterSealName = '';
  protected letterDrafted = false;
  /** เคสที่มีข้อมูลครบทุกส่วนจากแฟ้มจริง แสดงทุกขั้นเป็นสีเขียว */
  private allFilled = false;
  protected reviewOpen = false;
  protected viewing = false;
  /** ฝังในหน้าเจ้าหน้าที่ (route มี data.review): ไม่แสดงหัวเว็บและเมนูซ้ำ และเปิดแบบในโหมดดูเท่านั้น */
  protected embedded = false;
  protected returnCase = '';
  protected caseRef = '';
  protected caseKind = '';
  protected caseNo = '';
  protected uploadOpen = false;
  protected readOn = false;
  protected readonly behalfLeft = behalfLeft;
  protected readonly behalfRight = behalfRight;
  protected readonly foreignDocs = foreignDocs;
  protected origins = '';
  protected applicants: Applicant[] = [
    {
      ...blankApplicant(true),
      filing: 'behalf',
      behalf: 'other',
      foreign: true,
      files: {
        proxy: 'ผู้ยื่นคำขอกระทำการแทน.xls',
        cert: 'หนังสือรับรองบริษัท.pdf',
        finance: 'งบการเงินที่ผู้สอบบัญชีรับอนุญาตรับรอง.pdf',
        power: 'หนังสือมอบอำนาจ.pdf',
        goods: 'รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย.pdf',
        legal: 'หลักฐานรับรองการเป็นนิติบุคคล.pdf',
        passport: 'สำเนาหนังสือเดินทางของผู้มีอำนาจกระทำการแทนที่ลงชื่อในคำขอ.pdf',
      },
    },
    blankApplicant(false),
    blankApplicant(false),
  ];
  protected menu: StepsMenuSection[] = [];

  constructor(
    private readonly view: ChangeDetectorRef,
    route: ActivatedRoute,
  ) {
    const code = route.snapshot.queryParamMap.get('case') ?? '';
    this.returnCase = /^[A-Za-z0-9]+$/.test(code) ? code : '';
    this.embedded = !!route.snapshot.data['review'];
    this.viewing = (route.snapshot.queryParamMap.get('view') === '1' || this.embedded) && !!this.returnCase;
    const item = this.returnCase ? caseForForm(this.returnCase, 'ปร.2') : undefined;
    if (item) this.applyListedCase(item);
    this.menu = this.buildMenu();
    this.armCheck();
  }

  /** กลุ่มแรกคือรายละเอียดมาตรการของเคส ไม่อยู่ใต้ส่วนที่ 1–4 ของแบบ */
  private buildMenu(): StepsMenuSection[] {
    return [
      {
        title: this.caseNo || this.returnCase ? `Case ID ${this.caseNo || this.returnCase}` : 'Case ID ยังไม่ระบุ',
        items: [{ label: 'รายละเอียดการใช้มาตรการของสินค้า', state: 'onclick' }],
      },
      {
        title: '1. ผู้ยื่นคำขอ',
        items: [{ label: 'ข้อมูลและเอกสารประกอบ', state: 'default' }],
      },
      {
        title: '2. รายการที่ขอให้ทบทวน',
        items: [{ label: 'สินค้า ประกาศ และเหตุที่เปลี่ยนแปลง', state: 'default' }],
      },
      {
        title: '3. วัตถุประสงค์การทบทวน',
        items: [{ label: 'วัตถุประสงค์และพยานหลักฐาน', state: 'default' }],
      },
      {
        title: '4. คำรับรอง',
        items: [{ label: 'คำรับรองและลงนาม', state: 'default' }],
      },
      {
        title: 'เอกสารแนบ',
        items: [
          { label: 'หนังสือนำส่ง', state: 'default' },
          { label: 'เอกสารผนวก', state: 'default' },
          { label: 'เอกสารอื่นๆ', state: 'default' },
        ],
      },
      // ซ่อนหัวข้อฉบับรวมไว้ก่อน — เปิดใช้เมื่อพร้อม (ตั้งเป็น true)
      ...(this.showFullForm
        ? [{ title: 'ฉบับรวม', items: [{ label: this.fullLabel, state: 'default' as const }] }]
        : []),
    ];
  }

  /** เปิดแบบตามสำนวนจริงของเคส ไม่ใช้ไฟล์ตัวอย่างที่ไม่ได้มาจากแฟ้ม */
  private applyListedCase(item: ListedCase): void {
    this.caseRef = item.ref;
    this.caseNo = item.code;
    this.caseKind = item.kind;
    this.measure = item.measure.includes('อุดหนุน') ? 'subsidy' : 'dumping';
    this.role = item.id === 'ad102256' ? 'อุตสาหกรรมภายใน' : 'ผู้ผลิตภายในประเทศ';
    this.goods = item.goods;
    this.origins = item.countries.join(', ');
    this.inForce = measureInForce(item);
    this.notice = (this.inForce?.subject ?? item.documents.find((file) => file.includes('ประกาศ')) ?? `${item.kind} ${item.goods}`).slice(0, 200);
    this.reasons = { normal: true, injury: false, exportPrice: true, benefit: false };
    this.aim = 'rate';
    // แบบ ปร.2 เป็นตัวแบบเอง เอกสารแนบคือ แบบ ปร.1 ของเคสนั้น
    this.evidence = item.documents.filter((file) => /แบบ ปร\.\s*1/u.test(file));
    this.evidenceReady = this.evidence.length > 0;
    if (item.id === 'ad102256') {
      // ค่าจาก แบบปร2_GL AD Rate Review CN, KR (ลงวันที่ 28 มี.ค. 2568) ในแฟ้มคำขอครั้งที่ 1
      this.signer = 'นายจิรพล ยิ่งสิทธิสวัสดิ์';
      this.roleTitle = 'Manager Corporate and External Affairs';
      this.signedOn = '28/03/2568';
      this.ack = true;
      // ลายเซ็นจำลอง ใช้แทนรูปลายเซ็นที่แนบจริง (ไม่ใช่ลายเซ็นของบุคคลจริง)
      this.signatureUrl = 'assets/samples/ad1022/por2-sign-jirapon.png';
      this.signatureName = 'ลายเซ็น-จิรพล (จำลอง).png';
      // ไฟล์จริงในแฟ้มคำขอครั้งที่ 1 ของเคส AD1022 มาตรา 56
      this.annexes = [
        {
          title: 'ภาคผนวก ง พิกัดศุลกากร รหัสสถิติ การยกเว้นภาษี',
          hint: 'พิกัดศุลกากร รหัสสถิติ และประกาศลดอัตราภาษี MFN, ACFTA, AKFTA',
          files: [
            'ประกาศพิกัดอัตราศุลกากร ปี 2022_GL Product.pdf',
            'ประกาศพิกัดอัตราศุลกากร ปี 2022_Full.pdf',
            'HS CODE 2022.รหัสสถิติสินค้าเหล็กและเหล็กกล้า_GL Product.pdf',
            'HS CODE 2022.รหัสสถิติสินค้าเหล็กและเหล็กกล้า_FULL.pdf',
            'ประกาศ ลดอัตราภาษี MFN Rate_GL Product.pdf',
            'ประกาศ ลดอัตราภาษี MFN Rate_FULL.pdf',
            'ประกาศ ลดอัตราภาษี ACFTA_GL Product.pdf',
            'ประกาศ ลดอัตราภาษี ACFTA_FULL.pdf',
            'ประกาศ ลดอัตราภาษี AKFTA_GL Product.pdf',
            'ประกาศ ลดอัตราภาษี AKFTA_FULL.pdf',
          ],
        },
        {
          title: 'ภาคผนวก โบรชัวร์',
          hint: 'โบรชัวร์สินค้าที่ผลิตในประเทศ',
          files: ['Brochure BSZ.pdf', 'Brochure JJ.pdf', 'Brochure Zincalume.pdf'],
        },
        {
          title: 'ข้อมูลประกอบ ส่วนที่ 4-5',
          hint: 'ข้อมูลประกอบมูลค่าปกติและราคาส่งออก จีนและเกาหลี',
          files: [
            'ER_XLSX_072024-122024.xlsx',
            'GTA KR HS 721061 Export Jan-Dec 2024_Prepare.xlsx',
            'Baosteel GL Ex-Work Price_ภาษาไทย.pdf',
            '2022.07.27 - PS010727010100701B0001_Korea Metal Journal.pdf',
            'Daily price assessments_12.04.2023_METAL EXPERT.xlsx',
            'International Price_Index_weekly_W2_May_2023_สถาบันเหล็ก.xls',
            '1. South Korea fines steel firms for price-fixing.pdf',
            '2. Watchdog fines Korean steelmakers for price fixing _ Steel Times International.pdf',
            '3. FTC slaps biggest fine on Korean rebar suppliers for price fixing.pdf',
            '4. S Korean pipe producers fixed prices_Fastmarkets AMM.pdf',
            '5. Regulator to file complaints against 4 steelmakers over price fixing.pdf',
            '6. Hyundai Steel, 10 other steelmakers fined for price fixing - The Korea Times.pdf',
          ],
        },
      ];
      // จดหมายนำส่งฉบับจริง (ลงนามโดยรองประธาน) ลงวันที่ 31 มี.ค. 2568 ดูหัวข้อ “หนังสือนำส่ง”
      this.letterNo = 'NSBST- PSD/0002-2568';
      this.letterDate = '31/03/2568';
      this.letterTo = 'อธิบดีกรมการค้าต่างประเทศ';
      this.letterSigner = 'นายภาณุ ตติรัตน์';
      this.letterRole = 'รองประธาน บริษัท เอ็นเอส บลูสโคป (ประเทศไทย) จำกัด';
      this.letterSignUrl = 'assets/samples/ad1022/por2-letter-sign-panu.png';
      this.letterSignName = 'ลายเซ็น-ภาณุ (จำลอง).png';
      // แบบที่เปิดดูจากรายการ แสดงหนังสือที่ยื่นแล้วครบถ้วน ส่วนแบบที่กำลังร่างให้กด “ช่วยร่าง”
      this.draftLetter();
      this.letterDrafted = false;
      this.issuedDocs = [{ kind: 'letter', title: 'หนังสือนำส่ง', code: `หนังสือนำส่ง-${this.letterNo}`, at: `${this.letterDate} น.` }];
      this.issuedDocs = [...this.issuedDocs, { kind: 'form', title: this.fullLabel, code: `ปร. 2 ฉบับปกปิด-${this.caseRef}`, at: `${this.letterDate} น.` }];
      this.allFilled = true;
      this.show(this.step);
      this.otherDocs = [
        '250224 China & Korea Dumping Rate_To DFT.xlsx',
        '250324 เอกสารประกอบส่วนที่ 4-5 GL มูลค่าปกติ ราคาส่งออก_Confidential.docx',
      ];
      this.applicants = [
        {
          ...blankApplicant(true),
          filing: 'self',
          name: 'บริษัท เอ็นเอส บลูสโคป (ประเทศไทย) จำกัด',
          nation: 'ไทย',
          address: '188 อาคารสปริงทาวเวอร์ ชั้น 14 ถนนราชเทวี',
          subdistrict: 'ทุ่งพญาไท',
          district: 'ราชเทวี',
          province: 'กรุงเทพมหานคร',
          postcode: '10400',
          phone: '02-333-3000',
          fax: '02-333-3002',
          email: 'jirapon.yingsittisawad@bluescope.com',
        },
      ];
    }
  }

  /** เอกสารแนบตามประเภทการยื่น ยื่นแทนผู้อื่นต้องแนบรายชื่อและหนังสือมอบอำนาจเพิ่ม */
  protected docsFor(person: Applicant): DocItem[] {
    return person.filing === 'self' ? selfDocs : mainDocs;
  }

  /** หัวข้อในหน้าต่างตรวจสอบ ครบเมื่อเคสมีข้อมูลทุกส่วน */
  protected get checkGroups(): { label: string; ready: boolean }[] {
    const person = this.applicants[0];
    const groups = [
      { label: '1. ผู้ยื่นคำขอ', ready: !!(person?.name.trim() && person.address.trim()) },
      { label: '2. รายการที่ขอให้ทบทวน', ready: !!(this.goods.trim() && this.notice.trim()) },
      { label: '3. วัตถุประสงค์การทบทวน', ready: this.aim !== '' && this.changeReasons.some((reason) => this.reasons[reason.key]) },
      { label: '4. คำรับรองและลงนาม', ready: this.ack && !!this.signatureUrl && !!this.signer.trim() },
      { label: 'หนังสือนำส่ง', ready: !!(this.letterNo.trim() && this.letterBody.trim()) },
    ];
    return groups;
  }

  protected get sectionsReady(): boolean {
    return this.checkGroups.every((group) => group.ready);
  }

  protected openReview(): void {
    if (this.reviewDisabled) return;
    this.reviewOpen = true;
  }

  /** เหมือน por1: ติดตามสถานะแล้วหน้าแบบฟอร์มถูกซ่อน จนกว่าจะกดดูรายละเอียดหรือไปแก้ */
  protected viewingForm = false;
  protected revising = false;
  protected fixesOpen = true;

  protected get showStatus(): boolean {
    return !!this.flow && !this.viewing && !this.viewingForm && !this.revising;
  }

  protected get statusLabel(): string {
    if (this.checking) return 'ตรวจสอบคำขอ';
    if (this.checkFailed) return 'ให้แก้ไข';
    return this.officialDone ? 'ยื่นแบบทางการแล้ว' : 'ผ่านการตรวจสอบ';
  }

  protected get statusTone(): 'info' | 'warning' | 'success' {
    if (this.checkFailed) return 'warning';
    if (this.checking) return 'info';
    return 'success';
  }

  protected get offerConsult(): boolean {
    return this.checkRound >= roundFindings.length;
  }

  protected closeFormView(): void {
    this.viewingForm = false;
    this.view.detectChanges();
  }

  protected get checking(): boolean {
    return this.flow?.state === 'checking';
  }

  protected get checkFailed(): boolean {
    return this.flow?.state === 'fix';
  }

  protected get checkPassed(): boolean {
    return this.flow?.state === 'receive';
  }

  protected get checkRound(): number {
    return this.flow?.round ?? 0;
  }

  protected get failedChecks(): FlowCheck[] {
    return (this.flow?.items ?? []).filter((item) => !item.pass);
  }

  protected get officialDone(): boolean {
    return !!this.flow?.official;
  }

  protected get officialStages(): string[] {
    return afterOfficialStages;
  }

  /** ยืนยันยื่นแบบทางการหลังผ่านการตรวจ ใช้วันที่หนังสือนำส่งของเคสจริง */
  protected confirmOfficial(): void {
    if (!this.flow || this.flow.state === 'checking' || this.flow.official) return;
    this.flow = { ...this.flow, state: 'receive', official: { on: this.letterDate || this.thaiToday(), eoffice: `EO-${this.caseRef || 'ปร.2'}-001` } };
    writeFlow(this.flow);
    this.view.detectChanges();
  }

  private thaiToday(): string {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear() + 543}`;
  }

  protected get reviewDisabled(): boolean {
    return this.flow?.state === 'checking' || this.flow?.state === 'receive';
  }

  /** กดยืนยันยื่นตรวจสอบ เริ่มรอบตรวจถัดไปเหมือนการยื่นครั้งแรก */
  protected confirmReview(): void {
    if (this.reviewDisabled) return;
    this.reviewOpen = false;
    this.revising = false;
    this.viewingForm = false;
    this.flow = { state: 'checking', round: this.checkRound + 1, passed: false, items: [], until: Date.now() + 5000 };
    writeFlow(this.flow);
    this.armCheck();
    this.view.detectChanges();
  }

  /** ไปยังหัวข้อแรกที่ยังไม่ผ่านเพื่อแก้ไข */
  protected fixFirst(): void {
    this.revising = true;
    const first = this.failedChecks[0];
    if (first) this.open(first.step);
  }

  private armCheck(): void {
    window.clearTimeout(this.checkTimer);
    if (this.flow?.state !== 'checking') return;
    const wait = Math.max(0, this.flow.until - Date.now());
    this.checkTimer = window.setTimeout(() => this.finishCheck(), wait);
  }

  private finishCheck(): void {
    const round = this.flow?.round ?? 1;
    const simulateFail = round <= roundFindings.length;
    const findings = roundFindings[round - 1] ?? [];
    const items: FlowCheck[] = checkLevels.map((label, index) => {
      const found = simulateFail ? findings[index] : undefined;
      return found
        ? { label, pass: false, note: found.title, detail: found.detail, place: found.place, step: found.step }
        : { label, pass: true, note: '', detail: 'ผ่านในระดับนี้', place: '', step: '' };
    });
    const passed = items.every((item) => item.pass);
    this.flow = { state: passed ? 'receive' : 'fix', round, passed, items, until: 0 };
    writeFlow(this.flow);
    this.view.detectChanges();
  }

  protected get measureTag(): string {
    return this.measure === 'subsidy' ? 'มาตรการ CVD' : 'มาตรการ AD';
  }

  protected downloadBlankForm(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    downloadFormTemplate('ปร. 2');
  }

  protected openFilledUpload(): void {
    this.uploadOpen = true;
  }
  protected readSpots: { contact: string[]; body: string[] } = { contact: ['ข้อมูลและเอกสารประกอบ'], body: ['สินค้า ประกาศ และเหตุที่เปลี่ยนแปลง'] };

  protected applyRead(): void {
    const host = this as unknown as { applicants?: object[] };
    if (host.applicants?.length) {
      fillApplicant(host.applicants[0]);
      host.applicants = [...host.applicants];
    }
    fillKnown(this);
    const bag = this as unknown as Record<string, unknown>;
    if (typeof bag['goods'] === 'string' && typeof bag['notice'] !== 'string') bag['goods'] = 'เหล็กแผ่น';
    if (bag['measure'] === '') bag['measure'] = 'dumping';
    if (bag['filing'] === '') bag['filing'] = 'self';
    this.readOn = true;
    this.view.detectChanges();
  }

  protected bad(key: string): boolean {
    if (!this.readOn) return false;
    const people = (this as unknown as { applicants?: Record<string, string>[] }).applicants;
    const person = people?.[0];
    const picked = person && Object.prototype.hasOwnProperty.call(person, key) ? person[key] : (this as unknown as Record<string, unknown>)[key];
    return valueIsWrong(key, String(picked ?? ''));
  }

  protected readHint(key: string): string {
    return this.bad(key) ? wrongHint(key) : '';
  }

  protected badSection(id: string): boolean {
    const contact = this.bad('phone') || this.bad('email') || this.bad('agentPhone');
    const body = this.bad('notice') || this.bad('stopReason') || this.bad('tradeName') || this.bad('goods');
    if (this.readSpots.contact.includes(id)) return contact;
    if (this.readSpots.body.includes(id)) return body;
    return false;
  }

  protected get sectionIssue(): string {
    const bag = this as unknown as { section?: string; step?: string };
    const id = bag.section ?? bag.step ?? '';
    if (!this.badSection(id)) return '';
    if (this.readSpots.contact.includes(id)) return 'อ่านเบอร์โทรและอีเมลจากไฟล์ได้ไม่ถูกต้อง';
    return 'ข้อมูลส่วนนี้ไม่ตรงกับไฟล์ต้นฉบับ';
  }


  protected open(label: string, event?: Event): void {
    this.show(label);
    this.view.detectChanges();
    scrollFormToTop(event);
  }

  protected filled(label: string): boolean {
    if (this.allFilled) return true;
    const labels = this.labels();
    return labels.indexOf(label) <= labels.indexOf(this.step);
  }

  protected addApplicant(): void {
    this.applicants = [...this.applicants, blankApplicant(true)];
  }

  protected removeApplicant(index: number): void {
    if (this.applicants.length < 2) return;
    this.applicants = this.applicants.filter((_, item) => item !== index);
  }

  protected toggleApplicant(index: number): void {
    this.applicants = this.applicants.map((person, item) => (item === index ? { ...person, open: !person.open } : person));
  }

  protected setApplicant(index: number, patch: Partial<Applicant>): void {
    this.applicants = this.applicants.map((person, item) => (item === index ? { ...person, ...patch } : person));
  }

  protected pickFile(index: number, key: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const name = input.files?.[0]?.name;
    if (!name) return;
    const person = this.applicants[index];
    this.setApplicant(index, { files: { ...person.files, [key]: name } });
  }

  protected clearFile(index: number, key: string): void {
    const files = { ...this.applicants[index].files };
    delete files[key];
    this.setApplicant(index, { files });
  }

  protected fileIcon(name: string): string {
    return name.endsWith('.xls') || name.endsWith('.xlsx') ? 'assets/icons/por2-xls.svg' : 'assets/icons/por2-pdf.svg';
  }

  protected toggleReason(key: string, checked: boolean): void {
    this.reasons = { ...this.reasons, [key]: checked };
  }

  protected addEvidence(event: Event): void {
    const input = event.target as HTMLInputElement;
    const name = input.files?.[0]?.name;
    if (!name) return;
    this.evidence = [...this.evidence, name];
    input.value = '';
  }

  protected setSignature(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      this.signatureUrl = typeof reader.result === 'string' ? reader.result : '';
      this.signatureName = file.name;
      this.view.detectChanges();
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  /** AI ช่วยร่างหนังสือนำส่งจากข้อมูลเคสและแบบ ปร. 2 ผู้ยื่นตรวจและแก้ไขได้ก่อนลงนาม */
  protected draftLetter(): void {
    const duty = this.measure === 'subsidy' ? 'อากรตอบโต้การอุดหนุน' : 'อากรตอบโต้การทุ่มตลาด';
    const real = this.returnCase !== '' && this.caseRef === 'R6213';
    const goods = real
      ? 'เหล็กแผ่นรีดเย็นชุบหรือเคลือบด้วยโลหะเจือของอะลูมิเนียมและสังกะสีแบบจุ่มร้อน (GL)'
      : this.goods || 'สินค้าที่ได้รับการใช้มาตรการ';
    const origin = real ? 'สาธารณรัฐประชาชนจีน และสาธารณรัฐเกาหลี' : this.origins.replace(/, /g, ' และ ') || 'ประเทศที่ถูกใช้มาตรการ';
    const who = this.applicants[0]?.name.trim() || 'ผู้ยื่นคำขอ';
    this.letterTo = this.letterTo.trim() || 'อธิบดีกรมการค้าต่างประเทศ';
    this.letterSubject = `ขอนำส่งแบบคำขอให้พิจารณาทบทวนความจำเป็นในการใช้บังคับ${duty} ตามมาตรา 56 กรณีสินค้า${goods} ที่มีแหล่งกำเนิดจาก${origin}`;
    this.letterRef = '';
    this.letterBody = real
      ? `ตามที่กรมการค้าต่างประเทศได้มีผลการพิจารณาการทบทวนความจำเป็นในการใช้บังคับ${duty}ต่อไป ตามมาตรา 57 กรณีสินค้า${goods} ที่มีแหล่งกำเนิดจากสาธารณรัฐประชาชนจีน สาธารณรัฐเกาหลี และไต้หวัน เมื่อวันที่ 19 ธันวาคม 2567 ให้ขยายเวลาการใช้มาตรการต่อไปในอัตราเดิมเป็นระยะเวลา 5 ปี ซึ่งผลการทบทวนพบส่วนเหลื่อมการทุ่มตลาดในอัตราร้อยละ 3.94 – 10.18 ของผู้ส่งออกที่ตอบแบบสอบถาม และร้อยละ 12.88 – 94.59 ของรายอื่นๆ ตามรายละเอียดข้อเท็จจริงและข้อกฎหมายอันเป็นสาระสำคัญที่ใช้เป็นพื้นฐานในการพิจารณา\n\nดังนั้น ทางบริษัทจึงมีความประสงค์ขอทบทวนความจำเป็นในการใช้บังคับ${duty} ตามมาตรา 56 ซึ่งตามข้อมูลหลักฐานและรายละเอียดพบถึงความเปลี่ยนแปลงของส่วนเหลื่อมการทุ่มตลาดสำหรับ${origin} ดังเอกสารตามสิ่งที่ส่งมาด้วย\n\nสิ่งที่ส่งมาด้วย\n1. แบบคำขอฉบับปกปิด 1 ชุด\n2. อุปกรณ์บันทึกข้อมูล 1 ชุด\n\nหากทางกองฯ ต้องการข้อมูลเพิ่มเติมสามารถติดต่อได้ที่ นายจิรพล ยิ่งสิทธิสวัสดิ์ อีเมล Jirapon.Yingsittisawad@bluescope.com โทร. 083-8155959`
      : `${who} ขอนำส่งแบบ ปร. 2${this.caseRef ? ' เลขที่อ้างอิง ' + this.caseRef : ''} พร้อมเอกสารประกอบ เพื่อขอให้พิจารณาทบทวนความจำเป็นในการใช้บังคับ${duty}สินค้า${goods} ที่มีแหล่งกำเนิดจาก${origin}\n\nสิ่งที่ส่งมาด้วย\n1. แบบ ปร. 2 และเอกสารประกอบ\n2. อุปกรณ์บันทึกข้อมูล 1 ชุด`;
    this.letterPurpose = `ขอให้พิจารณาทบทวนความจำเป็นในการใช้บังคับ${duty} ตามมาตรา 56 สินค้า${goods}`;
    this.letterDrafted = true;
  }

  protected get letterWhen(): string {
    const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    const [day, month, year] = this.letterDate.split('/');
    const index = Number(month) - 1;
    if (!day || index < 0 || index > 11 || !year) return this.letterDate;
    return `${Number(day)} ${months[index]} ${year}`;
  }

  protected previewDocument(kind: DocKind = 'letter'): void {
    this.docViewFull = false;
    this.docView = kind;
  }

  protected closeDocView(): void {
    this.docView = null;
    this.docViewFull = false;
  }

  /** ออกเอกสารเข้า “เอกสารที่ออก” โดยเก็บเฉพาะฉบับล่าสุดของแต่ละชนิด */
  protected saveDoc(kind: DocKind = 'letter'): void {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    const at = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear() + 543} ${pad(now.getHours())}:${pad(now.getMinutes())} น.`;
    const row = kind === 'letter'
      ? { kind, title: 'หนังสือนำส่ง', code: `หนังสือนำส่ง-${this.caseRef || 'ปร.2'}`, at }
      : { kind, title: this.fullLabel, code: `ปร. 2 ฉบับปกปิด-${this.caseRef || 'ปร.2'}`, at };
    this.issuedDocs = [row, ...this.issuedDocs.filter((item) => item.kind !== kind)];
    this.view.detectChanges();
  }

  protected issuedOf(kind: DocKind): { kind: DocKind; title: string; code: string; at: string }[] {
    return this.issuedDocs.filter((item) => item.kind === kind);
  }

  /** ข้อความสรุปจากแบบ ปร. 2 สำหรับฉบับรวม */
  protected get applicantAddress(): string {
    const person = this.applicants[0];
    if (!person) return '—';
    return [person.address, person.subdistrict, person.district, person.province, person.postcode].filter((part) => part.trim()).join(' ') || '—';
  }

  /** เนื้อหาแบบ ปร. 2 ทั้งฉบับ เรียงตามส่วนที่ 1–4 และเอกสารแนบ */
  protected get formBlocks(): PorWordBlock[] {
    const person = this.applicants[0];
    return [
      { kind: 'head', title: 'แบบ ปร. 2', lines: ['แบบคำขอให้พิจารณาทบทวนความจำเป็นในการใช้บังคับอากรตอบโต้การทุ่มตลาดหรือการอุดหนุน'] },
      { kind: 'measure', ad: this.measure !== 'subsidy', cvd: this.measure === 'subsidy' },
      { kind: 'section', text: 'ส่วนที่ 1 ผู้ยื่นคำขอ' },
      { kind: 'fill', label: 'ชื่อ/บริษัท', value: person?.name || '—' },
      { kind: 'fill', label: 'ที่อยู่', value: this.applicantAddress },
      { kind: 'fill', label: 'โทรศัพท์', value: person?.phone || '—' },
      { kind: 'fill', label: 'ไปรษณีย์อิเล็กทรอนิกส์', value: person?.email || '—' },
      { kind: 'section', text: 'ส่วนที่ 2 รายการที่ขอให้ทบทวน' },
      { kind: 'fill', label: 'สินค้า', value: this.goods || '—' },
      { kind: 'fill', label: 'ประกาศที่ใช้', value: this.notice || '—' },
      { kind: 'fill', label: 'ประเทศแหล่งกำเนิด/ส่งออก', value: this.origins || '—' },
      ...this.changeReasons.map((reason) => ({ kind: 'check' as const, on: !!this.reasons[reason.key], label: reason.label })),
      { kind: 'section', text: 'ส่วนที่ 3 วัตถุประสงค์การทบทวน' },
      { kind: 'check', on: this.aim === 'rate', label: 'เปลี่ยนแปลงอัตราอากรตอบโต้การทุ่มตลาดหรือการอุดหนุน' },
      { kind: 'check', on: this.aim === 'stop', label: 'ยุติการเรียกเก็บอากรตอบโต้การทุ่มตลาดหรือการอุดหนุน' },
      { kind: 'fill', label: 'พยานหลักฐานการเปลี่ยนแปลง', value: this.evidence.join(', ') || '—' },
      { kind: 'section', text: 'ส่วนที่ 4 คำรับรองและลงนาม' },
      { kind: 'para', text: pledgeText },
      { kind: 'sign', name: this.signer, role: this.roleTitle, date: this.signedOn },
      { kind: 'section', text: 'เอกสารแนบ' },
      ...this.annexes.map((annex) => ({ kind: 'fill' as const, label: annex.title, value: annex.files.length ? `${annex.files.length} ไฟล์ · ${annex.files.join(', ')}` : '—' })),
      { kind: 'fill', label: 'เอกสารอื่นๆ', value: this.otherDocs.join(', ') || '—' },
      { kind: 'fill', label: 'หนังสือนำส่ง', value: this.letterNo ? `ที่ ${this.letterNo} วันที่ ${this.letterWhen}` : '—' },
    ];
  }

  protected printDocument(kind: DocKind = 'letter'): void {
    if (!this.docView) this.docView = kind;
    this.view.detectChanges();
    document.body.dataset['printDoc'] = kind;
    const done = () => {
      delete document.body.dataset['printDoc'];
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.setTimeout(() => window.print(), 50);
  }

  protected downloadDocument(kind: DocKind = 'letter'): void {
    const node = document.querySelector(`.print-root [data-doc="${kind}"]`);
    if (!(node instanceof HTMLElement)) return;
    const title = kind === 'letter' ? `หนังสือนำส่ง ${this.caseRef}` : `${this.fullLabel} ${this.caseRef}`;
    const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${title}</title><style>@page{size:A4;margin:18mm 16mm}body{margin:0;color:#0E2346;font-family:Thonburi,Sarabun,sans-serif;font-size:16px;line-height:28px}h3{margin:0 0 16px;text-align:center;font-size:18px;font-weight:500}.letter{padding:8px 0}.letter__top{display:flex;justify-content:space-between;gap:24px}.letter__date{margin-left:auto;text-align:right;white-space:nowrap}.letter__row{white-space:pre-wrap}.letter__body{margin:20px 0;text-indent:48px;white-space:pre-wrap}.letter__sign{margin-top:28px;text-align:center}.letter__agency,.letter__meta{text-align:center;margin:0 0 6px}img{display:block;max-height:88px;margin:0 auto}p{margin:0 0 8px}</style></head><body>${node.innerHTML}<script>window.onload=function(){window.print()}<\/script></body></html>`;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  protected setLetterSign(event: Event): void {
    this.readLetterImage(event, (url, name) => {
      this.letterSignUrl = url;
      this.letterSignName = name;
    });
  }

  protected setLetterSeal(event: Event): void {
    this.readLetterImage(event, (url, name) => {
      this.letterSealUrl = url;
      this.letterSealName = name;
    });
  }

  private readLetterImage(event: Event, done: (url: string, name: string) => void): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      done(typeof reader.result === 'string' ? reader.result : '', file.name);
      this.view.detectChanges();
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  protected addAnnexFile(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const name = input.files?.[0]?.name;
    if (!name) return;
    this.annexes = this.annexes.map((annex, item) => (item === index ? { ...annex, files: [...annex.files, name] } : annex));
    input.value = '';
  }

  protected removeAnnexFile(index: number, file: number): void {
    this.annexes = this.annexes.map((annex, item) => (item === index ? { ...annex, files: annex.files.filter((_, at) => at !== file) } : annex));
  }

  protected addOtherDoc(event: Event): void {
    const input = event.target as HTMLInputElement;
    const name = input.files?.[0]?.name;
    if (!name) return;
    this.otherDocs = [...this.otherDocs, name];
    input.value = '';
  }

  protected removeOtherDoc(index: number): void {
    this.otherDocs = this.otherDocs.filter((_, item) => item !== index);
  }

  protected removeEvidence(index: number): void {
    this.evidence = this.evidence.filter((_, item) => item !== index);
  }

  protected behalfChosen(value: string): boolean {
    return this.applicants[0]?.filing === 'behalf' && this.applicants[0]?.behalf === value;
  }

  private labels(): string[] {
    return this.menu.flatMap((section) => section.items.map((item) => item.label));
  }

  private show(label: string): void {
    const labels = this.labels();
    const index = labels.indexOf(label);
    let cursor = 0;
    for (const section of this.menu) {
      for (const item of section.items) {
        item.state = cursor === index ? 'onclick' : this.allFilled || cursor < index ? 'success' : 'default';
        cursor += 1;
      }
    }
    this.step = label;
  }
}
