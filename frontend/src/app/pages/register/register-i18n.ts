import type { AppLang } from '../../locale/locale';

const copy = {
  th: {
    memberRegister: 'ลงทะเบียนสมาชิก',
    pickType: 'กรุณาเลือกประเภทบุคคลที่ต้องการใช้งาน',
    corporateTitle: 'นิติบุคคล',
    corporateBody: 'สำหรับนิติบุคคลที่จดทะเบียนพาณิชย์ในประเทศไทย',
    corporateAction: 'เลือกลงทะเบียนนิติบุคคล',
    individualTitle: 'บุคคลธรรมดา',
    individualBody: 'สำหรับผู้ประกอบการบุคคลธรรมดา',
    individualAction: 'เลือกลงทะเบียนบุคคลธรรมดา',
    associationTitle: 'สมาคมการค้า',
    associationBody: 'สำหรับสมาคมการค้าและหอการค้า',
    associationAction: 'เลือกลงทะเบียนสมาคมการค้า',
    stepAgreement: 'ข้อตกลง',
    stepDetails: 'กรอกข้อมูล',
    stepAccess: 'การเข้าใช้งาน',
    agreementTitle:
      'ข้อตกลงและเงื่อนไขการสมัครขอรับชื่อผู้ใช้งาน (username) และรหัสผ่าน (password) และการใช้บริการระบบอิเล็กทรอนิกส์มาตรการเยียวยาทางการค้า ของกรมการค้าต่างประเทศ กระทรวงพาณิชย์',
    pledge:
      'ข้าพเจ้าได้อ่านข้อตกลงและเงื่อนไขนี้เข้าใจโดยละเอียดแล้ว และข้าพเจ้าตกลงยินยอมผูกพัน และปฏิบัติตามข้อตกลงและเงื่อนไขทุกประการ',
    accept: 'ยอมรับข้อตกลงในการบริการ',
    fillComplete: 'โปรดกรอกข้อมูลให้ครบถ้วน',
    formTitle: 'ลงทะเบียนผู้ประกอบการใหม่',
    accessTitle: 'กำหนดข้อมูลผู้ใช้งาน สำหรับการเข้าใช้งานระบบ',
    formLead: 'โปรดกรอกข้อมูลให้ครบถ้วน',
    back: 'ย้อนกลับ',
    next: 'ถัดไป',
    save: 'บันทึก',
    confirmRegister: 'ยืนยันการลงทะเบียน',
    doneTitle: 'ลงทะเบียนสำเร็จ',
    doneBody: 'บัญชีผู้ใช้งานของท่านได้รับการลงทะเบียนเรียบร้อยแล้ว',
    goLogin: 'ไปยังหน้าเข้าสู่ระบบ',
    backLogin: 'กลับหน้าเข้าสู่ระบบ',
  },
  en: {
    memberRegister: 'Member Registration',
    pickType: 'Please select the type of registrant',
    corporateTitle: 'Juristic Person',
    corporateBody: 'For juristic persons registered for commercial purposes in Thailand',
    corporateAction: 'Register as juristic person',
    individualTitle: 'Natural Person',
    individualBody: 'For individual operators',
    individualAction: 'Register as natural person',
    associationTitle: 'Trade Association',
    associationBody: 'For trade associations and chambers of commerce',
    associationAction: 'Register as trade association',
    stepAgreement: 'Agreement',
    stepDetails: 'Details',
    stepAccess: 'Access',
    agreementTitle:
      'Terms and conditions for registering a username and password and using the electronic trade remedy system of the Department of Foreign Trade, Ministry of Commerce',
    pledge:
      'I have read and understand these terms and conditions in detail, and I agree to be bound by and comply with them in all respects.',
    accept: 'I accept the terms of service',
    fillComplete: 'Please complete all required information',
    formTitle: 'New operator registration',
    accessTitle: 'Set up account credentials for system access',
    formLead: 'Please complete all required information',
    back: 'Back',
    next: 'Next',
    save: 'Save',
    confirmRegister: 'Confirm registration',
    doneTitle: 'Registration successful',
    doneBody: 'Your user account has been registered successfully.',
    goLogin: 'Go to sign in',
    backLogin: 'Back to sign in',
  },
} as const;

export type RegisterCopyKey = keyof (typeof copy)['th'];

export function registerCopy(lang: AppLang, key: RegisterCopyKey): string {
  return copy[lang][key];
}

export function registerStepLabels(lang: AppLang): string[] {
  return [copy[lang].stepAgreement, copy[lang].stepDetails, copy[lang].stepAccess];
}
