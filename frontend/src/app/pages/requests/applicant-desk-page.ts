import { Component, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { FileField } from '../../fields/file-field';
import { ThaiDateField } from '../../fields/thai-date-field';
import { DftModal } from '../../modal/modal';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag, StatusTone } from '../../status-tag/status-tag';
import { Tabs } from '../../tabs/tabs';
import { TopHeader } from '../../top-header/top-header';
import { Accounts } from '../../accounts';
import { InterestFiling, InterestKind, ensureInterestDemoSeed, interestDemoCaseIds, interestKindLabel, joinedCaseIds, joinedFor, invitePath as interestInvitePath, readInterestFilings, rememberJoined, saveInterestFiling } from './interest-invite';
import { addGrant, allowedCaseIds, invitePath, isActingAgent, listGrants, powerLabel, proxyPowerChoices, ProxyGrant, ProxyPower, setGrantUse } from './proxy-grant';
import { auditAction } from '../../audit/audit-log';
import { ensureInterestQnDemo, qnForUser, qnState } from './qn-exchange';
import { archiveCases, caseKey, caseNumberLabel, ListedCase } from './request-cases';
import { InquiryDialog } from './inquiry-dialog';
import { inquiryPhase, readInquiries } from './inquiry-actions';
import { InquiryPanel } from './inquiry-panel';
import { InterestRegisterDialog } from './interest-register-dialog';
import { blankLetter, disclosedDocs, feeLaw, InfoLetter, InfoRequest, infoStateLabel, readInfoRequests, writeInfoRequests } from './info-requests';
import { thaiToday } from './inquiry-actions';

type Desk = 'proxy' | 'interest' | 'cases' | 'exchange' | 'info';

/** เคสตัวอย่างที่เปิดลงทะเบียนผู้มีส่วนได้เสีย (เปิดไต่สวน / รับฟัง / แบบสอบถาม) */
const registerDemoIds: string[] = [...interestDemoCaseIds];
type Band = 'wait' | 'done' | 'late';

type Card = {
  key: string;
  ref: string;
  code: string;
  title: string;
  measure: string;
  kind: string;
  round: string;
  date: string;
  applicant: string;
  status: string;
  tone: StatusTone;
  result: string;
  band?: Band;
  openId?: string;
  invite?: string;
  grantId?: string;
  grantStatus?: ProxyGrant['status'];
  infoId?: string;
  infoState?: InfoRequest['state'];
};

@Component({
  selector: 'app-applicant-desk-page',
  imports: [TopHeader, SideNav, DftButton, StatusTag, Tabs, InputField, RouterLink, InquiryDialog, InquiryPanel, InterestRegisterDialog, FileField, ThaiDateField, DftModal],
  templateUrl: './applicant-desk-page.html',
  styleUrl: './requests-page.css',
})
export class ApplicantDeskPage implements OnDestroy {
  protected readonly desk: Desk;
  protected interestTab = 0;
  protected compose = false;
  protected proxyOpen = false;
  protected person = '';
  protected org = '';
  protected caseQuery = '';
  protected pickedId = '';
  protected readonly powerChoices = proxyPowerChoices;
  protected powers: Record<ProxyPower, boolean> = { file: true, edit: false, contact: false, full: false, other: false };
  protected inviteLink = '';
  protected copied = '';
  protected proxyError = '';
  protected infoRequests: InfoRequest[] = [];
  protected infoMeasure = '';
  protected infoCaseId = '';
  protected infoItems: string[] = [''];
  protected infoLetter: InfoLetter = blankLetter('ขอข้อมูลข่าวสาร', '');
  protected infoError = '';
  protected infoConfirm = false;
  protected infoSent = false;
  protected payId = '';
  protected payProof = '';
  protected payDate = thaiToday();
  protected payAmount = '';
  protected payError = '';
  protected ackId = '';
  protected readonly feeLaw = feeLaw;
  protected filings: InterestFiling[] = readInterestFilings();
  protected filingGroup: InterestKind = 'importer';
  protected fixNote = '';
  protected fixDue = '';
  protected readonly kindLabel = interestKindLabel;

