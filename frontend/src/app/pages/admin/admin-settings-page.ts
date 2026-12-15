import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CanDeactivateFn } from '@angular/router';
import { Subscription } from 'rxjs';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { TopHeader } from '../../top-header/top-header';
import { S3Settings, SmtpSettings, SystemSettingsApi } from './system-settings-api';

type Area = 's3' | 'smtp';
type S3Form = {
  provider: 'amazon' | 'compatible' | 'minio';
  region: string;
  bucket: string;
  endpoint: string;
  auth: 'access-key' | 'iam';
  accessKeyId: string;
  secretAccessKey: string;
  prefix: string;
  forcePathStyle: boolean;
};
type SmtpForm = {
  host: string;
  port: string;
  encryption: 'starttls' | 'ssl' | 'none';
  auth: 'password' | 'app-password' | 'oauth2' | 'trusted-relay';
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  tokenUrl: string;
};
type Attempt = { ok: boolean; at: string; message: string; stamp: string };
type Notice = { tone: 'ok' | 'bad' | 'warn'; text: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emptyS3 = (): S3Form => ({
  provider: 'amazon',
  region: 'ap-southeast-1',
  bucket: '',
  endpoint: '',
  auth: 'access-key',
  accessKeyId: '',
  secretAccessKey: '',
  prefix: '',
  forcePathStyle: false,
});

const emptySmtp = (): SmtpForm => ({
  host: '',
  port: '587',
  encryption: 'starttls',
  auth: 'password',
  username: '',
  password: '',
  fromName: '',
  fromEmail: '',
  replyTo: '',
  clientId: '',
  clientSecret: '',
  refreshToken: '',
  tokenUrl: '',
});

@Component({
  selector: 'app-admin-settings-page',
  imports: [TopHeader, SideNav, DftButton, InputField, DftModal],
  templateUrl: './admin-settings-page.html',
  styleUrl: './admin-settings-page.css',
})
export class AdminSettingsPage implements OnInit, OnDestroy {
  protected readonly area = signal<Area>('s3');
  protected readonly loading = signal(true);
  protected readonly testing = signal(false);
  protected readonly saving = signal(false);
  protected readonly mailing = signal(false);
  protected readonly rolling = signal(false);
  protected readonly notice = signal<Notice | null>(null);
  protected readonly mailNotice = signal<Notice | null>(null);
  protected readonly leaveOpen = signal(false);
  protected readonly rollbackOpen = signal(false);
  protected readonly bucketOpen = signal(false);
  protected readonly s3 = signal<S3Form>(emptyS3());
  protected readonly smtp = signal<SmtpForm>(emptySmtp());
  protected readonly recipient = signal('');
  protected readonly accessKeySet = signal(false);
  protected readonly secretSet = signal(false);
  protected readonly passwordSet = signal(false);
  protected readonly clientIdSet = signal(false);
  protected readonly clientSecretSet = signal(false);
  protected readonly refreshTokenSet = signal(false);
  protected readonly serverStatus = signal<'active' | 'unconfigured'>('unconfigured');
  protected readonly savedTest = signal<{ at: string; message: string } | null>(null);
  protected readonly liveLabel = signal('');
  protected readonly hasPrevious = signal(false);
  protected readonly attempt = signal<Attempt | null>(null);
  private readonly baseline = signal('');
  private readonly tested = signal('');
  private readonly savedBucket = signal('');
  private readonly savedEndpoint = signal('');
  private dataSub?: Subscription;
  private leaveWait: ((allow: boolean) => void) | null = null;

  protected readonly busy = computed(() => this.loading() || this.testing() || this.saving() || this.mailing() || this.rolling());
  protected readonly dirty = computed(() => this.stamp() !== this.baseline());
  protected readonly canSave = computed(() => !this.busy() && this.dirty() && this.tested() !== '' && this.tested() === this.stamp() && !this.problem());
  protected readonly locationWarning = computed(() => {
    if (this.area() !== 's3' || this.serverStatus() !== 'active') return false;
    const form = this.s3();
    const endpoint = form.provider === 'amazon' ? '' : form.endpoint.trim();
    return form.bucket.trim() !== this.savedBucket() || endpoint !== this.savedEndpoint();
  });
  protected readonly senderPreview = computed(() => {
    const form = this.smtp();
    const name = form.fromName.trim() || 'ชื่อผู้ส่ง';
    const email = form.fromEmail.trim() || 'email@example.go.th';
    return `${name} <${email}>`;
  });
  protected readonly pill = computed(() => {
    const attempt = this.attempt();
    if (attempt && attempt.stamp === this.stamp()) return attempt.ok ? 'passed' : 'failed';
    return this.serverStatus() === 'active' ? 'active' : 'idle';
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: SystemSettingsApi,
  ) {}

  ngOnInit(): void {
    this.dataSub = this.route.data.subscribe((data) => {
      const next: Area = data['area'] === 'smtp' ? 'smtp' : 's3';
      if (this.baseline() && next === this.area()) return;
      this.area.set(next);
      void this.load();
    });
  }

  ngOnDestroy(): void {
    this.dataSub?.unsubscribe();
    this.leaveWait?.(false);
    this.leaveWait = null;
  }

  @HostListener('window:beforeunload', ['$event'])
  protected protect(event: BeforeUnloadEvent): void {
    if (!this.dirty()) return;
    event.preventDefault();
  }

  confirmLeave(): Promise<boolean> | boolean {
    if (!this.dirty()) return true;
    this.leaveOpen.set(true);
    return new Promise((resolve) => {
      this.leaveWait = resolve;
    });
  }

  protected title(): string {
    return this.area() === 's3' ? 'ตั้งค่า S3' : 'ตั้งค่า SMTP';
  }

  protected lead(): string {
    return this.area() === 's3'
      ? 'กำหนดที่จัดเก็บเอกสารส่วนตัว และทดสอบการเชื่อมต่อก่อนนำการตั้งค่าไปใช้งาน'
      : 'กำหนด Mail Server สำหรับส่งอีเมลของระบบ และทดสอบก่อนนำการตั้งค่าไปใช้งาน';
  }

  protected activeMenu(): string {
    return this.area() === 's3' ? 'ตั้งค่า S3' : 'ตั้งค่า SMTP';
  }

  protected statusLabel(): string {
    const kind = this.pill();
    if (kind === 'active') return 'พร้อมใช้งาน';
    if (kind === 'passed') return 'ทดสอบผ่าน ยังไม่ได้บันทึก';
    if (kind === 'failed') return 'ทดสอบไม่ผ่าน';
    return 'ยังไม่ได้ตั้งค่า';
  }

  protected testLine(): string {
    const attempt = this.attempt();
    const current = attempt && attempt.stamp === this.stamp()
      ? attempt
      : this.savedTest();
    if (!current) return 'ยังไม่มีผลการทดสอบ';
    const prefix = attempt && attempt.stamp === this.stamp() ? 'ผลการทดสอบล่าสุด' : 'ผลการทดสอบที่ใช้กับค่าปัจจุบัน';
    return `${prefix} ${this.when(current.at)} — ${current.message}`;
  }

  protected keptLine(): string {
    if (this.serverStatus() !== 'active' || !this.liveLabel()) return '';
    if (!this.dirty() && this.pill() !== 'failed') return `การตั้งค่าที่ใช้งานอยู่: ${this.liveLabel()}`;
    return `การตั้งค่าเดิมที่ใช้งานได้ยังคงอยู่: ${this.liveLabel()}`;
  }

  protected when(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  protected problem(): string {
    return this.area() === 's3' ? this.s3Problem() : this.smtpProblem();
  }

  protected patchS3(key: 'region' | 'bucket' | 'endpoint' | 'prefix' | 'accessKeyId' | 'secretAccessKey', value: string): void {
    this.s3.update((form) => ({ ...form, [key]: value }));
    this.noteEdit();
  }

  protected patchSmtp(key: 'host' | 'port' | 'username' | 'password' | 'fromName' | 'fromEmail' | 'replyTo' | 'clientId' | 'clientSecret' | 'refreshToken' | 'tokenUrl', value: string): void {
    this.smtp.update((form) => ({ ...form, [key]: value }));
    this.noteEdit();
  }

  protected setProvider(event: Event): void {
    const provider = (event.target as HTMLSelectElement).value as S3Form['provider'];
    this.s3.update((form) => ({
      ...form,
      provider,
      endpoint: provider === 'amazon' ? '' : form.endpoint,
      forcePathStyle: provider === 'minio' ? true : provider === 'amazon' ? false : form.forcePathStyle,
    }));
    this.noteEdit();
  }

  protected setS3Auth(event: Event): void {
    const auth = (event.target as HTMLSelectElement).value as S3Form['auth'];
    this.s3.update((form) => ({ ...form, auth }));
    this.noteEdit();
  }

  protected setPathStyle(event: Event): void {
    this.s3.update((form) => ({ ...form, forcePathStyle: (event.target as HTMLInputElement).checked }));
    this.noteEdit();
  }

  protected setEncryption(event: Event): void {
    const encryption = (event.target as HTMLSelectElement).value as SmtpForm['encryption'];
    const port = encryption === 'ssl' ? '465' : encryption === 'none' ? '25' : '587';
    this.smtp.update((form) => ({ ...form, encryption, port }));
    this.noteEdit();
  }

  protected setSmtpAuth(event: Event): void {
    const auth = (event.target as HTMLSelectElement).value as SmtpForm['auth'];
    this.smtp.update((form) => ({
      ...form,
      auth,
      encryption: auth !== 'trusted-relay' && form.encryption === 'none' ? 'starttls' : form.encryption,
      port: auth !== 'trusted-relay' && form.encryption === 'none' ? '587' : form.port,
    }));
    this.noteEdit();
  }

  protected async test(): Promise<void> {
    const problem = this.problem();
    if (problem) {
      this.notice.set({ tone: 'bad', text: problem });
      return;
    }
    this.testing.set(true);
    this.notice.set(null);
    const stamp = this.stamp();
    const payload = this.area() === 's3' ? this.s3Payload() : this.smtpPayload();
    try {
      const result = this.area() === 's3'
        ? await this.api.testS3(payload)
        : await this.api.testSmtp(payload);
      this.tested.set(stamp);
      this.attempt.set({ ok: true, at: result.testedAt, message: result.message, stamp });
      this.notice.set({ tone: 'ok', text: result.message });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ทดสอบการเชื่อมต่อไม่สำเร็จ';
      this.tested.set('');
      this.attempt.set({ ok: false, at: new Date().toISOString(), message, stamp });
      this.notice.set({ tone: 'bad', text: message });
    } finally {
      this.testing.set(false);
    }
  }

  protected async save(): Promise<void> {
    if (!this.canSave()) return;
    if (this.locationWarning()) {
      this.bucketOpen.set(true);
      return;
    }
    await this.commitSave();
  }

  protected async sendMail(): Promise<void> {
    const problem = this.smtpProblem();
    if (problem) {
      this.mailNotice.set({ tone: 'bad', text: problem });
      return;
    }
    if (!emailPattern.test(this.recipient().trim())) {
      this.mailNotice.set({ tone: 'bad', text: 'รูปแบบอีเมลผู้รับไม่ถูกต้อง' });
      return;
    }
    this.mailing.set(true);
    this.mailNotice.set(null);
    const stamp = this.stamp();
    const payload = { ...this.smtpPayload(), to: this.recipient().trim() };
    try {
      const result = await this.api.sendSmtp(payload);
      this.tested.set(stamp);
      this.attempt.set({ ok: true, at: result.testedAt, message: result.message, stamp });
      this.mailNotice.set({ tone: 'ok', text: result.message });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ส่งอีเมลทดสอบไม่สำเร็จ';
      this.mailNotice.set({ tone: 'bad', text: message });
    } finally {
      this.mailing.set(false);
    }
  }

  protected cancel(): void {
    if (!this.dirty()) {
      void this.load();
      return;
    }
    this.leaveOpen.set(true);
    this.leaveWait = (allow) => {
      if (allow) void this.load();
    };
  }

  protected askRollback(): void {
    if (!this.hasPrevious() || this.busy()) return;
    this.rollbackOpen.set(true);
  }

  protected async onRollback(choice: string): Promise<void> {
    this.rollbackOpen.set(false);
    if (choice !== 'ยืนยัน') return;
    this.rolling.set(true);
    try {
      const result = this.area() === 's3' ? await this.api.rollbackS3() : await this.api.rollbackSmtp();
      this.applyServer(result.settings);
      this.notice.set({ tone: 'ok', text: 'ย้อนกลับไปใช้การตั้งค่าชุดก่อนหน้าแล้ว' });
    } catch (error) {
      this.notice.set({ tone: 'bad', text: error instanceof Error ? error.message : 'ย้อนกลับการตั้งค่าไม่สำเร็จ' });
    } finally {
      this.rolling.set(false);
    }
  }

  protected onLeave(choice: string): void {
    const allow = choice === 'ออกโดยไม่บันทึก';
    this.leaveOpen.set(false);
    const wait = this.leaveWait;
    this.leaveWait = null;
    wait?.(allow);
  }

  protected async onBucket(choice: string): Promise<void> {
    this.bucketOpen.set(false);
    if (choice === 'ยืนยัน') await this.commitSave();
  }

  private async commitSave(): Promise<void> {
    this.saving.set(true);
    this.notice.set(null);
    try {
      const result = this.area() === 's3'
        ? await this.api.saveS3(this.s3Payload())
        : await this.api.saveSmtp(this.smtpPayload());
      this.applyServer(result.settings);
      this.notice.set({ tone: 'ok', text: 'บันทึกการตั้งค่าแล้ว และเริ่มใช้การตั้งค่าชุดนี้' });
    } catch (error) {
      this.tested.set('');
      this.notice.set({ tone: 'bad', text: error instanceof Error ? error.message : 'บันทึกการตั้งค่าไม่สำเร็จ' });
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.notice.set(null);
    this.mailNotice.set(null);
    try {
      if (this.area() === 's3') this.applyServer(await this.api.s3());
      else this.applyServer(await this.api.smtp());
    } catch (error) {
      this.notice.set({ tone: 'bad', text: error instanceof Error ? error.message : 'ไม่สามารถโหลดการตั้งค่าได้' });
    } finally {
      this.loading.set(false);
    }
  }

  private applyServer(settings: S3Settings | SmtpSettings): void {
    this.serverStatus.set(settings.status);
    this.savedTest.set(settings.lastTest);
    this.liveLabel.set(settings.liveLabel);
    this.hasPrevious.set(settings.hasPrevious);
    this.attempt.set(null);
    this.tested.set('');
    if ('bucket' in settings) {
      this.accessKeySet.set(settings.accessKeySet);
      this.secretSet.set(settings.secretSet);
      this.savedBucket.set(settings.bucket);
      this.savedEndpoint.set(settings.endpoint);
      this.s3.set({
        provider: settings.provider,
        region: settings.region,
        bucket: settings.bucket,
        endpoint: settings.endpoint,
        auth: settings.auth,
        accessKeyId: '',
        secretAccessKey: '',
        prefix: settings.prefix,
        forcePathStyle: settings.forcePathStyle,
      });
    } else {
      this.passwordSet.set(settings.passwordSet);
      this.clientIdSet.set(settings.clientIdSet);
      this.clientSecretSet.set(settings.clientSecretSet);
      this.refreshTokenSet.set(settings.refreshTokenSet);
      this.smtp.set({
        host: settings.host,
        port: String(settings.port || 587),
        encryption: settings.encryption,
        auth: settings.auth,
        username: settings.username,
        password: '',
        fromName: settings.fromName,
        fromEmail: settings.fromEmail,
        replyTo: settings.replyTo,
        clientId: '',
        clientSecret: '',
        refreshToken: '',
        tokenUrl: settings.tokenUrl,
      });
    }
    this.baseline.set(this.stamp());
  }

  private noteEdit(): void {
    this.notice.set(null);
    if (this.tested() && this.tested() !== this.stamp()) this.tested.set('');
  }

  private stamp(): string {
    return this.area() === 's3' ? JSON.stringify(this.s3Payload()) : JSON.stringify(this.smtpPayload());
  }

  private s3Payload() {
    const form = this.s3();
    return {
      provider: form.provider,
      region: form.region.trim(),
      bucket: form.bucket.trim(),
      endpoint: form.provider === 'amazon' ? form.endpoint.trim() : form.endpoint.trim(),
      auth: form.auth,
      prefix: form.prefix.trim(),
      forcePathStyle: form.provider !== 'amazon' && form.forcePathStyle,
      accessKeyId: form.auth === 'access-key' ? form.accessKeyId.trim() : '',
      secretAccessKey: form.auth === 'access-key' ? form.secretAccessKey : '',
    };
  }

  private smtpPayload() {
    const form = this.smtp();
    return {
      host: form.host.trim(),
      port: Number(form.port),
      encryption: form.encryption,
      auth: form.auth,
      username: form.auth === 'trusted-relay' ? '' : form.username.trim(),
      password: form.auth === 'password' || form.auth === 'app-password' ? form.password : '',
      fromName: form.fromName.trim(),
      fromEmail: form.fromEmail.trim(),
      replyTo: form.replyTo.trim(),
      clientId: form.auth === 'oauth2' ? form.clientId.trim() : '',
      clientSecret: form.auth === 'oauth2' ? form.clientSecret : '',
      refreshToken: form.auth === 'oauth2' ? form.refreshToken : '',
      tokenUrl: form.auth === 'oauth2' ? form.tokenUrl.trim() : '',
    };
  }

  private s3Problem(): string {
    const form = this.s3();
    if (!/^[a-z0-9-]{2,32}$/.test(form.region.trim())) return 'กรุณาระบุ Region ให้ถูกต้อง';
    if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(form.bucket.trim())) return 'กรุณาระบุชื่อ Bucket ให้ถูกต้อง';
    if (form.provider !== 'amazon' && !form.endpoint.trim()) return 'กรุณาระบุ Endpoint URL';
    if (form.prefix.trim() && (!/^[A-Za-z0-9._/-]+$/.test(form.prefix.trim()) || form.prefix.includes('..'))) return 'Folder Prefix ไม่ถูกต้อง';
    if (form.auth === 'access-key' && !form.accessKeyId.trim() && !this.accessKeySet()) return 'กรุณาระบุ Access Key ID';
    if (form.auth === 'access-key' && !form.secretAccessKey && !this.secretSet()) return 'กรุณาระบุ Secret Access Key';
    return '';
  }

  private smtpProblem(): string {
    const form = this.smtp();
    if (!form.host.trim()) return 'กรุณาระบุ SMTP Host';
    if (![25, 465, 587, 2525, 1025].includes(Number(form.port))) return 'พอร์ตของ Mail Server ไม่อยู่ในรายการที่อนุญาต';
    if (!form.fromName.trim()) return 'กรุณาระบุ From Name';
    if (!emailPattern.test(form.fromEmail.trim())) return 'รูปแบบ From Email ไม่ถูกต้อง';
    if (form.replyTo.trim() && !emailPattern.test(form.replyTo.trim())) return 'รูปแบบ Reply-To ไม่ถูกต้อง';
    if (form.auth !== 'trusted-relay' && !form.username.trim()) return 'กรุณาระบุ Username';
    if ((form.auth === 'password' || form.auth === 'app-password') && !form.password && !this.passwordSet()) return 'กรุณาระบุรหัสผ่านของ Mail Server';
    if (form.auth === 'oauth2' && ((!form.clientId.trim() && !this.clientIdSet()) || (!form.clientSecret && !this.clientSecretSet()) || (!form.refreshToken && !this.refreshTokenSet()) || !form.tokenUrl.trim())) {
      return 'กรุณาระบุข้อมูล OAuth2 ให้ครบ';
    }
    return '';
  }
}

export const settingsLeaveGuard: CanDeactivateFn<AdminSettingsPage> = (component) => component.confirmLeave();
