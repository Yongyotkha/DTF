import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { SideNav } from '../../menu-bar/side-nav';
import { TopHeader } from '../../top-header/top-header';

type SystemKind = 's3' | 'smtp';

const copy: Record<SystemKind, { active: string; title: string; detail: string }> = {
  s3: {
    active: 'ตั้งค่าที่เก็บไฟล์ (S3)',
    title: 'ตั้งค่าที่เก็บไฟล์ (S3)',
    detail: 'กำหนดบัคเก็ต การเชื่อมต่อ และสิทธิ์การจัดเก็บไฟล์ของระบบ — หน้านี้เป็นโครงสำหรับตั้งค่าในรอบถัดไป',
  },
  smtp: {
    active: 'ตั้งค่าอีเมล (SMTP)',
    title: 'ตั้งค่าอีเมล (SMTP)',
    detail: 'กำหนดเซิร์ฟเวอร์อีเมล บัญชีส่ง และพารามิเตอร์ SMTP ของระบบ — หน้านี้เป็นโครงสำหรับตั้งค่าในรอบถัดไป',
  },
};

@Component({
  selector: 'app-admin-system-settings-page',
  imports: [TopHeader, SideNav],
  templateUrl: './admin-system-settings-page.html',
  styleUrl: './admin-system-settings-page.css',
})
export class AdminSystemSettingsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly kind = toSignal(
    this.route.data.pipe(map((data): SystemKind => (data['kind'] === 'smtp' ? 'smtp' : 's3'))),
    { initialValue: 's3' as SystemKind },
  );

  protected readonly page = computed(() => copy[this.kind()]);
}
