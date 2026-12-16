import { Injectable, signal } from '@angular/core';

const storageKey = 'dft-registrants-v2';

export type RegistrantKind = 'corporate' | 'individual' | 'association';
export type IdentityStatus = 'none' | 'verified' | 'admin_verified';
export type VerifyChannel = 'none' | 'email_otp' | 'sso' | 'admin_verify' | 'thaiid';
export type SignupChannel = 'register_form' | 'sso';

export type RegistrantDoc = {
  id: string;
  name: string;
  category: string;
  uploadedAt: string;
  href: string;
};

export type RegistrantAudit = {
  id: string;
  at: string;
  actor: string;
  action: string;
  from: string;
  to: string;
  note: string;
};

/** Fields collected on the public registration form (RegisterDraft.values + directors). */
export type RegistrantDirector = {
  name: string;
  surname: string;
  action: string;
};

export type RegistrantForm = {
  /** บัตรประจำตัวประชาชน | หนังสือเดินทาง — individual only */
  identity: string;
  prefix: string;
  firstName: string;
  middleName: string;
  lastName: string;
  prefixEn: string;
  firstNameEn: string;
  middleNameEn: string;
  lastNameEn: string;
  laserCode: string;
  birthDate: string;
  cardIssued: string;
  cardExpiry: string;
  issueProvince: string;
  issueDistrict: string;
  mobile: string;
  /** ชื่อนิติบุคคล / สมาคม (ไทย) */
  nameTh: string;
  nameEn: string;
  registeredDate: string;
  place: string;
  addressLine: string;
  province: string;
  district: string;
  subdistrict: string;
  postcode: string;
  certSame: boolean;
  addressCert: string;
  provinceCert: string;
  districtCert: string;
  subdistrictCert: string;
  postcodeCert: string;
  directors: RegistrantDirector[];
  authority: string;
  /** yes | no — individual */
  proxy: string;
};

export type Registrant = {
  id: string;
  username: string;
  displayName: string;
  /** ชื่อแสดงรวมสำหรับรายการ (บุคคล / ผู้ติดต่อ) */
  personName: string;
  kind: RegistrantKind;
  email: string;
  phone: string;
  emailVerified: boolean;
  emailVerifiedAt: string;
  identityStatus: IdentityStatus;
  identityChannel: VerifyChannel;
  identityVerifiedAt: string;
  identityActor: string;
  identityNote: string;
  active: boolean;
  registeredAt: string;
  accountCreatedAt: string;
  signupChannel: SignupChannel;
  ssoProvider: string;
  ssoVerifiedAt: string;
  idNumber: string;
  country: string;
  nationality: string;
  address: string;
  form: RegistrantForm;
  docs: RegistrantDoc[];
  audit: RegistrantAudit[];
};

export const kindLabel: Record<RegistrantKind, string> = {
  corporate: 'นิติบุคคล',
  individual: 'บุคคลธรรมดา',
  association: 'สมาคมการค้า',
};

export const identityStatusLabel: Record<IdentityStatus, string> = {
  none: 'ยังไม่ยืนยัน',
  verified: 'ยืนยันแล้ว',
  admin_verified: 'ยืนยันแล้ว',
};

export const channelLabel: Record<VerifyChannel, string> = {
  none: '—',
  email_otp: 'Email OTP',
  sso: 'SSO',
  admin_verify: 'Admin Verify',
  thaiid: 'ThaiID',
};

export const signupLabel: Record<SignupChannel, string> = {
  register_form: 'Register Form',
  sso: 'SSO',
};

export function emptyForm(partial: Partial<RegistrantForm> = {}): RegistrantForm {
  return {
    identity: '',
    prefix: '',
    firstName: '',
    middleName: '',
    lastName: '',
    prefixEn: '',
    firstNameEn: '',
    middleNameEn: '',
    lastNameEn: '',
    laserCode: '',
    birthDate: '',
    cardIssued: '',
    cardExpiry: '',
    issueProvince: '',
    issueDistrict: '',
    mobile: '',
    nameTh: '',
    nameEn: '',
    registeredDate: '',
    place: '',
    addressLine: '',
    province: '',
    district: '',
    subdistrict: '',
    postcode: '',
    certSame: true,
    addressCert: '',
    provinceCert: '',
    districtCert: '',
    subdistrictCert: '',
    postcodeCert: '',
    authority: '',
    proxy: '',
    ...partial,
    directors: partial.directors ? partial.directors.map((d) => ({ ...d })) : [],
  };
}

