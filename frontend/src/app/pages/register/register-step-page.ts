import { ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { DftButton } from '../../button/button';
import { DataTable } from '../../data-table/data-table';
import { InputField, InputKind, InputState } from '../../input-field/input-field';
import { DftModal } from '../../modal/modal';
import { Tabs } from '../../tabs/tabs';
import { TopHeader } from '../../top-header/top-header';
import { CountryField, countryOptions, nationalityOptions } from '../../fields/country-field';
import { EmailField } from '../../fields/email-field';
import { FileField } from '../../fields/file-field';
import { emailOk, englishPrefixes as englishPrefixOptions, fieldMessage, fileOk, latinNameOk, passwordOk, passwordRuleChecks, type PasswordRuleId, personNameOk, phoneOk, prefixOk, textOk, thaiDateOk, thaiIdOk, usernameOk } from '../../fields/field-rules';
import { IdNumberField } from '../../fields/id-number-field';
import { OtpField } from '../../fields/otp-field';
import { PhoneField } from '../../fields/phone-field';
import { PrefixField } from '../../fields/prefix-field';
import { ThaiDateField } from '../../fields/thai-date-field';
import { StatusTag } from '../../status-tag/status-tag';
import { Accounts } from '../../accounts';
import { AddressSelect } from './address-select';
import { Locale } from '../../locale/locale';
import { agreementText, agreementTextEn } from './agreement';
import { DraftSso, DraftSsoProvider, RegisterDraft } from './register-draft';
import { registerCopy, registerFlowSteps, type RegisterCopyKey } from './register-i18n';
import { ThaiAddress } from './thai-address';

type Kind = 'corporate' | 'individual' | 'association';

type Director = {
  name: string;
  surname: string;
  action: string;
};

const emptyDirector = (): Director => ({ name: '', surname: '', action: '' });

type Field = {
  key: string;
  label: string;
  kind?: InputKind;
  required?: boolean;
  inputType?: 'text' | 'password';
  placeholder?: string;
};

const titles: Record<Kind, string> = {
  corporate: 'ข้อมูลนิติบุคคล',
  individual: 'ข้อมูลบุคคลธรรมดา',
  association: 'ข้อมูลสมาคมการค้า',
};

const details: Record<Kind, Field[]> = {
  corporate: [
    { key: 'country', label: 'ประเทศ', required: true, placeholder: 'ประเทศไทย' },
    { key: 'regno', label: 'เลขทะเบียนนิติบุคคล', required: true, placeholder: '0105538041238' },
    { key: 'registered', label: 'วันที่จดทะเบียนนิติบุคคล', kind: 'date', required: true, placeholder: '30/04/2538' },
    { key: 'name', label: 'ชื่อนิติบุคคล (ภาษาไทย)', required: true, placeholder: 'บริษัท ดาต้า มายนิ่ง จำกัด' },
    { key: 'nameEn', label: 'ชื่อนิติบุคคล (ภาษาอังกฤษ)', required: true, placeholder: 'Data Mining Co., Ltd.' },
    { key: 'cert', label: 'หนังสือรับรองนิติบุคคล', required: true },
    { key: 'phone', label: 'หมายเลขโทรศัพท์', required: true, placeholder: '02-348-8700' },
    { key: 'email', label: 'อีเมล', required: true, placeholder: 'support@datamining.co.th' },
    { key: 'address', label: 'ที่อยู่', required: true, placeholder: 'เลขที่ 102 ถนน ณ ระนอง' },
    { key: 'province', label: 'จังหวัด', kind: 'dropdown', required: true, placeholder: 'กรุงเทพมหานคร' },
    { key: 'district', label: 'อำเภอ/เขต', kind: 'dropdown', required: true, placeholder: 'คลองเตย' },
    { key: 'subdistrict', label: 'ตำบล/แขวง', kind: 'dropdown', required: true, placeholder: 'คลองเตย' },
    { key: 'postcode', label: 'รหัสไปรษณีย์', required: true, placeholder: '10110' },
    { key: 'consent', label: 'หนังสือยินยอมให้ใช้ข้อมูล', required: true },
    { key: 'proxyDoc', label: 'หนังสือมอบอำนาจ' },
  ],
  individual: [
    { key: 'identity', label: 'ยืนยันตัวตน', required: true, placeholder: 'บัตรประจำตัวประชาชน' },
    { key: 'prefix', label: 'คำนำหน้า (ไทย)', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'name', label: 'ชื่อ (ไทย)', required: true, placeholder: 'ระบุ' },
    { key: 'middle', label: 'ชื่อกลาง (ไทย)', placeholder: 'ระบุ' },
    { key: 'surname', label: 'นามสกุล (ไทย)', required: true, placeholder: 'ระบุ' },
    { key: 'prefixEn', label: 'คำนำหน้า (ภาษาอังกฤษ)', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'givenEn', label: 'ชื่อ (ภาษาอังกฤษ)', required: true, placeholder: 'ระบุ' },
    { key: 'middleEn', label: 'ชื่อกลาง (ภาษาอังกฤษ)', placeholder: 'ระบุ' },
    { key: 'surnameEn', label: 'นามสกุล (ภาษาอังกฤษ)', required: true, placeholder: 'ระบุ' },
    { key: 'cardNo', label: 'เลขประจำตัวประชาชน', required: true, placeholder: '1103700123456' },
    { key: 'laserCode', label: 'รหัสหลังบัตรประจำตัวประชาชน', required: true, placeholder: 'JC0-1234567-89' },
    { key: 'country', label: 'ประเทศ', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'nationality', label: 'สัญชาติ', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'birth', label: 'วันเดือนปีเกิด', kind: 'date', required: true, placeholder: '22/09/2569' },
    { key: 'cardIssued', label: 'วันที่ออกบัตร', kind: 'date', required: true, placeholder: '22/09/2569' },
    { key: 'cardExpiry', label: 'วันที่หมดอายุ', kind: 'date', required: true, placeholder: '22/09/2574' },
    { key: 'issueProvince', label: 'จังหวัด ที่ออกบัตร', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'issueDistrict', label: 'อำเภอ/เขต ที่ออกบัตร', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'phone', label: 'โทรศัพท์', placeholder: 'ระบุ' },
    { key: 'mobile', label: 'โทรศัพท์มือถือ', required: true, placeholder: 'ระบุ' },
    { key: 'email', label: 'อีเมล', required: true, placeholder: 'ระบุ' },
    { key: 'address', label: 'ที่อยู่', required: true, placeholder: 'เลขที่, อาคาร/หมู่บ้าน, ซอย, ถนน' },
    { key: 'province', label: 'จังหวัด', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'district', label: 'อำเภอ/เขต', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'subdistrict', label: 'ตำบล/แขวง', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'postcode', label: 'รหัสไปรษณีย์', required: true, placeholder: 'รหัสไปรษณีย์' },
    { key: 'registrantType', label: 'ประเภทผู้ลงทะเบียน', required: true },
    { key: 'cert', label: 'หนังสือรับรอง', required: true },
    { key: 'consent', label: 'หนังสือยินยอมให้ใช้ข้อมูล' },
    { key: 'identityDoc', label: 'สำเนาบัตรประชาชนหรือหนังสือเดินทาง' },
    { key: 'signature', label: 'ไฟล์ลายเซ็น' },
    { key: 'proxy', label: 'ผู้รับมอบอำนาจ', required: true },
    { key: 'proxyDoc', label: 'หนังสือมอบอำนาจ', required: true },
    { key: 'proxySign', label: 'ลายเซ็นผู้รับมอบอำนาจ', required: true },
  ],
  association: [
    { key: 'country', label: 'ประเทศ', required: true, placeholder: 'ประเทศไทย' },
    { key: 'regno', label: 'เลขทะเบียนสมาคมการค้า', required: true, placeholder: 'ระบุ' },
    { key: 'name', label: 'ชื่อสมาคมการค้า', required: true, placeholder: 'ระบุ' },
    { key: 'place', label: 'สถานที่จดทะเบียน', required: true, placeholder: 'ระบุ' },
    { key: 'registered', label: 'วันที่จดทะเบียน', kind: 'date', required: true, placeholder: '22/09/2569' },
    { key: 'cert', label: 'หนังสือรับรองสมาคมการค้า', required: true },
    { key: 'signature', label: 'แนบลายเซ็น' },
    { key: 'phone', label: 'หมายเลขโทรศัพท์', required: true, placeholder: 'ระบุ' },
    { key: 'email', label: 'อีเมล', required: true, placeholder: 'ระบุ' },
    { key: 'consent', label: 'หนังสือยินยอมให้ใช้ข้อมูล', required: true },
    { key: 'address', label: 'ที่อยู่', required: true, placeholder: 'เลขที่, อาคาร/หมู่บ้าน, ซอย, ถนน' },
    { key: 'province', label: 'จังหวัด', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'district', label: 'อำเภอ/เขต', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'subdistrict', label: 'ตำบล/แขวง', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'postcode', label: 'รหัสไปรษณีย์', required: true, placeholder: 'รหัสไปรษณีย์' },
    { key: 'addressCert', label: 'ที่อยู่ตามหนังสือรับรอง', required: true, placeholder: 'เลขที่, อาคาร/หมู่บ้าน, ซอย, ถนน' },
    { key: 'provinceCert', label: 'จังหวัดตามหนังสือรับรอง', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'districtCert', label: 'อำเภอ/เขตตามหนังสือรับรอง', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'subdistrictCert', label: 'ตำบล/แขวงตามหนังสือรับรอง', kind: 'dropdown', required: true, placeholder: 'เลือก' },
    { key: 'postcodeCert', label: 'รหัสไปรษณีย์ตามหนังสือรับรอง', required: true, placeholder: 'รหัสไปรษณีย์' },
    { key: 'proxyDoc', label: 'หนังสือมอบอำนาจ' },
  ],
};

const certFromThai: Record<string, string> = {
  address: 'addressCert',
  province: 'provinceCert',
  district: 'districtCert',
  subdistrict: 'subdistrictCert',
  postcode: 'postcodeCert',
};

const corporateSample: Record<string, string> = {
  country: 'ประเทศไทย',
  taxId: '0105538041238',
  regno: '0105538041238',
  name: 'บริษัท ดาต้า มายนิ่ง จำกัด',
  nameEn: 'Data Mining Co., Ltd.',
  cert: 'หนังสือรับรองนิติบุคคล.pdf',
  registered: '30/04/2538',
  phone: '02-348-8700',
  email: 'support@datamining.co.th',
  address: 'เลขที่ 102 ถนน ณ ระนอง',
  province: 'กรุงเทพมหานคร',
  district: 'คลองเตย',
  subdistrict: 'คลองเตย',
  postcode: '10110',
  addressEn: '102 Naradhiwas Rajanagarindra Road',
  provinceEn: 'Bangkok',
  districtEn: 'Khlong Toei',
  subdistrictEn: 'Khlong Toei',
  postcodeEn: '10110',
  addressCert: 'เลขที่ 102 ถนน ณ ระนอง',
  provinceCert: 'กรุงเทพมหานคร',
  districtCert: 'คลองเตย',
  subdistrictCert: 'คลองเตย',
  postcodeCert: '10110',
  consent: 'หนังสือยินยอมให้ใช้ข้อมูล.pdf',
  proxyDoc: 'หนังสือมอบอำนาจ.pdf',
  authority: 'นายสุรช ล่ำซำ ลงลายมือชื่อและประทับตราสำคัญของบริษัท',
  password: 'Dft@2569',
  confirm: 'Dft@2569',
};

const individualSample: Record<string, string> = {
  identity: 'บัตรประจำตัวประชาชน',
  prefix: 'นาย',
  name: 'สมชาย',
  middle: '',
  surname: 'ใจดี',
  prefixEn: 'Mr.',
  givenEn: 'Somchai',
  middleEn: '',
  surnameEn: 'Jaidee',
  cardNo: '1101700123456',
  laserCode: 'JC0-1234567-89',
  nationality: 'ไทย',
  birth: '15/03/2535',
  cardIssued: '10/06/2565',
  cardExpiry: '09/06/2575',
  issueProvince: 'กรุงเทพมหานคร',
  issueDistrict: 'คลองเตย',
  phone: '02-348-8700',
  mobile: '0812345678',
  email: 'somchai.jaidee@example.com',
  address: 'เลขที่ 88/12 ซอยสุขุมวิท 42 ถนนสุขุมวิท',
  province: 'กรุงเทพมหานคร',
  district: 'คลองเตย',
  subdistrict: 'คลองเตย',
  postcode: '10110',
  registrantType: 'individual',
  proxy: 'no',
  proxyDoc: '',
  proxySign: '',
  identityDoc: '',
  selfVerify: 'yes',
  username: '1101700123456',
  password: 'Dft@2569',
  confirm: 'Dft@2569',
};

const individualThaiId: DraftSso = { provider: 'thaiid', account: 'นายสมชาย ใจดี' };

const regnoLookupKeys = ['registered', 'name', 'nameEn'] as const;

const corporateDirectors: Director[] = [
  { name: 'สุรช', surname: 'ล่ำซำ', action: 'กรรมการผู้จัดการ ลงลายมือชื่อและประทับตราสำคัญของบริษัท' },
];

const corporateSso: DraftSso[] = [
  { provider: 'thaiid', account: 'นายสุรช ล่ำซำ' },
  { provider: 'google', account: 'support@datamining.co.th' },
  { provider: 'microsoft', account: 'support@datamining.co.th' },
];

const access: Field[] = [
  { key: 'username', label: 'ชื่อผู้ใช้งาน', required: true },
  { key: 'password', label: 'รหัสผ่าน', required: true, inputType: 'password', placeholder: 'ระบุ' },
  { key: 'confirm', label: 'ยืนยันรหัสผ่าน', required: true, inputType: 'password', placeholder: 'ระบุ' },
];

const passwordRuleOrder: PasswordRuleId[] = ['length', 'upper', 'lower', 'digit', 'special'];

const passwordRuleCopy: Record<PasswordRuleId, RegisterCopyKey> = {
  length: 'passRuleLength',
  upper: 'passRuleUpper',
  lower: 'passRuleLower',
  digit: 'passRuleDigit',
  special: 'passRuleSpecial',
};

const proxyFields: Field[] = [
  { key: 'proxyName', label: 'ผู้รับมอบอำนาจ', required: true, placeholder: 'นายสมชาย ใจดี' },
  { key: 'proxyStart', label: 'วันที่เริ่มต้นกระทำการแทน', kind: 'date', required: true, placeholder: '15/10/2569' },
  { key: 'proxyPowers', label: 'อำนาจกระทำการแทน', required: true },
  { key: 'proxySign', label: 'ลายเซ็นผู้รับมอบอำนาจ', required: true },
  { key: 'proxyKind', label: 'ประเภทการมอบอำนาจ', required: true },
  { key: 'proxySeal', label: 'ประเภทการแสดงตราประทับบริษัทและลายเซ็น', required: true },
];

const proxyDirectory: Record<string, string> = {
  '1103700123458': 'นายสมชาย ใจดี',
  AB1234567: 'นางสาวมาลี ศรีสุข',
};

const proxyFormDownloads = [
  { name: 'เอกสารยินยอมใช้ข้อมูล', href: 'assets/register/consent.pdf', file: 'เอกสารยินยอมใช้ข้อมูล.pdf' },
  { name: 'เอกสารยินยอมใช้ข้อมูล (กรณีเป็นผู้รับมอบอำนาจ)', href: 'assets/register/consent-proxy.pdf', file: 'เอกสารยินยอมใช้ข้อมูล (กรณีเป็นผู้รับมอบอำนาจ).pdf' },
] as const;

@Component({
  selector: 'app-register-step',
  imports: [TopHeader, Tabs, InputField, DftButton, DataTable, DftModal, AddressSelect, CountryField, EmailField, PhoneField, IdNumberField, OtpField, ThaiDateField, FileField, PrefixField, StatusTag],
  templateUrl: './register-step-page.html',
  styleUrl: './register-step-page.css',
})
export class RegisterStepPage implements OnInit, OnDestroy {
  private readonly locale = inject(Locale);
  protected readonly englishPrefixes = englishPrefixOptions;
  protected readonly nationalityOptions = nationalityOptions;
  protected readonly proxyFormDownloads = proxyFormDownloads;
  protected kind: Kind = 'corporate';
  protected step = 1;
  protected readonly tried = signal(false);
  protected readonly addingDirector = signal(false);
  protected readonly directorTab = signal(0);
  protected readonly directors = signal<Director[]>([]);
  protected readonly directorDraft = signal<Director[]>([emptyDirector()]);
  protected readonly dropOver = signal(false);
  protected readonly importName = signal('');
  protected readonly importPreview = signal('');
  protected readonly importKind = signal<'image' | 'pdf' | ''>('');
  protected readonly importRows = signal<Director[]>([]);
  protected readonly importNote = signal('');
  private directorTried = false;
  protected readonly otp = signal('256901');
  protected readonly otpAlert = signal(false);
  protected readonly otpEntry = signal(false);
  protected readonly otpTried = signal(false);
  protected readonly otpDone = signal(false);
  protected readonly otpLeft = signal(15 * 60);
  protected readonly otpResent = signal(false);
  private readonly sampleOtp = '256901';
  private otpClock?: ReturnType<typeof setInterval>;
  private otpResentTimer?: ReturnType<typeof setTimeout>;
  protected readonly checkingRegno = signal(false);
  protected readonly regnoCheck = signal<'idle' | 'success' | 'error'>('idle');
  protected readonly checkingProxy = signal(false);
  protected readonly proxyCheck = signal<'idle' | 'success' | 'error'>('idle');
  protected readonly proxySample = signal(false);
  protected readonly proxyPowerOptions = [
    { key: 'file', label: 'ยื่นคำขอและเอกสารประกอบคำขอ' },
    { key: 'edit', label: 'เปลี่ยนแปลง/แก้ไขข้อความหรือเอกสารตามคำขอ' },
    { key: 'contact', label: 'ให้ข้อมูลเพิ่มเติมและติดต่อประสานงานกับเจ้าหน้าที่กองปกป้องและตอบโต้ทางการค้า กรมการค้าต่างประเทศ' },
    { key: 'full', label: 'ดำเนินการใด ๆ แทนผู้มอบอำนาจตลอดกระบวนการยื่นคำขอและกระบวนการโต้แย้งระหว่างเสร็จสิ้น' },
    { key: 'other', label: 'อื่น ๆ' },
  ];
  private regnoTimer?: ReturnType<typeof setTimeout>;
  private proxyTimer?: ReturnType<typeof setTimeout>;
  private importUrl = '';
  private readonly touched = signal<Readonly<Record<string, boolean>>>({});
  /** Bumps when access credentials change so checklist / button state refresh. */
  protected readonly accessTick = signal(0);
  protected failed = false;
  protected readToEnd = false;
  private sub?: Subscription;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    protected readonly draft: RegisterDraft,
    private readonly places: ThaiAddress,
    private readonly accounts: Accounts,
  ) {}

  ngOnInit(): void {
    this.sub = this.route.paramMap.subscribe((params) => {
      const kind = params.get('kind');
      const step = Number(params.get('step'));
      if (kind !== 'corporate' && kind !== 'individual' && kind !== 'association') {
        void this.router.navigate(['/register', 'individual', 1]);
        return;
      }
      if (step === 1) {
        void this.router.navigate(['/register', kind, 2]);
        return;
      }
      if (step < 1 || step > 4) {
        void this.router.navigate(['/register', kind, 2]);
        return;
      }
      this.kind = kind;
      this.step = step;
      this.readToEnd = !!this.draft.accepted[kind];
      if (!this.draft.accepted[kind]) this.agreeChecked.set(false);
      this.tried.set(false);
      queueMicrotask(() => this.openConsentGate());
      this.touched.set({});
      this.failed = false;
      this.addingDirector.set(false);
      if (kind === 'corporate') {
        for (const [key, sample] of Object.entries(corporateSample)) {
          if ((regnoLookupKeys as readonly string[]).includes(key)) continue;
          if (!this.draft.values[key]) this.draft.values[key] = sample;
        }
        if (this.draft.regnoVerified && this.draft.values['name']) {
          this.regnoCheck.set('success');
        } else if (!this.foreign) {
          this.regnoCheck.set('idle');
          this.clearRegnoLookup();
        }
      }
      if (kind === 'corporate') {
        if (!this.draft.values['password']) this.draft.values['password'] = corporateSample['password'];
        if (!this.draft.values['confirm']) this.draft.values['confirm'] = corporateSample['confirm'];
      }
      if (kind === 'individual') {
        for (const [key, sample] of Object.entries(individualSample)) {
          this.draft.values[key] = sample;
        }
        void this.places.load();
      }
      if (kind === 'corporate' && !this.draft.directorsReady) {
        if (this.draft.directors.length === 0) this.draft.directors = corporateDirectors.map((row) => ({ ...row }));
        this.draft.directorsReady = true;
      }
      this.directors.set(kind === 'corporate' ? this.draft.directors.map((row) => ({ ...row })) : []);
      if ((kind === 'corporate' || kind === 'association') && !this.draft.values['country']) {
        this.draft.values['country'] = 'ประเทศไทย';
      }
      if (kind === 'association' && !this.draft.values['proxy']) this.draft.values['proxy'] = 'no';
      if ((kind === 'corporate' || kind === 'association') && !this.draft.values['certSame']) {
        this.draft.values['certSame'] = 'yes';
        this.copyCertAddress();
      }
      if (step >= 3) this.assignUsername();
      if (step === 4 && !this.mailboxVerified && !this.otpDone() && !this.otpAlert()) this.ensureOtpClock();
      // From login (unverified email): open OTP page directly, skip agreement gate.
      if (step === 3 && this.route.snapshot.queryParamMap.get('verifyEmail') === '1') {
        const email = this.route.snapshot.queryParamMap.get('email')?.trim();
        if (email) this.draft.values['email'] = email;
        this.draft.accepted[kind] = true;
        this.readToEnd = true;
        this.agreeChecked.set(false);
        this.otpAlert.set(false);
        this.otpEntry.set(true);
        this.otpTried.set(false);
        this.ensureOtpClock();
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.clearImport();
    clearTimeout(this.regnoTimer);
    clearTimeout(this.proxyTimer);
    clearInterval(this.otpClock);
    clearTimeout(this.otpResentTimer);
    this.termsObserver?.disconnect();
    this.lockPageScroll(false);
  }

  protected get title(): string {
    return titles[this.kind];
  }

  @ViewChild('terms') private terms?: ElementRef<HTMLElement>;

  protected readonly agreeChecked = signal(false);
  private readonly zone = inject(NgZone);
  private readonly cd = inject(ChangeDetectorRef);
  private termsObserver?: ResizeObserver;
  private readonly remeasureTerms = effect(() => {
    this.locale.lang();
    queueMicrotask(() => {
      const box = this.terms?.nativeElement;
      if (box && this.showAgreementPopup) this.markTermsRead(box);
    });
  });

  protected get accepted(): boolean {
    return !!this.draft.accepted[this.kind];
  }

  protected get showAgreementPopup(): boolean {
    return !this.registered() && this.step >= 2 && this.step < 4 && !this.accepted;
  }

  protected get canAccept(): boolean {
    return this.readToEnd || this.accepted;
  }

  protected accept(checked: boolean): void {
    if (!this.readToEnd) {
      this.agreeChecked.set(false);
      return;
    }
    this.agreeChecked.set(checked);
  }

  protected consentYes(): void {
    if (!this.readToEnd || !this.agreeChecked()) return;
    this.draft.accepted[this.kind] = true;
    this.readToEnd = true;
    this.draft.read[this.kind] = true;
    this.agreeChecked.set(false);
    this.termsObserver?.disconnect();
    this.lockPageScroll(false);
  }

  protected consentNo(): void {
    this.agreeChecked.set(false);
    this.draft.accepted[this.kind] = false;
    this.draft.read[this.kind] = false;
    this.readToEnd = false;
    this.termsObserver?.disconnect();
    this.lockPageScroll(false);
    void this.router.navigate(['/login']);
  }

  protected onAgreeOverlayScroll(event: WheelEvent | TouchEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('.agree-popup__terms')) return;
    event.preventDefault();
  }

  private lockPageScroll(locked: boolean): void {
    const on = !!locked && this.showAgreementPopup;
    document.body.classList.toggle('agree-popup-open', on);
    document.documentElement.classList.toggle('agree-popup-open', on);
    document.body.style.overflow = on ? 'hidden' : '';
    document.documentElement.style.overflow = on ? 'hidden' : '';
  }

  protected onTermsScroll(box: HTMLElement): void {
    this.markTermsRead(box);
  }

  private openConsentGate(attempt = 0): void {
    this.lockPageScroll(this.showAgreementPopup);
    if (!this.showAgreementPopup) {
      this.termsObserver?.disconnect();
      return;
    }
    const box = this.terms?.nativeElement;
    if (!box) {
      if (attempt < 10) requestAnimationFrame(() => this.openConsentGate(attempt + 1));
      return;
    }
    box.scrollTop = 0;
    this.readToEnd = false;
    this.agreeChecked.set(false);
    this.watchTermsBox(box);
    requestAnimationFrame(() => {
      const el = this.terms?.nativeElement;
      if (!el || !this.showAgreementPopup) return;
      this.markTermsRead(el);
    });
  }

  private watchTermsBox(box: HTMLElement): void {
    this.termsObserver?.disconnect();
    this.termsObserver = new ResizeObserver(() => {
      this.zone.run(() => {
        const el = this.terms?.nativeElement;
        if (el) this.markTermsRead(el);
      });
    });
    this.termsObserver.observe(box);
  }

  /** Checkbox stays locked until the terms box is scrolled to the end (re-locks if content grows). */
  private markTermsRead(box: HTMLElement): void {
    if (!this.showAgreementPopup) return;
    const overflow = box.scrollHeight > box.clientHeight + 2;
    const atEnd = !overflow || box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    if (this.readToEnd === atEnd) return;
    this.readToEnd = atEnd;
    if (!atEnd) this.agreeChecked.set(false);
    this.cd.markForCheck();
  }

  protected get fields(): Field[] {
    if (this.step === 2) {
      const hideCert = this.kind === 'association' && this.value('certSame') !== 'no';
      let base = hideCert
        ? details[this.kind].filter((field) => !Object.values(certFromThai).includes(field.key))
        : details[this.kind];
      if (this.kind === 'individual') {
        const idOnly = ['laserCode', 'nationality', 'birth', 'issueProvince', 'issueDistrict', 'phone'];
        const passportOnly = ['country'];
        if (this.value('identity') === 'หนังสือเดินทาง') {
          base = base.filter((field) => !idOnly.includes(field.key));
        } else {
          base = base.filter((field) => !passportOnly.includes(field.key));
        }
      }
      return base;
    }
    if (this.step === 3) return access;
    return [];
  }

  protected t(key: Parameters<typeof registerCopy>[1]): string {
    return registerCopy(this.locale.lang(), key);
  }

  protected get agreement(): string {
    return this.locale.lang() === 'en' ? agreementTextEn : agreementText;
  }

  protected get nextLabel(): string {
    if (this.step === 3) return this.t('confirmRegister');
    return this.t('next');
  }

  protected get proceedState(): 'default' | 'disabled' {
    if (this.showAgreementPopup) return 'disabled';
    if (this.step === 3 && !this.accessReady) return 'disabled';
    if (this.step === 3 && this.fields.some((field) => !this.fieldOk(field.key))) return 'disabled';
    // สมัครใช้แค่ OTP อีเมล — ยืนยันตัวตน (ThaiID / เอกสาร) ไปทำตอนกดยื่นหรือที่ Profile
    return 'default';
  }

  protected get accessReady(): boolean {
    return this.fieldOk('username') && this.fieldOk('password') && this.fieldOk('confirm');
  }

  protected get passwordChecklist(): { id: PasswordRuleId; label: string; tone: 'idle' | 'fail' | 'pass' }[] {
    const password = this.value('password');
    const checks = passwordRuleChecks(password);
    const idle = password.length === 0;
    return passwordRuleOrder.map((id) => ({
      id,
      label: this.t(passwordRuleCopy[id]),
      tone: idle ? 'idle' : checks[id] ? 'pass' : 'fail',
    }));
  }

  protected get passwordPassedCount(): number {
    return this.passwordChecklist.filter((item) => item.tone === 'pass').length;
  }

  protected accessPasswordState(): InputState {
    const password = this.value('password');
    if (!password) return this.stateOf(this.fieldBy('password'));
    if (passwordOk(password)) return 'success';
    if (this.tried() || this.touched()['password']) return 'error';
    return 'default';
  }

  protected accessConfirmState(): InputState {
    const confirm = this.value('confirm');
    if (!confirm) return this.stateOf(this.fieldBy('confirm'));
    if (confirm === this.value('password') && passwordOk(this.value('password'))) return 'success';
    if (confirm !== this.value('password')) return 'error';
    if (this.tried() || this.touched()['confirm']) return 'error';
    return 'default';
  }

  protected accessConfirmHelper(): string {
    const confirm = this.value('confirm');
    if (!confirm) return '';
    if (confirm === this.value('password')) return this.t('passMatch');
    return this.t('passMismatch');
  }

  protected get usesThaiIdVerify(): boolean {
    return false;
  }

  protected get usesDocSelfVerify(): boolean {
    return false;
  }

  protected get identityVerified(): boolean {
    return true;
  }

  protected get addressPartTitle(): string {
    return this.value('identity') === 'หนังสือเดินทาง' ? '2. ที่อยู่ตามหนังสือเดินทาง' : '2. ที่อยู่ตามบัตรประจำตัวประชาชน';
  }

  protected get registrantType(): string {
    return this.value('registrantType');
  }

  protected get hasProxy(): boolean {
    return this.value('proxy') === 'yes';
  }

  protected get certLabel(): string {
    return this.registrantType === 'association' ? 'หนังสือรับรองสมาคมการค้า' : 'หนังสือรับรองนิติบุคคล';
  }

  protected get identityCopyLabel(): string {
    return this.value('identity') === 'หนังสือเดินทาง'
      ? 'สำเนาหนังสือเดินทาง'
      : 'สำเนาบัตรประชาชนหรือหนังสือเดินทาง';
  }

  protected get section3DocKeys(): string[] {
    const keys: string[] = [];
    if (this.hasProxy) keys.push('proxyDoc', 'proxySign');
    if (this.registrantType === 'corporate') keys.push('cert', 'consent');
    else if (this.registrantType === 'individual') keys.push('consent', 'identityDoc');
    else if (this.registrantType === 'association') keys.push('cert', 'signature', 'consent');
    return keys;
  }

  protected get section3AttachTotal(): number {
    return this.section3DocKeys.length;
  }

  protected get section3AttachedCount(): number {
    return this.section3DocKeys.filter((key) => !!this.value(key)).length;
  }

  protected get section3AcceptNote(): string {
    if (this.hasProxy) return 'รองรับไฟล์ PNG, JPG, JPEG, PDF, DOC และ DOCX';
    if (this.registrantType === 'association') return 'รองรับไฟล์ PNG, JPG, JPEG และ PDF';
    return 'รองรับไฟล์ PNG, JPG, JPEG และ PDF';
  }

  protected get isCorporateForm(): boolean {
    return this.step === 2 && this.kind === 'corporate';
  }

  protected get isIndividualForm(): boolean {
    return this.step === 2 && this.kind === 'individual';
  }

  protected get isAssociationForm(): boolean {
    return this.step === 2 && this.kind === 'association';
  }

  protected get isAccessForm(): boolean {
    return this.step === 3;
  }

  /** Full-page OTP verification (replaces OTP modal overlay). */
  protected get showOtpPage(): boolean {
    if (this.step === 3 && this.otpEntry()) return true;
    if (this.step === 4 && !this.registered() && this.kind !== 'individual') return true;
    return false;
  }

  protected get showFormChrome(): boolean {
    return this.step > 1 && this.step < 4;
  }

  protected get showRegisterStepper(): boolean {
    return this.step >= 2;
  }

  /** Visual stepper index 1–3; 4 = all complete. Agreement (page step 1) is excluded. */
  protected get registerFlowCurrent(): number {
    if (this.registered()) return 4;
    if (this.step >= 4) return 3;
    if (this.step === 3) return 2;
    if (this.step === 2) return 1;
    return 0;
  }

  protected get registerFlowItems(): { title: string; detail: string }[] {
    return registerFlowSteps(this.locale.lang());
  }

  protected registered(): boolean {
    return this.step === 4 && (this.mailboxVerified || this.otpDone());
  }

  protected get mailboxVerified(): boolean {
    const email = this.value('email').trim().toLowerCase();
    if (!email) return false;
    return (['google', 'microsoft'] as const).some((provider) => this.ssoAccount(provider).trim().toLowerCase() === email);
  }

  protected otpFieldState(): InputState {
    if (this.otpTried() && this.otpLeft() === 0) return 'error';
    if (!this.otpTried() || this.otp().trim() === this.sampleOtp) return 'default';
    return 'error';
  }

  protected otpFieldHelper(): string {
    if (this.otpTried() && this.otpLeft() === 0) return 'รหัสหมดอายุแล้ว กดส่งใหม่';
    if (this.otpFieldState() === 'error') return 'รหัส OTP ไม่ถูกต้อง';
    return '';
  }

  protected otpClockLabel(): string {
    const left = this.otpLeft();
    const minute = Math.floor(left / 60);
    const second = left % 60;
    return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
  }

  protected fieldBy(key: string): Field {
    return this.fields.find((field) => field.key === key) ?? { key, label: key, required: true };
  }

  protected value(key: string): string {
    return this.draft.values[key] ?? '';
  }

  protected setValue(key: string, value: string): void {
    if (key === 'username') return;
    if (this.kind === 'corporate' && !this.foreign && (regnoLookupKeys as readonly string[]).includes(key)) return;
    if (key === 'country' && this.kind === 'corporate' && (this.draft.values['country'] ?? '') !== value) {
      this.regnoCheck.set('idle');
      this.draft.regnoVerified = false;
      for (const lookup of regnoLookupKeys) this.draft.values[lookup] = '';
      this.draft.values['regno'] = '';
    }
    if (key === 'regno' && !this.foreign && (this.draft.values['regno'] ?? '') !== value) {
      this.regnoCheck.set('idle');
      this.draft.regnoVerified = false;
      this.clearRegnoLookup();
    }
    const previousIdentity = this.draft.values['identity'];
    const previousType = this.draft.values['registrantType'];
    this.draft.values[key] = value;
    if (key === 'password' || key === 'confirm') this.accessTick.update((n) => n + 1);
    if (key === 'identity' && previousIdentity !== value) this.onIdentityChange(value);
    if (key === 'registrantType' && previousType !== value) this.onRegistrantTypeChange();
    if (key === 'proxy' && value !== 'yes') this.clearProxyFields();
    if (key === 'regno' && this.step >= 3) this.assignUsername();
    const certKey = certFromThai[key];
    if (certKey && this.kind === 'association' && this.value('certSame') !== 'no') this.draft.values[certKey] = value;
  }

  private onRegistrantTypeChange(): void {
    for (const key of ['cert', 'consent', 'identityDoc', 'signature']) this.draft.values[key] = '';
  }

  private clearProxyFields(): void {
    for (const key of ['proxyDoc', 'proxySign']) this.draft.values[key] = '';
  }

  private onIdentityChange(value: string): void {
    this.draft.values['cardNo'] = '';
    this.draft.values['cardIssued'] = '';
    this.draft.values['cardExpiry'] = '';
    if (value === 'หนังสือเดินทาง') {
      this.draft.sso = this.draft.sso.filter((row) => row.provider !== 'thaiid');
      for (const key of ['laserCode', 'nationality', 'birth', 'issueProvince', 'issueDistrict', 'phone']) {
        this.draft.values[key] = '';
      }
      if (!this.draft.values['identityDoc']) this.draft.values['identityDoc'] = '';
      if (!this.draft.values['selfVerify']) this.draft.values['selfVerify'] = '';
      return;
    }
    this.draft.values['country'] = '';
    this.draft.values['identityDoc'] = '';
    this.draft.values['selfVerify'] = '';
  }

  private seedIndividualVerify(): void {
    if (this.value('identity') === 'หนังสือเดินทาง') {
      this.draft.sso = this.draft.sso.filter((row) => row.provider !== 'thaiid');
      return;
    }
    if (this.ssoAccount('thaiid')) return;
    this.draft.sso = [...this.draft.sso.filter((row) => row.provider !== 'thaiid'), { ...individualThaiId }];
  }

  protected setCertSame(value: 'yes' | 'no'): void {
    this.setValue('certSame', value);
    if (value === 'yes') this.copyCertAddress();
  }

  private copyCertAddress(): void {
    for (const [thai, cert] of Object.entries(certFromThai)) this.draft.values[cert] = this.value(thai);
  }

  protected usernameState(): InputState {
    if (this.value('username')) return 'readonly';
    return this.stateOf(this.fieldBy('username'));
  }

  protected ssoAccount(provider: DraftSsoProvider): string {
    return this.draft.sso.find((row) => row.provider === provider)?.account ?? '';
  }

  protected linkSso(provider: DraftSsoProvider): void {
    if (this.kind === 'individual') {
      if (provider !== 'thaiid' || !this.usesThaiIdVerify) return;
      if (this.ssoAccount('thaiid')) {
        this.draft.sso = this.draft.sso.filter((row) => row.provider !== 'thaiid');
        return;
      }
      const account = this.grantorName() || individualThaiId.account;
      this.draft.sso = [...this.draft.sso.filter((row) => row.provider !== 'thaiid'), { provider: 'thaiid', account }];
      return;
    }
    if (this.kind !== 'corporate') return;
    if (this.ssoAccount(provider)) {
      this.draft.sso = this.draft.sso.filter((row) => row.provider !== provider);
      return;
    }
    const sample = corporateSso.find((row) => row.provider === provider);
    if (!sample) return;
    this.draft.sso = [...this.draft.sso, { ...sample }];
  }

  protected setSelfVerify(checked: boolean): void {
    this.setValue('selfVerify', checked ? 'yes' : '');
    this.touch('selfVerify');
  }

  private assignUsername(): void {
    const regno = (this.draft.values['regno'] ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
    if (regno) {
      this.draft.values['username'] = regno;
      return;
    }
    if (this.value('identity') === 'หนังสือเดินทาง') {
      const passport = (this.draft.values['cardNo'] ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
      if (passport.length >= 5) {
        this.draft.values['username'] = passport;
        return;
      }
    } else {
      const cardNo = (this.draft.values['cardNo'] ?? '').replace(/\D/g, '').slice(0, 13);
      if (cardNo.length === 13) {
        this.draft.values['username'] = cardNo;
        return;
      }
    }
    if (usernameOk(this.draft.values['username'] ?? '')) return;
    const digits = new Uint32Array(2);
    crypto.getRandomValues(digits);
    this.draft.values['username'] = `${digits[0]}${digits[1]}`.replace(/\D/g, '').padStart(13, '0').slice(0, 13);
  }

  /** นิติบุคคลต่างประเทศ: ไม่ตรวจกับกรมพัฒนาธุรกิจการค้า กรอกเองตามหนังสือรับรองประเทศต้นทาง */
  protected get foreign(): boolean {
    return this.value('country') === 'ต่างประเทศ';
  }

  protected regnoState(): InputState {
    if (this.checkingRegno()) return 'loading';
    if (this.regnoCheck() === 'success') return 'success';
    if (this.regnoCheck() === 'error') return 'error';
    return this.stateOf(this.fieldBy('regno'));
  }

  protected regnoHelper(): string {
    if (this.checkingRegno()) return 'กำลังตรวจสอบข้อมูล';
    if (this.regnoCheck() === 'success') return 'ตรวจสอบข้อมูลแล้ว';
    if (this.regnoCheck() === 'error') return this.value('regno').trim() ? 'เลขทะเบียนไม่ถูกต้อง' : 'โปรดกรอกข้อมูลให้ครบถ้วน';
    return this.message('regno');
  }

  protected setProxy(value: 'yes' | 'no'): void {
    this.setValue('proxy', value);
    this.touch('proxy');
  }

  protected downloadProxyForm(doc: (typeof proxyFormDownloads)[number]): void {
    const link = document.createElement('a');
    link.href = doc.href;
    link.download = doc.file;
    link.rel = 'noopener';
    link.click();
  }

  protected grantorName(): string {
    return [this.value('prefix'), this.value('name'), this.value('middle'), this.value('surname')].filter((part) => part && part !== 'เลือก').join(' ');
  }

  protected setProxyQuery(value: string): void {
    this.proxyCheck.set('idle');
    this.setValue('proxyQuery', value);
  }

  protected proxyQueryState(): InputState {
    if (this.checkingProxy()) return 'loading';
    if (this.proxyCheck() === 'success') return 'success';
    if (this.proxyCheck() === 'error') return 'error';
    return 'default';
  }

  protected proxyQueryHelper(): string {
    if (this.checkingProxy()) return 'กำลังค้นหา';
    if (this.proxyCheck() === 'success') return 'พบข้อมูลผู้รับมอบอำนาจ';
    if (this.proxyCheck() === 'error') return this.value('proxyQuery').trim() ? 'ไม่พบข้อมูลผู้รับมอบอำนาจ' : 'โปรดกรอกเลขที่ต้องการค้นหา';
    return '';
  }

  protected searchProxy(): void {
    const query = this.value('proxyQuery').trim();
    this.touch('proxyQuery');
    if (!query) {
      this.checkingProxy.set(false);
      this.proxyCheck.set('error');
      return;
    }
    this.proxyCheck.set('idle');
    this.checkingProxy.set(true);
    clearTimeout(this.proxyTimer);
    this.proxyTimer = setTimeout(() => {
      const current = this.value('proxyQuery').trim();
      const found = proxyDirectory[current] ?? proxyDirectory[current.toUpperCase()];
      this.checkingProxy.set(false);
      this.proxyCheck.set(found ? 'success' : 'error');
      if (found) this.setValue('proxyName', found);
    }, 600);
  }

  protected proxyPowerOn(key: string): boolean {
    return this.value('proxyPowers').split('|').includes(key);
  }

  protected toggleProxyPower(key: string, checked: boolean): void {
    const current = new Set(this.value('proxyPowers').split('|').filter(Boolean));
    if (checked) current.add(key);
    else current.delete(key);
    this.setValue('proxyPowers', [...current].join('|'));
    this.touch('proxyPowers');
  }

  protected showProxySample(): void {
    this.proxySample.set(true);
  }

  protected proxySampleText(): string {
    switch (this.value('proxySeal')) {
      case 'seal':
        return 'หนังสือนำส่งจะแสดงตราประทับบริษัท';
      case 'sign':
        return 'หนังสือนำส่งจะแสดงลายเซ็นผู้รับมอบอำนาจ';
      case 'both':
        return 'หนังสือนำส่งจะแสดงตราประทับบริษัทและลายเซ็นผู้รับมอบอำนาจ';
      case 'none':
        return 'ต้องแนบหนังสือนำส่งเองทุกครั้งที่ยื่นคำขอ';
      default:
        return 'โปรดเลือกประเภทการแสดงตราประทับและลายเซ็นก่อนดูตัวอย่าง';
    }
  }

  protected checkRegno(): void {
    this.touch('regno');
    const value = this.value('regno').trim();
    if (!value) {
      this.checkingRegno.set(false);
      this.regnoCheck.set('error');
      this.draft.regnoVerified = false;
      this.clearRegnoLookup();
      return;
    }
    this.regnoCheck.set('idle');
    this.checkingRegno.set(true);
    clearTimeout(this.regnoTimer);
    this.regnoTimer = setTimeout(() => {
      const current = this.value('regno').trim();
      const ok = this.value('country') === 'ต่างประเทศ' ? current.length >= 3 : thaiIdOk(current);
      this.checkingRegno.set(false);
      if (!current) {
        this.regnoCheck.set('idle');
        this.draft.regnoVerified = false;
        this.clearRegnoLookup();
        return;
      }
      this.regnoCheck.set(ok ? 'success' : 'error');
      this.draft.regnoVerified = ok;
      if (ok) this.applyRegnoLookup();
      else this.clearRegnoLookup();
    }, 1200);
  }

  protected regnoFieldState(key: string): InputState {
    if (this.stateOf(this.fieldBy(key)) === 'error') return 'error';
    return 'readonly';
  }

  private applyRegnoLookup(): void {
    for (const key of regnoLookupKeys) this.draft.values[key] = corporateSample[key];
  }

  private clearRegnoLookup(): void {
    for (const key of regnoLookupKeys) this.draft.values[key] = '';
  }

  protected invalid(key: string): boolean {
    return this.stateOf(this.fieldBy(key)) === 'error';
  }

  protected touch(key: string): void {
    this.touched.update((current) => ({ ...current, [key]: true }));
  }

  protected directorRows(): string[][] {
    return this.directors().map((item, index) => [String(index + 1), item.name, item.surname]);
  }

  protected importTable(): string[][] {
    return this.importRows().map((item, index) => [String(index + 1), item.name, item.surname, item.action]);
  }

  protected openDirector(): void {
    this.directorTried = false;
    this.directorTab.set(0);
    this.directorDraft.set([emptyDirector()]);
    this.clearImport();
    this.addingDirector.set(true);
  }

  protected closeDirector(event: Event): void {
    if ((event.target as HTMLElement).closest('.director')) return;
    this.addingDirector.set(false);
  }

  protected addDirectorRow(): void {
    this.directorDraft.update((rows) => [...rows, emptyDirector()]);
  }

  protected setDirectorCell(index: number, key: keyof Director, value: string): void {
    this.directorDraft.update((rows) => rows.map((row, item) => item === index ? { ...row, [key]: value } : row));
  }

  protected saveDirector(): void {
    this.directorTried = true;
    const source = this.directorTab() === 1 ? this.importRows() : this.directorDraft().filter((row) => !this.directorBlank(row));
    if (!source.length || source.some((row) => !this.directorReady(row))) return;
    const next = source.map((row) => ({ name: row.name.trim(), surname: row.surname.trim(), action: row.action.trim() }));
    this.directors.update((current) => [...current, ...next]);
    this.draft.directors = this.directors().map((row) => ({ ...row }));
    this.addingDirector.set(false);
  }

  protected directorState(index: number, key: keyof Director): 'default' | 'error' {
    const row = this.directorDraft()[index];
    if (!this.directorTried || !row) return 'default';
    const filled = this.directorDraft().some((item) => !this.directorBlank(item));
    if (this.directorBlank(row) && (filled || index !== 0)) return 'default';
    const value = row[key];
    if (key === 'action') return value.trim() ? 'default' : 'error';
    return personNameOk(value) ? 'default' : 'error';
  }

  protected directorMessage(index: number, key: keyof Director): string {
    if (this.directorState(index, key) !== 'error') return '';
    const value = this.directorDraft()[index][key];
    return key === 'action' ? 'โปรดกรอกข้อมูลให้ครบถ้วน' : fieldMessage(key, value);
  }

  protected allowDrop(event: DragEvent): void {
    event.preventDefault();
    this.dropOver.set(true);
  }

  protected importDropped(event: DragEvent): void {
    event.preventDefault();
    this.dropOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) void this.readImport(file);
  }

  protected importPicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) void this.readImport(file);
  }

  private directorBlank(row: Director): boolean {
    return !row.name.trim() && !row.surname.trim() && !row.action.trim();
  }

  private directorReady(row: Director): boolean {
    return personNameOk(row.name) && personNameOk(row.surname) && row.action.trim().length > 0;
  }

  private clearImport(): void {
    if (this.importUrl) URL.revokeObjectURL(this.importUrl);
    this.importUrl = '';
    this.importName.set('');
    this.importPreview.set('');
    this.importKind.set('');
    this.importRows.set([]);
    this.importNote.set('');
    this.dropOver.set(false);
  }

  private async readImport(file: File): Promise<void> {
    this.clearImport();
    this.importName.set(file.name);
    if (/\.(png|jpe?g)$/i.test(file.name) || file.type.startsWith('image/') || /\.pdf$/i.test(file.name)) {
      this.importUrl = URL.createObjectURL(file);
      this.importPreview.set(this.importUrl);
      this.importKind.set(file.type.startsWith('image/') || /\.(png|jpe?g)$/i.test(file.name) ? 'image' : 'pdf');
      this.importNote.set('ไฟล์นี้แสดงเป็นตัวอย่าง รายการกรรมการใช้ไฟล์ CSV');
      return;
    }
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const cells = lines.map((line) => line.split(/,|\t/).map((cell) => cell.trim().replace(/^"|"$/g, '')));
    const start = cells[0] && /ชื่อ/.test(cells[0][0] ?? '') ? 1 : 0;
    const rows = cells.slice(start).map((cell) => ({ name: cell[0] ?? '', surname: cell[1] ?? '', action: cell[2] ?? '' })).filter((row) => !this.directorBlank(row));
    this.importRows.set(rows);
    this.importNote.set(rows.length ? '' : 'ไม่พบรายการในไฟล์ ใช้รูปแบบ ชื่อ, นามสกุล, กระทำ');
  }

  protected message(key: string): string {
    if (this.stateOf(this.fieldBy(key)) !== 'error') return '';
    return fieldMessage(key, this.value(key), this.value('password'));
  }

  protected stateOf(field: Field): 'default' | 'error' {
    if (!this.tried() && !this.touched()[field.key]) return 'default';
    return this.fieldOk(field.key) ? 'default' : 'error';
  }

  private fieldOk(key: string): boolean {
    const value = this.value(key).trim();
    if (this.kind === 'individual' && this.step === 2) {
      const type = this.registrantType;
      if (key === 'registrantType') return type === 'corporate' || type === 'individual' || type === 'association';
      if (key === 'proxy') return value === 'yes' || value === 'no';
      if (key === 'cert') {
        if (type !== 'corporate' && type !== 'association') return true;
        return fileOk(value, true);
      }
      if (key === 'consent') {
        if (!type) return true;
        return fileOk(value, false);
      }
      if (key === 'identityDoc') {
        if (type !== 'individual') return true;
        return fileOk(value, false);
      }
      if (key === 'signature') {
        if (type !== 'association') return true;
        return fileOk(value, false);
      }
      if (key === 'proxyDoc' || key === 'proxySign') {
        if (!this.hasProxy) return true;
      }
    }
    if (key === 'signature') return !value || fileOk(value, false);
    const field = this.fields.find((item) => item.key === key);
    if (field && !field.required && !value) return true;
    if (!value && key !== 'province' && key !== 'district' && key !== 'subdistrict' && key !== 'postcode') return false;
    switch (key) {
      case 'email':
        return emailOk(value);
      case 'phone':
        return phoneOk(value);
      case 'mobile':
        return /^0[689]\d{8}$/.test(value.replace(/\D/g, ''));
      case 'cardNo':
        return this.value('identity') === 'หนังสือเดินทาง' ? /^[A-Za-z0-9]{5,20}$/.test(value) : thaiIdOk(value);
      case 'laserCode':
        return /^[A-Za-z]{2}\d-?\d{7}-?\d{2}$/.test(value);
      case 'country':
        if (this.kind === 'individual') return (countryOptions as readonly string[]).includes(value);
        return value.length > 0;
      case 'cardIssued':
        return thaiDateOk(value, 'untilToday');
      case 'cardExpiry':
        return thaiDateOk(value, 'any');
      case 'givenEn':
      case 'surnameEn':
        return latinNameOk(value);
      case 'middle':
        return !value || personNameOk(value);
      case 'middleEn':
        return !value || latinNameOk(value);
      case 'nationality':
        return (nationalityOptions as readonly string[]).includes(value);
      case 'issueProvince':
        if (this.places.provinces().length === 0) return value.length > 0;
        return this.places.provinces().some((item) => item.name.th === value);
      case 'issueDistrict':
        if (this.places.provinces().length === 0) return value.length > 0;
        return this.places.districtOptions(this.value('issueProvince')).some((item) => item.name.th === value);
      case 'regno':
      case 'taxId':
        return this.value('country') === 'ต่างประเทศ' ? value.length >= 3 : thaiIdOk(value);
      case 'registered':
        return thaiDateOk(value, 'untilToday');
      case 'birth':
        return thaiDateOk(value, 'untilToday');
      case 'cert':
      case 'consent':
        return fileOk(value, true);
      case 'proxyStart':
        return thaiDateOk(value, 'any');
      case 'proxyName':
        return personNameOk(value);
      case 'proxyPowers':
        return value.split('|').some((item) => this.proxyPowerOptions.some((option) => option.key === item));
      case 'proxyDoc':
        return /\.(pdf|png|jpe?g|docx?)$/i.test(value);
      case 'identityDoc':
        return fileOk(value, true);
      case 'selfVerify':
        return value === 'yes';
      case 'proxySign':
        return /\.(png|jpe?g)$/i.test(value);
      case 'proxyKind':
        return value === 'act' || value === 'sub';
      case 'proxySeal':
        return value === 'seal' || value === 'sign' || value === 'both' || value === 'none';
      case 'prefix':
        return prefixOk(value);
      case 'prefixEn':
        return englishPrefixOptions.includes(value);
      case 'name':
        if (this.kind === 'corporate' && this.foreign && !value) return true;
        return personNameOk(value);
      case 'nameEn':
      case 'surname':
        return personNameOk(value);
      case 'address':
      case 'addressEn':
      case 'addressCert':
      case 'place':
        return textOk(value, 5);
      case 'provinceEn':
      case 'districtEn':
      case 'subdistrictEn':
      case 'postcodeEn':
        return this.places.matches(this.value('provinceEn'), this.value('districtEn'), this.value('subdistrictEn'), this.value('postcodeEn'), 'en');
      case 'username':
        return usernameOk(value);
      case 'password':
        return passwordOk(value);
      case 'confirm':
        return value === this.value('password') && passwordOk(this.value('password'));
      case 'province':
      case 'district':
      case 'subdistrict':
      case 'postcode':
        if (this.places.provinces().length === 0) {
          return !!(this.value('province') && this.value('district') && this.value('subdistrict') && this.value('postcode'));
        }
        return this.places.matches(this.value('province'), this.value('district'), this.value('subdistrict'), this.value('postcode'));
      case 'provinceCert':
      case 'districtCert':
      case 'subdistrictCert':
      case 'postcodeCert':
        if (this.places.provinces().length === 0) {
          return !!(this.value('provinceCert') && this.value('districtCert') && this.value('subdistrictCert') && this.value('postcodeCert'));
        }
        return this.places.matches(this.value('provinceCert'), this.value('districtCert'), this.value('subdistrictCert'), this.value('postcodeCert'));
      default:
        return value.length > 0;
    }
  }

  protected back(): void {
    if (this.otpAlert()) this.otpAlert.set(false);
    if (this.otpEntry()) this.otpEntry.set(false);
    if (this.step <= 2) {
      void this.router.navigateByUrl('/login');
      return;
    }
    void this.router.navigate(['/register', this.kind, this.step - 1]);
  }

  protected next(): void {
    this.tried.set(true);
    this.failed = false;
    if (this.otpAlert() || this.otpEntry()) return;
    if (this.proceedState === 'disabled') return;
    if (this.fields.some((field) => this.stateOf(field) === 'error')) {
      if (this.step === 3) this.failed = true;
      queueMicrotask(() => document.querySelector('.field--error, .upload--error, label.error, .choice.error')?.scrollIntoView({ block: 'center' }));
      return;
    }
    if (this.step === 3) {
      this.accounts.save(this.value('username'), this.value('password'), this.kind, this.value('email'), {
        nationality: this.value('nationality'),
        country: this.value('country'),
        idType: this.value('identity'),
      });
      if (this.kind === 'individual') {
        this.otpAlert.set(true);
        return;
      }
    }
    void this.router.navigate(['/register', this.kind, this.step + 1]);
  }

  protected closeFailed(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.modal__button')) return;
    this.failed = false;
  }

  protected acceptOtpAlert(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.modal__button')) return;
    this.otpAlert.set(false);
    this.otpEntry.set(true);
    this.ensureOtpClock();
  }

  protected confirmOtp(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.modal__button')) return;
    this.submitOtp();
  }

  /** Cancel on the login email-verify link returns to the previous page. */
  protected cancelOtp(): void {
    if (this.route.snapshot.queryParamMap.get('verifyEmail') === '1') {
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      void this.router.navigateByUrl('/login');
      return;
    }
    this.otpEntry.set(false);
    this.otpTried.set(false);
    if (this.step === 4 && this.kind !== 'individual') {
      void this.router.navigate(['/register', this.kind, 3]);
    }
  }

  protected submitOtp(): void {
    this.otpTried.set(true);
    if (this.otpLeft() === 0) return;
    if (this.otp().trim() === this.sampleOtp) {
      clearInterval(this.otpClock);
      this.otpEntry.set(false);
      this.otpDone.set(true);
      void this.router.navigate(['/register', this.kind, 4]);
    }
  }

  protected resendOtp(): void {
    this.otp.set(this.sampleOtp);
    this.otpTried.set(false);
    this.otpResent.set(true);
    clearTimeout(this.otpResentTimer);
    this.otpResentTimer = setTimeout(() => this.otpResent.set(false), 3000);
    this.startOtpClock();
  }

  private ensureOtpClock(): void {
    if (this.otpClock) return;
    this.startOtpClock();
  }

  private startOtpClock(): void {
    clearInterval(this.otpClock);
    this.otpLeft.set(15 * 60);
    this.otpClock = setInterval(() => {
      this.otpLeft.update((left) => Math.max(0, left - 1));
      if (this.otpLeft() === 0) clearInterval(this.otpClock);
    }, 1000);
  }

  protected goLogin(): void {
    void this.router.navigateByUrl('/login');
  }
}
