import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { PhotoCrop } from '../../fields/photo-crop';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { StatusTag } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import { isSystemLocked, staffAccountLabel, staffAccountTone } from './org-settings-seed';
import { OrgSettingsStore } from './org-settings-store';

@Component({
  selector: 'app-admin-staff-detail-page',
  imports: [TopHeader, SideNav, DftButton, StatusTag, DftModal, PhotoCrop],
  templateUrl: './admin-staff-detail-page.html',
  styleUrls: ['./admin-user-form-page.css', './admin-staff-detail-page.css'],
})
export class AdminStaffDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(OrgSettingsStore);

  protected readonly staffId = signal('');
  protected readonly deleteOpen = signal(false);
  protected readonly mailOpen = signal(false);
  protected readonly mailKind = signal<'activate' | 'reset'>('activate');
  protected readonly mailLink = signal('');
  protected readonly mailEmail = signal('');

  protected readonly row = computed(() => this.store.staffById(this.staffId()));

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || '';
    if (!id || !this.store.staffById(id)) {
      void this.router.navigateByUrl('/admin/staff');
      return;
    }
    this.staffId.set(id);
  }

  protected displayName(): string {
    const row = this.row();
    if (!row) return '';
    return [row.prefix, row.name].filter(Boolean).join(' ');
  }

  protected roleLabel(): string {
    const code = this.row()?.systemRole || '';
    if (!code) return '—';
    return this.store.systemRoles().find((item) => item.code === code)?.labelTh || code;
  }

  protected statusLabel(): string {
    const row = this.row();
    if (!row) return '';
    return staffAccountLabel(row.accountStatus, row.active);
  }

  protected statusTone(): 'success' | 'warning' | 'neutral' {
    const row = this.row();
    if (!row) return 'neutral';
    return staffAccountTone(row.accountStatus, row.active);
  }

  protected canDelete(): boolean {
    return !isSystemLocked('staff', this.staffId());
  }

  protected formatWhen(value?: string): string {
    if (!value) return '—';
    return value.replace('T', ' ').slice(0, 16);
  }

  protected goBack(): void {
    void this.router.navigateByUrl('/admin/staff');
  }

  protected goEdit(): void {
    void this.router.navigate(['/admin/staff', this.staffId(), 'edit']);
  }

  protected toggleActive(): void {
    this.store.toggleStaff(this.staffId());
  }

  protected resendInvite(): void {
    const result = this.store.sendStaffActivation(this.staffId());
    if (result.error) {
      this.store.flashMessage(result.error);
      return;
    }
    this.mailKind.set('activate');
    this.mailEmail.set(result.email || '');
    this.mailLink.set(result.link || '');
    this.mailOpen.set(true);
  }

  protected resetPassword(): void {
    const result = this.store.sendStaffPasswordReset(this.staffId());
    if (result.error) {
      this.store.flashMessage(result.error);
      return;
    }
    this.mailKind.set('reset');
    this.mailEmail.set(result.email || '');
    this.mailLink.set(result.link || '');
    this.mailOpen.set(true);
  }

  protected askDelete(): void {
    this.deleteOpen.set(true);
  }

  protected onDeleteModal(label: string): void {
    if (label === 'ยกเลิก' || label === 'ปิด') {
      this.deleteOpen.set(false);
      return;
    }
    if (label !== 'ลบข้อมูล') return;
    const error = this.store.removeStaff(this.staffId());
    if (error) {
      this.store.flashMessage(error);
      this.deleteOpen.set(false);
      return;
    }
    this.deleteOpen.set(false);
    void this.router.navigateByUrl('/admin/staff');
  }

  protected closeMail(): void {
    this.mailOpen.set(false);
  }

  protected copyLink(): void {
    void navigator.clipboard?.writeText(`${window.location.origin}${this.mailLink()}`);
    this.store.flashMessage('คัดออกลิงก์แล้ว');
  }

  protected openLink(): void {
    void this.router.navigateByUrl(this.mailLink());
  }

  protected savePhoto(photoUrl: string): void {
    const row = this.row();
    if (!row) return;
    const error = this.store.upsertStaff({ ...row, photoUrl: photoUrl || undefined }, row.id);
    if (error) this.store.flashMessage(error);
  }
}
