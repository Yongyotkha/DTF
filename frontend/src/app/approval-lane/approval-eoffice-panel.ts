import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DftButton } from '../button/button';
import { InputField } from '../input-field/input-field';
import { StatusTag } from '../status-tag/status-tag';

/** ข้อมูลที่ส่งเข้า e-Office (แนวหนังสือรับ/ส่ง ตามจอ e-Office) */
export type ApprovalEofficePayload = {
  subject: string;
  from: string;
  to: string;
  ref: string;
  letterDate: string;
  speed: string;
  secrecy: string;
  /** ชนิดเอกสาร — บันทึกข้อความ (ภายใน) หรือหนังสือภายนอก */
  docType?: string;
  fileCount: number;
  fileNames: string[];
  caseRef: string;
};

export type ApprovalEofficeLinkState = 'idle' | 'sent' | 'synced' | 'error' | 'manual';

@Component({
  selector: 'app-approval-eoffice-panel',
  imports: [DftButton, InputField, StatusTag],
  templateUrl: './approval-eoffice-panel.html',
  styleUrl: './approval-eoffice-panel.css',
})
export class ApprovalEofficePanel {
  @Input() payload: ApprovalEofficePayload = {
    subject: '',
    from: '',
    to: '',
    ref: '',
    letterDate: '',
    speed: 'ด่วนที่สุด',
    secrecy: 'ปกติ',
    fileCount: 0,
    fileNames: [],
    caseRef: '',
  };
  @Input() linkState: ApprovalEofficeLinkState = 'idle';
  @Input() linkDetail = '';
  @Input() letterNo = '';
  @Input() locked = false;
  @Input() canAct = true;
  @Input() accept = '.pdf,.doc,.docx';

  @Output() sendAuto = new EventEmitter<void>();
  @Output() sendFail = new EventEmitter<void>();
  @Output() syncPull = new EventEmitter<void>();
  @Output() applyManual = new EventEmitter<{ letterNo: string; files: FileList | null }>();
  @Output() letterNoChange = new EventEmitter<string>();

  @Output() speedChange = new EventEmitter<string>();
  @Output() docTypeChange = new EventEmitter<string>();

  protected readonly speedOptions = ['ด่วนที่สุด', 'ด่วนมาก', 'ด่วน', 'ปกติ'];
  protected readonly docTypeOptions = ['บันทึกข้อความ', 'หนังสือภายนอก'];
  private speedPicked = '';
  private docTypePicked = '';

  private get pickKey(): string {
    return `dft-eo-pick:${this.payload.caseRef}:${this.payload.subject}`;
  }

  private readPick(): { speed?: string; docType?: string } {
    try {
      return JSON.parse(sessionStorage.getItem(this.pickKey) || '{}') as { speed?: string; docType?: string };
    } catch {
      return {};
    }
  }

  private writePick(): void {
    try {
      sessionStorage.setItem(this.pickKey, JSON.stringify({ speed: this.speedShown, docType: this.docTypeShown }));
    } catch {
      /* ignore */
    }
  }

  /** ชั้นความเร็ว — ค่าเริ่มต้น ด่วนที่สุด ตามแนวปฏิบัติของกอง */
  protected get speedShown(): string {
    return this.speedPicked || this.readPick().speed || this.payload.speed || 'ด่วนที่สุด';
  }

  protected get docTypeShown(): string {
    return this.docTypePicked || this.readPick().docType || this.payload.docType || 'บันทึกข้อความ';
  }

  protected pickSpeed(value: string): void {
    if (this.locked) return;
    this.speedPicked = value;
    this.writePick();
    this.speedChange.emit(value);
  }

  protected pickDocType(value: string): void {
    if (this.locked) return;
    this.docTypePicked = value;
    this.writePick();
    this.docTypeChange.emit(value);
  }

  protected draftNo = '';
  protected pickedFiles: FileList | null = null;
  protected pickedNames: string[] = [];

  protected get stateLabel(): string {
    if (this.linkState === 'sent') return 'ส่ง e-Office แล้ว — รอ sync';
    if (this.linkState === 'synced') return 'sync จาก e-Office แล้ว';
    if (this.linkState === 'error') return 'เชื่อม e-Office ไม่ได้';
    if (this.linkState === 'manual') return 'กรอกเลข / แนบไฟล์เอง';
    return 'ยังไม่ส่ง e-Office';
  }

  protected get stateTone(): 'info' | 'success' | 'warning' | 'danger' | 'neutral' {
    if (this.linkState === 'synced' || this.linkState === 'manual') return 'success';
    if (this.linkState === 'sent') return 'info';
    if (this.linkState === 'error') return 'danger';
    return 'neutral';
  }

  protected get showSend(): boolean {
    return this.canAct && !this.locked && (this.linkState === 'idle' || this.linkState === 'error');
  }

  protected get showSync(): boolean {
    return this.canAct && !this.locked && (this.linkState === 'sent' || this.linkState === 'error');
  }

  protected get showManual(): boolean {
    return this.canAct && !this.locked && (this.linkState === 'error' || this.linkState === 'sent' || this.linkState === 'manual' || this.linkState === 'idle');
  }

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.pickedFiles = input.files;
    this.pickedNames = input.files ? [...input.files].map((f) => f.name) : [];
  }

  protected submitManual(): void {
    const no = (this.draftNo || this.letterNo).trim();
    if (!no) return;
    this.applyManual.emit({ letterNo: no, files: this.pickedFiles });
  }

  protected onNoInput(value: string): void {
    this.draftNo = value;
    this.letterNoChange.emit(value);
  }
}