  constructor(
    private readonly router: Router,
    private readonly accounts: Accounts,
    route: ActivatedRoute,
  ) {
    this.desk = (route.snapshot.data['desk'] as Desk) || 'cases';
    this.compose = route.snapshot.queryParamMap.get('compose') === '1';
    if (this.accounts.role === 'interest') {
      ensureInterestDemoSeed(this.accounts.username);
      ensureInterestQnDemo(this.accounts.username);
      this.filings = readInterestFilings();
    }
    if (this.desk === 'info') this.infoRequests = readInfoRequests(this.scopedCases());
    if (this.desk === 'interest' && !this.registers && !this.staffNotice) {
      void this.router.navigateByUrl('/requests');
    }
    if (this.desk === 'interest' && this.accounts.role === 'interest') {
      const rows = this.applicantRegisterRows;
      if (!rows.some((row) => row.band === 'wait') && rows.some((row) => row.band === 'done')) this.interestTab = 1;
    }
  }

  protected get interestUser(): boolean {
    return this.accounts.role === 'interest';
  }

  /** ผู้มีสิทธิ์เปิดหน้าลงทะเบียนผู้มีส่วนได้ส่วนเสีย: ผู้มีส่วนได้เสีย และผู้ยื่นคำขอ (นิติบุคคล/บุคคล/สมาคม) */
  protected get registers(): boolean {
    return this.accounts.role === 'interest' || this.applicantRegister;
  }

  /** ผู้ยื่นคำขอที่เปิดหน้าลงทะเบียนเป็นผู้มีส่วนได้เสียของเคสที่เปิดไต่สวน */
  protected get applicantRegister(): boolean {
    return this.desk === 'interest' && ['corporate', 'individual', 'association'].includes(this.accounts.role);
  }

  protected dialogItem: ListedCase | null = null;
  protected dialogId = '';

  protected startRow(card: Card, id: string, event: Event): void {
    event.stopPropagation();
    const item = this.matchCase(card);
    if (!item) return;
    this.dialogItem = item;
    this.dialogId = id;
    document.body.classList.add('chooser-open');
  }

  protected closeInquiry(): void {
    this.dialogItem = null;
    this.dialogId = '';
    document.body.classList.remove('chooser-open');
  }

  protected otherState(card: Card): 'ready' | 'draft' | 'sent' | 'none' {
    const item = this.matchCase(card);
    if (!item || inquiryPhase(item) === null) return 'none';
    const record = readInquiries(item)['other'];
    return record?.state === 'sent' ? 'sent' : record ? 'draft' : 'ready';
  }

  protected registerItem: ListedCase | null = null;
  protected registerLate = false;

  /** เปิดฟอร์มลงทะเบียนในหน้านี้เลย ไม่พาออกไปหน้าสาธารณะ */
  protected registerCase(card: Card, event: Event): void {
    event.stopPropagation();
    const item = this.matchCase(card);
    if (!item) return;
    this.registerItem = item;
    this.registerLate = card.band === 'late';
    window.scrollTo({ top: 0 });
  }

  protected closeRegister(): void {
    this.registerItem = null;
  }

  protected registered(): void {
    this.filings = readInterestFilings();
    this.interestTab = 1;
  }

  /** แบบสอบถามที่เจ้าหน้าที่ส่งมาในระบบและยังรอผู้ใช้ตอบ */
  protected get qnWaiting(): number {
    return qnForUser(this.accounts.username).filter((row) => ['waiting', 'revise'].includes(qnState(row))).length;
  }

  protected get staffNotice(): boolean {
    return ['officer', 'director', 'head', 'bureau', 'staff'].includes(this.accounts.role);
  }

