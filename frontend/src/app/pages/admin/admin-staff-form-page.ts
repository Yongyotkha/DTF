import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { PhotoCrop } from '../../fields/photo-crop';
import { PrefixField } from '../../fields/prefix-field';
import { SearchSelect, SearchSelectOption } from '../../fields/search-select';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { TopHeader } from '../../top-header/top-header';
import { fetchOrgUnitOptions, fetchRoleOptions, fetchWorkGroupOptions } from './admin-lookup-api';
import { StaffSeed } from './org-settings-seed';
import { OrgSettingsStore } from './org-settings-store';

@Component({
  selector: 'app-admin-staff-form-page',
  imports: [TopHeader, SideNav, DftButton, InputField, PrefixField, SearchSelect, PhotoCrop, DftModal],
  templateUrl: './admin-staff-form-page.html',
  styleUrls: ['./admin-user-form-page.css', './admin-staff-form-page.css'],
})
export class AdminStaffFormPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(OrgSettingsStore);

  protected readonly editId = signal('');
  protected readonly formError = signal('');
  protected readonly mailOpen = signal(false);
  protected readonly mailLink = signal('');
  protected readonly mailEmail = signal('');
  protected readonly savedId = signal('');

  protected readonly prefixes = ['นาย', 'นาง', 'นางสาว', 'อื่น ๆ'];
  protected readonly yesNo = ['ไม่', 'ใช่'];

  protected prefix = 'นางสาว';
  protected name = '';
  protected employeeCode = '';
  protected nationalId = '';
  protected title = '';
  protected orgCode = 'DFT-PK';
  protected workGroupCode = '';
  protected systemRole = '';
  protected isGroupLead = 'ไม่';
  protected username = '';
  protected email = '';
  protected phone = '';
  protected mobile = '';
  protected extension = '';
  protected startDate = '';
  protected note = '';
  protected photoUrl = '';
  protected sendInvite = 'ใช่';

  protected readonly isEdit = computed(() => !!this.editId());

  protected get pageTitle(): string {
    return this.isEdit() ? 'แก้ไขบุคลากร' : 'เพิ่มบุคลากร';
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || '';
    if (!id || id === 'new') {
      this.systemRole = this.roleLabelOrEmpty('officer');
      return;
    }
    const row = this.store.staffById(id);
    if (!row) {
      void this.router.navigateByUrl('/admin/staff');
      return;
    }
    this.editId.set(id);
    this.prefix = row.prefix || 'นางสาว';
    this.name = row.name;
    this.employeeCode = row.employeeCode || '';
    this.nationalId = row.nationalId || '';
    this.title = row.title;
    this.orgCode = row.orgCode;
    this.workGroupCode = row.workGroupCode;
    this.systemRole = this.roleLabelOrEmpty(row.systemRole);
    this.isGroupLead = row.isGroupLead ? 'ใช่' : 'ไม่';
    this.username = row.username || '';
    this.email = row.email || '';
    this.phone = row.phone || '';
    this.mobile = row.mobile || '';
    this.extension = row.extension || '';
    this.startDate = row.startDate || '';
    this.note = row.note || '';
    this.photoUrl = row.photoUrl || '';
    this.sendInvite = 'ไม่';
  }

  protected readonly orgOptions = computed<SearchSelectOption[]>(() =>
    this.store
      .orgUnits()
      .filter((row) => row.type !== 'work_group')
      .map((row) => ({ value: row.code, label: `${row.code} — ${row.nameTh}`, meta: row.type })),
  );

  protected readonly workOptions = computed<SearchSelectOption[]>(() =>
    this.store.workGroups().map((row) => ({
      value: row.code,
      label: `${row.code} — ${row.nameTh}`,
      meta: row.parentCode || undefined,
    })),
  );

  protected readonly roleSelectOptions = computed<SearchSelectOption[]>(() =>
    this.store.systemRoles().map((row) => ({
      value: row.labelTh,
      label: row.labelTh,
      meta: `${row.code} · ${row.audience}`,
    })),
  );

  protected readonly fetchOrgs = (query: string) => fetchOrgUnitOptions(this.store, query);
  protected readonly fetchWorks = (query: string) => fetchWorkGroupOptions(this.store, query);
  protected readonly fetchRoles = (query: string) => fetchRoleOptions(this.store, query);

  private roleLabelOrEmpty(code: string): string {
    if (!code) return '';
    return this.store.systemRoles().find((row) => row.code === code)?.labelTh || code;
  }

  private roleCodeOf(labelOrCode: string): string {
    const value = (labelOrCode || '').trim();
    if (!value) return '';
    const byLabel = this.store.systemRoles().find((row) => row.labelTh === value);
    if (byLabel) return byLabel.code;
    return this.store.systemRoles().find((row) => row.code === value)?.code || value;
  }

  protected onNationalId(value: string): void {
    this.nationalId = value;
    if (!this.isEdit() || !this.username) this.username = value;
  }

  protected cancel(): void {
    if (this.editId()) void this.router.navigate(['/admin/staff', this.editId()]);
    else void this.router.navigateByUrl('/admin/staff');
  }

  protected save(): void {
    this.formError.set('');
    const id = this.editId() || `st-${Date.now()}`;
    const previous = this.editId() ? this.store.staffById(this.editId()) : undefined;
    const row: StaffSeed = {
      id,
      prefix: this.prefix,
      name: this.name,
      title: this.title,
      orgCode: this.orgCode,
      workGroupCode: this.workGroupCode,
      systemRole: this.roleCodeOf(this.systemRole),
      isGroupLead: this.isGroupLead === 'ใช่',
      employeeCode: this.employeeCode,
      nationalId: this.nationalId,
      username: this.username || this.nationalId,
      email: this.email,
      phone: this.phone,
      mobile: this.mobile,
      extension: this.extension,
      startDate: this.startDate,
      note: this.note,
      photoUrl: this.photoUrl,
      active: previous?.active ?? false,
      accountStatus: previous?.accountStatus,
      mustChangePassword: previous?.mustChangePassword,
      invitedAt: previous?.invitedAt,
      activatedAt: previous?.activatedAt,
      lastLoginAt: previous?.lastLoginAt,
      lastInviteMailAt: previous?.lastInviteMailAt,
      lastResetMailAt: previous?.lastResetMailAt,
      inviteToken: previous?.inviteToken,
      resetToken: previous?.resetToken,
    };
    const error = this.store.upsertStaff(row, this.editId() || undefined);
    if (error) {
      this.formError.set(error);
      return;
    }
    this.savedId.set(id);
    if (!this.isEdit() && this.sendInvite === 'ใช่' && this.email.trim()) {
      const mail = this.store.sendStaffActivation(id);
      if (mail.error) {
        this.formError.set(mail.error);
        void this.router.navigate(['/admin/staff', id]);
        return;
      }
      this.mailEmail.set(mail.email || this.email);
      this.mailLink.set(mail.link || '');
      this.mailOpen.set(true);
      return;
    }
    void this.router.navigate(['/admin/staff', id]);
  }

  protected finishMail(): void {
    this.mailOpen.set(false);
    void this.router.navigate(['/admin/staff', this.savedId()]);
  }

  protected copyLink(): void {
    const link = `${window.location.origin}${this.mailLink()}`;
    void navigator.clipboard?.writeText(link);
    this.store.flashMessage('คัดออกลิงก์แล้ว');
  }

  protected openLink(): void {
    void this.router.navigateByUrl(this.mailLink());
  }
}
