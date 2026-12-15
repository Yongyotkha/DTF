import { ChangeDetectorRef, Component, inject, Input, OnChanges, SimpleChanges } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { StatusTag } from '../../status-tag/status-tag';
import { formCodeIn } from './case-form';
import { formPartsByCase } from './form-parts';
import { ListedCase, stepLabel } from './request-cases';

export type DossierTab = 'form' | 'docs' | 'inquiry' | 'draftFinal' | 'finalResult';

type DossierRow = { tab: DossierTab; stage: string; sub: string; name: string; href: string; size: number };
type DossierFile = { name: string; href: string; ext: string; size: string; viewable: boolean };
type DossierGroup = { stage: string; subs: { sub: string; files: DossierFile[] }[]; count: number };
type FormSlotView = { label: string; files: DossierFile[]; missing: string[]; empty: string };
type FormPartView = { no: string; title: string; note: string; slots: FormSlotView[] };
type NavItem = { key: string; label: string; count: number; child: boolean };
type NavSection = { title: string; items: NavItem[] };

const FORM_KEY = 'form';
const NAV_SECTIONS = ['ผู้ยื่น', 'หน่วยงานที่เกี่ยวข้อง', 'เอกสารอื่นในแฟ้มคดี'];

// จัดกลุ่มหัวข้อเอกสารตามชื่อกลุ่มจริงในแฟ้ม: คำขอของผู้ยื่น / ข้อมูลจากหน่วยงาน / ที่เหลือ
function navSectionOf(stage: string): string {
  if (/สถิติ|หนังสือ|ศุลกากร|หน่วยงาน/.test(stage)) return 'หน่วยงานที่เกี่ยวข้อง';
  if (/Complaint|คำขอ|ผู้ยื่น|แบบฟอร์ม|แผนปรับตัว|สิ่งที่ส่งมาด้วย|เอกสารประกอบ|หนังสือแก้ไข/.test(stage)) return 'ผู้ยื่น';
  return 'เอกสารอื่นในแฟ้มคดี';
}

let loading: Promise<Record<string, DossierRow[]>> | null = null;

function loadDossiers(): Promise<Record<string, DossierRow[]>> {
  const url = new URL('assets/samples/dossiers.json', document.baseURI).href;
  loading ??= fetch(url)
    .then((res) => res.json() as Promise<Record<string, unknown[][]>>)
    .then((raw) => {
      const out: Record<string, DossierRow[]> = {};
      for (const [id, rows] of Object.entries(raw)) {
        out[id] = rows.map((r) => ({ tab: r[0] as DossierTab, stage: r[1] as string, sub: r[2] as string, name: r[3] as string, href: r[4] as string, size: r[5] as number }));
      }
      return out;
    })
    .catch(() => ({}));
  return loading;
}

const heading: Record<DossierTab, { title: string; note: string }> = {
  form: { title: 'แบบคำขอและเอกสารที่ยื่น', note: 'แบบที่ผู้ยื่นส่งเข้าระบบ พร้อมฉบับเปิดเผยและฉบับปกปิด' },
  docs: { title: 'ตรวจสอบเอกสาร', note: 'คำขอ ข้อมูลประกอบ และเอกสารแก้ไขตามที่กรมแจ้ง เรียงตามครั้งที่ยื่น' },
  inquiry: { title: 'เปิดการทบทวนและรวบรวมข้อมูล', note: 'วาระอนุกรรมการและ ทตอ. ประกาศเปิดทบทวน แบบสอบถาม คำตอบ และการตรวจสอบข้อเท็จจริง' },
  draftFinal: { title: 'ร่างผลการทบทวน', note: 'วาระร่างผล การรับฟังความเห็น (Hearing) และความเห็นหน่วยงานที่เกี่ยวข้อง' },
  finalResult: { title: 'ผลการทบทวนสิ้นสุด', note: 'วาระผลสิ้นสุด ประกาศคณะกรรมการ ทตอ. และประกาศกรม' },
};

