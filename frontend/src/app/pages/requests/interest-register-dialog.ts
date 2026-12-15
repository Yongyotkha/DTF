import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Accounts } from '../../accounts';
import { DftButton } from '../../button/button';
import { FileField } from '../../fields/file-field';
import { ThaiDateField } from '../../fields/thai-date-field';
import { InputField } from '../../input-field/input-field';
import { DftModal } from '../../modal/modal';
import { auditAction } from '../../audit/audit-log';
import { InterestKind, partyTypeChoices, saveInterestFiling } from './interest-invite';
import { thaiToday } from './inquiry-actions';
import { ListedCase, caseNumberLabel } from './request-cases';

type FileRow = { name: string; renamed: string };

/**
 * หน้าจอลงทะเบียนผู้มีส่วนได้เสียในระบบ ตามคู่มือ e-TR ข้อ 5 (รูปที่ 58–65)
 * ข้อมูลนิติบุคคลดึงจากโปรไฟล์ ผู้ใช้กรอกบุคคลติดต่อ ประเภทผู้มีส่วนได้เสีย และแนบ Digital Signature (.p12) ได้
 */
@Component({
  selector: 'app-interest-register-dialog',
  imports: [DftButton, DftModal, FileField, InputField, ThaiDateField],
  templateUrl: './interest-register-dialog.html',
  styleUrl: './inquiry-dialog.css',
})
export class InterestRegisterDialog implements OnInit {
  @Input({ required: true }) item!: ListedCase;
  /** เกินระยะลงทะเบียน: ส่งเป็นคำร้องขอลงทะเบียน */
  @Input() late = false;
  @Output() closed = new EventEmitter<void>();
  @Output() done = new EventEmitter<void>();

  protected readonly types = partyTypeChoices.map((row) => row.label);
  protected picked: string[] = [];
  protected contact = '';
  protected mobile = '';
  protected phone = '';
  protected certFile = 'หนังสือรับรองนิติบุคคล.pdf';
  protected p12: FileRow[] = [];
  protected error = '';
  protected confirmOpen = false;
  protected codeOpen = false;
  protected code = '';
  protected codeError = '';
  protected sentOpen = false;
  protected receipt = '';
  protected signatureUse = 'ใช้ลายเซ็น';

  protected registerNo = '';
  protected company = '';
  protected registeredOn = '30/04/2538';
  protected address = 'เลขที่ 102 ถนน ณ ระนอง';
  protected province = 'กรุงเทพมหานคร';
  protected district = 'คลองเตย';
  protected subdistrict = 'คลองเตย';
  protected postcode = '10110';
  protected email = '';
  protected companyPhone = '02-348-8700';
  protected readonly directors = [{ first: 'สุรช', last: 'ล่ำซำ', use: 'ใช้ลายเซ็น', file: 'ลายเซ็นกรรมการ.png' }];
  protected readonly accept = '.p12';

  constructor(private readonly accounts: Accounts) {}

  ngOnInit(): void {
    this.registerNo = this.accounts.username;
    this.company = this.accounts.displayName;
    this.email = this.accounts.emailOf(this.accounts.username);
    if (this.accounts.username !== '0105538041238') {
      this.address = '—';
      this.province = '—';
      this.district = '—';
      this.subdistrict = '—';
      this.postcode = '—';
      this.companyPhone = '—';
      this.registeredOn = '';
    }
  }

  protected get caseId(): string {
    return caseNumberLabel(this.item);
  }

  protected get countries(): string {
    return this.item.countries.length ? this.item.countries.join(', ') : '—';
  }

  protected get title(): string {
    return this.late ? 'ผปก. คำร้องขอลงทะเบียนผู้มีส่วนได้ส่วนเสีย (เกินระยะ)' : 'ลงทะเบียนผู้มีส่วนได้ส่วนเสีย';
  }

  protected toggleType(label: string): void {
    this.picked = this.picked.includes(label) ? this.picked.filter((row) => row !== label) : [...this.picked, label];
    this.error = '';
  }

  protected set(field: 'contact' | 'mobile' | 'phone', value: string): void {
    this[field] = value;
    this.error = '';
  }

  protected addP12(name: string): void {
    if (!name) return;
    if (!/\.p12$/iu.test(name)) {
      this.error = 'แนบไฟล์ Digital Signature ได้เฉพาะนามสกุล p12';
      return;
    }
    this.p12 = [...this.p12, { name, renamed: name.replace(/\.p12$/iu, '') }];
    this.error = '';
  }

  protected renameP12(index: number, renamed: string): void {
    this.p12 = this.p12.map((row, at) => (at === index ? { ...row, renamed } : row));
  }

  protected removeP12(index: number): void {
    this.p12 = this.p12.filter((_, at) => at !== index);
  }

  protected submit(): void {
    if (!this.contact.trim()) this.error = 'กรอกชื่อบุคคลติดต่อ';
    else if (!/^0\d{8,9}$/u.test(this.mobile.replace(/[-\s]/gu, ''))) this.error = 'กรอกเบอร์โทรศัพท์มือถือให้ถูกต้อง';
    else if (!this.picked.length) this.error = 'เลือกประเภทผู้มีส่วนได้เสียอย่างน้อย 1 ประเภท';
    else {
      this.error = '';
      this.confirmOpen = true;
    }
  }

  protected confirm(choice: string): void {
    this.confirmOpen = false;
    if (choice !== 'ยืนยัน') return;
    if (this.p12.length) {
      this.code = '';
      this.codeError = '';
      this.codeOpen = true;
      return;
    }
    this.save('');
  }

  protected submitCode(): void {
    if (!this.code.trim()) {
      this.codeError = 'ระบุรหัสสำหรับตรวจสอบ Digital Signature';
      return;
    }
    this.codeOpen = false;
    this.save(this.code.trim());
  }

  private save(verifyCode: string): void {
    const kinds = [...new Set(partyTypeChoices.filter((row) => this.picked.includes(row.label)).map((row) => row.kind))] as InterestKind[];
    this.receipt = `RN${Date.now().toString().slice(-6)}`;
    saveInterestFiling({
      id: `if-${Date.now()}`,
      caseId: this.item.id,
      phase: 'inquiry',
      window: this.late ? 'late' : 'open',
      name: this.company,
      taxId: this.registerNo,
      kinds,
      acceptDocs: true,
      signed: true,
      receipt: this.receipt,
      acting: false,
      company: this.company,
      companyKinds: [],
      companyReceipt: '',
      status: 'pending',
      group: '',
      fixNote: '',
      fixDue: '',
      via: 'system',
      contact: this.contact.trim(),
      contactTel: this.mobile.trim(),
      phone: this.phone.trim(),
      partyTypes: this.picked,
      p12: this.p12.map((row) => row.renamed || row.name),
      verifyCode,
    });
    auditAction({
      category: 'interest',
      action: this.late ? 'ยื่นคำร้องขอลงทะเบียนผู้มีส่วนได้เสีย' : 'ลงทะเบียนผู้มีส่วนได้เสีย',
      target: this.item.id,
      detail: `ใบนำส่ง ${this.receipt} · ${this.picked.join(', ')}`,
      username: this.accounts.username,
      name: this.accounts.displayName,
      role: this.accounts.role,
    });
    this.sentOpen = true;
  }

  protected finish(): void {
    this.sentOpen = false;
    this.done.emit();
    this.closed.emit();
  }
}
