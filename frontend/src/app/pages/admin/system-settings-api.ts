import { Injectable } from '@angular/core';

export type S3Settings = {
  provider: 'amazon' | 'compatible' | 'minio';
  region: string;
  bucket: string;
  endpoint: string;
  auth: 'access-key' | 'iam';
  prefix: string;
  forcePathStyle: boolean;
  accessKeySet: boolean;
  secretSet: boolean;
  status: 'active' | 'unconfigured';
  lastTest: { ok: boolean; at: string; message: string } | null;
  hasPrevious: boolean;
  updatedAt: string | null;
  liveLabel: string;
};

export type SmtpSettings = {
  host: string;
  port: number;
  encryption: 'starttls' | 'ssl' | 'none';
  auth: 'password' | 'app-password' | 'oauth2' | 'trusted-relay';
  username: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  tokenUrl: string;
  passwordSet: boolean;
  clientIdSet: boolean;
  clientSecretSet: boolean;
  refreshTokenSet: boolean;
  status: 'active' | 'unconfigured';
  lastTest: { ok: boolean; at: string; message: string } | null;
  hasPrevious: boolean;
  updatedAt: string | null;
  liveLabel: string;
};

export type TestResult = { ok: boolean; message: string; testedAt: string };

@Injectable({ providedIn: 'root' })
export class SystemSettingsApi {
  private readonly base = 'http://127.0.0.1:4000';

  s3(): Promise<S3Settings> {
    return this.send<S3Settings>('/api/system-settings/s3');
  }

  testS3(body: unknown): Promise<TestResult> {
    return this.send<TestResult>('/api/system-settings/s3/test', body);
  }

  saveS3(body: unknown): Promise<{ settings: S3Settings }> {
    return this.send('/api/system-settings/s3/save', body);
  }

  rollbackS3(): Promise<{ settings: S3Settings }> {
    return this.send('/api/system-settings/s3/rollback', {});
  }

  smtp(): Promise<SmtpSettings> {
    return this.send<SmtpSettings>('/api/system-settings/smtp');
  }

  testSmtp(body: unknown): Promise<TestResult> {
    return this.send<TestResult>('/api/system-settings/smtp/test', body);
  }

  sendSmtp(body: unknown): Promise<TestResult> {
    return this.send<TestResult>('/api/system-settings/smtp/send', body);
  }

  saveSmtp(body: unknown): Promise<{ settings: SmtpSettings }> {
    return this.send('/api/system-settings/smtp/save', body);
  }

  rollbackSmtp(): Promise<{ settings: SmtpSettings }> {
    return this.send('/api/system-settings/smtp/rollback', {});
  }

  private async send<T>(path: string, body?: unknown): Promise<T> {
    let username = '';
    let session = '';
    try {
      const parsed = JSON.parse(sessionStorage.getItem('dft-session') || '{}') as { username?: string; sessionVersion?: number };
      username = parsed.username || '';
      session = typeof parsed.sessionVersion === 'number' ? String(parsed.sessionVersion) : '';
    } catch {
      username = '';
    }
    let response: Response;
    try {
      response = await fetch(`${this.base}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-DFT-User': username,
          'X-DFT-Session': session,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
    } catch {
      throw new Error('ไม่สามารถเชื่อมต่อระบบได้ในขณะนี้');
    }
    const payload = await response.json().catch(() => ({})) as { message?: string };
    if (!response.ok) throw new Error(payload.message || 'ไม่สามารถดำเนินการได้');
    return payload as T;
  }
}
