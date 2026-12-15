import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DftButton } from '../../button/button';
import { ThaiDateField } from '../../fields/thai-date-field';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import { FilingTabs } from './filing-tabs';
import { FilledUpload } from './filled-upload';
import { fillApplicant, fillKnown, valueIsWrong, wrongHint } from './form-extract';
import { filingMeasureTitle } from './filing-intent';
import {
  defaultConsultSlots,
  filingRefId,
  maxConsultSlots,
  minConsultSlots,
  nextConsultSlot,
  writeCaseStatus,
  writeOfficialOn,
  type ConsultRequest,
  type ConsultSlot,
  type ConsultWay,
} from './case-status';
import { findListedCase } from './request-cases';
import { scrollFormToTop } from './form-scroll';
import { sgCaseFlowOf } from './sg-case-flow';
import { sgSampleOf } from './sg-sample-data';

type SgHistoryRow = {
  when: string;
  title: string;
  detail: string;
  label: string;
  tone: 'info' | 'warning' | 'success' | 'danger' | 'neutral';
};

type TocItem = { id: string; label: string };
type TocGroup = { label: string; items: TocItem[] };
type DocWhen = 'always' | 'self' | 'all' | 'some';
type DocItem = { key: string; label: string; accept: string; hint: string; section: string; when: DocWhen };
type Filing = 'self' | 'all' | 'some';
type Contact = { name: string; address: string; phone: string; fax: string; note: string };
type Related = { producer: string; importer: string; exporter: string; link: string; volume: string };
type ProducerStat = { name: string; cells: Record<string, string> };

/** สถานะการตรวจสอบคำขอ SG — ลำดับเดียวกับ AD/ปร.2 (ตรวจ 3 รอบไม่ผ่าน แล้วรอบที่ 4 ผ่าน) */
type FlowCheck = { label: string; pass: boolean; note: string; detail: string; place: string; step: string };
type FlowState = {
  state: 'checking' | 'fix' | 'receive';
  round: number;
  passed: boolean;
  items: FlowCheck[];
  until: number;
  official?: { on: string; eoffice: string };
  consult?: ConsultRequest;
};

const checkLevels = ['ความครบถ้วน', 'ความสอดคล้อง', 'ความถูกต้องตามเงื่อนไข'] as const;
const roundFindings: { place: string; step: string; title: string; detail: string }[][] = [
  [
    { place: 'ส่วนที่ 1.1 ผู้ยื่นคำขอ', step: '1.1', title: 'ยังไม่ได้แนบงบการเงิน/หนังสือรับรองให้ครบ', detail: 'ตรวจเอกสารประกอบผู้ยื่นในหัวข้อ 1.1 ให้ครบตามประเภทการยื่น' },
    { place: 'ส่วนที่ 2 รายละเอียดของสินค้า', step: '2', title: 'พิกัดศุลกากรหรือลักษณะสินค้ายังไม่ครบ', detail: 'ตรวจพิกัด ลักษณะทางกายภาพ และจุดเหมือน/ต่างของสินค้าชนิดเดียวกัน' },
    { place: 'ส่วนที่ 4.1 ปริมาณการนำเข้า', step: '4.1', title: 'ตารางปริมาณการนำเข้ายังไม่ครบทุกปี', detail: 'กรอกปริมาณนำเข้าและหน่วยให้ครบช่วงปีที่ยื่น' },
  ],
  [
    { place: 'ส่วนที่ 3 ผู้ผลิต ผู้ส่งออก และผู้นำเข้า', step: '3.1', title: 'รายชื่อผู้ส่งออก/ผู้นำเข้ายังไม่ครบ', detail: 'กรอกรายชื่อผู้ผลิตหรือผู้ส่งออกจากต่างประเทศและผู้นำเข้าในประเทศ' },
    { place: 'ส่วนที่ 5.1 ตารางผลประกอบการ', step: '5.1', title: 'ตัวชี้วัดผลประกอบการยังไม่ครบทุกปี', detail: 'กรอกตารางผลประกอบการอุตสาหกรรมภายในให้ครบทุกตัวชี้วัด' },
    { place: 'ส่วนที่ 9 คำรับรองและลงนาม', step: '9', title: 'คำรับรองหรือวันที่ลงนามยังไม่ครบ', detail: 'ตรวจข้อความคำรับรอง ผู้ลงนาม ตำแหน่ง และวันที่ให้ครบ' },
  ],
  [
    { place: 'ส่วนที่ 4.3 แนวโน้มการเพิ่มขึ้น', step: '4.3', title: 'คำอธิบายแนวโน้มการนำเข้ายังไม่ชัด', detail: 'อธิบายแนวโน้มการเพิ่มขึ้นของสินค้านำเข้าให้เชื่อมกับตัวเลขในตาราง' },
    { place: 'ส่วนที่ 5.2 ผลกระทบต่ออุตสาหกรรม', step: '5.2', title: 'คำอธิบายความเสียหายยังไม่ครบ', detail: 'อธิบายผลกระทบต่ออุตสาหกรรมภายในให้สอดคล้องกับผลประกอบการ' },
    { place: 'ส่วนที่ 6.2 แผนปรับปรุง', step: '6.2', title: 'แผนปรับตัวยังไม่แนบหรือยังไม่ระบุ', detail: 'ระบุแผนปรับปรุงและแนบเอกสารแผนปรับตัวถ้ามี' },
  ],
];

function flowKeyOf(caseCode: string): string {
  return `dft-sg-flow:${caseCode || 'draft'}`;
}

function readFlow(caseCode: string): FlowState | null {
  try {
    const raw = sessionStorage.getItem(flowKeyOf(caseCode));
    return raw ? (JSON.parse(raw) as FlowState) : null;
  } catch {
    return null;
  }
}

function writeFlow(caseCode: string, value: FlowState): void {
  sessionStorage.setItem(flowKeyOf(caseCode), JSON.stringify(value));
}