  protected get menuOpen(): string {
    if (this.desk === 'info') return 'คำร้อง';
    if (this.accounts.role === 'interest' || this.staffNotice || this.applicantRegister) return 'กระบวนการไต่สวน';
    return 'คำขอ';
  }

  protected get menuActive(): string {
    if (this.desk === 'proxy') return 'มอบหมายผู้กระทำการแทน';
    if (this.desk === 'interest' && this.accounts.role === 'director') return 'อนุมัติผู้มีส่วนได้เสีย';
    if (this.desk === 'interest' && this.staffNotice) return 'แจ้งผู้มีส่วนได้เสีย';
    if (this.desk === 'interest') return 'ลงทะเบียนผู้มีส่วนได้ส่วนเสีย';
    if (this.desk === 'cases') return 'Case ID';
    if (this.desk === 'exchange') return 'รับ–ส่งข้อมูลอื่น ๆ';
    if (this.desk === 'info') return 'ขอข้อมูลข่าวสาร';
    return 'ขอข้อมูลข่าวสาร';
  }

  protected get title(): string {
    return this.menuActive;
  }

  protected get note(): string {
    if (this.desk === 'proxy') return 'มอบอำนาจให้ผู้อื่นดำเนินการแทนตลอดการยื่นคำขอและการไต่สวน';
    if (this.desk === 'interest' && this.accounts.role === 'interest') return 'ลงทะเบียนเองหลังได้รับแจ้งทางไปรษณีย์ อีเมล หรือหนังสือพิมพ์ แล้วเข้าคดีที่เปิดไต่สวน';
    if (this.desk === 'interest' && this.accounts.role === 'director') return 'ตรวจการลงทะเบียนของผู้มีส่วนได้เสียหลังเปิดไต่สวน';
    if (this.applicantRegister) return 'ลงทะเบียนเป็นผู้มีส่วนได้เสียของเคสที่เปิดไต่สวนแล้ว เลือกเคสที่อยู่ในระยะลงทะเบียน';
    if (this.desk === 'interest' && this.staffNotice) return 'หลังเปิดไต่สวน แจ้งผู้มีส่วนได้เสียทางไปรษณีย์ อีเมล และหนังสือพิมพ์ด้วยลิงก์เชิญ';
    if (this.desk === 'interest') return 'ลงทะเบียนเองหลังได้รับแจ้งทางไปรษณีย์ อีเมล หรือหนังสือพิมพ์ แล้วเข้าคดีที่เปิดไต่สวน';
    if (this.desk === 'cases') return 'เข้าคดีเพื่อรับฟังความคิดเห็น ตอบแบบสอบถาม ยืนยันการตรวจสอบ และดูผล';
    if (this.desk === 'exchange') return 'รับและส่งข้อมูลอื่นที่ไม่อยู่ในแบบคำขอหรือแบบสอบถาม';
    return 'ขอข้อมูลข่าวสาร ชำระค่าธรรมเนียม และรับทราบเอกสารฉบับเปิดเผย';
  }

  protected decideFiling(id: string, status: 'approved' | 'conditional' | 'fix'): void {
    const row = this.filings.find((item) => item.id === id);
    if (!row) return;
    if (status === 'fix' && (!this.fixNote.trim() || !this.fixDue.trim())) return;
    if (status !== 'fix' && !this.filingGroup) return;
    const next: InterestFiling = {
      ...row,
      status,
      group: status === 'fix' ? row.group : this.filingGroup,
      fixNote: status === 'fix' ? this.fixNote.trim() : row.fixNote,
      fixDue: status === 'fix' ? this.fixDue.trim() : row.fixDue,
    };
    saveInterestFiling(next);
    if (status === 'approved') {
      rememberJoined({ caseId: row.caseId, name: row.name, org: row.company || interestKindLabel(this.filingGroup), username: row.taxId });
    }
    auditAction({
      category: 'interest',
      action: status === 'approved' ? 'อนุมัติผู้มีส่วนได้เสีย' : status === 'conditional' ? 'อนุมัติแบบมีเงื่อนไข' : 'แจ้งแก้ไขผู้มีส่วนได้เสีย',
      target: row.caseId,
      detail: `${row.name} · ใบนำส่ง ${row.receipt}`,
      username: this.accounts.username,
      name: this.accounts.displayName,
      role: this.accounts.role,
    });
    this.filings = readInterestFilings();
  }

