import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { DataTable } from '../../data-table/data-table';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag } from '../../status-tag/status-tag';
import { StepperOne, StepperOneItem } from '../../stepper-1/stepper-1';
import { TopHeader } from '../../top-header/top-header';
import { Accounts, roleHome } from '../../accounts';

type Source = { short: string; name: string; sent: string; volume: number[] };

const years = ['ปี 2560', 'ปี 2561', 'ปี 2562', 'ปี 2563'];

/** ปริมาณการขายในประเทศ (ตัน) จากตาราง Verify รวมอุตสาหกรรมภายใน 05/07/2564 ของ AD1046 */
const sources: Source[] = [
  { short: 'SSI', name: 'บมจ. สหวิริยาสตีลอินดัสตรี', sent: 'แบบสอบถาม ฉบับปกปิด', volume: [1133303.821, 1246676.734, 1092686.28, 867500.912] },
  { short: 'GJS', name: 'บมจ. จี เจ สตีล', sent: 'แบบสอบถาม ฉบับปกปิด', volume: [812112.536, 1396645.898, 710341.609, 704432.885] },
  { short: 'GST', name: 'บมจ. จี สตีล', sent: 'แบบสอบถาม ฉบับปกปิด', volume: [569224.055, 2772.225, 259775.575, 577377.095] },
  { short: 'SPM', name: 'บมจ. สหวิริยาเพลทมิล', sent: 'แบบสอบถาม ฉบับปกปิด', volume: [97256.4, 94067.3, 55102.8, 65813.5] },
];

const number = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const whole = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 0 });

function trend(values: number[]): string {
  const first = values[0];
  const last = values[values.length - 1];
  const change = ((last - first) / first) * 100;
  if (Math.abs(change) < 5) return 'ทรงตัว';
  return change > 0 ? 'เพิ่มขึ้น' : 'ลดลง';
}

@Component({
  selector: 'app-confidential-page',
  imports: [TopHeader, SideNav, DftButton, StepperOne, DataTable, StatusTag],
  templateUrl: './confidential-page.html',
  styleUrl: './confidential-page.css',
})
export class ConfidentialPage {
  protected locked = true;
  protected saved = false;

  constructor(
    private readonly router: Router,
    private readonly accounts: Accounts,
  ) {}

  protected readonly caseId = 'AD1046';
  protected readonly caseName = 'เหล็กแผ่นรีดร้อนชนิดเป็นม้วนและไม่เป็นม้วน จากเวียดนามและอียิปต์';
  protected readonly measure = 'AD (ตอบโต้การทุ่มตลาด)';
  protected readonly item = 'ปริมาณการขายในประเทศ (ตัน)';

  protected get steps(): StepperOneItem[] {
    const done = (label: string, number: string): StepperOneItem => ({ state: 'success', label, number });
    return [
      done('รวบรวมข้อมูลจากบริษัท', '1'),
      { state: this.locked ? 'success' : 'pending', label: 'ล็อกตัวเลขดิบ', number: '2' },
      { state: this.locked ? (this.saved ? 'success' : 'pending') : 'disabled', label: 'แปลงเป็นดัชนี', number: '3' },
      { state: this.saved ? 'success' : 'disabled', label: 'ตรวจทานและบันทึกฉบับเปิดเผย', number: '4' },
    ];
  }

  protected get stepIndex(): number {
    if (this.saved) return 4;
    return this.locked ? 3 : 2;
  }

  protected readonly rawColumns = ['บริษัท', ...years, 'ที่มา'];

  protected get rawRows(): string[][] {
    const rows = sources.map((row) => [`${row.short} · ${row.name}`, ...row.volume.map((v) => whole.format(v)), row.sent]);
    const total = years.map((_, index) => sources.reduce((sum, row) => sum + row.volume[index], 0));
    rows.push(['รวมทุกบริษัท', ...total.map((v) => whole.format(v)), 'คำนวณโดยระบบ']);
    return rows;
  }

  protected readonly publicColumns = ['บริษัท', ...years.map((year, index) => (index === 0 ? `${year} (ฐาน = 100)` : year)), 'แนวโน้ม'];

  protected get publicRows(): string[][] {
    const index = (values: number[]) => values.map((value) => number.format((value / values[0]) * 100));
    const rows = sources.map((row) => [`${row.short} · ${row.name}`, ...index(row.volume), trend(row.volume)]);
    const total = years.map((_, i) => sources.reduce((sum, row) => sum + row.volume[i], 0));
    rows.push(['รวมทุกบริษัท', ...index(total), trend(total)]);
    return rows;
  }

  protected toggleLock(): void {
    this.locked = !this.locked;
    if (!this.locked) this.saved = false;
  }

  protected save(): void {
    if (!this.locked) return;
    this.saved = true;
  }

  protected back(): void {
    const role = this.accounts.role;
    void this.router.navigateByUrl(role ? roleHome[role] : '/home');
  }
}
