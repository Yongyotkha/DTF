import { Component, ElementRef, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';

@Component({
  selector: 'app-file-field',
  templateUrl: './file-field.html',
  styleUrl: './file-field.css',
})
export class FileField implements OnChanges {
  @Input() label = 'เลือกไฟล์';
  @Input() required = false;
  @Input() error = false;
  @Input() message = '';
  @Input() value = '';
  @Input() accept = '.pdf,.png,.jpg,.jpeg';
  @Input() note = '';
  /** Compact dashed upload card used in register docs section. */
  @Input() variant: 'default' | 'card' = 'default';
  @Output() valueChange = new EventEmitter<string>();
  @Output() fileChange = new EventEmitter<File | null>();
  @Output() blurred = new EventEmitter<void>();

  @ViewChild('picker') private picker?: ElementRef<HTMLInputElement>;

  protected previewUrl = '';
  protected fileSize = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value'] && !this.value) {
      this.clearPreview();
      this.fileSize = '';
    }
  }

  protected picked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Cancel / empty pick keeps the current attachment (replace only on success).
    if (!file) {
      input.value = '';
      this.blurred.emit();
      return;
    }
    this.clearPreview();
    this.previewUrl = URL.createObjectURL(file);
    this.fileSize = this.formatSize(file.size);
    this.valueChange.emit(file.name);
    this.fileChange.emit(file);
    this.blurred.emit();
  }

  protected viewFile(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.previewUrl) return;
    window.open(this.previewUrl, '_blank', 'noopener');
  }

  protected clearFile(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.clearPreview();
    this.fileSize = '';
    if (this.picker?.nativeElement) this.picker.nativeElement.value = '';
    this.valueChange.emit('');
    this.fileChange.emit(null);
    this.blurred.emit();
  }

  private clearPreview(): void {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = '';
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
