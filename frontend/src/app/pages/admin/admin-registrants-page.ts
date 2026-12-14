import { Component, computed, inject, signal } from '@angular/core';
import { Accounts } from '../../accounts';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { StatusTag, StatusTone } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import {
  channelLabel,
  identityStatusLabel,
  kindLabel,
  Registrant,
  RegistrantDoc,
  Registrants,
  SignupChannel,
  signupLabel,
  VerifyChannel,
} from './registrants';

type ConfirmKind = 'active' | 'verify' | '';

@Component({
  selector: 'app-admin-registrants-page',
  imports: [TopHeader, SideNav, DftButton, DftModal, InputField, StatusTag],
  templateUrl: './admin-registrants-page.html',
  styleUrl: './admin-registrants-page.css',
})
export class AdminRegistrantsPage {
  private readonly store = inject(Registrants);
  private readonly accounts = inject(Accounts);

  protected readonly kindLabel = kindLabel;
  protected readonly identityStatusLabel = identityStatusLabel;
  protected readonly channelLabel = channelLabel;
  protected readonly signupLabel = signupLabel;

  protected readonly query = signal('');
  protected readonly kindFilter = signal('ทั้งหมด');
  protected readonly emailFilter = signal('ทั้งหมด');
  protected readonly identityFilter = signal('ทั้งหมด');
  protected readonly activeFilter = signal('ทั้งหมด');
  protected readonly channelFilter = signal('ทั้งหมด');
  protected readonly dateFrom = signal('');
  protected readonly dateTo = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = 8;
  protected readonly tick = signal(0);

  protected readonly detailId = signal('');
  protected readonly confirmKind = signal<ConfirmKind>('');
  protected readonly confirmId = signal('');
  protected readonly confirmNote = signal('');
  protected readonly pendingActive = signal(false);
  protected readonly successOpen = signal(false);
  protected readonly deniedOpen = signal(false);

  protected readonly kindOptions = ['ทั้งหมด', 'นิติบุคคล', 'บุคคลธรรมดา', 'สมาคมการค้า'];
  protected readonly emailOptions = ['ทั้งหมด', 'Email Verified', 'Not Verified'];
  protected readonly identityOptions = ['ทั้งหมด', 'ยังไม่ยืนยัน', 'ยืนยันแล้ว', 'ยืนยันโดย Admin'];
  protected readonly activeOptions = ['ทั้งหมด', 'Active', 'Inactive'];
  protected readonly channelOptions = ['ทั้งหมด', 'Email OTP', 'SSO', 'Admin Verify', 'ThaiID', '—'];

