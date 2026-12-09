/**
 * ลำดับเอกสารตามแบบฟอร์มที่ยื่นจริงของแต่ละเคส (ปร.2 / ปร.3) ใช้จัดหน้า "ตรวจสอบเอกสาร" ให้เรียงตามส่วนของแบบ
 * ชื่อไฟล์ตรงกับไฟล์ที่แนบในแบบฟอร์มและไฟล์จริงในแฟ้มคดี ช่องที่ว่างคือไม่มีไฟล์ในแฟ้ม (ไม่สร้างขึ้นเอง)
 */
export type FormSlot = { label: string; files: string[]; empty?: string };
export type FormPart = { no: string; title: string; note?: string; slots: FormSlot[] };

const AD1022_56_ANNEX_A = [
  'ประกาศพิกัดอัตราศุลกากร ปี 2022_GL Product.pdf',
  'ประกาศพิกัดอัตราศุลกากร ปี 2022_Full.pdf',
  'HS CODE 2022.รหัสสถิติสินค้าเหล็กและเหล็กกล้า_GL Product.pdf',
  'HS CODE 2022.รหัสสถิติสินค้าเหล็กและเหล็กกล้า_FULL.pdf',
  'ประกาศ ลดอัตราภาษี MFN Rate_GL Product.pdf',
  'ประกาศ ลดอัตราภาษี MFN Rate_FULL.pdf',
  'ประกาศ ลดอัตราภาษี ACFTA_GL Product.pdf',
  'ประกาศ ลดอัตราภาษี ACFTA_FULL.pdf',
  'ประกาศ ลดอัตราภาษี AKFTA_GL Product.pdf',
  'ประกาศ ลดอัตราภาษี AKFTA_FULL.pdf',
];

const AD1022_56_BROCHURE = ['Brochure BSZ.pdf', 'Brochure JJ.pdf', 'Brochure Zincalume.pdf'];

const AD1022_56_DATA = [
  'ER_XLSX_072024-122024.xlsx',
  'GTA KR HS 721061 Export Jan-Dec 2024_Prepare.xlsx',
  'Baosteel GL Ex-Work Price_ภาษาไทย.pdf',
  '2022.07.27 - PS010727010100701B0001_Korea Metal Journal.pdf',
  'Daily price assessments_12.04.2023_METAL EXPERT.xlsx',
  'International Price_Index_weekly_W2_May_2023_สถาบันเหล็ก.xls',
  '1. South Korea fines steel firms for price-fixing.pdf',
  '2. Watchdog fines Korean steelmakers for price fixing _ Steel Times International.pdf',
  '3. FTC slaps biggest fine on Korean rebar suppliers for price fixing.pdf',
  '4. S Korean pipe producers fixed prices_Fastmarkets AMM.pdf',
  '5. Regulator to file complaints against 4 steelmakers over price fixing.pdf',
  '6. Hyundai Steel, 10 other steelmakers fined for price fixing - The Korea Times.pdf',
];

const AD1022_57_EVIDENCE = [
  '231102 แบบปร1_2021 GL Sunset Case Non Confidential V.2.pdf',
  '231027 แบบปร1_2021 GL Sunset Case Non Confidential.pdf',
  '231030 ส่วนแบ่งการตลาดที่ปรับลดลงมาก.pdf',
  'Taiwan Capacity and Production_SEAISI.pdf',
  'หนังสือยื่นแก้ไขเพิ่มเติม จาก Bluescope 19 ตค 66.pdf',
];

const AD1022_57_OTHER = [
  'หนังสือนำส่งแบบคำขอ BlueScope GL 57.pdf',
  'สรุปประเด็นแก้ไขร่างคำขอ 57 GL.docx',
  '230913 8.1 GL Import ปี 62-Q2 66 V.2R wt Non-Con_To DFT.xlsx',
  '230913 8.2.1 GL Price Undercut ปี 62-Q2 66 V.2R wt Non-Con_To DFT.xlsx',
  '231012 4 - 6 Dumping Margin Calculation wt Non-Con V.3_DFT.xlsx',
];

const AD1005_EVIDENCE = [
  'สิ่งที่ส่งมาด้วย 24 คาดการณ์ผลกระทบกรณีต่อและไม่ต่ออายุมาตรการ.pdf',
  'สิ่งที่ส่งมาด้วย 16 สถิตินำเข้า_JP KR TW.pdf',
  'สิ่งที่ส่งมาด้วย 22 แหล่งข้อมูล_ปริมาณการผลิตเหล็กดิบ_worldsteel.org.pdf',
  'สิ่งที่ส่งมาด้วย 21 เเหล่งข้อมูล_กำลังการผลิตเหล็กดิบ_oecd.org.pdf',
];