/** คำขอหลบเลี่ยงมาตรการ (AC) ใช้คำว่า ไต่สวน แทน ทบทวน */
const headingAc: Record<DossierTab, { title: string; note: string }> = {
  ...heading,
  inquiry: { title: 'เปิดไต่สวนและรวบรวมข้อมูล', note: 'วาระอนุกรรมการและ ทตอ. ประกาศเปิดไต่สวน แบบสอบถาม คำตอบ และการตรวจสอบข้อเท็จจริง' },
  draftFinal: { title: 'ร่างผลการไต่สวน', note: 'วาระร่างผล การรับฟังความเห็น (Hearing) และความเห็นหน่วยงานที่เกี่ยวข้อง' },
  finalResult: { title: 'ผลการไต่สวนสิ้นสุด', note: 'วาระผลสิ้นสุด ประกาศคณะกรรมการ ทตอ. และประกาศกรม' },
};

@Component({
  selector: 'app-case-dossier',
  imports: [StatusTag, NgTemplateOutlet],
  templateUrl: './case-dossier.html',
  styleUrl: './case-dossier.css',
})
export class CaseDossier implements OnChanges {
  @Input({ required: true }) item!: ListedCase;
  @Input({ required: true }) tab: DossierTab = 'form';
  protected groups: DossierGroup[] = [];
  protected total = 0;
  protected ready = false;
  protected forms: string[] = [];
  protected formParts: FormPartView[] = [];
  protected nav: NavSection[] = [];
  protected selected = '';
  protected readonly formKey = FORM_KEY;
  private seq = 0;
  private readonly cdr = inject(ChangeDetectorRef);

  protected get head(): { title: string; note: string } {
    return (this.item.base ? headingAc : heading)[this.tab];
  }

  // โหมดเมนูหัวข้อ: ใช้เฉพาะแท็บเอกสารของเคสที่มีแบบฟอร์มจัดลำดับไว้
  protected get treeMode(): boolean {
    return this.tab === 'docs' && this.formParts.length > 0;
  }

  protected get formCount(): number {
    return this.formParts.reduce((sum, part) => sum + part.slots.reduce((s, slot) => s + slot.files.length, 0), 0);
  }

  protected get selectedGroup(): DossierGroup | undefined {
    return this.groups.find((group) => group.stage === this.selected);
  }

  protected get shownParts(): { index: number; part: FormPartView }[] {
    if (this.selected === FORM_KEY) return this.formParts.map((part, index) => ({ index, part }));
    const match = /^form:(\d+)$/.exec(this.selected);
    if (!match) return [];
    const index = Number(match[1]);
    const part = this.formParts[index];
    return part ? [{ index, part }] : [];
  }

  protected get selectedLabel(): string {
    return this.nav.flatMap((section) => section.items).find((item) => item.key === this.selected)?.label ?? '';
  }

  protected select(key: string): void {
    this.selected = key;
  }

  protected get steps(): { name: string; state: string; date: string; tone: 'success' | 'info' | 'neutral' }[] {
    const last = this.item.steps.length - 1;
    return this.item.steps.map((step, index) => {
      const reached = step.state === 'done' || (index === last && step.state === 'current' && this.item.tone === 'success');
      return {
        name: stepLabel(step.name),
        state: reached ? 'เสร็จสิ้น' : step.state === 'current' ? 'กำลังดำเนินการ' : 'ยังไม่ถึงขั้นนี้',
        date: step.date ?? '',
        tone: reached ? 'success' : step.state === 'current' ? 'info' : 'neutral',
      };
    });
  }

