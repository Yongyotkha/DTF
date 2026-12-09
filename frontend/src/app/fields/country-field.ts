import { Component, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';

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

@Component({
  selector: 'app-country-field',
  templateUrl: './country-field.html',
  styleUrl: './country-field.css',
})
export class CountryField implements OnChanges {
  @Input() label = 'ประเทศ';
  @Input() required = true;
  @Input() error = false;
  @Input() message = '';
  @Input() value = '';
  @Input() placeholder = 'เลือก';
  @Output() valueChange = new EventEmitter<string>();
  @Output() blurred = new EventEmitter<void>();

  protected readonly open = signal(false);
  protected readonly filtering = signal(false);
  protected readonly active = signal(0);
  protected readonly query = signal('');

  private committed = '';

  ngOnChanges(): void {
    if (this.value === this.committed) return;
    this.committed = this.value;
    this.query.set(this.value);
    if (this.open()) this.filtering.set(false);
  }

  protected names(): string[] {
    const all = [...countryOptions];
    if (!this.filtering()) return all;
    const text = this.query().trim();
    if (!text) return all;
    const starts = all.filter((name) => name.startsWith(text));
    const rest = all.filter((name) => !name.startsWith(text) && name.includes(text));
    return [...starts, ...rest];
  }

  protected show(): void {
    this.open.set(true);
    this.filtering.set(false);
    this.active.set(0);
  }

  protected type(value: string): void {
    this.query.set(value);
    this.open.set(true);
    this.filtering.set(true);
    this.active.set(0);
  }

  protected key(event: KeyboardEvent): void {
    const names = this.names();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.open.set(true);
      this.active.update((index) => Math.min(index + 1, Math.max(names.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.active.update((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const name = names[this.active()];
      if (name) this.pick(name);
    } else if (event.key === 'Escape') {
      this.query.set(this.committed);
      this.open.set(false);
      this.filtering.set(false);
    }
  }

  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget instanceof Node && event.currentTarget.contains(next)) return;
    this.finish();
    this.blurred.emit();
  }

  protected pick(value: string): void {
    this.query.set(value);
    this.committed = value;
    this.open.set(false);
    this.filtering.set(false);
    this.valueChange.emit(value);
  }

  private finish(): void {
    const typed = this.query().trim();
    if (typed === this.committed) {
      this.open.set(false);
      this.filtering.set(false);
      return;
    }
    const exact = countryOptions.find((name) => name === typed);
    if (exact) this.pick(exact);
    else {
      this.query.set(this.committed);
      this.open.set(false);
      this.filtering.set(false);
    }
  }
}
