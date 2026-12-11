/** ข้อมูลแบบคำขอ SG ตัวอย่างฝั่งผู้ยื่น — จากแฟ้มจริง SG1008 / SG1006 */

export type SgContact = { name: string; address: string; phone: string; fax: string; note: string };
export type SgRelated = { producer: string; importer: string; exporter: string; link: string; volume: string };
export type SgProducer = { name: string; cells: Record<string, string> };
export type SgYear = { key: string; label: string };

export type SgSample = {
  filing: 'self' | 'all' | 'some';
  years: SgYear[];
  company: string;
  nationality: string;
  address: string;
  phone: string;
  fax: string;
  principal: string;
  principalAddress: string;
  principalPhone: string;
  principalFax: string;
  priorAid: string;
  tradeName: string;
  scienceName: string;
  hsCode: string;
  duty: string;
  physical: string;
  standard: string;
  process: string;
  channel: string;
  endUser: string;
  nonTariff: string;
  origin: string;
  exporterCountry: string;
  samePoint: string;
  differentPoint: string;
  unitImport: string;
  unitDemand: string;
  unitPerformance: string;
  trend: string;
  injury: string;
  provisional: string;
  advantage: string;
  plan: string;
  signer: string;
  roleTitle: string;
  signedDate: string;
  importQty: Record<string, string>;
  importChange: Record<string, string>;
  demandQty: Record<string, string>;
  demandChange: Record<string, string>;
  industry: Record<string, string>;
  related: SgRelated[];
  contacts: Record<string, SgContact[]>;
  producers: SgProducer[];
  files: Record<string, string[]>;
};

const blank = (): SgContact => ({ name: '', address: '', phone: '', fax: '', note: '' });

function metric(cells: Record<string, string>, key: string, values: [string, string, string, string, string, string]): void {
  const years = ['y5', 'y4', 'y3', 'y2', 'y1', 'now'] as const;
  years.forEach((year, i) => {
    cells[`${key}|${year}`] = values[i];
  });
}

const PERF_KEYS = [
  'sales',
  'share',
  'output',
  'capacity',
  'productivity',
  'profit',
  'employment',
  'stock',
  'export',
] as const;

function fillAllMetrics(
  values: Partial<Record<(typeof PERF_KEYS)[number], [string, string, string, string, string, string]>>,
  fallback = '-',
): Record<string, string> {
  const cells: Record<string, string> = {};
  for (const key of PERF_KEYS) {
    metric(cells, key, values[key] ?? [fallback, fallback, fallback, fallback, fallback, fallback]);
  }
  return cells;
}

function confidentialCells(label = 'ข้อมูลลับ (ฉบับเปิดเผย)'): Record<string, string> {
  return fillAllMetrics({}, label);
}

