import { Component, DestroyRef, ElementRef, HostListener, Input, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Accounts, roleHome } from '../accounts';
import { DftButton } from '../button/button';
import { Dropdown } from '../dropdown/dropdown';
import { Locale } from '../locale/locale';
import { StatusTag, StatusTone } from '../status-tag/status-tag';
import { SidebarState } from '../menu-bar/side-nav';
import { WorkspaceState } from '../workspace/workspace-state';

type Alert = { id: string; title: string; detail: string; tag: string; tone: StatusTone; act: string; path: string; query?: Record<string, string> };

/** แจ้งเตือนที่กดทำต่อได้ทันที (Actionable Alert) แยกตามบทบาท ลิงก์ไปหน้าที่มีอยู่จริง */
function alertsFor(role: string): Alert[] {
  if (role === 'director') {
    return [
      { id: 'd-assign', title: 'คำขอรอมอบหมายงาน', detail: 'AC1001 คำขอหลบเลี่ยงมาตรการ รอผู้อำนวยการเลือกกลุ่มงาน', tag: 'รอมอบหมาย', tone: 'warning', act: 'มอบหมายงาน', path: '/director' },
      { id: 'd-proxy', title: 'ผู้กระทำการแทนรอการอนุมัติ', detail: 'มีคำขอเป็นผู้กระทำการแทนรออนุมัติ 1 รายการ', tag: 'รออนุมัติ', tone: 'warning', act: 'อนุมัติ', path: '/director', query: { queue: 'proxy' } },
    ];
  }
  if (role === 'head') {
    return [
      { id: 'h-public', title: 'เอกสารฉบับเปิดเผยรออนุมัติ', detail: 'AD1046 ดัชนีปริมาณขายในประเทศ 4 บริษัท รอหัวหน้ากลุ่มอนุมัติ', tag: 'รออนุมัติ', tone: 'warning', act: 'ตรวจและอนุมัติ', path: '/confidential' },
      { id: 'h-task', title: 'งานรอรับหรือส่งต่อ', detail: 'มีงานที่ผู้อำนวยการมอบหมายรอรับ', tag: 'รอรับงาน', tone: 'info', act: 'เปิดงาน', path: '/head' },
    ];
  }
  if (role === 'officer' || role === 'staff') {
    return [
      { id: 'o-conf', title: 'ฉบับเปิดเผยรอตรวจทาน', detail: 'AD1046 รวมคำตอบ 4 บริษัท แปลงเป็นดัชนีแล้ว รอเจ้าหน้าที่ตรวจก่อนบันทึก', tag: 'รอตรวจทาน', tone: 'warning', act: 'ตรวจทาน', path: '/confidential' },
      { id: 'o-task', title: 'งานที่ได้รับมอบหมาย', detail: 'มีงานรอรับหรือรอส่งผลตามกำหนด', tag: 'มีงานค้าง', tone: 'info', act: 'เปิดงาน', path: '/officer' },
    ];
  }
  if (role === 'corporate' || role === 'individual' || role === 'association') {
    return [
      { id: 'a-qn', title: 'แบบสอบถามรอตอบ', detail: 'R6205 เปิดทบทวนแล้วและส่งแบบสอบถามถึงท่าน', tag: 'รอตอบ', tone: 'warning', act: 'ตอบแบบสอบถาม', path: '/requests/questionnaire' },
      { id: 'a-result', title: 'มีผลการพิจารณาใหม่', detail: 'R6213 ประกาศผลการทบทวนมาตรการแล้ว', tag: 'ประกาศผลแล้ว', tone: 'success', act: 'ดูรายละเอียด', path: '/requests/AD1022' },
    ];
  }
  return [];
}

@Component({
  selector: 'app-top-header',
  imports: [Dropdown, RouterLink, DftButton, StatusTag],
  templateUrl: './top-header.html',
  styleUrl: './top-header.css',
  host: {
    class: 'top-header--sticky',
    '[class.top-header--away]': 'away',
    '[class.top-header--hide-scroll]': 'hideOnScroll',
  },
})
export class TopHeader implements OnInit {
  @Input() name = '';
  @Input() account = true;
  @Input() set hideOnScroll(value: boolean) {
    this._hideOnScroll = !!value;
    if (!this._hideOnScroll) this.away = false;
    this.syncChrome();
  }
  get hideOnScroll(): boolean {
    return this._hideOnScroll;
  }