  protected get interestLabels(): string[] {
    const rows = this.interestUser || this.applicantRegister ? this.applicantRegisterRows : this.interestRows;
    const wait = rows.filter((row) => row.band === 'wait').length;
    const done = rows.filter((row) => row.band === 'done').length;
    const late = rows.filter((row) => row.band === 'late').length;
    if (this.interestUser || this.applicantRegister) {
      return [`เปิดให้ลงทะเบียน (${wait})`, `ลงทะเบียนแล้ว (${done})`, `เกินระยะเวลาการลงทะเบียน (${late})`];
    }
    return [`รอลงทะเบียน (${wait})`, `ลงทะเบียนแล้ว (${done})`, `เกินระยะเวลาการลงทะเบียน (${late})`];
  }

  protected get canGrant(): boolean {
    return !!this.accounts.username && !isActingAgent(this.accounts.username);
  }

  /** ลงทะเบียนในระบบได้ทั้งผู้มีส่วนได้เสียและผู้ยื่นที่เข้า desk interest */
  protected get canRegisterInterest(): boolean {
    return this.interestUser || this.applicantRegister;
  }

  protected get caseChoices(): ListedCase[] {
    const query = this.caseQuery.trim().toLowerCase();
    const rows = this.scopedCases();
    if (!query) return rows;
    return rows.filter((item) => [item.ref, item.code, item.goods].some((value) => value.toLowerCase().includes(query)));
  }

  protected caseLabel(item: ListedCase): string {
    return caseNumberLabel(item);
  }

  protected pickGrantCase(item: ListedCase): void {
    this.pickedId = item.id;
    this.proxyError = '';
  }

  protected get cards(): Card[] {
    if (this.desk === 'proxy') return this.proxyRows;
    if (this.desk === 'interest' && (this.interestUser || this.applicantRegister)) {
      return this.applicantRegisterRows.filter((row) => row.band === (['wait', 'done', 'late'] as Band[])[this.interestTab]);
    }
    if (this.desk === 'interest') return this.interestRows.filter((row) => row.band === (['wait', 'done', 'late'] as Band[])[this.interestTab]);
    if (this.desk === 'cases') return this.caseRows;
    if (this.desk === 'exchange') return this.exchangeRows;
    return this.infoRows;
  }

  protected setInterestTab(index: number): void {
    this.interestTab = index;
  }

  protected caseNo(card: Card): string {
    return caseNumberLabel(card);
  }

  protected canOpen(card: Card): boolean {
    return !!this.matchCase(card);
  }

  protected openCard(card: Card): void {
    const item = this.matchCase(card);
    if (!item) return;
    void this.router.navigate(['/requests', caseKey(item)]);
  }

  protected itemOf(card: Card): ListedCase | undefined {
    return this.matchCase(card);
  }

  private matchCase(card: Card): ListedCase | undefined {
    const id = card.openId || card.key;
    const byId = archiveCases.find((row) => row.id === id);
    if (byId) return byId;
    const sameCode = card.code === '—' ? [] : archiveCases.filter((row) => row.code === card.code);
    return sameCode.length === 1 ? sameCode[0] : undefined;
  }

  protected togglePower(key: ProxyPower): void {
    this.powers = { ...this.powers, [key]: !this.powers[key] };
  }

  protected useGrant(id: string, allow: boolean, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    setGrantUse(id, allow);
  }

  protected copyText(value: string, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    if (!value) return;
    const text = value.startsWith('http') ? value : `${location.origin}${value}`;
    void navigator.clipboard?.writeText(text);
    this.copied = value;
  }

