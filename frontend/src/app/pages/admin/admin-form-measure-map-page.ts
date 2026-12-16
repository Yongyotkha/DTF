import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { PrefixField } from '../../fields/prefix-field';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { StatusTag } from '../../status-tag/status-tag';
import { Tabs } from '../../tabs/tabs';
import { TopHeader } from '../../top-header/top-header';
import {
  getWorkingHtml,
  hasPorBlankAsset,
  kindLabel,
  listTemplates,
  listVersions,
  masterPreviewHtmlUrl,
  normalizeMasterHtml,
  resolveLatestPublished,
  type DocumentTemplate,
} from './document-template-store';
import {
  PROCESS_DOCS,
  PROCESS_GROUP_ORDER,
  measureScopeLabel,
  ownerLabel,
  processDocByCode,
  type ProcessDocDef,
  type ProcessGroupKey,
  type ProcessOwner,
} from './document-process-catalog';
import {
  type DurationUnit,
  type FormMeasureMap,
  type MeasureReviewType,
  type MeasureStepDuration,
  type ReviewCategory,
  type ReviewCondition,
  type ReviewRuleKind,
  type TradeMeasure,
  durationUnitLabel,
  formatDuration,
  formatDurationExtend,
  isSystemLocked,
  reviewCategoryLabel,
  reviewRuleKindLabel,
} from './org-settings-seed';
import { OrgSettingsStore } from './org-settings-store';
import { AdminOrgSettingsPage, type MasterEmbedKey } from './admin-org-settings-page';

const PAGE_SIZES = ['10', '20', '50'] as const;
type HubTab = 'map' | 'measures' | 'timing' | 'templates' | MasterEmbedKey;
type TimingPanel = 'steps' | 'reviews';
type ConditionDraft = {
  id: string;
  ruleKind: string;
  labelTh: string;
  failMessageTh: string;
  monthsBeforeExpiry: string;
  minMonthsInForce: string;
  partyRoles: string;
  customText: string;
  active: string;
};

