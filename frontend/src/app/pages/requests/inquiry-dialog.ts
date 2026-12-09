import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Accounts } from '../../accounts';
import { DftButton } from '../../button/button';
import { FileField } from '../../fields/file-field';
import { ThaiDateField } from '../../fields/thai-date-field';
import { InputField } from '../../input-field/input-field';
import { DftModal } from '../../modal/modal';
import {
  InquiryCover,
  InquiryDef,
  InquiryFile,
  InquiryRecord,
  inquiryDef,
  inquiryPhase,
  intentNote,
  intentTypes,
  readInquiries,
  saveInquiry,
  thaiToday,
} from './inquiry-actions';
import { ListedCase, caseNumberLabel } from './request-cases';

const accept = '.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,.jpg,.jpeg,.png,.tiff';
const acceptNote = 'เฉพาะนามสกุล doc, docx, xls, xlsx, ppt, pptx, pdf, jpg, jpeg, png, tiff';
const phaseWord: Record<string, string> = { open: 'การเปิดการไต่สวน', prelim: 'ผลชั้นต้น', draft: 'ร่างผลชั้นที่สุด' };

@Component({
  selector: 'app-inquiry-dialog',
  imports: [DftButton, DftModal, FileField, InputField, ThaiDateField],
  templateUrl: './inquiry-dialog.html',
  styleUrl: './inquiry-dialog.css',
})
export class InquiryDialog implements OnInit {
  @Input({ required: true }) item!: ListedCase;
  @Input({ required: true }) defId = '';
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<InquiryRecord>();

  protected readonly accept = accept;
  protected readonly acceptNote = acceptNote;
  protected readonly types = intentTypes;
  protected readonly note = intentNote;
  protected def!: InquiryDef;
  protected values: Record<string, string> = {};
  protected people: string[] = [''];
  protected publicFiles: InquiryFile[] = [];
  protected secretFiles: InquiryFile[] = [];
  protected cover!: InquiryCover;
  protected error = '';
  protected confirmOpen = false;
  protected draftOpen = false;
  protected sentOpen = false;
  protected coverOpen = false;
  protected intentSummary = '';
  protected readOnly = false;
  private readonly user: string;

  constructor(private readonly accounts: Accounts) {
    this.user = accounts.displayName || accounts.username;
  }

  ngOnInit(): void {
    this.def = inquiryDef(this.defId) as InquiryDef;
    const phase = inquiryPhase(this.item) ?? 'open';
    const existing = readInquiries(this.item)[this.defId];
    const intent = readInquiries(this.item)[`${phase}-intent`];
    this.readOnly = existing?.state === 'sent';
    this.cover = existing?.cover ?? this.blankCover();
    this.values = existing?.values ?? this.blankValues();
    this.people = existing?.people?.length ? [...existing.people] : [''];
    this.publicFiles = existing ? [...existing.publicFiles] : [];
    this.secretFiles = existing ? [...existing.secretFiles] : [];
    const type = intentTypes.find((row) => row.id === intent?.values['type']);
    this.intentSummary = type ? type.label : '';
    if (this.def.kind === 'attend' && intent?.people.length) this.values['people'] = intent.people.filter((row) => row.trim()).join(', ');
    if (this.def.kind === 'attend' && type) this.values['speak'] = type.id === 'speak' ? 'แถลงการณ์ด้วยวาจา' : 'ไม่แถลงการณ์ด้วยวาจา';
  }

  private blankValues(): Record<string, string> {
    const base: Record<string, string> = { sentOn: thaiToday(), endsOn: thaiToday(30) };
    if (this.def.kind === 'attend') Object.assign(base, { meetOn: thaiToday(14), meetAt: '09:30 - 12:00 น.', place: 'ห้องประชุมกรมการค้าต่างประเทศ กระทรวงพาณิชย์' });
    if (this.def.kind === 'verify') Object.assign(base, { visitFrom: thaiToday(20), visitTo: thaiToday(21), replyEnds: thaiToday(10) });
    if (this.def.kind === 'other') Object.assign(base, { askedOn: thaiToday(-5), endsOn: thaiToday(10), askFile: 'หนังสือขอข้อมูลเพิ่มเติม.pdf', detail: 'ขอข้อมูลเพิ่มเติมประกอบการไต่สวนตามหนังสือที่แนบ' });
    return base;
  }

