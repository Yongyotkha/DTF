import { AfterViewInit, Component, Input, OnChanges, SimpleChanges, computed, DestroyRef, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { PrefixField } from '../../fields/prefix-field';
import { InputField } from '../../input-field/input-field';
import { DftLoading } from '../../loading/loading';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { StatusTag } from '../../status-tag/status-tag';
import { Tabs } from '../../tabs/tabs';
import { TopHeader } from '../../top-header/top-header';
import {
  BodyType,
  ExternalParty,
  FormMeasureMap,
  InterestPurpose,
  OrgUnit,
  OrgUnitType,
  PartyType,
  Position,
  ProxyPower,
  SeatTemplate,
  SystemLockKind,
  SystemRole,
  interestKindLabel,
  isSystemLocked,
  orgTypeLabel,
} from './org-settings-seed';
import { OrgSettingsStore } from './org-settings-store';
import {
  ariaSortState,
  DEFAULT_TABLE_PAGE_SIZE,
  nextSortState,
  sortRows,
  TABLE_PAGE_SIZE_OPTIONS,
  TableSortDir,
} from '../../shared/table-sort';

type SectionKey =
  | 'overview'
  | 'ministry'
  | 'org'
  | 'work'
  | 'position'
  | 'role'
  | 'body'
  | 'seat'
  | 'proxy'
  | 'party'
  | 'purpose'
  | 'external'
  | 'form';

/** แท็บหน้าองค์กร (เฉพาะโครงสร้าง/บทบาท) */
type OrgNavKey = 'overview' | 'chart' | 'structure' | 'position' | 'role';
/** ส่วนที่ฝังใน hub แบบคำขอและมาตรการ */
export type MasterEmbedKey = 'body' | 'applicant' | 'party' | 'external';
type NavKey = OrgNavKey | MasterEmbedKey;

type FormMode = 'add' | 'edit';

type OrgChartPerson = { id: string; name: string; title: string; lead: boolean; role: string };
type OrgChartNode = {
  id: string;
  code: string;
  label: string;
  kind: 'ministry' | OrgUnitType;
  typeLabel: string;
  measureText: string;
  people: OrgChartPerson[];
  children: OrgChartNode[];
};

@Component({
  selector: 'app-admin-org-settings-page',
  imports: [TopHeader, SideNav, DftButton, InputField, PrefixField, Tabs, StatusTag, DftModal, DftLoading],
  templateUrl: './admin-org-settings-page.html',
  styleUrls: ['./admin-users-page.css', './admin-org-settings-page.css'],
  host: {
    '[class.org-settings--embed]': 'isEmbed()',
  },
})
export class AdminOrgSettingsPage implements OnInit, OnChanges, AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private sectionLoadTimer: ReturnType<typeof setTimeout> | null = null;
  private pageLoadTimer: ReturnType<typeof setTimeout> | null = null;
  @ViewChild('sectionTabsScroll') private sectionTabsScroll?: ElementRef<HTMLElement>;

  /** ฝังตารางใน hub แบบคำขอและมาตรการ — ไม่แสดงโครงหน้าองค์กร */
  @Input() embedSection: MasterEmbedKey | '' = '';

  protected readonly sectionLabels = [
    'ภาพรวม',
    'แผนผังองค์กร',
    'โครงสร้างองค์กร',
    'ตำแหน่ง',
    'บทบาทในระบบ',
  ];

  protected readonly tabsScrollLeft = signal(false);
  protected readonly tabsScrollRight = signal(false);

  private readonly navKeys: OrgNavKey[] = [
    'overview',
    'chart',
    'structure',
    'position',
    'role',
  ];

  protected readonly embedKey = signal<MasterEmbedKey | null>(null);

  /** ย่อ/ขยายโหนดในแผนผัง */
  protected readonly chartCollapsed = signal<Record<string, boolean>>({});

  protected readonly section = signal(0);
  /** ค่าที่พิมพ์ในฟอร์ม — ยังไม่กรองจนกดค้นหา */
  protected readonly queryDraft = signal('');
  protected readonly statusDraft = signal('ทั้งหมด');
  /** ค่าที่ใช้กรองจริงหลังกดค้นหา */
  protected readonly query = signal('');
  protected readonly statusFilter = signal('ทั้งหมด');
  protected readonly filterOpen = signal(false);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(DEFAULT_TABLE_PAGE_SIZE);
  protected readonly pageSizeOptions = [...TABLE_PAGE_SIZE_OPTIONS];
  protected readonly sortKey = signal('');
  protected readonly sortDir = signal<TableSortDir>('asc');
  protected readonly statusOptions = ['ทั้งหมด', 'เปิดใช้', 'ปิดใช้'];
  protected readonly bodyPick = signal('tdc');
  protected readonly orgTypeLabel = orgTypeLabel;
  protected readonly interestKindLabel = interestKindLabel;

  protected readonly formOpen = signal(false);
  protected readonly formMode = signal<FormMode>('add');
  protected readonly formKind = signal<SectionKey>('ministry');
  protected readonly formError = signal('');
  protected readonly draft = signal<Record<string, string>>({});
  protected readonly editKey = signal('');

  protected readonly deleteOpen = signal(false);
  protected readonly deleteKind = signal<SectionKey>('ministry');
  protected readonly deleteKey = signal('');
  protected readonly deleteSort = signal(0);
  protected readonly deleteLabel = signal('');

  /** ตัวอย่าง loading เต็มหน้า — หน้าอื่นเรียก app-loading mode="page" แบบเดียวกัน */
  protected readonly pageLoading = signal(true);
  /** ตัวอย่าง loading รายส่วน — หน้าอื่นเรียก app-loading mode="section" ใน .loading-host */
  protected readonly sectionLoading = signal(false);

  protected readonly typeOptions = ['กรม / สำนักงาน', 'กอง / สำนัก', 'กลุ่มงาน', 'หน่วยงานภายนอก', 'อื่น ๆ'];
  protected readonly kindOptions = ['อุตสาหกรรมภายใน', 'ผู้นำเข้า', 'ผู้ส่งออก', 'หน่วยงานที่เกี่ยวข้อง'];
  protected readonly filingOptions = ['ใหม่', 'ทบทวน'];
  protected readonly yesNo = ['ไม่', 'ใช่'];
  protected readonly audienceOptions = ['ภายใน', 'คณะ', 'นอก', 'ผู้ยื่น'];
  protected readonly measureOptions = ['AD', 'CVD', 'SG', 'AC', 'AD,CVD', 'AD,CVD,SG', 'AD,CVD,SG,AC', ''];

  protected readonly navOpen = signal('จัดการผู้ใช้งาน');
  protected readonly navActive = signal('ตั้งค่าองค์กร ตำแหน่งและบทบาทในระบบ');

  constructor(
    protected readonly store: OrgSettingsStore,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {
    const onResize = () => this.syncSectionScroll();
    window.addEventListener('resize', onResize);
    this.destroyRef.onDestroy(() => {
      if (this.pageLoadTimer) clearTimeout(this.pageLoadTimer);
      if (this.sectionLoadTimer) clearTimeout(this.sectionLoadTimer);
      window.removeEventListener('resize', onResize);
    });
  }

  protected isEmbed(): boolean {
    return !!this.embedKey();
  }

  /** คีย์ส่วนที่กำลังแสดง (รองรับโหมดฝัง) */
  protected activeKey(): NavKey {
    return this.embedKey() ?? this.navKeys[this.section()] ?? 'overview';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['embedSection']) {
      const key = this.embedSection;
      this.embedKey.set(key === 'body' || key === 'applicant' || key === 'party' || key === 'external' ? key : null);
      if (this.embedKey()) {
        this.page.set(1);
        this.pageLoading.set(false);
        this.runSectionLoading();
      }
    }
  }

  ngOnInit(): void {
    if (this.embedSection) {
      this.embedKey.set(this.embedSection);
      this.pageLoading.set(false);
      return;
    }
    const sub = this.route.queryParamMap.subscribe((params) => {
      const section = String(params.get('section') ?? '');
      if (section === 'form' || section === 'body' || section === 'applicant' || section === 'party' || section === 'external') {
        const tab = section === 'form' ? 'map' : section;
        void this.router.navigate(['/admin/form-measure-map'], { queryParams: { tab } });
        return;
      }
      this.applySectionKey(section, false);
      queueMicrotask(() => this.syncSectionScroll());
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
    this.pageLoadTimer = setTimeout(() => this.pageLoading.set(false), 650);
  }

  /** เปิดหน้าแบบคำขอและมาตรการ */
  protected goFormMeasureMap(tab = 'map'): void {
    void this.router.navigate(['/admin/form-measure-map'], { queryParams: tab === 'map' ? {} : { tab } });
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => this.syncSectionScroll());
  }

  protected currentNav(): NavKey {
    return this.activeKey();
  }

  /** เปิดหน้าจัดการบุคลากร (แยกจากแท็บนี้) */
  protected goStaff(): void {
    void this.router.navigateByUrl('/admin/staff');
  }

  protected setSection(index: number): void {
    this.section.set(index);
    this.queryDraft.set('');
    this.statusDraft.set('ทั้งหมด');
    this.query.set('');
    this.statusFilter.set('ทั้งหมด');
    this.sortKey.set('');
    this.sortDir.set('asc');
    this.page.set(1);
    this.syncNavForIndex(index);
    const key = this.navKeys[index] ?? 'overview';
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { section: key === 'overview' ? null : key },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    this.runSectionLoading();
    queueMicrotask(() => this.syncSectionScroll());
  }

  private applySectionKey(section: string, syncUrl: boolean): void {
    const index = Math.max(0, this.navKeys.indexOf(section as OrgNavKey));
    const next = section && this.navKeys.includes(section as OrgNavKey) ? index : 0;
    this.section.set(next);
    this.syncNavForIndex(next);
    if (syncUrl) {
      const key = this.navKeys[this.section()] ?? 'overview';
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { section: key === 'overview' ? null : key },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  private syncNavForIndex(_index: number): void {
    this.navOpen.set('จัดการผู้ใช้งาน');
    this.navActive.set('ตั้งค่าองค์กร ตำแหน่งและบทบาทในระบบ');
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

  private withSort<T>(rows: readonly T[], getters: Record<string, (row: T) => string | number | boolean>): T[] {
    return sortRows(rows, this.sortKey(), this.sortDir(), getters);
  }

  protected syncSectionScroll(): void {
    const el = this.sectionTabsScroll?.nativeElement;
    if (!el) {
      this.tabsScrollLeft.set(false);
      this.tabsScrollRight.set(false);
      return;
    }
    this.tabsScrollLeft.set(el.scrollLeft > 1);
    this.tabsScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }

  protected scrollSections(direction: -1 | 1): void {
    const el = this.sectionTabsScroll?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(180, el.clientWidth * 0.45), behavior: 'smooth' });
    setTimeout(() => this.syncSectionScroll(), 220);
  }

  /** จำลองโหลดรายส่วนเมื่อสลับแท็บ — หน้าอื่นใช้ pattern เดียวกันกับ API จริงได้ */
  private runSectionLoading(): void {
    if (this.currentNav() === 'overview' || this.currentNav() === 'chart') {
      this.sectionLoading.set(false);
      return;
    }
    this.sectionLoading.set(true);
    if (this.sectionLoadTimer) clearTimeout(this.sectionLoadTimer);
    this.sectionLoadTimer = setTimeout(() => this.sectionLoading.set(false), 420);
  }

  /** รายการตั้งต้นที่จำเป็นต่อระบบไม่มีปุ่มลบ */
  protected canDelete(kind: SystemLockKind, key: string, sort = 0): boolean {
    return !isSystemLocked(kind, key, sort);
  }

  protected setQueryDraft(value: string): void {
    this.queryDraft.set(value);
  }

  protected setStatusDraft(value: string): void {
    this.statusDraft.set(value);
  }

  /** กดปุ่มค้นหา — ค่อยยิงกรอง (ลด request ระหว่างพิมพ์) */
  protected applyFilters(): void {
    this.query.set(this.queryDraft().trim());
    this.statusFilter.set(this.statusDraft() || 'ทั้งหมด');
    this.page.set(1);
    this.runSectionLoading();
  }

  protected setPageSize(value: string): void {
    const size = Number(value) || DEFAULT_TABLE_PAGE_SIZE;
    this.pageSize.set(size);
    this.page.set(1);
  }

  protected setPage(value: number): void {
    this.page.set(Math.max(1, value));
  }

  protected toggleFilter(): void {
    this.filterOpen.update((open) => !open);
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

  protected setBodyPick(code: string): void {
    this.bodyPick.set(code);
    this.page.set(1);
  }

  protected setDraft(key: string, value: string): void {
    this.draft.update((row) => ({ ...row, [key]: value }));
  }

  protected measureText(scope: string[]): string {
    return scope?.length ? scope.join(', ') : '—';
  }

  protected activeTone(active: boolean): 'success' | 'neutral' {
    return active ? 'success' : 'neutral';
  }

  protected activeLabel(active: boolean): string {
    return active ? 'เปิดใช้' : 'ปิดใช้';
  }

  protected matchStatus(active: boolean): boolean {
    const filter = this.statusFilter();
    if (filter === 'เปิดใช้') return active;
    if (filter === 'ปิดใช้') return !active;
    return true;
  }

  protected matchQuery(...parts: Array<string | undefined | null>): boolean {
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

  protected readonly ministriesFiltered = computed(() =>
    this.withSort(
      this.store.ministries().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.nameTh)),
      {
        code: (row) => row.code,
        name: (row) => row.nameTh,
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly ministriesPage = computed(() => this.paginate(this.ministriesFiltered()));
  protected readonly ministriesPages = computed(() => this.pageCount(this.ministriesFiltered().length));

  protected readonly orgFiltered = computed(() =>
    this.withSort(
      this.store
        .orgUnits()
        .filter((row) => row.type !== 'work_group')
        .filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.nameTh, row.ministryCode, row.parentCode, orgTypeLabel[row.type], ...(row.measureScope ?? []))),
      {
        code: (row) => row.code,
        name: (row) => row.nameTh,
        ministry: (row) => row.ministryCode,
        parent: (row) => row.parentCode || '',
        type: (row) => orgTypeLabel[row.type],
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly orgPage = computed(() => this.paginate(this.orgFiltered()));
  protected readonly orgPages = computed(() => this.pageCount(this.orgFiltered().length));

  protected readonly workFiltered = computed(() =>
    this.withSort(
      this.store
        .workGroups()
        .filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.nameTh, row.alias, row.parentCode, ...(row.measureScope ?? []))),
      {
        code: (row) => row.code,
        name: (row) => row.nameTh,
        parent: (row) => row.parentCode || '',
        alias: (row) => row.alias || '',
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly workPage = computed(() => this.paginate(this.workFiltered()));
  protected readonly workPages = computed(() => this.pageCount(this.workFiltered().length));

  protected readonly positionsFiltered = computed(() =>
    this.withSort(
      this.store
        .positions()
        .filter(
          (row) =>
            this.matchStatus(row.active) &&
            this.matchQuery(row.code, row.titleTh, row.orgCode, row.defaultRole, this.roleLabel(row.defaultRole)),
        ),
      {
        code: (row) => row.code,
        name: (row) => row.titleTh,
        org: (row) => row.orgCode,
        role: (row) => this.roleLabel(row.defaultRole),
        lead: (row) => (row.isGroupLead ? 1 : 0),
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly positionsPage = computed(() => this.paginate(this.positionsFiltered()));
  protected readonly positionsPages = computed(() => this.pageCount(this.positionsFiltered().length));

  protected readonly rolesFiltered = computed(() =>
    this.withSort(
      this.store.systemRoles().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.labelTh, row.audience, row.homeRoute)),
      {
        code: (row) => row.code,
        name: (row) => row.labelTh,
        audience: (row) => row.audience,
        home: (row) => row.homeRoute,
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly rolesPage = computed(() => this.paginate(this.rolesFiltered()));
  protected readonly rolesPages = computed(() => this.pageCount(this.rolesFiltered().length));

  protected readonly bodiesFiltered = computed(() =>
    this.withSort(
      this.store.bodyTypes().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.labelTh, row.chairRule, ...(row.measureScope ?? []))),
      {
        code: (row) => row.code,
        name: (row) => row.labelTh,
        chair: (row) => row.chairRule,
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly bodiesPage = computed(() => this.paginate(this.bodiesFiltered()));
  protected readonly bodiesPages = computed(() => this.pageCount(this.bodiesFiltered().length));

  protected readonly seatsFiltered = computed(() =>
    this.withSort(
      this.store.seatsOf(this.bodyPick()).filter((row) => this.matchQuery(String(row.sort), row.titleTh, row.bodyCode)),
      {
        sort: (row) => row.sort,
        name: (row) => row.titleTh,
      },
    ),
  );
  protected readonly seatsPage = computed(() => this.paginate(this.seatsFiltered()));
  protected readonly seatsPages = computed(() => this.pageCount(this.seatsFiltered().length));

  protected readonly proxyFiltered = computed(() =>
    this.withSort(
      this.store.proxyPowers().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.labelTh, ...(row.appliesTo ?? []))),
      {
        code: (row) => row.code,
        name: (row) => row.labelTh,
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly proxyPage = computed(() => this.paginate(this.proxyFiltered()));
  protected readonly proxyPages = computed(() => this.pageCount(this.proxyFiltered().length));

  protected readonly partyFiltered = computed(() =>
    this.withSort(
      this.store.partyTypes().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.labelTh, interestKindLabel[row.interestKind], row.measureHint)),
      {
        code: (row) => row.code,
        name: (row) => row.labelTh,
        kind: (row) => interestKindLabel[row.interestKind],
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly partyPage = computed(() => this.paginate(this.partyFiltered()));
  protected readonly partyPages = computed(() => this.pageCount(this.partyFiltered().length));

  protected readonly purposeFiltered = computed(() =>
    this.withSort(
      this.store.interestPurposes().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.labelTh)),
      {
        code: (row) => row.code,
        name: (row) => row.labelTh,
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly purposePage = computed(() => this.paginate(this.purposeFiltered()));
  protected readonly purposePages = computed(() => this.pageCount(this.purposeFiltered().length));

  protected readonly externalFiltered = computed(() =>
    this.withSort(
      this.store.externalParties().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.code, row.labelTh, row.orgCode, row.systemRole)),
      {
        code: (row) => row.code,
        name: (row) => row.labelTh,
        org: (row) => row.orgCode,
        role: (row) => row.systemRole,
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly externalPage = computed(() => this.paginate(this.externalFiltered()));
  protected readonly externalPages = computed(() => this.pageCount(this.externalFiltered().length));

  protected readonly formFiltered = computed(() =>
    this.withSort(
      this.store.formMaps().filter((row) => this.matchStatus(row.active) && this.matchQuery(row.formCode, row.filingKind, row.typicalApplicant, ...(row.measures ?? []))),
      {
        code: (row) => row.formCode,
        filing: (row) => row.filingKind,
        applicant: (row) => row.typicalApplicant,
        active: (row) => (row.active ? 1 : 0),
      },
    ),
  );
  protected readonly formPage = computed(() => this.paginate(this.formFiltered()));
  protected readonly formPages = computed(() => this.pageCount(this.formFiltered().length));

  protected readonly techFiltered = computed(() =>
    this.withSort(
      this.store.techSectors().filter((row) => this.matchQuery(row.code, row.labelTh, row.institute)),
      {
        code: (row) => row.code,
        name: (row) => row.labelTh,
        institute: (row) => row.institute,
      },
    ),
  );

  protected rowIndex(i: number): number {
    return (this.page() - 1) * this.pageSize() + i + 1;
  }

  protected ministryCodes(): string[] {
    return this.store.ministries().map((row) => row.code);
  }

  protected orgCodes(): string[] {
    return ['', ...this.store.orgUnits().map((row) => row.code)];
  }

  /** ชื่อบทบาทภาษาไทย (ตาราง) */
  protected roleLabel(code: string | undefined | null): string {
    const value = (code || '').trim();
    if (!value) return '—';
    return this.store.systemRoles().find((row) => row.code === value)?.labelTh || value;
  }

  /** ตัวเลือกในฟอร์ม — แสดงชื่อไทย */
  protected roleOptions(): string[] {
    return ['', ...this.store.systemRoles().map((row) => row.labelTh)];
  }

  /** แปลงชื่อไทยหรือรหัส → รหัสระบบ */
  protected roleCodeOf(labelOrCode: string): string {
    const value = (labelOrCode || '').trim();
    if (!value) return '';
    const byLabel = this.store.systemRoles().find((row) => row.labelTh === value);
    if (byLabel) return byLabel.code;
    return this.store.systemRoles().find((row) => row.code === value)?.code || value;
  }

  private roleLabelOrEmpty(code: string): string {
    if (!code) return '';
    return this.store.systemRoles().find((row) => row.code === code)?.labelTh || code;
  }

  protected bodyCodes(): string[] {
    return this.store.bodyTypes().map((row) => row.code);
  }

  protected formHeading(): string {
    const add = this.formMode() === 'add';
    const map: Partial<Record<SectionKey, string>> = {
      ministry: add ? 'เพิ่มกระทรวง' : 'แก้ไขกระทรวง',
      org: add ? 'เพิ่มหน่วยงาน' : 'แก้ไขหน่วยงาน',
      work: add ? 'เพิ่มกลุ่มงาน' : 'แก้ไขกลุ่มงาน',
      position: add ? 'เพิ่มตำแหน่ง' : 'แก้ไขตำแหน่ง',
      role: add ? 'เพิ่มบทบาทในระบบ' : 'แก้ไขบทบาทในระบบ',
      body: add ? 'เพิ่มประเภทคณะพิจารณา' : 'แก้ไขประเภทคณะพิจารณา',
      seat: add ? 'เพิ่มองค์ประกอบที่นั่ง' : 'แก้ไของค์ประกอบที่นั่ง',
      proxy: add ? 'เพิ่มสิทธิ์มอบอำนาจ' : 'แก้ไขสิทธิ์มอบอำนาจ',
      party: add ? 'เพิ่มประเภทผู้มีส่วนได้เสีย' : 'แก้ไขประเภทผู้มีส่วนได้เสีย',
      purpose: add ? 'เพิ่มจุดประสงค์' : 'แก้ไขจุดประสงค์',
      external: add ? 'เพิ่มหน่วยงานภายนอก' : 'แก้ไขหน่วยงานภายนอก',
      form: add ? 'เพิ่มแมปแบบคำขอ' : 'แก้ไขแมปแบบคำขอ',
    };
    return map[this.formKind()] || 'แก้ไขข้อมูล';
  }

  protected openAdd(kind: SectionKey): void {
    this.formKind.set(kind);
    this.formMode.set('add');
    this.formError.set('');
    this.editKey.set('');
    const base: Record<string, string> = { active: 'ใช่' };
    if (kind === 'org') Object.assign(base, { type: 'กรม / สำนักงาน', ministryCode: 'MOC', measureScope: '', parentCode: '' });
    if (kind === 'work') Object.assign(base, { type: 'กลุ่มงาน', ministryCode: 'MOC', parentCode: 'DFT-PK', measureScope: 'AD' });
    if (kind === 'position') Object.assign(base, { orgCode: 'DFT-PK', defaultRole: this.roleLabelOrEmpty('officer'), isGroupLead: 'ไม่' });
    if (kind === 'role') Object.assign(base, { audience: 'ภายใน', homeRoute: '/home' });
    if (kind === 'body') Object.assign(base, { measureScope: 'AD,CVD', chairRule: '' });
    if (kind === 'seat') Object.assign(base, { bodyCode: this.bodyPick(), sort: String((this.store.seatsOf(this.bodyPick()).at(-1)?.sort ?? 0) + 1) });
    if (kind === 'proxy') Object.assign(base, { appliesTo: 'applicant,interest' });
    if (kind === 'party') Object.assign(base, { interestKind: 'อุตสาหกรรมภายใน', measureHint: 'ทุกมาตรการ' });
    if (kind === 'external') Object.assign(base, { systemRole: this.roleLabelOrEmpty('external'), orgCode: '' });
    if (kind === 'form') Object.assign(base, { measures: 'AD', filingKind: 'ใหม่', typicalApplicant: '' });
    this.draft.set(base);
    this.formOpen.set(true);
  }

  protected openEdit(kind: SectionKey, key: string, sort = 0): void {
    this.formKind.set(kind);
    this.formMode.set('edit');
    this.formError.set('');
    this.editKey.set(key);
    this.deleteSort.set(sort);
    const d = this.draftFrom(kind, key, sort);
    if (!d) return;
    this.draft.set(d);
    this.formOpen.set(true);
  }

  private draftFrom(kind: SectionKey, key: string, sort = 0): Record<string, string> | null {
    if (kind === 'ministry') {
      const row = this.store.ministries().find((item) => item.code === key);
      return row ? { code: row.code, nameTh: row.nameTh, active: row.active ? 'ใช่' : 'ไม่' } : null;
    }
    if (kind === 'org' || kind === 'work') {
      const row = this.store.orgUnits().find((item) => item.code === key);
      return row
        ? {
            code: row.code,
            nameTh: row.nameTh,
            ministryCode: row.ministryCode,
            parentCode: row.parentCode || '',
            type: orgTypeLabel[row.type],
            measureScope: row.measureScope.join(','),
            alias: row.alias || '',
            active: row.active ? 'ใช่' : 'ไม่',
          }
        : null;
    }
    if (kind === 'position') {
      const row = this.store.positions().find((item) => item.code === key);
      return row
        ? {
            code: row.code,
            titleTh: row.titleTh,
            orgCode: row.orgCode,
            defaultRole: this.roleLabelOrEmpty(row.defaultRole),
            isGroupLead: row.isGroupLead ? 'ใช่' : 'ไม่',
            active: row.active ? 'ใช่' : 'ไม่',
          }
        : null;
    }
    if (kind === 'role') {
      const row = this.store.systemRoles().find((item) => item.code === key);
      return row ? { code: row.code, labelTh: row.labelTh, homeRoute: row.homeRoute, audience: row.audience, active: row.active ? 'ใช่' : 'ไม่' } : null;
    }
    if (kind === 'body') {
      const row = this.store.bodyTypes().find((item) => item.code === key);
      return row ? { code: row.code, labelTh: row.labelTh, measureScope: row.measureScope.join(','), chairRule: row.chairRule, active: row.active ? 'ใช่' : 'ไม่' } : null;
    }
    if (kind === 'seat') {
      const row = this.store.seats().find((item) => item.bodyCode === key && item.sort === sort);
      return row ? { bodyCode: row.bodyCode, sort: String(row.sort), titleTh: row.titleTh } : null;
    }
    if (kind === 'proxy') {
      const row = this.store.proxyPowers().find((item) => item.code === key);
      return row ? { code: row.code, labelTh: row.labelTh, appliesTo: row.appliesTo.join(','), active: row.active ? 'ใช่' : 'ไม่' } : null;
    }
    if (kind === 'party') {
      const row = this.store.partyTypes().find((item) => item.code === key);
      return row
        ? { code: row.code, labelTh: row.labelTh, interestKind: interestKindLabel[row.interestKind], measureHint: row.measureHint, active: row.active ? 'ใช่' : 'ไม่' }
        : null;
    }
    if (kind === 'purpose') {
      const row = this.store.interestPurposes().find((item) => item.code === key);
      return row ? { code: row.code, labelTh: row.labelTh, active: row.active ? 'ใช่' : 'ไม่' } : null;
    }
    if (kind === 'external') {
      const row = this.store.externalParties().find((item) => item.code === key);
      return row
        ? {
            code: row.code,
            labelTh: row.labelTh,
            orgCode: row.orgCode,
            systemRole: this.roleLabelOrEmpty(row.systemRole),
            active: row.active ? 'ใช่' : 'ไม่',
          }
        : null;
    }
    if (kind === 'form') {
      const row = this.store.formMaps().find((item) => item.formCode === key);
      return row
        ? { formCode: row.formCode, measures: row.measures.join(','), filingKind: row.filingKind === 'new' ? 'ใหม่' : 'ทบทวน', typicalApplicant: row.typicalApplicant, active: row.active ? 'ใช่' : 'ไม่' }
        : null;
    }
    return null;
  }

  protected closeForm(): void {
    this.formOpen.set(false);
    this.formError.set('');
  }

  protected generateCode(): void {
    const kind = this.formKind();
    const draft = this.draft();
    const code = this.nextCode(kind, draft);
    if (kind === 'form') this.setDraft('formCode', code);
    else this.setDraft('code', code);
  }

  private nextCode(kind: SectionKey, draft: Record<string, string>): string {
    const taken = this.takenCodes(kind);
    const prefix = this.codePrefix(kind, draft);
    let n = 1;
    while (n < 1000) {
      const candidate = this.formatCode(prefix, n, kind);
      if (!taken.has(candidate.toUpperCase()) && !taken.has(candidate)) return candidate;
      n += 1;
    }
    return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
  }

  private codePrefix(kind: SectionKey, draft: Record<string, string>): string {
    if (kind === 'ministry') return 'MO';
    if (kind === 'org') {
      const parent = (draft['parentCode'] || '').trim().toUpperCase();
      if (parent) return parent;
      const type = draft['type'] || '';
      if (type.includes('กอง')) return 'DIV';
      return (draft['ministryCode'] || 'ORG').trim().toUpperCase() || 'ORG';
    }
    if (kind === 'work') {
      const parent = (draft['parentCode'] || '').trim().toUpperCase();
      return parent ? 'WG' : 'WG';
    }
    if (kind === 'position') return 'POS';
    if (kind === 'role') return 'role';
    if (kind === 'body') return 'body';
    if (kind === 'proxy') return 'proxy';
    if (kind === 'party') return 'PT';
    if (kind === 'purpose') return 'IP';
    if (kind === 'external') return 'EXT';
    if (kind === 'form') return 'F';
    return 'CODE';
  }

  private formatCode(prefix: string, n: number, kind: SectionKey): string {
    const pad = String(n).padStart(2, '0');
    if (kind === 'role' || kind === 'body' || kind === 'proxy') {
      return `${prefix}${pad}`;
    }
    if (kind === 'org' && !['DIV', 'ORG', 'MOC', 'MOI', 'MOF'].includes(prefix)) {
      return `${prefix}-${pad}`;
    }
    if (kind === 'work') return `WG-${pad}`;
    if (kind === 'form') return `แบบ-${pad}`;
    return `${prefix}-${pad}`;
  }

  private takenCodes(kind: SectionKey): Set<string> {
    const editKey = this.editKey();
    const upper = (value: string) => value.toUpperCase();
    if (kind === 'ministry') {
      return new Set(this.store.ministries().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'org' || kind === 'work') {
      return new Set(this.store.orgUnits().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'position') {
      return new Set(this.store.positions().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'role') {
      return new Set(this.store.systemRoles().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'body') {
      return new Set(this.store.bodyTypes().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'proxy') {
      return new Set(this.store.proxyPowers().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'party') {
      return new Set(this.store.partyTypes().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'purpose') {
      return new Set(this.store.interestPurposes().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'external') {
      return new Set(this.store.externalParties().map((row) => upper(row.code)).filter((code) => code !== upper(editKey)));
    }
    if (kind === 'form') {
      return new Set(this.store.formMaps().map((row) => upper(row.formCode)).filter((code) => code !== upper(editKey)));
    }
    return new Set();
  }

  protected onFormModal(action: string): void {
    if (action === 'ปิด' || action === 'ยกเลิก') {
      this.closeForm();
      return;
    }
    const error = this.saveDraft();
    if (error) {
      this.formError.set(error);
      return;
    }
    this.closeForm();
  }

  private parseMeasures(raw: string): string[] {
    return raw
      .split(/[,/|]/)
      .map((part) => part.trim().toUpperCase())
      .filter(Boolean);
  }

  private parseType(label: string): OrgUnitType {
    if (label.includes('กลุ่ม')) return 'work_group';
    if (label.includes('กอง')) return 'division';
    if (label.includes('ภายนอก')) return 'external_agency';
    if (label.includes('อื่น')) return 'other';
    return 'department';
  }

  private parseKind(label: string): PartyType['interestKind'] {
    if (label.includes('นำเข้า')) return 'importer';
    if (label.includes('ส่งออก')) return 'foreign';
    if (label.includes('หน่วยงาน')) return 'agency';
    return 'domestic';
  }

  private saveDraft(): string | null {
    const d = this.draft();
    const kind = this.formKind();
    const editing = this.formMode() === 'edit';
    const active = d['active'] !== 'ไม่';

    if (kind === 'ministry') {
      return this.store.upsertMinistry({ code: d['code'] || '', nameTh: d['nameTh'] || '', active }, editing ? this.editKey() : undefined);
    }
    if (kind === 'org' || kind === 'work') {
      const row: OrgUnit = {
        code: d['code'] || '',
        nameTh: d['nameTh'] || '',
        ministryCode: d['ministryCode'] || 'MOC',
        parentCode: d['parentCode'] || null,
        type: kind === 'work' ? 'work_group' : this.parseType(d['type'] || ''),
        measureScope: this.parseMeasures(d['measureScope'] || ''),
        alias: d['alias'] || undefined,
        active,
      };
      return this.store.upsertOrgUnit(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'position') {
      const row: Position = {
        code: d['code'] || '',
        titleTh: d['titleTh'] || '',
        orgCode: d['orgCode'] || '',
        defaultRole: this.roleCodeOf(d['defaultRole'] || ''),
        isGroupLead: d['isGroupLead'] === 'ใช่',
        active,
      };
      return this.store.upsertPosition(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'role') {
      const row: SystemRole = {
        code: d['code'] || '',
        labelTh: d['labelTh'] || '',
        homeRoute: d['homeRoute'] || '/home',
        audience: d['audience'] || 'ภายใน',
        active,
      };
      return this.store.upsertRole(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'body') {
      const row: BodyType = {
        code: d['code'] || '',
        labelTh: d['labelTh'] || '',
        measureScope: this.parseMeasures(d['measureScope'] || ''),
        chairRule: d['chairRule'] || '',
        active,
      };
      return this.store.upsertBody(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'seat') {
      const row: SeatTemplate = { bodyCode: d['bodyCode'] || this.bodyPick(), sort: Number(d['sort']) || 1, titleTh: d['titleTh'] || '' };
      return this.store.upsertSeat(row, editing ? this.deleteSort() : undefined);
    }
    if (kind === 'proxy') {
      const row: ProxyPower = {
        code: d['code'] || '',
        labelTh: d['labelTh'] || '',
        appliesTo: (d['appliesTo'] || 'applicant').split(',').map((part) => part.trim()).filter(Boolean),
        active,
      };
      return this.store.upsertProxy(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'party') {
      const row: PartyType = {
        code: d['code'] || '',
        labelTh: d['labelTh'] || '',
        interestKind: this.parseKind(d['interestKind'] || ''),
        measureHint: d['measureHint'] || '',
        active,
      };
      return this.store.upsertPartyType(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'purpose') {
      const row: InterestPurpose = { code: d['code'] || '', labelTh: d['labelTh'] || '', active };
      return this.store.upsertPurpose(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'external') {
      const row: ExternalParty = {
        code: d['code'] || '',
        labelTh: d['labelTh'] || '',
        orgCode: d['orgCode'] || '',
        systemRole: this.roleCodeOf(d['systemRole'] || '') || 'external',
        active,
      };
      return this.store.upsertExternal(row, editing ? this.editKey() : undefined);
    }
    if (kind === 'form') {
      const row: FormMeasureMap = {
        formCode: d['formCode'] || '',
        measures: this.parseMeasures(d['measures'] || ''),
        filingKind: d['filingKind'] === 'ทบทวน' ? 'review' : 'new',
        typicalApplicant: d['typicalApplicant'] || '',
        active,
      };
      return this.store.upsertForm(row, editing ? this.editKey() : undefined);
    }
    return 'ไม่รองรับชนิดข้อมูลนี้';
  }

  protected askDelete(kind: SectionKey, key: string, label: string, sort = 0): void {
    if (kind === 'overview' || !this.canDelete(kind, key, sort)) {
      this.store.flashMessage('รายการนี้จำเป็นต่อระบบ ลบไม่ได้');
      return;
    }
    this.deleteKind.set(kind);
    this.deleteKey.set(key);
    this.deleteSort.set(sort);
    this.deleteLabel.set(label);
    this.deleteOpen.set(true);
  }

  protected onDeleteModal(action: string): void {
    if (action === 'ลบข้อมูล') {
      const kind = this.deleteKind();
      const key = this.deleteKey();
      let error: string | null = null;
      if (kind === 'ministry') error = this.store.removeMinistry(key);
      else if (kind === 'org' || kind === 'work') error = this.store.removeOrgUnit(key);
      else if (kind === 'position') error = this.store.removePosition(key);
      else if (kind === 'role') error = this.store.removeRole(key);
      else if (kind === 'body') error = this.store.removeBody(key);
      else if (kind === 'seat') error = this.store.removeSeat(key, this.deleteSort());
      else if (kind === 'proxy') error = this.store.removeProxy(key);
      else if (kind === 'party') error = this.store.removePartyType(key);
      else if (kind === 'purpose') error = this.store.removePurpose(key);
      else if (kind === 'external') error = this.store.removeExternal(key);
      else if (kind === 'form') error = this.store.removeForm(key);
      if (error) this.store.flashMessage(error);
    }
    this.deleteOpen.set(false);
  }

  protected exportCsv(): void {
    const kind = this.exportKind();
    const { headers, rows, filename } = this.exportPayload(kind);
    if (!rows.length) return;
    const escape = (value: string) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const lines = [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  private exportPayload(kind: SectionKey): { headers: string[]; rows: string[][]; filename: string } {
    if (kind === 'ministry') {
      return {
        filename: 'ministries.csv',
        headers: ['รหัส', 'ชื่อ', 'สถานะ'],
        rows: this.ministriesFiltered().map((row) => [row.code, row.nameTh, this.activeLabel(row.active)]),
      };
    }
    if (kind === 'org') {
      return {
        filename: 'org-units.csv',
        headers: ['รหัส', 'ชื่อ', 'กระทรวง', 'สังกัด', 'ประเภท', 'มาตรการ', 'สถานะ'],
        rows: this.orgFiltered().map((row) => [row.code, row.nameTh, row.ministryCode, row.parentCode || '', orgTypeLabel[row.type], this.measureText(row.measureScope), this.activeLabel(row.active)]),
      };
    }
    if (kind === 'work') {
      return {
        filename: 'work-groups.csv',
        headers: ['รหัส', 'ชื่อ', 'ต้นสังกัด', 'มาตรการ', 'ชื่อเรียกในเอกสาร', 'สถานะ'],
        rows: this.workFiltered().map((row) => [row.code, row.nameTh, row.parentCode || '', this.measureText(row.measureScope), row.alias || '', this.activeLabel(row.active)]),
      };
    }
    if (kind === 'position') {
      return {
        filename: 'positions.csv',
        headers: ['รหัส', 'ชื่อตำแหน่ง', 'หน่วย', 'บทบาท', 'หัวหน้ากลุ่ม', 'สถานะ'],
        rows: this.positionsFiltered().map((row) => [
          row.code,
          row.titleTh,
          row.orgCode,
          this.roleLabel(row.defaultRole),
          row.isGroupLead ? 'หัวหน้ากลุ่ม' : '—',
          this.activeLabel(row.active),
        ]),
      };
    }
    if (kind === 'role') {
      return {
        filename: 'system-roles.csv',
        headers: ['รหัส', 'ชื่อ', 'กลุ่มผู้ใช้', 'หน้าแรก', 'สถานะ'],
        rows: this.rolesFiltered().map((row) => [row.code, row.labelTh, row.audience, row.homeRoute, this.activeLabel(row.active)]),
      };
    }
    if (kind === 'body') {
      return {
        filename: 'committee-bodies.csv',
        headers: ['รหัส', 'ชื่อประเภทคณะพิจารณา', 'มาตรการ', 'ประธาน', 'สถานะ'],
        rows: this.bodiesFiltered().map((row) => [row.code, row.labelTh, this.measureText(row.measureScope), row.chairRule, this.activeLabel(row.active)]),
      };
    }
    if (kind === 'proxy') {
      return {
        filename: 'proxy-powers.csv',
        headers: ['รหัส', 'ชื่อสิทธิ์', 'ใช้กับ', 'สถานะ'],
        rows: this.proxyFiltered().map((row) => [row.code, row.labelTh, row.appliesTo.join('|'), this.activeLabel(row.active)]),
      };
    }
    if (kind === 'party') {
      return {
        filename: 'party-types.csv',
        headers: ['รหัส', 'ชื่อ', 'กลุ่มจัด', 'มาตรการ', 'สถานะ'],
        rows: this.partyFiltered().map((row) => [row.code, row.labelTh, interestKindLabel[row.interestKind], row.measureHint, this.activeLabel(row.active)]),
      };
    }
    if (kind === 'external') {
      return {
        filename: 'external-parties.csv',
        headers: ['รหัส', 'ชื่อ', 'หน่วยงาน', 'บทบาท', 'สถานะ'],
        rows: this.externalFiltered().map((row) => [row.code, row.labelTh, row.orgCode, this.roleLabel(row.systemRole), this.activeLabel(row.active)]),
      };
    }
    if (kind === 'form') {
      return {
        filename: 'form-maps.csv',
        headers: ['แบบ', 'มาตรการ', 'ชนิด', 'ผู้ยื่น', 'สถานะ'],
        rows: this.formFiltered().map((row) => [row.formCode, this.measureText(row.measures), row.filingKind, row.typicalApplicant, this.activeLabel(row.active)]),
      };
    }
    return { filename: 'export.csv', headers: [], rows: [] };
  }

  /** แมปแท็บนำทาง → ชนิดส่งออก (แท็บรวมใช้รายการหลักของกลุ่ม) */
  private exportKind(): SectionKey {
    const nav = this.currentNav();
    if (nav === 'structure' || nav === 'chart') return 'org';
    if (nav === 'applicant') return 'proxy';
    if (nav === 'overview') return 'overview';
    return nav;
  }

  protected canExport(): boolean {
    const key = this.currentNav();
    return key !== 'overview' && key !== 'chart';
  }

  /** ปุ่มเพิ่มด้านบน — แท็บที่มีหลายตารางใช้ปุ่มในหัวตารางแทน */
  protected canAdd(): boolean {
    const key = this.currentNav();
    return key === 'position' || key === 'role' || key === 'body' || key === 'external' || key === 'applicant' || key === 'party';
  }

  protected toggleChartNode(id: string): void {
    this.chartCollapsed.update((map) => ({ ...map, [id]: !map[id] }));
  }

  protected isChartCollapsed(id: string): boolean {
    return !!this.chartCollapsed()[id];
  }

  private peopleOf(unitCode: string): OrgChartPerson[] {
    return this.store
      .staff()
      .filter((row) => row.active && (row.workGroupCode === unitCode || (!row.workGroupCode && row.orgCode === unitCode)))
      .map((row) => ({
        id: row.id,
        name: [row.prefix, row.name].filter(Boolean).join(' '),
        title: row.title,
        lead: row.isGroupLead,
        role: this.roleLabel(row.systemRole),
      }));
  }

  private buildUnitNode(unit: OrgUnit, units: OrgUnit[]): OrgChartNode {
    const children = units
      .filter((row) => row.parentCode === unit.code && row.active)
      .map((row) => this.buildUnitNode(row, units));
    return {
      id: `unit-${unit.code}`,
      code: unit.code,
      label: unit.nameTh,
      kind: unit.type,
      typeLabel: orgTypeLabel[unit.type],
      measureText: unit.measureScope?.length ? unit.measureScope.join(', ') : '',
      people: this.peopleOf(unit.code),
      children,
    };
  }

  protected readonly orgChart = computed((): OrgChartNode[] => {
    const units = this.store.orgUnits();
    return this.store.ministries().map((ministry) => {
      const roots = units.filter((row) => row.ministryCode === ministry.code && !row.parentCode && row.active);
      return {
        id: `mo-${ministry.code}`,
        code: ministry.code,
        label: ministry.nameTh,
        kind: 'ministry' as const,
        typeLabel: 'กระทรวง',
        measureText: '',
        people: [],
        children: roots.map((row) => this.buildUnitNode(row, units)),
      };
    });
  });

  protected addForCurrent(): void {
    const key = this.currentNav();
    if (key === 'position') this.openAdd('position');
    else if (key === 'role') this.openAdd('role');
    else if (key === 'body') this.openAdd('body');
    else if (key === 'external') this.openAdd('external');
    else if (key === 'applicant') this.openAdd('proxy');
    else if (key === 'party') this.openAdd('party');
  }

}
