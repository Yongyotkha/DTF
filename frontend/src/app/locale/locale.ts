import { Injectable, signal } from '@angular/core';

export type AppLang = 'th' | 'en';

const storageKey = 'dft-lang';

@Injectable({ providedIn: 'root' })
export class Locale {
  readonly lang = signal<AppLang>(this.read());

  get isEn(): boolean {
    return this.lang() === 'en';
  }

  setLang(next: AppLang): void {
    if (this.lang() === next) return;
    this.lang.set(next);
    try {
      sessionStorage.setItem(storageKey, next);
    } catch {
      /* ignore */
    }
    document.documentElement.lang = next === 'en' ? 'en' : 'th';
  }

  private read(): AppLang {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved === 'en' || saved === 'th') {
        document.documentElement.lang = saved === 'en' ? 'en' : 'th';
        return saved;
      }
    } catch {
      /* ignore */
    }
    document.documentElement.lang = 'th';
    return 'th';
  }
}
