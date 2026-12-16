/** ข้อมูลตั้งต้นหน้าตั้งค่าองค์กร / Role / ผู้ยื่น / ผู้มีส่วนได้เสีย */

export type Ministry = { code: string; nameTh: string; active: boolean };
export type OrgUnitType = 'department' | 'division' | 'work_group' | 'external_agency' | 'other';
export type OrgUnit = {
  code: string;
  nameTh: string;
  ministryCode: string;
  parentCode: string | null;
  type: OrgUnitType;
  measureScope: string[];
  alias?: string;
  active: boolean;
};
export type SystemRole = { code: string; labelTh: string; homeRoute: string; audience: string; active: boolean };
export type Position = {
  code: string;
  titleTh: string;
  orgCode: string;
  defaultRole: string;
  isGroupLead: boolean;
  active: boolean;
};
/** สถานะบัญชีเข้าใช้งานของบุคลากร */
export type StaffAccountStatus = 'pending_activation' | 'active' | 'suspended';

export type StaffSeed = {
  id: string;
  name: string;
  title: string;
  orgCode: string;
  workGroupCode: string;
  systemRole: string;
  isGroupLead: boolean;
  username?: string;
  /** รหัสบุคลากร / เลขประจำตัวเจ้าหน้าที่ */
  employeeCode?: string;
  email?: string;
  phone?: string;
  active: boolean;
  /** คำนำหน้าชื่อ เช่น นาย / นาง / นางสาว */
  prefix?: string;
  /** เลขประจำตัวประชาชน (ถ้าใช้เป็นชื่อผู้ใช้) */
  nationalId?: string;
  /** มือถือ */
  mobile?: string;
  /** เบอร์ภายใน */
  extension?: string;
  /** รูปโปรไฟล์ (data URL ในต้นแบบ) */
  photoUrl?: string;
  /** วันเริ่มปฏิบัติงาน YYYY-MM-DD */
  startDate?: string;
  /** หมายเหตุภายใน */
  note?: string;
  /** สถานะบัญชี — รอเปิดใช้ / ใช้งาน / ระงับ */
  accountStatus?: StaffAccountStatus;
  /** บังคับตั้งรหัสผ่านครั้งถัดไปที่เข้าใช้ */
  mustChangePassword?: boolean;
  invitedAt?: string;
  activatedAt?: string;
  lastLoginAt?: string;
  lastInviteMailAt?: string;
  lastResetMailAt?: string;
  inviteToken?: string;
  resetToken?: string;
};

export function staffAccountLabel(status: StaffAccountStatus | undefined, active: boolean): string {
  if (!active || status === 'suspended') return 'ระงับ';
  if (status === 'pending_activation') return 'รอเปิดใช้งาน';
  return 'เปิดใช้';
}

export function staffAccountTone(
  status: StaffAccountStatus | undefined,
  active: boolean,
): 'success' | 'warning' | 'neutral' {
  if (!active || status === 'suspended') return 'neutral';
  if (status === 'pending_activation') return 'warning';
  return 'success';
}
export type BodyType = { code: string; labelTh: string; measureScope: string[]; chairRule: string; active: boolean };
export type TechSector = { code: string; labelTh: string; institute: string };
export type SeatTemplate = { bodyCode: string; sort: number; titleTh: string };
export type ProxyPower = { code: string; labelTh: string; appliesTo: string[]; active: boolean };
export type PartyType = {
  code: string;
  labelTh: string;
  interestKind: 'domestic' | 'importer' | 'foreign' | 'agency';
  measureHint: string;
  active: boolean;
};
export type InterestPurpose = { code: string; labelTh: string; active: boolean };
export type ExternalParty = { code: string; labelTh: string; orgCode: string; systemRole: string; active: boolean };
export type FormMeasureMap = {
  formCode: string;
  measures: string[];
  filingKind: 'new' | 'review';
  typicalApplicant: string;
  active: boolean;
};

/** รายการมาตรการหลักของระบบ (ใช้กับแมปแบบคำขอ / แม่แบบ) */
export type TradeMeasure = {
  code: string;
  nameTh: string;
  nameEn: string;
  note: string;
  active: boolean;
};

/** หน่วยระยะเวลาตามกฎหมาย / แนวปฏิบัติ */
export type DurationUnit = 'day' | 'month' | 'year';

/**
 * กำหนดระยะเวลาแต่ละขั้นตอนของแต่ละมาตรการ (แยกรายมาตรการ — ไม่รวมหลายมาตรในแถวเดียว)
 * แหล่งอ้างอิง: New_Flowchart Module 1, พ.ร.บ. ตอบโต้การทุ่มตลาดฯ, พ.ร.บ. ปกป้อง, แนวปฏิบัติ e-TR / เคสจริง
 */
export type MeasureStepDuration = {
  id: string;
  /** รหัสมาตรการเดียว เช่น AD / CVD / SG / AC */
  measureCode: string;
  /** อ้างอิงขั้นใน canonical-stages เช่น S01 / S06 / S09 */
  stageCode: string;
  phaseLabel: string;
  stepLabel: string;
  value: number;
  unit: DurationUnit;
  /** ค่าขยายได้ (null = ขยายไม่ได้ / ไม่ระบุ) */
  extendValue: number | null;
  extendUnit: DurationUnit | null;
  legalBasis: string;
  note: string;
  sort: number;
  active: boolean;
};
export type DemoAccount = {
  username: string;
  displayName: string;
  systemRole: string;
  groupLabel: string;
  active: boolean;
};

/** MOC = เจ้าของระบบ · MOI/MOF = สังกัดหน่วยงานร่วม (โรงงาน/สศอ. · ศุลกากร) */
export const seedMinistries: Ministry[] = [
  { code: 'MOC', nameTh: 'กระทรวงพาณิชย์', active: true },
  { code: 'MOI', nameTh: 'กระทรวงอุตสาหกรรม', active: true },
  { code: 'MOF', nameTh: 'กระทรวงการคลัง', active: true },
];

/**
 * โครงสร้างหน่วยงาน seed — เน้นใช้งานจริงในระบบ DFT
 * - ภายใน: DFT + กอง ปค./บร. + กลุ่มงาน
 * - หน่วยงานร่วม (เข้าใช้ระบบเป็นภายนอก / นั่งในคณะ):
 *   CUSTOMS → กระทรวงการคลัง (MOF)
 *   DIW, OIE → กระทรวงอุตสาหกรรม (MOI)
 */
export const seedOrgUnits: OrgUnit[] = [
  // —— เจ้าของระบบ (กระทรวงพาณิชย์) ——
  { code: 'DFT', nameTh: 'กรมการค้าต่างประเทศ', ministryCode: 'MOC', parentCode: null, type: 'department', measureScope: [], active: true },
  { code: 'DFT-PK', nameTh: 'กองปกป้องและตอบโต้ทางการค้า (ปค.)', ministryCode: 'MOC', parentCode: 'DFT', type: 'division', measureScope: ['AD', 'CVD', 'SG'], active: true },
  { code: 'DFT-BR', nameTh: 'กองบริหารการนำเข้าและรับรองถิ่นกำเนิด (บร.)', ministryCode: 'MOC', parentCode: 'DFT', type: 'division', measureScope: ['AC'], active: true },
  { code: 'WG-AD', nameTh: 'กลุ่มงานมาตรการตอบโต้การทุ่มตลาด (AD)', ministryCode: 'MOC', parentCode: 'DFT-PK', type: 'work_group', measureScope: ['AD'], alias: 'ปค./กลุ่ม AD', active: true },
  { code: 'WG-CVD', nameTh: 'กลุ่มงานมาตรการตอบโต้การทุ่มตลาดอุดหนุน (CVD)', ministryCode: 'MOC', parentCode: 'DFT-PK', type: 'work_group', measureScope: ['CVD'], alias: 'ปค./กลุ่ม CVD', active: true },
  { code: 'WG-SG', nameTh: 'กลุ่มงานมาตรการป้องกัน (SG)', ministryCode: 'MOC', parentCode: 'DFT-PK', type: 'work_group', measureScope: ['SG'], alias: 'ปค./กลุ่ม SG', active: true },
  { code: 'WG-ANL', nameTh: 'กลุ่มงานวิเคราะห์และการกำหนดมาตรการ', ministryCode: 'MOC', parentCode: 'DFT-PK', type: 'work_group', measureScope: ['AD', 'CVD', 'SG'], active: true },
  { code: 'WG-BOT', nameTh: 'กลุ่ม บท.', ministryCode: 'MOC', parentCode: 'DFT-PK', type: 'work_group', measureScope: ['AD', 'CVD', 'SG', 'AC'], active: true },
  { code: 'WG-AC1', nameTh: 'บร./AC1', ministryCode: 'MOC', parentCode: 'DFT-BR', type: 'work_group', measureScope: ['AC'], alias: 'บร./AC1', active: true },
  { code: 'WG-AC2', nameTh: 'บร./AC2', ministryCode: 'MOC', parentCode: 'DFT-BR', type: 'work_group', measureScope: ['AC'], alias: 'บร./AC2', active: true },
  { code: 'WG-AC3', nameTh: 'บร./AC3', ministryCode: 'MOC', parentCode: 'DFT-BR', type: 'work_group', measureScope: ['AC'], alias: 'บร./AC3', active: true },
  // —— หน่วยงานร่วม (ไม่ใช่สายบังคับบัญชา DFT) ——
  { code: 'OIE', nameTh: 'สำนักงานเศรษฐกิจอุตสาหกรรม', ministryCode: 'MOI', parentCode: null, type: 'external_agency', measureScope: [], active: true },
  { code: 'DIW', nameTh: 'กรมโรงงานอุตสาหกรรม', ministryCode: 'MOI', parentCode: null, type: 'external_agency', measureScope: [], active: true },
  { code: 'CUSTOMS', nameTh: 'กรมศุลกากร', ministryCode: 'MOF', parentCode: null, type: 'external_agency', measureScope: [], active: true },
];