  private blankCover(): InquiryCover {
    const year = new Date().getFullYear() + 543;
    return {
      date: thaiToday(),
      no: `ที่ ${year}/001`,
      to: 'ผู้อำนวยการกองปกป้องและตอบโต้ทางการค้า',
      subject: this.def.label,
      ref: `Case ID ${this.caseId}`,
      enclosed: this.def.kind === 'verify' ? 'หนังสือตอบรับ' : 'ความเห็นฉบับเปิดเผย',
      detail: this.def.hint,
      company: '',
      purpose: 'มีความประสงค์ขอให้กรมการค้าต่างประเทศพิจารณา',
      seal: 'ตราประทับบริษัท.png',
      letter: 'หนังสือนำส่งฉบับจริง.pdf',
    };
  }

  protected get caseId(): string {
    return caseNumberLabel(this.item);
  }

  protected get company(): string {
    return this.item.applicant || this.accounts.displayName || '';
  }

  protected get partyKind(): string {
    return this.accounts.role === 'interest' ? 'ผู้มีส่วนได้เสีย' : 'ผู้ยื่นคำขอ';
  }

  protected get goods(): string {
    return this.item.goods;
  }

  protected get countries(): string {
    return this.item.countries.length ? this.item.countries.join(', ') : '—';
  }

  protected get title(): string {
    return `ผปก. ${this.def.label}`;
  }

  protected get phaseText(): string {
    return phaseWord[inquiryPhase(this.item) ?? 'open'];
  }

  protected get statusChoices(): { id: string; label: string }[] {
    if (this.def.kind === 'intent') {
      return [{ id: 'notify', label: 'แจ้งความจำนง' }, { id: 'none', label: 'ไม่แจ้งความจำนง' }];
    }
    if (this.def.kind === 'attend') {
      return [{ id: 'yes', label: 'ยืนยัน' }, { id: 'no', label: 'ไม่เข้าร่วม' }];
    }
    if (this.def.kind === 'verify') {
      return [{ id: 'yes', label: 'ยืนยัน' }, { id: 'no', label: 'ไม่ให้ตรวจสอบข้อมูล ณ ที่ทำการ' }];
    }
    const joined = this.attended;
    return [
      ...(joined ? [{ id: 'written', label: 'ส่งความเห็นเป็นลายลักษณ์อักษร (หลังรับฟังความคิดเห็น)' }] : []),
      { id: 'send', label: 'ส่งความเห็น' },
      { id: 'skip', label: 'ไม่ส่งความเห็น' },
    ];
  }

  private get attended(): boolean {
    const phase = inquiryPhase(this.item) ?? 'open';
    return readInquiries(this.item)[`${phase}-attend`]?.state === 'sent';
  }

  protected get statusKey(): string {
    return this.def.kind === 'opinion' ? 'opinion' : this.def.kind === 'intent' ? 'status' : 'answer';
  }

  protected get statusLabel(): string {
    if (this.def.kind === 'intent') return 'สถานะแจ้งความจำนงรับฟังความคิดเห็น';
    if (this.def.kind === 'attend') return 'สถานะการยืนยัน';
    if (this.def.kind === 'verify') return 'ตอบรับการตรวจสอบข้อมูล ณ ที่ทำการ';
    return 'สถานะการส่งความเห็น';
  }

  protected get showStatus(): boolean {
    return !(this.def.kind === 'intent' && this.def.id === 'draft-intent') && this.def.kind !== 'other';
  }

  protected get status(): string {
    return this.values[this.statusKey] ?? '';
  }

  /** ช่องแนบความเห็น + หนังสือนำส่งแสดงเมื่อมีการส่งเอกสาร */
  protected get sends(): boolean {
    const kind = this.def.kind;
    if (kind === 'attend') return false;
    if (kind === 'intent') return this.def.id === 'draft-intent' ? true : this.status === 'notify';
    if (kind === 'opinion') return this.status === 'send' || this.status === 'written';
    if (kind === 'verify') return true;
    return true;
  }

  protected get showTypes(): boolean {
    return this.def.kind === 'intent' && (this.def.id === 'draft-intent' || this.status === 'notify');
  }

  protected get joins(): boolean {
    return !!this.types.find((row) => row.id === this.values['type'])?.join;
  }

  protected get hasOpinionFiles(): boolean {
    return this.def.kind === 'intent' || this.def.kind === 'opinion';
  }

  protected get needsCover(): boolean {
    return this.sends && this.def.kind !== 'other';
  }

  protected get publicLabel(): string {
    if (this.def.kind === 'other') return 'แนบเอกสาร/หนังสือ';
    return 'แนบความเห็นฉบับเปิดเผย (ต้องมี)';
  }

