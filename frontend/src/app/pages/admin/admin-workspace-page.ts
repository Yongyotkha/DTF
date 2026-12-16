import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { readAuditLog } from '../../audit/audit-log';
import { readIntegrationLog } from '../../audit/integration-log';
import { DftButton } from '../../button/button';
import { SideNav } from '../../menu-bar/side-nav';
import { StatusTag } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import { OrgSettingsStore } from './org-settings-store';
import { readSystemSettings } from './system-settings-store';

type WorkspaceKind = 'dashboard' | 'formTemplates' | 'notifyTemplates' | 'cases' | 'confidential';

type WorkspaceCopy = {
  open: string;
  active: string;
  title: string;
  detail: string;
};

const copy: Record<WorkspaceKind, WorkspaceCopy> = {
  dashboard: {
    open: 'กำกับดูแล',
    active: 'แดชบอร์ดระบบ',
    title: 'แดชบอร์ดระบบ',
    detail: 'ภาพรวมบัญชี ข้อมูลหลัก การเชื่อมต่อ และบันทึกการใช้งาน — สำหรับผู้ดูแลระบบ',
  },
  formTemplates: {
    open: 'ตั้งค่าระบบ',
    active: 'แม่แบบฟอร์ม',
    title: 'แม่แบบฟอร์ม',
    detail: 'จัดการแม่แบบฟอร์มไดนามิก (FM01) เช่น ปร.1–8 และแบบสอบถาม ตามเอกสารออกแบบ',
  },
  notifyTemplates: {
    open: 'ตั้งค่าระบบ',
    active: 'แม่แบบการแจ้งเตือน',
    title: 'แม่แบบการแจ้งเตือน',
    detail: 'จัดการแม่แบบข้อความในระบบและอีเมล (NT02) เช่น อนุมัติลงทะเบียน แจ้งค่าธรรมเนียม เปิดไต่สวน',
  },
  cases: {
    open: 'กำกับดูแล',
    active: 'Case ID',
    title: 'Case ID / ทะเบียนเคส',
    detail: 'ค้นหา ปิด–เปิด และกำกับเคสในระดับระบบ — เชื่อมต่อไปรายการคำขอของเจ้าหน้าที่ได้',
  },
  confidential: {
    open: 'ตั้งค่าระบบ',
    active: 'พื้นที่จัดการความลับ',
    title: 'พื้นที่จัดการความลับ',
    detail: 'กำกับฉบับเปิดเผย / ปกปิด และสิทธิ์เข้าถึงข้อมูลลับทางการค้าในระดับระบบ',
  },
};

@Component({
  selector: 'app-admin-workspace-page',
  imports: [TopHeader, SideNav, DftButton, StatusTag],
  templateUrl: './admin-workspace-page.html',
  styleUrl: './admin-workspace-page.css',
})
export class AdminWorkspacePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly org = inject(OrgSettingsStore);

  private readonly kind = toSignal(
    this.route.data.pipe(
      map((data): WorkspaceKind => {
        const value = String(data['kind'] ?? 'dashboard');
        if (
          value === 'formTemplates' ||
          value === 'notifyTemplates' ||
          value === 'cases' ||
          value === 'confidential' ||
          value === 'templates'
        ) {
          return value === 'templates' ? 'formTemplates' : (value as WorkspaceKind);
        }
        return 'dashboard';
      }),
    ),
    { initialValue: 'dashboard' as WorkspaceKind },
  );

  protected readonly page = computed(() => copy[this.kind()]);
  protected readonly kindKey = computed(() => this.kind());

  protected readonly stats = computed(() => {
    const counts = this.org.counts();
    const audit = readAuditLog();
    const integrate = readIntegrationLog();
    const settings = readSystemSettings();
    const loginFail = audit.filter((row) => row.kind === 'login' && row.result === 'failure').length;
    const integrateFail = integrate.filter((row) => !row.ok).length;
    return [
      { label: 'บุคลากร', value: String(counts.staff) },
      { label: 'บทบาทในระบบ', value: String(counts.roles) },
      { label: 'แบบคำขอ', value: String(counts.forms) },
      { label: 'Audit log', value: String(audit.length) },
      { label: 'Integration log', value: String(integrate.length) },
      { label: 'ล็อกอินล้มเหลว', value: String(loginFail) },
      { label: 'เชื่อมต่อล้มเหลว', value: String(integrateFail) },
      { label: 'โหมดปิดปรับปรุง', value: settings.general.maintenance ? 'เปิด' : 'ปิด' },
    ];
  });

  protected go(url: string): void {
    void this.router.navigateByUrl(url);
  }
}
