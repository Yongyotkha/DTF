import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Accounts } from '../../accounts';
import { emailOk } from '../../fields/field-rules';
import { PrefixField } from '../../fields/prefix-field';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { StatusTag, StatusTone } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import {
  ariaSortState,
  DEFAULT_TABLE_PAGE_SIZE,
  nextSortState,
  sortRows,
  TABLE_PAGE_SIZE_OPTIONS,
  TableSortDir,
} from '../../shared/table-sort';
import {
  channelLabel,
  identityStatusLabel,
  kindLabel,
  Registrant,
  Registrants,
} from './registrants';
const filterKey = 'dft-admin-registrants-filters';

type ConfirmKind = 'active' | '';

type FilterSnap = {
  kindFilter: string;
  identityFilter: string;
  activeFilter: string;
  channelFilter: string;
  dateFrom: string;
  dateTo: string;
  page: number;
};

@Component({
  selector: 'app-admin-registrants-page',
  imports: [TopHeader, SideNav, DftButton, DftModal, InputField, PrefixField, StatusTag],
  templateUrl: './admin-registrants-page.html',
  styleUrl: './admin-registrants-page.css',
})
export class AdminRegistrantsPage implements OnInit {
  private readonly store = inject(Registrants);
  private readonly accounts = inject(Accounts);
  private readonly router = inject(Router);

  @ViewChild('inviteInput') private inviteInput?: ElementRef<HTMLInputElement>;

  protected readonly kindLabel = kindLabel;
  protected readonly identityStatusLabel = identityStatusLabel;
  protected readonly channelLabel = channelLabel;

  protected readonly kindFilter = signal('ทั้งหมด');
  protected readonly identityFilter = signal('ทั้งหมด');
  protected readonly activeFilter = signal('ทั้งหมด');
  protected readonly channelFilter = signal('ทั้งหมด');
  protected readonly dateFrom = signal('');
  protected readonly dateTo = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(DEFAULT_TABLE_PAGE_SIZE);
  protected readonly pageSizeOptions = [...TABLE_PAGE_SIZE_OPTIONS];
  protected readonly sortKey = signal('registeredAt');
  protected readonly sortDir = signal<TableSortDir>('desc');
  protected readonly tick = signal(0);

  protected readonly confirmKind = signal<ConfirmKind>('');
  protected readonly confirmId = signal('');
  protected readonly pendingActive = signal(false);
  protected readonly successOpen = signal(false);
  protected readonly deniedOpen = signal(false);
  protected readonly inviteOpen = signal(false);
  protected readonly inviteSuccessOpen = signal(false);
  protected readonly inviteEmails = signal<string[]>([]);
  protected readonly inviteDraft = signal('');
  protected readonly inviteError = signal('');
  protected readonly inviteSentCount = signal(0);
  protected readonly filterOpen = signal(true);

  protected readonly canInvite = computed(() => {
    const draft = this.inviteDraft().trim();
    if (draft) {
      const parts = this.splitEmails(draft);
      if (!parts.length || parts.some((part) => !emailOk(part))) return false;
    }
    return this.inviteEmails().length > 0 || !!draft;
  });

  protected readonly kindOptions = ['ทั้งหมด', 'นิติบุคคล', 'บุคคลธรรมดา', 'สมาคมการค้า'];
  protected readonly identityOptions = ['ทั้งหมด', 'ยังไม่ยืนยัน', 'ยืนยันแล้ว'];
  protected readonly activeOptions = ['ทั้งหมด', 'เปิดใช้งาน', 'ปิดใช้งาน'];
  protected readonly channelOptions = ['ทั้งหมด', 'Email OTP', 'SSO', 'Admin Verify', 'ThaiID', '—'];

  protected readonly allRows = computed(() => {
    this.tick();
    return this.store.list();
  });

  protected readonly summary = computed(() => {
    const rows = this.allRows();
    return {
      total: rows.length,
      verified: rows.filter((r) => r.identityStatus === 'verified' || r.identityStatus === 'admin_verified').length,
      unverified: rows.filter((r) => r.identityStatus === 'none').length,
    };
  });

