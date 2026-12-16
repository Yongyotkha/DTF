import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild, signal } from '@angular/core';

/** รายชื่อประเทศ mock สำหรับเลือกในฟอร์มหนังสือเดินทาง */
export const countryOptions = [
  'ประเทศไทย',
  'สหรัฐอเมริกา',
  'สหราชอาณาจักร',
  'ญี่ปุ่น',
  'สาธารณรัฐเกาหลี',
  'สาธารณรัฐประชาชนจีน',
  'ไต้หวัน',
  'ฮ่องกง',
  'สิงคโปร์',
  'มาเลเซีย',
  'อินโดนีเซีย',
  'เวียดนาม',
  'ฟิลิปปินส์',
  'เมียนมา',
  'กัมพูชา',
  'ลาว',
  'อินเดีย',
  'ออสเตรเลีย',
  'นิวซีแลนด์',
  'แคนาดา',
  'เยอรมนี',
  'ฝรั่งเศส',
  'อิตาลี',
  'สเปน',
  'เนเธอร์แลนด์',
  'สวิตเซอร์แลนด์',
  'สวีเดน',
  'นอร์เวย์',
  'เดนมาร์ก',
  'ฟินแลนด์',
  'เบลเยียม',
  'ออสเตรีย',
  'รัสเซีย',
  'ยูเครน',
  'ตุรกี',
  'สหรัฐอาหรับเอมิเรตส์',
  'ซาอุดีอาระเบีย',
  'กาตาร์',
  'อิสราเอล',
  'อียิปต์',
  'แอฟริกาใต้',
  'บราซิล',
  'อาร์เจนตินา',
  'เม็กซิโก',
  'ชิลี',
] as const;

/** รายชื่อสัญชาติ mock สำหรับเลือกในฟอร์มลงทะเบียน */
export const nationalityOptions = [
  'ไทย',
  'อเมริกัน',
  'อังกฤษ',
  'ญี่ปุ่น',
  'เกาหลี',
  'จีน',
  'ไต้หวัน',
  'ฮ่องกง',
  'สิงคโปร์',
  'มาเลเซีย',
  'อินโดนีเซีย',
  'เวียดนาม',
  'ฟิลิปปินส์',
  'พม่า',
  'กัมพูชา',
  'ลาว',
  'อินเดีย',
  'ออสเตรเลีย',
  'นิวซีแลนด์',
  'แคนาดา',
  'เยอรมัน',
  'ฝรั่งเศส',
  'อิตาเลียน',
  'สเปน',
  'ดัตช์',
  'สวิส',
  'สวีเดน',
  'นอร์เวย์',
  'เดนมาร์ก',
  'ฟินแลนด์',
  'เบลเยียม',
  'ออสเตรีย',
  'รัสเซีย',
  'ยูเครน',
  'ตุรกี',
  'เอมิเรตส์',
  'ซาอุดีอาระเบีย',
  'กาตาร์',
  'อิสราเอล',
  'อียิปต์',
  'แอฟริกาใต้',
  'บราซิล',
  'อาร์เจนตินา',
  'เม็กซิโก',
  'ชิลี',
] as const;

let nextCountryList = 0;

@Component({
  selector: 'app-country-field',
  templateUrl: './country-field.html',
  styleUrl: './country-field.css',
})
export class CountryField {
  @Input() label = 'ประเทศ';
  @Input() required = true;
  @Input() error = false;
  @Input() message = '';
  @Input() value = '';
  @Input() placeholder = 'เลือก';
  @Input() options: readonly string[] = countryOptions;
  @Output() valueChange = new EventEmitter<string>();
  @Output() blurred = new EventEmitter<void>();

  protected readonly open = signal(false);
  protected readonly active = signal(0);
  protected readonly query = signal('');
  protected readonly listId = `country-list-${++nextCountryList}`;

  @ViewChild('combo') private combo?: ElementRef<HTMLElement>;

  protected names(): string[] {
    const all = [...this.options];
    const text = this.query().trim();
    if (!text) return all;
    const starts = all.filter((name) => name.startsWith(text));
    const rest = all.filter((name) => !name.startsWith(text) && name.includes(text));
    return [...starts, ...rest];
  }

  protected toggle(): void {
    if (this.open()) this.dismiss(true);
    else this.openPanel();
  }

  protected type(value: string): void {
    this.query.set(value);
    this.active.set(0);
    this.scrollActive();
  }

  protected key(event: KeyboardEvent): void {
    const typing = event.target instanceof HTMLInputElement;
    if (!typing && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.toggle();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this.open()) this.openPanel();
      else {
        const names = this.names();
        this.active.update((index) => Math.min(index + 1, Math.max(names.length - 1, 0)));
        this.scrollActive();
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.open()) return;
      this.active.update((index) => Math.max(index - 1, 0));
      this.scrollActive();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const name = this.names()[this.active()];
      if (name) this.pick(name);
    } else if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      this.dismiss(true);
    }
  }

  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget instanceof Node && event.currentTarget.contains(next)) return;
    this.dismiss();
  }

  protected pick(value: string): void {
    this.query.set('');
    this.open.set(false);
    this.valueChange.emit(value);
    setTimeout(() => this.focusValue());
    this.blurred.emit();
  }

  @HostListener('document:pointerdown', ['$event'])
  protected closeOnOutside(event: PointerEvent): void {
    if (!this.open()) return;
    const combo = this.combo?.nativeElement;
    if (event.target instanceof Node && combo?.contains(event.target)) return;
    this.dismiss();
  }

  private openPanel(): void {
    this.query.set('');
    this.open.set(true);
    const index = this.names().indexOf(this.value);
    this.active.set(index >= 0 ? index : 0);
    setTimeout(() => {
      this.combo?.nativeElement.querySelector<HTMLInputElement>('.search__input')?.focus();
      this.scrollActive();
    });
  }

  private dismiss(restoreFocus = false): void {
    const wasOpen = this.open();
    this.query.set('');
    if (wasOpen) this.open.set(false);
    if (restoreFocus) setTimeout(() => this.focusValue());
    if (wasOpen) this.blurred.emit();
  }

  private focusValue(): void {
    this.combo?.nativeElement.querySelector<HTMLButtonElement>('.combo__value')?.focus();
  }

  private scrollActive(): void {
    requestAnimationFrame(() => {
      const item = this.combo?.nativeElement.querySelectorAll<HTMLElement>('.menu button')[this.active()];
      item?.scrollIntoView({ block: 'nearest' });
    });
  }
}