/** SG1008 — พอลิโพรพิลีน (คำขอฉบับสมบูรณ์ ส.ค. 2568) */
export const sg1008Sample: SgSample = {
  filing: 'all',
  years: [
    { key: 'now', label: 'ปี 2567 (ม.ค.–ก.ย.)' },
    { key: 'y1', label: 'ปี 2566' },
    { key: 'y2', label: 'ปี 2565' },
    { key: 'y3', label: 'ปี 2564' },
    { key: 'y4', label: 'ปี 2563' },
    { key: 'y5', label: 'ปี 2562 (ปีฐาน)' },
  ],
  company: 'บริษัท เอ็ชเอ็มซี โปลีเมอส์ จำกัด / บริษัท ไทยโพลิเอททีลีน จำกัด / บริษัท ไออาร์พีซี จำกัด (มหาชน)',
  nationality: 'ไทย',
  address:
    'HMC: ชั้น 20 อาคารสาธรซิตี้ทาวเวอร์ 175 ถนนสาทรใต้ แขวงทุ่งมหาเมฆ เขตสาทร กรุงเทพฯ 10120\nTPE: 10 ถนนไอ-หนึ่ง ต.มาบตาพุด อ.เมืองระยอง จ.ระยอง 21150\nIRPC: 555/2 ศูนย์เอนเนอร์ยี่คอมเพล็กซ์ อาคารบี ชั้น 6 ถนนวิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900',
  phone: '02-636-2000 (ผ่านผู้รับมอบอำนาจ Baker & McKenzie)',
  fax: '02-636-2111',
  principal: 'บริษัท เบเคอร์ แอนด์ แม็คเค็นซี่ จำกัด',
  principalAddress: '195 อาคารวัน แบงค็อก ทาวเวอร์ 4 ชั้น 30–33 ถนนวิทยุ แขวงลุมพินี เขตปทุมวัน กรุงเทพฯ 10330',
  principalPhone: '02-636-2000',
  principalFax: '02-636-2111',
  priorAid: 'ในช่วง 1 ปีที่ผ่านมาผู้ยื่นคำขอไม่ได้ยื่นคำขอให้รัฐบาลกำหนดมาตรการช่วยเหลือแต่อย่างใด',
  tradeName: 'โพลิโพรพิลีน (Polypropylene หรือ PP)',
  scienceName: 'Poly(1-methylethylene)',
  hsCode:
    '39021030001, 39021030090, 39021040001, 39021040090, 39021090001, 39021090090, 39023030001, 39023030090, 39023090001, 39023090090, 39029090000',
  duty: 'ร้อยละ 3 และ 5 (ยกเว้นประเทศ FTA เมื่อคุณสมบัติครบถ้วน)',
  physical:
    'โพลิเมอร์ของโพรพิลีนหรือของโอลีฟินอื่น ๆ ในลักษณะขั้นปฐม / โพลิโพรพิลีน / โพรพิลีนโคโพลิเมอร์ ที่เป็นเม็ด เพลเลต เม็ดกลม เกล็ด ชิ้น รวมเม็ดพลาสติกโพลิโพรพิลีนเรซิ่นและคอมปาวด์',
  standard:
    'ผู้ผลิตในประเทศส่วนใหญ่ได้รับ มอก. 1306-2566, มอก. 655 และ/หรือ มอก. 656 และใช้อ้างอิง ASTM Standard ร่วมด้วย ส่วนผู้ผลิตสินค้านำเข้าส่วนใหญ่ใช้อ้างอิง ASTM',
  process:
    'เม็ดพลาสติกโพลิโพรพิลีนเป็นผลิตภัณฑ์ปิโตรเคมีขั้นปลาย ผลิตจากกระบวนการพอลิเมอไรเซชันของก๊าซโพรพิลีนโดยมีตัวเร่งปฏิกิริยา สภาวะการผลิตแตกต่างกันตามเกรด นำไปผลิตบรรจุภัณฑ์ วัสดุก่อสร้าง ชิ้นส่วนยานยนต์และไฟฟ้า สิ่งทอ การแพทย์ และระบบท่อ',
  channel: 'จำหน่ายโดยตรงแก่ผู้ใช้ และ/หรือจำหน่ายผ่านผู้แทนจำหน่าย/ตัวแทนจำหน่าย',
  endUser:
    'บรรจุภัณฑ์ (Food and Non-Food) สิ่งทอที่ทนทาน การใช้งานทางการแพทย์ วัสดุก่อสร้าง ระบบท่อ ชิ้นส่วนยานยนต์และไฟฟ้า เฟอร์นิเจอร์ และของใช้ภายในบ้าน',
  nonTariff: 'ไม่มีมาตรการที่ไม่ใช่ภาษีเฉพาะสำหรับสินค้าที่ถูกพิจารณา',
  origin: 'ทุกประเทศ',
  exporterCountry: 'ทุกประเทศ — แหล่งสำคัญ: จีน เกาหลีใต้ สิงคโปร์ ซาอุดีอาระเบีย สหรัฐอาหรับเอมิเรตส์',
  samePoint: 'มีความเหมือนกันทุกประการ ทั้งชื่อทางการค้า ชื่อทางวิทยาศาสตร์ พิกัด ลักษณะทางกายภาพ/เคมี และการใช้งาน',
  differentPoint: 'มีความเหมือนกันทุกประการ',
  unitImport: 'ตัน',
  unitDemand: 'ตัน',
  unitPerformance: 'ดัชนี (ปี 2562 = 100)',
  trend:
    'ปริมาณนำเข้า PP ปี 2562 = 243,350 ตัน → ปี 2566 = 390,583 ตัน (+60.50% จากปีฐาน) CAGR จากปี 2563 ≈ 19.60% ช่วง ม.ค.–ก.ย. 2567 = 351,764 ตัน (+18.09% YoY) สาเหตุหลัก overcapacity โลก เศรษฐกิจชะลอตัว และปัจจัยภูมิรัฐศาสตร์',
  injury:
    'ปริมาณขายในประเทศลดลงราว 9% ใน 5 ปี ส่วนแบ่งตลาดลดลงต่อเนื่อง กำลังการผลิตใช้จริงและกำไรลดลงจนขาดทุนปี 2566–2567 การจ้างงานยังพยายามรักษาไว้แต่ต้นทุนสูงขึ้น สินค้าคงเหลือเพิ่มและการส่งออกช่วยพยุงได้น้อย — สะท้อนความเสียหายจากนำเข้าที่เพิ่มขึ้นอย่างมีนัยสำคัญ',
  provisional:
    'ขอให้พิจารณาใช้มาตรการปกป้องชั่วคราวระหว่างไต่สวน เนื่องจากนำเข้าเพิ่มขึ้นอย่างรวดเร็วและผลประกอบการอุตสาหกรรมภายในขาดทุนต่อเนื่อง',
  advantage:
    'แผนปรับตัวของอุตสาหกรรมภายในเป็นข้อมูลลับในฉบับเปิดเผย — โดยภาพรวมผู้ผลิตในประเทศได้เปรียบด้านระยะเวลาส่งมอบและการบริการใกล้ตลาด แต่เสียเปรียบด้านต้นทุนและการแข่งขันกับสินค้านำเข้าที่เพิ่มขึ้น',
  plan:
    'แผนปรับตัวครอบคลุมการลดต้นทุนการผลิต พัฒนาประสิทธิภาพบริหารจัดการ และลงทุน R&D (แนบแผน HMC / TPE / IRPC) ทั้งนี้ได้รับมติสนับสนุนจากกลุ่มอุตสาหกรรมปิโตรเคมี สภาอุตสาหกรรมแห่งประเทศไทย ครั้งที่ 6/2567 เมื่อ 17 ธ.ค. 2567',
  signer: 'ผู้รับมอบอำนาจ บริษัท เบเคอร์ แอนด์ แม็คเค็นซี่ จำกัด',
  roleTitle: 'ผู้รับมอบอำนาจของผู้ยื่นคำขอ',
  signedDate: '15/08/2568',
  importQty: {
    y5: '243,350.00',
    y4: '228,365.00',
    y3: '288,122.00',
    y2: '313,356.00',
    y1: '390,583.00',
    now: '351,764.00',
  },
  importChange: {
    y5: 'ปีฐาน',
    y4: '-6.16%',
    y3: '+26.17%',
    y2: '+8.76%',
    y1: '+24.65%',
    now: '+18.09%',
  },
  demandQty: {
    y5: '1,516,405.24',
    y4: '1,438,380.62',
    y3: '1,532,032.22',
    y2: '1,595,815.64',
    y1: '1,553,156.34',
    now: '1,214,104.66',
  },
  demandChange: {
    y5: 'ปีฐาน',
    y4: '-5.15%',
    y3: '+6.51%',
    y2: '+4.16%',
    y1: '-2.67%',
    now: '+2.59%',
  },
  industry: (() => {
    const cells: Record<string, string> = {};
    metric(cells, 'sales', ['100.00', '97.55', '101.20', '90.28', '85.18', '96.45']);
    metric(cells, 'share', ['100.00', '97.61', '101.21', '90.35', '78.23', '97.00']);
    metric(cells, 'output', ['100.00', '97.55', '101.20', '90.28', '85.18', '96.45']);
    metric(cells, 'capacity', ['100.00', '97.61', '101.21', '90.35', '78.23', '97.00']);
    metric(cells, 'productivity', ['100.00', '99.48', '99.22', '99.09', '100.03', '100.39']);
    metric(cells, 'profit', ['100.00', '43.73', '125.70', '5.93', '-52.82', '31.41']);
    metric(cells, 'employment', ['100.00', '108.96', '133.54', '135.63', '133.13', '99.69']);
    metric(cells, 'stock', ['100.00', '98.97', '114.91', '85.28', '89.86', '110.29']);
    metric(cells, 'export', ['100.00', '99.06', '100.52', '79.78', '73.61', '93.38']);
    return cells;
  })(),
  related: [
    {
      producer: 'HMC / TPE / IRPC',
      importer: '-',
      exporter: '-',
      link: 'ไม่ปรากฏว่าผู้ยื่นคำขอเป็นผู้นำเข้าสินค้าที่ถูกพิจารณา หรือเกี่ยวข้องกับผู้ส่งออกสินค้าที่ถูกพิจารณา',
      volume: '-',
    },
  ],
  contacts: {
    '3.1': [
      { name: 'Sinopec Jiujiang Company (จีน)', address: 'No. 228, Binjiang East Road, Jiujiang City, Jiangxi, China 332004', phone: '+86 792 8492114', fax: '+86 792 8617005', note: 'sinopec.com' },
      { name: 'Sinopec Maoming Petrochemical Company (จีน)', address: 'No. 9, Shuangshan Si Road, Maoming City, Guangdong, China 525000', phone: '+86 668 2264248', fax: '+86 668 2269317', note: 'ผู้ส่งออกรายสำคัญ' },
      { name: 'Sinopec Tianjin Company (จีน)', address: 'No. 160, Beiweidi Road (West), Binhai New Area, Tianjin, China 300271', phone: '+86 226 3806666', fax: '+86 222 5991000', note: '' },
      { name: 'PetroChina Company Limited (จีน)', address: 'No. 9, Dongzhimen North Street, Dongcheng District, Beijing, China 100007', phone: '+86 105 9982622', fax: '-', note: '' },
      { name: 'Lotte Chemical Corporation (เกาหลีใต้)', address: 'เกาหลีใต้', phone: '-', fax: '-', note: 'ผู้ส่งออกรายสำคัญ' },
      { name: 'LG Chem Ltd. (เกาหลีใต้)', address: 'เกาหลีใต้', phone: '-', fax: '-', note: '' },
      { name: 'ExxonMobil Asia Pacific Pte Ltd (สิงคโปร์)', address: '150 Beach Road, #10-00 Gateway West, Singapore 189720', phone: '-', fax: '-', note: '' },
      { name: 'The Polyolefin Company (Singapore) Pte Ltd', address: 'สิงคโปร์', phone: '-', fax: '-', note: '' },
      { name: 'Saudi Basic Industries Corporation (ซาอุดีอาระเบีย)', address: 'ซาอุดีอาระเบีย', phone: '-', fax: '-', note: 'SABIC' },
      { name: 'Abu Dhabi Polymers Company Ltd. — Borouge (UAE)', address: 'สหรัฐอาหรับเอมิเรตส์', phone: '-', fax: '-', note: '' },
    ],
    '3.2': [
      { name: 'บริษัท แกรนด์ สยาม คอมโพสิต จำกัด', address: '5 นิคมอุตสาหกรรมมาบตาพุด ไอ 1 ต.มาบตาพุด อ.เมืองระยอง จ.ระยอง 21150', phone: '+66 2 586 2517', fax: '-', note: 'gsc.co.th' },
      { name: 'บริษัท อินะบาตะ ไทย จำกัด', address: '191 สีลมคอมเพล็กซ์ ชั้น 14 ถนนสีลม แขวงสีลม เขตบางรัก กรุงเทพฯ 10500', phone: '+66 2 625 3200', fax: '-', note: 'ผู้นำเข้า' },
      { name: 'บริษัท เอ.เจ.พลาสท์ จำกัด (มหาชน)', address: '95 ถนนท่าข้าม แขวงแสมดำ เขตบางขุนเทียน กรุงเทพฯ 10150', phone: '+66 2 415 0035', fax: '-', note: 'ajplast.co.th' },
      { name: 'บริษัท บาเซล แอดวานซ์ โพลีโอลิฟินซ์ (ประเทศไทย) จำกัด', address: '64/17 นิคมฯ อีสเทิร์นซีบอร์ด หมู่ 4 ต.ปลวกแดง อ.ปลวกแดง จ.ระยอง 21140', phone: '+66 38 954 954', fax: '-', note: 'ผู้นำเข้า' },
    ],
    '3.3': [
      { name: 'กลุ่มอุตสาหกรรมปิโตรเคมี สภาอุตสาหกรรมแห่งประเทศไทย', address: 'กรุงเทพมหานคร', phone: '+66 2 345 1005', fax: '-', note: 'ผู้ใช้ประเภท Compounder' },
      { name: 'กลุ่มอุตสาหกรรมพลาสติก สภาอุตสาหกรรมแห่งประเทศไทย', address: 'กรุงเทพมหานคร', phone: '+66 2 315 1006', fax: '-', note: 'ผู้ใช้ประเภท Convertor' },
      { name: 'สมาคมอุตสาหกรรมพลาสติกไทย', address: 'กรุงเทพมหานคร', phone: '+66 2 438 9457-8', fax: '+66 2 863 0802', note: 'สมาคมผู้ใช้' },
    ],
    'annex-a': [
      { name: 'บริษัท เอ็ชเอ็มซี โปลีเมอส์ จำกัด (HMC Polymers)', address: 'ชั้น 20 อาคารสาธรซิตี้ทาวเวอร์ 175 ถนนสาทรใต้ แขวงทุ่งมหาเมฆ เขตสาทร กรุงเทพฯ 10120', phone: '-', fax: '-', note: 'แนบ POA / หนังสือรับรอง / งบการเงิน' },
      { name: 'บริษัท ไทยโพลิเอททีลีน จำกัด (TPE)', address: '10 ถนนไอ-หนึ่ง ต.มาบตาพุด อ.เมืองระยอง จ.ระยอง 21150', phone: '-', fax: '-', note: 'แนบ POA / หนังสือรับรอง / งบการเงิน' },
      { name: 'บริษัท ไออาร์พีซี จำกัด (มหาชน) (IRPC)', address: '555/2 ศูนย์เอนเนอร์ยี่คอมเพล็กซ์ อาคารบี ชั้น 6 ถนนวิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900', phone: '-', fax: '-', note: 'แนบ POA / หนังสือรับรอง / งบการเงิน' },
    ],
    'annex-b1': [blank()],
    'annex-b2': [blank()],
  },
  producers: [
    {
      name: 'อุตสาหกรรมภายในรวม (HMC + TPE + IRPC)',
      cells: fillAllMetrics({
        sales: ['100.00', '97.55', '101.20', '90.28', '85.18', '96.45'],
        share: ['100.00', '97.61', '101.21', '90.35', '78.23', '97.00'],
        output: ['100.00', '97.55', '101.20', '90.28', '85.18', '96.45'],
        capacity: ['100.00', '97.61', '101.21', '90.35', '78.23', '97.00'],
        productivity: ['100.00', '99.48', '99.22', '99.09', '100.03', '100.39'],
        profit: ['100.00', '43.73', '125.70', '5.93', '-52.82', '31.41'],
        employment: ['100.00', '108.96', '133.54', '135.63', '133.13', '99.69'],
        stock: ['100.00', '98.97', '114.91', '85.28', '89.86', '110.29'],
        export: ['100.00', '99.06', '100.52', '79.78', '73.61', '93.38'],
      }),
    },
    { name: 'บริษัท เอ็ชเอ็มซี โปลีเมอส์ จำกัด', cells: confidentialCells() },
    { name: 'บริษัท ไทยโพลิเอททีลีน จำกัด', cells: confidentialCells() },
    { name: 'บริษัท ไออาร์พีซี จำกัด (มหาชน)', cells: confidentialCells() },
  ],
  files: {
    statements: ['HMC 2566.pdf', 'TPE 2566.pdf', 'IRPC 2566.pdf', 'HMC Q3.pdf'],
    cert: ['HMC - CC.pdf', 'TPE - CC.pdf', 'IRPC - CC.pdf'],
    goods: ['Atch 1_HMC_amended1.docx', 'Atch 1_TPE_amended1.docx'],
    catalog: ['HMC_Product Brochure.pdf', 'IRPC_POLIMAXX_BROCHURE.pdf'],
    plan: ['แผนการปรับตัว_HMC Polymers_Submitted.docx', '(24022025) แผนการปรับตัวของ บริษัท ไทยโพลิเอททีลีน จำกัด (final).docx'],
    aCert: ['HMC - CC.pdf', 'TPE - CC.pdf', 'IRPC - CC.pdf'],
    aFinance: ['HMC 2566.pdf', 'TPE 2566.pdf', 'IRPC 2566.pdf'],
    aVolume: ['Support 12_new 5.1 combined calculation.xlsx', 'Support 16_Table 4.1_4.1.1.xlsx'],
    aPower: ['HMC - POA_amended1.pdf', 'TPE - POA_amended1.pdf', 'IRPC - POA_amened1.pdf'],
    other: [
      'Petition_(NON-Confidential) SG-PP.pdf',
      'Application_(Final 15 Aug 2025) (NON-Confidential)_V2.docx',
      'นส. นำส่งคำขอ (ลว 21 ม.ค. 68).pdf',
      'Support 15_(Signed) นส.ขอความอนุเคราะห์ใช้ SG FTI_อธิบดีกรมการค้า.pdf',
      'นส ขอให้แก้ไขเพิ่มเติม_SG_PP.pdf',
      'นส ขอให้แก้ไขเพิ่มเติม ครั้งที่ 2 (SG-PP).pdf',
    ],
  },
};