  protected get facts(): { label: string; value: string }[] {
    const item = this.item;
    return [
      { label: 'เลขที่อ้างอิงคำขอ', value: item.ref },
      { label: 'Case ID', value: item.code },
      { label: 'ประเภท', value: item.measure },
      { label: 'สินค้า', value: item.goods },
      ...(item.base ? [{ label: 'มาตรการที่ถูกหลบเลี่ยง (Case ID)', value: item.base }] : []),
      { label: item.base ? 'ประเทศที่เกี่ยวข้อง' : 'ประเทศที่ถูกทบทวน', value: item.countries.join(' · ') },
      { label: 'ผู้ยื่นคำขอ', value: item.applicant ?? '' },
      { label: 'วันที่ยื่นคำขอ', value: item.created },
      { label: 'สถานะ', value: item.status },
    ].filter((row) => row.value);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['item'] || changes['tab']) void this.load();
  }

  private async load(): Promise<void> {
    const run = ++this.seq;
    const all = await loadDossiers();
    if (run !== this.seq) return;
    const caseRows = all[this.item.id] ?? [];
    const toFile = (row: DossierRow): DossierFile => {
      const ext = row.name.split('.').pop()?.toLowerCase() ?? '';
      return {
        name: row.name,
        href: new URL(row.href, document.baseURI).href,
        ext: ext.toUpperCase(),
        size: row.size > 1048576 ? `${(row.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(row.size / 1024))} KB`,
        viewable: ext === 'pdf',
      };
    };
    // เรียงเอกสารตามลำดับส่วนของแบบฟอร์มที่ยื่นจริง (เฉพาะแท็บเอกสาร) ไฟล์ที่จัดเข้าส่วนแล้วจะไม่ซ้ำในกลุ่มด้านล่าง
    const placed = new Set<string>();
    this.formParts = [];
    const parts = this.tab === 'docs' ? formPartsByCase[this.item.id] ?? [] : [];
    if (parts.length) {
      this.formParts = parts.map((part) => ({
        no: part.no,
        title: part.title,
        note: part.note ?? '',
        slots: part.slots.map((slot) => {
          const files: DossierFile[] = [];
          const missing: string[] = [];
          for (const name of slot.files) {
            const row = caseRows.find((r) => r.name === name && r.tab === 'docs') ?? caseRows.find((r) => r.name === name);
            if (row && !placed.has(row.href)) {
              placed.add(row.href);
              files.push(toFile(row));
            } else if (!row) {
              missing.push(name);
            }
          }
          return { label: slot.label, files, missing, empty: slot.empty ?? '' };
        }),
      }));
    }
    const rows = caseRows.filter((row) => row.tab === this.tab && !placed.has(row.href));
    const byStage = new Map<string, Map<string, DossierFile[]>>();
    for (const row of rows) {
      const subs = byStage.get(row.stage) ?? new Map<string, DossierFile[]>();
      const files = subs.get(row.sub) ?? [];
      files.push(toFile(row));
      subs.set(row.sub, files);
      byStage.set(row.stage, subs);
    }
    this.groups = [...byStage.entries()].map(([stage, subs]) => {
      const list = [...subs.entries()].map(([sub, files]) => ({ sub, files }));
      return { stage, subs: list, count: list.reduce((sum, row) => sum + row.files.length, 0) };
    });
    this.total = this.groups.reduce((sum, group) => sum + group.count, 0);

    // เมนูหัวข้อ: ผู้ยื่น (แบบคำขอ → ส่วนย่อย) / หน่วยงานที่เกี่ยวข้อง / เอกสารอื่น
    const sections = new Map<string, NavItem[]>(NAV_SECTIONS.map((title) => [title, []]));
    if (this.formParts.length) {
      const items = sections.get('ผู้ยื่น') ?? [];
      items.push({ key: FORM_KEY, label: 'แบบคำขอ (ตามแบบฟอร์ม)', count: this.formCount, child: false });
      this.formParts.forEach((part, index) => {
        const count = part.slots.reduce((sum, slot) => sum + slot.files.length, 0);
        items.push({ key: `form:${index}`, label: `${part.no} · ${part.title}`, count, child: true });
      });
    }
    for (const group of this.groups) {
      sections.get(navSectionOf(group.stage))?.push({ key: group.stage, label: group.stage, count: group.count, child: false });
    }
    this.nav = NAV_SECTIONS.map((title) => ({ title, items: sections.get(title) ?? [] })).filter((section) => section.items.length);
    const keys = this.nav.flatMap((section) => section.items.map((item) => item.key));
    if (!keys.includes(this.selected)) this.selected = keys[0] ?? '';

    const codes = new Set<string>();
    for (const row of (all[this.item.id] ?? []).filter((r) => r.tab === 'form')) {
      const code = formCodeIn(row.name);
      if (code) codes.add(code);
    }
    this.forms = [...codes];
    this.ready = true;
    this.cdr.markForCheck();
  }
}
