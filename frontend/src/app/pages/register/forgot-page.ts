import { Component, OnDestroy, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Accounts } from '../../accounts';
import { DftButton } from '../../button/button';
import { emailOk, passwordOk, passwordRuleChecks, type PasswordRuleId } from '../../fields/field-rules';
import { InputField } from '../../input-field/input-field';
import { OtpField } from '../../fields/otp-field';
import { DftModal } from '../../modal/modal';
import { AuthShell } from '../auth-shell/auth-shell';

type ResetAccount = { handle: string; masked: string; label: string };
type ResetResponse = {
  ok: boolean;
  error?: string;
  recovery?: string;
  provider?: string;
  maskedEmail?: string;
  expiresIn?: number;
  resetToken?: string;
  username?: string;
  accounts?: ResetAccount[];
  /** Demo OTP from API — prefilled so verify can continue. */
  otp?: string;
};

const demoOtp = '256901';
type Step = 1 | 2 | 3;
type Notice = 'otp-ok' | 'password-ok' | null;

const api = 'http://127.0.0.1:4000';
const passwordRuleOrder: PasswordRuleId[] = ['length', 'upper', 'lower', 'digit', 'special'];
const passwordRuleLabels: Record<PasswordRuleId, string> = {
  length: 'ความยาว 8–16 ตัวอักษร',
  upper: 'ตัวอักษรพิมพ์ใหญ่ (A-Z)',
  lower: 'ตัวอักษรพิมพ์เล็ก (a-z)',
  digit: 'ตัวเลข (0-9)',
  special: 'อักขระพิเศษ',
};

@Component({
  selector: 'app-forgot-page',
  imports: [AuthShell, InputField, DftButton, RouterLink, OtpField, DftModal],
  templateUrl: './forgot-page.html',
  styleUrl: './forgot-page.css',
})
export class ForgotPage implements OnDestroy {
  protected email = 'support@datamining.co.th';
  protected otp = '';
  protected password = '';
  protected confirm = '';
  protected chosen = '';
  protected accounts: ResetAccount[] = [];
  protected maskedEmail = '';
  protected provider = '';
  protected readonly step = signal<Step>(1);
  protected readonly sso = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly otpLeft = signal(0);
  protected readonly resetLeft = signal(0);
  protected readonly tried = signal(false);
  /** Success alerts only — form steps stay on the full page. */
  protected readonly notice = signal<Notice>(null);
  private resetToken = '';
  private clock = 0;

  constructor(
    private readonly accountsStore: Accounts,
    private readonly router: Router,
  ) {}

  protected readonly steps = [
    { n: 1 as Step, label: 'ระบุอีเมล' },
    { n: 2 as Step, label: 'ยืนยัน OTP' },
    { n: 3 as Step, label: 'ตั้งรหัสผ่านใหม่' },
  ];

  ngOnDestroy(): void {
    window.clearInterval(this.clock);
  }

  protected stepState(n: Step): 'done' | 'current' | 'todo' {
    if (this.step() > n) return 'done';
    return this.step() === n ? 'current' : 'todo';
  }

  protected get emailState() {
    return this.tried() && !emailOk(this.email) ? 'error' : 'default';
  }

  protected get passwordChecklist(): { id: PasswordRuleId; label: string; tone: 'idle' | 'fail' | 'pass' }[] {
    const checks = passwordRuleChecks(this.password);
    const idle = this.password.length === 0;
    return passwordRuleOrder.map((id) => ({
      id,
      label: passwordRuleLabels[id],
      tone: idle ? 'idle' : checks[id] ? 'pass' : 'fail',
    }));
  }

  protected get passwordPassedCount(): number {
    return this.passwordChecklist.filter((item) => item.tone === 'pass').length;
  }

  protected get passwordsMatch(): boolean {
    return this.password.length > 0 && this.password === this.confirm;
  }

  protected get canSave(): boolean {
    return passwordOk(this.password) && this.passwordsMatch && !!this.chosen && this.resetLeft() > 0 && !this.busy();
  }

  protected clockLabel(total: number): string {
    const minute = Math.floor(Math.max(0, total) / 60);
    const second = Math.max(0, total) % 60;
    return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
  }

