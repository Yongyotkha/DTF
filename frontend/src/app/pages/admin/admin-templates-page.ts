import { Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DftButton } from '../../button/button';
import { FileField } from '../../fields/file-field';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag } from '../../status-tag/status-tag';
import { TextEditorToolbar } from '../../text-editor-toolbar/text-editor-toolbar';
import { TopHeader } from '../../top-header/top-header';
import {
  applyRecommendedVariables,
  attachBlankPorToDraft,
  attachFileToVersion,
  buildMergeValues,
  buildReviewFindings,
  canPassReview,
  countTokensInHtml,
  createDraftVersion,
  draftOf,
  getTemplate,
  getWorkingHtml,
  hasPorBlankAsset,
  listTemplates,
  listVariables,
  listVersions,
  masterBlankFileUrl,
  masterPreviewHtmlUrl,
  mergeTemplateHtml,
  normalizeMasterHtml,
  publishVersion,
  resetDocumentTemplates,
  resolveLatestPublished,
  setVersionReview,
  setWorkingHtml,
  tokenOf,
} from './document-template-store';

/** 0 = แก้ไข · 1 = เผยแพร่ */
type WizardStep = 0 | 1;

/** ข้อมูลสมมติ 2 เคส — โชว์ว่าแม่แบบเดียวเติมค่าคนละชุด */
const DEMO_CASES: Record<string, Record<string, string>> = {
  AD1046: {
    'applicant.company': 'บมจ. สหวิริยาสตีลอินดัสตรี',
    'applicant.address': '28/1 อาคารประภาวิทย์ ชั้น 2-3 ถนนสุรศักดิ์ แขวงสีลม เขตบางรัก กรุงเทพฯ 10500',
    'applicant.phone': '02-630-0323',
    'applicant.fax': '02-630-0320',
    'applicant.agent': 'นายประกิต กาญจนการไกร',
    'applicant.nationality': 'ไทย',
    'applicant.filing_self_mark': '☐',
    'applicant.filing_all_mark': '☐',
    'applicant.filing_part_mark': '☑',
    'case.measure_ad_mark': '☑',
    'case.measure_cvd_mark': '☐',
    'goods.name_th': 'เหล็กแผ่นรีดร้อน',
    'goods.name_en': 'Hot-rolled flat steel',
    'goods.hs_codes': '7208, 7211, 7225, 7226',
    'goods.origin_countries': 'เวียดนาม, อียิปต์',
    'goods.duty_rate': '0–5%',
    'party.domestic_producers': 'บมจ. สหวิริยาสตีลอินดัสตรี',
    'party.foreign_producers': 'ผู้ผลิตในเวียดนาม / อียิปต์',
    'party.importers': 'ผู้นำเข้าในราชอาณาจักร',
    'margin.unit': 'บาท/ตัน',
    'margin.rows': '(ตารางส่วนต่างราคาตามประเทศ)',
    'case.ref': 'AD1046',
    'case.measure': 'AD',
    'case.base_ref': 'AD1046',
    'review.legal_article': 'ม.56',
    'review.reason': 'เปลี่ยนแปลงพฤติการณ์หลังประกาศผล',
    'duty.period': '5 ปี (ถึง พ.ศ. 2570)',
    'pledge.signer': 'นายประกิต กาญจนการไกร',
    'pledge.text': 'ข้าพเจ้าขอรับรองว่าข้อความในแบบเป็นความจริง…',
    'docs.annex_names':
      '1) สิ่งที่ส่งมาด้วย 1 พิกัดอัตราศุลกากรสินค้าที่ถูกพิจารณา.pdf\n2) สิ่งที่ส่งมาด้วย 2.1 พระราชกำหนดพิกัดอัตราศุลกากร.pdf',
    'docs.open_names':
      '1) คำขอ ปร.1 Noncon final ฉบับเปิดเผย.pdf\n2) สิ่งที่ส่งมาด้วย - บัญชีรายการ ฉบับเปิดเผย.pdf',
    'docs.closed_names':
      '1) คำขอ ปร.1 Noncon final ฉบับปกปิด.pdf\n2) สิ่งที่ส่งมาด้วย - บัญชีรายการ ฉบับปกปิด.pdf',
  },
  AD9999: {
    'applicant.company': 'บริษัท ตัวอย่าง สตีล จำกัด',
    'applicant.address': '99 ถนนตัวอย่าง เขตตัวอย่าง กรุงเทพฯ 10110',
    'applicant.phone': '02-111-2222',
    'applicant.fax': '',
    'applicant.agent': '',
    'applicant.nationality': 'ไทย',
    'applicant.filing_self_mark': '☑',
    'applicant.filing_all_mark': '☐',
    'applicant.filing_part_mark': '☐',
    'case.measure_ad_mark': '☑',
    'case.measure_cvd_mark': '☐',
    'goods.name_th': 'เหล็กแผ่นเคลือบสังกะสี',
    'goods.name_en': 'Galvanized steel sheet',
    'goods.hs_codes': '7210',
    'goods.origin_countries': 'จีน',
    'goods.duty_rate': '5%',
    'party.domestic_producers': 'บริษัท ตัวอย่าง สตีล จำกัด',
    'party.foreign_producers': 'ผู้ผลิตในจีน',
    'party.importers': 'บริษัท นำเข้าตัวอย่าง จำกัด',
    'margin.unit': 'บาท/ตัน',
    'margin.rows': '(ตารางส่วนต่างราคาจีน)',
    'case.ref': 'AD9999',
    'case.measure': 'AD',
    'case.base_ref': 'AD9999',
    'review.legal_article': 'ม.57',
    'review.reason': 'ทบทวนความจำเป็นต่อไปก่อนครบกำหนด',
    'duty.period': '5 ปี (ถึง พ.ศ. 2569)',
    'pledge.signer': 'นางสาวตัวอย่าง ใจดี',
    'pledge.text': 'ข้าพเจ้าขอรับรองว่าข้อความในแบบเป็นความจริง…',
    'docs.annex_names': '1) สิ่งที่ส่งมาด้วย 1 ตัวอย่าง.pdf',
    'docs.open_names': '1) แบบปร.1 ฉบับเปิดเผย-ตัวอย่าง.pdf',
    'docs.closed_names': '1) แบบปร.1 ฉบับปกปิด-ตัวอย่าง.pdf',
  },
};

