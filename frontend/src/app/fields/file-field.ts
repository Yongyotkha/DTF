import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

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
  @Output() valueChange = new EventEmitter<string>();
  @Output() fileChange = new EventEmitter<File | null>();
  @Output() blurred = new EventEmitter<void>();

  protected previewUrl = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value'] && !this.value) this.clearPreview();
  }

  protected get pickLabel(): string {
    return this.value ? 'เปลี่ยนไฟล์' : 'เลือกไฟล์';
  }

  protected picked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.clearPreview();
    if (file) {
      this.previewUrl = URL.createObjectURL(file);
      this.valueChange.emit(file.name);
      this.fileChange.emit(file);
    } else {
      this.valueChange.emit('');
      this.fileChange.emit(null);
    }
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
    this.valueChange.emit('');
    this.fileChange.emit(null);
    this.blurred.emit();
  }

  private clearPreview(): void {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = '';
  }
}
