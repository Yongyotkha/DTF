import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { DftModal } from '../../modal/modal';
import { AuthShell } from '../auth-shell/auth-shell';
import { OrgSettingsStore } from './org-settings-store';

@Component({
  selector: 'app-staff-password-page',
  imports: [AuthShell, InputField, DftButton, RouterLink, DftModal],
  templateUrl: './staff-password-page.html',
  styleUrl: './staff-password-page.css',
})
export class StaffPasswordPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(OrgSettingsStore);

  protected mode: 'activate' | 'reset' = 'activate';
  protected token = '';
  protected name = '';
  protected email = '';
  protected password = '';
  protected confirm = '';
  protected submitted = false;
  protected error = '';
  protected readonly done = signal(false);
  protected readonly invalid = signal(false);

  ngOnInit(): void {
    const mode = this.route.snapshot.queryParamMap.get('mode');
    this.mode = mode === 'reset' ? 'reset' : 'activate';
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
    const row =
      this.mode === 'activate'
        ? this.store.staffByInviteToken(this.token)
        : this.store.staffByResetToken(this.token);
    if (!row) {
      this.invalid.set(true);
      return;
    }
    this.name = [row.prefix, row.name].filter(Boolean).join(' ');
    this.email = row.email || '';
  }

  protected get title(): string {
    return this.mode === 'reset' ? 'ตั้งรหัสผ่านใหม่' : 'เปิดใช้งานบัญชีและตั้งรหัสผ่าน';
  }

  protected get lead(): string {
    return this.mode === 'reset'
      ? 'กำหนดรหัสผ่านใหม่สำหรับเข้าใช้งานระบบ DFT'
      : 'ยืนยันตัวตนผ่านลิงก์อีเมลแล้ว — ตั้งรหัสผ่านครั้งแรกก่อนเข้าใช้งาน';
  }

  protected passwordState(): 'default' | 'error' {
    if (!this.submitted) return 'default';
    if (this.password.trim().length < 8) return 'error';
    return 'default';
  }

  protected confirmState(): 'default' | 'error' {
    if (!this.submitted) return 'default';
    if (this.confirm !== this.password) return 'error';
    return 'default';
  }

  protected submit(): void {
    this.submitted = true;
    this.error = '';
    if (this.passwordState() === 'error') {
      this.error = 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร';
      return;
    }
    if (this.confirmState() === 'error') {
      this.error = 'รหัสผ่านยืนยันไม่ตรงกัน';
      return;
    }
    const fail = this.store.completeStaffPassword({
      mode: this.mode,
      token: this.token,
      password: this.password,
    });
    if (fail) {
      this.error = fail;
      return;
    }
    this.done.set(true);
  }

  protected goLogin(): void {
    void this.router.navigateByUrl('/login');
  }
}
