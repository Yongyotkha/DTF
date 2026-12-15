import { Component, OnDestroy, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { roleHome, Accounts, type AccountRole, type DemoLogin } from '../../accounts';
import { rememberJoined } from '../requests/interest-invite';
import { acceptGrant, grantById } from '../requests/proxy-grant';
import { caseKey, findListedCase } from '../requests/request-cases';
import { DftButton } from '../../button/button';
import { OtpField } from '../../fields/otp-field';
import { InputField } from '../../input-field/input-field';
import { DftModal } from '../../modal/modal';
import { AuthShell } from '../auth-shell/auth-shell';
import { OrgSettingsStore } from '../admin/org-settings-store';

const api = 'http://127.0.0.1:4000';

type GatePhase = 'off' | 'warn' | 'otp' | 'done';

type GateResponse = {
  ok: boolean;
  error?: string;
  gate?: string;
  maskedEmail?: string;
  expiresIn?: number;
  username?: string;
  password?: string;
  email?: string;
  person?: string;
  role?: string;
  group?: string;
  emailVerified?: boolean;
};

@Component({
  selector: 'app-login-page',
  imports: [AuthShell, InputField, DftButton, RouterLink, DftModal, OtpField],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css',
})
export class LoginPage implements OnDestroy {
  protected taxId = '';
  protected rolePick = '';
  protected password = '';
  protected mail = '';
  protected submitted = false;
  protected accountNotice = '';
  protected maskedEmail = '';
  protected otp = '';
  protected readonly phase = signal<'form' | 'loading' | 'success'>('form');
  protected readonly gate = signal<GatePhase>('off');
  protected readonly gateError = signal('');
  protected readonly busy = signal(false);
  protected readonly otpLeft = signal(0);
  protected readonly demoVerified = signal(false);
  protected readonly roleList = signal<DemoLogin[]>([]);
  private devUsername = '';
  private timer = 0;
  private clock = 0;
  private readonly inviteCase: string;
  private readonly actGrant: string;

  private readonly orgStore = inject(OrgSettingsStore);

  constructor(
    private readonly router: Router,
    private readonly accounts: Accounts,
    route: ActivatedRoute,
  ) {
    const invite = route.snapshot.queryParamMap.get('invite') ?? '';
    this.inviteCase = /^[A-Za-z0-9-]+$/u.test(invite) ? invite : '';
    const act = route.snapshot.queryParamMap.get('act') ?? '';
    this.actGrant = /^[A-Za-z0-9-]+$/u.test(act) ? act : '';
    const last = this.accounts.last();
    this.taxId = last?.username ?? '0105538041238';
    this.password = last?.password ?? 'Dft@2569';
    this.mail = last?.email || 'support@datamining.co.th';
    this.roleList.set(this.accounts.demoLogins());
    this.rolePick = this.roles.some((item) => item.username === this.taxId) ? this.taxId : this.roles[0]?.username ?? '';
    void this.loadDevApplicant();
  }

  protected get roles() {
    return this.roleList();
  }

  protected get roleGroups(): string[] {
    const groups: string[] = [];
    for (const item of this.roles) {
      if (!groups.includes(item.group)) groups.push(item.group);
    }
    return groups;
  }

  protected rolesIn(group: string) {
    return this.roles.filter((item) => item.group === group);
  }

  protected pickRole(username: string): void {
    const account = this.roles.find((item) => item.username === username);
    if (!account) return;
    this.rolePick = account.username;
    this.taxId = account.username;
    this.password = account.password;
    this.mail = account.email || 'support@datamining.co.th';
    this.submitted = false;
    this.accountNotice = '';
  }

  protected get showDemoReset(): boolean {
    return !!this.devUsername && this.rolePick === this.devUsername && this.demoVerified();
  }

  protected clockLabel(total: number): string {
    const minute = Math.floor(Math.max(0, total) / 60);
    const second = Math.max(0, total) % 60;
    return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
  }

  protected get taxState() {
    return this.submitted && this.taxId.trim().length !== 13 ? 'error' : 'default';
  }

  protected get passwordState() {
    if (!this.submitted) return 'default';
    if (!this.password.trim()) return 'error';
    if (this.taxState === 'error') return 'default';
    return this.accounts.matches(this.taxId, this.password) ? 'default' : 'error';
  }

  protected get passwordHelp(): string {
    if (this.passwordState !== 'error') return '';
    if (!this.password.trim()) return 'โปรดกรอกรหัสผ่าน';
    return 'รหัสผ่านไม่ถูกต้อง';
  }

  protected continueWithSso(): void {
    if (this.phase() !== 'form') return;
    const account = this.roles.find((item) => item.username === this.rolePick) ?? this.roles[0];
    if (!account) return;
    this.taxId = account.username;
    this.password = account.password;
    this.mail = account.email || this.mail;
    if (this.accounts.needsEmailVerification(account.username)) {
      void this.start();
      return;
    }
    this.enter();
  }

  protected submit(): void {
    this.submitted = true;
    this.accountNotice = '';
    if (this.taxState === 'error' || this.passwordState === 'error' || this.phase() !== 'form' || this.busy()) return;
    const email = this.accounts.emailOf(this.taxId);
    if (email) this.mail = email;
    void this.start();
  }

  protected closeGate(): void {
    this.gate.set('off');
    this.gateError.set('');
    this.otp = '';
    this.stopClock();
  }

  protected async sendCode(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.gateError.set('');
    const result = await this.post('/api/email-verify/request', { username: this.taxId.trim(), password: this.password });
    this.busy.set(false);
    if (!result.ok) {
      this.gateError.set(this.failText(result.error));
      return;
    }
    this.maskedEmail = result.maskedEmail || this.maskedEmail;
    this.otp = '';
    this.gate.set('otp');
    this.startClock(result.expiresIn ?? 300);
  }

  protected async confirmCode(): Promise<void> {
    if (this.busy() || this.otp.replace(/\D/g, '').length !== 6 || this.otpLeft() === 0) return;
    this.busy.set(true);
    this.gateError.set('');
    const result = await this.post('/api/email-verify/confirm', { username: this.taxId.trim(), otp: this.otp });
    this.busy.set(false);
    if (!result.ok) {
      this.gateError.set(this.failText(result.error));
      return;
    }
    this.accounts.setEmailVerified(this.taxId, true);
    this.demoVerified.set(true);
    this.stopClock();
    this.gate.set('done');
  }

  protected async resetDemo(): Promise<void> {
    if (this.busy() || !this.devUsername) return;
    this.busy.set(true);
    const result = await this.post('/api/email-verify/reset', { username: this.devUsername });
    this.busy.set(false);
    if (!result.ok) return;
    this.accounts.setEmailVerified(this.devUsername, false);
    this.demoVerified.set(false);
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.timer);
    this.stopClock();
  }

  private async loadDevApplicant(): Promise<void> {
    const result = await this.post('/api/auth/unverified-demo', undefined, 'GET');
    if (!result.ok || !result.username || !result.password || !result.role || !result.group) return;
    const role = result.role as AccountRole;
    this.accounts.installDevApplicant({
      username: result.username,
      password: result.password,
      email: result.email || '',
      person: result.person || '',
      role,
      group: result.group,
      emailVerified: result.emailVerified === true,
    });
    this.devUsername = result.username;
    this.roleList.set(this.accounts.demoLogins());
    this.demoVerified.set(result.emailVerified === true);
    if (this.taxId === result.username) this.rolePick = result.username;
  }

  private async start(): Promise<void> {
    if (this.phase() !== 'form' || this.busy()) return;
    this.busy.set(true);
    const result = await this.post('/api/auth/login', { username: this.taxId.trim(), password: this.password });
    this.busy.set(false);
    if (result.error === 'email-unverified') {
      this.maskedEmail = result.maskedEmail || '';
      this.gateError.set('');
      this.otp = '';
      this.gate.set('warn');
      return;
    }
    if (result.error === 'inactive' || result.error === 'credentials') {
      this.accountNotice = this.failText(result.error);
      return;
    }
    if (!result.ok && this.accounts.needsEmailVerification(this.taxId)) {
      this.accountNotice = this.failText(result.error);
      return;
    }
    this.enter();
  }

  private async post(path: string, body?: unknown, method: 'GET' | 'POST' = 'POST'): Promise<GateResponse> {
    try {
      const response = await fetch(`${api}${path}`, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as Omit<GateResponse, 'ok'>;
      return { ...payload, ok: response.ok };
    } catch {
      return { ok: false, error: 'network' };
    }
  }

  private failText(error: string | undefined): string {
    if (error === 'otp') return 'รหัส OTP ไม่ถูกต้อง';
    if (error === 'expired') return 'รหัส OTP หมดอายุแล้ว กรุณาขอรหัสใหม่';
    if (error === 'attempts') return 'ยืนยันรหัสเกินจำนวนครั้งที่กำหนด กรุณาขอรหัสใหม่';
    if (error === 'rate') return 'ขอรหัสบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่';
    if (error === 'mail') return 'ไม่สามารถส่งอีเมลได้ในขณะนี้ กรุณาลองใหม่';
    if (error === 'inactive') return 'บัญชีนี้ไม่สามารถเข้าใช้งานได้';
    if (error === 'credentials') return 'รหัสผ่านไม่ถูกต้อง';
    return 'ไม่สามารถเชื่อมต่อระบบได้ในขณะนี้';
  }

  private startClock(seconds: number): void {
    this.stopClock();
    this.otpLeft.set(Math.max(0, seconds));
    this.clock = window.setInterval(() => {
      const next = this.otpLeft() - 1;
      this.otpLeft.set(next > 0 ? next : 0);
      if (next <= 0) this.stopClock();
    }, 1000);
  }

  private stopClock(): void {
    window.clearInterval(this.clock);
    this.clock = 0;
  }

  private enter(): void {
    this.accounts.signIn(this.taxId, this.password);
    this.phase.set('loading');
    this.timer = window.setTimeout(() => {
      this.phase.set('success');
      this.timer = window.setTimeout(() => {
        const role = this.accounts.role;
        const invited = this.inviteCase ? findListedCase(this.inviteCase) : undefined;
        if (this.inviteCase && role === 'interest') {
          rememberJoined({
            caseId: invited?.id ?? this.inviteCase,
            name: this.accounts.personName || this.accounts.displayName,
            org: '',
            username: this.accounts.username,
          });
        }
        const staff = this.orgStore.staffByUsername(this.accounts.username);
        if (staff?.mustChangePassword) {
          const forced = this.orgStore.issueForcedPasswordToken(staff.id);
          if (forced) {
            void this.router.navigateByUrl(forced);
            return;
          }
        }
        const accepted = this.actGrant ? acceptGrant(this.actGrant, this.accounts.username) : null;
        const acted = accepted && typeof accepted === 'object' ? findListedCase(accepted.caseId) : undefined;
        const next = acted
          ? `/requests/${caseKey(acted)}`
          : this.actGrant && !grantById(this.actGrant)
            ? '/requests'
          : this.inviteCase && role === 'interest'
          ? invited ? `/requests/${caseKey(invited)}` : '/requests/cases'
          : role ? roleHome[role] : '/home';
        void this.router.navigateByUrl(next);
      }, 900);
    }, 900);
  }
}
