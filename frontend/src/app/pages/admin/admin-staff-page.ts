import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { PrefixField } from '../../fields/prefix-field';
import { InputField } from '../../input-field/input-field';
import { DftLoading } from '../../loading/loading';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { StatusTag } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import {
  ariaSortState,
  DEFAULT_TABLE_PAGE_SIZE,
  nextSortState,
  sortRows,
  TABLE_PAGE_SIZE_OPTIONS,
  TableSortDir,
} from '../../shared/table-sort';
import { isSystemLocked, staffAccountLabel, staffAccountTone } from './org-settings-seed';
import { OrgSettingsStore } from './org-settings-store';

@Component({
  selector: 'app-admin-staff-page',
  imports: [TopHeader, SideNav, DftButton, InputField, PrefixField, StatusTag, DftModal, DftLoading],
  templateUrl: './admin-staff-page.html',
  styleUrls: ['./admin-users-page.css', './admin-org-settings-page.css', './admin-staff-page.css'],
})
export class AdminStaffPage implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private sectionLoadTimer: ReturnType<typeof setTimeout> | null = null;
  private pageLoadTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly pageLoading = signal(true);
  protected readonly sectionLoading = signal(false);
  protected readonly filterOpen = signal(false);
  protected readonly queryDraft = signal('');
  protected readonly statusDraft = signal('ทั้งหมด');
  protected readonly query = signal('');
  protected readonly statusFilter = signal('ทั้งหมด');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(DEFAULT_TABLE_PAGE_SIZE);
  protected readonly pageSizeOptions = [...TABLE_PAGE_SIZE_OPTIONS];
  protected readonly sortKey = signal('name');
  protected readonly sortDir = signal<TableSortDir>('asc');
  protected readonly statusOptions = ['ทั้งหมด', 'เปิดใช้', 'รอเปิดใช้งาน', 'ระงับ'];

  protected readonly deleteOpen = signal(false);
  protected readonly deleteKey = signal('');
  protected readonly deleteLabel = signal('');

  constructor(protected readonly store: OrgSettingsStore) {
    this.destroyRef.onDestroy(() => {
      if (this.pageLoadTimer) clearTimeout(this.pageLoadTimer);
      if (this.sectionLoadTimer) clearTimeout(this.sectionLoadTimer);
    });
  }

  ngOnInit(): void {
    this.pageLoadTimer = setTimeout(() => this.pageLoading.set(false), 500);
  }

  protected roleLabel(code: string | undefined | null): string {
    const value = (code || '').trim();
    if (!value) return '—';
    return this.store.systemRoles().find((row) => row.code === value)?.labelTh || value;
  }

  protected accountLabel(row: { accountStatus?: 'pending_activation' | 'active' | 'suspended'; active: boolean }): string {
    return staffAccountLabel(row.accountStatus, row.active);
  }

  protected accountTone(row: { accountStatus?: 'pending_activation' | 'active' | 'suspended'; active: boolean }): 'success' | 'warning' | 'neutral' {
    return staffAccountTone(row.accountStatus, row.active);
  }

  protected displayName(row: { prefix?: string; name: string }): string {
    return [row.prefix, row.name].filter(Boolean).join(' ');
  }

  protected toggleFilter(): void {
    this.filterOpen.update((open) => !open);
  }

  protected setQueryDraft(value: string): void {
    this.queryDraft.set(value);
  }

  protected setStatusDraft(value: string): void {
    this.statusDraft.set(value);
  }

  protected applyFilters(): void {
    this.query.set(this.queryDraft().trim());
    this.statusFilter.set(this.statusDraft() || 'ทั้งหมด');
    this.page.set(1);
    this.runSectionLoading();
  }

  protected clearFilters(): void {
    this.queryDraft.set('');
    this.statusDraft.set('ทั้งหมด');
    this.query.set('');
    this.statusFilter.set('ทั้งหมด');
    this.page.set(1);
    this.runSectionLoading();
  }

  protected onFilterKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.applyFilters();
    }
  }

  protected setPageSize(value: string): void {
    this.pageSize.set(Number(value) || DEFAULT_TABLE_PAGE_SIZE);
    this.page.set(1);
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

  protected setPage(value: number): void {
    this.page.set(Math.max(1, value));
  }

  protected canDelete(id: string): boolean {
    return !isSystemLocked('staff', id);
  }

  private matchStatus(row: { accountStatus?: 'pending_activation' | 'active' | 'suspended'; active: boolean }): boolean {
    const filter = this.statusFilter();
    const label = this.accountLabel(row);
    if (filter === 'ทั้งหมด') return true;
    return label === filter;
  }

  private matchQuery(...parts: Array<string | undefined | null>): boolean {
    const q = this.query().trim().toLowerCase();
    if (!q) return true;
    return parts.join(' ').toLowerCase().includes(q);
  }

  private paginate<T>(rows: T[]): T[] {
    const start = (this.page() - 1) * this.pageSize();
    return rows.slice(start, start + this.pageSize());
  }

  private pageCount(total: number): number[] {
    const pages = Math.max(1, Math.ceil(total / this.pageSize()));
    return Array.from({ length: pages }, (_, i) => i + 1);
  }

  private runSectionLoading(): void {
    this.sectionLoading.set(true);
    if (this.sectionLoadTimer) clearTimeout(this.sectionLoadTimer);
    this.sectionLoadTimer = setTimeout(() => this.sectionLoading.set(false), 380);
  }

  protected readonly staffFiltered = computed(() =>
    sortRows(
      this.store
        .staff()
        .filter(
          (row) =>
            this.matchStatus(row) &&
            this.matchQuery(
              row.employeeCode,
              row.prefix,
              row.name,
              row.title,
              row.orgCode,
              row.workGroupCode,
              row.systemRole,
              this.roleLabel(row.systemRole),
              row.username,
              row.email,
              row.phone,
              row.mobile,
              this.accountLabel(row),
            ),
        ),
      this.sortKey(),
      this.sortDir(),
      {
        code: (row) => row.employeeCode || '',
        name: (row) => this.displayName(row),
        title: (row) => row.title,
        org: (row) => this.store.orgName(row.orgCode),
        work: (row) => (row.workGroupCode ? this.store.orgName(row.workGroupCode) : ''),
        role: (row) => this.roleLabel(row.systemRole),
        status: (row) => this.accountLabel(row),
      },
    ),
  );
  protected readonly staffPage = computed(() => this.paginate(this.staffFiltered()));
  protected readonly staffPages = computed(() => this.pageCount(this.staffFiltered().length));

  protected rowIndex(i: number): number {
    return (this.page() - 1) * this.pageSize() + i + 1;
  }

  protected openAdd(): void {
    void this.router.navigateByUrl('/admin/staff/new');
  }

  protected openDetail(id: string): void {
    void this.router.navigate(['/admin/staff', id]);
  }

  protected openEdit(id: string): void {
    void this.router.navigate(['/admin/staff', id, 'edit']);
  }

  protected askDelete(id: string, name: string): void {
    this.deleteKey.set(id);
    this.deleteLabel.set(name);
    this.deleteOpen.set(true);
  }

  protected onDeleteModal(label: string): void {
    if (label === 'ยกเลิก' || label === 'ปิด') {
      this.deleteOpen.set(false);
      return;
    }
    if (label !== 'ลบข้อมูล') return;
    const error = this.store.removeStaff(this.deleteKey());
    if (error) this.store.flashMessage(error);
    this.deleteOpen.set(false);
  }

  protected exportCsv(): void {
    const headers = [
      'รหัสบุคลากร',
      'คำนำหน้า',
      'ชื่อ',
      'ตำแหน่ง',
      'หน่วยงาน',
      'กลุ่มงาน',
      'บทบาท',
      'ชื่อผู้ใช้',
      'อีเมล',
      'โทรศัพท์',
      'มือถือ',
      'หัวหน้ากลุ่ม',
      'สถานะบัญชี',
    ];
    const rows = this.staffFiltered().map((row) => [
      row.employeeCode || '',
      row.prefix || '',
      row.name,
      row.title,
      row.orgCode,
      row.workGroupCode,
      this.roleLabel(row.systemRole),
      row.username || '',
      row.email || '',
      row.phone || '',
      row.mobile || '',
      row.isGroupLead ? 'หัวหน้ากลุ่ม' : '—',
      this.accountLabel(row),
    ]);
    const escape = (value: string) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((line) => line.map(escape).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'staff.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  protected goOrgSettings(): void {
    void this.router.navigateByUrl('/admin/org-settings');
  }
}
