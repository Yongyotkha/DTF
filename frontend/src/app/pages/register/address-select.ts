import { AfterViewInit, Component, ElementRef, HostListener, Input, OnInit, Output, EventEmitter, ViewChild, inject, signal } from '@angular/core';
import { ThaiAddress } from './thai-address';

type Field = 'province' | 'district' | 'subdistrict' | 'postcode';

let nextAddressList = 0;

@Component({
  selector: 'app-address-select',
  templateUrl: './address-select.html',
  styleUrl: './address-select.css',
  host: {
    '[class.split]': 'postcodeHidden',
    '[style.display]': 'flushLayout ? "contents" : null',
  },
})
export class AddressSelect implements OnInit, AfterViewInit {
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  @Input() province = '';
  @Input() district = '';
  @Input() subdistrict = '';
  @Input() postcode = '';
  @Input() provinceError = false;
  @Input() districtError = false;
  @Input() subdistrictError = false;
  @Input() postcodeError = false;
  @Input() provinceMessage = '';
  @Input() districtMessage = '';
  @Input() subdistrictMessage = '';
  @Input() postcodeMessage = '';
  @Input() lang: 'th' | 'en' = 'th';
  @Input() postcodeHidden = false;
  @Input() subdistrictHidden = false;
  @Input() provinceLabel = 'จังหวัด';
  @Input() districtLabel = 'อำเภอ/เขต';
  @Output() provinceChange = new EventEmitter<string>();
  @Output() districtChange = new EventEmitter<string>();
  @Output() subdistrictChange = new EventEmitter<string>();
  @Output() postcodeChange = new EventEmitter<string>();
  @Output() fieldBlur = new EventEmitter<Field>();

  /** Flatten into parent grid for split / issue-place / indiv-split (avoids broken `:host()` CSS). */
  protected get flushLayout(): boolean {
    if (this.postcodeHidden) return true;
    const c = this.hostEl.nativeElement.classList;
    return c.contains('split') || c.contains('issue-place') || c.contains('indiv-split');
  }

  /** 3-column indiv-address cells: province / district / subdistrict / postcode = 1 col each. */
  protected get indivLayout(): boolean {
    return this.hostEl.nativeElement.classList.contains('indiv-split');
  }

  protected readonly failed = signal(false);
  protected readonly open = signal<Field | null>(null);
  protected readonly active = signal(0);
  protected readonly provinceQuery = signal('');
  protected readonly districtQuery = signal('');
  protected readonly subdistrictQuery = signal('');

  private readonly uid = ++nextAddressList;

  protected listId(field: Field): string {
    return `address-${field}-${this.uid}`;
  }

  @ViewChild('provinceCombo') private provinceCombo?: ElementRef<HTMLElement>;
  @ViewChild('districtCombo') private districtCombo?: ElementRef<HTMLElement>;
  @ViewChild('subdistrictCombo') private subdistrictCombo?: ElementRef<HTMLElement>;

  constructor(protected readonly address: ThaiAddress) {}

  ngOnInit(): void {
    void this.address.load().then(
      () => undefined,
      () => this.failed.set(true),
    );
  }

  ngAfterViewInit(): void {
    if (this.flushLayout) this.hostEl.nativeElement.style.display = 'contents';
  }

  protected provinceNames(): string[] {
    return this.shown(this.address.provinces().map((item) => item.name[this.lang]), this.provinceQuery());
  }

  protected districtNames(): string[] {
    return this.shown(
      this.address.districtOptions(this.province, this.lang).map((item) => item.name[this.lang]),
      this.districtQuery(),
    );
  }

  protected subdistrictNames(): string[] {
    return this.shown(
      this.address.subdistrictOptions(this.province, this.district, this.lang).map((item) => item.name[this.lang]),
      this.subdistrictQuery(),
    );
  }

  protected toggle(field: Field): void {
    if (this.locked(field)) return;
    if (this.open() === field) this.dismiss(field, true);
    else this.openField(field);
  }

  protected type(field: Field, value: string): void {
    this.query(field).set(value);
    this.active.set(0);
    this.scrollActive(field);
  }

  protected key(field: Field, event: KeyboardEvent): void {
    const typing = event.target instanceof HTMLInputElement;
    if (!typing && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.toggle(field);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (this.open() !== field) this.openField(field);
      else {
        const names = this.names(field);
        this.active.update((index) => Math.min(index + 1, Math.max(names.length - 1, 0)));
        this.scrollActive(field);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (this.open() !== field) return;
      this.active.update((index) => Math.max(index - 1, 0));
      this.scrollActive(field);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const name = this.names(field)[this.active()];
      if (name) this.pick(field, name);
    } else if (event.key === 'Escape' && this.open() === field) {
      event.preventDefault();
      this.dismiss(field, true);
    }
  }

  protected leave(event: FocusEvent, field: Field): void {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget instanceof Node && event.currentTarget.contains(next)) return;
    this.dismiss(field);
  }