@Component({
  selector: 'app-admin-form-measure-map-page',
  imports: [TopHeader, SideNav, DftButton, InputField, PrefixField, StatusTag, DftModal, Tabs, AdminOrgSettingsPage],
  templateUrl: './admin-form-measure-map-page.html',
  styleUrls: ['./admin-users-page.css', './admin-org-settings-page.css', './admin-form-measure-map-page.css'],
})
export class AdminFormMeasureMapPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tabLabels = [
    'แมปแบบ × มาตรการ',
    'รายการมาตรการ',
    'ตั้งค่าระยะเวลามาตรการ',
    'แม่แบบเอกสาร',
    'คณะพิจารณา',
    'สิทธิ์มอบอำนาจ',
    'ผู้มีส่วนได้เสีย',
    'หน่วยงานภายนอก',
  ];
  protected readonly tabKeys: HubTab[] = [
    'map',
    'measures',
    'timing',
    'templates',
    'body',
    'applicant',
    'party',
    'external',
  ];
  protected readonly tab = signal(0);
  /** แผงย่อยในแท็บตั้งค่าระยะเวลามาตรการ */
  protected readonly timingPanel = signal<TimingPanel>('steps');

  protected readonly queryDraft = signal('');
  protected readonly statusDraft = signal('ทั้งหมด');
  protected readonly measureDraft = signal('AD');
  protected readonly query = signal('');
  protected readonly statusFilter = signal('ทั้งหมด');
  protected readonly measureFilter = signal('AD');
  protected readonly filterOpen = signal(false);
  protected readonly page = signal(1);
  protected readonly pageSize = signal('10');
  protected readonly pageSizeOptions = PAGE_SIZES;
  protected readonly statusOptions = ['ทั้งหมด', 'เปิดใช้', 'ปิดใช้'];
  protected readonly filingOptions = ['ใหม่', 'ทบทวน'];
  protected readonly yesNo = ['ไม่', 'ใช่'];
  protected readonly unitOptions = ['วัน', 'เดือน', 'ปี'];
  protected readonly durationUnitLabel = durationUnitLabel;
  protected readonly reviewCategoryOptions = Object.values(reviewCategoryLabel);
  protected readonly reviewRuleKindOptions = Object.values(reviewRuleKindLabel);

  protected readonly modalOpen = signal(false);
  protected readonly modalMode = signal<'add' | 'edit'>('add');
  protected readonly modalKind = signal<'map' | 'measure' | 'duration' | 'review'>('map');
  protected readonly modalError = signal('');
  protected readonly draft = signal<Record<string, string>>({});
  protected readonly conditionDrafts = signal<ConditionDraft[]>([]);
  protected readonly editKey = signal('');
  protected readonly deleteOpen = signal(false);
  protected readonly deleteKind = signal<'map' | 'measure' | 'duration' | 'review'>('map');
  protected readonly deleteKey = signal('');
  protected readonly deleteLabel = signal('');

  constructor(protected readonly store: OrgSettingsStore) {
    const sub = this.route.queryParamMap.subscribe((params) => {
      const raw = String(params.get('tab') ?? 'map');
      // รองรับลิงก์เก่า durations / reviews → รวมเป็น timing
      const legacyPanel: TimingPanel | null =
        raw === 'reviews' ? 'reviews' : raw === 'durations' ? 'steps' : null;
      const key = (legacyPanel ? 'timing' : raw) as HubTab;
      const index = this.tabKeys.indexOf(key);
      this.tab.set(index >= 0 ? index : 0);
      const panelParam = String(params.get('panel') ?? '');
      if (legacyPanel) {
        this.timingPanel.set(legacyPanel);
      } else if (panelParam === 'reviews' || panelParam === 'steps') {
        this.timingPanel.set(panelParam);
      }
      const needsCanonical =
        !!legacyPanel || (key === 'timing' && panelParam !== 'steps' && panelParam !== 'reviews');
      if (needsCanonical) {
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {
            tab: 'timing',
            panel: this.timingPanel(),
          },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  protected setTab(index: number): void {
    this.tab.set(index);
    this.page.set(1);
    const key = this.tabKeys[index] ?? 'map';
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        tab: key === 'map' ? null : key,
        panel: key === 'timing' ? this.timingPanel() : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected setTimingPanel(panel: TimingPanel): void {
    this.timingPanel.set(panel);
    this.page.set(1);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: 'timing', panel },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected isTimingTab(): boolean {
    return this.currentTab() === 'timing';
  }

  protected currentTab(): HubTab {
    return this.tabKeys[this.tab()] ?? 'map';
  }

  protected isMasterTab(): boolean {
    const key = this.currentTab();
    return key === 'body' || key === 'applicant' || key === 'party' || key === 'external';
  }

  protected masterEmbed(): MasterEmbedKey {
    const key = this.currentTab();
    return key === 'body' || key === 'applicant' || key === 'party' || key === 'external' ? key : 'body';
  }

  protected readonly measureCodeOptions = computed(() =>
    this.store
      .tradeMeasures()
      .filter((row) => row.active)
      .map((row) => row.code),
  );

  protected readonly measurePickOptions = computed(() => this.store.tradeMeasures().map((row) => row.code));

  protected pickMeasure(code: string): void {
    this.measureDraft.set(code);
    this.measureFilter.set(code);
    this.page.set(1);
  }

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return this.store.formMaps().filter((row) => {
      if (status === 'เปิดใช้' && !row.active) return false;
      if (status === 'ปิดใช้' && row.active) return false;
      if (!q) return true;
      const hay = [row.formCode, row.filingKind, row.typicalApplicant, ...(row.measures ?? [])].join(' ').toLowerCase();
      return hay.includes(q);
    });
  });

  protected readonly durationsFiltered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    const measure = this.measureFilter();
    return this.store
      .stepDurations()
      .slice()
      .sort((a, b) => a.measureCode.localeCompare(b.measureCode) || a.sort - b.sort || a.id.localeCompare(b.id))
      .filter((row) => {
        if (status === 'เปิดใช้' && !row.active) return false;
        if (status === 'ปิดใช้' && row.active) return false;
        if (row.measureCode !== measure) return false;
        if (!q) return true;
        const hay = [row.id, row.measureCode, row.stageCode, row.phaseLabel, row.stepLabel, row.legalBasis, row.note]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
  });

  protected readonly reviewsFiltered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    const measure = this.measureFilter();
    return this.store
      .reviewTypes()
      .slice()
      .sort((a, b) => a.measureCode.localeCompare(b.measureCode) || a.sort - b.sort || a.code.localeCompare(b.code))
      .filter((row) => {
        if (status === 'เปิดใช้' && !row.active) return false;
        if (status === 'ปิดใช้' && row.active) return false;
        if (row.measureCode !== measure) return false;
        if (!q) return true;
        const hay = [
          row.code,
          row.measureCode,
          row.labelTh,
          row.legalArticle,
          row.category,
          row.note,
          ...(row.formCodes ?? []),
          ...(row.conditions ?? []).flatMap((item) => [item.labelTh, item.ruleKind, item.failMessageTh]),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
  });

  protected readonly pageCount = computed(() => {
    const size = Number(this.pageSize()) || 10;
    const tab = this.currentTab();
    const total =
      tab === 'timing'
        ? this.timingPanel() === 'reviews'
          ? this.reviewsFiltered().length
          : this.durationsFiltered().length
        : this.filtered().length;
    return Math.max(1, Math.ceil(total / size));
  });

  protected readonly timingCounts = computed(() => ({
    steps: this.store.stepDurations().filter((row) => row.measureCode === this.measureFilter()).length,
    reviews: this.store.reviewTypes().filter((row) => row.measureCode === this.measureFilter()).length,
  }));

  protected readonly pages = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i + 1));

  protected readonly rows = computed(() => {
    const size = Number(this.pageSize()) || 10;
    const start = (this.page() - 1) * size;
    return this.filtered().slice(start, start + size);
  });

  protected readonly durationRows = computed(() => {
    const size = Number(this.pageSize()) || 10;
    const start = (this.page() - 1) * size;
    return this.durationsFiltered().slice(start, start + size);
  });

  protected readonly reviewRows = computed(() => {
    const size = Number(this.pageSize()) || 10;
    const start = (this.page() - 1) * size;
    return this.reviewsFiltered().slice(start, start + size);
  });

  /** มาตรการ / มุมมองในแท็บแม่แบบ — รวมงาน บร. และเอกสารร่วม */
  protected readonly tplMeasure = signal<'AD' | 'CVD' | 'SG' | 'AC' | 'SHARED'>('AD');
  protected readonly tplMeasureOptions: Array<{
    key: 'AD' | 'CVD' | 'SG' | 'AC' | 'SHARED';
    label: string;
  }> = [
    { key: 'AD', label: 'AD' },
    { key: 'CVD', label: 'CVD' },
    { key: 'SG', label: 'SG' },
    { key: 'AC', label: 'AC (บร.)' },
    { key: 'SHARED', label: 'ร่วมหลายมาตรการ' },
  ];

  /**
   * แยกประเภทเอกสาร — ไม่ปนแบบคำขอกับเอกสารร่างเจ้าหน้าที่
   * forms = ผู้ยื่น · drafts = หนังสือ/ประกาศในกระบวนการ · qn · meeting · bureau
   */
  protected readonly tplBucket = signal<'forms' | 'drafts' | 'questionnaire' | 'meeting' | 'bureau'>('forms');
  /** ค้นหารหัส / ชื่อ / ขั้นตอน / เจ้าของงาน */
  protected readonly tplQuery = signal('');
  protected readonly tplReadyFilter = signal<'all' | 'ready' | 'pending'>('all');
  protected readonly tplBucketOptions: Array<{
    key: 'forms' | 'drafts' | 'questionnaire' | 'meeting' | 'bureau';
    label: string;
    hint: string;
    groups: ProcessGroupKey[];
  }> = [
    {
      key: 'forms',
      label: 'แบบคำขอ (ปร./SG)',
      hint: 'ผู้ยื่นกรอก — ปร.1–5, SG',
      groups: ['filing', 'review'],
    },
    {
      key: 'drafts',
      label: 'เอกสารร่างกระบวนการ',
      hint: 'เจ้าหน้าที่ร่าง — เปิดไต่สวน / ตรวจข้อเท็จจริง / ผล',
      groups: ['initiation', 'factfind', 'preliminary', 'final'],
    },
    {
      key: 'questionnaire',
      label: 'แบบสอบถาม',
      hint: 'ส่ง/ตอบ/ขยายเวลา/สรุป',
      groups: ['questionnaire'],
    },
    {
      key: 'meeting',
      label: 'ประชุม · วาระ · มติ',
      hint: 'เชิญประชุม วาระ รายงาน มติ',
      groups: ['meeting'],
    },
    {
      key: 'bureau',
      label: 'งานประชุม (คู่มือ 74)',
      hint: 'เลขานุการ/บร. — ขอวัน เชิญ มติ เบิกจ่าย ตามแม่แบบงานประชุม',
      groups: ['bureau'],
    },
  ];

  private bucketGroups(bucket: 'forms' | 'drafts' | 'questionnaire' | 'meeting' | 'bureau'): ProcessGroupKey[] {
    return this.tplBucketOptions.find((b) => b.key === bucket)?.groups ?? [];
  }

  /** เอกสารในแคตตาล็อกตามมาตรการ + ประเภท + ค้นหา + สถานะ */
  protected readonly templatesForMeasure = computed(() => {
    const measure = this.tplMeasure();
    const groups = new Set(this.bucketGroups(this.tplBucket()));
    const q = this.tplQuery().trim().toLowerCase();
    const readyFilter = this.tplReadyFilter();
    const byCode = new Map(listTemplates().map((row) => [row.code, row]));
    const defs =
      measure === 'SHARED'
        ? PROCESS_DOCS.filter((d) => d.measures.length > 1)
        : PROCESS_DOCS.filter((d) => d.measures.includes(measure));
    return defs
      .filter((def) => groups.has(def.group))
      .map((def) => {
        const row = byCode.get(def.code);
        return row
          ? { row, def }
          : {
              row: {
                id: `missing-${def.code}`,
                code: def.code,
                nameTh: def.nameTh,
                kind: def.kind,
                measures: [...def.measures],
                bodyHint: def.note || '',
                active: 'active' as const,
                latestPublishedVersionId: '',
                variables: [],
              },
              def,
            };
      })
      .filter((item) => item.row.active === 'active')
      .filter((item) => {
        if (!q) return true;
        const hay = [
          item.row.code,
          item.row.nameTh,
          item.def.note || '',
          item.def.groupLabel,
          ownerLabel(item.def.owner),
          measureScopeLabel(item.row.measures),
          ...item.def.stages,
          ...item.def.roles,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .filter((item) => {
        if (readyFilter === 'all') return true;
        const ready = this.templateReady(item.row);
        return readyFilter === 'ready' ? ready : !ready;
      });
  });

  protected readonly tplViewStats = computed(() => {
    const measure = this.tplMeasure();
    const groups = new Set(this.bucketGroups(this.tplBucket()));
    const byCode = new Map(listTemplates().map((row) => [row.code, row]));
    const defs =
      measure === 'SHARED'
        ? PROCESS_DOCS.filter((d) => d.measures.length > 1 && groups.has(d.group))
        : PROCESS_DOCS.filter((d) => d.measures.includes(measure) && groups.has(d.group));
    let ready = 0;
    for (const def of defs) {
      const row = byCode.get(def.code);
      if (row && this.templateReady(row)) ready += 1;
    }
    return { total: defs.length, ready, pending: Math.max(0, defs.length - ready) };
  });

  protected readonly templateGroups = computed(() => {
    const map = new Map<
      ProcessGroupKey,
      { key: ProcessGroupKey; label: string; items: Array<{ row: DocumentTemplate; def: ProcessDocDef }> }
    >();
    for (const item of this.templatesForMeasure()) {
      const key = item.def.group;
      if (!map.has(key)) map.set(key, { key, label: item.def.groupLabel, items: [] });
      map.get(key)!.items.push(item);
    }
    return PROCESS_GROUP_ORDER.map((key) => map.get(key)).filter(
      (g): g is NonNullable<typeof g> => !!g && g.items.length > 0,
    );
  });

  protected readonly processDocCount = computed(() => this.templatesForMeasure().length);

  protected readonly tplBucketMeta = computed(
    () => this.tplBucketOptions.find((b) => b.key === this.tplBucket()) ?? this.tplBucketOptions[0],
  );

  /** นับจำนวนต่อประเภท (ตามมาตรการที่เลือก) — โชว์บนปุ่มแยก */
  protected readonly tplBucketCounts = computed(() => {
    const measure = this.tplMeasure();
    const defs =
      measure === 'SHARED'
        ? PROCESS_DOCS.filter((d) => d.measures.length > 1)
        : PROCESS_DOCS.filter((d) => d.measures.includes(measure));
    const counts: Record<string, number> = {};
    for (const bucket of this.tplBucketOptions) {
      const set = new Set(bucket.groups);
      counts[bucket.key] = defs.filter((d) => set.has(d.group)).length;
    }
    return counts;
  });

  protected setTplMeasure(measure: 'AD' | 'CVD' | 'SG' | 'AC' | 'SHARED'): void {
    this.tplMeasure.set(measure);
    const defs =
      measure === 'SHARED'
        ? PROCESS_DOCS.filter((d) => d.measures.length > 1)
        : PROCESS_DOCS.filter((d) => d.measures.includes(measure));
    const currentGroups = new Set(this.bucketGroups(this.tplBucket()));
    if (defs.some((d) => currentGroups.has(d.group))) return;
    const next = this.tplBucketOptions.find((b) => {
      const set = new Set(b.groups);
      return defs.some((d) => set.has(d.group));
    });
    if (next) this.tplBucket.set(next.key);
  }

  protected setTplBucket(bucket: 'forms' | 'drafts' | 'questionnaire' | 'meeting' | 'bureau'): void {
    this.tplBucket.set(bucket);
  }

  protected bucketDisabled(key: 'forms' | 'drafts' | 'questionnaire' | 'meeting' | 'bureau'): boolean {
    return (this.tplBucketCounts()[key] || 0) === 0;
  }

  protected setTplQuery(value: string): void {
    this.tplQuery.set(value);
  }

  protected setTplReadyFilter(value: 'all' | 'ready' | 'pending'): void {
    this.tplReadyFilter.set(value);
  }

  protected clearTplFilters(): void {
    this.tplQuery.set('');
    this.tplReadyFilter.set('all');
  }

  protected processDef(code: string): ProcessDocDef | undefined {
    return processDocByCode(code);
  }

  protected scopeText(measures: string[]): string {
    return measureScopeLabel(measures);
  }

  protected ownerText(owner: ProcessOwner): string {
    return ownerLabel(owner);
  }

  protected templateReady(row: DocumentTemplate): boolean {
    const def = processDocByCode(row.code);
    if (!def?.ready) return false;
    return hasPorBlankAsset(row.code) || row.variables.length > 0;
  }

  protected kindText(kind: DocumentTemplate['kind']): string {
    return kindLabel(kind);
  }

  protected toggleFilter(): void {
    this.filterOpen.update((open) => !open);
  }

  protected search(): void {
    this.query.set(this.queryDraft());
    this.statusFilter.set(this.statusDraft());
    this.measureFilter.set(this.measureDraft());
    this.page.set(1);
  }

  protected clearFilter(): void {
    this.queryDraft.set('');
    this.statusDraft.set('ทั้งหมด');
    this.measureDraft.set('AD');
    this.query.set('');
    this.statusFilter.set('ทั้งหมด');
    this.measureFilter.set('AD');
    this.page.set(1);
  }

  protected setPage(n: number): void {
    this.page.set(Math.min(Math.max(1, n), this.pageCount()));
  }

  protected setPageSize(value: string): void {
    this.pageSize.set(value);
    this.page.set(1);
  }

  protected rowIndex(i: number): number {
    return (this.page() - 1) * (Number(this.pageSize()) || 10) + i + 1;
  }

  protected measureText(measures: string[]): string {
    return measures?.length ? measures.join(', ') : '—';
  }

  protected durationText(row: MeasureStepDuration): string {
    if (row.value === 0) return 'ไม่กำหนดตายตัว';
    return formatDuration(row.value, row.unit);
  }

  protected durationExtendText(row: MeasureStepDuration): string {
    return formatDurationExtend(row);
  }

  protected activeTone(active: boolean): 'success' | 'neutral' {
    return active ? 'success' : 'neutral';
  }

  protected activeLabel(active: boolean): string {
    return active ? 'เปิดใช้' : 'ปิดใช้';
  }

  protected canDeleteMap(formCode: string): boolean {
    return !isSystemLocked('form', formCode);
  }

  protected canDeleteMeasure(code: string): boolean {
    return !isSystemLocked('measure', code);
  }

  protected canDeleteDuration(id: string): boolean {
    return !isSystemLocked('stepDuration', id);
  }

  protected canDeleteReview(code: string): boolean {
    return !isSystemLocked('reviewType', code);
  }

  protected categoryLabel(category: ReviewCategory): string {
    return reviewCategoryLabel[category] ?? category;
  }

  protected ruleKindLabel(kind: ReviewRuleKind): string {
    return reviewRuleKindLabel[kind] ?? kind;
  }

  protected conditionSummary(row: MeasureReviewType): string {
    const active = (row.conditions ?? []).filter((item) => item.active);
    if (!active.length) return 'ยังไม่มีเงื่อนไข';
    return `${active.length} เงื่อนไข`;
  }

  private unitFromLabel(label: string): DurationUnit {
    if (label === 'เดือน') return 'month';
    if (label === 'ปี') return 'year';
    return 'day';
  }

  private unitToLabel(unit: DurationUnit): string {
    return durationUnitLabel[unit];
  }

  private categoryFromLabel(label: string): ReviewCategory {
    const hit = (Object.entries(reviewCategoryLabel) as [ReviewCategory, string][]).find(([, text]) => text === label);
    return hit?.[0] ?? 'other';
  }

  private ruleKindFromLabel(label: string): ReviewRuleKind {
    const hit = (Object.entries(reviewRuleKindLabel) as [ReviewRuleKind, string][]).find(([, text]) => text === label);
    return hit?.[0] ?? 'custom';
  }

  private emptyConditionDraft(index: number): ConditionDraft {
    return {
      id: '',
      ruleKind: reviewRuleKindLabel.custom,
      labelTh: '',
      failMessageTh: '',
      monthsBeforeExpiry: '',
      minMonthsInForce: '',
      partyRoles: '',
      customText: '',
      active: 'ใช่',
    };
  }

  private conditionToDraft(row: ReviewCondition): ConditionDraft {
    return {
      id: row.id,
      ruleKind: this.ruleKindLabel(row.ruleKind),
      labelTh: row.labelTh,
      failMessageTh: row.failMessageTh,
      monthsBeforeExpiry: row.monthsBeforeExpiry == null ? '' : String(row.monthsBeforeExpiry),
      minMonthsInForce: row.minMonthsInForce == null ? '' : String(row.minMonthsInForce),
      partyRoles: (row.partyRoles ?? []).join(', '),
      customText: row.customText || '',
      active: row.active ? 'ใช่' : 'ไม่',
    };
  }

  private draftsToConditions(rows: ConditionDraft[], reviewCode: string): ReviewCondition[] {
    return rows
      .map((row, index) => {
        const monthsBefore = (row.monthsBeforeExpiry || '').trim();
        const minMonths = (row.minMonthsInForce || '').trim();
        return {
          id: (row.id || `${reviewCode}-C${index + 1}`).trim().toUpperCase(),
          sort: index + 1,
          ruleKind: this.ruleKindFromLabel(row.ruleKind),
          labelTh: (row.labelTh || '').trim(),
          failMessageTh: (row.failMessageTh || '').trim(),
          monthsBeforeExpiry: monthsBefore === '' ? null : Number(monthsBefore),
          minMonthsInForce: minMonths === '' ? null : Number(minMonths),
          partyRoles: (row.partyRoles || '')
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean),
          customText: (row.customText || '').trim(),
          active: row.active !== 'ไม่',
        } satisfies ReviewCondition;
      })
      .filter((row) => row.labelTh);
  }

  protected addConditionDraft(): void {
    this.conditionDrafts.update((rows) => [...rows, this.emptyConditionDraft(rows.length)]);
  }

  protected removeConditionDraft(index: number): void {
    this.conditionDrafts.update((rows) => rows.filter((_, i) => i !== index));
  }

  protected setConditionDraft(index: number, key: keyof ConditionDraft, value: string): void {
    this.conditionDrafts.update((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );
  }

  protected openAddMap(): void {
    this.modalKind.set('map');
    this.modalMode.set('add');
    this.editKey.set('');
    this.modalError.set('');
    this.draft.set({
      formCode: '',
      measures: this.store.tradeMeasures().find((row) => row.active)?.code || 'AD',
      filingKind: 'ใหม่',
      typicalApplicant: '',
      active: 'ใช่',
    });
    this.modalOpen.set(true);
  }

  protected openEditMap(formCode: string): void {
    const row = this.store.formMaps().find((item) => item.formCode === formCode);
    if (!row) return;
    this.modalKind.set('map');
    this.modalMode.set('edit');
    this.editKey.set(formCode);
    this.modalError.set('');
    this.draft.set({
      formCode: row.formCode,
      measures: row.measures.join(','),
      filingKind: row.filingKind === 'new' ? 'ใหม่' : 'ทบทวน',
      typicalApplicant: row.typicalApplicant,
      active: row.active ? 'ใช่' : 'ไม่',
    });
    this.modalOpen.set(true);
  }

  protected openAddMeasure(): void {
    this.modalKind.set('measure');
    this.modalMode.set('add');
    this.editKey.set('');
    this.modalError.set('');
    this.draft.set({ code: '', nameTh: '', nameEn: '', note: '', active: 'ใช่' });
    this.modalOpen.set(true);
  }

  protected openEditMeasure(code: string): void {
    const row = this.store.tradeMeasures().find((item) => item.code === code);
    if (!row) return;
    this.modalKind.set('measure');
    this.modalMode.set('edit');
    this.editKey.set(code);
    this.modalError.set('');
    this.draft.set({
      code: row.code,
      nameTh: row.nameTh,
      nameEn: row.nameEn,
      note: row.note,
      active: row.active ? 'ใช่' : 'ไม่',
    });
    this.modalOpen.set(true);
  }

  protected openAddDuration(): void {
    this.modalKind.set('duration');
    this.modalMode.set('add');
    this.editKey.set('');
    this.modalError.set('');
    const measure = this.measureFilter() || 'AD';
    this.draft.set({
      id: '',
      measureCode: measure,
      stageCode: 'S01',
      phaseLabel: 'คำขอ',
      stepLabel: '',
      value: '30',
      unit: 'วัน',
      extendValue: '',
      extendUnit: 'วัน',
      legalBasis: '',
      note: '',
      sort: String((this.store.stepDurations().filter((row) => row.measureCode === measure).at(-1)?.sort ?? 0) + 10),
      active: 'ใช่',
    });
    this.modalOpen.set(true);
  }

  protected openEditDuration(id: string): void {
    const row = this.store.stepDurations().find((item) => item.id === id);
    if (!row) return;
    this.modalKind.set('duration');
    this.modalMode.set('edit');
    this.editKey.set(id);
    this.modalError.set('');
    this.conditionDrafts.set([]);
    this.draft.set({
      id: row.id,
      measureCode: row.measureCode,
      stageCode: row.stageCode,
      phaseLabel: row.phaseLabel,
      stepLabel: row.stepLabel,
      value: String(row.value),
      unit: this.unitToLabel(row.unit),
      extendValue: row.extendValue == null ? '' : String(row.extendValue),
      extendUnit: row.extendUnit ? this.unitToLabel(row.extendUnit) : 'วัน',
      legalBasis: row.legalBasis,
      note: row.note,
      sort: String(row.sort),
      active: row.active ? 'ใช่' : 'ไม่',
    });
    this.modalOpen.set(true);
  }

  protected openAddReview(): void {
    this.modalKind.set('review');
    this.modalMode.set('add');
    this.editKey.set('');
    this.modalError.set('');
    const measure = this.measureFilter() || 'AD';
    this.draft.set({
      code: '',
      measureCode: measure,
      labelTh: '',
      legalArticle: '',
      category: reviewCategoryLabel.interim,
      formCodes: '',
      note: '',
      sort: String((this.store.reviewTypes().filter((row) => row.measureCode === measure).at(-1)?.sort ?? 0) + 10),
      active: 'ใช่',
    });
    this.conditionDrafts.set([this.emptyConditionDraft(0)]);
    this.modalOpen.set(true);
  }

  protected openEditReview(code: string): void {
    const row = this.store.reviewTypes().find((item) => item.code === code);
    if (!row) return;
    this.modalKind.set('review');
    this.modalMode.set('edit');
    this.editKey.set(code);
    this.modalError.set('');
    this.draft.set({
      code: row.code,
      measureCode: row.measureCode,
      labelTh: row.labelTh,
      legalArticle: row.legalArticle,
      category: this.categoryLabel(row.category),
      formCodes: row.formCodes.join(', '),
      note: row.note,
      sort: String(row.sort),
      active: row.active ? 'ใช่' : 'ไม่',
    });
    this.conditionDrafts.set(
      row.conditions.length ? row.conditions.map((item) => this.conditionToDraft(item)) : [this.emptyConditionDraft(0)],
    );
    this.modalOpen.set(true);
  }

  protected setDraft(key: string, value: string): void {
    this.draft.update((row) => ({ ...row, [key]: value }));
  }

  protected modalHeading(): string {
    if (this.modalKind() === 'measure') {
      return this.modalMode() === 'add' ? 'เพิ่มมาตรการ' : 'แก้ไขมาตรการ';
    }
    if (this.modalKind() === 'duration') {
      return this.modalMode() === 'add' ? 'เพิ่มระยะเวลาขั้นตอน' : 'แก้ไขระยะเวลาขั้นตอน';
    }
    if (this.modalKind() === 'review') {
      return this.modalMode() === 'add' ? 'เพิ่มทบทวน' : 'แก้ไขทบทวน';
    }
    return this.modalMode() === 'add' ? 'เพิ่มแมปแบบคำขอ' : 'แก้ไขแมปแบบคำขอ';
  }

  protected onModal(action: string): void {
    if (action === 'ปิด' || action === 'ยกเลิก') {
      this.modalOpen.set(false);
      return;
    }
    if (action !== 'บันทึก') return;
    const d = this.draft();
    if (this.modalKind() === 'measure') {
      const payload: TradeMeasure = {
        code: (d['code'] || '').trim().toUpperCase(),
        nameTh: (d['nameTh'] || '').trim(),
        nameEn: (d['nameEn'] || '').trim(),
        note: (d['note'] || '').trim(),
        active: d['active'] !== 'ไม่',
      };
      const err = this.store.upsertMeasure(payload, this.modalMode() === 'edit' ? this.editKey() : undefined);
      if (err) {
        this.modalError.set(err);
        return;
      }
      this.modalOpen.set(false);
      return;
    }
    if (this.modalKind() === 'duration') {
      const extendRaw = (d['extendValue'] || '').trim();
      const payload: MeasureStepDuration = {
        id: (d['id'] || '').trim().toUpperCase(),
        measureCode: (d['measureCode'] || '').trim().toUpperCase(),
        stageCode: (d['stageCode'] || '').trim(),
        phaseLabel: (d['phaseLabel'] || '').trim(),
        stepLabel: (d['stepLabel'] || '').trim(),
        value: Number(d['value'] || 0),
        unit: this.unitFromLabel(d['unit'] || 'วัน'),
        extendValue: extendRaw === '' ? null : Number(extendRaw),
        extendUnit: extendRaw === '' ? null : this.unitFromLabel(d['extendUnit'] || 'วัน'),
        legalBasis: (d['legalBasis'] || '').trim(),
        note: (d['note'] || '').trim(),
        sort: Number(d['sort'] || 0),
        active: d['active'] !== 'ไม่',
      };
      const err = this.store.upsertStepDuration(payload, this.modalMode() === 'edit' ? this.editKey() : undefined);
      if (err) {
        this.modalError.set(err);
        return;
      }
      this.modalOpen.set(false);
      return;
    }
    if (this.modalKind() === 'review') {
      const code = (d['code'] || '').trim().toUpperCase();
      const payload: MeasureReviewType = {
        code,
        measureCode: (d['measureCode'] || '').trim().toUpperCase(),
        labelTh: (d['labelTh'] || '').trim(),
        legalArticle: (d['legalArticle'] || '').trim(),
        category: this.categoryFromLabel(d['category'] || reviewCategoryLabel.other),
        formCodes: (d['formCodes'] || '')
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean),
        note: (d['note'] || '').trim(),
        conditions: this.draftsToConditions(this.conditionDrafts(), code || 'REVIEW'),
        sort: Number(d['sort'] || 0),
        active: d['active'] !== 'ไม่',
      };
      const err = this.store.upsertReviewType(payload, this.modalMode() === 'edit' ? this.editKey() : undefined);
      if (err) {
        this.modalError.set(err);
        return;
      }
      this.modalOpen.set(false);
      return;
    }
    const payload: FormMeasureMap = {
      formCode: (d['formCode'] || '').trim(),
      measures: (d['measures'] || '')
        .split(',')
        .map((part) => part.trim().toUpperCase())
        .filter(Boolean),
      filingKind: d['filingKind'] === 'ทบทวน' ? 'review' : 'new',
      typicalApplicant: (d['typicalApplicant'] || '').trim(),
      active: d['active'] !== 'ไม่',
    };
    const err = this.store.upsertForm(payload, this.modalMode() === 'edit' ? this.editKey() : undefined);
    if (err) {
      this.modalError.set(err);
      return;
    }
    this.modalOpen.set(false);
  }

  protected askDeleteMap(formCode: string): void {
    this.deleteKind.set('map');
    this.deleteKey.set(formCode);
    this.deleteLabel.set(formCode);
    this.deleteOpen.set(true);
  }

  protected askDeleteMeasure(code: string): void {
    this.deleteKind.set('measure');
    this.deleteKey.set(code);
    this.deleteLabel.set(code);
    this.deleteOpen.set(true);
  }

  protected askDeleteDuration(id: string, label: string): void {
    this.deleteKind.set('duration');
    this.deleteKey.set(id);
    this.deleteLabel.set(label);
    this.deleteOpen.set(true);
  }

  protected askDeleteReview(code: string, label: string): void {
    this.deleteKind.set('review');
    this.deleteKey.set(code);
    this.deleteLabel.set(label);
    this.deleteOpen.set(true);
  }

  protected onDeleteModal(action: string): void {
    if (action === 'ลบข้อมูล') {
      const kind = this.deleteKind();
      const err =
        kind === 'measure'
          ? this.store.removeMeasure(this.deleteKey())
          : kind === 'duration'
            ? this.store.removeStepDuration(this.deleteKey())
            : kind === 'review'
              ? this.store.removeReviewType(this.deleteKey())
              : this.store.removeForm(this.deleteKey());
      if (err) this.store.flashMessage(err);
    }
    this.deleteOpen.set(false);
  }

  protected exportCsv(): void {
    const header = ['แบบ', 'มาตรการ', 'ชนิด', 'ผู้ยื่นหลักโดยทั่วไป', 'สถานะ'];
    const lines = this.filtered().map((row) =>
      [row.formCode, this.measureText(row.measures), row.filingKind === 'new' ? 'ใหม่' : 'ทบทวน', row.typicalApplicant, this.activeLabel(row.active)]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'form-measure-map.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  protected onFilterKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.search();
    }
  }

  protected templateKind(row: DocumentTemplate): string {
    return kindLabel(row.kind);
  }

  protected templateVersion(row: DocumentTemplate): string {
    const live = resolveLatestPublished(row.code);
    if (live) return `v${live.version.version}`;
    const first = listVersions(row.id)[0];
    return first ? `v${first.version}` : '—';
  }

  protected templateFile(row: DocumentTemplate): string {
    return resolveLatestPublished(row.code)?.version.file?.fileName || listVersions(row.id)[0]?.file?.fileName || '—';
  }

  protected openTemplateWizard(code = 'FM-POR-1'): void {
    this.openTemplateEditor(code);
  }

  /** คลิกไฟล์ปัจจุบัน → เปิดหน้า editor (A4 + ตัวแปร) */
  protected openTemplateEditor(code = 'FM-POR-1'): void {
    void this.router.navigate(['/admin/form-templates'], {
      queryParams: { code, tab: 'edit' },
    });
  }

  /** แม่แบบที่มีไฟล์เผยแพร่แล้วในมุมมองที่เลือก */
  protected readonly liveTemplates = computed(() =>
    this.templatesForMeasure()
      .map((item) => item.row)
      .filter((row) => !!resolveLatestPublished(row.code)?.version.file),
  );

  protected templateLiveNote(row: DocumentTemplate): string {
    const live = resolveLatestPublished(row.code);
    if (!live?.version.file) return 'ยังไม่เผยแพร่';
    return `ใช้อยู่ v${live.version.version} · ${live.version.file.fileName}`;
  }

  /** เปิดดูแม่แบบที่ใช้งานอยู่ (พรีวิว A4 / ไฟล์เผยแพร่) */
  protected async viewCurrentTemplate(code: string): Promise<void> {
    const live = resolveLatestPublished(code);
    const tpl = listTemplates().find((row) => row.code === code);
    const working = tpl ? getWorkingHtml(tpl.id) : '';
    let body = working;
    if (!body) {
      try {
        const res = await fetch(masterPreviewHtmlUrl(code));
        if (res.ok) {
          const raw = normalizeMasterHtml(await res.text());
          body = raw.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1]?.trim() || raw;
        }
      } catch {
        body = '';
      }
    }
    if (!body) {
      const fileUrl = live?.version.file?.fileUrl;
      if (fileUrl) {
        window.open(fileUrl, '_blank', 'noopener');
        return;
      }
      window.alert('ยังไม่มีพรีวิวแม่แบบนี้');
      return;
    }
    const ver = live ? `v${live.version.version}` : 'ร่าง';
    const win = window.open('', '_blank', 'noopener');
    if (!win) {
      window.alert('เปิดหน้าต่างไม่ได้ — อนุญาตป๊อปอัปแล้วลองใหม่');
      return;
    }
    win.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${code} · แม่แบบที่ใช้อยู่</title>
<style>
@page{size:A4;margin:20mm 18mm}
body{margin:0;padding:20mm 18mm;background:#fff;color:#000;font-family:"TH Sarabun New","TH SarabunPSK","Cordia New",serif;font-size:16pt;line-height:1.5}
.banner{position:sticky;top:0;z-index:2;margin:-20mm -18mm 16px;padding:10px 18mm;background:#0E2346;color:#fff;font:600 14px system-ui,sans-serif}
.por-title-box,.por-textbox{border:1px solid #000;padding:8px 12px;margin:8px 0}
table{border-collapse:collapse;max-width:100%}
</style></head><body>
<div class="banner">${code} · แม่แบบที่ใช้อยู่ตอนนี้ (${ver})</div>
${body}
</body></html>`);
    win.document.close();
  }
}