  protected get submitLabel(): string {
    return this.def.submit;
  }

  protected get dateLabel(): string {
    return this.def.kind === 'intent' && this.def.id === 'draft-intent' ? 'วันที่แสดงข้อคิดเห็น' : 'วันที่ส่งเอกสาร';
  }

  protected get coverReady(): boolean {
    const c = this.cover;
    return [c.date, c.no, c.to, c.subject, c.ref, c.enclosed, c.detail, c.purpose, c.seal].every((row) => !!row.trim());
  }

  protected pick(key: string, id: string): void {
    this.values = { ...this.values, [key]: id };
    this.error = '';
  }

  protected setValue(key: string, value: string): void {
    this.values = { ...this.values, [key]: value };
    this.error = '';
  }

  protected setCover(key: keyof InquiryCover, value: string): void {
    this.cover = { ...this.cover, [key]: key === 'detail' ? value.slice(0, 200) : value };
    this.error = '';
  }

  protected setPerson(index: number, value: string): void {
    this.people = this.people.map((row, at) => (at === index ? value : row));
  }

  protected addPerson(): void {
    this.people = [...this.people, ''];
  }

  protected removePerson(index: number): void {
    this.people = this.people.length > 1 ? this.people.filter((_, at) => at !== index) : [''];
  }

  protected addFile(list: 'public' | 'secret', name: string): void {
    if (!name) return;
    const row = { name, renamed: name };
    if (list === 'public') this.publicFiles = [...this.publicFiles, row];
    else this.secretFiles = [...this.secretFiles, row];
    this.error = '';
  }

  protected renameFile(list: 'public' | 'secret', index: number, renamed: string): void {
    const apply = (rows: InquiryFile[]): InquiryFile[] => rows.map((row, at) => (at === index ? { ...row, renamed } : row));
    if (list === 'public') this.publicFiles = apply(this.publicFiles);
    else this.secretFiles = apply(this.secretFiles);
  }

  protected removeFile(list: 'public' | 'secret', index: number): void {
    if (list === 'public') this.publicFiles = this.publicFiles.filter((_, at) => at !== index);
    else this.secretFiles = this.secretFiles.filter((_, at) => at !== index);
  }

  protected openCover(): void {
    if (this.coverReady) this.coverOpen = true;
  }

  private problem(): string {
    const kind = this.def.kind;
    if (this.showStatus && !this.status) return `เลือก${this.statusLabel}`;
    if (kind === 'intent' && this.showTypes) {
      if (!this.values['type']) return 'เลือกประเภทการแจ้งความจำนง';
      if (this.joins && !this.people.some((row) => row.trim())) return 'ระบุรายชื่อผู้เข้าร่วมประชุมอย่างน้อย 1 คน';
    }
    if (this.sends) {
      if (kind !== 'other' && kind !== 'verify' && !this.values['sentOn']?.trim()) return 'ระบุวันที่ส่งเอกสาร';
      if ((kind === 'intent' || kind === 'opinion') && !this.publicFiles.length) return 'ต้องแนบความเห็นฉบับเปิดเผย';
      if (kind === 'other' && !this.publicFiles.length) return 'แนบเอกสารที่ส่งให้เจ้าหน้าที่';
      if (this.needsCover && !this.coverReady) return 'กรอกข้อมูลหนังสือนำส่งของบริษัทให้ครบถ้วน';
    }
    return '';
  }

  protected submit(): void {
    const issue = this.problem();
    if (issue) {
      this.error = issue;
      return;
    }
    this.error = '';
    this.confirmOpen = true;
  }

  protected confirm(choice: string): void {
    this.confirmOpen = false;
    if (choice !== 'ยืนยัน') return;
    this.store('sent');
    this.sentOpen = true;
  }

  protected saveDraft(): void {
    this.store('draft');
    this.draftOpen = true;
  }

  private store(state: 'draft' | 'sent'): void {
    const record: InquiryRecord = {
      id: this.def.id,
      state,
      by: this.user,
      at: thaiToday(),
      values: this.values,
      people: this.people.filter((row) => row.trim()),
      publicFiles: this.publicFiles,
      secretFiles: this.secretFiles,
      cover: this.cover,
    };
    saveInquiry(this.item, record);
    this.saved.emit(record);
  }

  protected finish(): void {
    this.sentOpen = false;
    this.draftOpen = false;
    this.closed.emit();
  }

  protected tableRows(list: 'public' | 'secret'): InquiryFile[] {
    return list === 'public' ? this.publicFiles : this.secretFiles;
  }
}
