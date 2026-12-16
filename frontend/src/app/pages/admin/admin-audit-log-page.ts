import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DftButton } from '../../button/button';
import { PrefixField } from '../../fields/prefix-field';
import { InputField } from '../../input-field/input-field';
import { DftLoading } from '../../loading/loading';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag } from '../../status-tag/status-tag';
import { Tabs } from '../../tabs/tabs';
import { TopHeader } from '../../top-header/top-header';
import {
  AuditEntry,
  AuditKind,
  auditCategoryLabel,
  auditKindLabel,
  auditResultLabel,
  clearAuditLog,
  formatAuditAt,
  readAuditLog,
  subscribeAudit,
} from '../../audit/audit-log';
import {
  IntegrationEntry,
  IntegrationSystem,
  clearIntegrationLog,
  integrationSystemLabel,
  readIntegrationLog,
  subscribeIntegration,
} from '../../audit/integration-log';
import {
  ariaSortState,
  DEFAULT_TABLE_PAGE_SIZE,
  nextSortState,
  sortRows,
  TABLE_PAGE_SIZE_OPTIONS,
  TableSortDir,
} from '../../shared/table-sort';

type TabId = 'all' | 'login' | 'action' | 'integration';

@Component({
  selector: 'app-admin-audit-log-page',
  imports: [TopHeader, SideNav, DftButton, InputField, PrefixField, StatusTag, Tabs, DftLoading],
  templateUrl: './admin-audit-log-page.html',
  styleUrls: ['./admin-users-page.css', './admin-org-settings-page.css', './admin-audit-log-page.css'],
})
export class AdminAuditLogPage implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pageLoading = signal(true);
  protected readonly sectionLoading = signal(false);
  protected readonly filterOpen = signal(true);
  protected readonly rows = signal<AuditEntry[]>([]);
  protected readonly integrateRows = signal<IntegrationEntry[]>([]);
  protected readonly tab = signal<TabId>('all');
  protected readonly queryDraft = signal('');
  protected readonly categoryDraft = signal('ทั้งหมด');
  protected readonly resultDraft = signal('ทั้งหมด');
  protected readonly systemDraft = signal('ทั้งหมด');
  protected readonly query = signal('');
  protected readonly categoryFilter = signal('ทั้งหมด');
  protected readonly resultFilter = signal('ทั้งหมด');
  protected readonly systemFilter = signal('ทั้งหมด');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(DEFAULT_TABLE_PAGE_SIZE);
  protected readonly pageSizeOptions = [...TABLE_PAGE_SIZE_OPTIONS];
  protected readonly sortKey = signal('at');
  protected readonly sortDir = signal<TableSortDir>('desc');
  protected readonly detail = signal<IntegrationEntry | null>(null);

  protected readonly categoryOptions = ['ทั้งหมด', ...Object.values(auditCategoryLabel)];
  protected readonly resultOptions = ['ทั้งหมด', 'สำเร็จ', 'ไม่สำเร็จ', 'ข้อมูล'];
  protected readonly systemOptions = ['ทั้งหมด', ...Object.values(integrationSystemLabel)];
  protected readonly formatAt = formatAuditAt;
  protected readonly kindLabel = auditKindLabel;
  protected readonly resultLabel = auditResultLabel;
  protected readonly systemLabel = integrationSystemLabel;

  protected readonly tabLabels = computed(() => {
    const all = this.rows().length;
    const login = this.rows().filter((row) => row.kind === 'login' || row.kind === 'logout').length;
    const action = this.rows().filter((row) => row.kind === 'action').length;
    const integrate = this.integrateRows().length;
    return [`ทั้งหมด (${all})`, `เข้าสู่ระบบ (${login})`, `การกระทำ (${action})`, `เชื่อมต่อระบบ (${integrate})`];
  });

  protected readonly showingIntegrate = computed(() => this.tab() === 'integration');

  protected readonly filtered = computed(() => {
    const tab = this.tab();
    const q = this.query().toLowerCase();
    const cat = this.categoryFilter();
    const res = this.resultFilter();
    let list = this.rows();
    if (tab === 'login') list = list.filter((row) => row.kind === 'login' || row.kind === 'logout');
    if (tab === 'action') list = list.filter((row) => row.kind === 'action');
    if (tab === 'integration') return [];
    if (cat !== 'ทั้งหมด') {
      list = list.filter((row) => (auditCategoryLabel[row.category] || row.category) === cat);
    }
    if (res !== 'ทั้งหมด') {
      list = list.filter((row) => auditResultLabel(row.result) === res);
    }
    if (q) {
      list = list.filter((row) =>
        [row.actorUsername, row.actorName, row.actorRole, row.action, row.target, row.detail, row.path, row.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
    }
    return sortRows(list, this.sortKey(), this.sortDir(), {
      at: (row) => row.at,
      kind: (row) => row.kind,
      category: (row) => row.category,
      action: (row) => row.action,
      actor: (row) => row.actorName || row.actorUsername,
      result: (row) => row.result,
      target: (row) => row.target || '',
    });
  });

  protected readonly filteredIntegrate = computed(() => {
    const q = this.query().toLowerCase();
    const sys = this.systemFilter();
    const res = this.resultFilter();
    let list = this.integrateRows();
    if (sys !== 'ทั้งหมด') {
      list = list.filter((row) => integrationSystemLabel[row.system] === sys);
    }
    if (res === 'สำเร็จ') list = list.filter((row) => row.ok);
    if (res === 'ไม่สำเร็จ') list = list.filter((row) => !row.ok);
    if (q) {
      list = list.filter((row) =>
        [row.endpoint, row.method, row.summary, row.actorName, row.actorUsername, row.correlationId, JSON.stringify(row.request.body), JSON.stringify(row.response.body)]
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
    }
    return sortRows(list, this.sortKey(), this.sortDir(), {
      at: (row) => row.at,
      system: (row) => row.system,
      method: (row) => row.method,
      endpoint: (row) => row.endpoint,
      status: (row) => row.statusCode,
      duration: (row) => row.durationMs,
      actor: (row) => row.actorName || row.actorUsername,
    });
  });

  protected readonly totalPages = computed(() => {
    const count = this.showingIntegrate() ? this.filteredIntegrate().length : this.filtered().length;
    return Math.max(1, Math.ceil(count / this.pageSize()));
  });

  protected readonly pageRows = computed(() => {
    const size = this.pageSize();
    const start = (this.page() - 1) * size;
    return this.filtered().slice(start, start + size);
  });

  protected readonly pageIntegrateRows = computed(() => {
    const size = this.pageSize();
    const start = (this.page() - 1) * size;
    return this.filteredIntegrate().slice(start, start + size);
  });

  ngOnInit(): void {
    this.reload();
    const unsubA = subscribeAudit(() => this.reload());
    const unsubI = subscribeIntegration(() => this.reload());
    this.destroyRef.onDestroy(() => {
      unsubA();
      unsubI();
    });
    setTimeout(() => this.pageLoading.set(false), 400);
  }

  protected reload(): void {
    this.rows.set(readAuditLog());
    this.integrateRows.set(readIntegrationLog());
  }

  protected setTab(index: number): void {
    const next: TabId = index === 1 ? 'login' : index === 2 ? 'action' : index === 3 ? 'integration' : 'all';
    this.tab.set(next);
    this.page.set(1);
    this.detail.set(null);
  }

  protected toggleFilter(): void {
    this.filterOpen.update((open) => !open);
  }

  protected applyFilters(): void {
    this.query.set(this.queryDraft().trim());
    this.categoryFilter.set(this.categoryDraft());
    this.resultFilter.set(this.resultDraft());
    this.systemFilter.set(this.systemDraft());
    this.page.set(1);
    this.sectionLoading.set(true);
    setTimeout(() => this.sectionLoading.set(false), 280);
  }

  protected clearFilters(): void {
    this.queryDraft.set('');
    this.categoryDraft.set('ทั้งหมด');
    this.resultDraft.set('ทั้งหมด');
    this.systemDraft.set('ทั้งหมด');
    this.query.set('');
    this.categoryFilter.set('ทั้งหมด');
    this.resultFilter.set('ทั้งหมด');
    this.systemFilter.set('ทั้งหมด');
    this.page.set(1);
  }

  protected onFilterKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.applyFilters();
    }
  }

  protected toggleSort(key: string): void {
    const next = nextSortState(this.sortKey(), this.sortDir(), key);
    this.sortKey.set(next.key);
    this.sortDir.set(next.dir);
  }

  protected sortClass(key: string): string {
    return this.sortKey() === key ? `th-sort th-sort--${this.sortDir()}` : 'th-sort';
  }

  protected ariaSort(key: string): 'none' | 'ascending' | 'descending' {
    return ariaSortState(this.sortKey(), this.sortDir(), key);
  }

  protected setPageSize(value: string): void {
    this.pageSize.set(Number(value) || DEFAULT_TABLE_PAGE_SIZE);
    this.page.set(1);
  }

  protected prevPage(): void {
    this.page.update((n) => Math.max(1, n - 1));
  }

  protected nextPage(): void {
    this.page.update((n) => Math.min(this.totalPages(), n + 1));
  }

  protected categoryOf(row: AuditEntry): string {
    return auditCategoryLabel[row.category] || row.category;
  }

  protected toneOf(row: AuditEntry): 'success' | 'warning' | 'neutral' | 'danger' | 'info' {
    if (row.result === 'success') return 'success';
    if (row.result === 'failure') return 'danger';
    return 'info';
  }

  protected kindTone(kind: AuditKind): 'success' | 'warning' | 'neutral' | 'info' {
    if (kind === 'login') return 'info';
    if (kind === 'logout') return 'neutral';
    return 'warning';
  }

  protected openDetail(row: IntegrationEntry): void {
    this.detail.set(row);
  }

  protected closeDetail(): void {
    this.detail.set(null);
  }

  protected pretty(value: unknown): string {
    try {
      return JSON.stringify(value ?? null, null, 2);
    } catch {
      return String(value);
    }
  }

  protected exportCsv(): void {
    if (this.showingIntegrate()) {
      const header = ['เวลา', 'ระบบ', 'ทิศทาง', 'method', 'endpoint', 'status', 'ms', 'correlation', 'ผู้ใช้', 'สรุป'];
      const lines = this.filteredIntegrate().map((row) =>
        [formatAuditAt(row.at), integrationSystemLabel[row.system], row.direction, row.method, row.endpoint, row.statusCode, row.durationMs, row.correlationId, row.actorUsername, row.summary]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(','),
      );
      this.downloadCsv(`dft-integration-log-${Date.now()}.csv`, [header.join(','), ...lines].join('\n'));
      return;
    }
    const header = ['เวลา', 'ประเภท', 'หมวด', 'การกระทำ', 'ผล', 'ผู้ใช้', 'ชื่อ', 'บทบาท', 'เป้าหมาย', 'รายละเอียด', 'path'];
    const lines = this.filtered().map((row) =>
      [
        formatAuditAt(row.at),
        auditKindLabel(row.kind),
        this.categoryOf(row),
        row.action,
        auditResultLabel(row.result),
        row.actorUsername,
        row.actorName,
        row.actorRole,
        row.target || '',
        row.detail || '',
        row.path || '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(','),
    );
    this.downloadCsv(`dft-audit-log-${Date.now()}.csv`, [header.join(','), ...lines].join('\n'));
  }

  private downloadCsv(name: string, body: string): void {
    const blob = new Blob([body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  protected resetSeed(): void {
    clearAuditLog();
    clearIntegrationLog();
    this.reload();
    this.page.set(1);
    this.detail.set(null);
  }

  protected systemOf(code: IntegrationSystem): string {
    return integrationSystemLabel[code];
  }
}