@Component({
  selector: 'app-sg-page',
  imports: [TopHeader, SideNav, RouterLink, DftButton, StatusTag, ThaiDateField, FilledUpload, FilingTabs],
  templateUrl: './sg-page.html',
  styleUrls: ['./por1-page.css', './sg-page.css'],
})
export class SgPage implements OnDestroy {
  protected readonly notice: boolean;
  protected readonly liveRefId = filingRefId;
  /** ฝังในโต๊ะเจ้าหน้าที่ (Por1) — ไม่แสดงโครงหน้า/สถานะผู้ยื่น */
  protected embedded = false;
  protected viewing = false;
  protected returnCase = '';
  protected caseRef = '';
  protected historyOpen = false;
  /**
   * แบบฟอร์ม = กรอกครั้งเดียว
   * closed/open = เอกสารรวมเล่มแบบโต๊ะเจ้าหน้าที่ (ดึงจากแบบฟอร์ม)
   */
  protected viewMode: 'form' | 'closed' | 'open' = 'form';
  protected readonly modeTabs: { id: 'form' | 'closed' | 'open'; label: string }[] = [
    { id: 'form', label: 'แบบฟอร์ม' },
    { id: 'closed', label: 'แบบคำขอฉบับปกปิด' },
    { id: 'open', label: 'ฉบับเปิดเผย' },
  ];
  /** หน้าในรวมเล่ม: cover / letter / id ส่วนแบบฟอร์ม */
  protected bundlePage = 'cover';
  protected bundleZoom = 100;
  protected bundleTocCollapsed = false;
  /** ค่าที่แก้ในฉบับเปิดเผย — ไม่ทับแบบฟอร์ม/ฉบับปกปิด */
  protected openTexts: Record<string, string> = {};
  protected filing: Filing = 'self';
  protected company = '';
  protected nationality = '';
  protected address = '';
  protected phone = '';
  protected fax = '';
  protected principal = '';
  protected principalAddress = '';
  protected principalPhone = '';
  protected principalFax = '';
  protected priorAid = '';
  protected tradeName = '';
  protected scienceName = '';
  protected hsCode = '';
  protected duty = '';
  protected physical = '';
  protected standard = '';
  protected process = '';
  protected channel = '';
  protected endUser = '';
  protected nonTariff = '';
  protected origin = '';
  protected exporterCountry = '';
  protected samePoint = '';
  protected differentPoint = '';
  protected unitImport = '';
  protected unitDemand = '';
  protected unitPerformance = '';
  protected trend = '';
  protected injury = '';
  protected provisional = '';
  protected advantage = '';
  protected plan = '';
  protected ack = false;
  protected signer = '';
  protected roleTitle = '';
  protected signedDate = '';
  protected signatureUrl = '';
  protected signatureName = '';
  protected pledgeText =
    'ข้าพเจ้าขอรับรองว่า ข้อความข้างต้นตลอดจนข้อความในเอกสารภาคผนวกที่แนบ และเอกสารหลักฐานที่นำมาประกอบคำขอฉบับนี้ ถูกต้องและเป็นความจริงทุกประการ (โดยได้รับมอบหมายให้ดำเนินการแทนผู้ผลิตรายอื่นดังกล่าวในฐานะผู้ยื่นคำขอ)';
  protected pledgeSignedName = '';
  protected reviewOpen = false;
  protected uploadOpen = false;
  protected consultOpen = false;
  protected consultTopic = 'ขอปรึกษาการแก้ไขคำขอ';
  protected consultDetail =
    'รายการที่ยังไม่ผ่านมีคำอธิบายแนวโน้มการนำเข้า ผลกระทบต่ออุตสาหกรรม และแผนปรับปรุง ต้องการให้นัดหมายเพื่อชี้แจงก่อนส่งแบบคำร้องทางการ';
  protected consultChannel: ConsultWay | '' = 'phone';
  protected consultContactName = '';
  protected consultContactPhone = '';
  protected consultSlots: ConsultSlot[] = defaultConsultSlots();
  protected readOn = false;
  protected viewingForm = false;
  protected revising = false;
  protected fixesOpen = true;
  protected flow: FlowState | null = null;
  private checkTimer = 0;
  protected docKey = 'statements';
  protected section = '1.1';
  protected files: Record<string, string[]> = {};
  protected importQty: Record<string, string> = {};
  protected importChange: Record<string, string> = {};
  protected demandQty: Record<string, string> = {};
  protected demandChange: Record<string, string> = {};
  protected industry: Record<string, string> = {};
  protected related: Related[] = [this.blankRelated()];
  protected contacts: Record<string, Contact[]> = {
    '3.1': [this.blankContact()],
    '3.2': [this.blankContact()],
    '3.3': [this.blankContact()],
    'annex-a': [this.blankContact()],
    'annex-b1': [this.blankContact()],
    'annex-b2': [this.blankContact()],
  };
  protected producers: ProducerStat[] = [{ name: '', cells: {} }];
  protected years = [
    { key: 'now', label: 'ปีปัจจุบัน' },
    { key: 'y1', label: 'ปีย้อนหลังที่ 1' },
    { key: 'y2', label: 'ปีย้อนหลังที่ 2' },
    { key: 'y3', label: 'ปีย้อนหลังที่ 3' },
    { key: 'y4', label: 'ปีย้อนหลังที่ 4' },
    { key: 'y5', label: 'ปีย้อนหลังที่ 5' },
  ];
  protected readonly performanceRows = [
    { key: 'sales', label: 'ปริมาณขาย' },
    { key: 'share', label: 'ส่วนแบ่งตลาด' },
    { key: 'output', label: 'ปริมาณการผลิต' },
    { key: 'capacity', label: 'อัตราการใช้กำลังการผลิต' },
    { key: 'productivity', label: 'ผลิตภาพ' },
    { key: 'profit', label: 'กำไร/ขาดทุน' },
    { key: 'employment', label: 'จำนวนการจ้างงาน' },
    { key: 'stock', label: 'สินค้าคงเหลือ' },
    { key: 'export', label: 'การส่งออก' },
  ];
  protected readonly supportDocs: DocItem[] = [
    { key: 'statements', label: 'สำเนางบการเงินปีปัจจุบันและย้อนหลัง 5 ปี', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ตรวจสอบแล้ว พร้อมรับรองสำเนาถูกต้อง จำนวน 2 ชุด', section: '1.1', when: 'always' },
    { key: 'cert', label: 'หนังสือรับรองการจดทะเบียนนิติบุคคล', accept: '.png,.jpg,.jpeg,.pdf', hint: 'เฉพาะนามสกุล png, jpg, jpeg, pdf', section: '1.1', when: 'self' },
    { key: 'goods', label: 'รายการสินค้าที่ผลิตและ/หรือจำหน่าย', accept: '.png,.jpg,.jpeg,.pdf,.xls,.xlsx,.doc,.docx', hint: 'เฉพาะนามสกุล png, jpg, jpeg, pdf, xls, xlsx, doc, docx', section: '1.1', when: 'self' },
    { key: 'catalog', label: 'ตัวอย่าง แค็ตตาล็อก หรือเอกสารโฆษณา', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ประกอบลักษณะทางกายภาพของสินค้า ถ้ามี', section: '2', when: 'always' },
    { key: 'plan', label: 'เอกสารวิจัยหรือแผนแม่บทอุตสาหกรรม', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'แนบได้หากมีการศึกษาหรือแผนแม่บท', section: '6.2', when: 'always' },
    { key: 'aCert', label: 'หนังสือรับรองนิติบุคคลของผู้ผลิตทุกราย', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ของผู้ผลิตที่ผู้ยื่นกระทำแทนทั้งหมด', section: 'annex-a', when: 'all' },
    { key: 'aFinance', label: 'งบการเงินที่ผู้สอบบัญชีรับรองของผู้ผลิตทุกราย', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ของผู้ผลิตที่ผู้ยื่นกระทำแทนทั้งหมด', section: 'annex-a', when: 'all' },
    { key: 'aVolume', label: 'รายการและปริมาณสินค้าของผู้ผลิตทุกราย', accept: '.xls,.xlsx,.pdf,.doc,.docx', hint: 'ปริมาณที่ผลิตและหรือจำหน่าย', section: 'annex-a', when: 'all' },
    { key: 'aPower', label: 'หนังสือมอบอำนาจของผู้ผลิตทุกราย', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'ลายมือชื่อผู้มีอำนาจอยู่ในหนังสือมอบอำนาจ', section: 'annex-a', when: 'all' },
    { key: 'bCert', label: 'หนังสือรับรองนิติบุคคลของผู้ผลิตที่ถูกแทน', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ของผู้ผลิตที่ให้ผู้ยื่นกระทำการแทน', section: 'annex-b1', when: 'some' },
    { key: 'bFinance', label: 'งบการเงินที่ผู้สอบบัญชีรับรองของผู้ผลิตที่ถูกแทน', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ของผู้ผลิตที่ให้ผู้ยื่นกระทำการแทน', section: 'annex-b1', when: 'some' },
    { key: 'bVolume', label: 'รายการและปริมาณสินค้าของผู้ผลิตที่ถูกแทน', accept: '.xls,.xlsx,.pdf,.doc,.docx', hint: 'ปริมาณที่ผลิตและหรือจำหน่าย', section: 'annex-b1', when: 'some' },
    { key: 'bPower', label: 'หนังสือมอบอำนาจของผู้ผลิตที่ถูกแทน', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'ลายมือชื่อผู้มีอำนาจอยู่ในหนังสือมอบอำนาจ', section: 'annex-b1', when: 'some' },
    { key: 'b2Volume', label: 'รายการและปริมาณสินค้าของผู้ผลิตที่ไม่ได้ขอให้แทน', accept: '.xls,.xlsx,.pdf,.doc,.docx', hint: 'ของผู้ผลิตที่มิได้ขอให้กระทำการแทนทุกราย', section: 'annex-b2', when: 'some' },
    { key: 'other', label: 'เอกสารประกอบอื่น', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'รายละเอียดเพิ่มเติมเมื่อเนื้อที่ในแบบไม่พอ', section: 'other', when: 'always' },
  ];

  constructor(
    route: ActivatedRoute,
    private readonly router: Router,
    private readonly view: ChangeDetectorRef,
  ) {
    this.notice = route.snapshot.data['form'] === 'notice';
    this.embedded = !!route.snapshot.data['review'];
    const code = route.snapshot.queryParamMap.get('case') ?? '';
    this.returnCase = /^[A-Za-z0-9]+$/.test(code) ? code : '';
    const wantView = (route.snapshot.queryParamMap.get('view') === '1' || this.embedded) && !!this.returnCase && !this.notice;
    if (this.returnCase) {
      const item = findListedCase(this.returnCase);
      if (item) {
        this.caseRef = item.ref;
        const sample = sgSampleOf(this.returnCase) ?? sgSampleOf(item.code) ?? sgSampleOf(item.id);
        if (sample) {
          this.applySample(sample);
          this.viewing = wantView;
        } else {
          this.viewing = wantView;
          if (this.viewing) {
            this.company = item.applicant || '';
            this.nationality = item.applicant?.includes('ในประเทศ') ? 'ไทย' : '';
            this.tradeName = item.goods;
            this.origin = item.origins?.[0] ?? '';
          }
        }
      }
    }
    this.flow = this.embedded ? null : readFlow(this.returnCase);
    if (!this.embedded) this.armCheck();
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.checkTimer);
  }

  protected startEdit(): void {
    this.viewing = false;
    this.view.detectChanges();
  }

  protected startView(): void {
    this.viewing = true;
    this.view.detectChanges();
  }

  protected openReview(): void {
    if (this.reviewDisabled || this.viewing) return;
    this.reviewOpen = true;
  }

  protected get showStatus(): boolean {
    return !!this.flow && !this.viewing && !this.viewingForm && !this.revising;
  }

  protected get statusLabel(): string {
    if (this.checking) return 'ตรวจสอบคำขอ';
    if (this.consultPending) return 'ขอปรึกษา';
    if (this.checkFailed) return 'ให้แก้ไข';
    return this.officialDone ? 'ยื่นแบบทางการแล้ว' : 'ผ่านการตรวจสอบ';
  }

  protected get statusTone(): 'info' | 'warning' | 'success' {
    if (this.consultPending) return 'info';
    if (this.checkFailed) return 'warning';
    if (this.checking) return 'info';
    return 'success';
  }

  protected get offerConsult(): boolean {
    return this.checkFailed && this.checkRound >= roundFindings.length;
  }

  protected get consultPending(): boolean {
    return !!this.flow?.consult && this.checkFailed && !this.officialDone;
  }

  protected get canAddConsultSlot(): boolean {
    return this.consultSlots.length < maxConsultSlots;
  }

  protected get consultReady(): boolean {
    const phone = this.consultContactPhone.replace(/\D/g, '');
    const phoneOk = phone.length >= 9 && phone.length <= 10;
    const slotsOk =
      this.consultSlots.length >= minConsultSlots &&
      this.consultSlots.every((slot) => {
        const timeOk = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim()) && value.trim() >= '08:30' && value.trim() <= '16:00';
        return !!slot.date.trim() && timeOk(slot.time) && timeOk(slot.endTime);
      });
    return !!this.consultTopic.trim() && !!this.consultDetail.trim() && !!this.consultChannel && !!this.consultContactName.trim() && phoneOk && slotsOk;
  }

  protected closeFormView(): void {
    this.viewingForm = false;
    this.view.detectChanges();
  }

  protected goBackList(): void {
    void this.router.navigate(this.returnCase ? ['/requests', this.returnCase] : ['/requests']);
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

  protected get reviewDisabled(): boolean {
    return this.flow?.state === 'checking' || this.flow?.state === 'receive';
  }

  protected confirmReview(): void {
    if (this.reviewDisabled) return;
    this.reviewOpen = false;
    this.revising = false;
    this.viewingForm = false;
    this.viewing = false;
    this.flow = {
      state: 'checking',
      round: this.checkRound + 1,
      passed: false,
      items: [],
      until: Date.now() + 5000,
      consult: this.flow?.consult,
    };
    writeFlow(this.returnCase, this.flow);
    this.armCheck();
    this.view.detectChanges();
  }

  protected confirmOfficial(): void {
    if (!this.flow || this.flow.state === 'checking' || this.flow.official) return;
    const on = this.signedDate || this.thaiToday();
    this.flow = {
      ...this.flow,
      state: 'receive',
      official: { on, eoffice: `EO-${this.caseRef || this.liveRefId || 'SG'}-001` },
    };
    writeFlow(this.returnCase, this.flow);
    writeOfficialOn(on);
    writeCaseStatus('official');
    this.view.detectChanges();
  }

  protected fixFirst(): void {
    this.revising = true;
    const first = this.failedChecks[0];
    if (first) this.open({ id: first.step, label: first.place });
    this.view.detectChanges();
  }

  protected openConsult(): void {
    if (this.consultPending) return;
    const notes = this.failedChecks.map((item, index) => `${index + 1}. ${item.note}`).join('\n');
    this.consultTopic = 'ขอปรึกษาการแก้ไขคำขอ SG';
    this.consultDetail = notes
      ? `ตรวจไม่ผ่านครบ 3 รอบ รายการที่ยังต้องแก้:\n${notes}\nต้องการปรึกษาเจ้าหน้าที่ก่อนยื่นแบบทางการ`
      : 'ตรวจไม่ผ่านครบ 3 รอบ ต้องการปรึกษาเจ้าหน้าที่ก่อนยื่นแบบทางการ';
    this.consultChannel = this.consultChannel || 'phone';
    this.consultContactName = this.consultContactName || this.signer || this.principal || this.company;
    const phoneMatch = (this.consultContactPhone || this.principalPhone || this.phone).match(/0\d[\d-]{7,12}/);
    this.consultContactPhone = phoneMatch ? phoneMatch[0].replace(/-+/g, '-').replace(/-$/, '') : '02-636-2000';
    if (!this.consultSlots.length) this.consultSlots = defaultConsultSlots();
    this.consultOpen = true;
    this.view.detectChanges();
  }

  protected addConsultSlot(): void {
    if (!this.canAddConsultSlot) return;
    this.consultSlots = [...this.consultSlots, nextConsultSlot(this.consultSlots)];
  }

  protected removeConsultSlot(index: number): void {
    if (this.consultSlots.length <= minConsultSlots) return;
    this.consultSlots = this.consultSlots.filter((_, i) => i !== index);
  }

  protected canRemoveConsultSlot(index: number): boolean {
    return this.consultSlots.length > minConsultSlots && index >= 0;
  }

  protected setConsultSlotDate(index: number, value: string): void {
    this.consultSlots = this.consultSlots.map((slot, i) => (i === index ? { ...slot, date: value } : slot));
  }

  protected setConsultSlotTime(index: number, value: string): void {
    this.consultSlots = this.consultSlots.map((slot, i) => (i === index ? { ...slot, time: value } : slot));
  }

  protected setConsultSlotEndTime(index: number, value: string): void {
    this.consultSlots = this.consultSlots.map((slot, i) => (i === index ? { ...slot, endTime: value } : slot));
  }

  protected sendConsult(): void {
    if (!this.consultReady || !this.flow || this.consultPending) return;
    const slots = this.consultSlots.map((slot) => ({
      date: slot.date.trim(),
      time: slot.time.trim(),
      endTime: slot.endTime.trim(),
    }));
    const consult: ConsultRequest = {
      topic: this.consultTopic.trim(),
      detail: this.consultDetail.trim(),
      when: slots.map((slot) => `${slot.date} ${slot.time}–${slot.endTime}`).join(' · '),
      slots,
      channel: this.consultChannel || 'phone',
      contactName: this.consultContactName.trim(),
      contactPhone: this.consultContactPhone.trim(),
      by: this.company || this.signer || 'ผู้ยื่นคำขอ',
      at: this.thaiToday(),
    };
    this.flow = { ...this.flow, consult };
    writeFlow(this.returnCase, this.flow);
    this.consultOpen = false;
    this.revising = false;
    this.viewingForm = false;
    this.view.detectChanges();
  }

  private thaiToday(): string {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear() + 543}`;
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
    writeFlow(this.returnCase, this.flow);
    this.view.detectChanges();
  }

  private applySample(sample: NonNullable<ReturnType<typeof sgSampleOf>>): void {
    this.filing = sample.filing;
    this.years = sample.years.map((year) => ({ ...year }));
    this.company = sample.company;
    this.nationality = sample.nationality;
    this.address = sample.address;
    this.phone = sample.phone;
    this.fax = sample.fax;
    this.principal = sample.principal;
    this.principalAddress = sample.principalAddress;
    this.principalPhone = sample.principalPhone;
    this.principalFax = sample.principalFax;
    this.priorAid = sample.priorAid;
    this.tradeName = sample.tradeName;
    this.scienceName = sample.scienceName;
    this.hsCode = sample.hsCode;
    this.duty = sample.duty;
    this.physical = sample.physical;
    this.standard = sample.standard;
    this.process = sample.process;
    this.channel = sample.channel;
    this.endUser = sample.endUser;
    this.nonTariff = sample.nonTariff;
    this.origin = sample.origin;
    this.exporterCountry = sample.exporterCountry;
    this.samePoint = sample.samePoint;
    this.differentPoint = sample.differentPoint;
    this.unitImport = sample.unitImport;
    this.unitDemand = sample.unitDemand;
    this.unitPerformance = sample.unitPerformance;
    this.trend = sample.trend;
    this.injury = sample.injury;
    this.provisional = sample.provisional;
    this.advantage = sample.advantage;
    this.plan = sample.plan;
    this.signer = sample.signer;
    this.roleTitle = sample.roleTitle;
    this.signedDate = sample.signedDate;
    this.signatureUrl = sample.signatureUrl || '';
    this.signatureName = sample.signatureName || '';
    this.ack = true;
    this.importQty = { ...sample.importQty };
    this.importChange = { ...sample.importChange };
    this.demandQty = { ...sample.demandQty };
    this.demandChange = { ...sample.demandChange };
    this.industry = { ...sample.industry };
    this.related = sample.related.map((row) => ({ ...row }));
    this.contacts = Object.fromEntries(
      Object.entries(sample.contacts).map(([key, rows]) => [key, rows.map((row) => ({ ...row }))]),
    );
    this.producers = sample.producers.map((row) => ({ name: row.name, cells: { ...row.cells } }));
    this.files = Object.fromEntries(Object.entries(sample.files).map(([key, names]) => [key, [...names]]));
    this.viewMode = 'form';
    this.openTexts = {};
    this.draftPledge();
    if (this.signatureUrl && !this.pledgeSignedName) this.pledgeSignedName = this.signatureName || 'รูปลายเซ็นแนบแล้ว';
  }

  protected get formCode(): string {
    return this.notice ? 'แบบคำขอประกาศ' : 'แบบคำขอ SG';
  }

  protected get formTitle(): string {
    const item = this.returnCase ? findListedCase(this.returnCase) : null;
    const flow = this.returnCase ? sgCaseFlowOf(this.returnCase) ?? sgCaseFlowOf(item?.code || '') : null;
    if (flow?.review || item?.kind.includes('ทบทวน')) {
      return this.notice ? 'แบบคำขอทบทวน (ท้ายประกาศกระทรวงฯ)' : 'แบบคำขอทบทวนมาตรการปกป้อง';
    }
    return this.notice ? 'แบบคำขอท้ายประกาศกระทรวงพาณิชย์' : 'แบบคำขอมาตรการปกป้อง';
  }

  protected get heading(): string {
    return filingMeasureTitle('มาตรการ SG');
  }

  protected get lead(): string {
    return this.notice
      ? 'แบบคำขอท้ายประกาศกระทรวงพาณิชย์ เรื่อง หลักเกณฑ์ วิธีการ และเงื่อนไขในการยื่นคำขอให้พิจารณากำหนดมาตรการปกป้องจากการนำเข้าสินค้าที่เพิ่มขึ้น พ.ศ. 2551'
      : 'คำขอให้พิจารณาดำเนินการกำหนดมาตรการปกป้องจากการนำเข้าสินค้าที่เพิ่มขึ้น ตามพระราชบัญญัติมาตรการปกป้องจากการนำเข้าสินค้าที่เพิ่มขึ้น พ.ศ. 2550';
  }

  protected get formExplain(): string {
    const code = this.formCode;
    const law = this.notice
      ? 'อ้างแบบท้ายประกาศกระทรวงพาณิชย์ พ.ศ. 2551 (หลักเกณฑ์ วิธีการ และเงื่อนไขการยื่นคำขอ)'
      : 'อ้าง พ.ร.บ. มาตรการปกป้องฯ พ.ศ. 2550 — โครงกรอกส่วนที่ 1–6 เหมือนแบบท้ายประกาศ';
    return `${code} · ${law}`;
  }

  protected toggleHistory(): void {
    this.historyOpen = !this.historyOpen;
    this.view.detectChanges();
  }

  protected closeHistory(): void {
    this.historyOpen = false;
    this.view.detectChanges();
  }

  /** ประวัติการยื่นและแก้ไขตามแฟ้มเคส SG */
  protected get filingHistory(): SgHistoryRow[] {
    const item = this.returnCase ? findListedCase(this.returnCase) : null;
    const flow = this.returnCase ? sgCaseFlowOf(this.returnCase) ?? sgCaseFlowOf(item?.code || '') : null;
    if (!flow) {
      if (!this.flow) return [];
      return [
        {
          when: item?.created || '—',
          title: 'ยื่นคำขอเข้าระบบ',
          detail: `เลขที่อ้างอิง ${this.caseRef || this.liveRefId} · ${this.formCode}`,
          label: 'ยื่น',
          tone: 'info',
        },
        ...(this.flow.round > 1
          ? Array.from({ length: this.flow.round - 1 }, (_, i) => ({
              when: '—',
              title: `แจ้งแก้ไข / ยื่นแก้ครั้งที่ ${i + 1}`,
              detail: 'ตามรอบตรวจสอบในระบบ',
              label: 'แก้ไข',
              tone: 'warning' as const,
            }))
          : []),
      ];
    }
    const rows: SgHistoryRow[] = [];
    for (const round of flow.filingRounds) {
      rows.push({
        when: round.on,
        title: round.state === 'revision' ? `ยื่น/แก้ไขคำขอ ครั้งที่ ${round.round}` : `ยื่นคำขอฉบับสมบูรณ์ ครั้งที่ ${round.round}`,
        detail: round.folder,
        label: round.state === 'revision' ? 'แก้ไข' : 'ยื่น',
        tone: round.state === 'revision' ? 'warning' : 'info',
      });
    }
    for (const amend of flow.amendRounds ?? []) {
      rows.push({
        when: amend.noticedOn,
        title: `กรมแจ้งแก้ไขเพิ่มเติม ครั้งที่ ${amend.pass}`,
        detail: `${amend.note} · ครบกำหนด ${amend.dueOn} · ${amend.letterName}`,
        label: 'แจ้งแก้',
        tone: 'warning',
      });
    }
    if (flow.acceptOn) {
      rows.push({
        when: flow.acceptOn,
        title: flow.review ? 'คปป. รับคำขอทบทวน / เปิดทบทวน' : 'คปป. รับคำขอ',
        detail: flow.review ? 'เปิดการทบทวนตามแฟ้ม' : 'พิจารณารับคำขอมาตรการปกป้อง',
        label: 'รับคำขอ',
        tone: 'success',
      });
    }
    if (flow.openOn && flow.openOn !== flow.acceptOn) {
      rows.push({
        when: flow.openOn,
        title: flow.review ? 'เปิดการทบทวน' : 'เปิดไต่สวน',
        detail: item?.goods || flow.code,
        label: flow.review ? 'ทบทวน' : 'เปิดไต่สวน',
        tone: 'success',
      });
    }
    if (flow.qnOn) {
      rows.push({
        when: flow.qnOn,
        title: 'ส่ง/รับแบบสอบถามผู้มีส่วนได้เสีย',
        detail: 'ขั้นแบบสอบถามตามแฟ้ม',
        label: 'แบบสอบถาม',
        tone: 'info',
      });
    }
    if (flow.finalOn) {
      rows.push({
        when: flow.finalOn,
        title: flow.outcomeText || 'ผลชั้นที่สุด',
        detail: item?.status || flow.code,
        label: 'ผลสิ้นสุด',
        tone: flow.outcome === 'terminate' || flow.outcome === 'no-renew' ? 'neutral' : 'success',
      });
    }
    return rows.sort((a, b) => this.thaiDateKey(a.when) - this.thaiDateKey(b.when));
  }

  private thaiDateKey(value: string): number {
    const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return 0;
    return Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]);
  }

  protected get toc(): TocGroup[] {
    const annex: TocItem[] = [];
    if (this.filing === 'all') annex.push({ id: 'annex-a', label: 'เอกสารผนวก ก. ผู้ผลิตทั้งหมด' });
    if (this.filing === 'some') {
      annex.push({ id: 'annex-b1', label: 'เอกสารผนวก ข. ผู้ผลิตที่ถูกแทน' });
      annex.push({ id: 'annex-b2', label: 'เอกสารผนวก ข. ผู้ผลิตที่ไม่ได้ขอให้แทน' });
    }
    return [
      {
        label: 'ส่วนที่ 1 ข้อมูลผู้ยื่นคำขอ',
        items: [
          { id: '1.1', label: '1.1 ผู้ยื่นคำขอ' },
          { id: '1.2', label: '1.2 ความเกี่ยวข้องกับผู้นำเข้าหรือผู้ส่งออก' },
          { id: '1.3', label: '1.3 คำขอมาตรการช่วยเหลือ' },
        ],
      },
      {
        label: 'ส่วนที่ 2 รายละเอียดของสินค้า',
        items: [{ id: '2', label: 'เปรียบเทียบสินค้าที่ถูกพิจารณา' }],
      },
      {
        label: 'ส่วนที่ 3 ผู้ผลิต ผู้ส่งออก และผู้นำเข้า',
        items: [
          { id: '3.1', label: '3.1 ผู้ผลิตหรือผู้ส่งออกจากต่างประเทศ' },
          { id: '3.2', label: '3.2 ผู้นำเข้าในประเทศ' },
          { id: '3.3', label: '3.3 สมาคมหรือกลุ่มผู้ใช้สินค้า' },
        ],
      },
      {
        label: 'ส่วนที่ 4 แนวโน้มการนำเข้าและความต้องการใช้',
        items: [
          { id: '4.1', label: '4.1 ปริมาณการนำเข้า' },
          { id: '4.2', label: '4.2 ความต้องการใช้ภายในประเทศ' },
          { id: '4.3', label: '4.3 แนวโน้มการเพิ่มขึ้น' },
        ],
      },
      {
        label: 'ส่วนที่ 5 ผลการดำเนินงานของอุตสาหกรรมภายใน',
        items: [
          { id: '5.1', label: '5.1 ตารางผลประกอบการ' },
          { id: '5.2', label: '5.2 ผลกระทบต่ออุตสาหกรรม' },
          { id: '5.3', label: '5.3 มาตรการปกป้องชั่วคราว' },
        ],
      },
      {
        label: 'ส่วนที่ 6 แผนปรับตัว',
        items: [
          { id: '6.1', label: '6.1 ข้อได้เปรียบหรือเสียเปรียบ' },
          { id: '6.2', label: '6.2 แผนปรับปรุง' },
        ],
      },
      ...(annex.length ? [{ label: 'เอกสารผนวก', items: annex }] : []),
      {
        label: 'คำรับรองและลงนาม',
        items: [{ id: '9', label: 'คำรับรองและลงนาม' }],
      },
      {
        label: 'เอกสารอื่น ๆ ที่แนบประกอบ',
        items: [{ id: 'other', label: 'ภาคผนวก และเอกสารประกอบอื่น' }],
      },
    ];
  }

  protected get visibleDocs(): DocItem[] {
    return this.supportDocs.filter((item) => this.showDoc(item));
  }

  protected get activeDoc(): DocItem {
    return this.visibleDocs.find((item) => item.key === this.docKey) ?? this.visibleDocs[0] ?? this.supportDocs[0];
  }

  protected get contactRows(): Contact[] {
    return this.contacts[this.section] ?? [];
  }

  protected get filingLabel(): string {
    if (this.filing === 'all') return 'กระทำแทนผู้ผลิตทั้งหมด';
    if (this.filing === 'some') return 'กระทำการแทนผู้ผลิตบางส่วน';
    return 'ยื่นคำขอโดยผู้ผลิตรายเดียว';
  }

  protected openFilledUpload(): void {
    this.uploadOpen = true;
  }
  protected readSpots: { contact: string[]; body: string[] } = { contact: ['1.1'], body: ['2'] };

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


  protected setFiling(value: Filing): void {
    this.filing = value;
    this.keepSection();
  }

  protected get showBundle(): boolean {
    return this.viewMode === 'closed' || this.viewMode === 'open';
  }

  protected get bundleKindTitle(): string {
    return this.viewMode === 'closed' ? 'แบบคำขอฉบับปกปิด' : 'แบบคำขอฉบับเปิดเผย';
  }

  protected get bundleDocName(): string {
    const item = this.returnCase ? findListedCase(this.returnCase) : null;
    const flow = this.returnCase ? sgCaseFlowOf(this.returnCase) ?? sgCaseFlowOf(item?.code || '') : null;
    const folder = flow?.filingRounds?.[0]?.folder;
    if (folder) {
      if (this.viewMode === 'closed') return folder.replace(/ฉบับเปิดเผย/g, 'ฉบับปกปิด');
      return folder;
    }
    const goods = this.tradeName || item?.goods || 'สินค้า';
    return this.viewMode === 'closed'
      ? `คำขอมาตรการปกป้อง · ฉบับปกปิด · ${goods}`
      : `คำขอมาตรการปกป้อง · ฉบับเปิดเผย · ${goods}`;
  }

  protected get bundleHint(): string {
    return 'ผู้ยื่นตรวจสอบข้อมูลทั้งฉบับปกปิดและฉบับเปิดเผย แก้ไขได้เฉพาะฉบับเปิดเผยในจุดที่ต้องการปกปิด แล้วยืนยันส่งมาพร้อมคำขอ';
  }

  /** สารบัญเล่ม — โครงเดียวกับโต๊ะเจ้าหน้าที่ */
  protected get bundleToc(): TocGroup[] {
    return [
      { label: 'หนังสือนำส่ง', items: [{ id: 'letter', label: 'หนังสือนำส่ง (1)' }] },
      {
        label: 'แบบคำขอมาตรการปกป้อง (SG)',
        items: [
          { id: 'cover', label: 'หน้าปกแบบคำขอ SG' },
          ...this.toc.flatMap((group) => group.items),
        ],
      },
    ];
  }

  protected get canZoomBundleIn(): boolean {
    return this.bundleZoom < 160;
  }

  protected get canZoomBundleOut(): boolean {
    return this.bundleZoom > 70;
  }

  protected get bundleZoomCss(): string {
    return String(this.bundleZoom / 100);
  }

  protected get secretEditable(): boolean {
    return this.viewMode === 'open' && !this.viewing;
  }

  protected pickMode(mode: 'form' | 'closed' | 'open'): void {
    this.viewMode = mode;
    if (mode !== 'form' && (this.bundlePage === '' || !this.bundlePage)) this.bundlePage = 'cover';
    if (mode !== 'form' && !['cover', 'letter', ...this.toc.flatMap((g) => g.items.map((i) => i.id))].includes(this.bundlePage)) {
      this.bundlePage = 'cover';
    }
    this.view.detectChanges();
  }

  protected openBundlePage(id: string): void {
    this.bundlePage = id;
    if (id !== 'cover' && id !== 'letter') this.section = id;
    this.view.detectChanges();
    queueMicrotask(() => {
      document.getElementById(`sg-a4-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  protected contactsOf(id: string): Contact[] {
    return this.contacts[id] ?? [];
  }

  protected setOpenOnly(key: string, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.setText(key, value, true, () => undefined);
  }

  /** ดาวน์โหลดหน้าปัจจุบัน / ทั้งเล่ม เป็นไฟล์ Word (A4) แล้วเปิดพิมพ์ */
  protected downloadBundle(scope: 'page' | 'all' = 'all'): void {
    const title = scope === 'page' ? `${this.bundleKindTitle} · ${this.bundlePage}` : this.bundleKindTitle;
    const fileName = `${this.bundleKindTitle.replace(/\s+/g, '-')}-${this.returnCase || this.liveRefId}.doc`;
    const body = this.bundleExportHtml(scope === 'all');
    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="th">
<head>
<meta charset="utf-8">
<title>${this.escapeHtml(title)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->
<style>
  @page { size: A4; margin: 20mm 25mm; }
  body { margin: 0; color: #0E2346; font-family: 'TH SarabunPSK', 'TH Sarabun New', Sarabun, Thonburi, sans-serif; font-size: 16pt; line-height: 1.35; }
  h2,h3,h4 { color: #0E2346; margin: 14pt 0 8pt; }
  p { margin: 0 0 6pt; white-space: pre-wrap; }
  .box { border: 1px solid #0E2346; padding: 10pt 12pt; text-align: center; font-weight: 700; margin: 8pt 0 12pt; }
  .row { display: grid; grid-template-columns: 140pt 1fr; gap: 4pt 8pt; margin: 0 0 4pt; }
  .label { font-weight: 400; }
  .value { border-bottom: 1px dotted #0E2346; min-height: 1.2em; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0 12pt; }
  th, td { border: 1px solid #0E2346; padding: 4pt 6pt; vertical-align: top; font-size: 14pt; }
  .sign { margin-top: 28pt; text-align: center; }
  .break { page-break-before: always; }
</style>
</head>
<body>
${body}
</body>
</html>`;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.open();
    win.document.write(html.replace('</body>', '<script>window.onload=function(){window.print()}<\/script></body>'));
    win.document.close();
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private fillRow(label: string, value: string): string {
    return `<div class="row"><span class="label">${this.escapeHtml(label)}</span><span class="value">${this.escapeHtml(value || '—')}</span></div>`;
  }

  private bundleExportHtml(all: boolean): string {
    const parts: string[] = [];
    const want = (id: string) => all || this.bundlePage === id;
    if (want('cover') || all) {
      parts.push(`<p style="text-align:right;font-weight:700">แบบคำขอ SG</p>
<div class="box">แบบคำขอให้ดำเนินการพิจารณามาตรการปกป้อง ตามพระราชบัญญัติมาตรการปกป้องจากการนำเข้าสินค้าที่เพิ่มขึ้น พ.ศ. 2550 และประกาศกระทรวงพาณิชย์ว่าด้วยหลักเกณฑ์ วิธีการ และเงื่อนไขการยื่นคำขอ</div>
<p>กรอกข้อความตามที่เป็นจริง และแนบเอกสารประกอบตามแบบ — ${this.escapeHtml(this.bundleKindTitle)}</p>
<p>${this.escapeHtml(this.bundleDocName)}</p>
<ol>${this.coverTocLines().map((line) => `<li>${this.escapeHtml(line)}</li>`).join('')}</ol>`);
    }
    if (want('letter') || all) {
      parts.push(`<h3>หนังสือนำส่ง</h3>
<p>เรียน อธิบดีกรมการค้าต่างประเทศ</p>
<p>สิ่งที่ส่งมาด้วย แบบคำขอมาตรการปกป้อง (SG) ${this.escapeHtml(this.bundleKindTitle)} พร้อมเอกสารประกอบ</p>
${this.fillRow('ผู้ยื่น', this.company)}
${this.fillRow('อ้างอิง', `${this.caseRef || this.liveRefId} · ${this.returnCase || '—'}`)}
${this.fillRow('สินค้า', this.tradeName)}`);
    }
    if (want('1.1') || all) {
      parts.push(`<h3>ส่วนที่ 1 ข้อมูลผู้ยื่นคำขอ</h3><h4>1.1 ผู้ยื่นคำขอ</h4>
${this.fillRow('ชื่อ', this.company)}
${this.fillRow('สัญชาติ', this.nationality)}
${this.fillRow('ที่อยู่', this.address)}
${this.fillRow('โทรศัพท์', this.phone)}
${this.fillRow('โทรสาร', this.fax)}
${this.fillRow('ผู้รับมอบอำนาจ', this.principal)}
${this.fillRow('ที่อยู่ผู้รับมอบอำนาจ', this.principalAddress)}
<p>☑ ${this.escapeHtml(this.filingLabel)}</p>`);
    }
    if (want('1.2') || all) {
      parts.push(`<h4>1.2 ความเกี่ยวข้องกับผู้นำเข้าหรือผู้ส่งออก</h4>`);
      for (const [i, row] of this.related.entries()) {
        parts.push(
          this.fillRow('ผู้ผลิต', row.producer) +
            this.fillRow('ผู้นำเข้า', row.importer) +
            this.fillRow('ผู้ส่งออก', row.exporter) +
            this.fillRow('ปริมาณการนำเข้า', this.relatedValue(i, 'volume')) +
            this.fillRow('ความเกี่ยวข้อง', row.link),
        );
      }
    }
    if (want('1.3') || all) {
      parts.push(`<h4>1.3 คำขอมาตรการช่วยเหลือ</h4>${this.fillRow('คำอธิบาย', this.priorAid)}`);
    }
    if (want('2') || all) {
      parts.push(`<h3>ส่วนที่ 2 รายละเอียดของสินค้า</h3>
${this.fillRow('ชื่อทางการค้า', this.tradeName)}
${this.fillRow('ชื่อทางวิทยาศาสตร์', this.scienceName)}
${this.fillRow('พิกัดอัตราศุลกากร', this.hsCode)}
${this.fillRow('อัตราอากร', this.duty)}
${this.fillRow('ลักษณะทางกายภาพ', this.physical)}
${this.fillRow('มาตรฐาน', this.standard)}
${this.fillRow('กระบวนการผลิต', this.process)}
${this.fillRow('ช่องทางจำหน่าย', this.channel)}
${this.fillRow('ผู้ใช้ปลายทาง', this.endUser)}
${this.fillRow('มาตรการที่ไม่ใช่ภาษี', this.nonTariff)}
${this.fillRow('แหล่งกำเนิด', this.origin)}
${this.fillRow('ประเทศผู้ส่งออก', this.exporterCountry)}
${this.fillRow('จุดเหมือน', this.samePoint)}
${this.fillRow('จุดต่าง', this.differentPoint)}`);
    }
    for (const id of ['3.1', '3.2', '3.3'] as const) {
      if (!(want(id) || all)) continue;
      const title =
        id === '3.1' ? 'ผู้ผลิตหรือผู้ส่งออกจากต่างประเทศ' : id === '3.2' ? 'ผู้นำเข้าในประเทศ' : 'สมาคมหรือกลุ่มผู้ใช้สินค้า';
      parts.push(`<h4>${id} ${title}</h4>`);
      const rows = this.contactsOf(id);
      if (!rows.length) parts.push('<p>—</p>');
      for (const row of rows) {
        parts.push(this.fillRow('ชื่อ', row.name) + this.fillRow('ที่อยู่', row.address) + this.fillRow('โทรศัพท์', row.phone) + this.fillRow('โทรสาร', row.fax) + this.fillRow('หมายเหตุ', row.note));
      }
    }
    if (want('4.1') || all) {
      parts.push(`<h3>ส่วนที่ 4 แนวโน้มการนำเข้าและความต้องการใช้</h3><h4>4.1 ปริมาณการนำเข้า</h4>${this.fillRow('หน่วย', this.unitImport)}`);
      parts.push('<table><thead><tr><th>ปี</th><th>ปริมาณ</th><th>อัตราเปลี่ยนแปลง (%)</th></tr></thead><tbody>');
      for (const year of this.years) {
        parts.push(
          `<tr><td>${this.escapeHtml(year.label)}</td><td>${this.escapeHtml(this.textOf(`year:importQty:${year.key}`, this.importQty[year.key] ?? '', true) || '—')}</td><td>${this.escapeHtml(this.textOf(`year:importChange:${year.key}`, this.importChange[year.key] ?? '', true) || '—')}</td></tr>`,
        );
      }
      parts.push('</tbody></table>');
    }
    if (want('4.2') || all) {
      parts.push(`<h4>4.2 ความต้องการใช้ภายในประเทศ</h4>${this.fillRow('หน่วย', this.unitDemand)}`);
      parts.push('<table><thead><tr><th>ปี</th><th>ความต้องการใช้</th><th>อัตราเปลี่ยนแปลง (%)</th></tr></thead><tbody>');
      for (const year of this.years) {
        parts.push(
          `<tr><td>${this.escapeHtml(year.label)}</td><td>${this.escapeHtml(this.textOf(`year:demandQty:${year.key}`, this.demandQty[year.key] ?? '', true) || '—')}</td><td>${this.escapeHtml(this.textOf(`year:demandChange:${year.key}`, this.demandChange[year.key] ?? '', true) || '—')}</td></tr>`,
        );
      }
      parts.push('</tbody></table>');
    }
    if (want('4.3') || all) {
      parts.push(`<h4>4.3 แนวโน้มการเพิ่มขึ้น</h4><p>${this.escapeHtml(this.textOf('trend', this.trend, true) || '—')}</p>`);
    }
    if (want('5.1') || all) {
      parts.push(`<h3>ส่วนที่ 5 ผลการดำเนินงานของอุตสาหกรรมภายใน</h3><h4>5.1 ตารางผลประกอบการ</h4>${this.fillRow('หน่วย', this.unitPerformance)}`);
      parts.push('<table><thead><tr><th>ตัวชี้วัด</th>' + this.years.map((y) => `<th>${this.escapeHtml(y.label)}</th>`).join('') + '</tr></thead><tbody>');
      for (const metric of this.performanceRows) {
        parts.push(
          `<tr><td>${this.escapeHtml(metric.label)}</td>${this.years
            .map((y) => `<td>${this.escapeHtml(this.industryValue(metric.key, y.key) || '—')}</td>`)
            .join('')}</tr>`,
        );
      }
      parts.push('</tbody></table>');
      for (const [pi, producer] of this.producers.entries()) {
        parts.push(`<h4>ผู้ผลิต: ${this.escapeHtml(producer.name || `รายที่ ${pi + 1}`)}</h4>`);
        parts.push('<table><thead><tr><th>ตัวชี้วัด</th>' + this.years.map((y) => `<th>${this.escapeHtml(y.label)}</th>`).join('') + '</tr></thead><tbody>');
        for (const metric of this.performanceRows) {
          parts.push(
            `<tr><td>${this.escapeHtml(metric.label)}</td>${this.years
              .map((y) => `<td>${this.escapeHtml(this.producerValue(pi, metric.key, y.key) || '—')}</td>`)
              .join('')}</tr>`,
          );
        }
        parts.push('</tbody></table>');
      }
    }
    if (want('5.2') || all) parts.push(`<h4>5.2 ผลกระทบต่ออุตสาหกรรมภายใน</h4><p>${this.escapeHtml(this.textOf('injury', this.injury, true) || '—')}</p>`);
    if (want('5.3') || all) parts.push(`<h4>5.3 มาตรการปกป้องชั่วคราว</h4><p>${this.escapeHtml(this.textOf('provisional', this.provisional, true) || '—')}</p>`);
    if (want('6.1') || all) parts.push(`<h3>ส่วนที่ 6 แผนปรับตัว</h3><h4>6.1 ข้อได้เปรียบหรือเสียเปรียบ</h4><p>${this.escapeHtml(this.textOf('advantage', this.advantage, true) || '—')}</p>`);
    if (want('6.2') || all) parts.push(`<h4>6.2 แผนปรับปรุง</h4><p>${this.escapeHtml(this.textOf('plan', this.plan, true) || '—')}</p>`);
    if (want('9') || all) {
      const mark = this.signatureUrl
        ? `<p><img src="${this.escapeHtml(this.signatureUrl)}" alt="ลายเซ็น" style="max-height:72pt;max-width:220pt" /></p>`
        : '<p>.............................................................</p>';
      parts.push(`<h3>คำรับรองและลงนาม</h3><p>${this.escapeHtml(this.pledgeText || '—')}</p>
<div class="sign">${mark}<p>(${this.escapeHtml(this.signer || '—')})</p><p>${this.escapeHtml(this.roleTitle || '—')}</p><p>วันที่ ${this.escapeHtml(this.signedDate || '—')}</p></div>`);
    }
    return parts.join('\n');
  }

  protected bundlePageOn(id: string): boolean {
    return this.bundlePage === id;
  }

  protected toggleBundleToc(): void {
    this.bundleTocCollapsed = !this.bundleTocCollapsed;
  }

  protected zoomBundle(delta: number): void {
    const next = this.bundleZoom + delta * 10;
    this.bundleZoom = Math.min(160, Math.max(70, next));
  }

  protected coverTocLines(): string[] {
    return [
      'ส่วนที่ 1 ข้อมูลผู้ยื่นคำขอ',
      'ส่วนที่ 2 รายละเอียดของสินค้า',
      'ส่วนที่ 3 ผู้ผลิต ผู้ส่งออก และผู้นำเข้า',
      'ส่วนที่ 4 แนวโน้มการนำเข้าและความต้องการใช้',
      'ส่วนที่ 5 ผลการดำเนินงานของอุตสาหกรรมภายใน',
      'ส่วนที่ 6 แผนปรับตัว',
      'เอกสารผนวก',
      'คำรับรองและลงนาม',
    ];
  }

  protected yearCells(
    map: 'importQty' | 'importChange' | 'demandQty' | 'demandChange',
  ): { label: string; key: string; value: string }[] {
    return this.years.map((year) => ({
      label: year.label,
      key: `year:${map}:${year.key}`,
      value: this.textOf(`year:${map}:${year.key}`, this[map][year.key] ?? '', true),
    }));
  }

  /** ค่าที่แสดง — mask เฉพาะตอนดูรวมเล่มฉบับเปิดเผย */
  protected textOf(key: string, closed: string, secret = false): string {
    if (this.viewMode !== 'open' || !secret) return closed;
    if (Object.prototype.hasOwnProperty.call(this.openTexts, key)) return this.openTexts[key];
    if (!closed.trim()) return '';
    if (/ข้อมูลลับ|ฉบับเปิดเผย|\[ข้อมูลลับ\]/u.test(closed)) return closed.includes('[ข้อมูลลับ]') ? closed : '[ข้อมูลลับ]';
    return '[ข้อมูลลับ]';
  }

  protected setText(key: string, value: string, secret: boolean, applyClosed: (next: string) => void): void {
    if (this.viewMode === 'open' && secret) {
      this.openTexts = { ...this.openTexts, [key]: value };
      return;
    }
    if (this.viewMode !== 'form') return;
    applyClosed(value);
  }

  protected setSecretField(
    key: 'trend' | 'injury' | 'provisional' | 'advantage' | 'plan',
    event: Event,
  ): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.setText(key, value, true, (next) => {
      this[key] = next;
    });
  }

  protected yearValue(map: Record<string, string>, year: string): string {
    const key = `year:${map === this.importQty ? 'importQty' : map === this.importChange ? 'importChange' : map === this.demandQty ? 'demandQty' : 'demandChange'}:${year}`;
    return this.textOf(key, map[year] ?? '', true);
  }

  protected setYear(map: 'importQty' | 'importChange' | 'demandQty' | 'demandChange', year: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const key = `year:${map}:${year}`;
    this.setText(key, value, true, (next) => {
      this[map] = { ...this[map], [year]: next };
    });
  }

  protected industryValue(metric: string, year: string): string {
    const cell = `${metric}|${year}`;
    return this.textOf(`industry:${cell}`, this.industry[cell] ?? '', true);
  }

  protected setIndustry(metric: string, year: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const cell = `${metric}|${year}`;
    this.setText(`industry:${cell}`, value, true, (next) => {
      this.industry = { ...this.industry, [cell]: next };
    });
  }

  protected producerValue(index: number, metric: string, year: string): string {
    const cell = `${metric}|${year}`;
    return this.textOf(`producer:${index}:${cell}`, this.producers[index]?.cells[cell] ?? '', true);
  }

  protected setProducerName(index: number, event: Event): void {
    if (this.viewMode !== 'form') return;
    const value = (event.target as HTMLInputElement).value;
    this.producers = this.producers.map((row, i) => (i === index ? { ...row, name: value } : row));
  }

  protected setProducer(index: number, metric: string, year: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const cell = `${metric}|${year}`;
    this.setText(`producer:${index}:${cell}`, value, true, (next) => {
      this.producers = this.producers.map((row, i) =>
        i === index ? { ...row, cells: { ...row.cells, [cell]: next } } : row,
      );
    });
  }

  protected addProducer(): void {
    this.producers = [...this.producers, { name: '', cells: {} }];
  }

  protected removeProducer(index: number): void {
    if (this.producers.length < 2) return;
    this.producers = this.producers.filter((_, i) => i !== index);
  }

  protected addRelated(): void {
    this.related = [...this.related, this.blankRelated()];
  }

  protected relatedValue(index: number, field: keyof Related): string {
    const closed = this.related[index]?.[field] ?? '';
    return this.textOf(`related:${index}:${field}`, closed, field === 'volume');
  }

  protected setRelated(index: number, field: keyof Related, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.setText(`related:${index}:${field}`, value, field === 'volume', (next) => {
      this.related = this.related.map((row, i) => (i === index ? { ...row, [field]: next } : row));
    });
  }

  protected removeRelated(index: number): void {
    if (this.related.length < 2) return;
    this.related = this.related.filter((_, i) => i !== index);
  }

  protected addContact(): void {
    const rows = this.contacts[this.section];
    if (!rows) return;
    this.contacts = { ...this.contacts, [this.section]: [...rows, this.blankContact()] };
  }

  protected setContact(index: number, field: keyof Contact, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const rows = this.contacts[this.section] ?? [];
    this.contacts = {
      ...this.contacts,
      [this.section]: rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    };
  }

  protected removeContact(index: number): void {
    const rows = this.contacts[this.section] ?? [];
    if (rows.length < 2) return;
    this.contacts = { ...this.contacts, [this.section]: rows.filter((_, i) => i !== index) };
  }

  protected open(item: TocItem, event?: Event): void {
    this.section = item.id;
    this.docKey = this.visibleDocs[0]?.key ?? this.docKey;
    this.view.detectChanges();
    scrollFormToTop(event);
  }

  protected current(item: TocItem): boolean {
    return this.section === item.id;
  }

  /** จุดเขียว = หัวข้อนั้นกรอกครบแล้ว (ใช้พรีเซนต์เคสตัวอย่างได้ทันที) */
  protected filled(item: TocItem): boolean {
    return this.sectionComplete(item.id);
  }

  private hasText(value: string): boolean {
    return !!value.trim();
  }

  private yearsFilled(map: Record<string, string>): boolean {
    return this.years.every((year) => this.hasText(map[year.key] ?? ''));
  }

  private contactsFilled(key: string): boolean {
    const rows = this.contacts[key] ?? [];
    return rows.some((row) => this.hasText(row.name));
  }

  private industryFilled(): boolean {
    return this.performanceRows.every((metric) =>
      this.years.every((year) => this.hasText(this.industry[`${metric.key}|${year.key}`] ?? '')),
    );
  }

  private sectionComplete(id: string): boolean {
    switch (id) {
      case '1.1':
        return (
          this.hasText(this.company) &&
          this.hasText(this.nationality) &&
          this.hasText(this.address) &&
          this.hasText(this.phone) &&
          !!this.filing &&
          (this.filing === 'self' || this.hasText(this.principal))
        );
      case '1.2':
        return this.related.some(
          (row) =>
            this.hasText(row.producer) ||
            this.hasText(row.importer) ||
            this.hasText(row.exporter) ||
            this.hasText(row.link),
        );
      case '1.3':
        return this.hasText(this.priorAid);
      case '2':
        return (
          this.hasText(this.tradeName) &&
          this.hasText(this.hsCode) &&
          this.hasText(this.physical) &&
          this.hasText(this.origin) &&
          this.hasText(this.samePoint)
        );
      case '3.1':
      case '3.2':
      case '3.3':
      case 'annex-a':
      case 'annex-b1':
      case 'annex-b2':
        return this.contactsFilled(id);
      case '4.1':
        return this.hasText(this.unitImport) && this.yearsFilled(this.importQty);
      case '4.2':
        return this.hasText(this.unitDemand) && this.yearsFilled(this.demandQty);
      case '4.3':
        return this.hasText(this.trend);
      case '5.1':
        return (
          this.hasText(this.unitPerformance) &&
          this.industryFilled() &&
          this.producers.some((row) => this.hasText(row.name))
        );
      case '5.2':
        return this.hasText(this.injury);
      case '5.3':
        return this.hasText(this.provisional);
      case '6.1':
        return this.hasText(this.advantage);
      case '6.2':
        return this.hasText(this.plan);
      case '9':
        return (
          this.ack &&
          this.hasText(this.pledgeText) &&
          this.hasText(this.signer) &&
          this.hasText(this.roleTitle) &&
          this.hasText(this.signedDate)
        );
      case 'other':
        return (this.files['other']?.length ?? 0) > 0;
      default:
        return false;
    }
  }

  protected showDoc(item: DocItem): boolean {
    if (item.section !== this.section) return false;
    if (item.when === 'always') return true;
    if (item.when === 'self') return this.filing === 'self';
    if (item.when === 'all') return this.filing === 'all';
    return this.filing === 'some';
  }

  protected namesOf(key: string): string[] {
    return this.files[key] ?? [];
  }

  protected openDoc(key: string): void {
    this.docKey = key;
  }

  protected setPledgeSigned(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.pledgeSignedName = file.name;
  }

  protected setSignature(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (this.signatureUrl.startsWith('blob:')) URL.revokeObjectURL(this.signatureUrl);
    this.signatureName = file.name;
    this.signatureUrl = URL.createObjectURL(file);
    this.pledgeSignedName = file.name;
    this.view.detectChanges();
  }

  protected draftPledge(): void {
    const who = this.signer.trim() || 'ผู้ลงนาม';
    const role = this.roleTitle.trim();
    const roleLine = role ? ` ตำแหน่ง${role}` : '';
    const org = this.company.trim() || 'ผู้ยื่นคำขอ';
    this.pledgeText = `ข้าพเจ้า ${who}${roleLine} ของ${org} ขอรับรองว่าข้อความในแบบคำขอมาตรการปกป้อง (SG) ตลอดจนเอกสารผนวกและเอกสารหลักฐานที่นำมาประกอบคำขอ เป็นความจริงและถูกต้องทุกประการ หากข้อมูลและเอกสารหลักฐานเป็นเท็จ ข้าพเจ้าขอรับผิดตามกฎหมายแต่เพียงผู้เดียว`;
  }

  protected downloadPledge(): void {
    const mark = this.signatureUrl
      ? `<p><img src="${this.escapeHtml(this.signatureUrl)}" alt="ลายเซ็น" style="max-height:72pt;max-width:220pt" /></p>`
      : '<p>.............................................................</p>';
    const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>คำรับรองและลงนาม SG</title><style>body{margin:24px;color:#0E2346;font-family:Thonburi,Sarabun,sans-serif;font-size:16px;line-height:28px}h3{text-align:center}.sign{margin-top:32px;text-align:center}</style></head><body><h3>คำรับรองและลงนาม</h3><p>${this.escapeHtml(this.pledgeText)}</p><div class="sign">${mark}<p>(${this.escapeHtml(this.signer || '—')})</p><p>${this.escapeHtml(this.roleTitle || '—')}</p><p>วันที่ ${this.escapeHtml(this.signedDate || '—')}</p></div><script>window.onload=function(){window.print()}<\/script></body></html>`;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  protected pick(key: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const name = input.files?.[0]?.name;
    if (!name) return;
    this.files = { ...this.files, [key]: [...this.namesOf(key), name] };
    input.value = '';
  }

  protected removeListed(key: string, name: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.files = { ...this.files, [key]: this.namesOf(key).filter((item) => item !== name) };
  }

  private blankContact(): Contact {
    return { name: '', address: '', phone: '', fax: '', note: '' };
  }

  private blankRelated(): Related {
    return { producer: '', importer: '', exporter: '', link: '', volume: '' };
  }

  private keepSection(): void {
    const ids = this.toc.flatMap((group) => group.items.map((row) => row.id));
    if (!ids.includes(this.section)) this.section = '1.1';
    this.view.detectChanges();
  }
}