  protected saveProxy(): void {
    if (!this.canGrant) return;
    const person = this.person.trim();
    const org = this.org.trim();
    const powers = this.powerChoices.filter((item) => this.powers[item.key]).map((item) => item.key);
    const found = this.scopedCases().find((item) => item.id === this.pickedId);
    if (!person || !org) {
      this.proxyError = 'กรอกชื่อและหน่วยงาน';
      return;
    }
    if (!found) {
      this.proxyError = 'เลือกเคสที่ต้องการมอบหมาย';
      return;
    }
    if (!powers.length) {
      this.proxyError = 'เลือกอำนาจอย่างน้อย 1 ข้อ';
      return;
    }
    const grant = addGrant({ caseId: found.id, grantor: this.accounts.username, person, org, powers });
    this.inviteLink = `${location.origin}${invitePath(grant.id)}`;
    this.copied = '';
    this.proxyError = '';
    this.person = '';
    this.org = '';
    this.caseQuery = '';
    this.pickedId = '';
    this.powers = { file: true, edit: false, contact: false, full: false, other: false };
    this.closeProxy();
  }

  protected openProxy(): void {
    this.proxyError = '';
    this.proxyOpen = true;
    document.body.classList.add('chooser-open');
  }

  protected closeProxy(): void {
    this.proxyOpen = false;
    document.body.classList.remove('chooser-open');
  }

  ngOnDestroy(): void {
    document.body.classList.remove('chooser-open');
  }

  protected get measureChoices(): string[] {
    return [...new Set(this.scopedCases().map((item) => item.measure))];
  }

  protected get infoCaseChoices(): ListedCase[] {
    return this.scopedCases().filter((item) => !this.infoMeasure || item.measure === this.infoMeasure);
  }

  protected openCompose(): void {
    this.infoMeasure = '';
    this.infoCaseId = '';
    this.infoItems = [''];
    this.infoError = '';
    this.infoLetter = blankLetter('ขอข้อมูลข่าวสาร', '');
    this.compose = true;
    document.body.classList.add('chooser-open');
  }

  protected closeCompose(): void {
    this.compose = false;
    this.infoConfirm = false;
    document.body.classList.remove('chooser-open');
  }

  protected pickMeasure(measure: string): void {
    this.infoMeasure = measure;
    if (!this.infoCaseChoices.some((item) => item.id === this.infoCaseId)) this.infoCaseId = '';
    this.infoError = '';
  }

  protected pickInfoCase(id: string): void {
    this.infoCaseId = id;
    const item = this.scopedCases().find((row) => row.id === id);
    if (item) {
      this.infoLetter = { ...this.infoLetter, ref: `Case ID ${caseNumberLabel(item)}` };
      if (!this.infoItems.some((row) => row.trim())) this.infoItems = disclosedDocs(item).slice(0, 1);
    }
    this.infoError = '';
  }

  protected setInfoItem(index: number, value: string): void {
    this.infoItems = this.infoItems.map((row, at) => (at === index ? value : row));
  }

  protected addInfoItem(): void {
    this.infoItems = [...this.infoItems, ''];
  }

  protected removeInfoItem(index: number): void {
    this.infoItems = this.infoItems.length > 1 ? this.infoItems.filter((_, at) => at !== index) : [''];
  }

  protected setLetter(field: keyof InfoLetter, value: string): void {
    this.infoLetter = { ...this.infoLetter, [field]: field === 'detail' ? value.slice(0, 200) : value };
    this.infoError = '';
  }

  protected get letterReady(): boolean {
    const c = this.infoLetter;
    return [c.date, c.no, c.subject, c.ref, c.enclosed, c.detail, c.purpose, c.seal].every((row) => !!row.trim());
  }

