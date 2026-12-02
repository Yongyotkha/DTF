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
import { caseForForm } from './request-cases';
import { scrollFormToTop } from './form-scroll';
@Component({
  selector: 'app-por3-page',
  imports: [TopHeader, SideNav, RouterLink, DftButton, StatusTag, ThaiDateField, FilledUpload, FilingTabs],
  templateUrl: './por3-page.html',
  styleUrl: './por1-page.css',
})
export class Por3Page {
  protected readonly filingTitle = filingMeasureTitle();
  protected viewing = false;
  protected returnCase = '';
  protected caseRef = '';
  protected caseNo = '';
  protected readonly measureLocked = dutyFromEntry() !== '';
  protected measure: 'dumping' | 'subsidy' = dutyFromEntry() || 'dumping';
  protected filing: 'self' | 'all' | 'part' = 'self';
  protected step = '1.1 ประเภทของการยื่นคำขอ';
  protected reviewOpen = false;
  protected uploadOpen = false;
  protected readOn = false;
  protected goods = '';
  protected notice = '';
  protected stopReason = '';
  protected evidence: string[] = [];
  protected stopFiles: string[] = [];
  protected otherFiles: string[] = [];
  protected evidenceReady = false;
  protected stopReady = false;
  protected ack = false;
  protected signer = '';
  protected roleTitle = '';
  protected signedOn = '';
  protected applicants = [this.blank()];
  protected readonly mainDocs = [
    { key: 'cert', title: '(1) หนังสือรับรองบริษัท', required: true },
    { key: 'finance', title: '(2) งบการเงินที่ผู้สอบบัญชีรับอนุญาตรับรอง', required: true },
    { key: 'power', title: '(3) หนังสือมอบอำนาจ', required: false },
    { key: 'goods', title: '(4) รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย', required: false },
  ];
  protected readonly foreignDocs = [
    { key: 'legal', title: 'หลักฐานรับรองการเป็นนิติบุคคล', hint: '(รับรองโดยโนตารีพับบลิค สถานกงสุลไทย หรือสถานเอกอัครราชทูตไทยประจำประเทศนั้น)' },
    { key: 'passport', title: 'สำเนาหนังสือเดินทางของผู้มีอำนาจกระทำการแทนที่ลงชื่อในคำขอ', hint: '' },
  ];
  protected readonly menu: StepsMenuSection[] = [
    { title: 'ส่วนที่ 1 ข้อมูลผู้ยื่นคำขอ', items: [
      { label: '1.1 ประเภทของการยื่นคำขอ', state: 'onclick' },
      { label: '1.2 ข้อมูลและเอกสารประกอบ', state: 'default' },
      { label: '1.3 ผู้ยื่นคำขอ', state: 'default' },
    ]},
    { title: 'ส่วนที่ 2 ทบทวนการเรียกเก็บอากร', items: [
      { label: 'พิจารณาทบทวนการเรียกเก็บอากรตอบโต้การทุ่มตลาดหรือการอุดหนุน', state: 'default' },
    ]},
    { title: 'ส่วนที่ 3 ยุติการเรียกเก็บอากร', items: [
      { label: 'ยุติการเรียกเก็บอากรตอบโต้การทุ่มตลาดหรือการอุดหนุน', state: 'default' },
    ]},
    { title: 'ส่วนที่ 4 คำรับรองและลงนาม', items: [
      { label: 'คำรับรองและลงนาม', state: 'default' },
    ]},
    { title: 'ส่วนที่ 5 เอกสารอื่น ๆ ที่แนบประกอบ', items: [
      { label: 'เอกสารประกอบอื่นๆ', state: 'default' },
    ]},
  ];
  constructor(
    private readonly view: ChangeDetectorRef,
    route: ActivatedRoute,
  ) {
    const code = route.snapshot.queryParamMap.get('case') ?? '';
    this.returnCase = /^[A-Za-z0-9]+$/u.test(code) ? code : '';
    this.viewing = route.snapshot.queryParamMap.get('view') === '1' && !!this.returnCase;
    const item = this.returnCase ? caseForForm(this.returnCase, 'ปร.3') : undefined;
    if (!item) return;
    this.caseRef = item.ref;
    this.caseNo = item.code;
    this.measure = item.measure.includes('อุดหนุน') ? 'subsidy' : 'dumping';
    this.goods = item.goods;
    if (item.id === 'ad1019-57' || item.id === 'ad102257') this.fillSunset(item.id);
  }