export const seedSystemRoles: SystemRole[] = [
  { code: 'admin', labelTh: 'ผู้ดูแลระบบ', homeRoute: '/admin/staff', audience: 'ภายใน', active: true },
  { code: 'director', labelTh: 'ผู้อำนวยการ', homeRoute: '/director', audience: 'ภายใน', active: true },
  { code: 'head', labelTh: 'หัวหน้ากลุ่ม', homeRoute: '/head', audience: 'ภายใน', active: true },
  { code: 'officer', labelTh: 'เจ้าหน้าที่ คต.', homeRoute: '/officer', audience: 'ภายใน', active: true },
  { code: 'bureau', labelTh: 'เจ้าหน้าที่ บท.', homeRoute: '/bureau', audience: 'ภายใน', active: true },
  { code: 'staff', labelTh: 'เจ้าหน้าที่รับเรื่อง', homeRoute: '/staff', audience: 'ภายใน', active: true },
  { code: 'committee', labelTh: 'กรรมการ / อนุกรรมการ', homeRoute: '/committee', audience: 'คณะ', active: true },
  { code: 'external', labelTh: 'หน่วยงานภายนอก', homeRoute: '/external', audience: 'นอก', active: true },
  { code: 'interest', labelTh: 'ผู้มีส่วนได้เสีย', homeRoute: '/interest', audience: 'นอก', active: true },
  { code: 'corporate', labelTh: 'นิติบุคคล', homeRoute: '/home', audience: 'ผู้ยื่น', active: true },
  { code: 'individual', labelTh: 'บุคคลธรรมดา', homeRoute: '/home', audience: 'ผู้ยื่น', active: true },
  { code: 'association', labelTh: 'สมาคมการค้า', homeRoute: '/home', audience: 'ผู้ยื่น', active: true },
];

