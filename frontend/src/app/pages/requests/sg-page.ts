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
import { sgSampleOf } from './sg-sample-data';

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
    this.draftPledge();
  }

  protected get formCode(): string {
    return this.notice ? 'แบบคำขอประกาศ' : 'แบบคำขอ SG';
  }

  protected get heading(): string {
    return filingMeasureTitle('มาตรการ SG');
  }

  protected get lead(): string {
    return this.notice
      ? 'แบบคำขอท้ายประกาศกระทรวงพาณิชย์ เรื่อง หลักเกณฑ์ วิธีการ และเงื่อนไขในการยื่นคำขอให้พิจารณากำหนดมาตรการปกป้องจากการนำเข้าสินค้าที่เพิ่มขึ้น พ.ศ. 2551'
      : 'คำขอให้พิจารณาดำเนินการกำหนดมาตรการปกป้องจากการนำเข้าสินค้าที่เพิ่มขึ้น ตามพระราชบัญญัติมาตรการปกป้องจากการนำเข้าสินค้าที่เพิ่มขึ้น พ.ศ. 2550';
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

  protected yearValue(map: Record<string, string>, year: string): string {
    return map[year] ?? '';
  }

  protected setYear(map: 'importQty' | 'importChange' | 'demandQty' | 'demandChange', year: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this[map] = { ...this[map], [year]: value };
  }

  protected industryValue(metric: string, year: string): string {
    return this.industry[`${metric}|${year}`] ?? '';
  }

  protected setIndustry(metric: string, year: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.industry = { ...this.industry, [`${metric}|${year}`]: value };
  }

  protected producerValue(index: number, metric: string, year: string): string {
    return this.producers[index]?.cells[`${metric}|${year}`] ?? '';
  }

  protected setProducerName(index: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.producers = this.producers.map((row, i) => (i === index ? { ...row, name: value } : row));
  }

  protected setProducer(index: number, metric: string, year: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.producers = this.producers.map((row, i) =>
      i === index ? { ...row, cells: { ...row.cells, [`${metric}|${year}`]: value } } : row,
    );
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

  protected setRelated(index: number, field: keyof Related, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.related = this.related.map((row, i) => (i === index ? { ...row, [field]: value } : row));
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

  protected draftPledge(): void {
    const who = this.signer.trim() || 'ผู้ลงนาม';
    const role = this.roleTitle.trim();
    const roleLine = role ? ` ตำแหน่ง${role}` : '';
    const org = this.company.trim() || 'ผู้ยื่นคำขอ';
    this.pledgeText = `ข้าพเจ้า ${who}${roleLine} ของ${org} ขอรับรองว่าข้อความในแบบคำขอมาตรการปกป้อง (SG) ตลอดจนเอกสารผนวกและเอกสารหลักฐานที่นำมาประกอบคำขอ เป็นความจริงและถูกต้องทุกประการ หากข้อมูลและเอกสารหลักฐานเป็นเท็จ ข้าพเจ้าขอรับผิดตามกฎหมายแต่เพียงผู้เดียว`;
  }

  protected downloadPledge(): void {
    const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>คำรับรองและลงนาม SG</title><style>body{margin:24px;color:#0E2346;font-family:Thonburi,Sarabun,sans-serif;font-size:16px;line-height:28px}h3{text-align:center}.sign{margin-top:32px;text-align:center}</style></head><body><h3>คำรับรองและลงนาม</h3><p>${this.pledgeText}</p><div class="sign"><p>ลงชื่อ ${this.signer || '................................'} ผู้ยื่นคำขอ</p><p>ตำแหน่ง ${this.roleTitle || '................................'}</p><p>วันที่ ${this.signedDate || '................................'}</p></div><script>window.onload=function(){window.print()}<\/script></body></html>`;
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
