import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { Accounts } from '../../accounts';
import { DftButton } from '../../button/button';
import { ProfileDraftStore, type ProfileDraft } from './profile-draft-store';

type DocItem = { key: string; label: string; file: string };

@Component({
  selector: 'app-profile-preview-modal',
  imports: [DftButton],
  templateUrl: './profile-preview-modal.html',
  styleUrl: './profile-preview-modal.css',
})
export class ProfilePreviewModal implements OnChanges {
  private readonly accounts = inject(Accounts);
  private readonly drafts = inject(ProfileDraftStore);

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  protected draft: ProfileDraft = this.drafts.ensure(this.accounts);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open) {
      this.draft = this.drafts.ensure(this.accounts);
    }
  }

  protected get username(): string {
    return this.accounts.username || this.draft.cardNo;
  }

  protected get identity() {
    return this.accounts.identityOf();
  }

  protected get verifyBadgeLabel(): string {
    const { status, path, note } = this.identity;
    if (status !== 'verified') return 'ยังไม่ยืนยันตัวตน';
    if (this.verifyBadgeThaiId) return 'ยืนยันตัวตนผ่าน ThaiID แล้ว';
    const channel = (note || '').toLowerCase();
    if (/\bsso\b/.test(channel) || path !== 'thaiid') return 'ยืนยันตัวตนผ่าน SSO แล้ว';
    return 'ยืนยันตัวตนผ่าน ThaiID แล้ว';
  }

  protected get verifyBadgeThaiId(): boolean {
    if (this.identity.status !== 'verified') return false;
    const channel = (this.identity.note || '').toLowerCase();
    return (
      this.identity.path === 'thaiid' ||
      channel.includes('thaiid') ||
      channel.includes('thaid')
    );
  }

  protected get verifyChannelLabel(): string {
    if (this.verifyBadgeThaiId) return 'ThaiID';
    const note = (this.identity.note || '').toLowerCase();
    if (/\bsso\b/.test(note)) return 'SSO';
    if (this.identity.path === 'foreign') return 'แนบเอกสารยืนยันตัวตน';
    return this.identity.path === 'thaiid' ? 'ThaiID' : 'SSO';
  }

  protected get registrantLabel(): string {
    if (this.draft.registrantType === 'corporate') return 'นิติบุคคล';
    if (this.draft.registrantType === 'association') return 'สมาคมการค้า';
    return 'บุคคลธรรมดา';
  }

  protected get proxyLabel(): string {
    return this.draft.proxy === 'yes' ? 'มีผู้รับมอบอำนาจ' : 'ไม่มีผู้รับมอบอำนาจ';
  }

  protected get fullNameTh(): string {
    const d = this.draft;
    return [d.prefix, d.nameTh, d.middleTh, d.surnameTh].filter(Boolean).join(' ');
  }

  protected get fullNameEn(): string {
    const d = this.draft;
    return [d.prefixEn, d.nameEn, d.middleEn, d.surnameEn].filter(Boolean).join(' ');
  }

  protected get cardNoLabel(): string {
    return this.draft.identityDocType === 'หนังสือเดินทาง' ? 'เลขหนังสือเดินทาง' : 'เลขประจำตัวประชาชน';
  }

  protected get docs(): DocItem[] {
    const d = this.draft;
    const items: DocItem[] = [];
    if (d.proxy === 'yes') {
      if (d.proxyDoc.trim()) items.push({ key: 'proxyDoc', label: 'หนังสือมอบอำนาจ', file: d.proxyDoc });
      if (d.proxySign.trim()) items.push({ key: 'proxySign', label: 'ลายเซ็นผู้รับมอบอำนาจ', file: d.proxySign });
    }
    if (d.registrantType === 'corporate') {
      if (d.cert.trim()) items.push({ key: 'cert', label: 'หนังสือรับรองนิติบุคคล', file: d.cert });
      if (d.consent.trim()) items.push({ key: 'consent', label: 'หนังสือยินยอมให้ใช้ข้อมูล', file: d.consent });
    } else if (d.registrantType === 'association') {
      if (d.cert.trim()) items.push({ key: 'cert', label: 'หนังสือรับรองสมาคมการค้า', file: d.cert });
      if (d.signature.trim()) items.push({ key: 'signature', label: 'ลายเซ็น', file: d.signature });
      if (d.consent.trim()) items.push({ key: 'consent', label: 'หนังสือยินยอมให้ใช้ข้อมูล', file: d.consent });
    } else {
      if (d.consent.trim()) items.push({ key: 'consent', label: 'หนังสือยินยอมให้ใช้ข้อมูล', file: d.consent });
      if (d.identityDoc.trim()) {
        items.push({
          key: 'identityDoc',
          label:
            d.identityDocType === 'หนังสือเดินทาง'
              ? 'สำเนาหนังสือเดินทาง'
              : 'สำเนาบัตรประจำตัวประชาชน',
          file: d.identityDoc,
        });
      }
    }
    return items;
  }

  protected dash(value: string): string {
    const text = value.trim();
    return text || '—';
  }

  protected close(): void {
    this.closed.emit();
  }

  protected edit(): void {
    this.closed.emit();
  }

  protected previewDoc(file: string): void {
    const url = this.stubUrl(file);
    window.open(url, '_blank', 'noopener');
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  protected downloadDoc(file: string): void {
    const url = this.stubUrl(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }

  private stubUrl(file: string): string {
    const blob = new Blob([`เอกสารประกอบ: ${file}\n`], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  }
}
