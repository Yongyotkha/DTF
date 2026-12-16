import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { integrateCall } from '../../audit/integration-log';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { PrefixField } from '../../fields/prefix-field';
import { StatusTag } from '../../status-tag/status-tag';
import { Tabs } from '../../tabs/tabs';
import { TopHeader } from '../../top-header/top-header';
import {
  defaultSystemSettings,
  readSystemSettings,
  resetSystemSettings,
  type SystemSettings,
  writeSystemSettings,
} from './system-settings-store';

export type SystemTabKey =
  | 'general'
  | 's3'
  | 'smtp'
  | 'integrations'
  | 'security'
  | 'notify'
  | 'logging';

const tabOrder: SystemTabKey[] = [
  'general',
  's3',
  'smtp',
  'integrations',
  'security',
  'notify',
  'logging',
];

const tabLabels = [
  'ทั่วไป',
  'ที่เก็บไฟล์ (S3)',
  'อีเมล (SMTP)',
  'เชื่อมต่อระบบ',
  'ความปลอดภัย',
  'การแจ้งเตือน',
  'บันทึกระบบ',
] as const;

const tabAlias: Record<string, SystemTabKey> = {
  general: 'general',
  s3: 's3',
  smtp: 'smtp',
  integrations: 'integrations',
  security: 'security',
  notify: 'notify',
  notifications: 'notify',
  logging: 'logging',
  logs: 'logging',
};

@Component({
  selector: 'app-admin-system-settings-page',
  imports: [TopHeader, SideNav, DftButton, InputField, PrefixField, StatusTag, Tabs, DftModal],
  templateUrl: './admin-system-settings-page.html',
  styleUrl: './admin-system-settings-page.css',
})
export class AdminSystemSettingsPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly tabLabels = [...tabLabels];
  protected readonly timezoneOptions = ['Asia/Bangkok', 'UTC', 'Asia/Singapore'];
  protected readonly localeOptions = ['th-TH', 'en-US'];

  protected readonly tab = signal(0);
  protected readonly settings = signal<SystemSettings>(readSystemSettings());
  protected readonly testing = signal(false);
  protected readonly lastOk = signal<boolean | null>(null);
  protected readonly lastDetail = signal('');
  protected readonly flash = signal('');
  protected readonly saveSuccess = signal(false);

  protected readonly tabKey = computed(() => tabOrder[this.tab()] ?? 'general');

  ngOnInit(): void {
    const fromData = String(this.route.snapshot.data['tab'] ?? '');
    const fromQuery = String(this.route.snapshot.queryParamMap.get('tab') ?? '');
    const key = tabAlias[fromQuery] ?? tabAlias[fromData];
    if (key) this.tab.set(tabOrder.indexOf(key));
  }

  protected setTab(index: number): void {
    this.tab.set(index);
    this.lastOk.set(null);
    this.lastDetail.set('');
    this.flash.set('');
    const key = tabOrder[index] ?? 'general';
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: key },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected patchGeneral(partial: Partial<SystemSettings['general']>): void {
    this.settings.update((s) => ({ ...s, general: { ...s.general, ...partial } }));
  }

  protected patchS3(partial: Partial<SystemSettings['s3']>): void {
    this.settings.update((s) => ({ ...s, s3: { ...s.s3, ...partial } }));
  }

  protected patchSmtp(partial: Partial<SystemSettings['smtp']>): void {
    this.settings.update((s) => ({ ...s, smtp: { ...s.smtp, ...partial } }));
  }

  protected patchIntegrations(partial: Partial<SystemSettings['integrations']>): void {
    this.settings.update((s) => ({ ...s, integrations: { ...s.integrations, ...partial } }));
  }

  protected patchSecurity(partial: Partial<SystemSettings['security']>): void {
    this.settings.update((s) => ({ ...s, security: { ...s.security, ...partial } }));
  }

  protected patchNotify(partial: Partial<SystemSettings['notify']>): void {
    this.settings.update((s) => ({ ...s, notify: { ...s.notify, ...partial } }));
  }

  protected patchLogging(partial: Partial<SystemSettings['logging']>): void {
    this.settings.update((s) => ({ ...s, logging: { ...s.logging, ...partial } }));
  }

  protected save(): void {
    writeSystemSettings(this.settings());
    this.saveSuccess.set(true);
    this.flash.set('บันทึกการตั้งค่าระบบแล้ว');
  }

  protected finishSave(): void {
    this.saveSuccess.set(false);
  }

  protected resetDefaults(): void {
    this.settings.set(resetSystemSettings());
    this.flash.set('คืนค่าเริ่มต้นของต้นแบบแล้ว');
    this.lastOk.set(null);
    this.lastDetail.set('');
  }

  protected reload(): void {
    this.settings.set(readSystemSettings());
    this.flash.set('โหลดค่าที่บันทึกล่าสุดแล้ว');
  }

  protected async testConnection(): Promise<void> {
    if (this.testing()) return;
    const key = this.tabKey();
    if (key !== 's3' && key !== 'smtp' && key !== 'integrations') return;

    this.testing.set(true);
    this.lastOk.set(null);

    const s = this.settings();
    const probe =
      key === 's3'
        ? {
            system: 's3' as const,
            endpoint: s.s3.endpoint || 's3://dft-prototype/_health',
            summary: 'ทดสอบการเชื่อมต่อที่เก็บไฟล์ (S3)',
            request: {
              region: s.s3.region,
              bucket: s.s3.bucket,
              forcePathStyle: s.s3.forcePathStyle,
              probe: true,
            },
          }
        : key === 'smtp'
          ? {
              system: 'smtp' as const,
              endpoint: '/api/smtp/v1/health',
              summary: 'ทดสอบการเชื่อมต่ออีเมล (SMTP)',
              request: {
                host: s.smtp.host,
                port: s.smtp.port,
                useTls: s.smtp.useTls,
                fromEmail: s.smtp.fromEmail,
                probe: true,
              },
            }
          : {
              system: 'e-office' as const,
              endpoint: `${s.integrations.eOfficeBaseUrl.replace(/\/$/, '')}/health`,
              summary: 'ทดสอบการเชื่อมต่อ e-Office',
              request: {
                eOfficeBaseUrl: s.integrations.eOfficeBaseUrl,
                thaiTrBaseUrl: s.integrations.thaiTrBaseUrl,
                eTrBaseUrl: s.integrations.eTrBaseUrl,
                timeoutSec: s.integrations.timeoutSec,
                probe: true,
              },
            };

    const result = await integrateCall({
      system: probe.system,
      method: 'GET',
      endpoint: probe.endpoint,
      summary: probe.summary,
      request: probe.request,
      mock: () => ({
        statusCode: 200,
        body: {
          ok: true,
          service: probe.system,
          latencyHintMs: 200,
          message: 'connection ok (prototype)',
        },
      }),
    });

    this.lastOk.set(result.ok);
    this.lastDetail.set(
      result.ok
        ? `เชื่อมต่อสำเร็จ · HTTP ${result.statusCode} · ดูรายละเอียดในบันทึกการใช้งานระบบ > เชื่อมต่อระบบ`
        : `เชื่อมต่อไม่สำเร็จ · HTTP ${result.statusCode}`,
    );
    this.testing.set(false);
  }

  protected goAuditLog(): void {
    void this.router.navigateByUrl('/admin/system/audit-log');
  }

  protected defaultsHint(): string {
    return `ค่าเริ่มต้นชื่อระบบ: ${defaultSystemSettings.general.appNameTh}`;
  }
}