  protected async sendOtp(): Promise<void> {
    this.tried.set(true);
    this.error.set('');
    this.sso.set(false);
    if (!emailOk(this.email) || this.busy()) return;
    this.busy.set(true);
    const result = await this.post('/api/password-reset/request', { email: this.email.trim() });
    this.busy.set(false);
    if (!result.ok) {
      this.error.set(this.failText(result.error));
      return;
    }
    if (result.recovery === 'sso') {
      this.provider = result.provider || 'ผู้ให้บริการที่ผูกกับบัญชี';
      this.sso.set(true);
      return;
    }
    this.maskedEmail = result.maskedEmail || this.mask(this.email);
    this.otp = (result.otp || demoOtp).replace(/\D/g, '').slice(0, 6);
    this.step.set(2);
    this.startClock('otp', Number(result.expiresIn) || 300);
  }

  protected async verifyOtp(): Promise<void> {
    this.error.set('');
    if (this.otp.replace(/\D/g, '').length !== 6 || this.busy()) return;
    this.busy.set(true);
    const result = await this.post('/api/password-reset/verify', { email: this.email.trim(), otp: this.otp });
    this.busy.set(false);
    if (!result.ok || !result.resetToken || !Array.isArray(result.accounts) || !result.accounts.length) {
      this.error.set('รหัส OTP ไม่ถูกต้องหรือหมดอายุ');
      return;
    }
    this.resetToken = result.resetToken;
    this.accounts = result.accounts;
    this.chosen = result.accounts[0]?.handle || '';
    this.password = '';
    this.confirm = '';
    this.step.set(3);
    this.startClock('reset', Number(result.expiresIn) || 600);
    this.notice.set('otp-ok');
  }

  protected async save(): Promise<void> {
    this.error.set('');
    if (!this.canSave) return;
    this.busy.set(true);
    const result = await this.post('/api/password-reset/complete', {
      email: this.email.trim(),
      resetToken: this.resetToken,
      handle: this.chosen,
      password: this.password,
    });
    this.busy.set(false);
    if (!result.ok || !result.username) {
      this.error.set(result.error === 'password' ? 'รหัสผ่านไม่เป็นไปตามเงื่อนไข' : 'สิทธิ์ตั้งรหัสผ่านใหม่หมดอายุแล้ว กรุณาเริ่มใหม่');
      if (result.error !== 'password') this.resetLeft.set(0);
      return;
    }
    this.accountsStore.applyPasswordReset(result.username, this.password);
    this.resetToken = '';
    this.password = '';
    this.confirm = '';
    window.clearInterval(this.clock);
    this.notice.set('password-ok');
  }

  protected closeNotice(): void {
    const kind = this.notice();
    this.notice.set(null);
    if (kind === 'password-ok') {
      void this.router.navigateByUrl('/login');
    }
  }

  protected back(): void {
    this.error.set('');
    this.sso.set(false);
    this.notice.set(null);
    if (this.step() === 2) {
      this.step.set(1);
      this.otp = '';
      return;
    }
    if (this.step() === 3) {
      this.step.set(1);
      this.resetToken = '';
      this.accounts = [];
      this.chosen = '';
    }
  }

  private startClock(kind: 'otp' | 'reset', seconds: number): void {
    window.clearInterval(this.clock);
    const target = kind === 'otp' ? this.otpLeft : this.resetLeft;
    target.set(seconds);
    this.clock = window.setInterval(() => {
      const next = target() - 1;
      target.set(next > 0 ? next : 0);
      if (next <= 0) window.clearInterval(this.clock);
    }, 1000);
  }

  private async post(path: string, body: unknown): Promise<ResetResponse> {
    try {
      const response = await fetch(`${api}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as Omit<ResetResponse, 'ok'>;
      return { ...payload, ok: response.ok };
    } catch {
      return { ok: false, error: 'network' };
    }
  }

  private failText(error: unknown): string {
    if (error === 'email') return 'รูปแบบอีเมลไม่ถูกต้อง';
    return 'ไม่สามารถเชื่อมต่อระบบได้ในขณะนี้';
  }

  private mask(email: string): string {
    const [local, domain] = email.trim().split('@');
    if (!domain) return email;
    return `${local.slice(0, 1)}•••${local.length > 2 ? local.slice(-1) : ''}@${domain}`;
  }
}