  protected readonly filtered = computed(() => {
    this.tick();
    const q = this.query().trim().toLowerCase();
    return this.store.list().filter((row) => {
      if (q) {
        const hay = [row.displayName, row.email, row.username, row.id].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (this.kindFilter() !== 'ทั้งหมด' && kindLabel[row.kind] !== this.kindFilter()) return false;
      if (this.emailFilter() === 'Email Verified' && !row.emailVerified) return false;
      if (this.emailFilter() === 'Not Verified' && row.emailVerified) return false;
      if (this.identityFilter() !== 'ทั้งหมด' && identityStatusLabel[row.identityStatus] !== this.identityFilter()) return false;
      if (this.activeFilter() === 'Active' && !row.active) return false;
      if (this.activeFilter() === 'Inactive' && row.active) return false;
      if (this.channelFilter() !== 'ทั้งหมด' && channelLabel[row.identityChannel] !== this.channelFilter()) return false;
      if (!this.inDateRange(row.registeredAt, this.dateFrom(), this.dateTo())) return false;
      return true;
    });
  });

  protected readonly pages = computed(() => {
    const total = Math.max(1, Math.ceil(this.filtered().length / this.pageSize));
    return Array.from({ length: total }, (_, i) => i + 1);
  });

  protected readonly pageRows = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  protected readonly detail = computed(() => {
    this.tick();
    const id = this.detailId();
    return id ? this.store.byId(id) : null;
  });

  protected readonly docGroups = computed(() => {
    const row = this.detail();
    if (!row) return [] as { category: string; docs: RegistrantDoc[] }[];
    const map = new Map<string, RegistrantDoc[]>();
    for (const doc of row.docs) {
      const list = map.get(doc.category) ?? [];
      list.push(doc);
      map.set(doc.category, list);
    }
    return [...map.entries()].map(([category, docs]) => ({ category, docs }));
  });

  protected setQuery(value: string): void {
    this.query.set(value);
    this.page.set(1);
  }

  protected setFilter(kind: 'kind' | 'email' | 'identity' | 'active' | 'channel', value: string): void {
    if (kind === 'kind') this.kindFilter.set(value);
    if (kind === 'email') this.emailFilter.set(value);
    if (kind === 'identity') this.identityFilter.set(value);
    if (kind === 'active') this.activeFilter.set(value);
    if (kind === 'channel') this.channelFilter.set(value);
    this.page.set(1);
  }

  protected setDateFrom(value: string): void {
    this.dateFrom.set(value);
    this.page.set(1);
  }

  protected setDateTo(value: string): void {
    this.dateTo.set(value);
    this.page.set(1);
  }

  protected setPage(value: number): void {
    this.page.set(Math.min(Math.max(1, value), this.pages().length));
  }

  protected openDetail(id: string): void {
    this.detailId.set(id);
  }

  protected closeDetail(): void {
    this.detailId.set('');
  }

  protected askToggle(row: Registrant): void {
    if (!this.canManage()) {
      this.deniedOpen.set(true);
      return;
    }
    this.confirmKind.set('active');
    this.confirmId.set(row.id);
    this.pendingActive.set(!row.active);
    this.confirmNote.set('');
  }

  protected askVerify(id: string): void {
    if (!this.canManage()) {
      this.deniedOpen.set(true);
      return;
    }
    this.confirmKind.set('verify');
    this.confirmId.set(id);
    this.confirmNote.set('');
  }

  protected onConfirm(action: string): void {
    if (action === 'ยกเลิก' || action === 'ปิด') {
      this.confirmKind.set('');
      this.confirmId.set('');
      return;
    }
    if (!this.canManage()) {
      this.deniedOpen.set(true);
      this.confirmKind.set('');
      return;
    }
    const id = this.confirmId();
    const actor = this.accounts.personName || this.accounts.roleName || 'Admin';
    const note = this.confirmNote();
    let ok = false;
    if (this.confirmKind() === 'active') {
      ok = this.store.setActive(id, this.pendingActive(), actor, note);
    } else if (this.confirmKind() === 'verify') {
      ok = this.store.verifyIdentity(id, actor, note);
    }
    this.confirmKind.set('');
    this.confirmId.set('');
    if (ok) {
      this.tick.update((n) => n + 1);
      this.successOpen.set(true);
    }
  }

  protected emailTone(verified: boolean): StatusTone {
    return verified ? 'success' : 'warning';
  }

  protected identityTone(status: Registrant['identityStatus']): StatusTone {
    if (status === 'verified' || status === 'admin_verified') return 'success';
    return 'neutral';
  }

  protected activeTone(active: boolean): StatusTone {
    return active ? 'success' : 'danger';
  }

  protected channelTone(channel: VerifyChannel): StatusTone {
    if (channel === 'sso' || channel === 'thaiid') return 'info';
    if (channel === 'admin_verify') return 'warning';
    if (channel === 'email_otp') return 'success';
    return 'neutral';
  }

  protected signupTone(channel: SignupChannel): StatusTone {
    return channel === 'sso' ? 'info' : 'neutral';
  }

  protected viewDoc(doc: RegistrantDoc): void {
    window.open(doc.href, '_blank', 'noopener');
  }

  protected downloadDoc(doc: RegistrantDoc): void {
    const link = document.createElement('a');
    link.href = doc.href;
    link.download = doc.name;
    link.rel = 'noopener';
    link.click();
  }

  protected rowIndex(i: number): number {
    return (this.page() - 1) * this.pageSize + i + 1;
  }

  protected confirmHeading(): string {
    if (this.confirmKind() === 'verify') return 'ยืนยันว่าเป็นบุคคลจริง';
    return this.pendingActive() ? 'ยืนยันการเปิดใช้งานบัญชี' : 'ยืนยันการปิดใช้งานบัญชี';
  }

  protected confirmDetail(): string {
    if (this.confirmKind() === 'verify') {
      return 'ระบบจะบันทึกสถานะยืนยันตัวตนเป็น “ยืนยันโดย Admin” และเก็บผู้ดำเนินการพร้อมหมายเหตุใน Audit Log';
    }
    return this.pendingActive()
      ? 'บัญชีจะกลับมาใช้งานได้ แต่ข้อมูลและประวัติเดิมยังคงอยู่ครบถ้วน'
      : 'การปิดใช้งานจะไม่ลบข้อมูลผู้ลงทะเบียน เพียงระงับการเข้าใช้งานระบบ';
  }

  private canManage(): boolean {
    return this.accounts.role === 'admin';
  }

  private inDateRange(registeredAt: string, from: string, to: string): boolean {
    const value = this.parseThaiDate(registeredAt);
    if (!value) return true;
    const start = this.parseThaiDate(from);
    const end = this.parseThaiDate(to);
    if (start && value < start) return false;
    if (end && value > end) return false;
    return true;
  }

  private parseThaiDate(text: string): Date | null {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(text.trim());
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]) > 2400 ? Number(match[3]) - 543 : Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
  }
}
