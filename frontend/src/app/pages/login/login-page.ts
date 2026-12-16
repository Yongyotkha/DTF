import { Component, OnDestroy, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { roleHome, Accounts, type AccountRole, type DemoLogin } from '../../accounts';
import { auditLogin } from '../../audit/audit-log';
import { ensureInterestDemoSeed, rememberJoined } from '../requests/interest-invite';
import { ensureInterestQnDemo } from '../requests/qn-exchange';
import { acceptGrant, grantById } from '../requests/proxy-grant';
import { caseKey, findListedCase } from '../requests/request-cases';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { DftModal } from '../../modal/modal';
import { AuthShell } from '../auth-shell/auth-shell';
import { OrgSettingsStore } from '../admin/org-settings-store';

const api = 'http://127.0.0.1:4000';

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
  imports: [AuthShell, InputField, DftButton, RouterLink, DftModal],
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
  protected readonly phase = signal<'form' | 'loading' | 'success'>('form');
  /** Unverified-email alert: Cancel / Confirm email → register OTP page. */
  protected readonly emailGate = signal(false);
  protected readonly busy = signal(false);
  protected readonly demoVerified = signal(false);
  protected readonly roleList = signal<DemoLogin[]>([]);
  private devUsername = '';
  private timer = 0;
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
    if (this.phase() !== 'form' || this.emailGate()) return;
    const account = this.roles.find((item) => item.username === this.rolePick) ?? this.roles[0];
    if (!account) return;
    this.taxId = account.username;
    this.password = account.password;
    this.mail = account.email || this.mail;
    if (this.accounts.needsEmailVerification(account.username)) {
      this.emailGate.set(true);
      return;
    }
    this.enter();
  }

  protected submit(): void {
    this.submitted = true;
    this.accountNotice = '';
    if (this.taxState === 'error' || this.phase() !== 'form' || this.busy() || this.emailGate()) return;
    if (this.passwordState === 'error') {
      auditLogin({
        username: this.taxId.trim(),
        name: this.taxId.trim(),
        ok: false,
        detail: !this.password.trim() ? 'ไม่ได้กรอกรหัสผ่าน' : 'รหัสผ่านไม่ถูกต้อง',
      });
      return;
    }
    const email = this.accounts.emailOf(this.taxId);
    if (email) this.mail = email;
    void this.start();
  }

  protected onEmailGate(action: string): void {
    if (action === 'ยกเลิก') {
      this.emailGate.set(false);
      return;
    }
    if (action !== 'ยืนยันอีเมล') return;
    this.emailGate.set(false);
    const email = (this.mail || this.accounts.emailOf(this.taxId)).trim();
    void this.router.navigate(['/register', 'individual', 3], {
      queryParams: { verifyEmail: '1', ...(email ? { email } : {}) },
    });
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
    if (this.phase() !== 'form' || this.busy() || this.emailGate()) return;
    this.busy.set(true);
    const result = await this.post('/api/auth/login', { username: this.taxId.trim(), password: this.password });
    this.busy.set(false);
    if (result.error === 'email-unverified') {
      this.accountNotice = '';
      this.emailGate.set(true);
      return;
    }
    if (result.error === 'inactive' || result.error === 'credentials') {
      this.accountNotice = this.failText(result.error);
      return;
    }
    if (!result.ok && this.accounts.needsEmailVerification(this.taxId)) {
      this.emailGate.set(true);
      return;
    }
    if (!result.ok) {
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
    if (error === 'inactive') return 'บัญชีนี้ไม่สามารถเข้าใช้งานได้';
    if (error === 'credentials') return 'รหัสผ่านไม่ถูกต้อง';
    return 'ไม่สามารถเชื่อมต่อระบบได้ในขณะนี้';
  }

  private enter(): void {
    this.accounts.signIn(this.taxId, this.password);
    this.phase.set('loading');
    this.timer = window.setTimeout(() => {
      this.phase.set('success');
      this.timer = window.setTimeout(() => {
        const role = this.accounts.role;
        const invited = this.inviteCase ? findListedCase(this.inviteCase) : undefined;
        if (role === 'interest') {
          ensureInterestDemoSeed(this.accounts.username);
          ensureInterestQnDemo(this.accounts.username);
        }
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