export const seedPositions: Position[] = [
  { code: 'POS-DGD', titleTh: 'รองอธิบดีกรมการค้าต่างประเทศ', orgCode: 'DFT', defaultRole: '', isGroupLead: false, active: true },
  { code: 'POS-DIR-PK', titleTh: 'ผู้อำนวยการกองปกป้องและตอบโต้ทางการค้า', orgCode: 'DFT-PK', defaultRole: 'director', isGroupLead: false, active: true },
  { code: 'POS-DIR-BR', titleTh: 'ผู้อำนวยการกองบริหารการนำเข้าและรับรองถิ่นกำเนิด', orgCode: 'DFT-BR', defaultRole: 'director', isGroupLead: false, active: true },
  { code: 'POS-HEAD-SP', titleTh: 'นักวิชาการพาณิชย์ชำนาญการพิเศษ (หัวหน้ากลุ่ม)', orgCode: 'DFT-PK', defaultRole: 'head', isGroupLead: true, active: true },
  { code: 'POS-HEAD-SK', titleTh: 'นักวิชาการพาณิชย์ชำนาญการ (หัวหน้ากลุ่ม)', orgCode: 'DFT-PK', defaultRole: 'head', isGroupLead: true, active: true },
  { code: 'POS-OFF', titleTh: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', defaultRole: 'officer', isGroupLead: false, active: true },
  { code: 'POS-BOT', titleTh: 'เจ้าหน้าที่กลุ่ม บท.', orgCode: 'WG-BOT', defaultRole: 'bureau', isGroupLead: false, active: true },
  { code: 'POS-ADM', titleTh: 'ผู้ดูแลระบบ', orgCode: 'DFT', defaultRole: 'admin', isGroupLead: false, active: true },
];

function staffActive(
  partial: Omit<StaffSeed, 'accountStatus' | 'mustChangePassword' | 'active'> & { active?: boolean },
): StaffSeed {
  return {
    ...partial,
    active: partial.active !== false,
    accountStatus: 'active',
    mustChangePassword: false,
  };
}

export const seedStaff: StaffSeed[] = [
  staffActive({ id: 'st-01', employeeCode: 'DFT-001', prefix: 'นาง', name: 'ชนินทร หริ่มเจริญ', title: 'รองอธิบดีกรมการค้าต่างประเทศ', orgCode: 'DFT', workGroupCode: '', systemRole: '', isGroupLead: false, email: 'chanintorn@dft.moc.go.th', phone: '02-547-5001', mobile: '081-000-0001', startDate: '2560-10-01' }),
  staffActive({ id: 'st-02', employeeCode: 'DFT-002', prefix: 'นางสาว', name: 'เบญจมาภรณ์ พรมเพิ่ม', title: 'ผู้อำนวยการกองปกป้องและตอบโต้ทางการค้า', orgCode: 'DFT-PK', workGroupCode: '', systemRole: 'director', isGroupLead: false, username: '1000000000102', nationalId: '1000000000102', email: 'benjamaporn@dft.moc.go.th', phone: '02-547-5100', mobile: '081-000-0002', startDate: '2562-04-01', activatedAt: '2562-04-01T09:00:00', lastLoginAt: '2569-12-10T08:15:00' }),
  staffActive({ id: 'st-03', employeeCode: 'DFT-003', prefix: 'นางสาว', name: 'พัชราวรรณ ไทยอาจ', title: 'นักวิชาการพาณิชย์ชำนาญการพิเศษ', orgCode: 'DFT-PK', workGroupCode: 'WG-AD', systemRole: 'head', isGroupLead: true, username: '1000000000106', nationalId: '1000000000106', email: 'patcharawan@dft.moc.go.th', phone: '02-547-5110', extension: '5110', startDate: '2563-01-15', activatedAt: '2563-01-15T09:00:00' }),
  staffActive({ id: 'st-04', employeeCode: 'DFT-004', prefix: 'นางสาว', name: 'จรีณา กิจส่งเสริมกุล', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-AD', systemRole: 'officer', isGroupLead: false, username: '1000000000110', nationalId: '1000000000110', email: 'jareena@dft.moc.go.th', phone: '02-547-5111' }),
  staffActive({ id: 'st-05', employeeCode: 'DFT-005', prefix: 'นางสาว', name: 'วรรณา ตั้งตรง', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-AD', systemRole: 'officer', isGroupLead: false }),
  staffActive({ id: 'st-06', employeeCode: 'DFT-006', prefix: 'นางสาว', name: 'ศศิธร พงษ์พิพัฒน์', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-AD', systemRole: 'officer', isGroupLead: false, username: '1000000000112', nationalId: '1000000000112' }),
  staffActive({ id: 'st-07', employeeCode: 'DFT-007', prefix: 'นางสาว', name: 'ณัฐพร สังข์แก้ว', title: 'นักวิชาการพาณิชย์ชำนาญการพิเศษ', orgCode: 'DFT-PK', workGroupCode: 'WG-CVD', systemRole: 'head', isGroupLead: true, username: '1000000000107', nationalId: '1000000000107' }),
  staffActive({ id: 'st-08', employeeCode: 'DFT-008', prefix: 'นางสาว', name: 'กุลจิรา ปานทอง', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-CVD', systemRole: 'officer', isGroupLead: false, username: '1000000000111', nationalId: '1000000000111' }),
  staffActive({ id: 'st-09', employeeCode: 'DFT-009', prefix: 'นางสาว', name: 'มัลลิกา ทองคำ', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-CVD', systemRole: 'officer', isGroupLead: false, username: '1000000000113', nationalId: '1000000000113' }),
  staffActive({ id: 'st-10', employeeCode: 'DFT-010', prefix: 'นาย', name: 'อนุชา ศรีเมือง', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-CVD', systemRole: 'officer', isGroupLead: false, username: '1000000000114', nationalId: '1000000000114' }),
  staffActive({ id: 'st-11', employeeCode: 'DFT-011', prefix: 'นาง', name: 'กนกอร ไทยรัก', title: 'นักวิชาการพาณิชย์ชำนาญการพิเศษ', orgCode: 'DFT-PK', workGroupCode: 'WG-SG', systemRole: 'head', isGroupLead: true, username: '1000000000108', nationalId: '1000000000108' }),
  staffActive({ id: 'st-12', employeeCode: 'DFT-012', prefix: 'นางสาว', name: 'อรทัย บุญส่ง', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-SG', systemRole: 'officer', isGroupLead: false, username: '1000000000115', nationalId: '1000000000115' }),
  staffActive({ id: 'st-13', employeeCode: 'DFT-013', prefix: 'นางสาว', name: 'พิมพ์ใจ สุขเจริญ', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-SG', systemRole: 'officer', isGroupLead: false, username: '1000000000116', nationalId: '1000000000116' }),
  staffActive({ id: 'st-14', employeeCode: 'DFT-014', prefix: 'นาย', name: 'ธนพล แก้วกล้า', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-SG', systemRole: 'officer', isGroupLead: false, username: '1000000000117', nationalId: '1000000000117' }),
  staffActive({ id: 'st-15', employeeCode: 'DFT-015', prefix: 'นางสาว', name: 'ปิยาภรณ์ นิลชู', title: 'นักวิชาการพาณิชย์ชำนาญการ', orgCode: 'DFT-PK', workGroupCode: 'WG-ANL', systemRole: 'head', isGroupLead: true, username: '1000000000109', nationalId: '1000000000109' }),
  staffActive({ id: 'st-16', employeeCode: 'DFT-016', prefix: 'นางสาว', name: 'สุภาพร แสงอรุณ', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-ANL', systemRole: 'officer', isGroupLead: false, username: '1000000000118', nationalId: '1000000000118' }),
  staffActive({ id: 'st-17', employeeCode: 'DFT-017', prefix: 'นางสาว', name: 'ชลธิชา วัฒนกิจ', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-ANL', systemRole: 'officer', isGroupLead: false, username: '1000000000119', nationalId: '1000000000119' }),
  staffActive({ id: 'st-18', employeeCode: 'DFT-018', prefix: 'นาย', name: 'ภูมิพัฒน์ อินทรสุข', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-ANL', systemRole: 'officer', isGroupLead: false, username: '1000000000120', nationalId: '1000000000120' }),
  staffActive({ id: 'st-19', employeeCode: 'DFT-019', prefix: 'นางสาว', name: 'จิราภรณ์ ศรีสุข', title: 'นักวิชาการพาณิชย์ชำนาญการ', orgCode: 'DFT-PK', workGroupCode: 'WG-BOT', systemRole: 'bureau', isGroupLead: true, username: '1000000000121', nationalId: '1000000000121' }),
  staffActive({ id: 'st-20', employeeCode: 'DFT-020', prefix: 'นาย', name: 'วรพล แก้วมณี', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-BOT', systemRole: 'bureau', isGroupLead: false }),
  staffActive({ id: 'st-21', employeeCode: 'DFT-021', prefix: 'นางสาว', name: 'ธิดา บุญมา', title: 'นักวิชาการพาณิชย์ปฏิบัติการ', orgCode: 'DFT-PK', workGroupCode: 'WG-BOT', systemRole: 'bureau', isGroupLead: false }),
  staffActive({ id: 'st-22', employeeCode: 'DFT-022', prefix: 'นางสาว', name: 'ผู้อำนวยการกองบริหารการนำเข้าและรับรองถิ่นกำเนิด', title: 'ผู้อำนวยการกอง บร.', orgCode: 'DFT-BR', workGroupCode: '', systemRole: 'director', isGroupLead: false, username: '1000000000128', nationalId: '1000000000128' }),
  staffActive({ id: 'st-23', employeeCode: 'DFT-ADM', prefix: 'นางสาว', name: 'อรุณี สุขสวัสดี', title: 'ผู้ดูแลระบบ', orgCode: 'DFT', workGroupCode: '', systemRole: 'admin', isGroupLead: false, username: '1000000000130', nationalId: '1000000000130', email: 'arunee@dft.moc.go.th', phone: '02-547-5099', mobile: '081-999-9999', extension: '5099', startDate: '2565-01-01', activatedAt: '2565-01-01T09:00:00', lastLoginAt: '2569-12-15T08:00:00' }),
];

export const seedBodyTypes: BodyType[] = [
  { code: 'tdc', labelTh: 'คณะกรรมการพิจารณาการทุ่มตลาดและการอุดหนุน (ทตอ.)', measureScope: ['AD', 'CVD'], chairRule: 'รัฐมนตรีว่าการกระทรวงพาณิชย์', active: true },
  { code: 'cpp', labelTh: 'คณะกรรมการพิจารณาการปกป้อง (คปป.)', measureScope: ['SG'], chairRule: 'ตาม พ.ร.บ. ปกป้อง / ระดับรัฐมนตรี', active: true },
  { code: 'sub', labelTh: 'คณะอนุกรรมการพิจารณาการไต่สวน', measureScope: ['AD', 'CVD', 'SG'], chairRule: 'อธิบดีกรมการค้าต่างประเทศ', active: true },
  { code: 'tech', labelTh: 'คณะอนุกรรมการเทคนิค', measureScope: ['AD', 'CVD', 'SG'], chairRule: 'ประธานอนุเทคนิคด้าน{sector}', active: true },
];

export const seedTechSectors: TechSector[] = [
  { code: 'steel', labelTh: 'เหล็ก', institute: 'สถาบันเหล็กและเหล็กกล้าแห่งประเทศไทย' },
  { code: 'chem', labelTh: 'เคมีภัณฑ์และพลาสติก', institute: 'สถาบันพลาสติก' },
  { code: 'metal', labelTh: 'อะลูมิเนียมและโลหะอื่น', institute: 'สถาบันวิจัยโลหะและวัสดุ' },
  { code: 'tex', labelTh: 'สิ่งทอและอื่น ๆ', institute: 'สถาบันพัฒนาอุตสาหกรรมสิ่งทอ' },
];

const tdcSeats = [
  'ประธาน ทตอ. (รัฐมนตรีว่าการกระทรวงพาณิชย์)',
  'ปลัดกระทรวงพาณิชย์',
  'อธิบดีกรมการค้าต่างประเทศ (เลขานุการ)',
  'รองอธิบดีกรมการค้าต่างประเทศ (ผู้ช่วยเลขานุการ)',
  'ผู้แทนสำนักงานเศรษฐกิจอุตสาหกรรม',
  'ผู้แทนกรมศุลกากร',
  'ผู้แทนกระทรวงการคลัง',
  'ผู้แทนกรมการค้าภายใน',
  'ผู้ทรงคุณวุฒิ ด้านเศรษฐศาสตร์',
  'ผู้ทรงคุณวุฒิ ด้านการบริหารธุรกิจ',
  'ผู้ทรงคุณวุฒิ ด้านกฎหมาย',
];

const subSeats = [
  'ประธาน: อธิบดีกรมการค้าต่างประเทศ',
  'รองประธาน: รองอธิบดีกรมการค้าต่างประเทศ',
  'ผู้แทนสำนักงานเศรษฐกิจอุตสาหกรรม',
  'ผู้แทนกระทรวงอุตสาหกรรม',
  'ผู้แทนกรมโรงงานอุตสาหกรรม',
  'ผู้ทรงคุณวุฒิด้านการค้าระหว่างประเทศ',
  'ผู้ทรงคุณวุฒิด้านวิศวกรรม',
  'ผู้ทรงคุณวุฒิด้านการบัญชี',
  'เลขานุการ: ผู้อำนวยการกองปกป้องและตอบโต้ทางการค้า',
  'ผู้ช่วยเลขานุการ: ผู้อำนวยการกองบริหารการนำเข้าและรับรองถิ่นกำเนิด',
  'ผู้แทนกรมศุลกากร',
  'ผู้ทรงคุณวุฒิด้านกฎหมาย',
  'ผู้ทรงคุณวุฒิด้านเศรษฐศาสตร์',
];

const techSeats = [
  'ประธานอนุกรรมการเทคนิค ด้าน{sector}',
  'ผู้แทนกรมการค้าต่างประเทศ (เลขานุการ)',
  'ผู้แทนสำนักงานเศรษฐกิจอุตสาหกรรม',
  'ผู้แทนกรมโรงงานอุตสาหกรรม',
  'ผู้แทนกรมศุลกากร',
  'ผู้แทนสถาบันที่เกี่ยวข้องกับ{sector}',
  'ผู้ทรงคุณวุฒิ ด้านเทคนิค{sector}',
];

const cppSeats = [
  'ประธาน คปป. (รัฐมนตรีว่าการกระทรวงพาณิชย์)',
  'ปลัดกระทรวงพาณิชย์',
  'อธิบดีกรมการค้าต่างประเทศ (เลขานุการ)',
  'รองอธิบดีกรมการค้าต่างประเทศ (ผู้ช่วยเลขานุการ)',
  'ผู้แทนหน่วยงานที่เกี่ยวข้อง',
  'ผู้ทรงคุณวุฒิ',
];

export const seedSeats: SeatTemplate[] = [
  ...tdcSeats.map((titleTh, i) => ({ bodyCode: 'tdc', sort: i + 1, titleTh })),
  ...cppSeats.map((titleTh, i) => ({ bodyCode: 'cpp', sort: i + 1, titleTh })),
  ...subSeats.map((titleTh, i) => ({ bodyCode: 'sub', sort: i + 1, titleTh })),
  ...techSeats.map((titleTh, i) => ({ bodyCode: 'tech', sort: i + 1, titleTh })),
];

export const seedProxyPowers: ProxyPower[] = [
  { code: 'file', labelTh: 'ยื่นคำขอและเอกสารประกอบคำขอ', appliesTo: ['applicant', 'interest'], active: true },
  { code: 'edit', labelTh: 'เปลี่ยนแปลงหรือแก้ไขข้อความหรือเอกสารตามคำขอ', appliesTo: ['applicant', 'interest'], active: true },
  { code: 'contact', labelTh: 'ให้ข้อมูลเพิ่มเติมและติดต่อประสานงานกับเจ้าหน้าที่', appliesTo: ['applicant', 'interest'], active: true },
  { code: 'full', labelTh: 'ดำเนินการแทนตลอดกระบวนการยื่นคำขอจนเสร็จ', appliesTo: ['applicant', 'interest'], active: true },
  { code: 'other', labelTh: 'อื่น ๆ', appliesTo: ['applicant', 'interest'], active: true },
];

export const seedPartyTypes: PartyType[] = [
  { code: 'PT-DOM', labelTh: 'ผู้ผลิตภายในประเทศ', interestKind: 'domestic', measureHint: 'ทุกมาตรการ', active: true },
  { code: 'PT-FOR', labelTh: 'ผู้ผลิต/ผู้ส่งออกจากต่างประเทศ', interestKind: 'foreign', measureHint: 'ทุกมาตรการ', active: true },
  { code: 'PT-IMP', labelTh: 'ผู้นำเข้า/ผู้ใช้ในประเทศ', interestKind: 'importer', measureHint: 'ทุกมาตรการ', active: true },
  { code: 'PT-GOV', labelTh: 'รัฐบาลของประเทศแหล่งกำเนิด/ผู้ส่งออก', interestKind: 'agency', measureHint: 'ทุกมาตรการ', active: true },
  { code: 'PT-ASS-DOM', labelTh: 'กลุ่มอุตสาหกรรมและสมาคมที่เกี่ยวข้อง (ผู้ผลิตในประเทศ)', interestKind: 'domestic', measureHint: 'ทุกมาตรการ', active: true },
  { code: 'PT-ASS-IMP', labelTh: 'กลุ่มอุตสาหกรรมและสมาคมที่เกี่ยวข้อง (ผู้นำเข้า/ผู้ใช้)', interestKind: 'importer', measureHint: 'ทุกมาตรการ', active: true },
  { code: 'PT-71-1', labelTh: 'ผู้ประกอบสินค้าตามมาตรา 71/1', interestKind: 'domestic', measureHint: 'AC เป็นหลัก', active: true },
];

export const seedInterestPurposes: InterestPurpose[] = [
  { code: 'hearing', labelTh: 'ขอเข้าร่วมแถลงการณ์', active: true },
  { code: 'opinion', labelTh: 'ส่งความเห็นเป็นหนังสือ', active: true },
  { code: 'questionnaire', labelTh: 'ขอรับแบบสอบถาม', active: true },
  { code: 'news', labelTh: 'รับข่าวสาร', active: true },
];

export const seedExternalParties: ExternalParty[] = [
  { code: 'customs', labelTh: 'กรมศุลกากร', orgCode: 'CUSTOMS', systemRole: 'external', active: true },
  { code: 'factory_dept', labelTh: 'กรมโรงงานอุตสาหกรรม', orgCode: 'DIW', systemRole: 'external', active: true },
  { code: 'oie', labelTh: 'สำนักงานเศรษฐกิจอุตสาหกรรม (สศอ.)', orgCode: 'OIE', systemRole: 'external', active: true },
  { code: 'steel_institute', labelTh: 'สถาบันเหล็กและเหล็กกล้าแห่งประเทศไทย', orgCode: '', systemRole: 'external', active: true },
  { code: 'industry_council', labelTh: 'สภาอุตสาหกรรมแห่งประเทศไทย', orgCode: '', systemRole: 'external', active: true },
  { code: 'embassy', labelTh: 'สถานทูต / สคต.', orgCode: '', systemRole: 'external', active: true },
  { code: 'other', labelTh: 'อื่น ๆ', orgCode: '', systemRole: 'external', active: true },
];

export const seedTradeMeasures: TradeMeasure[] = [
  { code: 'AD', nameTh: 'การทุ่มตลาด', nameEn: 'Anti-Dumping', note: 'มาตรการตอบโต้การทุ่มตลาด', active: true },
  { code: 'CVD', nameTh: 'การอุดหนุน', nameEn: 'Countervailing', note: 'มาตรการตอบโต้การทุ่มตลาดอุดหนุน', active: true },
  { code: 'SG', nameTh: 'การปกป้อง', nameEn: 'Safeguard', note: 'มาตรการปกป้อง', active: true },
  { code: 'AC', nameTh: 'การหลีกเลี่ยง', nameEn: 'Anti-Circumvention', note: 'มาตรการป้องกันการหลีกเลี่ยง', active: true },
];

export const durationUnitLabel: Record<DurationUnit, string> = {
  day: 'วัน',
  month: 'เดือน',
  year: 'ปี',
};

export function formatDuration(value: number, unit: DurationUnit): string {
  return `${value} ${durationUnitLabel[unit]}`;
}

export function formatDurationExtend(row: MeasureStepDuration): string {
  if (row.extendValue == null || !row.extendUnit) return '—';
  return `ขยายได้ไม่เกิน ${formatDuration(row.extendValue, row.extendUnit)}`;
}

type DurationSeedBase = Omit<MeasureStepDuration, 'id' | 'measureCode' | 'sort'>;

/** สร้างแถวแยกรายมาตรการจากเทมเพลตเดียวกัน */
function durationsFor(codes: string[], baseSort: number, rows: DurationSeedBase[]): MeasureStepDuration[] {
  const out: MeasureStepDuration[] = [];
  codes.forEach((measureCode) => {
    rows.forEach((row, ri) => {
      out.push({
        ...row,
        id: `DUR-${measureCode}-${row.stageCode}-${String(ri + 1).padStart(2, '0')}`,
        measureCode,
        sort: baseSort + (ri + 1) * 10,
      });
    });
  });
  return out;
}

/** คำขอ — ตามแนวปฏิบัติ e-TR / Module 1 / ThaiTR */
const commonRequestSteps: DurationSeedBase[] = [
  {
    stageCode: 'S01',
    phaseLabel: 'คำขอ',
    stepLabel: 'แก้ไขเพิ่มเติมคำขอให้ครบถ้วนถูกต้อง',
    value: 4,
    unit: 'month',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ e-TR / ThaiTR / Module 1',
    note: 'นับจากวันที่ยื่นแบบคำขอทางการ หากเกินและยังไม่ครบ เจ้าหน้าที่ตีคืนแล้วนับหนึ่งใหม่',
    active: true,
  },
  {
    stageCode: 'S01',
    phaseLabel: 'คำขอ',
    stepLabel: 'ขยายเวลารอบแก้ไขคำขอ (รวมทุกครั้ง)',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'New_Flowchart Module 1',
    note: 'ขอขยายได้หลายครั้ง แต่รวมจำนวนวันทุกครั้งไม่ควรเกิน 30 วัน',
    active: true,
  },
  {
    stageCode: 'S01',
    phaseLabel: 'คำขอ',
    stepLabel: 'แจ้งขอขยายเวลาก่อนครบกำหนด',
    value: 7,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'New_Flowchart Module 1',
    note: 'ส่งหนังสือแจ้งแก้ไข/ขยายเวลาก่อนหมดเวลาอย่างน้อย 7 วัน',
    active: true,
  },
];

/** AD — ตาม พ.ร.บ. ตอบโต้การทุ่มตลาดฯ + ThaiTR + เคส AD1046 */
const adSteps: DurationSeedBase[] = [
  ...commonRequestSteps,
  {
    stageCode: 'S05',
    phaseLabel: 'ประกาศเปิดไต่สวน',
    stepLabel: 'ลงทะเบียนผู้มีส่วนได้เสียหลังเปิดไต่สวน',
    value: 37,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ ThaiTR / ประกาศเปิดไต่สวน',
    note: 'ช่วงลงทะเบียนตามที่ระบุในประกาศ — ค่าเริ่มต้นสอดคล้องกำหนดตอบแบบสอบถาม 37 วัน',
    active: true,
  },
  {
    stageCode: 'S06',
    phaseLabel: 'แบบสอบถาม',
    stepLabel: 'ส่งคำตอบแบบสอบถามหลังเปิดไต่สวน',
    value: 37,
    unit: 'day',
    extendValue: 30,
    extendUnit: 'day',
    legalBasis: 'ThaiTR / New_Flowchart Module 1',
    note: 'นับจากวันเปิดไต่สวน — ขยายได้หลายครั้งแต่รวมไม่เกิน 30 วัน',
    active: true,
  },
  {
    stageCode: 'S07',
    phaseLabel: 'ตรวจสถานประกอบการ',
    stepLabel: 'Visit อุตสาหกรรมภายใน / ต่างประเทศ',
    value: 0,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'New_Flowchart Module 1 / เคส AD1046',
    note: 'Visit ในประเทศทำก่อนร่างวาระ — ต่างประเทศตามดุลพินิจ ไม่มีกำหนดวันตายตัว',
    active: true,
  },
  {
    stageCode: 'S09',
    phaseLabel: 'ผลขั้นต้น',
    stepLabel: 'มาตรการชั่วคราว (อากรชั่วคราว / หลักประกัน)',
    value: 4,
    unit: 'month',
    extendValue: 2,
    extendUnit: 'month',
    legalBasis: 'พ.ร.บ. การตอบโต้การทุ่มตลาดและการอุดหนุน',
    note: 'ใช้ได้ 4 เดือน ขยายได้ไม่เกิน 2 เดือน (รวมไม่เกิน 6 เดือน)',
    active: true,
  },
  {
    stageCode: 'S09',
    phaseLabel: 'ผลขั้นต้น',
    stepLabel: 'ให้ความเห็นต่อผลขั้นต้น',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติเคส AD1046 / ThaiTR',
    note: 'นับจากวันประกาศผลขั้นต้น — ค่าเริ่มต้น 30 วัน',
    active: true,
  },
  {
    stageCode: 'S10',
    phaseLabel: 'ร่างผลสิ้นสุด',
    stepLabel: 'ขอจัด Hearing หลังเปิดเผยร่างผล',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'New_Flowchart Module 1 / ThaiTR',
    note: 'ผู้มีส่วนได้เสียส่งคำขอจัด hearing ได้ภายใน 30 วัน',
    active: true,
  },
  {
    stageCode: 'S10',
    phaseLabel: 'ร่างผลสิ้นสุด',
    stepLabel: 'ให้ความเห็นต่อร่างผล (comment period)',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติเคส AD1046 / ThaiTR',
    note: 'เมื่อเปิดเผยร่างผล — ค่าเริ่มต้น 30 วัน ปรับได้ต่อเคส',
    active: true,
  },
  {
    stageCode: 'S10F',
    phaseLabel: 'ไต่สวน',
    stepLabel: 'ระยะเวลาไต่สวนถึงผลชั้นที่สุด',
    value: 1,
    unit: 'year',
    extendValue: 6,
    extendUnit: 'month',
    legalBasis: 'พ.ร.บ. การตอบโต้การทุ่มตลาดและการอุดหนุน',
    note: 'นับจากวันเปิดไต่สวน — ขยายได้ไม่เกิน 6 เดือน',
    active: true,
  },
  {
    stageCode: 'S11',
    phaseLabel: 'หลังผล',
    stepLabel: 'ระยะบังคับใช้อากรตอบโต้',
    value: 5,
    unit: 'year',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'พ.ร.บ. การตอบโต้การทุ่มตลาดฯ ม.57',
    note: 'เรียกเก็บอากรตามประกาศ ทตอ. โดยทั่วไป 5 ปี นับจากวันที่มีผล',
    active: true,
  },
  {
    stageCode: 'S11',
    phaseLabel: 'ทบทวน',
    stepLabel: 'ทบทวน ม.56 (ระยะดำเนินการโดยประมาณ)',
    value: 12,
    unit: 'month',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'New_Flowchart Module 1 · ม.56 / ThaiTR',
    note: 'ระยะดำเนินการทบทวนประมาณ 12 เดือน — ต้องเข้าเงื่อนไขก่อนครบกำหนด',
    active: true,
  },
  {
    stageCode: 'S11',
    phaseLabel: 'ทบทวน',
    stepLabel: 'ทบทวนความจำเป็นต่อไป ม.57 (Sunset)',
    value: 12,
    unit: 'month',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'พ.ร.บ. การตอบโต้การทุ่มตลาดฯ ม.57 / ThaiTR',
    note: 'ยื่นก่อนครบกำหนดบังคับใช้อากร — ระยะดำเนินการทบทวนโดยประมาณ 12 เดือน',
    active: true,
  },
];

/** CVD — กรอบเดียวกับ AD ตาม พ.ร.บ. ตอบโต้การทุ่มตลาดและการอุดหนุน */
const cvdSteps: DurationSeedBase[] = adSteps.map((row) => ({
  ...row,
  note: row.note.replace(/AD1046/g, 'เคส CVD / ThaiTR'),
}));

/** SG — ตาม พ.ร.บ. ปกป้อง + ThaiTR + เคส SG1006 */
const sgSteps: DurationSeedBase[] = [
  ...commonRequestSteps,
  {
    stageCode: 'S05',
    phaseLabel: 'ประกาศเปิดไต่สวน',
    stepLabel: 'ลงทะเบียนผู้มีส่วนได้เสียหลังเปิดไต่สวน',
    value: 37,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ ThaiTR / ประกาศเปิดไต่สวน SG',
    note: 'ช่วงลงทะเบียนตามประกาศ — ค่าเริ่มต้นสอดคล้องกำหนดตอบแบบสอบถาม',
    active: true,
  },
  {
    stageCode: 'S06',
    phaseLabel: 'แบบสอบถาม',
    stepLabel: 'ส่งคำตอบแบบสอบถามหลังเปิดไต่สวน',
    value: 37,
    unit: 'day',
    extendValue: 30,
    extendUnit: 'day',
    legalBasis: 'ThaiTR / New_Flowchart Module 1',
    note: 'ขยายรวมไม่เกิน 30 วัน',
    active: true,
  },
  {
    stageCode: 'S07',
    phaseLabel: 'ตรวจสถานประกอบการ',
    stepLabel: 'Visit (เฉพาะในประเทศ)',
    value: 0,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'New_Flowchart Module 1 (SG)',
    note: 'SG มี Visit เฉพาะภายในประเทศ — ไม่มีกำหนดวันตายตัว',
    active: true,
  },
  {
    stageCode: 'S09',
    phaseLabel: 'ผลขั้นต้น',
    stepLabel: 'มาตรการปกป้องชั่วคราว',
    value: 200,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'พ.ร.บ. มาตรการปกป้อง / แนว WTO Safeguard',
    note: 'มาตรการชั่วคราวโดยทั่วไปไม่เกิน 200 วัน',
    active: true,
  },
  {
    stageCode: 'S10',
    phaseLabel: 'ร่างผลสิ้นสุด',
    stepLabel: 'ขอจัด Hearing หลังเปิดเผยร่างผล',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'New_Flowchart Module 1 / ThaiTR',
    note: 'ส่งคำขอจัด hearing ได้ภายใน 30 วัน',
    active: true,
  },
  {
    stageCode: 'S10',
    phaseLabel: 'ร่างผลสิ้นสุด',
    stepLabel: 'ให้ความเห็นต่อร่างผล (comment period)',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ SG / เคส SG1006',
    note: 'ค่าเริ่มต้น 30 วัน ปรับได้ต่อเคส',
    active: true,
  },
  {
    stageCode: 'S10F',
    phaseLabel: 'ไต่สวน',
    stepLabel: 'ขยายระยะไต่สวนปกป้อง (เมื่อจำเป็น)',
    value: 90,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ คปป. / เคส SG1006',
    note: 'วาระขยายไต่สวน 90 วันเมื่อจำเป็น',
    active: true,
  },
  {
    stageCode: 'S11',
    phaseLabel: 'หลังผล',
    stepLabel: 'ระยะบังคับใช้มาตรการปกป้อง (ครั้งแรก)',
    value: 4,
    unit: 'year',
    extendValue: 4,
    extendUnit: 'year',
    legalBasis: 'พ.ร.บ. มาตรการปกป้อง / แนว WTO',
    note: 'บังคับใช้ครั้งแรกไม่เกิน 4 ปี — ขยายรวมทั้งสิ้นไม่เกิน 8 ปี',
    active: true,
  },
];

/** AC — ตาม flowchart + ThaiTR (ไต่สวน 9+3 เดือน) */
const acSteps: DurationSeedBase[] = [
  ...commonRequestSteps,
  {
    stageCode: 'S05',
    phaseLabel: 'ประกาศเปิดไต่สวน',
    stepLabel: 'ลงทะเบียนผู้มีส่วนได้เสียหลังเปิดไต่สวน',
    value: 37,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ ThaiTR / AC',
    note: 'ช่วงลงทะเบียนตามประกาศ',
    active: true,
  },
  {
    stageCode: 'S06',
    phaseLabel: 'แบบสอบถาม',
    stepLabel: 'ส่งคำตอบแบบสอบถามหลังเปิดไต่สวน',
    value: 37,
    unit: 'day',
    extendValue: 30,
    extendUnit: 'day',
    legalBasis: 'ThaiTR / New_Flowchart Module 1 (AC)',
    note: 'ส่ง Questioner ให้ผู้ที่เกี่ยวข้องกับการหลีกเลี่ยง (ไม่ส่งให้อุตสาหกรรมภายใน)',
    active: true,
  },
  {
    stageCode: 'S10',
    phaseLabel: 'ร่างผลสิ้นสุด',
    stepLabel: 'ขอจัด Hearing หลังเปิดเผยร่างผล',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ AC / ThaiTR',
    note: 'ส่งคำขอจัด hearing ได้ภายใน 30 วัน',
    active: true,
  },
  {
    stageCode: 'S10',
    phaseLabel: 'ร่างผลสิ้นสุด',
    stepLabel: 'ให้ความเห็นต่อร่างผล (comment period)',
    value: 30,
    unit: 'day',
    extendValue: null,
    extendUnit: null,
    legalBasis: 'แนวปฏิบัติ AC / เคส AC1001',
    note: 'ค่าเริ่มต้น 30 วัน ปรับได้ต่อเคส',
    active: true,
  },
  {
    stageCode: 'S10F',
    phaseLabel: 'ไต่สวน',
    stepLabel: 'ระยะเวลาไต่สวนการหลีกเลี่ยง',
    value: 9,
    unit: 'month',
    extendValue: 3,
    extendUnit: 'month',
    legalBasis: 'New_Flowchart Module 1 (AC) / ThaiTR',
    note: 'ไต่สวน AC กินเวลา 9 เดือน และขยายได้ไม่เกิน 3 เดือน',
    active: true,
  },
];

/** ระยะเวลาขั้นตอนตั้งต้น — แยกครบทุกมาตรการ (แถวละ 1 มาตรการ) */
export const seedMeasureStepDurations: MeasureStepDuration[] = [
  ...durationsFor(['AD'], 1000, adSteps),
  ...durationsFor(['CVD'], 2000, cvdSteps),
  ...durationsFor(['SG'], 3000, sgSteps),
  ...durationsFor(['AC'], 4000, acSteps),
];

/** หมวดชนิดทบทวนตาม พ.ร.บ. / ThaiTR */
export type ReviewCategory = 'interim' | 'sunset' | 'new_exporter' | 'refund' | 'agreement' | 'other';

export const reviewCategoryLabel: Record<ReviewCategory, string> = {
  interim: 'ทบทวนระหว่างบังคับใช้',
  sunset: 'ทบทวนความจำเป็นต่อไป (Sunset)',
  new_exporter: 'ผู้ส่งออก / ผู้ผลิตรายใหม่',
  refund: 'ขอคืนอากร',
  agreement: 'ความตกลง',
  other: 'อื่น ๆ',
};

/** ชนิดเงื่อนไขที่ยื่นทบทวนได้ — ใช้ตั้งค่าในแอดมิน (ยังไม่บังคับ evaluate runtime ทุก rule) */
export type ReviewRuleKind =
  | 'base_case_announced'
  | 'before_duty_expiry'
  | 'min_months_in_force'
  | 'party_role'
  | 'no_open_review'
  | 'custom';

export const reviewRuleKindLabel: Record<ReviewRuleKind, string> = {
  base_case_announced: 'มีเคสฐานที่ประกาศผลชั้นที่สุดแล้ว',
  before_duty_expiry: 'ยื่นก่อนครบกำหนดบังคับใช้อากร',
  min_months_in_force: 'บังคับใช้มาแล้วอย่างน้อย N เดือน',
  party_role: 'ผู้ยื่นตรงบทบาทที่อนุญาต',
  no_open_review: 'ไม่มีทบทวนประเภทเดียวกันค้างอยู่',
  custom: 'เงื่อนไขกำหนดเอง',
};

export type ReviewCondition = {
  id: string;
  sort: number;
  ruleKind: ReviewRuleKind;
  labelTh: string;
  failMessageTh: string;
  monthsBeforeExpiry?: number | null;
  minMonthsInForce?: number | null;
  /** เช่น domestic / importer / foreign / agency หรือข้อความบทบาท */
  partyRoles?: string[];
  customText?: string;
  active: boolean;
};

/** ชนิดทบทวนต่อมาตรการ — เลือกเปิดใช้ได้ และผูกแบบฟอร์ม + เงื่อนไข */
export type MeasureReviewType = {
  code: string;
  measureCode: string;
  labelTh: string;
  legalArticle: string;
  category: ReviewCategory;
  formCodes: string[];
  note: string;
  conditions: ReviewCondition[];
  sort: number;
  active: boolean;
};

function cond(
  id: string,
  sort: number,
  ruleKind: ReviewRuleKind,
  labelTh: string,
  failMessageTh: string,
  extra: Partial<ReviewCondition> = {},
): ReviewCondition {
  return {
    id,
    sort,
    ruleKind,
    labelTh,
    failMessageTh,
    monthsBeforeExpiry: null,
    minMonthsInForce: null,
    partyRoles: [],
    customText: '',
    active: true,
    ...extra,
  };
}

const adCvdReviewShared = (measure: 'AD' | 'CVD'): MeasureReviewType[] => [
  {
    code: `${measure}-M56`,
    measureCode: measure,
    labelTh: 'ทบทวนตาม ม.56',
    legalArticle: 'ม.56',
    category: 'interim',
    formCodes: ['ปร.2'],
    note: 'ทบทวนระหว่างบังคับใช้อากรตาม พ.ร.บ. ตอบโต้การทุ่มตลาดฯ',
    sort: 10,
    active: true,
    conditions: [
      cond(`${measure}-M56-C1`, 1, 'base_case_announced', 'มีประกาศผลชั้นที่สุดของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลชั้นที่สุดก่อน'),
      cond(`${measure}-M56-C2`, 2, 'min_months_in_force', 'บังคับใช้มาแล้วอย่างน้อย 12 เดือน', 'ยังไม่ครบระยะขั้นต่ำหลังบังคับใช้', {
        minMonthsInForce: 12,
      }),
      cond(`${measure}-M56-C3`, 3, 'party_role', 'ผู้มีส่วนได้เสียที่มีสิทธิยื่น', 'บทบาทผู้ยื่นไม่อยู่ในกลุ่มที่อนุญาต', {
        partyRoles: ['domestic', 'importer', 'foreign'],
      }),
      cond(`${measure}-M56-C4`, 4, 'no_open_review', 'ไม่มีทบทวน ม.56 ของเคสเดียวกันค้างอยู่', 'มีคำขอทบทวน ม.56 ค้างอยู่ในระบบ'),
    ],
  },
  {
    code: `${measure}-M56-AGR`,
    measureCode: measure,
    labelTh: 'ทบทวน ม.56 (ความตกลง)',
    legalArticle: 'ม.56',
    category: 'agreement',
    formCodes: ['ปร.2ก'],
    note: 'ทบทวนตามความตกลง — ใช้แบบ ปร.2ก',
    sort: 20,
    active: true,
    conditions: [
      cond(`${measure}-M56A-C1`, 1, 'base_case_announced', 'มีประกาศผลชั้นที่สุดของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลชั้นที่สุดก่อน'),
      cond(`${measure}-M56A-C2`, 2, 'custom', 'เข้าเงื่อนไขความตกลงตามประกาศ/คำสั่ง', 'ยังไม่เข้าเงื่อนไขความตกลง', {
        customText: 'ต้องมีกรอบความตกลงที่เกี่ยวข้องกับการทบทวน',
      }),
    ],
  },
  {
    code: `${measure}-M57`,
    measureCode: measure,
    labelTh: 'ทบทวนความจำเป็นต่อไป ม.57 (Sunset)',
    legalArticle: 'ม.57',
    category: 'sunset',
    formCodes: ['ปร.3'],
    note: 'ยื่นก่อนครบกำหนดบังคับใช้อากร — ระยะดำเนินการทบทวนโดยประมาณ 12 เดือน',
    sort: 30,
    active: true,
    conditions: [
      cond(`${measure}-M57-C1`, 1, 'base_case_announced', 'มีประกาศผลชั้นที่สุดของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลชั้นที่สุดก่อน'),
      cond(`${measure}-M57-C2`, 2, 'before_duty_expiry', 'ยื่นก่อนครบกำหนดบังคับใช้อากร (อย่างน้อย 6 เดือนก่อนหมดอายุ)', 'เลยกำหนดยื่นทบทวนความจำเป็นต่อไป', {
        monthsBeforeExpiry: 6,
      }),
      cond(`${measure}-M57-C3`, 3, 'party_role', 'อุตสาหกรรมภายใน / ผู้มีส่วนได้เสียที่มีสิทธิ', 'บทบาทผู้ยื่นไม่อยู่ในกลุ่มที่อนุญาต', {
        partyRoles: ['domestic'],
      }),
    ],
  },
  {
    code: `${measure}-M57-AGR`,
    measureCode: measure,
    labelTh: 'ทบทวน ม.57 (ความตกลง)',
    legalArticle: 'ม.57',
    category: 'agreement',
    formCodes: ['ปร.3ก'],
    note: 'Sunset ตามความตกลง — ใช้แบบ ปร.3ก',
    sort: 40,
    active: true,
    conditions: [
      cond(`${measure}-M57A-C1`, 1, 'base_case_announced', 'มีประกาศผลชั้นที่สุดของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลชั้นที่สุดก่อน'),
      cond(`${measure}-M57A-C2`, 2, 'before_duty_expiry', 'ยื่นก่อนครบกำหนดตามกรอบความตกลง', 'เลยกำหนดยื่นตามความตกลง', {
        monthsBeforeExpiry: 6,
      }),
    ],
  },
  {
    code: `${measure}-M58`,
    measureCode: measure,
    labelTh: 'ทบทวนผู้ส่งออก / ผู้ผลิตรายใหม่ ม.58',
    legalArticle: 'ม.58',
    category: 'new_exporter',
    formCodes: ['ปร.4'],
    note: 'ผู้ส่งออกหรือผู้ผลิตรายใหม่ที่ไม่ได้ถูกไต่สวนในเคสเดิม',
    sort: 50,
    active: true,
    conditions: [
      cond(`${measure}-M58-C1`, 1, 'base_case_announced', 'มีประกาศผลชั้นที่สุดของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลชั้นที่สุดก่อน'),
      cond(`${measure}-M58-C2`, 2, 'party_role', 'ผู้ส่งออก / ผู้ผลิตรายใหม่', 'ผู้ยื่นต้องเป็นผู้ส่งออกหรือผู้ผลิตรายใหม่', {
        partyRoles: ['foreign'],
      }),
      cond(`${measure}-M58-C3`, 3, 'custom', 'ไม่ได้ถูกไต่สวน / ไม่ได้อยู่ในขอบเขตเคสเดิม', 'ยังไม่เข้าเงื่อนไขผู้ผลิตรายใหม่', {
        customText: 'ต้องไม่เคยถูกไต่สวนในเคสฐานหรือไม่อยู่ในบัญชีผู้ถูกมาตรการเดิม',
      }),
    ],
  },
  {
    code: `${measure}-M59`,
    measureCode: measure,
    labelTh: 'ขอคืนอากร ม.59',
    legalArticle: 'ม.59',
    category: 'refund',
    formCodes: ['ปร.5'],
    note: 'ผู้นำเข้าขอคืนอากรเมื่อเข้าเงื่อนไขตามกฎหมาย',
    sort: 60,
    active: true,
    conditions: [
      cond(`${measure}-M59-C1`, 1, 'base_case_announced', 'มีประกาศผลชั้นที่สุดของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลชั้นที่สุดก่อน'),
      cond(`${measure}-M59-C2`, 2, 'party_role', 'ผู้นำเข้า', 'ผู้ยื่นต้องเป็นผู้นำเข้า', { partyRoles: ['importer'] }),
      cond(`${measure}-M59-C3`, 3, 'custom', 'มีหลักฐานการนำเข้าและชำระอากรตามประกาศ', 'หลักฐานการชำระอากรไม่ครบ', {
        customText: 'ต้องมีหลักฐานการนำเข้าและชำระอากรตอบโต้ตามประกาศ',
      }),
    ],
  },
];

export const seedMeasureReviewTypes: MeasureReviewType[] = [
  ...adCvdReviewShared('AD'),
  ...adCvdReviewShared('CVD'),
  {
    code: 'SG-REVIEW',
    measureCode: 'SG',
    labelTh: 'ทบทวน / ขยายมาตรการปกป้อง',
    legalArticle: 'พ.ร.บ. ปกป้อง',
    category: 'other',
    formCodes: [],
    note: 'ยังไม่มีแบบ ปร. ทบทวนแยก — เปิดใช้เมื่อกำหนดแบบฟอร์มแล้ว',
    sort: 10,
    active: false,
    conditions: [
      cond('SG-REVIEW-C1', 1, 'base_case_announced', 'มีประกาศผลมาตรการปกป้องของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลก่อน'),
      cond('SG-REVIEW-C2', 2, 'custom', 'เข้าเงื่อนไขทบทวนตาม พ.ร.บ. ปกป้อง', 'ยังไม่เข้าเงื่อนไขทบทวน SG', {
        customText: 'กำหนดรายละเอียดเมื่อมีแบบคำขอทบทวน SG',
      }),
    ],
  },
  {
    code: 'AC-M71-17',
    measureCode: 'AC',
    labelTh: 'ทบทวนการหลีกเลี่ยง ม.71/17',
    legalArticle: 'ม.71/17',
    category: 'interim',
    formCodes: ['ปร.7'],
    note: 'ผู้มีส่วนได้เสียยื่นทบทวนที่เกี่ยวข้องกับการหลีกเลี่ยง',
    sort: 10,
    active: true,
    conditions: [
      cond('AC-M71-17-C1', 1, 'base_case_announced', 'มีประกาศผลของเคสฐาน / มาตรการที่เกี่ยวข้อง', 'เลือกเคสฐานที่มีประกาศผลก่อน'),
      cond('AC-M71-17-C2', 2, 'party_role', 'ผู้มีส่วนได้เสีย', 'บทบาทผู้ยื่นไม่อยู่ในกลุ่มที่อนุญาต', {
        partyRoles: ['domestic', 'importer', 'foreign'],
      }),
    ],
  },
  {
    code: 'AC-M71-18',
    measureCode: 'AC',
    labelTh: 'ขอคืนอากร ม.71/18',
    legalArticle: 'ม.71/18',
    category: 'refund',
    formCodes: ['ปร.8'],
    note: 'ผู้นำเข้าขอคืนอากรกรณีหลีกเลี่ยงตามเงื่อนไข',
    sort: 20,
    active: true,
    conditions: [
      cond('AC-M71-18-C1', 1, 'base_case_announced', 'มีประกาศผลของเคสฐาน', 'เลือกเคสฐานที่มีประกาศผลก่อน'),
      cond('AC-M71-18-C2', 2, 'party_role', 'ผู้นำเข้า', 'ผู้ยื่นต้องเป็นผู้นำเข้า', { partyRoles: ['importer'] }),
    ],
  },
];

export const seedFormMaps: FormMeasureMap[] = [
  { formCode: 'ปร.1', measures: ['AD', 'CVD'], filingKind: 'new', typicalApplicant: 'อุตสาหกรรมภายใน / ผู้ผลิตในประเทศ', active: true },
  { formCode: 'ปร.2', measures: ['AD', 'CVD'], filingKind: 'review', typicalApplicant: 'ตามเงื่อนไขทบทวน ม.56', active: true },
  { formCode: 'ปร.2ก', measures: ['AD', 'CVD'], filingKind: 'review', typicalApplicant: 'ตามเงื่อนไขทบทวน ม.56 (ความตกลง)', active: true },
  { formCode: 'ปร.3', measures: ['AD', 'CVD'], filingKind: 'review', typicalApplicant: 'ตามเงื่อนไขทบทวน ม.57', active: true },
  { formCode: 'ปร.3ก', measures: ['AD', 'CVD'], filingKind: 'review', typicalApplicant: 'ตามเงื่อนไขทบทวน ม.57 (ความตกลง)', active: true },
  { formCode: 'ปร.4', measures: ['AD', 'CVD'], filingKind: 'review', typicalApplicant: 'ผู้ส่งออก/ผู้ผลิตรายใหม่', active: true },
  { formCode: 'ปร.5', measures: ['AD', 'CVD'], filingKind: 'review', typicalApplicant: 'ผู้นำเข้า (ขอคืน ม.59)', active: true },
  { formCode: 'ปร.6', measures: ['AC'], filingKind: 'new', typicalApplicant: 'ผู้ผลิตในประเทศ', active: true },
  { formCode: 'ปร.7', measures: ['AC'], filingKind: 'review', typicalApplicant: 'ผู้มีส่วนได้เสีย', active: true },
  { formCode: 'ปร.8', measures: ['AC'], filingKind: 'review', typicalApplicant: 'ผู้นำเข้า (ขอคืน ม.71/18)', active: true },
  { formCode: 'แบบคำขอ SG', measures: ['SG'], filingKind: 'new', typicalApplicant: 'อุตสาหกรรมภายใน', active: true },
  { formCode: 'แบบคำขอประกาศ SG', measures: ['SG'], filingKind: 'new', typicalApplicant: 'อุตสาหกรรมภายใน', active: true },
];

/** เก็บโครงสร้างไว้ให้ store เข้ากันได้ — ไม่แสดงใน UI (บัญชีจริงอยู่ที่ตั้งค่าผู้ใช้งาน / เข้าสู่ระบบ) */
export const seedDemoAccounts: DemoAccount[] = [];

export const orgTypeLabel: Record<OrgUnitType, string> = {
  department: 'กรม / สำนักงาน',
  division: 'กอง / สำนัก',
  work_group: 'กลุ่มงาน',
  external_agency: 'หน่วยงานภายนอก',
  other: 'อื่น ๆ',
};

export const interestKindLabel: Record<PartyType['interestKind'], string> = {
  domestic: 'อุตสาหกรรมภายใน',
  importer: 'ผู้นำเข้า',
  foreign: 'ผู้ส่งออก',
  agency: 'หน่วยงานที่เกี่ยวข้อง',
};

/**
 * รายการห้ามลบ — ระบบเน้นกระทรวงพาณิชย์ (MOC) + DFT / ปค. / บร.
 * กระทรวงอื่น หน่วยงานร่วม และข้อมูลรอง (MOI/MOF, สศอ., ศุลกากร ฯลฯ) ลบได้
 */
export type SystemLockKind =
  | 'ministry'
  | 'org'
  | 'work'
  | 'position'
  | 'staff'
  | 'role'
  | 'body'
  | 'seat'
  | 'proxy'
  | 'demo'
  | 'party'
  | 'purpose'
  | 'external'
  | 'form'
  | 'measure'
  | 'stepDuration'
  | 'reviewType';

const systemLockedSets: Record<SystemLockKind, ReadonlySet<string>> = {
  /** เหลือเฉพาะกระทรวงพาณิชย์ */
  ministry: new Set(['MOC']),
  /** โครงกรม/กองหลักของระบบ */
  org: new Set(['DFT', 'DFT-PK', 'DFT-BR']),
  /** กลุ่มงานมาตรการ AD/CVD/SG/AC และ บท. */
  work: new Set(['WG-AD', 'WG-CVD', 'WG-SG', 'WG-ANL', 'WG-BOT', 'WG-AC1', 'WG-AC2', 'WG-AC3']),
  /** ตำแหน่งหลักในสาย ปค./บร./แอดมิน */
  position: new Set(['POS-DIR-PK', 'POS-DIR-BR', 'POS-HEAD-SP', 'POS-HEAD-SK', 'POS-OFF', 'POS-BOT', 'POS-ADM']),
  /** ไม่ล็อกบุคลากร — ลบได้ (ยังถูกกันถ้ามีเงื่อนไขอื่นใน store) */
  staff: new Set(),
  /** บทบาทในระบบ ทั้งชุดผูกกับ route / สิทธิ์เข้าหน้า */
  role: new Set(seedSystemRoles.map((row) => row.code)),
  /** ประเภทคณะพิจารณาที่ใช้ใน workflow */
  body: new Set(['tdc', 'cpp', 'sub', 'tech']),
  /** เทมเพลตที่นั่งปรับ/ลบได้ */
  seat: new Set(),
  /** สิทธิ์มอบอำนาจหลัก (คง other ให้ลบได้) */
  proxy: new Set(['file', 'edit', 'contact', 'full']),
  demo: new Set(),
  /** ประเภทผู้มีส่วนได้เสียหลัก */
  party: new Set(['PT-DOM', 'PT-FOR', 'PT-IMP', 'PT-GOV']),
  /** จุดประสงค์เข้าร่วมหลัก */
  purpose: new Set(seedInterestPurposes.map((row) => row.code)),
  /** หน่วยงานภายนอกลบได้ */
  external: new Set(),
  /** แมปแบบคำขอจำเป็นต่อระบบยื่น */
  form: new Set(seedFormMaps.map((row) => row.formCode)),
  /** มาตรการหลักของระบบ */
  measure: new Set(seedTradeMeasures.map((row) => row.code)),
  /** ระยะเวลาขั้นตอนตามกฎหมาย/flowchart — แก้ค่าได้ แต่ห้ามลบชุดแกน */
  stepDuration: new Set(seedMeasureStepDurations.map((row) => row.id)),
  /** ชนิดทบทวนตามกฎหมาย — แก้เงื่อนไขได้ แต่ห้ามลบชุดแกน */
  reviewType: new Set(seedMeasureReviewTypes.map((row) => row.code)),
};

/** true = ข้อมูลแกนของระบบ (เน้น MOC/DFT) ห้ามลบ */
export function isSystemLocked(kind: SystemLockKind, key: string, sort = 0): boolean {
  if (kind === 'seat') return systemLockedSets.seat.has(`${key}#${sort}`);
  return systemLockedSets[kind]?.has(key) ?? false;
}
