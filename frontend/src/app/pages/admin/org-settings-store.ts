import { Injectable, computed, signal } from '@angular/core';
import { auditAction } from '../../audit/audit-log';
import { logIntegration } from '../../audit/integration-log';
import {
  BodyType,
  DemoAccount,
  ExternalParty,
  FormMeasureMap,
  InterestPurpose,
  MeasureReviewType,
  MeasureStepDuration,
  Ministry,
  OrgUnit,
  PartyType,
  Position,
  ProxyPower,
  SeatTemplate,
  StaffSeed,
  SystemRole,
  TechSector,
  TradeMeasure,
  seedBodyTypes,
  seedDemoAccounts,
  seedExternalParties,
  seedFormMaps,
  seedInterestPurposes,
  seedMeasureReviewTypes,
  seedMeasureStepDurations,
  seedMinistries,
  seedOrgUnits,
  seedPartyTypes,
  seedPositions,
  seedProxyPowers,
  seedSeats,
  seedStaff,
  seedSystemRoles,
  seedTechSectors,
  seedTradeMeasures,
  isSystemLocked,
  SystemLockKind,
} from './org-settings-seed';

export type OrgSettingsState = {
  ministries: Ministry[];
  orgUnits: OrgUnit[];
  systemRoles: SystemRole[];
  positions: Position[];
  staff: StaffSeed[];
  bodyTypes: BodyType[];
  techSectors: TechSector[];
  seats: SeatTemplate[];
  proxyPowers: ProxyPower[];
  partyTypes: PartyType[];
  interestPurposes: InterestPurpose[];
  externalParties: ExternalParty[];
  formMaps: FormMeasureMap[];
  tradeMeasures: TradeMeasure[];
  stepDurations: MeasureStepDuration[];
  reviewTypes: MeasureReviewType[];
  demoAccounts: DemoAccount[];
  /** ติดตามเวอร์ชัน seed ระยะเวลา — bump เมื่อบังคับแทนที่ชุดเก่า */
  stepDurationSeedVersion?: string;
  /** ติดตามเวอร์ชัน seed ชนิดทบทวน / เงื่อนไข */
  reviewSeedVersion?: string;
};

/**
 * bump เมื่อ seed โครงสร้างเปลี่ยน เพื่อให้โหลดชุดใหม่แทน cache เก่า
 * v11 = เพิ่มชนิดทบทวน + เงื่อนไขต่อมาตรการ
 */
const storageKey = 'dft-org-settings-v11';
const stepDurationSeedVersion = 'step-durations-per-measure-v2';
const reviewSeedVersion = 'review-types-conditions-v1';

function cloneSeed(): OrgSettingsState {
  return {
    ministries: structuredClone(seedMinistries),
    orgUnits: structuredClone(seedOrgUnits),
    systemRoles: structuredClone(seedSystemRoles),
    positions: structuredClone(seedPositions),
    staff: structuredClone(seedStaff),
    bodyTypes: structuredClone(seedBodyTypes),
    techSectors: structuredClone(seedTechSectors),
    seats: structuredClone(seedSeats),
    proxyPowers: structuredClone(seedProxyPowers),
    partyTypes: structuredClone(seedPartyTypes),
    interestPurposes: structuredClone(seedInterestPurposes),
    externalParties: structuredClone(seedExternalParties),
    formMaps: structuredClone(seedFormMaps),
    tradeMeasures: structuredClone(seedTradeMeasures),
    stepDurations: structuredClone(seedMeasureStepDurations),
    reviewTypes: structuredClone(seedMeasureReviewTypes),
    demoAccounts: structuredClone(seedDemoAccounts),
    stepDurationSeedVersion,
    reviewSeedVersion,
  };
}

