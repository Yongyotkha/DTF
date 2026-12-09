import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { StatusTag, StatusTone } from '../../status-tag/status-tag';
import { InquiryDialog } from './inquiry-dialog';
import { inquiryClosed, inquiryDef, inquiryPhase, inquiryProgress, inquiryRows, InquiryRow, readInquiries } from './inquiry-actions';
import { ListedCase } from './request-cases';

/** คอลัมน์ "กระบวนการไต่สวน" และ "การตอบแบบสอบถาม" ของหน้า Case ID ตามคู่มือ e-TR บทที่ 6 */
@Component({
  selector: 'app-inquiry-panel',
  imports: [DftButton, StatusTag, InquiryDialog],
  templateUrl: './inquiry-panel.html',
  styleUrl: './inquiry-panel.css',
})
export class InquiryPanel {
  @Input({ required: true }) item!: ListedCase;
  protected dialogId = '';
  protected tick = 0;

  constructor(private readonly router: Router) {}

  protected get open(): boolean {
    return inquiryPhase(this.item) !== null;
  }

  protected get closed(): boolean {
    return inquiryClosed(this.item);
  }

  protected get rows(): InquiryRow[] {
    void this.tick;
    const rows = inquiryRows(this.item);
    const verify = inquiryDef('verify');
    if (verify && inquiryPhase(this.item) === 'open') {
      const record = readInquiries(this.item)[verify.id];
      rows.push({
        def: verify,
        state: record?.state === 'sent' ? 'sent' : record ? 'draft' : 'ready',
        note: record?.state === 'sent' ? `ส่งแล้ว ${record.at}` : record ? `บันทึกร่างแล้ว ${record.at}` : verify.hint,
        record,
      });
    }
    return rows;
  }

  protected get done(): string {
    void this.tick;
    const { sent, total } = inquiryProgress(this.item);
    return total ? `ดำเนินการแล้ว ${sent}/${total} รายการ` : '';
  }

  protected tone(row: InquiryRow): StatusTone {
    return row.state === 'sent' ? 'success' : row.state === 'draft' ? 'warning' : row.state === 'locked' ? 'neutral' : 'info';
  }

  protected label(row: InquiryRow): string {
    return row.state === 'sent' ? 'ส่งแล้ว' : row.state === 'draft' ? 'บันทึกร่าง' : row.state === 'locked' ? 'รอขั้นก่อนหน้า' : 'รอดำเนินการ';
  }

  protected start(id: string): void {
    this.dialogId = id;
    document.body.classList.add('chooser-open');
  }

  protected close(): void {
    this.dialogId = '';
    this.tick += 1;
    document.body.classList.remove('chooser-open');
  }

  protected questionnaire(): void {
    void this.router.navigateByUrl('/requests/questionnaire');
  }

  protected detail(): void {
    void this.router.navigate(['/requests', this.item.code]);
  }
}