function stamp(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear() + 543;
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  return `${day}/${month}/${year} ${hour}:${minute}:${second}`;
}

function auditId(): string {
  return `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

const seed: Registrant[] = [
  {
    id: 'REG-DFT0001',
    username: '0105538041238',
    displayName: 'บริษัท ดาต้า มายนิ่ง จำกัด',
    personName: 'นายวิชัย ใจดี',
    kind: 'corporate',
    email: 'support@datamining.co.th',
    phone: '02-348-8700',
    emailVerified: true,
    emailVerifiedAt: '12/09/2569 10:22:15',
    identityStatus: 'verified',
    identityChannel: 'sso',
    identityVerifiedAt: '12/09/2569 10:25:40',
    identityActor: '',
    identityNote: 'ยืนยันผ่าน ThaiD SSO',
    active: true,
    registeredAt: '12/09/2569 10:18:02',
    accountCreatedAt: '12/09/2569 10:22:15',
    signupChannel: 'sso',
    ssoProvider: 'ThaiD',
    ssoVerifiedAt: '12/09/2569 10:25:40',
    idNumber: '0105538041238',
    country: 'ประเทศไทย',
    nationality: 'ไทย',
    address: 'เลขที่ 102 ถนน ณ ระนอง แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร 10110',
    form: emptyForm({
      nameTh: 'บริษัท ดาต้า มายนิ่ง จำกัด',
      nameEn: 'Data Mining Co., Ltd.',
      registeredDate: '30/04/2538',
      addressLine: 'เลขที่ 102 ถนน ณ ระนอง',
      province: 'กรุงเทพมหานคร',
      district: 'คลองเตย',
      subdistrict: 'คลองเตย',
      postcode: '10110',
      directors: [
        { name: 'วิชัย', surname: 'ใจดี', action: 'กรรมการผู้มีอำนาจลงนาม' },
        { name: 'สุรช', surname: 'ล่ำซำ', action: 'กรรมการผู้จัดการ ลงลายมือชื่อและประทับตราสำคัญของบริษัท' },
      ],
      authority: 'นายวิชัย ใจดี และนายสุรช ล่ำซำ ลงลายมือชื่อร่วมกันและประทับตราสำคัญของบริษัท',
    }),
    docs: [
      { id: 'DOC-1', name: 'หนังสือรับรองนิติบุคคล.pdf', category: 'หนังสือรับรองนิติบุคคล', uploadedAt: '12/09/2569 10:19:11', href: 'assets/register/consent.pdf' },
      { id: 'DOC-2', name: 'เอกสารยินยอมใช้ข้อมูล.pdf', category: 'หนังสือยินยอมให้ใช้ข้อมูล', uploadedAt: '12/09/2569 10:19:40', href: 'assets/register/consent.pdf' },
    ],
    audit: [
      {
        id: 'AUD-1',
        at: '12/09/2569 10:25:40',
        actor: 'ระบบ',
        action: 'ยืนยันตัวตน',
        from: 'ยังไม่ยืนยัน',
        to: 'ยืนยันแล้ว',
        note: 'SSO ThaiD',
      },
    ],
  },
  {
    id: 'REG-DFT0002',
    username: '1103700123456',
    displayName: 'นายสมชาย ใจดี',
    personName: 'นายสมชาย ใจดี',
    kind: 'individual',
    email: 'somchai.j@example.com',
    phone: '02-348-8700',
    emailVerified: true,
    emailVerifiedAt: '15/09/2569 14:05:33',
    identityStatus: 'none',
    identityChannel: 'email_otp',
    identityVerifiedAt: '',
    identityActor: '',
    identityNote: '',
    active: true,
    registeredAt: '15/09/2569 13:58:20',
    accountCreatedAt: '15/09/2569 14:05:33',
    signupChannel: 'register_form',
    ssoProvider: '',
    ssoVerifiedAt: '',
    idNumber: '1103700123456',
    country: 'ประเทศไทย',
    nationality: 'ไทย',
    address: 'เลขที่ 88/12 ซอยสุขุมวิท 42 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร 10110',
    form: emptyForm({
      identity: 'บัตรประจำตัวประชาชน',
      prefix: 'นาย',
      firstName: 'สมชาย',
      middleName: '',
      lastName: 'ใจดี',
      prefixEn: 'Mr.',
      firstNameEn: 'Somchai',
      middleNameEn: '',
      lastNameEn: 'Jaidee',
      laserCode: 'JC0-1234567-89',
      birthDate: '15/03/2535',
      cardIssued: '10/06/2565',
      cardExpiry: '09/06/2575',
      issueProvince: 'กรุงเทพมหานคร',
      issueDistrict: 'คลองเตย',
      mobile: '081-234-5678',
      addressLine: 'เลขที่ 88/12 ซอยสุขุมวิท 42 ถนนสุขุมวิท',
      province: 'กรุงเทพมหานคร',
      district: 'คลองเตย',
      subdistrict: 'คลองเตย',
      postcode: '10110',
      proxy: 'no',
    }),
    docs: [
      { id: 'DOC-3', name: 'สำเนาบัตรประชาชน.pdf', category: 'สำเนาบัตรประชาชนหรือหนังสือเดินทาง', uploadedAt: '15/09/2569 14:00:12', href: 'assets/register/consent.pdf' },
      { id: 'DOC-4', name: 'เอกสารยินยอมใช้ข้อมูล.pdf', category: 'หนังสือยินยอมให้ใช้ข้อมูล', uploadedAt: '15/09/2569 14:00:40', href: 'assets/register/consent.pdf' },
    ],
    audit: [
      {
        id: 'AUD-2',
        at: '15/09/2569 14:05:33',
        actor: 'ระบบ',
        action: 'ยืนยันอีเมล',
        from: 'ยังไม่ยืนยันอีเมล',
        to: 'ยืนยันอีเมลแล้ว',
        note: 'OTP อีเมล',
      },
    ],
  },
  {
    id: 'REG-DFT0003',
    username: 'AB1234567',
    displayName: 'Ms. Anna Lee',
    personName: 'Ms. Anna Lee',
    kind: 'individual',
    email: 'anna.lee@example.com',
    phone: '',
    emailVerified: true,
    emailVerifiedAt: '18/09/2569 09:12:08',
    identityStatus: 'admin_verified',
    identityChannel: 'admin_verify',
    identityVerifiedAt: '19/09/2569 11:30:00',
    identityActor: 'นางสาวอรุณี สุขสวัสดี',
    identityNote: 'ตรวจสอบหนังสือเดินทางครบถ้วน',
    active: true,
    registeredAt: '18/09/2569 09:05:44',
    accountCreatedAt: '18/09/2569 09:12:08',
    signupChannel: 'register_form',
    ssoProvider: '',
    ssoVerifiedAt: '',
    idNumber: 'AB1234567',
    country: 'สหรัฐอเมริกา',
    nationality: 'อเมริกัน',
    address: '88 Sukhumvit Rd, Khlong Toei, Bangkok 10110',
    form: emptyForm({
      identity: 'หนังสือเดินทาง',
      prefix: '',
      firstName: '',
      middleName: '',
      lastName: '',
      prefixEn: 'Ms.',
      firstNameEn: 'Anna',
      middleNameEn: '',
      lastNameEn: 'Lee',
      birthDate: '20/05/2533',
      cardIssued: '01/02/2566',
      cardExpiry: '01/02/2571',
      mobile: '+66-89-111-2233',
      addressLine: '88 Sukhumvit Rd',
      province: 'กรุงเทพมหานคร',
      district: 'คลองเตย',
      subdistrict: 'คลองเตย',
      postcode: '10110',
      proxy: 'no',
    }),
    docs: [
      { id: 'DOC-5', name: 'passport-scan.pdf', category: 'สำเนาบัตรประชาชนหรือหนังสือเดินทาง', uploadedAt: '18/09/2569 09:08:22', href: 'assets/register/consent.pdf' },
      { id: 'DOC-6', name: 'consent-en.pdf', category: 'หนังสือยินยอมให้ใช้ข้อมูล', uploadedAt: '18/09/2569 09:08:55', href: 'assets/register/consent.pdf' },
    ],
    audit: [
      {
        id: 'AUD-3',
        at: '19/09/2569 11:30:00',
        actor: 'นางสาวอรุณี สุขสวัสดี',
        action: 'ยืนยันว่าเป็นบุคคลจริง',
        from: 'ยังไม่ยืนยัน',
        to: 'ยืนยันแล้ว',
        note: 'ตรวจสอบหนังสือเดินทางครบถ้วน',
      },
    ],
  },
  {
    id: 'REG-DFT0004',
    username: '0994000167890',
    displayName: 'สมาคมผู้ผลิตเหล็กไทย',
    personName: 'นายประเสริฐ เหล็กดี',
    kind: 'association',
    email: 'contact@thaisteel.or.th',
    phone: '02-555-1212',
    emailVerified: false,
    emailVerifiedAt: '',
    identityStatus: 'none',
    identityChannel: 'none',
    identityVerifiedAt: '',
    identityActor: '',
    identityNote: '',
    active: false,
    registeredAt: '20/09/2569 16:40:10',
    accountCreatedAt: '20/09/2569 16:40:10',
    signupChannel: 'register_form',
    ssoProvider: '',
    ssoVerifiedAt: '',
    idNumber: '0994000167890',
    country: 'ประเทศไทย',
    nationality: 'ไทย',
    address: '99 ถนนพระราม 4 แขวงคลองตัน เขตคลองเตย กรุงเทพมหานคร 10110',
    form: emptyForm({
      nameTh: 'สมาคมผู้ผลิตเหล็กไทย',
      place: 'กรมพัฒนาธุรกิจการค้า',
      registeredDate: '15/08/2555',
      addressLine: '99 ถนนพระราม 4',
      province: 'กรุงเทพมหานคร',
      district: 'คลองเตย',
      subdistrict: 'คลองตัน',
      postcode: '10110',
      certSame: true,
      addressCert: '99 ถนนพระราม 4',
      provinceCert: 'กรุงเทพมหานคร',
      districtCert: 'คลองเตย',
      subdistrictCert: 'คลองตัน',
      postcodeCert: '10110',
    }),
    docs: [
      { id: 'DOC-7', name: 'association-cert.pdf', category: 'หนังสือรับรองสมาคมการค้า', uploadedAt: '20/09/2569 16:41:00', href: 'assets/register/consent.pdf' },
      { id: 'DOC-7b', name: 'เอกสารยินยอมใช้ข้อมูล.pdf', category: 'หนังสือยินยอมให้ใช้ข้อมูล', uploadedAt: '20/09/2569 16:41:20', href: 'assets/register/consent.pdf' },
    ],
    audit: [
      {
        id: 'AUD-4',
        at: '21/09/2569 08:15:00',
        actor: 'นางสาวอรุณี สุขสวัสดี',
        action: 'เปลี่ยนสถานะบัญชี',
        from: 'เปิดใช้งาน',
        to: 'ปิดใช้งาน',
        note: 'รอการยืนยันอีเมล',
      },
    ],
  },
  {
    id: 'REG-DFT0005',
    username: '0105569012345',
    displayName: 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)',
    personName: 'นายกิตติคม พิพัฒน์',
    kind: 'corporate',
    email: 'kittikomp@ssi-steel.com',
    phone: '02-630-0300',
    emailVerified: true,
    emailVerifiedAt: '10/09/2569 11:00:00',
    identityStatus: 'verified',
    identityChannel: 'thaiid',
    identityVerifiedAt: '10/09/2569 11:05:22',
    identityActor: '',
    identityNote: 'ยืนยันผ่าน ThaiID',
    active: true,
    registeredAt: '10/09/2569 10:50:18',
    accountCreatedAt: '10/09/2569 11:00:00',
    signupChannel: 'register_form',
    ssoProvider: '',
    ssoVerifiedAt: '',
    idNumber: '0105569012345',
    country: 'ประเทศไทย',
    nationality: 'ไทย',
    address: '28/1 ถนนมหากาฬ ตำบลบ้านโป่ง อำเภอบ้านโป่ง จังหวัดราชบุรี 70110',
    form: emptyForm({
      nameTh: 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)',
      nameEn: 'Sahaviriya Steel Industries Public Company Limited',
      registeredDate: '08/09/2533',
      addressLine: '28/1 ถนนมหากาฬ',
      province: 'ราชบุรี',
      district: 'บ้านโป่ง',
      subdistrict: 'บ้านโป่ง',
      postcode: '70110',
      directors: [{ name: 'กิตติคม', surname: 'พิพัฒน์', action: 'กรรมการผู้มีอำนาจลงนาม' }],
      authority: 'นายกิตติคม พิพัฒน์ ลงลายมือชื่อและประทับตราสำคัญของบริษัท',
    }),
    docs: [
      { id: 'DOC-8', name: 'หนังสือมอบอำนาจ.pdf', category: 'หนังสือมอบอำนาจ', uploadedAt: '10/09/2569 10:55:00', href: 'assets/register/consent-proxy.pdf' },
      { id: 'DOC-9', name: 'เอกสารยินยอมใช้ข้อมูล (ผู้รับมอบอำนาจ).pdf', category: 'หนังสือยินยอมให้ใช้ข้อมูล', uploadedAt: '10/09/2569 10:55:30', href: 'assets/register/consent-proxy.pdf' },
      { id: 'DOC-9b', name: 'หนังสือรับรองนิติบุคคล.pdf', category: 'หนังสือรับรองนิติบุคคล', uploadedAt: '10/09/2569 10:54:00', href: 'assets/register/consent.pdf' },
    ],
    audit: [],
  },
  {
    id: 'REG-DFT0006',
    username: '1101700123456',
    displayName: 'นางสาวมาลี ศรีสุข',
    personName: 'นางสาวมาลี ศรีสุข',
    kind: 'individual',
    email: 'malee.s@example.com',
    phone: '',
    emailVerified: true,
    emailVerifiedAt: '22/09/2569 08:44:12',
    identityStatus: 'verified',
    identityChannel: 'email_otp',
    identityVerifiedAt: '22/09/2569 08:44:12',
    identityActor: '',
    identityNote: 'ยืนยันอีเมล OTP ระหว่างสมัคร',
    active: true,
    registeredAt: '22/09/2569 08:30:00',
    accountCreatedAt: '22/09/2569 08:44:12',
    signupChannel: 'register_form',
    ssoProvider: '',
    ssoVerifiedAt: '',
    idNumber: '1101700123456',
    country: 'ประเทศไทย',
    nationality: 'ไทย',
    address: '12/4 หมู่ 3 ตำบลบางพลี อำเภอบางพลี จังหวัดสมุทรปราการ 10540',
    form: emptyForm({
      identity: 'บัตรประจำตัวประชาชน',
      prefix: 'นางสาว',
      firstName: 'มาลี',
      middleName: '',
      lastName: 'ศรีสุข',
      prefixEn: 'Miss',
      firstNameEn: 'Malee',
      middleNameEn: '',
      lastNameEn: 'Srisuk',
      laserCode: 'AB1-9988776-54',
      birthDate: '12/08/2538',
      cardIssued: '01/01/2564',
      cardExpiry: '31/12/2573',
      issueProvince: 'สมุทรปราการ',
      issueDistrict: 'บางพลี',
      mobile: '092-445-7788',
      addressLine: '12/4 หมู่ 3',
      province: 'สมุทรปราการ',
      district: 'บางพลี',
      subdistrict: 'บางพลี',
      postcode: '10540',
      proxy: 'no',
    }),
    docs: [
      { id: 'DOC-10', name: 'id-card.jpg', category: 'สำเนาบัตรประชาชนหรือหนังสือเดินทาง', uploadedAt: '22/09/2569 08:35:00', href: 'assets/register/consent.pdf' },
      { id: 'DOC-11', name: 'เอกสารยินยอมใช้ข้อมูล.pdf', category: 'หนังสือยินยอมให้ใช้ข้อมูล', uploadedAt: '22/09/2569 08:35:20', href: 'assets/register/consent.pdf' },
    ],
    audit: [],
  },
];

function normalize(row: Registrant): Registrant {
  const fromSeed = seed.find((item) => item.id === row.id);
  const form = emptyForm({
    ...(fromSeed?.form ?? {}),
    ...(row.form ?? {}),
    directors: row.form?.directors?.length
      ? row.form.directors
      : fromSeed?.form.directors ?? [],
  });
  return {
    ...fromSeed,
    ...row,
    personName: row.personName || fromSeed?.personName || (row.kind === 'individual' ? row.displayName : ''),
    form,
    docs: Array.isArray(row.docs) ? row.docs : fromSeed?.docs ?? [],
    audit: Array.isArray(row.audit) ? row.audit : fromSeed?.audit ?? [],
  };
}

@Injectable({ providedIn: 'root' })
export class Registrants {
  private readonly rows = signal<Registrant[]>(this.load());

  list(): Registrant[] {
    return this.rows().map((row) => structuredClone(row));
  }

  byId(id: string): Registrant | null {
    const found = this.rows().find((row) => row.id === id);
    return found ? structuredClone(found) : null;
  }

  setActive(id: string, active: boolean, actor: string, note: string): boolean {
    return this.patch(id, (row) => {
      if (row.active === active) return false;
      const from = row.active ? 'เปิดใช้งาน' : 'ปิดใช้งาน';
      const to = active ? 'เปิดใช้งาน' : 'ปิดใช้งาน';
      row.active = active;
      row.audit.unshift({
        id: auditId(),
        at: stamp(),
        actor: actor || 'Admin',
        action: 'เปลี่ยนสถานะบัญชี',
        from,
        to,
        note: note.trim() || (active ? 'เปิดใช้งานบัญชี' : 'ปิดใช้งานบัญชี'),
      });
      return true;
    });
  }

  verifyIdentity(id: string, actor: string, note: string): boolean {
    return this.setIdentityStatus(id, 'admin_verified', actor, note || 'ยืนยันว่าเป็นบุคคลจริงโดยผู้ดูแลระบบ');
  }

  setIdentityStatus(id: string, status: IdentityStatus, actor: string, note: string): boolean {
    return this.patch(id, (row) => {
      if (row.identityStatus === status) return false;
      const from = identityStatusLabel[row.identityStatus];
      const to = identityStatusLabel[status];
      row.identityStatus = status;
      if (status === 'none') {
        row.identityChannel = 'none';
        row.identityVerifiedAt = '';
        row.identityActor = '';
        row.identityNote = note.trim() || 'ยกเลิกสถานะยืนยันตัวตนโดยผู้ดูแลระบบ';
      } else if (status === 'admin_verified') {
        row.identityChannel = 'admin_verify';
        row.identityVerifiedAt = stamp();
        row.identityActor = actor || 'Admin';
        row.identityNote = note.trim() || 'ยืนยันว่าเป็นบุคคลจริงโดยผู้ดูแลระบบ';
      } else {
        if (row.identityChannel === 'none' || row.identityChannel === 'admin_verify') {
          row.identityChannel = 'email_otp';
        }
        row.identityVerifiedAt = stamp();
        row.identityActor = actor || 'Admin';
        row.identityNote = note.trim() || 'ปรับสถานะยืนยันตัวตนโดยผู้ดูแลระบบ';
      }
      row.audit.unshift({
        id: auditId(),
        at: stamp(),
        actor: actor || 'Admin',
        action: 'ปรับสถานะยืนยันตัวตน',
        from,
        to,
        note: row.identityNote,
      });
      return true;
    });
  }

  private patch(id: string, mutate: (row: Registrant) => boolean): boolean {
    const next = this.rows().map((row) => structuredClone(row));
    const target = next.find((row) => row.id === id);
    if (!target) return false;
    if (!mutate(target)) return false;
    this.rows.set(next);
    this.persist(next);
    return true;
  }

  private load(): Registrant[] {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (!raw) return structuredClone(seed);
      const parsed = JSON.parse(raw) as Registrant[];
      if (!Array.isArray(parsed) || !parsed.length) return structuredClone(seed);
      return parsed.map((row) => normalize(row));
    } catch {
      return structuredClone(seed);
    }
  }

  private persist(rows: Registrant[]): void {
    sessionStorage.setItem(storageKey, JSON.stringify(rows));
  }
}