@Component({
  selector: 'app-admin-templates-page',
  imports: [RouterLink, TopHeader, SideNav, DftButton, StatusTag, FileField, TextEditorToolbar],
  templateUrl: './admin-templates-page.html',
  styleUrls: ['./admin-users-page.css', './admin-templates-page.css'],
})
export class AdminTemplatesPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly pageKind = toSignal(
    this.route.data.pipe(map((data) => String(data['page'] ?? 'form'))),
    { initialValue: 'form' },
  );

  protected readonly isFormPage = computed(() => this.pageKind() === 'form');
  protected readonly tick = signal(0);
  protected readonly step = signal<WizardStep>(0);
  protected readonly flash = signal('');
  protected readonly uploadName = signal('');
  protected readonly templateCode = signal('FM-POR-1');

  protected readonly editorHost = viewChild<ElementRef<HTMLElement>>('tplEditor');
  protected readonly editorReady = signal(false);
  protected readonly previewMode = signal<'edit' | 'filled'>('edit');
  protected readonly selectedVarKey = signal('');
  protected readonly zoom = signal(1);
  private editorHtmlCache = '';
  private masterStyleEl: HTMLStyleElement | null = null;
  private bootSeq = 0;

  protected readonly officialFontName = 'TH SarabunPSK';
  protected editorFontSize = '16pt';
  protected editorLineHeight = '1.5';
  protected editorColor = '#0E2346';
  protected editorHighlight = 'transparent';
  protected editorMarks: Record<string, boolean> = {};
  protected readonly editorFontSizes = [
    { label: '14', value: '14pt' },
    { label: '16', value: '16pt' },
    { label: '18', value: '18pt' },
    { label: '20', value: '20pt' },
    { label: '22', value: '22pt' },
    { label: '24', value: '24pt' },
    { label: '28', value: '28pt' },
    { label: '36', value: '36pt' },
  ];
  protected readonly editorLineHeights = [
    { label: '1.0', value: '1' },
    { label: '1.15', value: '1.15' },
    { label: '1.5', value: '1.5' },
    { label: '2.0', value: '2' },
    { label: '2.5', value: '2.5' },
    { label: '3.0', value: '3' },
  ];
  protected readonly editorColors = [
    { label: 'หลัก', value: '#0E2346' },
    { label: 'รอง', value: '#5B6785' },
    { label: 'ลิงก์', value: '#2F73B0' },
    { label: 'ฟ้า', value: '#5CA4D9' },
    { label: 'เขียว', value: '#1E7F4F' },
    { label: 'ส้ม', value: '#E8801E' },
    { label: 'เหลือง', value: '#B7791F' },
    { label: 'แดง', value: '#C0182B' },
  ];
  protected readonly editorHighlights = [
    { label: 'ไม่มี', value: 'transparent' },
    { label: 'เหลือง', value: '#FDF3E1' },
    { label: 'เขียว', value: '#E8F4EE' },
    { label: 'ฟ้า', value: '#E6F1F9' },
    { label: 'ชมพู', value: '#FAECEE' },
    { label: 'เทา', value: '#F2F2F3' },
  ];

  protected readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  protected readonly zoomCss = computed(() => this.zoom());

  protected readonly blankFileUrl = computed(() => masterBlankFileUrl(this.templateCode()));

  constructor() {
    const sub = this.route.queryParamMap.subscribe((params) => {
      const code = String(params.get('code') || 'FM-POR-1').toUpperCase();
      const exists = listTemplates('form').some((row) => row.code === code && hasPorBlankAsset(row.code));
      this.templateCode.set(exists ? code : 'FM-POR-1');
      // tab=edit|publish จาก hub — ค่าเริ่มต้นคือ editor
      const tab = String(params.get('tab') || 'edit');
      this.step.set(tab === 'publish' ? 1 : 0);
      this.uploadName.set('');
      this.flash.set('');
      this.editorReady.set(false);
      this.previewMode.set('edit');
      this.selectedVarKey.set('');
      this.zoom.set(1);
      this.editorHtmlCache = '';
      this.refresh();
      void this.bootstrapReady();
    });
    this.destroyRef.onDestroy(() => {
      sub.unsubscribe();
      this.masterStyleEl?.remove();
      this.masterStyleEl = null;
    });
  }

  /** เฉพาะแม่แบบที่มี Master ใน assets — พร้อมใช้งานทันที */
  protected readonly formCatalog = computed(() => {
    this.tick();
    return listTemplates('form').filter((row) => hasPorBlankAsset(row.code));
  });

  protected readonly template = computed(() => {
    this.tick();
    return getTemplate(this.templateCode());
  });

  protected readonly templateId = computed(() => this.template()?.id || 'tpl-por1');

  protected readonly draft = computed(() => {
    this.tick();
    return draftOf(this.templateId());
  });

  protected readonly latest = computed(() => {
    this.tick();
    return resolveLatestPublished(this.templateCode());
  });

  protected readonly versions = computed(() => {
    this.tick();
    return listVersions(this.templateId());
  });

  protected readonly variables = computed(() => {
    this.tick();
    return listVariables(this.templateId()).filter((row) => row.enabled);
  });

  protected readonly allVariables = computed(() => {
    this.tick();
    return listVariables(this.templateId());
  });

  protected readonly findings = computed(() => {
    this.tick();
    const d = this.draft() ?? this.latest()?.version ?? this.versions()[0];
    if (!d) return [];
    return buildReviewFindings(this.templateId(), d.id);
  });

  protected readonly placementStats = computed(() => {
    this.tick();
    const html = getWorkingHtml(this.templateId()) || this.editorHtmlCache;
    const enabled = this.variables().map((row) => row.key);
    const required = this.variables().filter((row) => row.required).map((row) => row.key);
    if (!html || !enabled.length) {
      return {
        found: [] as string[],
        missing: required,
        total: enabled.length,
        requiredMissing: required,
      };
    }
    const all = countTokensInHtml(html, enabled);
    const requiredMissing = required.filter((key) => !all.found.includes(key));
    return {
      found: all.found,
      missing: requiredMissing,
      total: enabled.length,
      requiredMissing,
    };
  });

  protected refresh(): void {
    this.tick.update((n) => n + 1);
  }

  protected selectTemplate(code: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { code },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected go(step: WizardStep): void {
    this.step.set(step);
    this.flash.set('');
    if (step === 0) void this.ensureEditorLoaded();
  }

  /** เตรียม Master + ตัวแปร + เปิด editor ให้พร้อมใช้ทันที */
  private async bootstrapReady(): Promise<void> {
    const seq = ++this.bootSeq;
    const id = this.templateId();
    const code = this.templateCode();
    const name = this.template()?.nameTh || code;

    let d = draftOf(id);
    if (!d) {
      createDraftVersion(id, `ร่าง ${name}`);
      d = draftOf(id);
    }
    if (d && hasPorBlankAsset(code) && !d.file) {
      attachBlankPorToDraft(d.id, code);
    }
    applyRecommendedVariables(id);
    this.refresh();

    const first = listVariables(id).find((row) => row.enabled);
    if (first) this.selectedVarKey.set(first.key);

    if (seq !== this.bootSeq) return;
    await this.ensureEditorLoaded();
    if (seq !== this.bootSeq) return;
    if (this.editorReady()) {
      const html = this.readEditorHtml();
      const hasTokens = html.includes('{{');
      this.flash.set(
        hasTokens
          ? 'แม่แบบมีตัวแปรครบแล้ว — พร้อมดึงข้อมูลจากแบบฟอร์ม'
          : 'โหลด Master แล้ว — แทรกตัวแปรจากแผงขวาให้ครบก่อนเผยแพร่',
      );
    }
  }

  private stripScripts(html: string): string {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/on\w+="[^"]*"/gi, '')
      .replace(/on\w+='[^']*'/gi, '');
  }

  private fillDemoTokens(html: string): string {
    const data = DEMO_CASES['AD1046'] || {};
    const values = buildMergeValues(this.variables(), {}, data);
    return mergeTemplateHtml(html, values, { keepMissing: true });
  }

  private extractMasterParts(raw: string): { body: string; css: string } {
    const cleaned = this.stripScripts(normalizeMasterHtml(raw));
    const css = [...cleaned.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
    const body = cleaned.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1]?.trim() || cleaned;
    return { body, css };
  }

  /** จำกัดสไตล์ Master ไว้ใน editor — ไม่ให้ body/html ของไฟล์ต้นฉบับไปเพี้ยนทั้งหน้าแอดมิน */
  private injectMasterCss(css: string): void {
    if (!this.masterStyleEl) {
      this.masterStyleEl = document.createElement('style');
      this.masterStyleEl.id = 'dft-tpl-master-styles';
      document.head.appendChild(this.masterStyleEl);
    }
    const scope = '.tpl-a4 .bundle-amend-editor';
    const scoped = String(css || '')
      .replace(/@page\s*\{[\s\S]*?\}/gi, '')
      .replace(/\bhtml\s*,\s*body\b/gi, scope)
      .replace(/(^|[,{]\s*)body\b/gi, `$1${scope}`)
      .replace(/(^|[,{]\s*)html\b/gi, `$1${scope}`)
      .replace(/\bwidth\s*:\s*210mm\s*;?/gi, '')
      .replace(/\bmin-height\s*:\s*297mm\s*;?/gi, '')
      .replace(new RegExp(`(${scope.replace(/\./g, '\\.')}\\s*\\{[^}]*?)\\bpadding\\s*:[^;]+;?`, 'gi'), '$1')
      .replace(new RegExp(`(${scope.replace(/\./g, '\\.')}\\s*\\{[^}]*?)\\bmargin\\s*:[^;]+;?`, 'gi'), '$1');
    this.masterStyleEl.textContent = scoped;
  }

  private editorEl(): HTMLElement | null {
    return this.editorHost()?.nativeElement ?? null;
  }

  protected async ensureEditorLoaded(force = false): Promise<void> {
    const id = this.templateId();
    const existing = getWorkingHtml(id);
    // ใช้แคชได้เมื่อมีโทเคนฝังแล้ว (แม่แบบพร้อมดึงจากฟอร์ม) และมีโครงต้นฉบับ
    const cacheOk =
      !!existing &&
      !force &&
      !existing.includes('<html') &&
      existing.includes('por-doc') &&
      (existing.includes('{{') || existing.includes('data-por-tokenized'));
    if (cacheOk) {
      this.editorHtmlCache = existing;
      this.editorReady.set(true);
      this.refresh();
      this.paintEditor(existing);
      return;
    }
    const url = masterPreviewHtmlUrl(this.templateCode());
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const raw = await res.text();
      const parts = this.extractMasterParts(raw);
      this.injectMasterCss(parts.css);
      this.editorHtmlCache = parts.body;
      setWorkingHtml(id, parts.body);
      this.editorReady.set(true);
      this.refresh();
      this.paintEditor(parts.body);
    } catch {
      this.editorReady.set(false);
      this.flash.set('โหลด Master ไม่ได้ — ตรวจไฟล์ preview ใน assets');
    }
  }

  private paintEditor(html: string, tries = 0): void {
    const host = this.editorEl();
    if (!host) {
      if (tries < 24) window.setTimeout(() => this.paintEditor(html, tries + 1), 40);
      return;
    }
    host.innerHTML = html;
    host.contentEditable = this.previewMode() === 'edit' ? 'true' : 'false';
    host.style.lineHeight = this.editorLineHeight;
    this.refreshEditorMarks();
    window.requestAnimationFrame(() => this.zoomFit());
  }

  protected readEditorHtml(): string {
    return this.editorEl()?.innerHTML || this.editorHtmlCache || getWorkingHtml(this.templateId());
  }

  protected saveEditor(): void {
    const html = this.readEditorHtml();
    this.editorHtmlCache = html;
    setWorkingHtml(this.templateId(), html);
    this.flash.set('บันทึกตำแหน่งตัวแปรในเอกสารพรีวิวแล้ว');
    this.refresh();
  }

  protected onEditorInput(): void {
    this.saveEditor();
    this.refreshEditorMarks();
  }

  protected selectVar(key: string): void {
    this.selectedVarKey.set(key);
  }

  protected insertVar(key: string): void {
    this.selectedVarKey.set(key);
    this.insertTokenAtCursor(tokenOf(key));
  }

  protected insertSelectedVar(): void {
    const key = this.selectedVarKey();
    if (!key) {
      this.flash.set('เลือกตัวแปรทางขวาก่อน แล้วคลิกตำแหน่งในเอกสาร');
      return;
    }
    this.insertTokenAtCursor(tokenOf(key));
  }

  protected insertTokenAtCursor(token: string): void {
    const host = this.editorEl();
    if (!host) {
      void this.ensureEditorLoaded().then(() => this.insertTokenAtCursor(token));
      return;
    }
    host.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !host.contains(selection.anchorNode)) {
      host.appendChild(document.createTextNode(` ${token} `));
      this.flash.set(`แทรก ${token} ท้ายเอกสาร — คลิกตำแหน่งก่อนแทรกจะแม่นกว่า`);
    } else {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const node = document.createTextNode(token);
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      this.flash.set(`แทรก ${token} ที่ตำแหน่งเคอร์เซอร์แล้ว`);
    }
    this.saveEditor();
  }

  protected copyToken(key: string): void {
    const token = tokenOf(key);
    void navigator.clipboard?.writeText(token);
    this.selectedVarKey.set(key);
    this.flash.set(`คัดลอก ${token} แล้ว — วางในเอกสารหรือแทรกที่เคอร์เซอร์`);
  }

  protected setPreviewMode(mode: 'edit' | 'filled'): void {
    if (mode === 'filled') this.saveEditor();
    this.previewMode.set(mode);
    this.refresh();
    const html = getWorkingHtml(this.templateId()) || this.editorHtmlCache;
    this.paintEditor(mode === 'filled' ? this.fillDemoTokens(html) : html);
  }

  protected reloadMasterPreview(): void {
    void this.ensureEditorLoaded(true);
  }

  protected zoomIn(): void {
    this.zoom.set(Math.min(1.5, Math.round((this.zoom() + 0.1) * 10) / 10));
  }

  protected zoomOut(): void {
    this.zoom.set(Math.max(0.45, Math.round((this.zoom() - 0.1) * 10) / 10));
  }

  /** ย่อกระดาษให้กว้างพอดีช่อง editor โดยไม่บีบเนื้อหาต้นฉบับ */
  protected zoomFit(): void {
    const canvas = document.querySelector('.tpl-a4 .word-print-canvas') as HTMLElement | null;
    if (!canvas) {
      this.zoom.set(0.75);
      return;
    }
    const pad = 48;
    const a4Px = (210 / 25.4) * 96;
    const next = Math.min(1, Math.max(0.45, (canvas.clientWidth - pad) / a4Px));
    this.zoom.set(Math.round(next * 100) / 100);
  }

  protected zoomReset(): void {
    this.zoom.set(1);
  }

  protected editorFormat(command: string, value?: string): void {
    const host = this.editorEl();
    host?.focus();
    document.execCommand('styleWithCSS', false, 'true');
    if (command === 'formatBlock' && value) {
      document.execCommand(command, false, value);
    } else {
      document.execCommand(command, false, value);
    }
    this.lockOfficialFont();
    this.saveEditor();
    this.refreshEditorMarks();
  }

  protected editorApplyFontSize(size: string): void {
    this.editorFontSize = size;
    const host = this.editorEl();
    host?.focus();
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('fontSize', false, '3');
    host?.querySelectorAll('font[size="3"]').forEach((node) => {
      const span = document.createElement('span');
      span.style.fontSize = size;
      span.style.fontFamily = this.officialFontName;
      span.innerHTML = node.innerHTML;
      node.replaceWith(span);
    });
    this.lockOfficialFont();
    this.saveEditor();
  }

  protected editorApplyColor(color: string): void {
    this.editorColor = color;
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('foreColor', false, color);
    this.lockOfficialFont();
    this.saveEditor();
    this.refreshEditorMarks();
  }

  protected editorApplyHighlight(color: string): void {
    this.editorHighlight = color;
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('hiliteColor', false, color === 'transparent' ? 'transparent' : color);
    this.lockOfficialFont();
    this.saveEditor();
    this.refreshEditorMarks();
  }

  protected editorApplyLineHeight(value: string): void {
    this.editorLineHeight = value;
    const host = this.editorEl();
    if (host) host.style.lineHeight = value;
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('formatBlock', false, 'p');
    host?.querySelectorAll('p, h1, h2, h3, li, td, th, div').forEach((node) => {
      (node as HTMLElement).style.lineHeight = value;
    });
    this.saveEditor();
  }

  protected insertEditorTable(): void {
    const table =
      '<table class="amend-table"><tbody>' +
      '<tr><td>หัวข้อ</td><td>รายละเอียด</td></tr>' +
      '<tr><td>&nbsp;</td><td>&nbsp;</td></tr>' +
      '</tbody></table><p><br></p>';
    this.editorFormat('insertHTML', table);
  }

  protected insertEditorHr(): void {
    this.editorFormat('insertHorizontalRule');
  }

  protected insertEditorPageBreak(): void {
    const breakHtml =
      `<div class="word-page-break" data-page-break="1" contenteditable="false"></div>` +
      `<p style="font-family:${this.officialFontName};font-size:16pt;line-height:1.15;margin:0"><br></p>`;
    this.editorFormat('insertHTML', breakHtml);
  }

  private lockOfficialFont(): void {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const root = this.editorEl();
    if (!root || !root.contains(range.commonAncestorContainer)) return;
    const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_ELEMENT);
    const nodes: HTMLElement[] = [];
    if (range.commonAncestorContainer instanceof HTMLElement) nodes.push(range.commonAncestorContainer);
    let cur = walker.nextNode();
    while (cur) {
      if (cur instanceof HTMLElement) nodes.push(cur);
      cur = walker.nextNode();
    }
    for (const el of nodes) {
      if (root.contains(el)) el.style.fontFamily = this.officialFontName;
    }
  }

  protected refreshEditorMarks(): void {
    const cmds = [
      'bold',
      'italic',
      'underline',
      'strikeThrough',
      'subscript',
      'superscript',
      'justifyLeft',
      'justifyCenter',
      'justifyRight',
      'justifyFull',
      'insertUnorderedList',
      'insertOrderedList',
    ];
    const next: Record<string, boolean> = {};
    for (const cmd of cmds) {
      try {
        next[cmd] = document.queryCommandState(cmd);
      } catch {
        next[cmd] = false;
      }
    }
    this.editorMarks = next;
  }

  protected token(key: string): string {
    return tokenOf(key);
  }

  protected resetSeed(): void {
    resetDocumentTemplates();
    this.uploadName.set('');
    this.step.set(0);
    this.editorReady.set(false);
    this.editorHtmlCache = '';
    this.refresh();
    void this.bootstrapReady();
  }

  protected onUpload(file: File | null): void {
    const id = this.templateId();
    const name = this.template()?.nameTh || this.templateCode();
    let d = this.draft();
    if (!d) {
      createDraftVersion(id, `ร่าง ${name}`);
      d = draftOf(id);
    }
    if (!d) return;
    if (!file) {
      this.uploadName.set('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const updated = attachFileToVersion(d!.id, {
        fileName: file.name,
        fileSize: file.size,
        fileUrl: String(reader.result || ''),
        source: 'upload',
      });
      if (!updated) {
        this.flash.set('อัปโหลดได้เฉพาะร่าง');
        return;
      }
      applyRecommendedVariables(this.templateId());
      this.uploadName.set(file.name);
      this.flash.set(`ใช้ไฟล์ ${file.name} แล้ว`);
      this.refresh();
    };
    reader.onerror = () => this.flash.set('อ่านไฟล์ไม่สำเร็จ');
    reader.readAsDataURL(file);
  }

  /** ผ่านตรวจ (ถ้ายัง) แล้วเผยแพร่ในคลิกเดียว */
  protected publishReady(): void {
    const d = this.draft();
    if (!d) {
      this.flash.set('ยังไม่มีร่าง — ระบบจะเตรียมให้อัตโนมัติเมื่อโหลดหน้า');
      void this.bootstrapReady();
      return;
    }
    if (d.reviewStatus !== 'pass') {
      const gate = canPassReview(this.templateId(), d.id);
      if (!gate.ok) {
        this.flash.set(gate.reason);
        return;
      }
      const reviewed = setVersionReview(d.id, 'pass');
      if (!reviewed.ok) {
        this.flash.set(reviewed.reason);
        return;
      }
    }
    const result = publishVersion(d.id);
    if (!result.ok) {
      this.flash.set(result.reason);
      return;
    }
    this.flash.set(`เผยแพร่ v${result.version.version} แล้ว`);
    this.uploadName.set('');
    this.refresh();
  }

  protected openUrl(url: string): void {
    if (url) window.open(url, '_blank', 'noopener');
  }

  protected backToHub(): void {
    void this.router.navigate(['/admin/form-measure-map'], { queryParams: { tab: 'templates' } });
  }

  protected openFormPage(): void {
    const code = this.templateCode();
    const route =
      code === 'FM-POR-1' ? '/requests/por-1' : code === 'FM-SG-APP' ? '/requests/sg' : null;
    if (!route) {
      this.flash.set('ยังไม่มีหน้ากรอกสำหรับรหัสนี้');
      return;
    }
    void this.router.navigate([route], {
      queryParams: { view: '1', fromTemplate: '1' },
    });
  }

  protected currentName(): string {
    return this.template()?.nameTh || this.templateCode();
  }

  /** ชื่อไฟล์แม่แบบที่ใช้อยู่ (เผยแพร่ หรือ Master ตั้งต้น) */
  protected readonly currentFileName = computed(() => {
    this.tick();
    const live = this.latest()?.version.file?.fileName;
    if (live) return live;
    const draftFile = this.draft()?.file?.fileName;
    if (draftFile) return draftFile;
    const code = this.templateCode();
    return hasPorBlankAsset(code) ? `${code}_blank.docx` : '—';
  });

  protected focusEditor(): void {
    this.step.set(0);
    void this.ensureEditorLoaded(true);
    this.flash.set('เปิด editor แล้ว — แม่แบบพร้อมตัวแปรสำหรับดึงจากแบบฟอร์ม');
  }
}