/** SG1006 — ฟอยล์อะลูมิเนียม (คำขอฉบับสมบูรณ์ พ.ค. 2563 / วาระ คปป.) */
export const sg1006Sample: SgSample = {
  filing: 'some',
  years: [
    { key: 'now', label: 'ม.ค.–ก.ย. 2562' },
    { key: 'y1', label: 'ปี 2561' },
    { key: 'y2', label: 'ปี 2560' },
    { key: 'y3', label: 'ปี 2559' },
    { key: 'y4', label: 'ปี 2558' },
    { key: 'y5', label: 'ปี 2557' },
  ],
  company: 'บริษัท วโรปกรณ์ จำกัด (มหาชน)',
  nationality: 'ไทย',
  address: '181 ถนนสุขุมวิท แขวงคลองเตยเหนือ เขตวัฒนา กรุงเทพฯ 10120',
  phone: '0-2213-2514-7, 0-2231-2544',
  fax: '0-2287-2031',
  principal: 'บริษัท วโรปกรณ์ จำกัด (มหาชน) และบริษัท นิคเคสยามอลูมิเนียม จำกัด',
  principalAddress: 'ตามหนังสือมอบอำนาจแนบคำขอ (ยื่นในนามผู้ผลิตบางส่วนของอุตสาหกรรมภายใน)',
  principalPhone: '0-2213-2514-7',
  principalFax: '0-2287-2031',
  priorAid: 'ไม่ปรากฏการยื่นคำขอมาตรการช่วยเหลืออื่นในช่วง 1 ปีก่อนยื่นคำขอฉบับนี้',
  tradeName: 'ฟอยล์อะลูมิเนียม (Aluminium Foil)',
  scienceName: 'Aluminium foil',
  hsCode: '7607.11.00.000 และ 7607.19.00.090',
  duty: 'Bounded Rate 35% · Applied Rate 3% (7607.11) และ 5% (7607.19) · FTA Rate 0% เมื่อคุณสมบัติครบ',
  physical:
    'ฟอยล์อะลูมิเนียมที่ไม่มีวัสดุรองรับซึ่งความหนาไม่เกิน 0.2 มิลลิเมตร โดยไม่ได้ทำมากกว่าการรีด (7607.11) และที่ทำมากกว่ารีด รวมการเคลือบสี เคมีหรือพิมพ์ (7607.19) ทั้งนี้ไม่รวมฟอยล์บางประเภทตามข้อยกเว้นในคำขอ',
  standard: 'มาตรฐานผลิตภัณฑ์ของประเทศผู้ผลิต/ผู้ส่งออก และมาตรฐานที่ใช้ในประเทศไทยตามการใช้งานปลายทาง',
  process: 'รีดอะลูมิเนียมเป็นฟอยล์ความหนาบาง ตามเกรดและการใช้งานปลายทาง (บรรจุภัณฑ์ ฉนวน อุตสาหกรรม)',
  channel: 'จำหน่ายแก่ผู้ผลิตบรรจุภัณฑ์ ผู้ใช้ในอุตสาหกรรม และตัวแทนจำหน่ายในประเทศ',
  endUser: 'อุตสาหกรรมบรรจุภัณฑ์อาหาร ยา สินค้าอุปโภค และงานฉนวน/อุตสาหกรรม',
  nonTariff: 'ไม่มี',
  origin: 'ทุกแหล่งกำเนิด — แหล่งสำคัญ จีน ญี่ปุ่น มาเลเซีย เกาหลี (>98% ของนำเข้ารวม)',
  exporterCountry: 'สาธารณรัฐประชาชนจีน ญี่ปุ่น มาเลเซีย และสาธารณรัฐเกาหลี',
  samePoint: 'สินค้าชนิดเดียวกันที่ผลิตในประเทศมีลักษณะและการใช้งานทดแทนกันได้กับสินค้านำเข้า',
  differentPoint: 'ความหนา เกรดผิว และการเคลือบอาจแตกต่างตามสเปกผู้ใช้',
  unitImport: 'ตัน',
  unitDemand: 'ตัน',
  unitPerformance: 'ตัน / ร้อยละ / ล้านบาท / คน',
  trend:
    'นำเข้าเพิ่มขึ้นต่อเนื่องจาก 66,433 ตัน (2557) เป็น 94,735 ตัน (2561, +21.61%) และ ม.ค.–ก.ย. 2562 = 82,092 ตัน (+16.56% YoY) สัดส่วนนำเข้าต่อผลผลิตผู้ยื่นสูงมาก ส่วนแบ่งตลาดสินค้านำเข้าเพิ่มเป็น 88.98% ใน ม.ค.–ก.ย. 2562',
  injury:
    'ขณะที่ความต้องการใช้ในประเทศเพิ่ม ยอดขายผู้ยื่นลดลงเหลือ 10,163 ตัน ใน ม.ค.–ก.ย. 2562 (−11.84% YoY) ส่วนแบ่งตลาดผู้ยื่นเหลือ 11.02% อัตราใช้กำลังการผลิตลดเหลือ 35.14% และขาดทุน 184 ล้านบาท ใน ม.ค.–ก.ย. 2562 (เกือบ 300% ของขาดทุนทั้งปี 2561)',
  provisional: 'ขอให้พิจารณาความจำเป็นของมาตรการปกป้องชั่วคราวระหว่างการไต่สวน',
  advantage:
    'ได้เปรียบ: ระยะส่งมอบ 3–5 สัปดาห์ (สั้นกว่านำเข้า 6–8 สัปดาห์) ปริมาณสั่งซื้อขั้นต่ำต่ำกว่า แก้ปัญหา/ส่งทดแทนเร็ว อุปทานเสถียรกว่า สื่อสารง่าย\nเสียเปรียบ: ต้นทุนและการแข่งขันกับปริมาณนำเข้าที่เพิ่มขึ้นอย่างรวดเร็ว โดยเฉพาะหลังมาตรการต่างประเทศ (เช่น Section 232) ดันสินค้าไหลเข้าไทย',
  plan: 'ผู้ยื่นคำขอได้แนบแผนปรับตัวตามแบบคำขอ เพื่อปรับปรุงความสามารถในการแข่งขันกับสินค้านำเข้า (รายละเอียดในคำขอฉบับสมบูรณ์)',
  signer: 'ผู้มีอำนาจลงนาม / ผู้รับมอบอำนาจของบริษัท วโรปกรณ์ จำกัด (มหาชน)',
  roleTitle: 'กรรมการผู้มีอำนาจ',
  signedDate: '08/05/2563',
  importQty: {
    y5: '66,433',
    y4: '70,310',
    y3: '76,833',
    y2: '77,903',
    y1: '94,735',
    now: '82,092',
  },
  importChange: {
    y5: 'ปีฐาน',
    y4: '+5.84%',
    y3: '+9.28%',
    y2: '+1.39%',
    y1: '+21.61%',
    now: '+16.56%',
  },
  demandQty: {
    y5: '80,191',
    y4: '83,699',
    y3: '92,902',
    y2: '93,322',
    y1: '110,101',
    now: '92,255',
  },
  demandChange: {
    y5: 'ปีฐาน',
    y4: '+4.37%',
    y3: '+11.00%',
    y2: '+0.45%',
    y1: '+17.98%',
    now: '+12.56%',
  },
  industry: (() => {
    const cells: Record<string, string> = {};
    metric(cells, 'sales', ['13,758', '13,389', '16,069', '15,419', '15,366', '10,163']);
    metric(cells, 'share', ['17.16%', '16.00%', '17.30%', '16.52%', '13.96%', '11.02%']);
    metric(cells, 'output', ['16,948', '15,817', '18,571', '19,346', '21,401', '15,127']);
    metric(cells, 'capacity', ['39,000', '44,400', '46,600', '48,400', '48,400', '43,050']);
    metric(cells, 'productivity', ['67.26%', '68.77%', '71.25%', '71.66%', '70.57%', '71.41%']);
    metric(cells, 'profit', ['-12', '-73', '41', '52', '-64', '-184']);
    metric(cells, 'employment', ['442', '432', '427', '483', '499', '512']);
    metric(cells, 'stock', ['-', '-', '-', '-', '-', '-']);
    metric(cells, 'export', ['-', '-', '-', '-', '-', '-']);
    return cells;
  })(),
  related: [
    {
      producer: 'บริษัท วโรปกรณ์ จำกัด (มหาชน)',
      importer: '-',
      exporter: '-',
      link: 'ผู้ผลิตในประเทศที่ยื่นคำขอ — ไม่ได้เป็นผู้นำเข้าสินค้าที่ถูกพิจารณาเป็นหลัก',
      volume: 'ผลผลิต ม.ค.–ก.ย. 2562 = 9,933 ตัน',
    },
    {
      producer: 'บริษัท นิคเคสยามอลูมิเนียม จำกัด',
      importer: '-',
      exporter: '-',
      link: 'ผู้ผลิตที่ให้ผู้ยื่นกระทำการแทน',
      volume: 'ผลผลิต ม.ค.–ก.ย. 2562 = 5,194 ตัน',
    },
  ],
  contacts: {
    '3.1': [
      { name: 'Dingsheng Group (จีน)', address: 'สาธารณรัฐประชาชนจีน', phone: '-', fax: '-', note: 'ผู้ส่งออกรายสำคัญ' },
      { name: 'Jiangsu Alcha Aluminium Co., Ltd. (จีน)', address: 'สาธารณรัฐประชาชนจีน', phone: '-', fax: '-', note: '' },
      { name: 'Nanshan Group (จีน)', address: 'สาธารณรัฐประชาชนจีน', phone: '-', fax: '-', note: '' },
      { name: 'Huafon Aluminium Corporation (จีน)', address: 'สาธารณรัฐประชาชนจีน', phone: '-', fax: '-', note: '' },
      { name: 'Wuxi Yinbang Aluminium Co., Ltd. (จีน)', address: 'สาธารณรัฐประชาชนจีน', phone: '-', fax: '-', note: '' },
      { name: 'Granges Aluminium (Shanghai) Co., Ltd. (จีน)', address: 'สาธารณรัฐประชาชนจีน', phone: '-', fax: '-', note: '' },
      { name: 'UACJ Corporation (ญี่ปุ่น)', address: 'ญี่ปุ่น', phone: '-', fax: '-', note: '' },
      { name: 'Kobe Steel, Ltd. (ญี่ปุ่น)', address: 'ญี่ปุ่น', phone: '-', fax: '-', note: '' },
      { name: 'ALUMINIUM COMPANY OF MALAYSIA BERHAD — ALCOM', address: 'มาเลเซีย', phone: '-', fax: '-', note: '' },
      { name: 'Hydro Aluminium Malaysia Sdn. Bhd.', address: 'มาเลเซีย', phone: '-', fax: '-', note: '' },
      { name: 'LOTTE ALUMINIUM (เกาหลี)', address: 'สาธารณรัฐเกาหลี', phone: '-', fax: '-', note: '' },
      { name: 'Sam-A Aluminium Co., Ltd. (เกาหลี)', address: 'สาธารณรัฐเกาหลี', phone: '-', fax: '-', note: '' },
    ],
    '3.2': [
      { name: 'บริษัท ไทย ดิงลี นิว แมททีเรียล จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ผู้นำเข้ารายใหญ่' },
      { name: 'บริษัท โวเลอร์ เฮาส์โฮลด์ โปรดักส์ (ไทยแลนด์) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' },
      { name: 'บริษัท เอส ไอ จี คอมบิบล็อค จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' },
      { name: 'บริษัท ไดกิ้น อินดัสทรีส์ (ประเทศไทย) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' },
      { name: 'บริษัท ดิงเฮง นิว แมททีเรียลส์ จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' },
      { name: 'บริษัท ฟุรุคาวา-สกาย อลูมินัม (ประเทศไทย) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' },
      { name: 'บริษัท ฮูทามากิ (ประเทศไทย) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' },
      { name: 'บริษัท อีโตชู (ไทยแลนด์) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' },
    ],
    '3.3': [
      { name: 'กลุ่มผู้ใช้ฟอยล์อะลูมิเนียม / บรรจุภัณฑ์ในประเทศ', address: 'ตามรายชื่อในแบบคำขอ', phone: '-', fax: '-', note: 'ผู้ใช้ปลายทางบรรจุภัณฑ์และอุตสาหกรรม' },
    ],
    'annex-a': [blank()],
    'annex-b1': [
      { name: 'บริษัท วโรปกรณ์ จำกัด (มหาชน)', address: '181 ถนนสุขุมวิท แขวงคลองเตยเหนือ เขตวัฒนา กรุงเทพฯ 10120', phone: '0-2213-2514-7', fax: '0-2287-2031', note: 'ผลผลิต ม.ค.–ก.ย. 2562 = 9,933 ตัน' },
      { name: 'บริษัท นิคเคสยามอลูมิเนียม จำกัด', address: 'ตามหนังสือรับรองแนบคำขอ', phone: '-', fax: '-', note: 'ผลผลิต ม.ค.–ก.ย. 2562 = 5,194 ตัน · รวมผู้ยื่น 15,127 ตัน (31.20%)' },
    ],
    'annex-b2': [
      { name: 'บริษัท ยูเอซีเจ (ประเทศไทย) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ให้ข้อมูล · ผลผลิตประมาณ 12,350 ตัน' },
      { name: 'บริษัท ไทย ดิงลี นิว แมททีเรียล จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ให้ข้อมูล · ผลผลิตประมาณ 12,000 ตัน' },
      { name: 'บริษัท ดิงเฮง นิวแมททีเรียลส์ จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ให้ข้อมูล · ผลผลิตประมาณ 9,000 ตัน' },
      { name: 'บริษัท ซาครอส (ประเทศไทย) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ไม่ได้ให้ข้อมูลปริมาณ' },
      { name: 'บริษัท แดกซเวลล์ กรุ๊ป (ไทยแลนด์) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ไม่ได้ให้ข้อมูลปริมาณ' },
      { name: 'บริษัท ไทย โตโย อลูมิเนี่ยม แพ็คเกจจิ้ง จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ไม่ได้ให้ข้อมูลปริมาณ' },
      { name: 'บริษัท ทีเอ็นบี อินเตอร์โปรดักส์ จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ไม่ได้ให้ข้อมูลปริมาณ' },
      { name: 'บริษัท วี วี วี เทคโนโลยีส์ (ไทยแลนด์) จำกัด', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ติดต่อไม่ได้ / ไปรษณีย์คืน' },
    ],
  },
  producers: [
    {
      name: 'ผู้ยื่นคำขอรวม (วโรปกรณ์ + นิคเคสยามอลูมิเนียม)',
      cells: fillAllMetrics({
        sales: ['13,758', '13,389', '16,069', '15,419', '15,366', '10,163'],
        share: ['17.16%', '16.00%', '17.30%', '16.52%', '13.96%', '11.02%'],
        output: ['16,948', '15,817', '18,571', '19,346', '21,401', '15,127'],
        capacity: ['39,000', '44,400', '46,600', '48,400', '48,400', '43,050'],
        productivity: ['67.26%', '68.77%', '71.25%', '71.66%', '70.57%', '71.41%'],
        profit: ['-12', '-73', '41', '52', '-64', '-184'],
        employment: ['442', '432', '427', '483', '499', '512'],
        stock: ['-', '-', '-', '-', '-', '-'],
        export: ['-', '-', '-', '-', '-', '-'],
      }),
    },
    {
      name: 'บริษัท วโรปกรณ์ จำกัด (มหาชน)',
      cells: fillAllMetrics({
        output: ['-', '-', '-', '-', '-', '9,933'],
      }),
    },
    {
      name: 'บริษัท นิคเคสยามอลูมิเนียม จำกัด',
      cells: fillAllMetrics({
        output: ['-', '-', '-', '-', '-', '5,194'],
      }),
    },
  ],
  files: {
    statements: ['1. คำขอ (ฉบับเปิดเผย).pdf'],
    cert: [],
    goods: ['รายชื่ออุตสาหกรรมภายใน+ผู้นำเข้า Aluminium Foil ในไทย (พี่กุ้ง).xlsx'],
    catalog: [],
    plan: [],
    bCert: [],
    bFinance: [],
    bVolume: ['รายชื่ออุตสาหกรรมภายใน+ผู้นำเข้า Aluminium Foil ในไทย (พี่กุ้ง).xlsx'],
    bPower: [],
    b2Volume: ['รายชื่ออุตสาหกรรมภายใน+ผู้นำเข้า Aluminium Foil ในไทย (พี่กุ้ง).xlsx'],
    other: [
      '1. คำขอ (ฉบับเปิดเผย).pdf',
      '2.1 แบบสอบถามสำหรับผู้ผลิตในประเทศ.doc',
      '2.2 แบบสอบถามสำหรับผู้นำเข้า-ผู้ใช้ในประเทศ.docx',
      '2.3 แบบสอบถามสำหรับผู้ส่งออกต่างประเทศ.docx',
    ],
  },
};

/** SG1004 — ทบทวนเหล็กแผ่นรีดร้อนไม่เจือครั้งที่ 2 · ไม่ต่ออายุ */
export const sg1004Sample: SgSample = {
  filing: 'all',
  years: [
    { key: 'now', label: 'ปี 2562' },
    { key: 'y1', label: 'ปี 2561' },
    { key: 'y2', label: 'ปี 2560' },
    { key: 'y3', label: 'ปี 2559' },
    { key: 'y4', label: 'ปี 2558' },
    { key: 'y5', label: 'ปี 2557 (ปีฐาน)' },
  ],
  company: 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)',
  nationality: 'ไทย',
  address: 'ตามแบบคำขอต่ออายุมาตรการปกป้อง (แฟ้ม SG1004)',
  phone: 'ตามแบบคำขอ',
  fax: '-',
  principal: 'บริษัท จี สตีล จำกัด (มหาชน)',
  principalAddress: 'ตามหนังสือมอบอำนาจแนบคำขอต่ออายุ',
  principalPhone: '-',
  principalFax: '-',
  priorAid: 'อยู่ระหว่างใช้มาตรการปกป้องเหล็กแผ่นรีดร้อนไม่เจือ ที่ขอทบทวนต่ออายุครั้งที่ 2',
  tradeName: 'เหล็กแผ่นรีดร้อนไม่เจือ',
  scienceName: 'Non-alloy hot-rolled steel',
  hsCode: 'ตามประกาศมาตรการปกป้องเดิม (แฟ้มทบทวนครั้งที่ 2)',
  duty: 'ตามอัตรามาตรการปกป้องเดิมที่ขอต่ออายุ',
  physical: 'เหล็กแผ่นรีดร้อนไม่เจือตามขอบเขตมาตรการปกป้องที่ประกาศไว้เดิม',
  standard: 'มาตรฐานผลิตภัณฑ์เหล็กแผ่นรีดร้อนที่ใช้ในประเทศ',
  process: 'กระบวนการรีดร้อนตามสายการผลิตของผู้ยื่น',
  channel: 'จำหน่ายในประเทศแก่ผู้ใช้และผู้แทนจำหน่าย',
  endUser: 'อุตสาหกรรมต่อเนื่องที่ใช้เหล็กแผ่นรีดร้อนไม่เจือ',
  nonTariff: 'ไม่มี',
  origin: 'ทุกแหล่งกำเนิด',
  exporterCountry: 'ทุกแหล่งกำเนิด',
  samePoint: 'สินค้าชนิดเดียวกันตามขอบเขตมาตรการเดิม',
  differentPoint: '-',
  unitImport: 'ตัน',
  unitDemand: 'ตัน',
  unitPerformance: 'ดัชนี / ตัน',
  trend: 'ข้อมูลแนวโน้มนำเข้าและความจำเป็นของมาตรการตามแบบคำขอต่ออายุ 27/06/2562 และแฟ้มทบทวนครั้งที่ 2',
  injury: 'ผู้ยื่นอ้างความจำเป็นต่ออายุมาตรการเพื่อป้องกันความเสียหายที่อาจเกิดซ้ำแก่อุตสาหกรรมภายใน',
  provisional: 'ไม่ขอมาตรการชั่วคราวเพิ่มในขั้นทบทวน — ใช้กรอบทบทวนต่ออายุตามแฟ้ม',
  advantage: 'ได้เปรียบด้านการส่งมอบในประเทศและการบริการใกล้ตลาด ตามแผนปรับตัวแนบคำขอ',
  plan: 'แนบแผนปรับตัวประกอบคำขอต่ออายุมาตรการปกป้อง (แฟ้ม SG1004)',
  signer: 'ผู้มีอำนาจของบริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)',
  roleTitle: 'ผู้ยื่นคำขอ / ผู้รับมอบอำนาจ',
  signedDate: '27/06/2562',
  importQty: { y5: '-', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  importChange: { y5: 'ปีฐาน', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  demandQty: { y5: '-', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  demandChange: { y5: 'ปีฐาน', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  industry: fillAllMetrics({}, '-'),
  related: [
    {
      producer: 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)',
      importer: '-',
      exporter: '-',
      link: 'ผู้ยื่นคำขอต่ออายุ',
      volume: 'ตามแฟ้มทบทวน',
    },
  ],
  contacts: {
    '3.1': [
      { name: 'ผู้ส่งออกเหล็กแผ่นรีดร้อนไม่เจือ (หลายแหล่ง)', address: 'ทุกแหล่งกำเนิด', phone: '-', fax: '-', note: 'ตามรายชื่อในแฟ้มทบทวน' },
    ],
    '3.2': [{ name: 'ผู้นำเข้าเหล็กแผ่นรีดร้อนในประเทศ', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' }],
    '3.3': [{ name: 'ผู้ใช้ในอุตสาหกรรมต่อเนื่อง', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' }],
    'annex-a': [blank()],
    'annex-b1': [
      {
        name: 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)',
        address: 'ตามแบบคำขอ',
        phone: '-',
        fax: '-',
        note: 'ผู้ยื่น',
      },
    ],
    'annex-b2': [blank()],
  },
  producers: [
    {
      name: 'บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)',
      cells: fillAllMetrics({}, '-'),
    },
  ],
  files: {
    statements: ['แบบคำขอต่ออายุมาตรการปกป้อง 27/06/2562.pdf'],
    cert: [],
    goods: [],
    catalog: [],
    plan: ['แผนปรับตัวเหล็กแผ่นรีดร้อนไม่เจือ.pdf'],
    bCert: [],
    bFinance: [],
    bVolume: [],
    bPower: [],
    b2Volume: [],
    other: ['รายงานการประชุม คปป. เปิดทบทวน 06/01/2563.pdf', 'ประกาศแจ้งผลการทบทวนไม่ต่ออายุมาตรการ.pdf'],
  },
};

/** SG1003 — ทบทวนเหล็กแผ่นรีดร้อนเจือครั้งที่ 2 · ประกาศผลการทบทวน */
export const sg1003Sample: SgSample = {
  filing: 'some',
  years: [
    { key: 'now', label: 'ปี 2561' },
    { key: 'y1', label: 'ปี 2560' },
    { key: 'y2', label: 'ปี 2559' },
    { key: 'y3', label: 'ปี 2558' },
    { key: 'y4', label: 'ปี 2557' },
    { key: 'y5', label: 'ปี 2556 (ปีฐาน)' },
  ],
  company: 'ผู้ผลิตเหล็กแผ่นรีดร้อนเจือในประเทศ',
  nationality: 'ไทย',
  address: 'ตามคำขอทบทวนครั้งที่ 2 ฉบับเปิดเผยแก้ไขครั้งที่ 2',
  phone: 'ตามแบบคำขอ',
  fax: '-',
  principal: 'ผู้รับมอบอำนาจตามแบบคำขอทบทวน',
  principalAddress: 'ตามหนังสือมอบอำนาจแนบคำขอ',
  principalPhone: '-',
  principalFax: '-',
  priorAid: 'อยู่ระหว่างใช้มาตรการปกป้องเหล็กแผ่นรีดร้อนเจือ ที่ขอทบทวนครั้งที่ 2',
  tradeName: 'เหล็กแผ่นรีดร้อนเจืออื่น',
  scienceName: 'Alloy hot-rolled steel',
  hsCode: 'ตามประกาศมาตรการปกป้องเดิม (ทบทวนครั้งที่ 2)',
  duty: 'ตามอัตรามาตรการปกป้องเดิม',
  physical: 'เหล็กแผ่นรีดร้อนเจืออื่นตามขอบเขตมาตรการที่ประกาศไว้',
  standard: 'มาตรฐานผลิตภัณฑ์เหล็กแผ่นรีดร้อนเจือ',
  process: 'กระบวนการรีดร้อนตามสายการผลิตของผู้ยื่น',
  channel: 'จำหน่ายในประเทศ',
  endUser: 'อุตสาหกรรมต่อเนื่อง',
  nonTariff: 'ไม่มี',
  origin: 'ทุกแหล่งกำเนิด',
  exporterCountry: 'ทุกแหล่งกำเนิด — รวมผู้ส่งออกญี่ปุ่นและตุรกีที่ได้รับหนังสือแจ้งผล',
  samePoint: 'สินค้าชนิดเดียวกันตามขอบเขตมาตรการเดิม',
  differentPoint: '-',
  unitImport: 'ตัน',
  unitDemand: 'ตัน',
  unitPerformance: 'ดัชนี / ตัน',
  trend: 'ข้อมูลนำเข้าและความจำเป็นของมาตรการตามคำขอทบทวนครั้งที่ 2 ลงวันที่ 03/07/2561',
  injury: 'ผู้ยื่นอ้างความจำเป็นทบทวนมาตรการ รวมประเด็นถอนชื่ออียิปต์ออกจากรายชื่อประเทศกำลังพัฒนา',
  provisional: 'ดำเนินการในกรอบทบทวนตามแฟ้ม',
  advantage: 'ตามแผนปรับตัวแนบคำขอทบทวน',
  plan: 'แนบแผนปรับตัวประกอบคำขอทบทวนครั้งที่ 2',
  signer: 'ผู้มีอำนาจตามแบบคำขอทบทวน',
  roleTitle: 'ผู้ยื่นคำขอทบทวน',
  signedDate: '03/07/2561',
  importQty: { y5: '-', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  importChange: { y5: 'ปีฐาน', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  demandQty: { y5: '-', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  demandChange: { y5: 'ปีฐาน', y4: '-', y3: '-', y2: '-', y1: '-', now: '-' },
  industry: fillAllMetrics({}, '-'),
  related: [
    {
      producer: 'ผู้ผลิตเหล็กแผ่นรีดร้อนเจือในประเทศ',
      importer: '-',
      exporter: '-',
      link: 'ผู้ยื่นคำขอทบทวน',
      volume: 'ตามแฟ้ม',
    },
  ],
  contacts: {
    '3.1': [
      { name: 'Nippon Steel', address: 'ญี่ปุ่น', phone: '-', fax: '-', note: 'ผู้รับหนังสือแจ้งผลชั้นที่สุด' },
      { name: 'JFE Steel', address: 'ญี่ปุ่น', phone: '-', fax: '-', note: '' },
      { name: 'Kobe Steel', address: 'ญี่ปุ่น', phone: '-', fax: '-', note: '' },
      { name: 'Nisshin Steel', address: 'ญี่ปุ่น', phone: '-', fax: '-', note: '' },
      { name: 'Erdemir', address: 'ตุรกี', phone: '-', fax: '-', note: '' },
    ],
    '3.2': [{ name: 'ผู้นำเข้าเหล็กแผ่นรีดร้อนเจือในประเทศ', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' }],
    '3.3': [{ name: 'ผู้ใช้ในอุตสาหกรรมต่อเนื่อง', address: 'ประเทศไทย', phone: '-', fax: '-', note: '' }],
    'annex-a': [blank()],
    'annex-b1': [
      { name: 'ผู้ผลิตเหล็กแผ่นรีดร้อนเจือในประเทศ', address: 'ประเทศไทย', phone: '-', fax: '-', note: 'ผู้ยื่นทบทวน' },
    ],
    'annex-b2': [blank()],
  },
  producers: [{ name: 'ผู้ผลิตเหล็กแผ่นรีดร้อนเจือในประเทศ', cells: fillAllMetrics({}, '-') }],
  files: {
    statements: ['คำขอทบทวนครั้งที่ 2 ฉบับเปิดเผย แก้ไขครั้งที่ 2 วันที่ 03/07/2561.pdf'],
    cert: [],
    goods: [],
    catalog: [],
    plan: ['แผนปรับตัวเหล็กแผ่นรีดร้อนเจือ.pdf'],
    bCert: [],
    bFinance: [],
    bVolume: [],
    bPower: [],
    b2Volume: [],
    other: [
      'ประกาศเปิดทบทวนและข่าวหนังสือพิมพ์.pdf',
      'ถอนชื่ออียิปต์ออกจากรายชื่อประเทศกำลังพัฒนา.pdf',
      'ประกาศกรมชั้นที่สุด.pdf',
    ],
  },
};

export const sgSamples: Record<string, SgSample> = {
  SG1008: sg1008Sample,
  sg1008: sg1008Sample,
  SG1006: sg1006Sample,
  sg1006: sg1006Sample,
  SG1004: sg1004Sample,
  sg1004: sg1004Sample,
  SG1003: sg1003Sample,
  sg1003: sg1003Sample,
};

export function sgSampleOf(caseCode: string): SgSample | null {
  return sgSamples[caseCode] ?? null;
}
