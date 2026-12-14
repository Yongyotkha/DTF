import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Accounts } from '../../accounts';
import { DftButton } from '../../button/button';
import { PrefixField } from '../../fields/prefix-field';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { StatusTag, StatusTone } from '../../status-tag/status-tag';
import { TopHeader } from '../../top-header/top-header';
import {
  channelLabel,
  IdentityStatus,
  identityStatusLabel,
  kindLabel,
  Registrant,
  RegistrantDoc,
  Registrants,
  signupLabel,
  VerifyChannel,
} from './registrants';

type ConfirmKind = 'identity' | '';

const identityStatusByLabel: Record<string, IdentityStatus> = {
  ยังไม่ยืนยัน: 'none',
  ยืนยันแล้ว: 'admin_verified',
};

@Component({
  selector: 'app-admin-registrant-detail-page',
  imports: [TopHeader, SideNav, DftButton, DftModal, InputField, PrefixField, StatusTag],
  templateUrl: './admin-registrant-detail-page.html',
  styleUrl: './admin-registrant-detail-page.css',
})
export class AdminRegistrantDetailPage implements OnInit {
  private readonly store = inject(Registrants);
  private readonly accounts = inject(Accounts);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly kindLabel = kindLabel;
  protected readonly identityStatusLabel = identityStatusLabel;
  protected readonly channelLabel = channelLabel;
  protected readonly signupLabel = signupLabel;
  protected readonly tabItems = [
    { label: 'ข้อมูลผู้ลงทะเบียน', icon: 'user' },
    { label: 'เอกสารแนบ', icon: 'file' },
    { label: 'การยืนยันตัวตน', icon: 'shield' },
    { label: 'ประวัติการดำเนินการ', icon: 'history' },
  ] as const;
  protected readonly identityOptions = ['ยังไม่ยืนยัน', 'ยืนยันแล้ว'];

  protected readonly tick = signal(0);
  protected readonly tab = signal(0);
  protected readonly confirmKind = signal<ConfirmKind>('');
  protected readonly confirmNote = signal('');
  protected readonly pendingIdentityLabel = signal('ยืนยันแล้ว');
  protected readonly successOpen = signal(false);
  protected readonly deniedOpen = signal(false);

  private id = '';

  protected readonly detail = computed(() => {
    this.tick();
    return this.id ? this.store.byId(this.id) : null;
  });

  protected readonly docGroups = computed(() => {
    const row = this.detail();
    if (!row) return [] as { category: string; docs: RegistrantDoc[] }[];
    const map = new Map<string, RegistrantDoc[]>();
    for (const doc of row.docs) {
      const list = map.get(doc.category) ?? [];
      list.push(doc);
      map.set(doc.category, list);
    }
    return [...map.entries()].map(([category, docs]) => ({ category, docs }));
  });

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    if (!this.id || !this.store.byId(this.id)) {
      void this.router.navigateByUrl('/admin/registrants');
    }
  }

  protected setTab(index: number): void {
    this.tab.set(index);
  }

  protected goBack(): void {
    void this.router.navigateByUrl('/admin/registrants');
  }

  protected askIdentity(row: Registrant): void {
    if (!this.canManage()) {
      this.deniedOpen.set(true);
      return;
    }
    this.confirmKind.set('identity');
    this.pendingIdentityLabel.set(identityStatusLabel[row.identityStatus]);
    this.confirmNote.set('');
  }

  protected onConfirm(action: string): void {
    if (action === 'ยกเลิก' || action === 'ปิด') {
      this.confirmKind.set('');
      return;
    }
    if (!this.canManage()) {
      this.deniedOpen.set(true);
      this.confirmKind.set('');
      return;
    }
    const actor = this.accounts.personName || this.accounts.roleName || 'Admin';
    const note = this.confirmNote();
    const status = identityStatusByLabel[this.pendingIdentityLabel()] ?? 'admin_verified';
    const ok = this.store.setIdentityStatus(this.id, status, actor, note);
    this.confirmKind.set('');
    if (ok) {
      this.tick.update((n) => n + 1);
      this.successOpen.set(true);
    }
  }

  protected viewDoc(doc: RegistrantDoc): void {
    window.open(doc.href, '_blank', 'noopener');
  }

  protected downloadDoc(doc: RegistrantDoc): void {
    const link = document.createElement('a');
    link.href = doc.href;
    link.download = doc.name;
    link.rel = 'noopener';
    link.click();
  }

  protected ssoDetail(row: Registrant): string {
    if (row.ssoProvider) return `เชื่อมต่อผ่าน ${row.ssoProvider}`;
    if (row.signupChannel === 'sso') return 'เชื่อมต่อผ่านระบบยืนยันตัวตนกลางภาครัฐ (SSO)';
    return '—';
  }

  protected emailTone(verified: boolean): StatusTone {
    return verified ? 'success' : 'warning';
  }

  protected identityTone(status: Registrant['identityStatus']): StatusTone {
    if (status === 'verified' || status === 'admin_verified') return 'success';
    return 'neutral';
  }

  protected activeTone(active: boolean): StatusTone {
    return active ? 'success' : 'danger';
  }

  protected channelTone(channel: VerifyChannel): StatusTone {
    if (channel === 'sso' || channel === 'thaiid') return 'info';
    if (channel === 'admin_verify') return 'warning';
    if (channel === 'email_otp') return 'success';
    return 'neutral';
  }

  protected confirmHeading(): string {
    return 'ปรับสถานะยืนยันตัวตน';
  }

  protected confirmDetail(): string {
    return 'เลือกสถานะยืนยันตัวตนที่ต้องการ ระบบจะบันทึกผู้ดำเนินการและหมายเหตุใน Audit Log';
  }

  private canManage(): boolean {
    return this.accounts.role === 'admin';
  }
}