function readStored(): OrgSettingsState | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OrgSettingsState;
    if (!parsed?.ministries?.length || !parsed?.orgUnits?.length) return null;
    if (!parsed.tradeMeasures?.length) parsed.tradeMeasures = structuredClone(seedTradeMeasures);
    if (parsed.stepDurationSeedVersion !== stepDurationSeedVersion) {
      parsed.stepDurations = structuredClone(seedMeasureStepDurations);
      parsed.stepDurationSeedVersion = stepDurationSeedVersion;
    }
    if (parsed.reviewSeedVersion !== reviewSeedVersion || !parsed.reviewTypes?.length) {
      parsed.reviewTypes = structuredClone(seedMeasureReviewTypes);
      parsed.reviewSeedVersion = reviewSeedVersion;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(parsed));
    } catch {
      /* private browsing */
    }
    return parsed;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class OrgSettingsStore {
  private readonly state = signal<OrgSettingsState>(readStored() ?? cloneSeed());
  private readonly notice = signal('');

  readonly ministries = computed(() => this.state().ministries);
  readonly orgUnits = computed(() => this.state().orgUnits);
  readonly systemRoles = computed(() => this.state().systemRoles);
  readonly positions = computed(() => this.state().positions);
  readonly staff = computed(() => this.state().staff);
  readonly bodyTypes = computed(() => this.state().bodyTypes);
  readonly techSectors = computed(() => this.state().techSectors);
  readonly seats = computed(() => this.state().seats);
  readonly proxyPowers = computed(() => this.state().proxyPowers);
  readonly partyTypes = computed(() => this.state().partyTypes);
  readonly interestPurposes = computed(() => this.state().interestPurposes);
  readonly externalParties = computed(() => this.state().externalParties);
  readonly formMaps = computed(() => this.state().formMaps);
  readonly tradeMeasures = computed(() => this.state().tradeMeasures);
  readonly stepDurations = computed(() => this.state().stepDurations);
  readonly reviewTypes = computed(() => this.state().reviewTypes);
  readonly demoAccounts = computed(() => this.state().demoAccounts);
  readonly flash = computed(() => this.notice());

  readonly counts = computed(() => {
    const s = this.state();
    return {
      ministries: s.ministries.length,
      orgUnits: s.orgUnits.length,
      workGroups: s.orgUnits.filter((u) => u.type === 'work_group').length,
      positions: s.positions.length,
      staff: s.staff.length,
      roles: s.systemRoles.length,
      bodies: s.bodyTypes.length,
      seats: s.seats.length,
      partyTypes: s.partyTypes.length,
      proxyPowers: s.proxyPowers.length,
      external: s.externalParties.length,
      forms: s.formMaps.length,
      measures: s.tradeMeasures.length,
      stepDurations: s.stepDurations.length,
      reviewTypes: s.reviewTypes.length,
      demos: s.demoAccounts.length,
    };
  });

  private persist(next: OrgSettingsState, message: string): void {
    this.state.set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* private browsing */
    }
    this.notice.set(message);
    window.setTimeout(() => {
      if (this.notice() === message) this.notice.set('');
    }, 2400);
    auditAction({
      category: 'admin',
      action: message,
      detail: 'บันทึกการตั้งค่าองค์กร / บุคลากร / บทบาท',
    });
  }

  resetToSeed(): void {
    this.persist(cloneSeed(), 'โหลดข้อมูลตั้งต้นครบแล้ว');
  }

  flashMessage(message: string): void {
    this.notice.set(message);
    window.setTimeout(() => {
      if (this.notice() === message) this.notice.set('');
    }, 2800);
  }

  toggleMinistry(code: string): void {
    const ministries = this.state().ministries.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), ministries }, `อัปเดตกระทรวง ${code}`);
  }

  toggleOrgUnit(code: string): void {
    const orgUnits = this.state().orgUnits.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), orgUnits }, `อัปเดตหน่วยงาน ${code}`);
  }

  toggleRole(code: string): void {
    const systemRoles = this.state().systemRoles.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), systemRoles }, `อัปเดตบทบาท ${code}`);
  }

  togglePosition(code: string): void {
    const positions = this.state().positions.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), positions }, `อัปเดตตำแหน่ง ${code}`);
  }

  toggleStaff(id: string): void {
    const staff = this.state().staff.map((row) => {
      if (row.id !== id) return row;
      const active = !row.active;
      const accountStatus: StaffSeed['accountStatus'] = !active
        ? 'suspended'
        : row.accountStatus === 'pending_activation'
          ? 'pending_activation'
          : 'active';
      return { ...row, active, accountStatus };
    });
    this.persist({ ...this.state(), staff }, 'อัปเดตบุคลากร');
  }

  staffById(id: string): StaffSeed | undefined {
    return this.state().staff.find((row) => row.id === id);
  }

  staffByUsername(username: string): StaffSeed | undefined {
    const key = username.trim();
    if (!key) return undefined;
    return this.state().staff.find((row) => row.username === key || row.nationalId === key);
  }

  staffByInviteToken(token: string): StaffSeed | undefined {
    const key = token.trim();
    if (!key) return undefined;
    return this.state().staff.find((row) => row.inviteToken === key);
  }

  staffByResetToken(token: string): StaffSeed | undefined {
    const key = token.trim();
    if (!key) return undefined;
    return this.state().staff.find((row) => row.resetToken === key);
  }

  private makeToken(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  /** ส่ง (จำลอง) อีเมลเปิดใช้งาน — คืนลิงก์สำหรับต้นแบบ */
  sendStaffActivation(id: string): { error?: string; link?: string; email?: string } {
    const row = this.staffById(id);
    if (!row) return { error: 'ไม่พบบุคลากร' };
    if (!row.email?.trim()) return { error: 'กรุณาระบุอีเมลก่อนส่งคำเชิญ' };
    if (!row.username?.trim()) return { error: 'กรุณาระบุชื่อผู้ใช้ก่อนส่งคำเชิญ' };
    const now = new Date().toISOString();
    const inviteToken = this.makeToken('inv');
    const staff = this.state().staff.map((item) =>
      item.id === id
        ? {
            ...item,
            accountStatus: 'pending_activation' as const,
            active: false,
            mustChangePassword: true,
            inviteToken,
            invitedAt: item.invitedAt || now,
            lastInviteMailAt: now,
            resetToken: undefined,
          }
        : item,
    );
    this.persist({ ...this.state(), staff }, `ส่งอีเมลเปิดใช้งานไปที่ ${row.email}`);
    const link = `/staff-password?mode=activate&token=${encodeURIComponent(inviteToken)}`;
    logIntegration({
      system: 'smtp',
      method: 'POST',
      endpoint: '/api/smtp/v1/send',
      summary: `ส่งอีเมลเปิดใช้งาน · ${row.email}`,
      request: {
        headers: { 'Content-Type': 'application/json' },
        body: { to: row.email, subject: 'เปิดใช้งานบัญชี DTF', template: 'staff-activate', link },
      },
      response: {
        body: { messageId: `<activate-${inviteToken.slice(-8)}@dft.go.th>`, accepted: [row.email] },
      },
      statusCode: 200,
      ok: true,
      durationMs: 240,
    });
    return { link, email: row.email };
  }

  /** ส่ง (จำลอง) ลิงก์รีเซ็ตรหัสผ่าน */
  sendStaffPasswordReset(id: string): { error?: string; link?: string; email?: string } {
    const row = this.staffById(id);
    if (!row) return { error: 'ไม่พบบุคลากร' };
    if (!row.email?.trim()) return { error: 'กรุณาระบุอีเมลก่อนรีเซ็ตรหัสผ่าน' };
    if (row.accountStatus === 'pending_activation') return { error: 'บัญชียังไม่เปิดใช้งาน — ส่งคำเชิญเปิดใช้งานแทน' };
    const now = new Date().toISOString();
    const resetToken = this.makeToken('rst');
    const staff = this.state().staff.map((item) =>
      item.id === id
        ? {
            ...item,
            mustChangePassword: true,
            resetToken,
            lastResetMailAt: now,
          }
        : item,
    );
    this.persist({ ...this.state(), staff }, `ส่งลิงก์รีเซ็ตรหัสผ่านไปที่ ${row.email}`);
    const link = `/staff-password?mode=reset&token=${encodeURIComponent(resetToken)}`;
    logIntegration({
      system: 'smtp',
      method: 'POST',
      endpoint: '/api/smtp/v1/send',
      summary: `ส่งอีเมลรีเซ็ตรหัสผ่าน · ${row.email}`,
      request: {
        headers: { 'Content-Type': 'application/json' },
        body: { to: row.email, subject: 'รีเซ็ตรหัสผ่าน DTF', template: 'staff-reset', link },
      },
      response: {
        body: { messageId: `<reset-${resetToken.slice(-8)}@dft.go.th>`, accepted: [row.email] },
      },
      statusCode: 200,
      ok: true,
      durationMs: 220,
    });
    return { link, email: row.email };
  }

  /** ตั้งรหัสผ่านจากลิงก์เปิดใช้งาน / รีเซ็ต */
  completeStaffPassword(input: {
    mode: 'activate' | 'reset';
    token: string;
    password: string;
  }): string | null {
    const password = input.password.trim();
    if (password.length < 8) return 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร';
    const row =
      input.mode === 'activate' ? this.staffByInviteToken(input.token) : this.staffByResetToken(input.token);
    if (!row) return 'ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว';
    const now = new Date().toISOString();
    const staff = this.state().staff.map((item) => {
      if (item.id !== row.id) return item;
      if (input.mode === 'activate') {
        return {
          ...item,
          active: true,
          accountStatus: 'active' as const,
          mustChangePassword: false,
          activatedAt: now,
          inviteToken: undefined,
          resetToken: undefined,
        };
      }
      return {
        ...item,
        mustChangePassword: false,
        resetToken: undefined,
      };
    });
    this.persist(
      { ...this.state(), staff },
      input.mode === 'activate' ? 'เปิดใช้งานบัญชีเรียบร้อยแล้ว' : 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว',
    );
    return null;
  }

  clearMustChangePassword(id: string): void {
    const staff = this.state().staff.map((row) =>
      row.id === id ? { ...row, mustChangePassword: false, resetToken: undefined } : row,
    );
    this.persist({ ...this.state(), staff }, 'อัปเดตรหัสผ่านแล้ว');
  }

  /** ออกโทเคนบังคับตั้งรหัสผ่านหลังล็อกอิน (ไม่ส่งเมล) */
  issueForcedPasswordToken(id: string): string | null {
    const row = this.staffById(id);
    if (!row?.mustChangePassword) return null;
    const resetToken = this.makeToken('rst');
    const next = {
      ...this.state(),
      staff: this.state().staff.map((item) => (item.id === id ? { ...item, resetToken } : item)),
    };
    this.state.set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* private browsing */
    }
    return `/staff-password?mode=reset&token=${encodeURIComponent(resetToken)}`;
  }

  toggleBody(code: string): void {
    const bodyTypes = this.state().bodyTypes.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), bodyTypes }, `อัปเดตคณะ ${code}`);
  }

  togglePartyType(code: string): void {
    const partyTypes = this.state().partyTypes.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), partyTypes }, `อัปเดตประเภท ${code}`);
  }

  togglePurpose(code: string): void {
    const interestPurposes = this.state().interestPurposes.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), interestPurposes }, `อัปเดตจุดประสงค์ ${code}`);
  }

  toggleProxy(code: string): void {
    const proxyPowers = this.state().proxyPowers.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), proxyPowers }, `อัปเดตสิทธิ์มอบอำนาจ ${code}`);
  }

  toggleExternal(code: string): void {
    const externalParties = this.state().externalParties.map((row) => (row.code === code ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), externalParties }, `อัปเดตหน่วยงานภายนอก ${code}`);
  }

  toggleForm(formCode: string): void {
    const formMaps = this.state().formMaps.map((row) => (row.formCode === formCode ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), formMaps }, `อัปเดตแบบ ${formCode}`);
  }

  toggleDemo(username: string): void {
    const demoAccounts = this.state().demoAccounts.map((row) => (row.username === username ? { ...row, active: !row.active } : row));
    this.persist({ ...this.state(), demoAccounts }, 'อัปเดตบัญชี');
  }

  upsertMinistry(row: Ministry, previousCode?: string): string | null {
    const code = row.code.trim().toUpperCase();
    if (!code || !row.nameTh.trim()) return 'กรุณากรอกรหัสและชื่อกระทรวง';
    const list = this.state().ministries.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสกระทรวงซ้ำ';
    this.persist({ ...this.state(), ministries: [...list, { ...row, code, nameTh: row.nameTh.trim() }].sort((a, b) => a.code.localeCompare(b.code)) }, previousCode ? 'แก้ไขกระทรวงแล้ว' : 'เพิ่มกระทรวงแล้ว');
    return null;
  }

  isSystemRow(kind: SystemLockKind, key: string, sort = 0): boolean {
    return isSystemLocked(kind, key, sort);
  }

  private guardSystem(kind: SystemLockKind, key: string, sort = 0): string | null {
    if (this.isSystemRow(kind, key, sort)) return 'รายการนี้จำเป็นต่อระบบ ลบไม่ได้';
    return null;
  }

  removeMinistry(code: string): string | null {
    const locked = this.guardSystem('ministry', code);
    if (locked) return locked;
    if (this.state().orgUnits.some((u) => u.ministryCode === code)) return 'ยังมีหน่วยงานภายใต้กระทรวงนี้ ลบไม่ได้';
    this.persist({ ...this.state(), ministries: this.state().ministries.filter((row) => row.code !== code) }, 'ลบกระทรวงแล้ว');
    return null;
  }

  upsertOrgUnit(row: OrgUnit, previousCode?: string): string | null {
    const code = row.code.trim().toUpperCase();
    if (!code || !row.nameTh.trim() || !row.ministryCode) return 'กรุณากรอกรหัส ชื่อ และกระทรวง';
    const list = this.state().orgUnits.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสหน่วยงานซ้ำ';
    this.persist(
      {
        ...this.state(),
        orgUnits: [...list, { ...row, code, nameTh: row.nameTh.trim(), parentCode: row.parentCode || null, measureScope: row.measureScope ?? [], alias: row.alias?.trim() || undefined }],
      },
      previousCode ? 'แก้ไขหน่วยงานแล้ว' : 'เพิ่มหน่วยงานแล้ว',
    );
    return null;
  }

  removeOrgUnit(code: string): string | null {
    const unit = this.state().orgUnits.find((row) => row.code === code);
    const locked = this.guardSystem(unit?.type === 'work_group' ? 'work' : 'org', code);
    if (locked) return locked;
    if (this.state().orgUnits.some((u) => u.parentCode === code)) return 'ยังมีหน่วยงานลูกภายใต้รหัสนี้ ลบไม่ได้';
    if (this.state().staff.some((s) => s.orgCode === code || s.workGroupCode === code)) return 'ยังมีบุคลากรผูกกับหน่วยงานนี้ ลบไม่ได้';
    this.persist({ ...this.state(), orgUnits: this.state().orgUnits.filter((row) => row.code !== code) }, 'ลบหน่วยงานแล้ว');
    return null;
  }

  upsertPosition(row: Position, previousCode?: string): string | null {
    const code = row.code.trim().toUpperCase();
    if (!code || !row.titleTh.trim()) return 'กรุณากรอกรหัสและชื่อตำแหน่ง';
    const list = this.state().positions.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสตำแหน่งซ้ำ';
    this.persist({ ...this.state(), positions: [...list, { ...row, code, titleTh: row.titleTh.trim() }] }, previousCode ? 'แก้ไขตำแหน่งแล้ว' : 'เพิ่มตำแหน่งแล้ว');
    return null;
  }

  removePosition(code: string): string | null {
    const locked = this.guardSystem('position', code);
    if (locked) return locked;
    this.persist({ ...this.state(), positions: this.state().positions.filter((row) => row.code !== code) }, 'ลบตำแหน่งแล้ว');
    return null;
  }

  upsertStaff(row: StaffSeed, previousId?: string): string | null {
    const id = (previousId || row.id || `st-${Date.now()}`).trim();
    if (!row.name.trim() || !row.title.trim()) return 'กรุณากรอกชื่อและตำแหน่ง';
    if (row.email && !row.email.includes('@')) return 'รูปแบบอีเมลไม่ถูกต้อง';
    const list = this.state().staff.filter((item) => item.id !== id);
    const username = row.username?.trim() || row.nationalId?.trim() || undefined;
    if (username && list.some((item) => item.username === username || item.nationalId === username)) {
      return 'ชื่อผู้ใช้หรือเลขประจำตัวซ้ำกับบุคลากรอื่น';
    }
    const previous = previousId ? this.staffById(previousId) : undefined;
    const creating = !previousId;
    const now = new Date().toISOString();
    const accountStatus: StaffSeed['accountStatus'] =
      row.accountStatus ||
      (creating ? 'pending_activation' : previous?.accountStatus || (row.active ? 'active' : 'suspended'));
    const inviteToken =
      creating && row.email?.trim() && username
        ? this.makeToken('inv')
        : row.inviteToken ?? previous?.inviteToken;
    this.persist(
      {
        ...this.state(),
        staff: [
          ...list,
          {
            ...row,
            id,
            name: row.name.trim(),
            title: row.title.trim(),
            prefix: row.prefix?.trim() || undefined,
            employeeCode: row.employeeCode?.trim() || undefined,
            email: row.email?.trim() || undefined,
            phone: row.phone?.trim() || undefined,
            mobile: row.mobile?.trim() || undefined,
            extension: row.extension?.trim() || undefined,
            nationalId: row.nationalId?.trim() || undefined,
            username,
            photoUrl: row.photoUrl || undefined,
            startDate: row.startDate?.trim() || undefined,
            note: row.note?.trim() || undefined,
            accountStatus,
            active: creating ? false : row.active,
            mustChangePassword: creating ? true : !!row.mustChangePassword,
            invitedAt: creating ? now : row.invitedAt || previous?.invitedAt,
            lastInviteMailAt: creating && inviteToken ? now : row.lastInviteMailAt || previous?.lastInviteMailAt,
            inviteToken: creating ? inviteToken : row.inviteToken,
            activatedAt: row.activatedAt || previous?.activatedAt,
            lastLoginAt: row.lastLoginAt || previous?.lastLoginAt,
            lastResetMailAt: row.lastResetMailAt || previous?.lastResetMailAt,
            resetToken: creating ? undefined : row.resetToken,
          },
        ],
      },
      previousId ? 'แก้ไขบุคลากรแล้ว' : 'สร้างบุคลากรแล้ว — รอเปิดใช้งานผ่านอีเมล',
    );
    return null;
  }

  removeStaff(id: string): string | null {
    const locked = this.guardSystem('staff', id);
    if (locked) return locked;
    this.persist({ ...this.state(), staff: this.state().staff.filter((row) => row.id !== id) }, 'ลบบุคลากรแล้ว');
    return null;
  }

  upsertRole(row: SystemRole, previousCode?: string): string | null {
    const code = row.code.trim();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อบทบาท';
    const list = this.state().systemRoles.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสบทบาทซ้ำ';
    this.persist({ ...this.state(), systemRoles: [...list, { ...row, code, labelTh: row.labelTh.trim() }] }, previousCode ? 'แก้ไขบทบาทแล้ว' : 'เพิ่มบทบาทแล้ว');
    return null;
  }

  removeRole(code: string): string | null {
    const locked = this.guardSystem('role', code);
    if (locked) return locked;
    if (this.state().staff.some((s) => s.systemRole === code) || this.state().demoAccounts.some((d) => d.systemRole === code)) {
      return 'ยังมีผู้ใช้ผูกกับบทบาทนี้ ลบไม่ได้';
    }
    this.persist({ ...this.state(), systemRoles: this.state().systemRoles.filter((row) => row.code !== code) }, 'ลบบทบาทแล้ว');
    return null;
  }

  upsertBody(row: BodyType, previousCode?: string): string | null {
    const code = row.code.trim();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อประเภทคณะพิจารณา';
    const list = this.state().bodyTypes.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสคณะซ้ำ';
    let seats = this.state().seats;
    if (previousCode && previousCode !== code) {
      seats = seats.map((seat) => (seat.bodyCode === previousCode ? { ...seat, bodyCode: code } : seat));
    }
    this.persist({ ...this.state(), bodyTypes: [...list, { ...row, code, labelTh: row.labelTh.trim() }], seats }, previousCode ? 'แก้ไขคณะแล้ว' : 'เพิ่มคณะแล้ว');
    return null;
  }

  removeBody(code: string): string | null {
    const locked = this.guardSystem('body', code);
    if (locked) return locked;
    this.persist(
      {
        ...this.state(),
        bodyTypes: this.state().bodyTypes.filter((row) => row.code !== code),
        seats: this.state().seats.filter((row) => row.bodyCode !== code),
      },
      'ลบคณะและที่นั่งแล้ว',
    );
    return null;
  }

  upsertSeat(row: SeatTemplate, previousSort?: number): string | null {
    if (!row.bodyCode || !row.titleTh.trim()) return 'กรุณาเลือกคณะและกรอกชื่อที่นั่ง';
    const sort = Number(row.sort) || 1;
    const others = this.state().seats.filter((item) => !(item.bodyCode === row.bodyCode && item.sort === (previousSort ?? sort)));
    if (others.some((item) => item.bodyCode === row.bodyCode && item.sort === sort)) return 'ลำดับที่นั่งซ้ำในคณะนี้';
    this.persist({ ...this.state(), seats: [...others, { bodyCode: row.bodyCode, sort, titleTh: row.titleTh.trim() }] }, previousSort != null ? 'แก้ไขที่นั่งแล้ว' : 'เพิ่มที่นั่งแล้ว');
    return null;
  }

  removeSeat(bodyCode: string, sort: number): string | null {
    const locked = this.guardSystem('seat', bodyCode, sort);
    if (locked) return locked;
    this.persist({ ...this.state(), seats: this.state().seats.filter((row) => !(row.bodyCode === bodyCode && row.sort === sort)) }, 'ลบที่นั่งแล้ว');
    return null;
  }

  upsertPartyType(row: PartyType, previousCode?: string): string | null {
    const code = row.code.trim().toUpperCase();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อประเภท';
    const list = this.state().partyTypes.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสประเภทซ้ำ';
    this.persist({ ...this.state(), partyTypes: [...list, { ...row, code, labelTh: row.labelTh.trim() }] }, previousCode ? 'แก้ไขประเภทแล้ว' : 'เพิ่มประเภทแล้ว');
    return null;
  }

  removePartyType(code: string): string | null {
    const locked = this.guardSystem('party', code);
    if (locked) return locked;
    this.persist({ ...this.state(), partyTypes: this.state().partyTypes.filter((row) => row.code !== code) }, 'ลบประเภทแล้ว');
    return null;
  }

  upsertPurpose(row: InterestPurpose, previousCode?: string): string | null {
    const code = row.code.trim();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อจุดประสงค์';
    const list = this.state().interestPurposes.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสจุดประสงค์ซ้ำ';
    this.persist({ ...this.state(), interestPurposes: [...list, { ...row, code, labelTh: row.labelTh.trim() }] }, previousCode ? 'แก้ไขจุดประสงค์แล้ว' : 'เพิ่มจุดประสงค์แล้ว');
    return null;
  }

  removePurpose(code: string): string | null {
    const locked = this.guardSystem('purpose', code);
    if (locked) return locked;
    this.persist({ ...this.state(), interestPurposes: this.state().interestPurposes.filter((row) => row.code !== code) }, 'ลบจุดประสงค์แล้ว');
    return null;
  }

  upsertProxy(row: ProxyPower, previousCode?: string): string | null {
    const code = row.code.trim();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อสิทธิ์';
    const list = this.state().proxyPowers.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสสิทธิ์ซ้ำ';
    this.persist({ ...this.state(), proxyPowers: [...list, { ...row, code, labelTh: row.labelTh.trim(), appliesTo: row.appliesTo?.length ? row.appliesTo : ['applicant'] }] }, previousCode ? 'แก้ไขสิทธิ์แล้ว' : 'เพิ่มสิทธิ์แล้ว');
    return null;
  }

  removeProxy(code: string): string | null {
    const locked = this.guardSystem('proxy', code);
    if (locked) return locked;
    this.persist({ ...this.state(), proxyPowers: this.state().proxyPowers.filter((row) => row.code !== code) }, 'ลบสิทธิ์แล้ว');
    return null;
  }

  upsertExternal(row: ExternalParty, previousCode?: string): string | null {
    const code = row.code.trim();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อ';
    const list = this.state().externalParties.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสซ้ำ';
    this.persist({ ...this.state(), externalParties: [...list, { ...row, code, labelTh: row.labelTh.trim() }] }, previousCode ? 'แก้ไขหน่วยงานภายนอกแล้ว' : 'เพิ่มหน่วยงานภายนอกแล้ว');
    return null;
  }

  removeExternal(code: string): string | null {
    const locked = this.guardSystem('external', code);
    if (locked) return locked;
    this.persist({ ...this.state(), externalParties: this.state().externalParties.filter((row) => row.code !== code) }, 'ลบหน่วยงานภายนอกแล้ว');
    return null;
  }

  upsertForm(row: FormMeasureMap, previousCode?: string): string | null {
    const formCode = row.formCode.trim();
    if (!formCode || !row.measures?.length) return 'กรุณากรอกแบบและมาตรการ';
    const list = this.state().formMaps.filter((item) => item.formCode !== (previousCode || formCode));
    if (list.some((item) => item.formCode === formCode)) return 'รหัสแบบซ้ำ';
    this.persist({ ...this.state(), formMaps: [...list, { ...row, formCode, typicalApplicant: row.typicalApplicant.trim() }] }, previousCode ? 'แก้ไขแมปแบบแล้ว' : 'เพิ่มแมปแบบแล้ว');
    return null;
  }

  toggleMeasure(code: string): void {
    const tradeMeasures = this.state().tradeMeasures.map((row) =>
      row.code === code ? { ...row, active: !row.active } : row,
    );
    this.persist({ ...this.state(), tradeMeasures }, `อัปเดตมาตรการ ${code}`);
  }

  upsertMeasure(row: TradeMeasure, previousCode?: string): string | null {
    const code = row.code.trim().toUpperCase();
    if (!code || !row.nameTh.trim()) return 'กรุณากรอกรหัสและชื่อมาตรการ';
    const list = this.state().tradeMeasures.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสมาตรการซ้ำ';
    this.persist(
      {
        ...this.state(),
        tradeMeasures: [...list, { ...row, code, nameTh: row.nameTh.trim(), nameEn: row.nameEn.trim(), note: row.note.trim() }],
      },
      previousCode ? 'แก้ไขมาตรการแล้ว' : 'เพิ่มมาตรการแล้ว',
    );
    return null;
  }

  removeMeasure(code: string): string | null {
    const locked = this.guardSystem('measure', code);
    if (locked) return locked;
    const used = this.state().formMaps.some((row) => row.measures.includes(code));
    if (used) return 'ลบไม่ได้ — ยังถูกใช้ในแมปแบบคำขอ';
    this.persist(
      { ...this.state(), tradeMeasures: this.state().tradeMeasures.filter((row) => row.code !== code) },
      'ลบมาตรการแล้ว',
    );
    return null;
  }

  toggleStepDuration(id: string): void {
    const stepDurations = this.state().stepDurations.map((row) =>
      row.id === id ? { ...row, active: !row.active } : row,
    );
    this.persist({ ...this.state(), stepDurations }, `อัปเดตระยะเวลา ${id}`);
  }

  upsertStepDuration(row: MeasureStepDuration, previousId?: string): string | null {
    const id = row.id.trim().toUpperCase();
    const measureCode = row.measureCode.trim().toUpperCase();
    if (!id || !row.stepLabel.trim()) return 'กรุณากรอกรหัสและชื่อขั้นตอน';
    if (!measureCode) return 'กรุณาเลือกมาตรการ';
    if (!(row.value >= 0) || !row.unit) return 'กรุณาระบุระยะเวลาให้ถูกต้อง';
    const list = this.state().stepDurations.filter((item) => item.id !== (previousId || id));
    if (list.some((item) => item.id === id)) return 'รหัสซ้ำ';
    const next: MeasureStepDuration = {
      ...row,
      id,
      measureCode,
      stageCode: row.stageCode.trim(),
      phaseLabel: row.phaseLabel.trim(),
      stepLabel: row.stepLabel.trim(),
      legalBasis: row.legalBasis.trim(),
      note: row.note.trim(),
    };
    this.persist(
      {
        ...this.state(),
        stepDurations: [...list, next].sort(
          (a, b) => a.measureCode.localeCompare(b.measureCode) || a.sort - b.sort || a.id.localeCompare(b.id),
        ),
      },
      previousId ? 'แก้ไขระยะเวลาขั้นตอนแล้ว' : 'เพิ่มระยะเวลาขั้นตอนแล้ว',
    );
    return null;
  }

  removeStepDuration(id: string): string | null {
    const locked = this.guardSystem('stepDuration', id);
    if (locked) return locked;
    this.persist(
      { ...this.state(), stepDurations: this.state().stepDurations.filter((row) => row.id !== id) },
      'ลบระยะเวลาขั้นตอนแล้ว',
    );
    return null;
  }

  toggleReviewType(code: string): void {
    const reviewTypes = this.state().reviewTypes.map((row) =>
      row.code === code ? { ...row, active: !row.active } : row,
    );
    this.persist({ ...this.state(), reviewTypes }, `อัปเดตชนิดทบทวน ${code}`);
  }

  upsertReviewType(row: MeasureReviewType, previousCode?: string): string | null {
    const code = row.code.trim().toUpperCase();
    const measureCode = row.measureCode.trim().toUpperCase();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อชนิดทบทวน';
    if (!measureCode) return 'กรุณาเลือกมาตรการ';
    const list = this.state().reviewTypes.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสชนิดทบทวนซ้ำ';
    const next: MeasureReviewType = {
      ...row,
      code,
      measureCode,
      labelTh: row.labelTh.trim(),
      legalArticle: row.legalArticle.trim(),
      formCodes: row.formCodes.map((item) => item.trim()).filter(Boolean),
      note: row.note.trim(),
      conditions: (row.conditions ?? []).map((item, index) => ({
        ...item,
        id: (item.id || `${code}-C${index + 1}`).trim().toUpperCase(),
        labelTh: item.labelTh.trim(),
        failMessageTh: item.failMessageTh.trim(),
        customText: (item.customText || '').trim(),
        partyRoles: (item.partyRoles ?? []).map((role) => role.trim()).filter(Boolean),
        sort: item.sort || index + 1,
      })),
    };
    this.persist(
      {
        ...this.state(),
        reviewTypes: [...list, next].sort(
          (a, b) => a.measureCode.localeCompare(b.measureCode) || a.sort - b.sort || a.code.localeCompare(b.code),
        ),
      },
      previousCode ? 'แก้ไขชนิดทบทวนแล้ว' : 'เพิ่มชนิดทบทวนแล้ว',
    );
    return null;
  }

  removeReviewType(code: string): string | null {
    const locked = this.guardSystem('reviewType', code);
    if (locked) return locked;
    this.persist(
      { ...this.state(), reviewTypes: this.state().reviewTypes.filter((row) => row.code !== code) },
      'ลบชนิดทบทวนแล้ว',
    );
    return null;
  }

  removeForm(formCode: string): string | null {
    const locked = this.guardSystem('form', formCode);
    if (locked) return locked;
    this.persist({ ...this.state(), formMaps: this.state().formMaps.filter((row) => row.formCode !== formCode) }, 'ลบแมปแบบแล้ว');
    return null;
  }

  upsertDemo(row: DemoAccount, previousชื่อผู้ใช้?: string): string | null {
    const username = row.username.trim();
    if (!username || !row.displayName.trim()) return 'กรุณากรอก username และชื่อ';
    const list = this.state().demoAccounts.filter((item) => item.username !== (previousชื่อผู้ใช้ || username));
    if (list.some((item) => item.username === username)) return 'username ซ้ำ';
    this.persist({ ...this.state(), demoAccounts: [...list, { ...row, username, displayName: row.displayName.trim() }] }, previousชื่อผู้ใช้ ? 'แก้ไขบัญชีแล้ว' : 'เพิ่มบัญชีแล้ว');
    return null;
  }

  removeDemo(username: string): string | null {
    const locked = this.guardSystem('demo', username);
    if (locked) return locked;
    this.persist({ ...this.state(), demoAccounts: this.state().demoAccounts.filter((row) => row.username !== username) }, 'ลบบัญชีแล้ว');
    return null;
  }

  upsertTechSector(row: TechSector, previousCode?: string): string | null {
    const code = row.code.trim();
    if (!code || !row.labelTh.trim()) return 'กรุณากรอกรหัสและชื่อกลุ่มสินค้า';
    const list = this.state().techSectors.filter((item) => item.code !== (previousCode || code));
    if (list.some((item) => item.code === code)) return 'รหัสกลุ่มสินค้าซ้ำ';
    this.persist({ ...this.state(), techSectors: [...list, { ...row, code, labelTh: row.labelTh.trim(), institute: row.institute.trim() }] }, previousCode ? 'แก้ไขกลุ่มสินค้าแล้ว' : 'เพิ่มกลุ่มสินค้าแล้ว');
    return null;
  }

  removeTechSector(code: string): void {
    this.persist({ ...this.state(), techSectors: this.state().techSectors.filter((row) => row.code !== code) }, 'ลบกลุ่มสินค้าแล้ว');
  }

  orgName(code: string): string {
    return this.state().orgUnits.find((row) => row.code === code)?.nameTh || code || '—';
  }

  seatsOf(bodyCode: string): SeatTemplate[] {
    return this.state().seats.filter((row) => row.bodyCode === bodyCode).sort((a, b) => a.sort - b.sort);
  }

  workGroups(): OrgUnit[] {
    return this.state().orgUnits.filter((row) => row.type === 'work_group');
  }
}