  protected readonly filtered = computed(() => {
    this.tick();
    const rows = this.store.list().filter((row) => {
      if (this.kindFilter() !== 'ทั้งหมด' && kindLabel[row.kind] !== this.kindFilter()) return false;
      if (this.identityFilter() === 'ยังไม่ยืนยัน' && row.identityStatus !== 'none') return false;
      if (this.identityFilter() === 'ยืนยันแล้ว' && row.identityStatus === 'none') return false;
      if (this.activeFilter() === 'เปิดใช้งาน' && !row.active) return false;
      if (this.activeFilter() === 'ปิดใช้งาน' && row.active) return false;
      if (this.channelFilter() !== 'ทั้งหมด' && channelLabel[row.identityChannel] !== this.channelFilter()) return false;
      if (!this.inDateRange(row.registeredAt, this.dateFrom(), this.dateTo())) return false;
      return true;
    });
    return sortRows(rows, this.sortKey(), this.sortDir(), {
      id: (row) => row.id,
      name: (row) => row.personName || row.displayName || '',
      kind: (row) => kindLabel[row.kind],
      email: (row) => row.email || '',
      emailStatus: (row) => (row.emailVerified ? 1 : 0),
      identity: (row) => identityStatusLabel[row.identityStatus],
      registeredAt: (row) => row.registeredAt,
      active: (row) => (row.active ? 1 : 0),
    });
  });

  protected readonly pages = computed(() => {
    const total = Math.max(1, Math.ceil(this.filtered().length / this.pageSize()));
    return Array.from({ length: total }, (_, i) => i + 1);
  });

