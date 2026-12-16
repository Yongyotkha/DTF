import { Location } from '@angular/common';
import { Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Accounts } from '../../accounts';
import { DftButton } from '../../button/button';
import { CountryField, nationalityOptions } from '../../fields/country-field';
import { EmailField } from '../../fields/email-field';
import {
  englishPrefixes as englishPrefixOptions,
  passwordRuleChecks,
  type PasswordRuleId,
} from '../../fields/field-rules';
import { FileField } from '../../fields/file-field';
import { PhoneField } from '../../fields/phone-field';
import { PrefixField } from '../../fields/prefix-field';
import { ThaiDateField } from '../../fields/thai-date-field';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { TopHeader } from '../../top-header/top-header';
import { AddressSelect } from '../register/address-select';
import { ProfileDraftStore, type ProfileDraft } from './profile-draft-store';
import { ProfilePreviewModal } from './profile-preview-modal';

const passwordRuleOrder: PasswordRuleId[] = ['length', 'upper', 'lower', 'digit'];

const passwordRuleLabels: Record<(typeof passwordRuleOrder)[number], string> = {
  length: 'ความยาว 8–16 ตัวอักษร',
  upper: 'มีตัวอักษรภาษาอังกฤษพิมพ์ใหญ่อย่างน้อย 1 ตัว (A–Z)',
  lower: 'มีตัวอักษรภาษาอังกฤษพิมพ์เล็กอย่างน้อย 1 ตัว (a–z)',
  digit: 'มีตัวเลขอย่างน้อย 1 ตัว (0–9)',
};