  private fillSunset(id: string): void {
    if (id === 'ad1019-57') {
      this.filing = 'part';
      this.goods = 'ยางในชนิดที่ใช้กับรถจักรยานยนต์';
      this.notice = 'ผลการพิจารณาทบทวนความจำเป็นในการใช้มาตรการตอบโต้การทุ่มตลาดสินค้ายางในชนิดที่ใช้กับรถจักรยานยนต์ที่มีแหล่งกำเนิดจากสาธารณรัฐประชาชนจีนต่อไป พ.ศ. 2561'.slice(0, 200);
      this.signer = 'นายอภิสิทธิ์ สุธัมม์';
      this.roleTitle = 'ผู้รับมอบอำนาจ';
      this.signedOn = '24/07/2566';
      this.applicants = ['บริษัท ดีรับเบอร์ จำกัด', 'บริษัท วีรับเบอร์ คอร์ปอเรชั่น จำกัด', 'บริษัท เอ็น.ดี.รับเบอร์ จำกัด (มหาชน)'].map((name) => ({
        ...this.blank(true),
        name,
        nation: 'ไทย',
      }));
      return;
    }
    if (id !== 'ad102257') return;
    this.filing = 'self';
    this.goods = 'เหล็กแผ่นรีดเย็นชุบหรือเคลือบด้วยโลหะเจือของอะลูมิเนียมและสังกะสีแบบจุ่มร้อน';
    this.notice = 'ผลการพิจารณาทบทวนความจำเป็นในการใช้มาตรการตอบโต้การทุ่มตลาดสินค้าเหล็กแผ่นรีดเย็นชุบหรือเคลือบด้วยโลหะเจือของอะลูมิเนียมและสังกะสีแบบจุ่มร้อนที่มีแหล่งกำเนิดจากจีน เกาหลี และไต้หวันต่อไป พ.ศ. 2562'.slice(0, 200);
    this.signer = 'นายจิรพล ยิ่งสิทธิสวัสดิ์';
    this.roleTitle = 'ผู้มีอำนาจกระทำการแทน';
    this.signedOn = '11/09/2566';
    this.applicants = [{
      ...this.blank(true),
      name: 'บริษัท เอ็นเอส บลูสโคป (ประเทศไทย) จำกัด',
      nation: 'ไทย',
      address: '188 อาคารสปริงทาวเวอร์ ชั้น 14 ถนนราชเทวี ทุ่งพญาไท ราชเทวี กรุงเทพฯ 10400',
      phone: '02-333-3000',
      fax: '02-333-3002',
      email: 'jirapon.yingsittisawad@bluescope.com',
    }];
  }

  protected get measureTag(): string {
    return this.measure === 'subsidy' ? 'มาตรการ CVD' : 'มาตรการ AD';
  }

  protected downloadBlankForm(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    downloadFormTemplate('ปร. 3');
  }

  protected openFilledUpload(): void {
    this.uploadOpen = true;
  }
  protected readSpots: { contact: string[]; body: string[] } = { contact: ['1.2 ข้อมูลและเอกสารประกอบ', '1.3 ผู้ยื่นคำขอ'], body: ['พิจารณาทบทวนการเรียกเก็บอากรตอบโต้การทุ่มตลาดหรือการอุดหนุน', 'ยุติการเรียกเก็บอากรตอบโต้การทุ่มตลาดหรือการอุดหนุน'] };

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

  private blank(open = true) {
    return { open, name: '', nation: '', address: '', province: '', district: '', subdistrict: '', phone: '', fax: '', email: '', foreign: false, files: {} as Record<string, string> };
  }
  protected open(label: string, event?: Event): void {
    const labels = this.labels();
    const index = labels.indexOf(label);
    let n = 0;
    for (const section of this.menu) {
      for (const item of section.items) {
        item.state = n < index ? 'success' : n === index ? 'onclick' : 'default';
        n += 1;
      }
    }
    this.step = label;
    this.view.detectChanges();
    scrollFormToTop(event);
  }
  protected filled(label: string): boolean {
    if (this.viewing) {
      const named = this.applicants.some((person) => person.name && person.nation && person.address);
      if (label.startsWith('1.1')) return !!this.measure && !!this.filing;
      if (label.startsWith('1.2') || label.startsWith('1.3')) return named;
      if (label.startsWith('พิจารณาทบทวน')) return !!this.goods && !!this.notice;
      if (label.startsWith('คำรับรอง')) return !!this.signer;
      return false;
    }
    const labels = this.labels();
    return labels.indexOf(label) <= labels.indexOf(this.step);
  }
  protected addApplicant(): void { this.applicants = [...this.applicants, this.blank(true)]; }
  protected removeApplicant(i: number): void {
    if (this.applicants.length < 2) return;
    this.applicants = this.applicants.filter((_, n) => n !== i);
  }
  protected toggleApplicant(i: number): void {
    this.applicants = this.applicants.map((p, n) => n === i ? { ...p, open: !p.open } : p);
  }
  protected setApplicant(i: number, patch: Partial<(typeof this.applicants)[number]>): void {
    this.applicants = this.applicants.map((p, n) => n === i ? { ...p, ...patch } : p);
  }
  protected setField(i: number, key: 'name' | 'nation' | 'address' | 'province' | 'district' | 'subdistrict' | 'phone' | 'fax' | 'email' | 'foreign', event: Event): void {
    const el = event.target as HTMLInputElement | HTMLSelectElement;
    const value = key === 'foreign' ? (el as HTMLInputElement).checked : el.value;
    this.setApplicant(i, { [key]: value });
  }
  protected pickFile(i: number, key: string, event: Event): void {
    const name = (event.target as HTMLInputElement).files?.[0]?.name;
    if (!name) return;
    this.setApplicant(i, { files: { ...this.applicants[i].files, [key]: name } });
  }
  protected clearFile(i: number, key: string): void {
    const files = { ...this.applicants[i].files };
    delete files[key];
    this.setApplicant(i, { files });
  }
  protected addNamed(key: 'evidence' | 'stopFiles' | 'otherFiles', event: Event): void {
    const input = event.target as HTMLInputElement;
    const name = input.files?.[0]?.name;
    if (!name) return;
    this[key] = [...this[key], name];
    input.value = '';
  }
  protected removeNamed(key: 'evidence' | 'stopFiles' | 'otherFiles', i: number): void {
    this[key] = this[key].filter((_, n) => n !== i);
  }
  private labels(): string[] { return this.menu.flatMap((s) => s.items.map((i) => i.label)); }
}