  protected readonly pageRows = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.filtered().slice(start, start + this.pageSize());
  });

  protected setPageSize(value: string): void {
    this.pageSize.set(Number(value) || DEFAULT_TABLE_PAGE_SIZE);
    this.page.set(1);
    this.persistFilters();
  }

  protected toggleSort(key: string): void {
    const next = nextSortState(this.sortKey(), this.sortDir(), key);
    this.sortKey.set(next.key);
    this.sortDir.set(next.dir);
    this.page.set(1);
  }

  protected ariaSort(key: string): 'none' | 'ascending' | 'descending' {
    return ariaSortState(this.sortKey(), this.sortDir(), key);
  }

  protected sortClass(key: string): string {
    if (this.sortKey() !== key) return 'th-sort';
    return this.sortDir() === 'asc' ? 'th-sort th-sort--asc' : 'th-sort th-sort--desc';
  }

  ngOnInit(): void {
    this.restoreFilters();
  }

  protected setFilter(kind: 'kind' | 'identity' | 'active' | 'channel', value: string): void {
    if (kind === 'kind') this.kindFilter.set(value);
    if (kind === 'identity') this.identityFilter.set(value);
    if (kind === 'active') this.activeFilter.set(value);
    if (kind === 'channel') this.channelFilter.set(value);
    this.page.set(1);
    this.persistFilters();
  }

  protected setDateFrom(value: string): void {
    this.dateFrom.set(value);
    this.page.set(1);
    this.persistFilters();
  }

  protected setDateTo(value: string): void {
    this.dateTo.set(value);
    this.page.set(1);
    this.persistFilters();
  }

  protected clearFilters(): void {
    this.kindFilter.set('ทั้งหมด');
    this.identityFilter.set('ทั้งหมด');
    this.activeFilter.set('ทั้งหมด');
    this.channelFilter.set('ทั้งหมด');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.page.set(1);
    this.persistFilters();
  }

  protected toggleFilter(): void {
    this.filterOpen.update((open) => !open);
  }

  protected setPage(value: number): void {
    this.page.set(Math.min(Math.max(1, value), this.pages().length));
    this.persistFilters();
  }

  protected openDetail(id: string): void {
    this.persistFilters();
    void this.router.navigate(['/admin/registrants', id]);
  }

  protected openInvite(): void {
    if (!this.canManage()) {
      this.deniedOpen.set(true);
      return;
    }
    this.resetInviteForm();
    this.inviteOpen.set(true);
    queueMicrotask(() => this.focusInviteInput());
  }

  protected closeInvite(): void {
    this.inviteOpen.set(false);
    this.resetInviteForm();
  }

  protected focusInviteInput(): void {
    this.inviteInput?.nativeElement.focus();
  }

  protected onInviteDraftInput(value: string): void {
    this.inviteDraft.set(value);
    if (this.inviteError()) this.inviteError.set('');
  }

  protected onInviteKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.commitInviteDraft();
      return;
    }
    if (event.key === 'Backspace' && !this.inviteDraft() && this.inviteEmails().length) {
      event.preventDefault();
      this.inviteEmails.update((list) => list.slice(0, -1));
      this.inviteError.set('');
    }
  }

  protected onInvitePaste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    if (!text || !/[,;\s]/.test(text)) return;
    event.preventDefault();
    const merged = `${this.inviteDraft()}${text}`;
    this.inviteDraft.set(merged);
    this.commitInviteDraft();
  }

  protected commitInviteDraft(): void {
    const raw = this.inviteDraft().trim();
    if (!raw) return;
    const parts = this.splitEmails(raw);
    let error = '';
    const leftover: string[] = [];
    const next = [...this.inviteEmails()];
    for (const part of parts) {
      const email = part.toLowerCase();
      if (!emailOk(email)) {
        leftover.push(part);
        error = `รูปแบบอีเมลไม่ถูกต้อง: ${part}`;
        continue;
      }
      if (next.includes(email)) {
        error = `อีเมลนี้ถูกเพิ่มแล้ว: ${email}`;
        continue;
      }
      next.push(email);
    }
    this.inviteEmails.set(next);
    this.inviteDraft.set(leftover.join(', '));
    this.inviteError.set(error);
  }

  protected removeInviteEmail(email: string, event: Event): void {
    event.stopPropagation();
    this.inviteEmails.update((list) => list.filter((item) => item !== email));
    this.inviteError.set('');
  }

  protected submitInvite(): void {
    if (!this.canInvite()) return;
    this.commitInviteDraft();
    const emails = this.inviteEmails();
    if (!emails.length) {
      this.inviteError.set('โปรดระบุอีเมลอย่างน้อย 1 รายการ');
      this.focusInviteInput();
      return;
    }
    if (!this.canManage()) {
      this.closeInvite();
      this.deniedOpen.set(true);
      return;
    }
    this.inviteSentCount.set(emails.length);
    this.closeInvite();
    this.inviteSuccessOpen.set(true);
  }

  private readonly defaultInviteEmails = [
    'phanphon@gmail.com',
    'samida@gmail.com',
    'ss@gmail.com',
    'anna.lee@example.com',
    'malee.s@example.com',
  ] as const;

  private resetInviteForm(): void {
    this.inviteEmails.set([...this.defaultInviteEmails]);
    this.inviteDraft.set('');
    this.inviteError.set('');
  }

  private splitEmails(value: string): string[] {
    return value
      .split(/[,;\s]+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  protected askToggle(row: Registrant): void {
    if (!this.canManage()) {
      this.deniedOpen.set(true);
      return;
    }
    this.confirmKind.set('active');
    this.confirmId.set(row.id);
    this.pendingActive.set(!row.active);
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
    const ok = this.store.setActive(id, this.pendingActive(), actor, '');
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

  protected rowIndex(i: number): number {
    return (this.page() - 1) * this.pageSize() + i + 1;
  }

  protected confirmHeading(): string {
    return this.pendingActive() ? 'ยืนยันการเปิดใช้งานบัญชี' : 'ยืนยันการปิดใช้งานบัญชี';
  }

  protected confirmDetail(): string {
    return this.pendingActive()
      ? 'บัญชีจะกลับมาใช้งานได้ แต่ข้อมูลและประวัติเดิมยังคงอยู่ครบถ้วน'
      : 'การปิดใช้งานจะไม่ลบข้อมูลผู้ลงทะเบียน เพียงระงับการเข้าใช้งานระบบ';
  }

  private canManage(): boolean {
    return this.accounts.role === 'admin';
  }

  private persistFilters(): void {
    const snap: FilterSnap = {
      kindFilter: this.kindFilter(),
      identityFilter: this.identityFilter(),
      activeFilter: this.activeFilter(),
      channelFilter: this.channelFilter(),
      dateFrom: this.dateFrom(),
      dateTo: this.dateTo(),
      page: this.page(),
    };
    sessionStorage.setItem(filterKey, JSON.stringify(snap));
  }

  private restoreFilters(): void {
    try {
      const raw = sessionStorage.getItem(filterKey);
      if (!raw) return;
      const snap = JSON.parse(raw) as FilterSnap;
      this.kindFilter.set(snap.kindFilter || 'ทั้งหมด');
      const identity = snap.identityFilter || 'ทั้งหมด';
      this.identityFilter.set(identity === 'ยืนยันโดย Admin' ? 'ยืนยันแล้ว' : identity);
      const active = snap.activeFilter || 'ทั้งหมด';
      this.activeFilter.set(active === 'Active' ? 'เปิดใช้งาน' : active === 'Inactive' ? 'ปิดใช้งาน' : active);
      this.channelFilter.set(snap.channelFilter || 'ทั้งหมด');
      this.dateFrom.set(snap.dateFrom || '');
      this.dateTo.set(snap.dateTo || '');
      this.page.set(snap.page || 1);
    } catch {
      /* ignore */
    }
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
