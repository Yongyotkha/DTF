import { ChangeDetectorRef, Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DftButton } from '../../button/button';
import { ThaiDateField } from '../../fields/thai-date-field';
import { FilingTabs } from './filing-tabs';
import { FilledUpload } from './filled-upload';
import { fillApplicant, fillKnown, valueIsWrong, wrongHint } from './form-extract';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import { filingMeasureTitle } from './filing-intent';
import { caseFormExtra } from './case-form';
import { caseForForm, findListedCase, measureInForce, type ListedCase } from './request-cases';
import { scrollFormToTop } from './form-scroll';

type TocItem = { id: string; label: string };
type TocGroup = { label: string; items: TocItem[] };
type DocWhen = 'always' | 'self' | 'all' | 'some' | 'power' | 'dumping' | 'subsidy' | 'completion';
type DocItem = { key: string; label: string; accept: string; hint: string; section: string; when: DocWhen };
type PartyRow = { name: string; address: string; phone: string; fax: string; web: string; email: string };
type Filing = 'self' | 'all' | 'some';

@Component({
  selector: 'app-por6-page',
  imports: [TopHeader, SideNav, RouterLink, DftButton, StatusTag, ThaiDateField, FilledUpload, FilingTabs],
  templateUrl: './por6-page.html',
  styleUrl: './por1-page.css',
})
export class Por6Page {
  protected readonly filingTitle = filingMeasureTitle('มาตรการ AC');
  protected measure: 'dumping' | 'subsidy' = 'dumping';
  protected filing: Filing = 'self';
  protected power = false;
  protected company = '';
  protected nationality = '';
  protected address = '';
  protected phone = '';
  protected fax = '';
  protected email = '';
  protected agent = '';
  protected agentPhone = '';
  protected agentFax = '';
  protected agentEmail = '';
  protected priorAid = '';
  protected adapt = '';
  protected notice = '';
  protected noticeDate = '';
  protected subjectGoods = '';
  protected subjectHs = '';
  protected country = '';
  protected subjectParties = '';
  protected currency = '';
  protected exchange = '';
  protected exchangeSource = '';
  protected tradePattern = '';
  protected modes: Record<string, boolean> = {};
  protected modifyWhere: 'origin' | 'other' = 'origin';
  protected modifyCountry = '';
  protected transitCountry = '';
  protected lowRateNames = '';
  protected completeWhere: 'thailand' | 'other' = 'thailand';
  protected completeCountry = '';
  protected assembleWhere: 'thailand' | 'other' = 'thailand';
  protected assembleCountry = '';
  protected consideredGoods = '';
  protected consideredHs = '';
  protected valueAdded = '';
  protected otherMode = '';
  protected economy = '';
  protected priceEffect = '';
  protected volumeEffect = '';
  protected dumpingProof = '';
  protected subsidyProof = '';
  protected compare: Record<string, { left: string; right: string }> = {};
  protected grantor = '';
  protected grantorId = '';
  protected companyAttorney = '';
  protected attorney = '';
  protected attorneyId = '';
  protected scopes: Record<string, boolean> = { file: true, amend: true, contact: true, process: true };
  protected scopeOther = '';
  protected ack = false;
  protected signer = '';
  protected signerPrint = '';
  protected roleTitle = '';
  protected signedDate = '';
  protected pledgeText =
    'ข้าพเจ้าขอรับรองว่า ข้อความข้างต้นนี้ตลอดจนข้อความในเอกสารผนวกที่แนบและเอกสารหลักฐานที่นำมาประกอบคำขอฉบับนี้เป็นความจริงและถูกต้องทุกประการและหากข้อมูลและเอกสารหลักฐานที่ปรากฏในคำขอฉบับนี้เป็นข้อมูลเท็จ ข้าพเจ้าขอรับผิดตามกฎหมายแต่เพียงผู้เดียว และขอรับรองว่าข้าพเจ้าได้รับมอบหมายให้ดำเนินการแทนผู้ร้องเรียนรายอื่นดังกล่าวในฐานะผู้ยื่นคำขอ';
  protected pledgeSignedName = '';
  protected viewing = false;
  protected embedded = false;
  protected returnCase = '';
  /** Case ID ของมาตรการ AD/CVD ที่ถูกหลบเลี่ยง (ตอนยื่นคำขอใหม่) */
  protected baseCase = '';
  protected baseLabel = '';
  protected caseRef = '';
  protected reviewOpen = false;
  protected uploadOpen = false;
  protected readOn = false;
  protected docKey = 'cert';
  protected section = '1.1';
  protected files: Record<string, string[]> = {};
  protected parties: Record<string, PartyRow[]> = {
    '3.1': [this.blankParty()],
    '5.1': [this.blankParty()],
    '5.2': [this.blankParty()],
    '5.3': [this.blankParty()],
    'annex-a': [this.blankParty()],
    'annex-b1': [this.blankParty()],
    'annex-b2': [this.blankParty()],
  };
  protected readonly modeOptions = [
    { key: 'modify', label: '(1) แก้ไขดัดแปลงสินค้าที่ถูกใช้มาตรการเพียงเล็กน้อย โดยไม่มีผลต่อลักษณะหรือคุณสมบัติที่สำคัญ' },
    { key: 'transit', label: '(2) ส่งสินค้าที่ถูกใช้มาตรการจากประเทศที่ถูกใช้มาตรการมาประเทศไทยโดยผ่านประเทศอื่น' },
    { key: 'lowrate', label: '(3) ส่งผ่านผู้ผลิตหรือผู้ส่งออกที่ไม่ถูกเรียกเก็บ หรือถูกเรียกเก็บในอัตราที่ต่ำกว่า' },
    { key: 'complete', label: '(4) นำสินค้าที่ยังทำไม่สำเร็จมาทำให้สำเร็จในประเทศไทยหรือในประเทศอื่น' },
    { key: 'assemble', label: '(5) นำส่วนประกอบหรือชิ้นส่วนมาประกอบเป็นสินค้าที่เหมือนกับสินค้าที่ถูกใช้มาตรการ' },
    { key: 'other', label: '(6) รูปแบบอื่น' },
  ];
  protected readonly compareRows = [
    '1. ชื่อสินค้า ชื่อทางการค้า และชื่อทางวิทยาศาสตร์',
    '2. พิกัดอัตราศุลกากร และอัตราอากรขาเข้า',
    '3. ลักษณะทางกายภาพและโครงสร้าง',
    '4. ลักษณะทางเคมี',
    '5. มาตรฐานทางอุตสาหกรรม',
    '6. ขั้นตอนและกระบวนการผลิต',
    '7. ต้นทุนในการผลิตหรือดัดแปลงสินค้า',
    '8. ผู้ใช้สินค้าขั้นสุดท้าย',
    '9. การนำสินค้าไปใช้ขั้นสุดท้าย',
    '10. ความสามารถของการใช้สินค้าทดแทนกัน',
    '11. ความต้องการและความคาดหวังของลูกค้า',
    '12. ช่องทางการจัดจำหน่าย',
    '13. การทำการตลาดของสินค้า',
    '14. ราคาสินค้า',
    '15. การกำหนดราคาสินค้า',
    '16. มาตรการนำเข้าที่มิใช่ภาษี',
    '17. ประเทศแหล่งกำเนิด',
    '18. ประเทศผู้ส่งออก',
    '19. ข้อเปรียบเทียบอื่น',
  ];
  protected readonly scopeOptions = [
    { key: 'file', label: 'ยื่นคำขอและเอกสารประกอบคำขอ' },
    { key: 'amend', label: 'เปลี่ยนแปลงหรือแก้ไขข้อความหรือเอกสารตามคำขอ' },
    { key: 'contact', label: 'ให้ข้อมูลเพิ่มเติมและติดต่อประสานงานกับเจ้าหน้าที่' },
    { key: 'process', label: 'ดำเนินการแทนตลอดกระบวนการยื่นคำขอและกระบวนการไต่สวน' },
    { key: 'other', label: 'อื่น ๆ' },
  ];
  protected readonly supportDocs: DocItem[] = [
    { key: 'cert', label: 'หนังสือรับรองบริษัท', accept: '.png,.jpg,.jpeg,.pdf', hint: 'เฉพาะนามสกุล png, jpg, jpeg, pdf', section: '1.1', when: 'self' },
    { key: 'goodsList', label: 'รายการสินค้าที่ผลิตและ/หรือจำหน่าย', accept: '.png,.jpg,.jpeg,.pdf,.xls,.xlsx,.doc,.docx', hint: 'เฉพาะนามสกุล png, jpg, jpeg, pdf, xls, xlsx, doc, docx', section: '1.1', when: 'self' },
    { key: 'adapt', label: 'หลักฐานการปรับตัวและการดูแลผู้ใช้สินค้า', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'เอกสารหลักฐานประกอบข้อ 1.3', section: '1.3', when: 'always' },
    { key: 'trade', label: 'ตารางปริมาณและมูลค่าการนำเข้า', accept: '.xls,.xlsx,.pdf', hint: 'เปรียบเทียบก่อนและหลังการใช้มาตรการ', section: '3.2', when: 'always' },
    { key: 'modeProof', label: 'หลักฐานรูปแบบการหลบเลี่ยง', accept: '.png,.jpg,.jpeg,.pdf,.xls,.xlsx,.doc,.docx', hint: 'เอกสารที่น่าเชื่อถือของรูปแบบที่เลือกในข้อ 3.3', section: '3.3', when: 'always' },
    { key: 'valueAdded', label: 'ตารางคำนวณมูลค่าเพิ่มหรือสัดส่วนชิ้นส่วน', accept: '.xls,.xlsx,.pdf', hint: 'มูลค่าเพิ่มน้อยกว่าร้อยละ 25 และชิ้นส่วนไม่ต่ำกว่าร้อยละ 60 ตามรูปแบบที่เลือก', section: '3.3', when: 'completion' },
    { key: 'economy', label: 'หลักฐานเหตุผลทางเศรษฐกิจ', accept: '.png,.jpg,.jpeg,.pdf,.xls,.xlsx,.doc,.docx', hint: 'เอกสารสนับสนุนข้อ 3.4', section: '3.4', when: 'always' },
    { key: 'price', label: 'หลักฐานการบั่นทอนด้านราคา', accept: '.xls,.xlsx,.pdf', hint: 'เอกสารเปรียบเทียบราคา', section: '3.5', when: 'always' },
    { key: 'qty', label: 'หลักฐานการบั่นทอนด้านปริมาณ', accept: '.xls,.xlsx,.pdf', hint: 'เอกสารเปรียบเทียบปริมาณ', section: '3.5', when: 'always' },
    { key: 'dumping', label: 'หลักฐานการทุ่มตลาด', accept: '.png,.jpg,.jpeg,.pdf,.xls,.xlsx,.doc,.docx', hint: 'มูลค่าปกติ ราคาส่งออกหรือราคาขาย และปัจจัยที่ปรับเทียบ', section: '3.6', when: 'dumping' },
    { key: 'subsidy', label: 'หลักฐานการอุดหนุนที่ยังมีอยู่', accept: '.png,.jpg,.jpeg,.pdf,.xls,.xlsx,.doc,.docx', hint: 'เอกสารที่แสดงว่าประโยชน์จากการอุดหนุนยังมีอยู่', section: '3.6', when: 'subsidy' },
    { key: 'support', label: 'ข้อมูลสนับสนุนอื่น', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'เอกสารอื่นที่เกี่ยวข้องกับการหลบเลี่ยง', section: '3.7', when: 'always' },
    { key: 'catalog', label: 'ตัวอย่าง แค็ตตาล็อก หรือเอกสารโฆษณา', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ประกอบลักษณะทางกายภาพของสินค้า', section: '4', when: 'always' },
    { key: 'aCert', label: 'หนังสือรับรองบริษัทของผู้ผลิตทุกราย', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ของผู้ผลิตที่ผู้ยื่นกระทำการแทนทั้งหมด', section: 'annex-a', when: 'all' },
    { key: 'aPower', label: 'หนังสือมอบอำนาจของผู้ผลิตทุกราย', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'ของผู้ผลิตที่ผู้ยื่นกระทำการแทนทั้งหมด', section: 'annex-a', when: 'all' },
    { key: 'aVolume', label: 'รายการและปริมาณสินค้าของผู้ผลิตทุกราย', accept: '.xls,.xlsx,.pdf,.doc,.docx', hint: 'ปริมาณที่ผลิตและหรือจำหน่าย', section: 'annex-a', when: 'all' },
    { key: 'bCert', label: 'หนังสือรับรองบริษัทของผู้ผลิตที่ถูกแทน', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ของผู้ผลิตที่ได้ขอให้กระทำการแทน', section: 'annex-b1', when: 'some' },
    { key: 'bPower', label: 'หนังสือมอบอำนาจของผู้ผลิตที่ถูกแทน', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'ของผู้ผลิตที่ได้ขอให้กระทำการแทน', section: 'annex-b1', when: 'some' },
    { key: 'bVolume', label: 'รายการและปริมาณสินค้าของผู้ผลิตที่ถูกแทน', accept: '.xls,.xlsx,.pdf,.doc,.docx', hint: 'ปริมาณที่ผลิตและหรือจำหน่าย', section: 'annex-b1', when: 'some' },
    { key: 'b2Volume', label: 'รายการและปริมาณสินค้าของผู้ผลิตที่ไม่ได้ขอให้แทน', accept: '.xls,.xlsx,.pdf,.doc,.docx', hint: 'ของผู้ผลิตที่มิได้ขอให้กระทำการแทนทุกราย', section: 'annex-b2', when: 'some' },
    { key: 'poaSigned', label: 'หนังสือมอบอำนาจฉบับลงนาม', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ลงชื่อ ปิดอากรแสตมป์ และประทับตรานิติบุคคล', section: 'annex-c', when: 'power' },
    { key: 'poaCert', label: 'หนังสือรับรองนิติบุคคลหรือสมาคม', accept: '.png,.jpg,.jpeg,.pdf', hint: 'ออกให้ไม่เกิน 3 เดือนนับถึงวันที่ยื่นคำขอ', section: 'annex-c', when: 'power' },
    { key: 'poaId', label: 'สำเนาบัตรหรือหนังสือเดินทางของผู้มอบอำนาจ', accept: '.png,.jpg,.jpeg,.pdf', hint: 'คนต่างด้าวใช้สำเนาหนังสือเดินทาง', section: 'annex-c', when: 'power' },
    { key: 'poaWitness', label: 'สำเนาบัตรหรือหนังสือเดินทางของพยาน', accept: '.png,.jpg,.jpeg,.pdf', hint: 'คนต่างด้าวใช้สำเนาหนังสือเดินทาง', section: 'annex-c', when: 'power' },
    { key: 'other', label: 'เอกสารประกอบอื่น', accept: '.png,.jpg,.jpeg,.pdf,.doc,.docx', hint: 'ภาคผนวกหรือเอกสารเพิ่มเติม', section: 'other', when: 'always' },
  ];

  constructor(
    private readonly view: ChangeDetectorRef,
    route: ActivatedRoute,
  ) {
    const code = route.snapshot.queryParamMap.get('case') ?? '';
    this.returnCase = /^[A-Za-z0-9]+$/.test(code) ? code : '';
    this.embedded = !!route.snapshot.data['review'];
    this.viewing = (route.snapshot.queryParamMap.get('view') === '1' || this.embedded) && !!this.returnCase;
    if (this.viewing) {
      this.fillCase();
      return;
    }
    const base = route.snapshot.queryParamMap.get('base') ?? '';
    const baseItem = /^[A-Za-z0-9]+$/.test(base) ? findListedCase(base) : undefined;
    if (baseItem) {
      this.baseCase = baseItem.code;
      this.baseLabel = `${baseItem.code} ${baseItem.goods}`;
      this.fillFromBase(baseItem);
    }
  }

  protected get completion(): boolean {
    return !!this.modes['complete'] || !!this.modes['assemble'];
  }

  protected get toc(): TocGroup[] {
    const annex: TocItem[] = [];
    if (this.filing === 'all') annex.push({ id: 'annex-a', label: 'เอกสารผนวก ก. ผู้ผลิตทั้งหมด' });
    if (this.filing === 'some') {
      annex.push({ id: 'annex-b1', label: 'เอกสารผนวก ข. ผู้ผลิตที่ถูกแทน' });
      annex.push({ id: 'annex-b2', label: 'เอกสารผนวก ข. ผู้ผลิตที่ไม่ได้ขอให้แทน' });
    }
    if (this.power) annex.push({ id: 'annex-c', label: 'เอกสารผนวก ค. หนังสือมอบอำนาจ' });
    return [
      {
        label: 'ส่วนที่ 1 ข้อมูลทั่วไป',
        items: [
          { id: '1.1', label: '1.1 ผู้ยื่นคำขอ' },
          { id: '1.2', label: '1.2 คำขอมาตรการช่วยเหลือ' },
          { id: '1.3', label: '1.3 การปรับตัว' },
        ],
      },
      {
        label: 'ส่วนที่ 2 มาตรการที่มีการหลบเลี่ยง',
        items: [{ id: '2', label: 'ประกาศ สินค้า ประเทศ และผู้ถูกใช้มาตรการ' }],
      },
      {
        label: 'ส่วนที่ 3 การหลบเลี่ยงมาตรการตอบโต้',
        items: [
          { id: '3.1', label: '3.1 ผู้ถูกกล่าวหา' },
          { id: '3.2', label: '3.2 การเปลี่ยนรูปแบบทางการค้า' },
          { id: '3.3', label: '3.3 รูปแบบการหลบเลี่ยง' },
          { id: '3.4', label: '3.4 เหตุผลทางเศรษฐกิจ' },
          { id: '3.5', label: '3.5 การบั่นทอนราคาและปริมาณ' },
          { id: '3.6', label: '3.6 หลักฐานการทุ่มตลาดหรือการอุดหนุน' },
          { id: '3.7', label: '3.7 หลักฐานสนับสนุนอื่น' },
        ],
      },
      {
        label: 'ส่วนที่ 4 รายละเอียดสินค้าที่ถูกพิจารณา',
        items: [{ id: '4', label: this.completion ? '4.2 เปรียบเทียบสินค้าที่ทำให้สำเร็จหรือประกอบ' : '4.1 เปรียบเทียบสินค้าที่ถูกพิจารณา' }],
      },
      {
        label: 'ส่วนที่ 5 ผู้มีส่วนได้เสียอื่น',
        items: [
          { id: '5.1', label: '5.1 ผู้นำเข้า' },
          { id: '5.2', label: '5.2 ผู้ใช้สินค้า' },
          { id: '5.3', label: '5.3 ผู้ซื้อจากผู้ยื่น' },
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

  protected get partyRows(): PartyRow[] {
    return this.parties[this.section] ?? [];
  }

  protected get filingLabel(): string {
    if (this.filing === 'all') return 'กระทำการแทนผู้ผลิตทั้งหมด';
    if (this.filing === 'some') return 'กระทำการแทนผู้ผลิตบางส่วน';
    return 'ยื่นคำขอในนามตนเอง';
  }

  protected get compareTitle(): string {
    return this.completion
      ? 'สินค้าที่ทำให้สำเร็จหรือประกอบเป็นสินค้าที่เหมือนกับสินค้าที่ถูกใช้มาตรการ'
      : 'สินค้าที่ถูกพิจารณา';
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

  protected setPower(value: boolean): void {
    this.power = value;
    this.keepSection();
  }

  protected toggleMode(key: string, checked: boolean): void {
    this.modes = { ...this.modes, [key]: checked };
    this.view.detectChanges();
  }

  protected toggleScope(key: string, checked: boolean): void {
    this.scopes = { ...this.scopes, [key]: checked };
  }

  protected setCompare(row: string, side: 'left' | 'right', event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    const current = this.compare[row] ?? { left: '', right: '' };
    this.compare = { ...this.compare, [row]: { ...current, [side]: value } };
  }

  protected addParty(): void {
    const rows = this.parties[this.section];
    if (!rows) return;
    this.parties = { ...this.parties, [this.section]: [...rows, this.blankParty()] };
  }

  protected setParty(index: number, field: keyof PartyRow, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const rows = this.parties[this.section] ?? [];
    this.parties = {
      ...this.parties,
      [this.section]: rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    };
  }

  protected removeParty(index: number): void {
    const rows = this.parties[this.section] ?? [];
    if (rows.length < 2) return;
    this.parties = { ...this.parties, [this.section]: rows.filter((_, i) => i !== index) };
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

  protected filled(item: TocItem): boolean {
    if (this.viewing) return this.sectionReady(item.id);
    const ids = this.toc.flatMap((group) => group.items.map((row) => row.id));
    return ids.indexOf(item.id) <= ids.indexOf(this.section);
  }

  private sectionReady(id: string): boolean {
    const text = (value: string) => !!value.trim();
    if (id === '1.1') return text(this.company) && text(this.nationality) && text(this.address) && text(this.phone);
    if (id === '1.2') return text(this.priorAid);
    if (id === '1.3') return text(this.adapt);
    if (id === '2') return text(this.notice) && text(this.subjectGoods) && text(this.country) && text(this.subjectParties);
    if (id === '3.1') return (this.parties['3.1'] ?? []).some((row) => text(row.name));
    if (id === '3.2') return text(this.tradePattern) || this.namesOf('trade').length > 0;
    if (id === '3.3') return this.modeOptions.some((mode) => this.modes[mode.key]);
    if (id === '3.4') return text(this.economy);
    if (id === '3.5') return text(this.priceEffect) && text(this.volumeEffect);
    if (id === '3.6') return this.measure === 'dumping' ? text(this.dumpingProof) : text(this.subsidyProof);
    if (id === '3.7') return this.namesOf('support').length > 0;
    if (id === '4') return this.namesOf('catalog').length > 0 || Object.values(this.compare).some((row) => text(row.left) || text(row.right));
    if (id === '5.1' || id === '5.2' || id === '5.3') return (this.parties[id] ?? []).some((row) => text(row.name));
    if (id === 'annex-c') return this.namesOf('poaSigned').length > 0;
    if (id === '9') return this.ack && text(this.signer) && text(this.signedDate);
    if (id === 'other') return this.namesOf('other').length > 0;
    return false;
  }

  protected showDoc(item: DocItem): boolean {
    if (item.section !== this.section) return false;
    if (item.when === 'always') return true;
    if (item.when === 'self') return this.filing === 'self';
    if (item.when === 'all') return this.filing === 'all';
    if (item.when === 'some') return this.filing === 'some';
    if (item.when === 'power') return this.power;
    if (item.when === 'dumping') return this.measure === 'dumping';
    if (item.when === 'subsidy') return this.measure === 'subsidy';
    return this.completion;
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
    this.pledgeText = `ข้าพเจ้า ${who}${roleLine} ของ${org} ขอรับรองว่าข้อความในแบบ ปร.6 ตลอดจนเอกสารผนวกและเอกสารหลักฐานที่นำมาประกอบคำขอ เป็นความจริงและถูกต้องทุกประการ หากข้อมูลและเอกสารหลักฐานเป็นเท็จ ข้าพเจ้าขอรับผิดตามกฎหมายแต่เพียงผู้เดียว และขอรับรองว่าข้าพเจ้าได้รับมอบหมายให้ดำเนินการแทนผู้ร้องเรียนรายอื่นในฐานะผู้ยื่นคำขอ`;
  }

  protected downloadPledge(): void {
    const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>คำรับรองและลงนาม ปร.6</title><style>body{margin:24px;color:#0E2346;font-family:Thonburi,Sarabun,sans-serif;font-size:16px;line-height:28px}h3{text-align:center}.sign{margin-top:32px;text-align:center}</style></head><body><h3>คำรับรองและลงนาม</h3><p>${this.pledgeText}</p><div class="sign"><p>ลงชื่อ ${this.signer || '................................'} ผู้ยื่นคำขอ/ผู้รับมอบอำนาจ</p><p>(${this.signerPrint || '................................'})</p><p>ตำแหน่ง ${this.roleTitle || '................................'}</p><p>วันที่ ${this.signedDate || '................................'}</p></div><script>window.onload=function(){window.print()}<\/script></body></html>`;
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

  private fillCase(): void {
    const item = caseForForm(this.returnCase, 'ปร.6');
    if (!item) return;
    this.caseRef = item.ref;
    if (item.id === 'ac1001') {
      this.fillAlloy();
      return;
    }
    const extra = caseFormExtra(item);
    this.caseRef = item.ref;
    this.measure = 'dumping';
    if (item.code === 'AC1001') this.modes = { ...this.modes, modify: true };
    this.company = item.applicant || '';
    this.nationality = item.applicant?.includes('ในประเทศ') ? 'ไทย' : '';
    this.subjectGoods = item.goods;
    this.country = item.origins?.[0] ?? '';
    this.subjectParties = extra.exporters.join(' และ ');
    this.notice = extra.notice;
    this.power = extra.power;
    this.parties['3.1'] = extra.exporters.length
      ? extra.exporters.map((name) => ({ name, address: '', phone: '', fax: '', web: '', email: '' }))
      : [this.blankParty()];
    const attach = (key: string, names: string[]) => {
      if (names.length) this.files = { ...this.files, [key]: names };
    };
    attach('goodsList', extra.files.goods);
    attach('trade', extra.files.trade);
    attach('catalog', extra.files.catalog);
    attach('modeProof', extra.files.inquiry);
    attach('poaSigned', extra.files.power);
  }

  /** แบบ ปร.6 คำขอหลบเลี่ยงมาตรการ AD เหล็กแผ่นรีดร้อนเจืออัลลอย (จีน) ยื่น 12/01/2566 ข้อมูลตามแบบฉบับเปิดเผยที่ยื่นจริง */
  private fillAlloy(): void {
    this.measure = 'dumping';
    this.filing = 'some';
    this.power = true;
    this.company = 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน) และ บริษัท จี สตีล จำกัด (มหาชน)';
    this.nationality = 'ไทย';
    this.address = 'เลขที่ 28/1 อาคารประภาวิทย์ ชั้น 2-3 ถนนสุรศักดิ์ แขวงสีลม เขตบางรัก กรุงเทพฯ 10500';
    this.phone = '02-238-3063';
    this.fax = '02-236-8892';
    this.email = 'kittikomp@ssi-steel.com';
    this.agent = 'นายกิตติคม พูลสมบัติ หรือ นายประกิต กาญจนการไกร';
    this.agentPhone = '02-238-3063 ต่อ 1288';
    this.agentFax = '02-236-8892';
    this.agentEmail = 'kittikomp@ssi-steel.com, prakitk@ssi-steel.com';
    this.priorAid = [
      '1) AD เหล็กแผ่นรีดร้อน 14 ประเทศ: ประกาศผลทบทวน 21 พ.ค. 2558 และ 8 มิ.ย. 2564 สถานะบังคับใช้',
      '2) AD เหล็กแผ่นรีดร้อน จีนและมาเลเซีย: ประกาศ 11 ส.ค. 2554, ผลทบทวน 22 มิ.ย. 2560, เปิดทบทวน 20 มิ.ย. 2565 สถานะอยู่ระหว่างทบทวน',
      '3) AD เหล็กแผ่นรีดร้อนเจือโบรอน จีน: ประกาศ 25 ธ.ค. 2555, ผลทบทวน 12 ธ.ค. 2561 สถานะบังคับใช้',
      '4) AD เหล็กแผ่นรีดร้อน บราซิล อิหร่าน ตุรกี: ประกาศ 15 พ.ค. 2560 สถานะอยู่ระหว่างทบทวน',
      '5) AD เหล็กแผ่นรีดร้อน เวียดนาม อียิปต์: ประกาศ 30 พ.ย. 2564 สถานะบังคับใช้',
      '6) มาตรการปกป้อง เหล็กแผ่นรีดร้อนเจืออื่น ๆ: 13 ก.ย. 2556 ยุติ 27 ก.พ. 2562',
      '7) มาตรการปกป้อง เหล็กแผ่นรีดร้อนไม่เจือ: 22 ธ.ค. 2557 ยุติ 7 มิ.ย. 2563',
    ].join('\n');
    this.adapt = 'อุตสาหกรรมภายในบริษัทได้มีการพัฒนาปรับตัวและปรับปรุงโครงสร้างการผลิตให้สามารถแข่งขันในตลาด และมีการดูแลผู้ใช้สินค้าที่ได้รับผลกระทบจากการใช้มาตรการตอบโต้ฯ โดยมีรายละเอียดดังสิ่งที่ส่งมาด้วย 1';
    this.notice = 'การตอบโต้การทุ่มตลาดสินค้าเหล็กแผ่นรีดร้อนชนิดเป็นม้วนและไม่เป็นม้วนที่มีแหล่งกำเนิดจากสาธารณรัฐประชาชนจีนและประเทศมาเลเซีย (ฉบับที่ 3) พ.ศ. 2554';
    this.noticeDate = '11/08/2554';
    this.subjectGoods = 'สินค้าเหล็กแผ่นรีดร้อนชนิดเป็นม้วนและไม่เป็นม้วน ที่มีแหล่งกำเนิดจากสาธารณรัฐประชาชนจีนและประเทศมาเลเซีย ความหนา 0.9 ถึง 100.0 มม. ความกว้าง 100 ถึง 3,200 มม.';
    this.subjectHs = 'ตามสิ่งที่ส่งมาด้วย 2.1';
    this.country = 'สาธารณรัฐประชาชนจีน';
    this.subjectParties = 'สาธารณรัฐประชาชนจีน อัตราอากร AD เท่ากับ 30.91% ทั้งหมด';
    this.parties['3.1'] = [
      { name: "ANGANG STEEL COMPANY LIMITED", address: "Ansteel Factory, Tiexi District, ANSHAN, LIA 114021, CN", phone: "86-412-673-4878", fax: "86-412-672-7772", web: "http://www.ansteel.com.cn", email: "" },
      { name: "ANGANG STEEL COMPANY LIMITED BAYUQUAN IRON & STEEL SUBSIDIARY", address: "Production Area of Angang Steel, Tie Xi District, Anshan City, Liaoning", phone: "86-41-2673-4878", fax: "86-41-2672-7772", web: "http://en.ansteel.cn/about/lianxiwomen/", email: "ag6723090@163.com" },
      { name: "BAOSHAN IRON & STEEL CO., LTD.", address: "Baosteel Administrative Center, No. 885 Fujin Road, Baoshan District, Shanghai 201900", phone: "86 21 2664 7000", fax: "86 21 2664 6999", web: "www.baosteel.com", email: "ir@baosteel.com" },
      { name: "BAOSTEEL ZHANJIANG IRON & STEEL CO., LTD.", address: "Baosteel Zhanjiang Iron & Steel Plant, Dongjian town, Donghai Island, Zhanjiang City, Guangdong Province, 430083 China", phone: "86-27-8689-1081", fax: "86-27-8680-7875", web: "www.baosteel.com/about/product", email: "" },
      { name: "BENGANG STEEL PLATES CO., LTD", address: "16 Renmin Road Pingshan District Benxi Liaoning Benxi, Liaoning, 117000 China", phone: "86-24-4782-8360", fax: "86-24-4782-4158", web: "", email: "bgbczjc761@126.com" },
      { name: "HBIS COMPANY LIMITED CHENGDE BRANCH", address: "No.1 Gangcheng road, Luanhe town, Shuangluan district, Chengde city, Hebei province 067102", phone: "86 31 4407 6988", fax: "86 31 4407 6781", web: "www.cdsteel.cn", email: "cg@cdsteel.cn" },
      { name: "HEBEI YANSHAN IRON AND STEEL GROUP CO.,LTD.", address: "No.9 Binhe Road, Tangshan, Hebei,China, 063000", phone: "86 31 5270 2409", fax: "86 31 5270 2449", web: "www.tangsteel.com", email: "" },
      { name: "JIANGSU SHAGANG GROUP CO., LTD", address: "Jinfeng Town Zhangjiagang, 215600 China", phone: "86-512-5856-8800", fax: "86-512-5855-0336", web: "www.sha-steel.com", email: "" },
      { name: "MINMETALS YINGKOU MEDIUM PLATE CO.,LTD.", address: "No.1 Fanrong Road, Yejin Street, Laobian District Yingkou, Liaoning, 115005 china", phone: "86-417-3256-011", fax: "86-417-3256-000", web: "www.rgykzb.com/en/", email: "" },
      { name: "NANJING IRON & STEEL COMPANY LIMITED", address: "Xiyejiadian Liouhe Dt. Nanjing Jiangsu Nanjing; Jiangsu; 210035 China", phone: "86-25-5707-2073", fax: "", web: "www.600282.net", email: "nggf@600282.net" },
      { name: "NANYANG HANYE SPECIAL STEEL CO., LTD.", address: "Huiche Industrial Zone Xixia County Nanyang, 474500 China", phone: "86-377-6969-5621", fax: "86-377-6039-6230", web: "www.hanyesteel.com", email: "contact@hanyesteel.com" },
      { name: "RIZHAO STEEL WIRE CO.,LTD.", address: "No. 600 Yanhai Road, Rizhao City, Shandong, 276803 China", phone: "86-633-2969-580", fax: "86-633-6181-166", web: "https://rizhaosteel.diytrade.com/", email: "" },
      { name: "RIZHAO STEEL YINGKOU MEDIUM PLATE CO.,LTD.", address: "No.600, Binhai Road，Rizhao City, Shandong, China", phone: "86-633-6187610", fax: "", web: "https://www.rizhaosteel.com/en/", email: "rzgt@rizhaosteel.com" },
      { name: "SHANGHAI MEISHAN IRON & STEEL CO., LTD", address: "Xinjian Zhonghuamenwai Yuhuatai District Nanjing, 210039 China", phone: "86-25-8636-3114", fax: "", web: "", email: "" },
      { name: "TANGSHAN YANSHAN IRON AND STEEL CO.,LTD", address: "West Qian'an Railway Station Qian'an City Tangshan, 063000 China", phone: "86-315-7967-902", fax: "", web: "", email: "" },
      { name: "XINYU IRON & STEEL CO., LTD.", address: "Xinyu Iron and Steel Group, Xingang Metallurgical Road, Yushui District, Xinyu City, 338001 China", phone: "86-790-6293-157", fax: "86-790-6294-999", web: "www.xinsteel.com.cn", email: "zyj@xinsteel.com.cn" },
      { name: "ZHONGPU (HANDAN) IRON AND STEEL CO.,LTD.", address: "Yangyi Town, Wu an City, Hebei Province, 056305", phone: "86-310-5178-900", fax: "", web: "http://www.pygt.cn/indexEng.asp", email: "pygt@pygt.cn" },
    ];
    this.currency = 'บาท';
    this.exchange = 'ตามสิ่งที่ส่งมาด้วย 12, 14 และ 20';
    this.exchangeSource = 'ธนาคารแห่งประเทศไทย';
    this.tradePattern = 'หลังมีมาตรการ AD HR จีน/มาเลเซีย ผู้ส่งออกเปลี่ยนมาส่งสินค้าเหล็กแผ่นรีดร้อนเจืออัลลอยอื่นที่ไม่ใช่โบรอน เพื่อไม่ต้องชำระอากร AD ปริมาณนำเข้าสินค้า AC เพิ่มจาก 173,296.25 ตันในปี 2564 เป็น 377,320.83 ตันในปี 2565 (เพิ่มขึ้น 117.73%) และมีสัดส่วนต่อการผลิตในประเทศ 16.33% (ตารางที่ 3.2.1-3.2.2)';
    this.modes = { ...this.modes, modify: true };
    this.modifyWhere = 'origin';
    this.consideredGoods = 'สินค้าเหล็กแผ่นรีดร้อนชนิดเป็นม้วนและไม่เป็นม้วน เจืออัลลอย ความหนา 0.9 ถึง 100.0 มม. ความกว้าง 100 ถึง 3,200 มม. แหล่งกำเนิดจากสาธารณรัฐประชาชนจีน (ค่าเคมีตามสิ่งที่ส่งมาด้วย 15)';
    this.consideredHs = 'ตามสิ่งที่ส่งมาด้วย 3';
    this.economy = 'ราคานำเข้ารวม 31,138.82 บาท/ตัน ต่ำกว่าราคาสินค้าที่ถูกใช้มาตรการ AD หลังรวมอากรนำเข้าและอากร AD (40,901.70 บาท/ตัน) อยู่ 9,762.88 บาท/ตัน หลบเลี่ยงอากร AD ได้ 9,220.66 บาท/ตัน ขณะที่ต้นทุนเจืออัลลอยเพิ่มเพียงประมาณ 272.03 บาท/ตัน จึงไม่มีเหตุผลทางเศรษฐกิจรองรับ นอกจากเพื่อมิให้อยู่ภายใต้อากรตอบโต้การทุ่มตลาด';
    this.priceEffect = 'ราคาส่งออกสินค้าที่ถูกพิจารณาจากจีน ระดับ CIF ปี 2565 เฉลี่ย 30,779.99 บาท/ตัน รวมค่าใช้จ่ายผ่านพิธีการและค่าบริการ 358.83 บาท/ตัน เป็นราคา FOT 31,138.82 บาท/ตัน เทียบกับราคาเป้าหมายของอุตสาหกรรมภายใน 33,802.68 บาท/ตัน (ต้นทุนการผลิต 17,291.70 + ค่าใช้จ่ายขายและบริหาร 2,808.01 + กำไรที่เหมาะสม 10% 2,009.97 บาท/ตัน)';
    this.volumeEffect = 'ก่อนมาตรการ AD ปี 2552-2553 สินค้า AC นำเข้า 2,013.88 และ 40,689.56 ตัน ต่อมาเพิ่มขึ้นต่อเนื่อง ปี 2565 เพิ่มจาก 173,296.25 ตัน เป็น 377,320.83 ตัน (+117.73%) เทียบปี 2553 เพิ่ม 827.32% และสัดส่วนต่อการผลิตในประเทศเพิ่มจาก 1.09% เป็น 16.33%';
    this.dumpingProof = 'มูลค่าปกติ ณ ระดับ FOB 24,585.28 บาท/ตัน จากข้อมูล GTA เดือน ต.ค. 2558 (การต่ออายุมาตรการ AD ครั้งล่าสุด) ปรับตามราคา Slab เดือน ต.ค. 2565 (ต่างกัน 8,830.55 บาท/ตัน) และหักค่าขนส่งจากท่าเรือถึงโรงงาน แล้วเปรียบเทียบกับราคาส่งออกสินค้าที่ถูกพิจารณา (ตารางที่ 3.6.1)';
    this.compare = {
      [this.compareRows[3]]: { left: 'เหล็กกล้าคาร์บอน (ไม่มีธาตุเจือเข้าข่ายเหล็กกล้าคาร์บอนเจืออัลลอย)', right: 'เหล็กกล้าคาร์บอนเจืออัลลอย (ไม่รวมสินค้าเหล็กเจือโบรอนที่อยู่ในขอบข่าย AD โบรอนจากจีน) ตามสิ่งที่ส่งมาด้วย 15' },
      [this.compareRows[4]]: { left: 'รายละเอียดดังสิ่งที่ส่งมาด้วย 7', right: 'รายละเอียดดังสิ่งที่ส่งมาด้วย 7 เหมือนกันกับสินค้าที่ถูกใช้มาตรการตอบโต้' },
      [this.compareRows[5]]: { left: 'วัตถุดิบ Slab น้ำหนัก 5-32 ตัน ความหนา 160-250 มม. (สิ่งที่ส่งมาด้วย 8.1-8.2)', right: 'เหมือนกันกับสินค้าที่ถูกใช้มาตรการ เจือในกระบวนการ Ladle Heating Furnace ซึ่งเป็นขั้นตอนผลิต Slab (สิ่งที่ส่งมาด้วย 8.2)' },
    };
    this.parties['5.1'] = [{ ...this.blankParty(), name: 'รายชื่อผู้นำเข้าสินค้าที่ถูกพิจารณา ตามสิ่งที่ส่งมาด้วย 9' }];
    this.parties['5.2'] = [
      { name: "กลุ่มอุตสาหกรรมเหล็ก สภาอุตสาหกรรมแห่งประเทศไทย", address: "ชั้น 8 อาคารปฏิบัติการเทคโนโลยีเชิงสร้างสรรค์ เลขที่ 2 ถนนนางลิ้นจี่ แขวงทุ่งมหาเมฆ เขตสาทร กรุงเทพมหานคร 10120", phone: "02-345-1000", fax: "02-345-1295-9", web: "https://www.fti.or.th", email: "information@fti.or.th" },
      { name: "สมาคมเหล็กแผ่นรีดร้อนไทย", address: "28/1 อาคารประภาวิทย์ ชั้น 3 ถ.สุรศักดิ์ สีลม บางรัก กรุงเทพฯ 10500", phone: "02-238-3063", fax: "02-236-8892", web: "https://the-association-of-thai-hot-rolled.business.site/", email: "athfthailand@gmail.com" },
      { name: "สมาคมเหล็กแผ่นรีดเย็นไทย", address: "28/1 อาคารประภาวิทย์ ชั้น 5 ถ.สุรศักดิ์ สีลม บางรัก กรุงเทพฯ 10500", phone: "02-6300300", fax: "02-6300320-2", web: "", email: "" },
      { name: "สมาคมผู้ผลิตท่อโลหะและแปรรูปเหล็กแผ่น", address: "อาคารสำนักพัฒนาอุตสาหกรรมรายสาขา ชั้น 1 ซอยตรีมิตร ถนนพระราม 4 แขวงพระโขนง เขตคลองเตย กรุงเทพฯ 10110", phone: "0-2712-1179", fax: "0-2712-1179", web: "www.thaimetaltube.com", email: "info@thaimetaltube.com" },
      { name: "สมาคมต่อเรือและซ่อมเรือไทย", address: "96/67-68 หมู่ 9 ถนนพระราม 2 ซอย 30 แขวงบางมด เขตจอมทอง กรุงเทพฯ 10150", phone: "0-2452-1266", fax: "0-2452-1267", web: "http://www.tsba.or.th", email: "thaiship_tsba@yahoo.com" },
    ];
    this.parties['5.3'] = [{ ...this.blankParty(), name: 'รายชื่อบริษัทที่ซื้อสินค้าจากผู้ยื่นคำขอ ตามสิ่งที่ส่งมาด้วย 10' }];
    this.parties['annex-b1'] = [
      { name: "บมจ. สหวิริยาสตีลอินดัสตรี", address: "เลขที่ 28/1 อาคารประภาวิทย์ ชั้น 2-3 ถนนสุรศักดิ์ แขวงสีลม เขตบางรัก กรุงเทพฯ 10500", phone: "02-238-3063", fax: "02-236-8892", web: "www.ssi-steel.com", email: "kittikomp@ssi-steel.com" },
      { name: "บมจ. จีสตีล", address: "เลขที่ 88 ปาโซ่ ทาวเวอร์ ชั้น 18 ถนนสีลม แขวงสุริยวงศ์ เขตบางรัก กรุงเทพฯ 10500", phone: "02-634-2222", fax: "02-634-4114", web: "www.gsteel.com", email: "pasakorn@gjsteel.co.th" },
      { name: "บมจ. จี เจ สตีล", address: "เลขที่ 88 อาคารปาโซ่ ชั้น 24 ถนนสีลม แขวงสุริยวงศ์ เขตบางรัก กรุงเทพฯ 10500", phone: "02-267-8222", fax: "02-267-9048", web: "www.gjsteel.co.th", email: "pasakorn@gjsteel.co.th" },
      { name: "บมจ. สหวิริยาเพลทมิล", address: "28/1 อาคารประภาวิทย์ ชั้น 4 ถนนสุรศักดิ์ แขวงสีลม เขตบางรัก กรุงเทพมหานคร 10500", phone: "02-630-0257-61", fax: "02-630-0267", web: "www.spm-plate.com", email: "rawik@ssi-steel.com" },
    ];
    this.files = {
      aVolume: [],
      bVolume: ['SSI-เอกสารแนบ production.pdf', 'ข้อมูลปริมาณการผลิต - Gsteel.pdf', 'ข้อมูลปริมาณการผลิต - GJS.pdf'],
      trade: ['สิ่งที่ส่งมาด้วย 3 (HS Code AC CN).pdf', 'สิ่งที่ส่งมาด้วย 3.1 (2560-2564).pdf'],
      modeProof: ['สิ่งที่สงมาด้วย 7 (มาตรฐานและชั้นคุณภาพ).pdf'],
      price: ['ค่าขนส่งในประเทศ บางสะพาน-กรุงเทพฯ.pdf'],
      catalog: ['ตอนที่ 72 พิกัดเหล็กและเหล็กกล้า.pdf'],
      other: ['นส. นำส่ง.pdf'],
    };
    this.signer = 'นายประกิต กาญจนการไกร และ นายภาสกร สิริกันตโชติ';
    this.signerPrint = this.signer;
    this.roleTitle = 'ผู้มีอำนาจกระทำการแทน/ผู้รับมอบอำนาจ';
    this.signedDate = '12/01/2566';
    this.ack = true;
  }

  /** ยื่นใหม่: นำข้อมูลมาตรการ AD/CVD ที่ถูกหลบเลี่ยง (ประกาศผลแล้ว) มาใส่ส่วนที่ 2 */
  private fillFromBase(item: ListedCase): void {
    const force = measureInForce(item);
    this.measure = item.measure.includes('CVD') || item.measure.includes('อุดหนุน') ? 'subsidy' : 'dumping';
    this.subjectGoods = item.goods;
    this.country = item.countries.join(' และ ');
    if (!force) return;
    this.notice = force.subject.slice(0, 200);
    this.subjectHs = force.hsCodes.join(', ');
    this.subjectParties = force.rates.map((rate) => `${rate.country} ${rate.text}`).join(' · ');
  }

  private blankParty(): PartyRow {
    return { name: '', address: '', phone: '', fax: '', web: '', email: '' };
  }

  private keepSection(): void {
    const ids = this.toc.flatMap((group) => group.items.map((row) => row.id));
    if (!ids.includes(this.section)) this.section = '1.1';
    this.view.detectChanges();
  }
}