  protected menuOpen = false;
  protected alertOpen = false;
  private readonly done = new Set<string>();
  protected away = false;
  private _hideOnScroll = false;
  private lastY = 0;
  private locked = false;
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly host: ElementRef<HTMLElement>,
    private readonly router: Router,
    private readonly accounts: Accounts,
    protected readonly locale: Locale,
    protected readonly sidebar: SidebarState,
    protected readonly workspace: WorkspaceState,
  ) {
    this.destroyRef.onDestroy(() => this.clearChrome());
  }

  ngOnInit(): void {
    this.lastY = window.scrollY || document.documentElement.scrollTop || 0;
    this.syncChrome();
  }

  protected get homePath(): string {
    const role = this.accounts.role;
    return role ? roleHome[role] : this.account ? '/home' : '/login';
  }

  protected get adminHeader(): boolean {
    return this.accounts.role === 'admin';
  }

  protected accountPerson(): string {
    return this.name || this.accounts.displayName;
  }

  protected accountRoleLine(): string {
    const title = this.accounts.roleName;
    return title === 'แอดมิน' ? 'ผู้ดูแลระบบ (แอดมิน)' : `${title} (แอดมิน)`;
  }

  protected accountName(): string {
    const name = this.name || this.accounts.displayName;
    const role = this.accounts.roleName;
    if (!role || name === role) return name;
    return `${name} (${role})`;
  }

  protected showMenu(): boolean {
    return this.account && this.sidebar.mounted() && this.sidebar.narrow();
  }

  protected toggleDrawer(): void {
    const next = !this.sidebar.drawer();
    this.sidebar.drawer.set(next);
    if (next) queueMicrotask(() => document.getElementById('sidebar-collapse')?.focus());
  }

  protected toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
    if (this.menuOpen) this.alertOpen = false;
  }

  protected get alerts(): Alert[] {
    return alertsFor(this.accounts.role).filter((item) => !this.done.has(item.id));
  }

  protected toggleAlerts(): void {
    this.alertOpen = !this.alertOpen;
    if (this.alertOpen) this.menuOpen = false;
  }

  protected act(item: Alert): void {
    this.done.add(item.id);
    this.alertOpen = false;
    void this.router.navigate([item.path], item.query ? { queryParams: item.query } : {});
  }

  protected dismiss(item: Alert): void {
    this.done.add(item.id);
  }

  protected pick(label: string): void {
    this.menuOpen = false;
    if (label === 'ข้อมูลโปรไฟล์') {
      void this.router.navigate(['/profile'], {
        queryParams: { preview: '1' },
        state: { profileReturnTo: this.router.url },
      });
      return;
    }
    if (label === 'เปลี่ยนรหัสผ่าน') {
      void this.router.navigate(['/profile'], { queryParams: { password: '1' } });
      return;
    }
    if (label === 'ออกจากระบบ') {
      this.accounts.signOut();
      void this.router.navigateByUrl('/login');
    }
  }

  @HostListener('document:click', ['$event'])
  protected closeMenu(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.menuOpen = false;
      this.alertOpen = false;
    }
  }

  @HostListener('window:scroll')
  protected onWindowScroll(): void {
    if (!this.hideOnScroll || this.locked) return;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (y <= 8) {
      this.setAway(false);
    } else if (y > this.lastY + 12) {
      this.setAway(true);
    } else if (y < this.lastY - 12) {
      this.setAway(false);
    }
    this.lastY = y;
  }

  private setAway(next: boolean): void {
    if (this.away === next) return;
    this.away = next;
    if (next) this.menuOpen = false;
    this.syncChrome();
    // กันกระตุกจาก transition ของ sticky siblings
    this.locked = true;
    requestAnimationFrame(() => {
      this.lastY = window.scrollY || document.documentElement.scrollTop || 0;
      this.locked = false;
    });
  }

  private syncChrome(): void {
    document.body.classList.add('top-header-sticky');
    document.body.classList.remove('top-header-fixed');
    document.body.classList.toggle('top-header-away', this.hideOnScroll && this.away);
    document.body.style.setProperty(
      '--top-header-offset',
      this.hideOnScroll && this.away ? '0px' : '65px',
    );
  }

  private clearChrome(): void {
    this.away = false;
    document.body.classList.remove('top-header-sticky', 'top-header-fixed', 'top-header-away');
    document.body.style.removeProperty('--top-header-offset');
  }
}
