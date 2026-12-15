import { Component, Input } from '@angular/core';

/** โหมดโหลดที่ใช้ร่วมกันทุกหน้า */
export type LoadingMode = 'page' | 'section';

/**
 * ตัวอย่างการเรียกใช้:
 *
 * เต็มหน้า
 * ```html
 * <app-loading mode="page" [open]="pageBusy()" label="กำลังโหลดข้อมูล…" />
 * ```
 *
 * รายส่วน (ใส่ class="loading-host" ที่กล่อง และกำหนด position:relative ใน CSS หน้า)
 * ```html
 * <section class="loading-host">
 *   <app-loading mode="section" [open]="tableBusy()" label="กำลังโหลดตาราง…" />
 *   …เนื้อหา…
 * </section>
 * ```
 *
 * ```css
 * .loading-host { position: relative; min-height: 160px; }
 * ```
 */
@Component({
  selector: 'app-loading',
  templateUrl: './loading.html',
  styleUrl: './loading.css',
})
export class DftLoading {
  @Input() mode: LoadingMode = 'section';
  @Input() open = false;
  @Input() label = 'กำลังโหลด…';
  @Input() detail = '';
}
