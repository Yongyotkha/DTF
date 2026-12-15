import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  signal,
} from '@angular/core';

export type SearchSelectOption = {
  value: string;
  label: string;
  meta?: string;
};

/** ตัวโหลดตัวเลือกแบบ AJAX — คืน Promise รายการที่ตรงคำค้น */
export type SearchSelectFetcher = (query: string) => Promise<SearchSelectOption[]>;

@Component({
  selector: 'app-search-select',
  templateUrl: './search-select.html',
  styleUrl: './search-select.css',
})
export class SearchSelect implements OnChanges, OnDestroy {
  @Input() label = '';
  @Input() required = false;
  @Input() bare = false;
  @Input() placeholder = 'ค้นหาและเลือก';
  @Input() value = '';
  @Input() options: readonly SearchSelectOption[] = [];
  /** ถ้าส่งมา จะค้นหาผ่าน AJAX แทนการกรองในเครื่องอย่างเดียว */
  @Input() fetchOptions: SearchSelectFetcher | null = null;
  @Input() debounceMs = 280;
  @Input() minChars = 0;
  @Output() readonly valueChange = new EventEmitter<string>();

  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly loading = signal(false);
  protected readonly results = signal<SearchSelectOption[]>([]);
  protected readonly highlight = signal(0);
  protected readonly listId = `search-select-${Math.random().toString(36).slice(2, 9)}`;

  private timer = 0;
  private requestId = 0;

  constructor(private readonly host: ElementRef<HTMLElement>) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value'] || changes['options']) {
      this.syncQueryFromValue();
    }
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.timer);
  }

  protected get displayLabel(): string {
    const hit =
      this.options.find((item) => item.value === this.value) ||
      this.results().find((item) => item.value === this.value);
    return hit?.label || this.value || '';
  }

  private syncQueryFromValue(): void {
    if (!this.open()) {
      this.query.set(this.displayLabel);
    }
  }

  protected toggle(): void {
    if (this.open()) {
      this.close();
      return;
    }
    this.open.set(true);
    this.query.set('');
    void this.runSearch('');
  }

  protected onQuery(value: string): void {
    this.query.set(value);
    this.open.set(true);
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.runSearch(value.trim()), this.debounceMs);
  }

  protected async runSearch(q: string): Promise<void> {
    if (q.length < this.minChars && q.length > 0) {
      this.results.set([]);
      return;
    }
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      let rows: SearchSelectOption[];
      if (this.fetchOptions) {
        rows = await this.fetchOptions(q);
      } else {
        await delay(120);
        const needle = q.toLowerCase();
        rows = this.options.filter(
          (item) =>
            !needle ||
            item.label.toLowerCase().includes(needle) ||
            item.value.toLowerCase().includes(needle) ||
            (item.meta || '').toLowerCase().includes(needle),
        );
      }
      if (id !== this.requestId) return;
      this.results.set(rows.slice(0, 50));
      this.highlight.set(0);
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  protected choose(option: SearchSelectOption): void {
    this.valueChange.emit(option.value);
    this.query.set(option.label);
    this.close();
  }

  protected clear(event: Event): void {
    event.stopPropagation();
    this.valueChange.emit('');
    this.query.set('');
    this.results.set([]);
    this.open.set(true);
    void this.runSearch('');
  }

  protected onKey(event: KeyboardEvent): void {
    if (!this.open()) {
      if (event.key === 'ArrowDown' || event.key === 'Enter') {
        event.preventDefault();
        this.toggle();
      }
      return;
    }
    const rows = this.results();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.highlight.set(Math.min(this.highlight() + 1, Math.max(0, rows.length - 1)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.highlight.set(Math.max(this.highlight() - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const row = rows[this.highlight()];
      if (row) this.choose(row);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      this.syncQueryFromValue();
    }
  }

  protected close(): void {
    this.open.set(false);
    this.loading.set(false);
    this.syncQueryFromValue();
  }

  @HostListener('document:click', ['$event'])
  protected onDocClick(event: MouseEvent): void {
    if (!this.open()) return;
    if (this.host.nativeElement.contains(event.target as Node)) return;
    this.close();
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