  protected submitInfo(): void {
    if (!this.infoMeasure) this.infoError = 'เลือกมาตรการ';
    else if (!this.infoCaseId) this.infoError = 'เลือก Case ID';
    else if (!this.infoItems.some((row) => row.trim())) this.infoError = 'เพิ่มเอกสารที่ต้องการขออย่างน้อย 1 รายการ';
    else if (!this.letterReady) this.infoError = 'กรอกข้อมูลหนังสือนำส่งของบริษัทให้ครบถ้วน';
    else {
      this.infoError = '';
      this.infoConfirm = true;
    }
  }

  protected confirmInfo(choice: string): void {
    this.infoConfirm = false;
    if (choice !== 'ยืนยัน') return;
    const row: InfoRequest = {
      id: `info-${Date.now()}`,
      caseId: this.infoCaseId,
      measure: this.infoMeasure,
      items: this.infoItems.map((item) => item.trim()).filter(Boolean),
      sentOn: thaiToday(),
      state: 'wait',
      seen: false,
      letter: this.infoLetter,
    };
    this.infoRequests = [row, ...this.infoRequests];
    writeInfoRequests(this.infoRequests);
    this.infoSent = true;
  }

  protected finishInfo(): void {
    this.infoSent = false;
    this.closeCompose();
  }

  protected openPay(id: string, event: Event): void {
    event.stopPropagation();
    this.payId = id;
    this.payProof = '';
    this.payDate = thaiToday();
    this.payAmount = '';
    this.payError = '';
    document.body.classList.add('chooser-open');
  }

  protected closePay(): void {
    this.payId = '';
    document.body.classList.remove('chooser-open');
  }

  protected sendPay(): void {
    if (!this.payProof.trim()) {
      this.payError = 'แนบไฟล์หลักฐานการชำระค่าธรรมเนียม';
      return;
    }
    if (!this.payAmount.trim()) {
      this.payError = 'ระบุจำนวนเงินที่ชำระ';
      return;
    }
    const row = this.infoRequests.find((item) => item.id === this.payId);
    const item = row ? archiveCases.find((c) => c.id === row.caseId) : undefined;
    this.infoRequests = this.infoRequests.map((entry) =>
      entry.id === this.payId
        ? { ...entry, state: 'docs' as const, paidOn: this.payDate, proof: this.payProof, docs: item ? disclosedDocs(item) : entry.items }
        : entry,
    );
    writeInfoRequests(this.infoRequests);
    this.closePay();
  }

  protected openAck(id: string, event: Event): void {
    event.stopPropagation();
    this.ackId = id;
    document.body.classList.add('chooser-open');
  }

  protected closeAck(): void {
    this.ackId = '';
    document.body.classList.remove('chooser-open');
  }

  protected sendAck(): void {
    this.infoRequests = this.infoRequests.map((entry) => (entry.id === this.ackId ? { ...entry, state: 'done' as const, ackOn: thaiToday() } : entry));
    writeInfoRequests(this.infoRequests);
    this.closeAck();
  }

  protected get ackRow(): InfoRequest | undefined {
    return this.infoRequests.find((entry) => entry.id === this.ackId);
  }

  protected get payRow(): InfoRequest | undefined {
    return this.infoRequests.find((entry) => entry.id === this.payId);
  }

  private fromCase(item: ListedCase, patch: Partial<Card> = {}): Card {
    return {
      key: patch.key ?? item.id,
      ref: item.ref,
      code: item.code,
      title: item.goods,
      measure: item.measure,
      kind: item.kind,
      round: item.round ? `ครั้งที่ ${item.round}` : '—',
      date: item.created || '—',
      applicant: item.applicant || '',
      status: patch.status ?? item.status,
      tone: patch.tone ?? item.tone,
      result: patch.result ?? '',
      band: patch.band,
      openId: patch.openId,
      invite: patch.invite,
      grantId: patch.grantId,
      grantStatus: patch.grantStatus,
      infoId: patch.infoId,
      infoState: patch.infoState,
    };
  }

  private blankCard(key: string, title: string, result: string): Card {
    return {
      key,
      ref: '—',
      code: '—',
      title,
      measure: '—',
      kind: '—',
      round: '—',
      date: '—',
      applicant: '',
      status: 'ส่งคำร้องแล้ว',
      tone: 'info',
      result,
    };
  }

