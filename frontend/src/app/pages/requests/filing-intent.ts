import { Router } from '@angular/router';
import { inject } from '@angular/core';
import { requestMeasures } from './form-catalog';
import { caseForForm, caseNumberLabel, findListedCase, type ListedCase } from './request-cases';

const key = 'dft-filing-intent';

export type FilingIntent = {
  measure: string;
  codes: readonly string[];
  kind?: 'new' | 'review';
  /** Case ID ของมาตรการเดิม เมื่อยื่นทบทวน หรือมาตรการ AD/CVD ที่ถูกหลบเลี่ยง เมื่อยื่น ปร.6 ใหม่ */
  caseId?: string;
};

export function saveFilingIntent(intent: FilingIntent): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(intent));
  } catch {
    /* private browsing */
  }
}

export function readFilingIntent(): FilingIntent | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as FilingIntent;
    if (!value?.measure || !Array.isArray(value.codes)) return null;
    return value;
  } catch {
    return null;
  }
}

export function clearFilingIntent(): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* private browsing */
  }
}

/** เคสที่ประกาศผลแล้ว ซึ่งคำขอทบทวนหรือคำขอหลบเลี่ยง (ปร.6) นี้อ้างอิง */
export function reviewSourceCase(): ListedCase | null {
  const intent = readFilingIntent();
  if (!intent?.caseId) return null;
  return findListedCase(intent.caseId) ?? null;
}

export function reviewSourceLabel(formCode = ''): string {
  const intent = readFilingIntent();
  if (!intent?.caseId) return '';
  const item = (formCode ? caseForForm(intent.caseId, formCode) : undefined) ?? reviewSourceCase();
  const code = item ? caseNumberLabel(item) : intent.caseId;
  const goods = item?.goods ? ` · ${item.goods}` : '';
  const kind = item?.kind ? ` · ${item.kind}` : '';
  const status = item?.status ? ` · ${item.status}` : '';
  return `อ้างอิง Case ID ${code}${goods}${kind}${status}`;
}

export function cvdChosen(): boolean {
  return dutyFromEntry() === 'subsidy';
}

/** มาตรการที่เลือกไว้ตอนเข้าแบบ ตอบโต้การทุ่มตลาดหรือการอุดหนุน */
export function dutyFromEntry(): 'dumping' | 'subsidy' | '' {
  const router = inject(Router);
  const query = router.parseUrl(router.url).queryParams['measure'];
  if (query === 'cvd') return 'subsidy';
  if (query === 'ad') return 'dumping';
  const intent = readFilingIntent()?.measure;
  if (intent === 'มาตรการ CVD') return 'subsidy';
  if (intent === 'มาตรการ AD') return 'dumping';
  return '';
}

export function filingMeasureTitle(fallback = 'มาตรการ AD'): string {
  const measure = readFilingIntent()?.measure || fallback;
  const label = requestMeasures.find((item) => item.value === measure)?.label ?? 'การทุ่มตลาด (AD)';
  return `ยื่นคำขอ ${label}`;
}

export function goToFormUpload(router: Router, code: string): void {
  const intent = readFilingIntent();
  const measure = intent?.measure || 'มาตรการ AD';
  const codes = intent?.codes?.length ? [...intent.codes] : [code];
  saveFilingIntent({ measure, codes });
  void router.navigateByUrl('/requests/upload', { state: { measure, codes } });
}