export const formPartsByCase: Record<string, FormPart[]> = {
  ad102256: [
    {
      no: 'ส่วนที่ 1',
      title: 'ผู้ยื่นคำขอ (1.3)',
      slots: [
        { label: '(1) หนังสือรับรองบริษัท', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
        { label: '(2) งบการเงินที่ผู้สอบบัญชีรับอนุญาตรับรอง', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
      ],
    },
    {
      no: 'ส่วนที่ 2',
      title: 'สินค้า ประกาศ และเหตุที่เปลี่ยนแปลง',
      slots: [{ label: 'เหตุที่เปลี่ยนแปลง', files: [], empty: 'กรอกในแบบฟอร์ม ไม่มีไฟล์แนบ' }],
    },
    {
      no: 'ส่วนที่ 3',
      title: 'วัตถุประสงค์และพยานหลักฐาน',
      slots: [{ label: 'พยานหลักฐานและข้อมูลรายละเอียดการเปลี่ยนแปลง', files: ['250324 แบบปร1_2021 GL Rate Review_Confidential.docx'] }],
    },
    {
      no: 'ส่วนที่ 4',
      title: 'คำรับรองและลงนาม',
      slots: [{ label: 'ลายเซ็นผู้ยื่นคำขอ', files: [], empty: 'ไม่มีไฟล์ลายเซ็นในแฟ้มคดี' }],
    },
    {
      no: 'เอกสารผนวก',
      title: 'เอกสารผนวกที่อ้างถึงในคำขอ',
      slots: [
        { label: 'ภาคผนวก ง พิกัดศุลกากร รหัสสถิติ การยกเว้นภาษี', files: AD1022_56_ANNEX_A },
        { label: 'ภาคผนวก โบรชัวร์', files: AD1022_56_BROCHURE },
        { label: 'ข้อมูลประกอบ ส่วนที่ 4-5', files: AD1022_56_DATA },
      ],
    },
    {
      no: 'ส่วนที่ 5',
      title: 'เอกสารอื่น ๆ ที่แนบประกอบ',
      slots: [{ label: 'เอกสารประกอบอื่นๆ', files: ['250224 China & Korea Dumping Rate_To DFT.xlsx', '250324 เอกสารประกอบส่วนที่ 4-5 GL มูลค่าปกติ ราคาส่งออก_Confidential.docx'] }],
    },
  ],
  ad102257: [
    {
      no: 'ส่วนที่ 1',
      title: 'ข้อมูลผู้ยื่นคำขอ (1.2)',
      slots: [
        { label: '(1) หนังสือรับรองบริษัท', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
        { label: '(2) งบการเงินที่ผู้สอบบัญชีรับอนุญาตรับรอง', files: ['FS_TH_NS BlueScope (Thailand) on 30 June 2022.pdf'] },
        { label: '(3) หนังสือมอบอำนาจ', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
        { label: '(4) รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
      ],
    },
    {
      no: 'ส่วนที่ 2',
      title: 'ทบทวนการเรียกเก็บอากร · พยานหลักฐาน',
      slots: [{ label: 'พยานหลักฐานประกอบการทบทวนการเรียกเก็บอากร', files: AD1022_57_EVIDENCE }],
    },
    {
      no: 'ส่วนที่ 3',
      title: 'ยุติการเรียกเก็บอากร',
      slots: [],
      note: 'ผู้ยื่นขอให้เรียกเก็บอากรต่อตามส่วนที่ 2 จึงไม่มีการยื่นยุติในส่วนนี้',
    },
    {
      no: 'ส่วนที่ 4',
      title: 'คำรับรองและลงนาม',
      slots: [{ label: 'ลายเซ็นผู้มีอำนาจกระทำการแทน (นายจิรพล ยิ่งสิทธิสวัสดิ์)', files: [], empty: 'ไม่มีไฟล์ลายเซ็นในแฟ้มคดี' }],
    },
    {
      no: 'ส่วนที่ 5',
      title: 'เอกสารอื่น ๆ ที่แนบประกอบ',
      slots: [{ label: 'เอกสารประกอบอื่นๆ', files: AD1022_57_OTHER }],
    },
  ],
  ad1005: [
    {
      no: 'ส่วนที่ 1',
      title: 'ข้อมูลผู้ยื่นคำขอ (1.2)',
      slots: [
        { label: '(1) หนังสือรับรองบริษัท', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
        { label: '(2) งบการเงิน · ผู้ยื่นรายที่ 1 บมจ. สหวิริยาสตีลอินดัสตรี', files: ["FS SSI_'25.pdf"] },
        { label: '(2) งบการเงิน · ผู้ยื่นรายที่ 2 บมจ. จี สตีล', files: ['FS GST 2025 Th.pdf'] },
        { label: '(3) หนังสือมอบอำนาจ · ผู้ยื่นรายที่ 1', files: ['หนังสือมอบอำนาจ SSI.pdf'] },
        { label: '(3) หนังสือมอบอำนาจ · ผู้ยื่นรายที่ 2', files: ['หนังสือมอบอำนาจ G.pdf'] },
        { label: '(4) รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
      ],
    },
    {
      no: 'ส่วนที่ 2',
      title: 'ทบทวนการเรียกเก็บอากร · พยานหลักฐาน',
      slots: [{ label: 'พยานหลักฐานประกอบการทบทวนการเรียกเก็บอากร', files: AD1005_EVIDENCE }],
    },
    {
      no: 'ส่วนที่ 3',
      title: 'ยุติการเรียกเก็บอากร',
      slots: [],
      note: 'ผู้ยื่นขอให้เรียกเก็บอากรต่อตามส่วนที่ 2 จึงไม่มีการยื่นยุติในส่วนนี้',
    },
    {
      no: 'ส่วนที่ 4',
      title: 'คำรับรองและลงนาม',
      slots: [{ label: 'ลายเซ็นผู้ยื่นคำขอ', files: [], empty: 'ไม่มีไฟล์ลายเซ็นในแฟ้มคดี' }],
    },
    {
      no: 'ส่วนที่ 5',
      title: 'เอกสารอื่น ๆ ที่แนบประกอบ',
      slots: [
        {
          label: 'เอกสารประกอบอื่นๆ',
          files: ['เอกสารประกอบแบบ ปร.3_AD 14 ประเทศ_ต่ออายุ 2569 ฉบับเปิดเผย.docx', 'หนังสือนำส่งคำขอทบทวน HRC 14 ประเทศ - ลงรับ.pdf'],
        },
      ],
    },
  ],
  ac1001: [
    {
      no: 'ส่วนที่ 1',
      title: 'ข้อมูลผู้ยื่นคำขอ (1.1)',
      slots: [
        { label: '(1) หนังสือรับรองบริษัท', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
        { label: '(2) รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย · SSI', files: ['SSI-เอกสารแนบ production.pdf'] },
        { label: '(2) รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย · G Steel', files: ['ข้อมูลปริมาณการผลิต - Gsteel.pdf'] },
        { label: '(2) รายการและปริมาณสินค้าที่ผลิตและ/หรือจำหน่าย · GJS', files: ['ข้อมูลปริมาณการผลิต - GJS.pdf'] },
      ],
    },
    {
      no: 'ส่วนที่ 2',
      title: 'มาตรการที่มีการหลบเลี่ยง (AD1018)',
      slots: [{ label: 'ประกาศเรียกเก็บหลักประกันอากร จีน และมาเลเซีย พ.ศ. 2565', files: ['สิ่งที่ส่งมาด้วย 2.2 (เรียกเก็บหลักประกันอากร จีน มาเลเซีย 2565).pdf'] }],
    },
    {
      no: 'ส่วนที่ 3',
      title: 'การหลบเลี่ยงมาตรการตอบโต้',
      slots: [
        { label: '3.2 พิกัดอัตราศุลกากรของสินค้าที่ถูกพิจารณา', files: ['สิ่งที่ส่งมาด้วย 3 (HS Code AC CN).pdf', 'สิ่งที่ส่งมาด้วย 3 (HS Code AC CN).xlsx', 'สิ่งที่ส่งมาด้วย 3.1 (2560-2564).pdf', 'สิ่งที่ส่งมาด้วย 3.2 (2565-2569).pdf'] },
        { label: '3.3 รูปแบบการหลบเลี่ยง · มาตรฐานและชั้นคุณภาพ', files: ['สิ่งที่สงมาด้วย 7 (มาตรฐานและชั้นคุณภาพ).pdf'] },
        { label: '3.5 การบั่นทอนราคา · ค่าขนส่งในประเทศ', files: ['ค่าขนส่งในประเทศ บางสะพาน-กรุงเทพฯ.pdf'] },
      ],
    },
    {
      no: 'ส่วนที่ 4',
      title: 'รายละเอียดสินค้าที่ถูกพิจารณา',
      slots: [{ label: 'พิกัดเหล็กและเหล็กกล้า ตอนที่ 72', files: ['ตอนที่ 72 พิกัดเหล็กและเหล็กกล้า.pdf'] }],
    },
    {
      no: 'ส่วนที่ 5',
      title: 'ผู้มีส่วนได้เสียอื่น',
      slots: [{ label: '5.1 รายชื่อผู้นำเข้า', files: ['สิ่งที่ส่งมาด้วย 9 รายชื่อผู้เนำเข้า.pdf'] }],
    },
    {
      no: 'เอกสารผนวก',
      title: 'เอกสารผนวก ก. ข. ค.',
      slots: [
        { label: 'เอกสารผนวก ข. ส่วนที่ 1', files: ['ภาคผนวก ข ส่วนที่ 1 (2.12.65).docx'] },
        { label: 'เอกสารผนวก ข. ส่วนที่ 3', files: ['เอกสารภาคผนวก ข ส่วนที่ 3.pdf'] },
        { label: 'เอกสารผนวก ค. หนังสือมอบอำนาจ', files: [], empty: 'ยังไม่มีไฟล์ในแฟ้มคดี' },
      ],
    },
    {
      no: 'คำรับรอง',
      title: 'คำรับรองและลงนาม',
      slots: [{ label: 'ลายเซ็นผู้ยื่นคำขอ', files: [], empty: 'ไม่มีไฟล์ลายเซ็นในแฟ้มคดี' }],
    },
    {
      no: 'เอกสารอื่น',
      title: 'เอกสารอื่น ๆ ที่แนบประกอบ',
      slots: [{ label: 'หนังสือนำส่งคำขอ ครั้งที่ 3 (Sup 2)', files: ['นส. นำส่ง.pdf'] }],
    },
  ],
};