  private get proxyRows(): Card[] {
    const mine = this.accounts.username;
    return listGrants().flatMap((grant) => {
      if (mine && grant.grantor !== mine && grant.username !== mine) return [];
      const item = archiveCases.find((row) => row.id === grant.caseId || row.code === grant.caseId);
      if (!item) return [];
      const powers = grant.powers.map((key) => powerLabel(key)).join(', ');
      const link = grant.status === 'pending' || grant.status === 'invited' ? invitePath(grant.id) : '';
      const label = grant.status === 'pending' ? 'รอดำเนินการ' : grant.status === 'invited' ? 'อนุมัติแล้ว' : grant.status === 'active' ? 'รับมอบแล้ว' : grant.status === 'suspended' ? 'ระงับ' : 'ไม่รับ';
      const tone = grant.status === 'active' ? 'success' : grant.status === 'pending' || grant.status === 'suspended' ? 'warning' : grant.status === 'rejected' ? 'neutral' : 'info';
      return [this.fromCase(item, {
        key: grant.id,
        openId: item.id,
        invite: link,
        grantId: grant.id,
        grantStatus: grant.status,
        status: label,
        tone,
        result: link ? `${grant.person} · ${grant.org} · ${powers} · ${link}` : `${grant.person} · ${grant.org} · ${powers}`,
      })];
    });
  }

  private get applicantRegisterRows(): Card[] {
    const mine = this.accounts.username;
    const joined = joinedCaseIds(mine);
    return archiveCases.filter((item) => registerDemoIds.includes(item.id) && (this.interestUser || item.filer !== mine) && this.opened(item)).map((item) => {
      if (joined && (joined.has(item.id) || joined.has(item.code))) {
        return this.fromCase(item, {
          status: 'ลงทะเบียนแล้ว',
          tone: 'success',
          band: 'done',
          openId: item.id,
          result: 'อนุมัติแล้ว · เข้า Case ID เพื่อรับฟังความคิดเห็น ตอบแบบสอบถาม และส่งความเห็นได้ตาม e-TR บทที่ 6',
        });
      }
      const sent = this.filings.filter((row) => row.caseId === item.id && row.taxId === mine).at(-1);
      if (sent) {
        const label = sent.status === 'approved' ? 'อนุมัติแล้ว' : sent.status === 'conditional' ? 'อนุมัติแบบมีเงื่อนไข' : sent.status === 'fix' ? 'แจ้งแก้ไข' : 'รอพิจารณา';
        const tone: StatusTone = sent.status === 'approved' ? 'success' : sent.status === 'fix' ? 'danger' : 'warning';
        const extra = sent.status === 'fix' && sent.fixNote ? ` · แจ้งแก้ไข: ${sent.fixNote}` : '';
        return this.fromCase(item, {
          status: label,
          tone,
          band: 'done',
          openId: item.id,
          result: `ใบนำส่ง ${sent.receipt} · ${(sent.partyTypes ?? []).join(', ') || 'ลงทะเบียนแล้ว'}${extra}`,
        });
      }
      if (item.status.includes('ประกาศ')) {
        return this.fromCase(item, {
          status: 'เกินระยะเวลาการลงทะเบียน',
          tone: 'neutral',
          band: 'late',
          invite: interestInvitePath(item.id),
          result: 'พ้นระยะลงทะเบียนผู้มีส่วนได้เสีย ลงทะเบียนได้โดยยื่นเป็นคำร้องขอลงทะเบียน',
        });
      }
      const link = interestInvitePath(item.id);
      return this.fromCase(item, {
        status: 'เปิดให้ลงทะเบียน',
        tone: 'info',
        band: 'wait',
        invite: link,
        result: `ลงทะเบียนเป็นผู้มีส่วนได้เสียของเคสนี้ได้จนกว่าจะประกาศผล`,
      });
    });
  }

