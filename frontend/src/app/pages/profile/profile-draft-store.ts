import { Injectable } from '@angular/core';
import type { Accounts, AccountRole } from '../../accounts';
import { prefixes as thaiPrefixes } from '../../fields/field-rules';

export type ProfileRegistrantType = 'corporate' | 'individual' | 'association';

export type ProfileDraft = {
  identityDocType: string;
  prefix: string;
  nameTh: string;
  middleTh: string;
  surnameTh: string;
  prefixEn: string;
  nameEn: string;
  middleEn: string;
  surnameEn: string;
  cardNo: string;
  laserCode: string;
  nationality: string;
  birth: string;
  cardIssued: string;
  cardExpiry: string;
  issueProvince: string;
  issueDistrict: string;
  country: string;
  phone: string;
  email: string;
  mobile: string;
  address: string;
  province: string;
  district: string;
  subdistrict: string;
  postcode: string;
  registrantType: ProfileRegistrantType;
  proxy: 'no' | 'yes';
  cert: string;
  consent: string;
  identityDoc: string;
  signature: string;
  proxyDoc: string;
  proxySign: string;
};

const storagePrefix = 'dft-profile-draft:';

@Injectable({ providedIn: 'root' })
export class ProfileDraftStore {
  private memory: ProfileDraft | null = null;
  /** Username the in-memory draft belongs to. Empty means a signed-out session. */
  private owner = '';
  private writer: (() => void) | null = null;
  private flushing = false;

  /** Keep a live writer (usually ProfilePage) so preview can flush unsaved edits. */
  registerWriter(writer: () => void): void {
    this.writer = writer;
  }

  unregisterWriter(writer: () => void): void {
    if (this.writer === writer) this.writer = null;
  }

  /** Ask the live page to push form fields into memory (no-op if already flushing). */
  flush(): void {
    if (this.flushing || !this.writer) return;
    this.flushing = true;
    try {
      this.writer();
    } finally {
      this.flushing = false;
    }
  }

  /** Shared in-memory draft — same reference for page + preview. */
  ensure(accounts: Accounts): ProfileDraft {
    // Flush only when not already inside the writer — writer calls ensure() to mutate memory.
    if (!this.flushing) this.flush();
    return this.load(accounts);
  }

  persist(accounts: Accounts, draft?: ProfileDraft): void {
    const next = draft ?? this.load(accounts);
    this.memory = { ...next };
    this.owner = accounts.username.trim();
    const key = this.storageKey(accounts, next.cardNo);
    if (!key) return;
    try {
      localStorage.setItem(storagePrefix + key, JSON.stringify(this.memory));
    } catch {
      /* ignore quota */
    }
  }

  private load(accounts: Accounts): ProfileDraft {
    const username = accounts.username.trim();
    if (this.memory && this.owner === username) return this.memory;

    const seeded = this.defaults(accounts);
    const key = this.storageKey(accounts, seeded.cardNo);
    let draft = seeded;
    if (key) {
      try {
        const raw = localStorage.getItem(storagePrefix + key);
        if (raw) draft = { ...seeded, ...JSON.parse(raw) };
      } catch {
        /* ignore bad cache */
      }
    }
    this.memory = draft;
    this.owner = username;
    return this.memory;
  }

  /** Same key for save and load. Signed-out drafts use the id number on the form. */
  private storageKey(accounts: Accounts, cardNo = ''): string {
    return accounts.username.trim() || cardNo.trim();
  }

  private defaults(accounts: Accounts): ProfileDraft {
    const username = accounts.username.trim();
    const role = accounts.role;
    const registrant = this.resolveRegistrantType(role);
    const identityDocType = this.resolveIdType(accounts);
    const email = accounts.emailOf(username) || 'somchai.jaidee@example.com';

    const draft: ProfileDraft = {
      identityDocType,
      prefix: 'นาย',
      nameTh: 'สมชาย',
      middleTh: 'วิชัย',
      surnameTh: 'ใจดี',
      prefixEn: 'Mr.',
      nameEn: 'Somchai',
      middleEn: 'Wichai',
      surnameEn: 'Jaidee',
      cardNo: username || '1103700123456',
      laserCode: 'JC0-1234567-89',
      nationality: 'ไทย',
      birth: '15/03/2533',
      cardIssued: '01/06/2563',
      cardExpiry: '01/06/2573',
      issueProvince: 'กรุงเทพมหานคร',
      issueDistrict: 'คลองเตย',
      country: 'ประเทศไทย',
      phone: '02-348-8700',
      email,
      mobile: '0812345678',
      address: 'เลขที่ 88/12 ซอยสุขุมวิท 42 ถนนสุขุมวิท',
      province: 'กรุงเทพมหานคร',
      district: 'คลองเตย',
      subdistrict: 'คลองเตย',
      postcode: '10110',
      registrantType: registrant,
      proxy: 'no',
      cert: '',
      consent: '',
      identityDoc: '',
      signature: '',
      proxyDoc: '',
      proxySign: '',
    };

    if (registrant === 'corporate') {
      draft.address = 'เลขที่ 102 ถนน ณ ระนอง';
      draft.cert = 'หนังสือรับรองนิติบุคคล.pdf';
      draft.consent = 'หนังสือยินยอมให้ใช้ข้อมูล.pdf';
    } else if (registrant === 'association') {
      draft.cert = 'หนังสือรับรองสมาคมการค้า.pdf';
      draft.signature = 'ลายเซ็น.pdf';
      draft.consent = 'หนังสือยินยอมให้ใช้ข้อมูล.pdf';
    } else {
      draft.consent = 'หนังสือยินยอมให้ใช้ข้อมูล.pdf';
      draft.identityDoc =
        identityDocType === 'หนังสือเดินทาง'
          ? 'สำเนาหนังสือเดินทาง.pdf'
          : 'สำเนาบัตรประจำตัวประชาชน.pdf';
    }

    this.applyPersonName(draft, accounts.personName);
    return draft;
  }

  private resolveIdType(accounts: Accounts): string {
    if (!accounts.isThaiIdentity() || accounts.identityOf().path === 'foreign') {
      return 'หนังสือเดินทาง';
    }
    return 'บัตรประจำตัวประชาชน';
  }

  private resolveRegistrantType(role: AccountRole | ''): ProfileRegistrantType {
    if (role === 'corporate') return 'corporate';
    if (role === 'association') return 'association';
    return 'individual';
  }

  private applyPersonName(draft: ProfileDraft, person: string): void {
    const raw = person.trim();
    if (!raw || raw.startsWith('บริษัท') || raw.startsWith('ห้าง') || raw.startsWith('สมาคม')) return;
    const thaiPrefix = thaiPrefixes.find((item) => raw.startsWith(item));
    let rest = raw;
    if (thaiPrefix) {
      draft.prefix = thaiPrefix;
      rest = raw.slice(thaiPrefix.length).trim();
    }
    const parts = rest.split(/\s+/).filter(Boolean);
    if (parts.length < 2) return;
    draft.nameTh = parts[0];
    draft.surnameTh = parts[parts.length - 1];
    draft.middleTh = parts.length > 2 ? parts.slice(1, -1).join(' ') : draft.middleTh;
  }
}