@Component({
  selector: 'app-profile-page',
  imports: [
    TopHeader,
    SideNav,
    InputField,
    DftButton,
    DftModal,
    FileField,
    PrefixField,
    AddressSelect,
    CountryField,
    EmailField,
    PhoneField,
    ThaiDateField,
    ProfilePreviewModal,
  ],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
})
export class ProfilePage implements OnDestroy {
  private readonly accounts = inject(Accounts);
  private readonly drafts = inject(ProfileDraftStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly pushDraft = () => this.writeDraft();

  protected readonly englishPrefixes = englishPrefixOptions;
  protected readonly nationalityOptions = nationalityOptions;
  protected readonly passwordMask = '••••••••';

  protected identityDocType = 'บัตรประจำตัวประชาชน';
  protected prefix = 'นาย';
  protected nameTh = 'สมชาย';
  protected middleTh = 'วิชัย';
  protected surnameTh = 'ใจดี';
  protected prefixEn = 'Mr.';
  protected nameEn = 'Somchai';
  protected middleEn = 'Wichai';
  protected surnameEn = 'Jaidee';
  protected cardNo = '1103700123456';
  protected laserCode = 'JC0-1234567-89';
  protected nationality = 'ไทย';
  protected birth = '15/03/2533';
  protected cardIssued = '01/06/2563';
  protected cardExpiry = '01/06/2573';
  protected issueProvince = 'กรุงเทพมหานคร';
  protected issueDistrict = 'คลองเตย';
  protected country = 'ประเทศไทย';
  protected phone = '02-348-8700';
  protected email = 'somchai.jaidee@example.com';
  protected mobile = '0812345678';
  protected address = 'เลขที่ 88/12 ซอยสุขุมวิท 42 ถนนสุขุมวิท';
  protected province = 'กรุงเทพมหานคร';
  protected district = 'คลองเตย';
  protected subdistrict = 'คลองเตย';
  protected postcode = '10110';
  protected registrantType: 'corporate' | 'individual' | 'association' = 'individual';
  protected proxy: 'no' | 'yes' = 'no';
  protected cert = 'หนังสือรับรองนิติบุคคล.pdf';
  protected consent = 'หนังสือยินยอมให้ใช้ข้อมูล.pdf';
  protected identityDoc = 'สำเนาบัตรประจำตัวประชาชน.pdf';
  protected signature = '';
  protected proxyDoc = '';
  protected proxySign = '';

  protected previewOpen = false;
  protected passwordOpen = false;
  protected saved = false;
  protected passwordTried = false;
  protected currentPassword = '';
  protected nextPassword = '';
  protected confirmPassword = '';
  protected foreignDoc = '';
  protected foreignAck = false;
  protected verifyBusy = false;
  protected verifyMessage = '';

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      if (params.get('preview') === '1') this.previewOpen = true;
      if (params.get('password') === '1') this.openPassword();
    });
    this.loadDraft();
    this.drafts.registerWriter(this.pushDraft);
    this.ensureVerified();
  }

  /** ปิดหรือยกเลิกจากหน้าต่างรายละเอียด — กลับหน้าที่เปิดมา ไม่ค้างที่ /profile */
  protected closePreview(): void {
    const returnTo = this.previewReturnTo();
    if (returnTo) {
      this.location.back();
      return;
    }
    this.previewOpen = false;
    void this.router.navigate(['/profile'], { queryParams: {}, replaceUrl: true });
  }

  /** แก้ไขข้อมูล — ปิดหน้าต่างแล้วอยู่หน้าฟอร์มโปรไฟล์ */
  protected editPreview(): void {
    this.previewOpen = false;
    void this.router.navigate(['/profile'], { queryParams: {}, replaceUrl: true });
  }

  /** หน้าในระบบที่กดเปิดหน้าต่างนี้มา ไม่วนกลับเข้า /profile */
  private previewReturnTo(): string {
    const state = history.state as { profileReturnTo?: unknown } | null;
    const url = state?.profileReturnTo;
    if (typeof url !== 'string' || !url.startsWith('/')) return '';
    if (url === '/profile' || url.startsWith('/profile?') || url.startsWith('/profile#')) return '';
    return url;
  }

  ngOnDestroy(): void {
    this.writeDraft();
    this.drafts.unregisterWriter(this.pushDraft);
  }

  protected get username(): string {
    return this.accounts.username || this.cardNo;
  }

  protected get identity() {
    return this.accounts.identityOf();
  }

  /** Compact badge copy from existing identity status + verify path/note. */
  protected get verifyBadgeLabel(): string {
    const { status, path, note } = this.identity;
    if (status !== 'verified') return 'ยังไม่ยืนยันตัวตน';
    if (this.verifyBadgeThaiId) return 'ยืนยันตัวตนผ่าน ThaiID แล้ว';
    const channel = (note || '').toLowerCase();
    const viaSso = /\bsso\b/.test(channel);
    if (viaSso || path !== 'thaiid') return 'ยืนยันตัวตนผ่าน SSO แล้ว';
    return 'ยืนยันตัวตนผ่าน ThaiID แล้ว';
  }

  protected get verifyBadgeThaiId(): boolean {
    if (this.identity.status !== 'verified') return false;
    const channel = (this.identity.note || '').toLowerCase();
    return (
      this.identity.path === 'thaiid' ||
      channel.includes('thaiid') ||
      channel.includes('thaid')
    );
  }

  /** Fields tied to verified identity stay read-only. */
  protected get identityLocked(): boolean {
    return this.identity.status === 'verified';
  }

  protected get identityCopyLabel(): string {
    return this.identityDocType === 'หนังสือเดินทาง'
      ? 'สำเนาหนังสือเดินทาง'
      : 'สำเนาบัตรประจำตัวประชาชน';
  }

  protected get hasProxy(): boolean {
    return this.proxy === 'yes';
  }

  protected get section3AttachKeys(): string[] {
    const keys: string[] = [];
    if (this.hasProxy) keys.push('proxyDoc', 'proxySign');
    if (this.registrantType === 'corporate') keys.push('cert', 'consent');
    else if (this.registrantType === 'individual') keys.push('consent', 'identityDoc');
    else if (this.registrantType === 'association') keys.push('cert', 'signature', 'consent');
    return keys;
  }

  protected get section3AttachTotal(): number {
    return this.section3AttachKeys.length;
  }

  protected get section3AttachedCount(): number {
    return this.section3AttachKeys.filter((key) => this.docValue(key).trim()).length;
  }

  protected get certLabel(): string {
    return this.registrantType === 'association' ? 'หนังสือรับรองสมาคมการค้า' : 'หนังสือรับรองนิติบุคคล';
  }

  protected setIdentityDocType(value: string): void {
    if (this.identityLocked) return;
    this.identityDocType = value;
  }

  protected setProxy(value: 'no' | 'yes'): void {
    this.proxy = value;
    if (value === 'no') {
      this.proxyDoc = '';
      this.proxySign = '';
    }
  }

  protected setRegistrantType(value: 'corporate' | 'individual' | 'association'): void {
    this.registrantType = value;
    if (value !== 'corporate' && value !== 'association') this.cert = '';
    if (value !== 'association') this.signature = '';
    if (value !== 'individual') this.identityDoc = '';
  }

  protected verifyThaiId(): void {
    this.verifyBusy = true;
    window.setTimeout(() => {
      this.accounts.verifyWithThaiId();
      this.verifyBusy = false;
      this.verifyMessage = 'ยืนยันตัวตนผ่าน ThaiID สำเร็จ — สามารถยื่นคำขอได้แล้ว';
    }, 600);
  }

  protected submitForeignDocs(): void {
    if (!this.foreignDoc.trim() || !this.foreignAck) {
      this.verifyMessage = 'โปรดแนบเอกสารบัตรและยืนยันความถูกต้อง';
      return;
    }
    this.accounts.submitForeignIdentity([this.foreignDoc.trim()]);
    this.verifyMessage = 'ส่งเอกสารให้เจ้าหน้าที่แล้ว — รอผลตรวจก่อนจึงยื่นคำขอได้';
  }

  protected demoStaffApprove(pass: boolean): void {
    this.accounts.resolveForeignIdentity(pass);
    this.verifyMessage = pass
      ? 'จำลองผลตรวจ: ผ่าน — สามารถยื่นคำขอได้แล้ว'
      : 'จำลองผลตรวจ: ไม่ผ่าน — โปรดแนบเอกสารใหม่';
    if (!pass) {
      this.foreignDoc = '';
      this.foreignAck = false;
    }
  }

  protected openPassword(): void {
    this.passwordOpen = true;
    this.passwordTried = false;
    this.currentPassword = '';
    this.nextPassword = '';
    this.confirmPassword = '';
  }

  protected closePassword(): void {
    this.passwordOpen = false;
  }

  protected confirmPasswordChange(): void {
    this.passwordTried = true;
    if (!this.passwordsValid) return;
    this.passwordOpen = false;
    this.saved = true;
  }

  protected save(): void {
    this.writeDraft();
    this.drafts.persist(this.accounts, this.snapshot());
    this.saved = true;
  }

  protected closeSaved(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.modal__button')) return;
    this.saved = false;
  }

  protected get passwordChecklist(): { id: PasswordRuleId; label: string; tone: 'idle' | 'pass' }[] {
    const checks = passwordRuleChecks(this.nextPassword);
    return passwordRuleOrder.map((id) => ({
      id,
      label: passwordRuleLabels[id],
      tone: checks[id] ? 'pass' : 'idle',
    }));
  }

  protected get passwordsValid(): boolean {
    return Boolean(
      this.currentPassword.trim() &&
        this.nextPassword.trim() &&
        this.nextPassword === this.confirmPassword,
    );
  }

  protected get confirmPasswordState(): 'default' | 'error' {
    if (!this.confirmPassword.trim() && !this.passwordTried) return 'default';
    if (this.confirmPassword.trim() && this.confirmPassword !== this.nextPassword) return 'error';
    if (this.passwordTried && !this.confirmPassword.trim()) return 'error';
    return 'default';
  }

  protected get confirmPasswordHelper(): string {
    if (this.confirmPassword.trim() && this.confirmPassword !== this.nextPassword) {
      return 'รหัสผ่านใหม่และรหัสผ่านยืนยันไม่ตรงกัน';
    }
    if (this.passwordTried && !this.confirmPassword.trim()) return 'โปรดยืนยันรหัสผ่านใหม่';
    return '';
  }

  protected passwordState(value: string): 'default' | 'error' {
    if (!this.passwordTried) return 'default';
    if (!value.trim()) return 'error';
    return 'default';
  }

  private loadDraft(): void {
    const draft = this.drafts.ensure(this.accounts);
    this.applyDraft(draft);
  }

  private writeDraft(): void {
    Object.assign(this.drafts.ensure(this.accounts), this.snapshot());
  }

  private snapshot(): ProfileDraft {
    return {
      identityDocType: this.identityDocType,
      prefix: this.prefix,
      nameTh: this.nameTh,
      middleTh: this.middleTh,
      surnameTh: this.surnameTh,
      prefixEn: this.prefixEn,
      nameEn: this.nameEn,
      middleEn: this.middleEn,
      surnameEn: this.surnameEn,
      cardNo: this.cardNo,
      laserCode: this.laserCode,
      nationality: this.nationality,
      birth: this.birth,
      cardIssued: this.cardIssued,
      cardExpiry: this.cardExpiry,
      issueProvince: this.issueProvince,
      issueDistrict: this.issueDistrict,
      country: this.country,
      phone: this.phone,
      email: this.email,
      mobile: this.mobile,
      address: this.address,
      province: this.province,
      district: this.district,
      subdistrict: this.subdistrict,
      postcode: this.postcode,
      registrantType: this.registrantType,
      proxy: this.proxy,
      cert: this.cert,
      consent: this.consent,
      identityDoc: this.identityDoc,
      signature: this.signature,
      proxyDoc: this.proxyDoc,
      proxySign: this.proxySign,
    };
  }

  private applyDraft(draft: ProfileDraft): void {
    this.identityDocType = draft.identityDocType;
    this.prefix = draft.prefix;
    this.nameTh = draft.nameTh;
    this.middleTh = draft.middleTh;
    this.surnameTh = draft.surnameTh;
    this.prefixEn = draft.prefixEn;
    this.nameEn = draft.nameEn;
    this.middleEn = draft.middleEn;
    this.surnameEn = draft.surnameEn;
    this.cardNo = draft.cardNo;
    this.laserCode = draft.laserCode;
    this.nationality = draft.nationality;
    this.birth = draft.birth;
    this.cardIssued = draft.cardIssued;
    this.cardExpiry = draft.cardExpiry;
    this.issueProvince = draft.issueProvince;
    this.issueDistrict = draft.issueDistrict;
    this.country = draft.country;
    this.phone = draft.phone;
    this.email = draft.email;
    this.mobile = draft.mobile;
    this.address = draft.address;
    this.province = draft.province;
    this.district = draft.district;
    this.subdistrict = draft.subdistrict;
    this.postcode = draft.postcode;
    this.registrantType = draft.registrantType;
    this.proxy = draft.proxy;
    this.cert = draft.cert;
    this.consent = draft.consent;
    this.identityDoc = draft.identityDoc;
    this.signature = draft.signature;
    this.proxyDoc = draft.proxyDoc;
    this.proxySign = draft.proxySign;
  }

  /** Mark current account verified so the profile badge shows ยืนยันตัวตนแล้ว. */
  private ensureVerified(): void {
    if (this.accounts.identityOf().status === 'verified') return;
    if (this.accounts.isThaiIdentity()) {
      this.accounts.verifyWithThaiId();
      return;
    }
    this.accounts.submitForeignIdentity(['เอกสารยืนยันตัวตน.pdf']);
    this.accounts.resolveForeignIdentity(true);
  }

  private docValue(key: string): string {
    switch (key) {
      case 'proxyDoc':
        return this.proxyDoc;
      case 'proxySign':
        return this.proxySign;
      case 'cert':
        return this.cert;
      case 'consent':
        return this.consent;
      case 'identityDoc':
        return this.identityDoc;
      case 'signature':
        return this.signature;
      default:
        return '';
    }
  }
}