  private get interestRows(): Card[] {
    if (!this.canGrant && this.accounts.role !== 'interest') return [];
    return archiveCases.filter((item) => !item.draft && this.opened(item)).map((item) => {
      const joined = joinedFor(item.id);
      const late = item.status.includes('ประกาศ');
      const link = interestInvitePath(item.id);
      if (joined.length) {
        return this.fromCase(item, {
          status: 'ลงทะเบียนแล้ว',
          tone: 'success',
          band: 'done',
          invite: link,
          result: `${joined.map((row) => row.name).join(', ')} · ${link}`,
        });
      }
      return this.fromCase(item, {
        status: late ? 'เกินระยะเวลาการลงทะเบียน' : 'รอลงทะเบียน',
        tone: late ? 'neutral' : 'warning',
        band: late ? 'late' : 'wait',
        invite: late ? '' : link,
        result: late ? 'พ้นระยะลงทะเบียนผู้มีส่วนได้เสีย' : `ลิงก์เชิญ ${link}`,
      });
    });
  }

  private get caseRows(): Card[] {
    return this.scopedCases().map((item) => this.fromCase(item, { result: item.note || item.kind }));
  }

  private scopedCases(): ListedCase[] {
    const allow = allowedCaseIds(this.accounts.username);
    let rows = archiveCases.filter((item) => !item.draft);
    if (allow) rows = rows.filter((item) => allow.has(item.id) || allow.has(item.code));
    const own = rows.filter((item) => item.filer === this.accounts.username);
    if (own.length) return own;
    if (this.accounts.role === 'corporate') rows = rows.filter((item) => !item.filer);
    if (this.accounts.role !== 'interest') return rows;
    const joined = joinedCaseIds(this.accounts.username) ?? new Set<string>();
    return rows.filter((item) => joined.has(item.id) || joined.has(item.code));
  }

  private get exchangeRows(): Card[] {
    return this.scopedCases().flatMap((item) =>
      item.documents.filter((file) => file.includes('หนังสือ') || file.includes('รับฟัง')).slice(0, 1).map((file) =>
        this.fromCase(item, {
          key: `${item.id}-${file}`,
          status: item.status.includes('ประกาศ') || readInquiries(item)['other']?.state === 'sent' ? 'ส่งแล้ว' : 'รอดำเนินการ',
          tone: item.status.includes('ประกาศ') || readInquiries(item)['other']?.state === 'sent' ? 'success' : 'warning',
          result: file,
        }),
      ),
    );
  }

  private get infoRows(): Card[] {
    return this.infoRequests.flatMap((row) => {
      const item = archiveCases.find((entry) => entry.id === row.caseId);
      if (!item) return [];
      const tone: StatusTone = row.state === 'done' ? 'success' : row.state === 'wait' ? 'info' : 'warning';
      const detail =
        row.state === 'wait' ? 'ส่งคำร้องแล้ว รอเจ้าหน้าที่ตรวจสอบและแจ้งค่าธรรมเนียม'
        : row.state === 'fee' ? `เจ้าหน้าที่แจ้งชำระค่าธรรมเนียม ภายในวันที่ ${row.feeDue ?? '—'}`
        : row.state === 'docs' ? `ชำระค่าธรรมเนียมแล้ว ${row.paidOn ?? ''} · เอกสารฉบับเปิดเผยพร้อมรับทราบ`.trim()
        : `รับทราบเอกสารฉบับเปิดเผยแล้ว ${row.ackOn ?? ''}`.trim();
      return [this.fromCase(item, { key: row.id, infoId: row.id, infoState: row.state, openId: item.id, status: infoStateLabel[row.state], tone, result: `${row.items.join(' · ')} — ${detail}` })];
    });
  }

  private opened(item: ListedCase): boolean {
    return item.steps.some((step) => step.state !== 'todo' && (step.name.includes('เปิด') || step.name.includes('ไต่สวน') || step.name.includes('ทบทวน')));
  }
}