  protected pick(field: Field, value: string): void {
    this.query(field).set('');
    this.open.set(null);
    if (field === 'province') this.chooseProvince(value);
    else if (field === 'district') this.chooseDistrict(value);
    else if (field === 'subdistrict') this.chooseSubdistrict(value);
    else this.choosePostcode(value);
    setTimeout(() => this.focusValue(field));
    this.fieldBlur.emit(field);
  }

  @HostListener('document:pointerdown', ['$event'])
  protected closeOnOutside(event: PointerEvent): void {
    const field = this.open();
    if (!field) return;
    const combo = this.comboEl(field);
    if (event.target instanceof Node && combo?.contains(event.target)) return;
    this.dismiss(field);
  }

  protected locked(field: Field): boolean {
    if (this.failed() || this.address.provinces().length === 0) return true;
    if (field === 'district') return !this.isProvince(this.province);
    if (field === 'subdistrict' || field === 'postcode') return !this.isDistrict(this.district);
    return false;
  }

  private chooseProvince(value: string): void {
    if (value === this.province) return;
    this.provinceChange.emit(value);
    this.districtChange.emit('');
    this.subdistrictChange.emit('');
    this.postcodeChange.emit('');
  }

  private chooseDistrict(value: string): void {
    if (value === this.district) return;
    this.districtChange.emit(value);
    this.subdistrictChange.emit('');
    this.postcodeChange.emit('');
  }

  private chooseSubdistrict(value: string): void {
    if (value === this.subdistrict) return;
    this.subdistrictChange.emit(value);
    const match = this.address.subdistrictOptions(this.province, this.district, this.lang).find((item) => item.name[this.lang] === value);
    this.postcodeChange.emit(match ? String(match.zip_code) : '');
  }

  private choosePostcode(value: string): void {
    if (value === this.postcode && this.subdistrict) return;
    this.postcodeChange.emit(value);
    const matches = this.address
      .subdistrictOptions(this.province, this.district, this.lang)
      .filter((item) => String(item.zip_code) === value);
    if (matches.length === 1) this.subdistrictChange.emit(matches[0].name[this.lang]);
    else if (!matches.some((item) => item.name[this.lang] === this.subdistrict)) this.subdistrictChange.emit('');
  }

  private shown(names: string[], query: string): string[] {
    const text = query.trim();
    if (!text) return names;
    const starts = names.filter((name) => name.startsWith(text));
    const rest = names.filter((name) => !name.startsWith(text) && name.includes(text));
    return [...starts, ...rest];
  }

  private names(field: Field): string[] {
    if (field === 'province') return this.provinceNames();
    if (field === 'district') return this.districtNames();
    return this.subdistrictNames();
  }

  private selected(field: Field): string {
    if (field === 'province') return this.province;
    if (field === 'district') return this.district;
    return this.subdistrict;
  }

  private query(field: Field) {
    if (field === 'province') return this.provinceQuery;
    if (field === 'district') return this.districtQuery;
    return this.subdistrictQuery;
  }

  private openField(field: Field): void {
    if (this.locked(field)) return;
    const current = this.open();
    if (current && current !== field) {
      this.query(current).set('');
      this.fieldBlur.emit(current);
    }
    this.query(field).set('');
    this.open.set(field);
    const index = this.names(field).indexOf(this.selected(field));
    this.active.set(index >= 0 ? index : 0);
    setTimeout(() => {
      this.focusSearch(field);
      this.scrollActive(field);
    });
  }

  private dismiss(field: Field, restoreFocus = false): void {
    const wasOpen = this.open() === field;
    this.query(field).set('');
    if (wasOpen) this.open.set(null);
    if (restoreFocus) setTimeout(() => this.focusValue(field));
    if (wasOpen) this.fieldBlur.emit(field);
  }

  private comboEl(field: Field): HTMLElement | undefined {
    if (field === 'province') return this.provinceCombo?.nativeElement;
    if (field === 'district') return this.districtCombo?.nativeElement;
    return this.subdistrictCombo?.nativeElement;
  }

  private focusSearch(field: Field): void {
    this.comboEl(field)?.querySelector<HTMLInputElement>('.search__input')?.focus();
  }

  private focusValue(field: Field): void {
    this.comboEl(field)?.querySelector<HTMLButtonElement>('.combo__value')?.focus();
  }

  private scrollActive(field: Field): void {
    requestAnimationFrame(() => {
      const item = this.comboEl(field)?.querySelectorAll<HTMLElement>('.menu button')[this.active()];
      item?.scrollIntoView({ block: 'nearest' });
    });
  }

  private isProvince(value: string): boolean {
    return this.address.provinces().some((item) => item.name[this.lang] === value);
  }

  private isDistrict(value: string): boolean {
    return this.address.districtOptions(this.province, this.lang).some((item) => item.name[this.lang] === value);
  }
}
