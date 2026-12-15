import { Component, ElementRef, EventEmitter, Input, Output, ViewChild, signal } from '@angular/core';
import { DftButton } from '../button/button';

@Component({
  selector: 'app-photo-crop',
  imports: [DftButton],
  templateUrl: './photo-crop.html',
  styleUrl: './photo-crop.css',
})
export class PhotoCrop {
  @Input() label = 'อัปโหลดรูป';
  @Input() value = '';
  @Input() hint = 'รองรับ JPG PNG WEBP ขนาดไม่เกิน 2 MB — ครอปรูปก่อนบันทึก';
  @Input() outputSize = 256;
  @Output() readonly valueChange = new EventEmitter<string>();

  @ViewChild('stage') private stage?: ElementRef<HTMLDivElement>;
  @ViewChild('source') private source?: ElementRef<HTMLImageElement>;

  protected readonly open = signal(false);
  protected readonly error = signal('');
  protected readonly zoom = signal(1);
  protected readonly offsetX = signal(0);
  protected readonly offsetY = signal(0);

  private objectUrl = '';
  private dragging = false;
  private lastX = 0;
  private lastY = 0;

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.error.set('รองรับเฉพาะไฟล์รูปภาพ');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.error.set('ขนาดรูปต้องไม่เกิน 2 MB');
      return;
    }
    this.error.set('');
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = URL.createObjectURL(file);
    this.zoom.set(1);
    this.offsetX.set(0);
    this.offsetY.set(0);
    this.open.set(true);
  }

  protected sourceUrl(): string {
    return this.objectUrl;
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    const next = Math.min(3, Math.max(1, this.zoom() + (event.deltaY > 0 ? -0.08 : 0.08)));
    this.zoom.set(Number(next.toFixed(2)));
  }

  protected startDrag(event: PointerEvent): void {
    this.dragging = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  }

  protected moveDrag(event: PointerEvent): void {
    if (!this.dragging) return;
    this.offsetX.update((x) => x + (event.clientX - this.lastX));
    this.offsetY.update((y) => y + (event.clientY - this.lastY));
    this.lastX = event.clientX;
    this.lastY = event.clientY;
  }

  protected endDrag(): void {
    this.dragging = false;
  }

  protected setZoom(value: string): void {
    this.zoom.set(Number(value) || 1);
  }

  protected cancel(): void {
    this.open.set(false);
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = '';
    }
  }

  protected clear(): void {
    this.valueChange.emit('');
    this.cancel();
  }

  protected confirm(): void {
    const img = this.source?.nativeElement;
    const stage = this.stage?.nativeElement;
    if (!img || !stage || !img.naturalWidth) {
      this.error.set('โหลดรูปไม่สำเร็จ');
      return;
    }

    const size = this.outputSize;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stageBox = stage.getBoundingClientRect();
    const crop = Math.min(stageBox.width, stageBox.height);
    const scale = this.zoom();
    const drawnW = img.clientWidth * scale;
    const drawnH = img.clientHeight * scale;
    const left = (stageBox.width - drawnW) / 2 + this.offsetX();
    const top = (stageBox.height - drawnH) / 2 + this.offsetY();
    const cropLeft = (stageBox.width - crop) / 2;
    const cropTop = (stageBox.height - crop) / 2;

    const sx = ((cropLeft - left) / drawnW) * img.naturalWidth;
    const sy = ((cropTop - top) / drawnH) * img.naturalHeight;
    const sw = (crop / drawnW) * img.naturalWidth;
    const sh = (crop / drawnH) * img.naturalHeight;

    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    this.valueChange.emit(dataUrl);
    this.cancel();
  }
}
