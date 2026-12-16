import { AfterViewInit, Component, computed, ElementRef, OnDestroy, signal, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { DftButton } from '../../button/button';
import { InputField } from '../../input-field/input-field';
import { SideNav } from '../../menu-bar/side-nav';
import { DftModal } from '../../modal/modal';
import { Tabs } from '../../tabs/tabs';
import { TopHeader } from '../../top-header/top-header';
import {
  ariaSortState,
  DEFAULT_TABLE_PAGE_SIZE,
  nextSortState,
  sortRows,
  TABLE_PAGE_SIZE_OPTIONS,
  TableSortDir,
} from '../../shared/table-sort';

type GroupUser = {
  code: string;
  name: string;
  title: string;
  unit: string;
  lastSeen: string;
  active: boolean;
};

@Component({
  selector: 'app-admin-users-page',
  imports: [TopHeader, SideNav, DftButton, DftModal, InputField, Tabs],
  templateUrl: './admin-users-page.html',
  styleUrl: './admin-users-page.css',
})
export class AdminUsersPage implements AfterViewInit, OnDestroy {
  @ViewChild('groupTabsScroll') private groupTabsScroll?: ElementRef<HTMLElement>;

  protected readonly groupOpen = signal(false);
  protected readonly saveSuccess = signal(false);
  protected readonly deleteOpen = signal(false);
  protected readonly tabsScrollLeft = signal(false);
  protected readonly tabsScrollRight = signal(false);
  protected readonly groups = signal<string[]>([
    'Super Admin',
    'กลุ่ม บท.',
    'กลุ่มงานไต่สวน / นิติการ',
    'ผู้บริหาร / ผู้อำนวยการ',
  ]);
  protected readonly activeGroup = signal(1);
  protected readonly panelTab = signal(0);
  protected readonly panelLabels = ['ผู้ใช้งานในกลุ่ม', 'ตั้งค่ากลุ่มและสิทธิ์'];
  protected readonly query = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(DEFAULT_TABLE_PAGE_SIZE);
  protected readonly pageSizeOptions = [...TABLE_PAGE_SIZE_OPTIONS];
  protected readonly sortKey = signal('name');
  protected readonly sortDir = signal<TableSortDir>('asc');
  protected readonly usersTick = signal(0);
  protected readonly pickedMenus = signal<ReadonlySet<string>>(new Set());
  protected readonly permissionMenus = [
    {
      title: 'คำขอ',
      items: [
        'หน้าหลัก',
        'รายการยื่นคำขอ',
        'มอบหมายผู้กระทำการแทน',
        'รับ–ส่งข้อมูลอื่น ๆ',
        'ลงทะเบียนผู้มีส่วนได้ส่วนเสีย',
        'Case ID',
        'แบบสอบถาม',
        'ขอพบเจ้าหน้าที่',
        'ขอข้อมูลข่าวสาร',
        'คู่มือการใช้งาน',
      ],
    },
    {
      title: 'งาน',
      items: [
        'มอบหมายงาน',
        'ติดตามกระบวนงานยื่นคำขอ',
        'บันทึกรับเรื่อง',
        'รายงานผลหรือส่งต่อ',
        'รายงานผล',
        'ตรวจสอบการรายงานผล',
        'ผลการพิจารณา',
        'หนังสือที่ได้รับ',
        'หน้าแรก',
        'บันทึกข้อมูลลงรับ',
      ],
    },
    {
      title: 'กระบวนการไต่สวน',
      items: [
        'อนุมัติผู้กระทำการแทน',
        'อนุมัติผู้มีส่วนได้เสีย',
        'แจ้งผู้มีส่วนได้เสีย',
        'อนุมัติเอกสารฉบับเปิดเผย',
        'พื้นที่จัดการความลับ',
        'คำร้องขอพบเจ้าหน้าที่',
        'คำร้องขอข้อมูลข่าวสาร',
        'ตรวจสอบและอนุมัติ',
        'ตรวจและปรับแก้วาระ',
        'อนุมัติ hearing',
      ],
    },
    {
      title: 'บท. และตั้งค่าระบบ',
      items: [
        'แผนวาระ',
        'วาระที่ส่งเข้ามา',
        'เตรียมประชุม',
        'มติและรายงานการประชุม',
        'เบี้ยประชุมและเคลียร์เบรก',
        'ส่งราชกิจจานุเบกษา',
        'ตั้งค่าองค์กร ตำแหน่งและบทบาทในระบบ',
        'จัดการบุคลากร',
        'จัดการผู้ลงทะเบียน',
        'กลุ่มสิทธิ์เมนู',
        'แบบคำขอและมาตรการ',
        'ประเภทผู้มีส่วนได้เสีย',
        'สิทธิ์มอบอำนาจ',
        'คณะพิจารณาและที่นั่ง',
        'หน่วยงานภายนอก',
        'ตั้งค่าระบบ',
        'บันทึกการใช้งานระบบ',
        'พื้นที่จัดการความลับ',
        'แม่แบบการแจ้งเตือน',
        'Case ID',
        'แดชบอร์ดระบบ',
      ],
    },
  ] as const;
  protected groupName = '';

  private deleteCode = '';
  private groupScrollObserver?: ResizeObserver;
  private readonly usersByGroup: Record<string, GroupUser[]> = {
    'Super Admin': [
      {
        code: 'USR-ADM001',
        name: 'นางสาวอรุณี สุขสวัสดี',
        title: 'ผู้ดูแลระบบ',
        unit: 'ศก.',
        lastSeen: '01/10/2569 09:15:22',
        active: true,
      },
    ],
    'กลุ่ม บท.': [
      {
        code: 'USR-DFT012',
        name: 'นางสาวกานดา วิเศษพาณิชย์',
        title: 'นักวิชาการพาณิชย์ชำนาญการพิเศษ',
        unit: 'บท.',
        lastSeen: '28/09/2569 13:40:05',
        active: true,
      },
    ],
    'กลุ่มงานไต่สวน / นิติการ': [
      {
        code: 'USR-DFT021',
        name: 'นายธนพล แก้วกล้า',
        title: 'นิติกรชำนาญการ',
        unit: 'นิติการ',
        lastSeen: '27/09/2569 10:05:11',
        active: true,
      },
    ],
    'ผู้บริหาร / ผู้อำนวยการ': [
      {
        code: 'USR-DFT031',
        name: 'นางสาวเบญจมาภรณ์ พรมเพิ่ม',
        title: 'ผู้อำนวยการ',
        unit: 'คต.',
        lastSeen: '26/09/2569 16:20:44',
        active: true,
      },
    ],
  };

  protected readonly groupUsers = computed(() => {
    this.usersTick();
    const group = this.groups()[this.activeGroup()] ?? '';
    const q = this.query().trim().toLowerCase();
    const rows = this.usersByGroup[group] ?? [];
    const filtered = !q
      ? rows
      : rows.filter((row) => [row.code, row.name, row.title, row.unit].join(' ').toLowerCase().includes(q));
    return sortRows(filtered, this.sortKey(), this.sortDir(), {
      code: (row) => row.code,
      name: (row) => row.name,
      title: (row) => row.title,
      unit: (row) => row.unit,
      lastSeen: (row) => row.lastSeen,
    });
  });

  protected readonly pageRows = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.groupUsers().slice(start, start + this.pageSize());
  });

  protected readonly pages = computed(() => {
    const total = Math.max(1, Math.ceil(this.groupUsers().length / this.pageSize()));
    return Array.from({ length: total }, (_, i) => i + 1);
  });

  protected setPageSize(value: string): void {
    this.pageSize.set(Number(value) || DEFAULT_TABLE_PAGE_SIZE);
    this.page.set(1);
  }

  protected toggleSort(key: string): void {
    const next = nextSortState(this.sortKey(), this.sortDir(), key);
    this.sortKey.set(next.key);
    this.sortDir.set(next.dir);
    this.page.set(1);
  }

  protected ariaSort(key: string): 'none' | 'ascending' | 'descending' {
    return ariaSortState(this.sortKey(), this.sortDir(), key);
  }

  protected sortClass(key: string): string {
    if (this.sortKey() !== key) return 'th-sort';
    return this.sortDir() === 'asc' ? 'th-sort th-sort--asc' : 'th-sort th-sort--desc';
  }

  protected rowIndex(i: number): number {
    return (this.page() - 1) * this.pageSize() + i + 1;
  }

  constructor(private readonly router: Router) {}

  ngAfterViewInit(): void {
    this.syncGroupScroll();
    const el = this.groupTabsScroll?.nativeElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    this.groupScrollObserver = new ResizeObserver(() => this.syncGroupScroll());
    this.groupScrollObserver.observe(el);
  }

  ngOnDestroy(): void {
    this.groupScrollObserver?.disconnect();
  }

  protected syncGroupScroll(): void {
    const el = this.groupTabsScroll?.nativeElement;
    if (!el) {
      this.tabsScrollLeft.set(false);
      this.tabsScrollRight.set(false);
      return;
    }
    this.tabsScrollLeft.set(el.scrollLeft > 1);
    this.tabsScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }

  protected scrollGroups(direction: -1 | 1): void {
    const el = this.groupTabsScroll?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(160, el.clientWidth * 0.6), behavior: 'smooth' });
    window.setTimeout(() => this.syncGroupScroll(), 220);
  }

  protected openGroup(): void {
    this.groupName = '';
    this.groupOpen.set(true);
  }

  protected onGroupModal(action: string): void {
    if (action === 'บันทึก') {
      const name = this.groupName.trim();
      if (!name) return;
      const next = [...this.groups(), name];
      this.groups.set(next);
      this.activeGroup.set(next.length - 1);
      this.panelTab.set(0);
      this.groupOpen.set(false);
      this.groupName = '';
      this.saveSuccess.set(true);
      queueMicrotask(() => this.syncGroupScroll());
      return;
    }
    this.groupOpen.set(false);
    this.groupName = '';
  }

  protected setActiveGroup(index: number): void {
    this.activeGroup.set(index);
    this.panelTab.set(0);
    this.query.set('');
    this.page.set(1);
  }

  protected setPanelTab(index: number): void {
    this.panelTab.set(index);
  }

  protected menuOn(block: number, item: string): boolean {
    return this.pickedMenus().has(`${block}:${item}`);
  }

  protected toggleMenu(block: number, item: string): void {
    const key = `${block}:${item}`;
    const next = new Set(this.pickedMenus());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.pickedMenus.set(next);
  }

  protected saveGroupSettings(): void {
    this.saveSuccess.set(true);
  }

  protected setQuery(value: string): void {
    this.query.set(value);
    this.page.set(1);
  }

  protected setPage(value: number): void {
    this.page.set(value);
  }

  protected toggleUser(code: string): void {
    const group = this.groups()[this.activeGroup()] ?? '';
    const rows = this.usersByGroup[group];
    if (!rows) return;
    const row = rows.find((item) => item.code === code);
    if (!row) return;
    row.active = !row.active;
    this.usersTick.update((n) => n + 1);
  }

  protected openAddUser(): void {
    sessionStorage.removeItem('dft-admin-edit-user');
    void this.router.navigateByUrl('/admin/users/new');
  }

  protected editUser(code: string): void {
    const group = this.groups()[this.activeGroup()] ?? '';
    const row = this.usersByGroup[group]?.find((item) => item.code === code);
    if (!row) return;
    sessionStorage.setItem(
      'dft-admin-edit-user',
      JSON.stringify({
        code: row.code,
        name: row.name,
        title: row.title,
        unit: row.unit,
        group,
      }),
    );
    void this.router.navigate(['/admin/users/new'], { queryParams: { code: row.code } });
  }

  protected askDeleteUser(code: string): void {
    this.deleteCode = code;
    this.deleteOpen.set(true);
  }

  protected onDeleteModal(action: string): void {
    if (action === 'ลบข้อมูล') {
      const group = this.groups()[this.activeGroup()] ?? '';
      const rows = this.usersByGroup[group];
      if (rows) {
        this.usersByGroup[group] = rows.filter((item) => item.code !== this.deleteCode);
        this.usersTick.update((n) => n + 1);
      }
    }
    this.deleteCode = '';
    this.deleteOpen.set(false);
  }
}
