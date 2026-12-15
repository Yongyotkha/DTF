import { Component, ElementRef, Input, inject } from '@angular/core';

export type ButtonType =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'pill'
  | 'danger'
  | 'danger-outline'
  | 'link';

export type ButtonState = 'default' | 'hover' | 'pressed' | 'focus' | 'disabled';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  templateUrl: './button.html',
  styleUrl: './button.css',
  host: {
    '[style.display]': 'wide ? "block" : null',
  },
})
export class DftButton {
  private readonly host = inject(ElementRef<HTMLElement>);

  @Input() type: ButtonType = 'primary';
  @Input() state: ButtonState = 'default';
  @Input() size: ButtonSize = 'md';
  @Input() label = 'Button';
  @Input() loading = false;
  @Input() full = false;
  @Input() inverse = false;

  /** `:host(.wide)` is not rewritten under Angular 22 — mirror via class + `.btn--full`. */
  protected get wide(): boolean {
    return this.host.nativeElement.classList.contains('wide');
  }

  protected get stretch(): boolean {
    return this.full || this.wide;
  }
}
