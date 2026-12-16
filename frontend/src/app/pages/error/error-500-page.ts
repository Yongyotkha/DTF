import { Location } from '@angular/common';
import { Component, OnDestroy, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter, take } from 'rxjs';
import { Accounts, roleHome } from '../../accounts';
import { DftButton } from '../../button/button';
import { TopHeader } from '../../top-header/top-header';

const errorPath = '/error/500';

@Component({
  selector: 'app-error-500-page',
  imports: [TopHeader, DftButton],
  templateUrl: './error-500-page.html',
  styleUrl: './error-500-page.css',
})
export class Error500Page implements OnDestroy {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly accounts = inject(Accounts);
  private watch: Subscription | null = null;
  private bounceTimer = 0;

  ngOnDestroy(): void {
    this.watch?.unsubscribe();
    window.clearTimeout(this.bounceTimer);
  }

  /** กลับหน้าก่อนหน้า ถ้าหน้านั้นใช้ไม่ได้หรือเป็นหน้า error ให้ไปหน้าเริ่มต้นตามสิทธิ์ */
  protected back(): void {
    const home = this.landing();
    const prior = this.priorPath();
    if (prior) {
      void this.router.navigateByUrl(prior, { replaceUrl: true });
      return;
    }
    if (window.history.length <= 1) {
      void this.router.navigateByUrl(home, { replaceUrl: true });
      return;
    }
    this.watch?.unsubscribe();
    this.watch = this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        take(1),
      )
      .subscribe((event) => {
        window.clearTimeout(this.bounceTimer);
        if (this.isError(event.urlAfterRedirects)) {
          void this.router.navigateByUrl(home, { replaceUrl: true });
        }
      });
    this.location.back();
    this.bounceTimer = window.setTimeout(() => {
      if (this.isError(this.router.url)) {
        this.watch?.unsubscribe();
        void this.router.navigateByUrl(home, { replaceUrl: true });
      }
    }, 500);
  }

  private landing(): string {
    const role = this.accounts.role;
    const path = role ? roleHome[role] : '/login';
    return this.isError(path) ? '/login' : path;
  }

  private priorPath(): string {
    const state = history.state as { errorReturnTo?: unknown } | null;
    return this.usable(state?.errorReturnTo) || this.usable(this.referrerPath());
  }

  private referrerPath(): string {
    try {
      const url = new URL(document.referrer);
      if (url.origin !== location.origin) return '';
      return `${url.pathname}${url.search}`;
    } catch {
      return '';
    }
  }

  private usable(value: unknown): string {
    if (typeof value !== 'string' || !value.startsWith('/')) return '';
    if (this.isError(value)) return '';
    if (value === this.router.url) return '';
    return value;
  }

  private isError(url: string): boolean {
    const path = url.split('?')[0]?.split('#')[0] ?? '';
    return path === errorPath || path === '/error' || path.startsWith('/error/');
  }
}
