import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { prefixes } from '../../fields/field-rules';
import { PrefixField } from '../../fields/prefix-field';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { TopHeader } from '../../top-header/top-header';

type EditDraft = {
  code?: string;
  name?: string;
  title?: string;
  unit?: string;
  group?: string;
};

@Component({
  selector: 'app-admin-user-form-page',
  imports: [TopHeader, SideNav, DftButton, InputField, PrefixField, DftModal],
  templateUrl: './admin-user-form-page.html',
  styleUrl: './admin-user-form-page.css',
})
export class AdminUserFormPage {
  protected readonly saveSuccess = signal(false);
  protected readonly editing = signal(false);
  protected prefix = 'นาย';
  protected fullName = 'สมชาย วิเศษพาณิชย์';
  protected phone = '02-547-5055';
  protected email = 'somchai.v@dft.go.th';
  protected unit = '';
  protected title = '';
  protected userType = '';
  protected staffCode = '';
  protected username = 'somchai.v@dft.go.th';
  protected password = '123456';
  protected confirm = '123456';

  protected readonly prefixOptions = prefixes;

  protected readonly unitOptions = [
    'กองปกป้องและตอบโต้ทางการค้า',
    'กองบริหารการนำเข้าและรับรองถิ่นกำเนิด',
    'กลุ่ม บท.',
    'สำนักงานเลขานุการกรม',
  ] as const;

  protected readonly titleOptions = [
    'นักวิชาการพาณิชย์ชำนาญการ',
    'นักวิชาการพาณิชย์ชำนาญการพิเศษ',
    'นักวิชาการคอมพิวเตอร์ชำนาญการ',
    'นิติกรชำนาญการ',
    'ผู้ดูแลระบบ',
    'ผู้อำนวยการ',
  ] as const;

  protected readonly userTypeOptions = [
    'Super Admin',
    'แอดมิน',
    'ผู้อำนวยการ',
    'หัวหน้ากลุ่ม',
    'เจ้าหน้าที่',
  ] as const;

  constructor(private readonly router: Router) {
    this.loadEditDraft();
  }

  protected get pageTitle(): string {
    return this.editing() ? 'แก้ไขผู้ใช้งาน' : 'เพิ่มผู้ใช้งาน';
  }

  private loadEditDraft(): void {
    const raw = sessionStorage.getItem('dft-admin-edit-user');
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as EditDraft;
      if (!draft?.name) return;
      this.editing.set(true);
      const parts = draft.name.trim().split(/\s+/);
      const maybePrefix = parts[0] ?? '';
      if ((prefixes as readonly string[]).includes(maybePrefix)) {
        this.prefix = maybePrefix;
        this.fullName = parts.slice(1).join(' ') || draft.name;
      } else {
        this.fullName = draft.name;
      }
      this.title = draft.title ?? '';
      this.unit = draft.unit ?? '';
      this.staffCode = draft.code ?? '';
      this.userType = draft.group === 'Super Admin' ? 'Super Admin' : draft.group === 'ผู้บริหาร / ผู้อำนวยการ' ? 'ผู้อำนวยการ' : 'เจ้าหน้าที่';
      const mail = `${(draft.code || 'user').toLowerCase().replace(/[^a-z0-9]/g, '')}@dft.go.th`;
      this.email = mail;
      this.username = mail;
    } catch {
      sessionStorage.removeItem('dft-admin-edit-user');
    }
  }

  protected cancel(): void {
    sessionStorage.removeItem('dft-admin-edit-user');
    void this.router.navigateByUrl('/admin/users');
  }

  protected save(): void {
    this.saveSuccess.set(true);
  }

  protected finishSave(): void {
    this.saveSuccess.set(false);
    sessionStorage.removeItem('dft-admin-edit-user');
    void this.router.navigateByUrl('/admin/users');
  }
}
