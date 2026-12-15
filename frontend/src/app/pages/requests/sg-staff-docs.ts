/** เนื้อหาแบบฟอร์ม/เอกสารสายเจ้าหน้าที่ SG — ไม่ปน AD (ทุ่มตลาด / ทตอ. / หลักประกันอากร) */

import { type SgOutcome, sgOutcomeStopsDuty } from './sg-case-flow';

export type SgStaffField = { label: string; value: string; long?: boolean };

export type SgStaffDocCtx = {
  ref: string;
  code: string;
  applicant: string;
  goods: string;
  origins: string;
  filedOn: string;
  completeOn: string;
  status: string;
  law: string;
  board: string;
  signer: string;
  acceptOn: string;
  openOn: string;
  prelimOn: string;
  draftOn: string;
  finalOn: string;
  review?: boolean;
  outcome?: SgOutcome;
  outcomeText?: string;
  hs?: string;
  trend?: string;
  injury?: string;
  injuryVolume?: string;
  injuryPrice?: string;
  injuryPerformance?: string;
  injuryCustoms?: string;
  injuryLink?: string;
};

function f(label: string, value: string, long = false): SgStaffField {
  return long ? { label, value, long: true } : { label, value };
}

function goodsOf(ctx: SgStaffDocCtx): string {
  return ctx.goods.split(' ความหนา')[0];
}

function stopsDuty(ctx: SgStaffDocCtx): boolean {
  if (ctx.outcome) return sgOutcomeStopsDuty(ctx.outcome);
  return /ยุติ|ไม่เปิด|ไม่ต่ออายุ|ไม่ขยาย/.test(`${ctx.status} ${ctx.outcomeText || ''}`);
}

function openVerb(ctx: SgStaffDocCtx): string {
  return ctx.review ? 'เปิดทบทวน' : 'เปิดไต่สวน';
}

function resultNoun(ctx: SgStaffDocCtx): string {
  return ctx.review ? 'ผลการทบทวน' : 'ผลการไต่สวน';
}

function intro(ctx: SgStaffDocCtx): string {
  const g = goodsOf(ctx);
  const ask = ctx.review ? 'คำขอทบทวนมาตรการปกป้อง' : 'คำขอมาตรการปกป้อง';
  return `ตามที่${ctx.applicant} ยื่น${ask}สินค้า${g} แหล่งกำเนิด${ctx.origins || 'ทุกแหล่งกำเนิด'} (เลขที่อ้างอิง ${ctx.ref} / Case ${ctx.code}) เมื่อ ${ctx.filedOn} ฉบับสมบูรณ์ ${ctx.completeOn} และ ${ctx.board} มีมติ${openVerb(ctx)}เมื่อ ${ctx.openOn}`;
}

function injuryBlock(ctx: SgStaffDocCtx): string {
  return [
    ctx.injuryVolume || ctx.trend || 'ปริมาณนำเข้าเพิ่มขึ้นตามข้อเท็จจริงในแฟ้ม',
    ctx.injuryPrice || 'ผลกระทบด้านราคาและส่วนแบ่งตลาดตามแฟ้ม',
    ctx.injuryPerformance || ctx.injury || 'ผลประกอบการอุตสาหกรรมภายในตามแฟ้ม',
    ctx.injuryCustoms || 'ตรวจข้อมูลกรมศุลกากรตามแฟ้มแล้ว',
    ctx.injuryLink || 'ปริมาณนำเข้าและความเสียหายเกิดในช่วงเดียวกันตามแฟ้ม',
  ].join('\n');
}

function openAgenda(ctx: SgStaffDocCtx, forSub: boolean): string {
  const g = goodsOf(ctx);
  const title = ctx.review ? 'ระเบียบวาระพิจารณาคำขอทบทวนมาตรการปกป้อง' : 'ระเบียบวาระพิจารณาคำขอมาตรการปกป้อง';
  return [
    title,
    `สินค้า ${g} แหล่งกำเนิด ${ctx.origins || 'ทุกแหล่งกำเนิด'}`,
    `ผู้ยื่นคำขอ ${ctx.applicant}`,
    `วันที่ยื่น ${ctx.filedOn} · ฉบับสมบูรณ์ ${ctx.completeOn}`,
    forSub
      ? `ข้อเสนอฝ่ายเลขานุการ เห็นควรให้อนุกรรมการไต่สวนมาตรการปกป้องให้ความเห็น แล้วเสนอ ${ctx.board} พิจารณารับคำขอและ${openVerb(ctx)}ตาม ${ctx.law}`
      : `ข้อเสนอฝ่ายเลขานุการ เห็นควรรับคำขอและ${openVerb(ctx)}ตาม ${ctx.law}`,
  ].join('\n');
}

function prelimAgenda(ctx: SgStaffDocCtx): string {
  const g = goodsOf(ctx);
  return [
    `ระเบียบวาระพิจารณา${ctx.review ? 'รับฟังความคิดเห็น / ผลระหว่างทบทวน' : 'ผลการไต่สวนขั้นต้น'} (มาตรการปกป้อง)`,
    `สินค้า ${g} แหล่งกำเนิด ${ctx.origins || 'ทุกแหล่งกำเนิด'}`,
    `ผู้ยื่นคำขอ ${ctx.applicant}`,
    injuryBlock(ctx),
    `ข้อเสนอฝ่ายเลขานุการ เห็นควรเสนอ ${ctx.board} พิจารณาตามแฟ้ม`,
  ].join('\n');
}

function draftAgenda(ctx: SgStaffDocCtx): string {
  const g = goodsOf(ctx);
  return [
    `ระเบียบวาระพิจารณาร่าง${resultNoun(ctx)}ชั้นที่สุด (มาตรการปกป้อง)`,
    `สินค้า ${g} แหล่งกำเนิด ${ctx.origins || 'ทุกแหล่งกำเนิด'}`,
    `ผู้ยื่นคำขอ ${ctx.applicant}`,
    ctx.prelimOn ? `ต่อเนื่องจากขั้นก่อนหน้าเมื่อ ${ctx.prelimOn}` : 'ต่อเนื่องจากการตรวจสอบข้อเท็จจริงและแบบสอบถาม',
    ctx.outcomeText || `สถานะเคส: ${ctx.status}`,
    `ข้อเสนอฝ่ายเลขานุการ เห็นชอบร่างผลและเสนอ ${ctx.board} พิจารณาตามแฟ้ม`,
  ].join('\n');
}

function finalAgenda(ctx: SgStaffDocCtx): string {
  const g = goodsOf(ctx);
  return [
    `ระเบียบวาระพิจารณา${resultNoun(ctx)}ชั้นที่สุด (มาตรการปกป้อง)`,
    `สินค้า ${g} แหล่งกำเนิด ${ctx.origins || 'ทุกแหล่งกำเนิด'}`,
    `ผู้ยื่นคำขอ ${ctx.applicant}`,
    ctx.outcomeText || `ผลตามแฟ้ม: ${ctx.status}`,
    `ข้อเสนอฝ่ายเลขานุการ เห็นชอบผลชั้นที่สุดตามมติ ${ctx.board}`,
  ].join('\n');
}

function resolutionFor(kind: string, ctx: SgStaffDocCtx, phase: 'open-sub' | 'open' | 'prelim' | 'draft' | 'final'): string {
  const g = goodsOf(ctx);
  if (phase === 'open-sub') {
    return `1. คำขอมีความครบถ้วนถูกต้องตามหลักเกณฑ์การยื่นคำขอมาตรการปกป้อง\n2. คำขอมีมูลเกี่ยวกับการนำเข้าที่เพิ่มขึ้นและความเสียหาย\nจึงเสนอ ${ctx.board} พิจารณารับคำขอและ${openVerb(ctx)}`;
  }
  if (phase === 'open') {
    return `1. รับคำขอ${ctx.review ? 'ทบทวน' : ''}มาตรการปกป้องสินค้า${g}\n2. ${openVerb(ctx)}ตาม ${ctx.law}`;
  }
  if (phase === 'prelim') {
    return stopsDuty(ctx)
      ? `เห็นชอบข้อเท็จจริงขั้นกลางตามแฟ้ม และให้จัดทำร่าง${resultNoun(ctx)}ชั้นที่สุดต่อไป (ไม่กำหนดมาตรการปกป้องชั่วคราว)`
      : `เห็นชอบข้อเท็จจริงขั้นกลาง และเสนอ ${ctx.board} พิจารณาความจำเป็นของมาตรการปกป้องชั่วคราว (ถ้ามี)`;
  }
  if (phase === 'draft') {
    if (ctx.outcome === 'terminate') return `เห็นชอบร่าง${resultNoun(ctx)} โดยเสนอให้ยุติการไต่สวนตามแฟ้มเคส ${ctx.code}`;
    if (ctx.outcome === 'no-renew') return `เห็นชอบร่าง${resultNoun(ctx)} โดยเสนอไม่ต่ออายุมาตรการปกป้องสินค้า${g}`;
    if (ctx.outcome === 'continue') return `เห็นชอบร่าง${resultNoun(ctx)} ตามข้อเท็จจริงในแฟ้ม (รวมประเด็นปรับรายชื่อ/เงื่อนไข) และเปิดรับความเห็น`;
    return `เห็นชอบร่าง${resultNoun(ctx)}ชั้นที่สุด และเปิดรับความเห็นจากผู้มีส่วนได้เสีย`;
  }
  if (ctx.outcome === 'terminate') {
    return `เห็นชอบ${resultNoun(ctx)}ชั้นที่สุด ให้ยุติการไต่สวนสินค้า${g} ตามมติ ${ctx.board} — ไม่กำหนดมาตรการปกป้อง`;
  }
  if (ctx.outcome === 'no-renew') {
    return `เห็นชอบ${resultNoun(ctx)}ชั้นที่สุด ไม่ต่ออายุมาตรการปกป้องสินค้า${g} ตามมติ ${ctx.board}`;
  }
  if (ctx.outcome === 'continue') {
    return `เห็นชอบ${resultNoun(ctx)}ชั้นที่สุดตามแฟ้มเคส ${ctx.code}: ${ctx.outcomeText || ctx.status}`;
  }
  return `เห็นชอบ${resultNoun(ctx)}ชั้นที่สุด และให้กำหนด/ใช้มาตรการปกป้องตามอัตรา/ระยะเวลาที่ที่ประชุมกำหนด`;
}

function meetingFields(
  kind: string,
  ctx: SgStaffDocCtx,
  meetOn: string,
  agenda: string,
  resolution: string,
  body: string,
): SgStaffField[] {
  if (kind.startsWith('วาระการประชุม') || kind.startsWith('มติที่ประชุม') || kind.startsWith('รายงานการประชุม')) {
    return [
      f('ครั้งที่', '—'),
      f('วันที่ประชุม', meetOn),
      f('ระเบียบวาระ', agenda, true),
      f('มติที่ประชุม', resolution, true),
      f('รายงานการประชุม', `ที่ประชุมเมื่อวันที่ ${meetOn} ${body} มติ: ${resolution}`, true),
    ];
  }
  if (kind.startsWith('Chairman')) {
    return [
      f('วันที่', meetOn),
      f('เรื่อง', kind.includes('ผลขั้นต้น') ? 'Chairman’s Note ผลขั้นต้น (SG)' : kind.includes('ร่าง') ? 'Chairman’s Note ร่างผลสิ้นสุด (SG)' : kind.includes('ผลสิ้นสุด') || kind.includes('ชั้นที่สุด') ? 'Chairman’s Note ผลสิ้นสุด (SG)' : 'Chairman’s Note เปิดไต่สวน (SG)'),
      f('เนื้อความ', `${agenda}\n\nประเด็นเน้น: ปริมาณนำเข้าที่เพิ่มขึ้น ความเสียหายของอุตสาหกรรมภายใน และทางเลือกมาตรการตาม พ.ร.บ. มาตรการปกป้องฯ`, true),
      f('ลงชื่อ', ctx.signer),
    ];
  }
  return [];
}

function letterShell(kind: string, ctx: SgStaffDocCtx, on: string, subject: string, to: string, body: string): SgStaffField[] {
  const memo = /^(บันทึก|วาระ|มติ|รายงาน|Chairman|ขออนุมัติ)/u.test(kind) || kind.includes('บันทึกเสนอ') || kind.includes('ขออนุมัติบรรจุ');
  if (memo) {
    return [
      f('ส่วนราชการ', 'กองปกป้องและตอบโต้ทางการค้า กลุ่ม SG โทร. ๐๒-๕๔๗-๔๘๕๗'),
      f('ที่', `ปค ${ctx.ref}`),
      f('วันที่', on),
      f('เรื่อง', subject || kind),
      f('เรียน', to),
      f('เนื้อความ', body, true),
      f('ลงชื่อ', ctx.signer),
    ];
  }
  return [
    f('ที่', `ปค ${ctx.ref}`),
    f('วันที่', on),
    f('เรื่อง', subject || kind),
    f('เรียน', to),
    f('เนื้อความ', body, true),
    f('ลงชื่อ', ctx.signer),
  ];
}

function addressee(kind: string, ctx: SgStaffDocCtx): string {
  if (kind.includes('กม.')) return 'ผู้อำนวยการกองกฎหมาย';
  if (kind.includes('ราชกิจจา')) return 'ผู้อำนวยการสำนักพิมพ์คณะรัฐมนตรีและราชกิจจานุเบกษา';
  if (kind.includes('สล.')) return 'เลขานุการกรมการค้าต่างประเทศ';
  if (kind.includes('ปลัด') || kind.includes('รมว.')) return 'ปลัดกระทรวงพาณิชย์';
  if (kind.includes('อธ.')) return 'อธิบดีกรมการค้าต่างประเทศ';
  if (kind.includes('สถานทูตไทย')) return 'สถานเอกอัครราชทูตไทย';
  if (kind.includes('สถานทูต') || kind.includes('รัฐบาล')) return 'สถานเอกอัครราชทูตประเทศที่เกี่ยวข้อง';
  if (kind.includes('ผู้ส่งออก')) return 'ผู้ส่งออกที่เกี่ยวข้อง';
  if (kind.includes('สพต') || kind.includes('สคต')) return 'สำนักงานพาณิชย์ในต่างประเทศ';
  if (kind.includes('ศุลกากร')) return 'อธิบดีกรมศุลกากร';
  if (kind.includes('ผู้นำเข้า')) return 'ผู้นำเข้าและผู้ใช้';
  if (kind.includes('อุตสาหกรรมภายใน')) return 'ผู้ผลิตในประเทศ';
  if (kind.includes('สมาคม')) return 'สมาคมการค้า';
  if (kind.includes('กองคลัง')) return 'ผู้อำนวยการกองคลัง';
  if (kind.includes('แถลงการณ์') || kind.includes('ผู้เข้าร่วม')) return 'ผู้มีส่วนได้เสียที่ขอแถลงการณ์';
  if (kind.includes('Disclosures')) return 'ผู้มีส่วนได้เสีย';
  return ctx.applicant || 'ผู้ยื่นคำขอ';
}

function announceOpen(ctx: SgStaffDocCtx): string {
  const g = goodsOf(ctx);
  return `ประกาศกรมการค้าต่างประเทศ\nเรื่อง การเปิดไต่สวนมาตรการปกป้องสินค้า${g} ที่มีแหล่งกำเนิดจาก${ctx.origins || 'ทุกแหล่งกำเนิด'}\n\n${intro(ctx)}\n${ctx.board} ในการประชุมเมื่อวันที่ ${ctx.openOn} มีมติรับคำขอและเปิดไต่สวนตาม ${ctx.law}\nกรมการค้าต่างประเทศจึงประกาศเปิดการไต่สวน และให้ผู้มีส่วนได้เสียแสดงตนและส่งข้อมูลตามแบบสอบถามภายในระยะเวลาที่กรมกำหนด`;
}

function announcePrelim(ctx: SgStaffDocCtx): string {
  const g = goodsOf(ctx);
  return `ประกาศกรมการค้าต่างประเทศ\nเรื่อง ผลการไต่สวนขั้นต้นมาตรการปกป้องสินค้า${g}\n\n${intro(ctx)}\nกองฯ ประมวลผลจากแบบสอบถามและข้อเท็จจริงในแฟ้มแล้ว พบแนวโน้มนำเข้าที่เพิ่มขึ้นและความเสียหายของอุตสาหกรรมภายในตามที่สรุปไว้\n${injuryBlock(ctx)}\n${stopsDuty(ctx) ? 'ทั้งนี้ เคสนี้ไม่มีการกำหนดมาตรการปกป้องชั่วคราว ระหว่างรอผลชั้นที่สุด' : 'กรมจะแจ้งขั้นตอนถัดไปตามมติ ' + ctx.board}\nผู้มีส่วนได้เสียส่งความเห็นได้ภายในกำหนดที่กรมแจ้ง`;
}

function announceFinal(ctx: SgStaffDocCtx): string {
  const g = goodsOf(ctx);
  if (ctx.outcome === 'terminate' || /ยุติ/.test(ctx.status)) {
    return `ประกาศกรมการค้าต่างประเทศ\nเรื่อง การยุติการไต่สวนมาตรการปกป้องสินค้า${g}\n\n${intro(ctx)}\n${ctx.board} มีมติเมื่อวันที่ ${ctx.finalOn} ให้ยุติการไต่สวนตามแฟ้มเคส ${ctx.code}\nจึงประกาศยุติการไต่สวน — ไม่กำหนดมาตรการปกป้อง และไม่เรียกเก็บอากรปกป้อง`;
  }
  if (ctx.outcome === 'no-renew') {
    return `ประกาศกรมการค้าต่างประเทศ\nเรื่อง แจ้งผลการทบทวนไม่ต่ออายุมาตรการปกป้องสินค้า${g}\n\n${intro(ctx)}\n${ctx.board} มีมติเมื่อวันที่ ${ctx.finalOn} ไม่ต่ออายุมาตรการปกป้องตามแฟ้มเคส ${ctx.code}\n${ctx.outcomeText || ''}`;
  }
  return `ประกาศกรมการค้าต่างประเทศ\nเรื่อง ${resultNoun(ctx)}ชั้นที่สุดมาตรการปกป้องสินค้า${g}\n\n${intro(ctx)}\n${ctx.board} มีมติเมื่อวันที่ ${ctx.finalOn} เห็นชอบผลชั้นที่สุดตามแฟ้มเคส ${ctx.code}\n${ctx.outcomeText || 'กำหนด/ปรับมาตรการตามประกาศแนบท้าย'}`;
}

function analyseBody(kind: string, ctx: SgStaffDocCtx): string {
  if (kind.includes('ตาราง') || kind.includes('Normal Value') || kind.includes('Dumping')) {
    return `ตารางสรุปข้อเท็จจริงมาตรการปกป้อง (SG)\nสินค้า\t${goodsOf(ctx)}\nแหล่งกำเนิด\t${ctx.origins || 'ทุกแหล่งกำเนิด'}\nพิกัด\t${ctx.hs || '—'}\nแนวโน้มนำเข้า\t${ctx.trend || 'ตามแฟ้ม'}\nความเสียหาย\t${ctx.injury || 'ตามแฟ้ม'}\n(ตัวเลขละเอียดอยู่ในฉบับปกปิด)`;
  }
  if (kind.includes('ความเสียหาย') || kind.includes('เหตุสัมพันธ์')) {
    return `${intro(ctx)}\nสรุปความเสียหายและเหตุสัมพันธ์ขั้นต้น\n${injuryBlock(ctx)}`;
  }
  if (kind.includes('AI') || kind.includes('ร่างผล')) {
    return `${intro(ctx)}\nร่าง${resultNoun(ctx)}ขั้นกลาง (AI ช่วยร่าง จากข้อมูลแบบสอบถามและสถิติในแฟ้ม)\n${injuryBlock(ctx)}\n${stopsDuty(ctx) ? 'ข้อเสนอเบื้องต้น: เตรียมร่างผลชั้นที่สุดตามแนวทางในแฟ้ม (ไม่ต่ออายุ/ยุติ)' : 'ข้อเสนอเบื้องต้น: เสนอ ' + ctx.board + ' พิจารณาผลขั้นกลาง'}`;
  }
  if (kind.includes('อธ.')) {
    return `${intro(ctx)}\nกองฯ ขอรายงานผลการวิเคราะห์ขั้นต้นเพื่อทราบ และเห็นควรเสนออนุกรรมการไต่สวนและ ${ctx.board} พิจารณา\n${injuryBlock(ctx)}`;
  }
  return `${intro(ctx)}\nกองฯ นำข้อมูลที่ตรวจสอบแล้วมาวิเคราะห์ปริมาณนำเข้า ส่วนแบ่งตลาด กำลังการผลิต และผลประกอบการของอุตสาหกรรมภายใน เพื่อจัดทำผลการไต่สวนขั้นต้นมาตรการปกป้อง\n${injuryBlock(ctx)}`;
}

/**
 * สร้างฟิลด์เอกสาร SG สำหรับทุก kind ในแพ็กเปิดไต่สวน / ผลขั้นต้น / ร่างผล / ผลสิ้นสุด / ตรวจสถานประกอบการ
 * คืน null เมื่อไม่รู้จัก kind (ให้ caller ใช้เส้นทางเดิม)
 */
export function sgStaffDocFields(
  kind: string,
  ctx: SgStaffDocCtx,
  meta: {
    inquiryStep?: string;
    prelimStep?: string;
    draftStep?: string;
    finalStep?: string;
    visit?: boolean;
  },
): SgStaffField[] | null {
  const g = goodsOf(ctx);
  const base = intro(ctx);

  if (kind.startsWith('คำขอฉบับเปิดเผย')) {
    return [
      f('เรื่อง', 'คำขอให้พิจารณามาตรการปกป้อง (ฉบับเปิดเผย)'),
      f('ผู้ยื่นคำขอ', ctx.applicant),
      f('สินค้า', `${g} แหล่งกำเนิด ${ctx.origins || 'ทุกแหล่งกำเนิด'}${ctx.hs ? ` (${ctx.hs})` : ''}`),
      f('หมายเหตุ', 'ฉบับเปิดเผยนี้ตัดข้อมูลที่เป็นความลับทางการค้าออกแล้ว ส่งให้ผู้มีส่วนได้เสียพร้อมหนังสือแจ้งเปิดไต่สวน', true),
    ];
  }

  if (kind.includes('ข่าวหนังสือพิมพ์')) {
    const english = kind.includes('อังกฤษ');
    return [
      f('วันที่', ctx.openOn),
      f('ภาษา', english ? 'อังกฤษ' : 'ไทย'),
      f('หัวข่าว', english ? 'Department of Foreign Trade Notification — Safeguard' : 'ประกาศกรมการค้าต่างประเทศ — มาตรการปกป้อง'),
      f(
        'เนื้อข่าว',
        english
          ? `The Department of Foreign Trade (DFT) notified the initiation of a safeguard investigation on ${g}. Case ${ctx.code} (Ref. ${ctx.ref}). Gazette/open date: ${ctx.openOn}. Contact: Trade Interests and Remedies Division, DFT.`
          : `กรมการค้าต่างประเทศประกาศเปิดไต่สวนมาตรการปกป้องสินค้า${g} (Case ${ctx.code} เลขที่อ้างอิง ${ctx.ref}) ตั้งแต่วันที่ ${ctx.openOn}\nสอบถามรายละเอียดได้ที่ กองปกป้องและตอบโต้ทางการค้า`,
        true,
      ),
    ];
  }

  if (kind.includes('ขอให้จัดจ้างลงประกาศ') || kind.includes('จัดจ้างลงประกาศเปิดไต่สวน')) {
    return letterShell(
      kind,
      ctx,
      ctx.openOn,
      'ขอให้จัดจ้างลงประกาศเปิดไต่สวนในหนังสือพิมพ์ไทยและอังกฤษ',
      'กองคลัง',
      'ตามประกาศเปิดไต่สวนมาตรการปกป้องที่ลงราชกิจจานุเบกษาแล้ว จึงขอส่งใบนำส่งและข่าวประกาศ (ภาษาไทยและอังกฤษ) เพื่อดำเนินการจัดจ้างลงหนังสือพิมพ์',
    );
  }

  // —— เปิดไต่สวน ——
  if (meta.inquiryStep === 'draftAgenda' || meta.inquiryStep === 'subAgenda' || meta.inquiryStep === 'agenda') {
    const forSub = meta.inquiryStep === 'subAgenda' || meta.inquiryStep === 'draftAgenda';
    const meetOn = meta.inquiryStep === 'agenda' ? ctx.openOn : ctx.acceptOn;
    const agenda = openAgenda(ctx, forSub);
    const resolution = resolutionFor(kind, ctx, forSub ? 'open-sub' : 'open');
    const meet = meetingFields(kind, ctx, meetOn, agenda, resolution, `พิจารณาคำขอมาตรการปกป้องสินค้า${g}`);
    if (meet.length) return meet;
    if (kind.includes('เอกสารแนบ')) {
      return letterShell(
        kind,
        ctx,
        meetOn,
        kind,
        forSub ? 'ประธานคณะอนุกรรมการไต่สวนมาตรการปกป้อง' : `ประธาน ${ctx.board}`,
        `${base}\nเอกสารแนบวาระ\n1. คำขอฉบับสมบูรณ์ ฉบับเปิดเผยและฉบับปกปิด\n2. ผลการตรวจสอบความครบถ้วนวันที่ ${ctx.completeOn}\n3. สถานะอุตสาหกรรมภายใน / ผู้ยื่น\n4. หลักฐานเบื้องต้นเรื่องปริมาณนำเข้าที่เพิ่มขึ้นและความเสียหาย`,
      );
    }
    return letterShell(
      kind,
      ctx,
      meetOn,
      kind.includes('ขออนุมัติ') ? `ขออนุมัติบรรจุระเบียบวาระพิจารณาคำขอมาตรการปกป้อง เสนอ${forSub ? 'อนุกรรมการ' : ctx.board}` : kind,
      forSub ? 'ประธานคณะอนุกรรมการไต่สวนมาตรการปกป้อง' : `ประธาน ${ctx.board}`,
      `${base}\n${agenda}\n\nจึงขออนุมัติบรรจุระเบียบวาระเพื่อพิจารณาในวันที่ ${meetOn}`,
    );
  }

  if (meta.inquiryStep === 'notice' || meta.inquiryStep === 'sign') {
    if (kind.includes('ประกาศ') && !kind.startsWith('บันทึก') && !kind.startsWith('หนังสือ')) {
      return [
        f('ที่', 'กพ. / กองปกป้องและตอบโต้ทางการค้า'),
        f('วันที่', ctx.openOn),
        f('เรื่อง', kind),
        f('เนื้อประกาศ', announceOpen(ctx) + (kind.includes('ที่ลงนามแล้ว') ? `\n\nลงนามแล้ว โดย อธิบดีกรมการค้าต่างประเทศ เมื่อวันที่ ${ctx.openOn}` : ''), true),
        f('ลงชื่อ', ctx.signer),
      ];
    }
    if (kind.startsWith('บันทึกให้ กม.')) {
      return letterShell(kind, ctx, ctx.openOn, 'ขอความอนุเคราะห์ตรวจร่างประกาศเปิดไต่สวนมาตรการปกป้อง', 'ผู้อำนวยการกองกฎหมาย', `${base}\nปค. จัดเตรียมร่างประกาศเปิดไต่สวนและเอกสารท้ายประกาศ ขอให้ กม. ตรวจร่างและแจ้งผล`);
    }
    if (kind.startsWith('บันทึก กม.')) {
      return letterShell(kind, ctx, ctx.openOn, 'ผลการตรวจร่างประกาศเปิดไต่สวนมาตรการปกป้อง', 'ผู้อำนวยการกองปกป้องและตอบโต้ทางการค้า', `กองกฎหมายตรวจร่างประกาศเปิดไต่สวนมาตรการปกป้องสินค้า${g} แล้ว จึงส่งคืนเพื่อดำเนินการต่อ`);
    }
    return letterShell(kind, ctx, ctx.openOn, kind, addressee(kind, ctx), `${base}\nจึงจัดทำ${kind} ตามมติ ${ctx.board} เมื่อ ${ctx.openOn}`);
  }

  if (meta.inquiryStep && meta.inquiryStep !== 'visit') {
    return letterShell(kind, ctx, ctx.openOn, kind, addressee(kind, ctx), `${base}\nจึงจัดทำ${kind} สำหรับขั้นตอนเปิดไต่สวนมาตรการปกป้อง`);
  }

  // —— ตรวจสถานประกอบการ / ข้อเท็จจริง ——
  if (meta.visit) {
    return letterShell(
      kind,
      ctx,
      ctx.prelimOn || ctx.openOn || ctx.filedOn,
      kind,
      addressee(kind, ctx),
      `${base}\nดำเนินการตรวจสอบข้อเท็จจริงของอุตสาหกรรมภายใน / ผู้มีส่วนได้เสียที่เกี่ยวข้องกับสินค้า${g} เพื่อประกอบการวิเคราะห์ปริมาณนำเข้าและความเสียหายตามแฟ้มมาตรการปกป้อง\n${injuryBlock(ctx)}`,
    );
  }

  // —— ผลขั้นต้น ——
  if (meta.prelimStep) {
    const on = ctx.prelimOn;
    const bond = meta.prelimStep === 'bond' || meta.prelimStep === 'bondLetters' || kind.includes('หลักประกัน');
    if (bond) {
      const body = stopsDuty(ctx)
        ? `${base}\nเคสนี้ไม่กำหนดมาตรการปกป้องชั่วคราว / ไม่เรียกเก็บหลักประกัน ตามแนวทางผลในแฟ้ม (${ctx.outcomeText || ctx.status}) จึงไม่มีการออกประกาศเรียกเก็บหลักประกันอากร\nเอกสารนี้เก็บเป็นหลักฐานว่าขั้นหลักประกันไม่ถูกใช้ในเคส SG นี้`
        : `${base}\nเสนอพิจารณาความจำเป็นของมาตรการปกป้องชั่วคราวระหว่างไต่สวน ตามข้อเท็จจริงขั้นต้น`;
      if (kind.includes('ประกาศ') && !kind.startsWith('บันทึก') && !kind.startsWith('หนังสือ')) {
        return [
          f('ที่', 'กพ. / กองปกป้องและตอบโต้ทางการค้า'),
          f('วันที่', on),
          f('เรื่อง', kind),
          f('เนื้อประกาศ', body, true),
          f('ลงชื่อ', ctx.signer),
        ];
      }
      return letterShell(kind, ctx, on, kind, addressee(kind, ctx), body);
    }
    if (meta.prelimStep === 'analyse') {
      return letterShell(kind, ctx, on, kind, kind.includes('อธ.') ? 'อธิบดีกรมการค้าต่างประเทศ' : 'ผู้อำนวยการกองปกป้องและตอบโต้ทางการค้า', analyseBody(kind, ctx));
    }
    if (meta.prelimStep === 'sub' || meta.prelimStep === 'tdc') {
      const sub = meta.prelimStep === 'sub';
      const agenda = prelimAgenda(ctx);
      const resolution = resolutionFor(kind, ctx, 'prelim');
      const meet = meetingFields(kind, ctx, on, agenda, resolution, `พิจารณาผลการไต่สวนขั้นต้นมาตรการปกป้อง`);
      if (meet.length) return meet;
      if (kind.includes('เอกสารแนบ')) {
        return letterShell(
          kind,
          ctx,
          on,
          kind,
          sub ? 'ประธานคณะอนุกรรมการไต่สวนมาตรการปกป้อง' : `ประธาน ${ctx.board}`,
          `${base}\nเอกสารแนบวาระผลขั้นต้น\n1. ตารางปริมาณนำเข้า ส่วนแบ่งตลาด และผลประกอบการ\n2. สรุปคำตอบแบบสอบถามผู้มีส่วนได้เสีย\n3. ข้อมูลศุลกากรและความเสียหาย\n4. ร่างประกาศผลขั้นต้น (ถ้ามี)`,
        );
      }
      return letterShell(
        kind,
        ctx,
        on,
        `ขออนุมัติบรรจุระเบียบวาระพิจารณาผลการไต่สวนขั้นต้น เสนอ${sub ? 'อนุกรรมการ' : ctx.board}`,
        sub ? 'ประธานคณะอนุกรรมการไต่สวนมาตรการปกป้อง' : `ประธาน ${ctx.board}`,
        `${base}\n${agenda}\n\n${resolution}`,
      );
    }
    if (kind.includes('ประกาศ') && !kind.startsWith('บันทึก') && !kind.startsWith('หนังสือ') && !kind.startsWith('Disclosures')) {
      return [
        f('ที่', 'กพ. / กองปกป้องและตอบโต้ทางการค้า'),
        f('วันที่', on),
        f('เรื่อง', kind),
        f('เนื้อประกาศ', announcePrelim(ctx) + (kind.includes('ที่ลงนามแล้ว') ? `\n\nลงนามแล้ว เมื่อวันที่ ${on}` : ''), true),
        f('ลงชื่อ', ctx.signer),
      ];
    }
    if (kind.startsWith('Disclosures')) {
      const open = kind.includes('เปิดเผย');
      return [
        f('วันที่', on),
        f('เรื่อง', kind),
        f(
          'เนื้อความ',
          `${open ? 'ฉบับเปิดเผย (ตัดข้อมูลความลับทางการค้า)' : 'ฉบับปกปิด'}\nข้อเท็จจริงสำคัญของผลการไต่สวนขั้นต้นมาตรการปกป้อง\n1. ปริมาณนำเข้าและแนวโน้ม\n2. ส่วนแบ่งตลาดและผลประกอบการอุตสาหกรรมภายใน\n3. เหตุสัมพันธ์ระหว่างการนำเข้าที่เพิ่มขึ้นกับความเสียหาย\n${injuryBlock(ctx)}`,
          true,
        ),
        f('ลงชื่อ', ctx.signer),
      ];
    }
    if (meta.prelimStep === 'hearing') {
      return letterShell(
        kind,
        ctx,
        on,
        kind,
        addressee(kind, ctx),
        `${base}\nผู้มีส่วนได้เสียขอแถลงการณ์ผลขั้นต้นมาตรการปกป้องได้ตามกำหนดที่กรมแจ้ง ประเด็นหลัก: ปริมาณนำเข้า ความเสียหาย และทางเลือกมาตรการ`,
      );
    }
    return letterShell(kind, ctx, on, kind, addressee(kind, ctx), `${base}\nจึงจัดทำ${kind} สำหรับผลการไต่สวนขั้นต้นมาตรการปกป้อง`);
  }

  // —— ร่างผล ——
  if (meta.draftStep) {
    const on = ctx.draftOn;
    const agenda = draftAgenda(ctx);
    const resolution = resolutionFor(kind, ctx, 'draft');
    if (meta.draftStep === 'sub' || meta.draftStep === 'tdc') {
      const sub = meta.draftStep === 'sub';
      const meet = meetingFields(kind, ctx, on, agenda, resolution, 'พิจารณาร่างผลการไต่สวนชั้นที่สุดมาตรการปกป้อง');
      if (meet.length) return meet;
      return letterShell(
        kind,
        ctx,
        on,
        kind.includes('ขออนุมัติ') ? `ขออนุมัติบรรจุระเบียบวาระพิจารณาร่างผลสิ้นสุด เสนอ${sub ? 'อนุกรรมการ' : ctx.board}` : kind,
        sub ? 'ประธานคณะอนุกรรมการไต่สวนมาตรการปกป้อง' : `ประธาน ${ctx.board}`,
        `${base}\n${agenda}\n\n${resolution}`,
      );
    }
    if (kind.startsWith('Disclosures')) {
      return [
        f('วันที่', on),
        f('เรื่อง', kind),
        f(
          'เนื้อความ',
          `${kind.includes('เปิดเผย') ? 'ฉบับเปิดเผย' : 'ฉบับปกปิด'}\nร่างผลการไต่สวนชั้นที่สุดมาตรการปกป้อง\nผลตามแฟ้ม: ${ctx.status}\n${injuryBlock(ctx)}`,
          true,
        ),
        f('ลงชื่อ', ctx.signer),
      ];
    }
    return letterShell(
      kind,
      ctx,
      on,
      kind,
      addressee(kind, ctx),
      `${base}\n${agenda}\n\n${resolution}\nจึงจัดทำ${kind} สำหรับร่างผลการไต่สวนชั้นที่สุด`,
    );
  }

  // —— ผลสิ้นสุด ——
  if (meta.finalStep) {
    const on = ctx.finalOn;
    const agenda = finalAgenda(ctx);
    const resolution = resolutionFor(kind, ctx, 'final');
    const duty = meta.finalStep === 'duty' || meta.finalStep === 'dutyLetters' || (kind.includes('เรียกเก็บอากร') && !kind.includes('หลักประกัน'));
    if (duty) {
      const body = stopsDuty(ctx)
        ? `${base}\nมติชั้นที่สุด: ${ctx.outcomeText || ctx.status}\nเคสนี้ไม่กำหนด/ไม่ต่ออายุมาตรการปกป้องและไม่เรียกเก็บอากรปกป้อง จึงไม่มีการออกประกาศเรียกเก็บอากร\nเอกสารนี้เก็บเป็นหลักฐานว่าขั้นเรียกเก็บอากรไม่ถูกใช้ในเคส SG นี้`
        : `${base}\nกำหนดมาตรการปกป้องตามมติ ${ctx.board} เมื่อ ${on}\n${ctx.outcomeText || ''}`;
      if (kind.includes('ประกาศ') && !kind.startsWith('บันทึก') && !kind.startsWith('หนังสือ')) {
        return [
          f('ที่', 'กพ. / กองปกป้องและตอบโต้ทางการค้า'),
          f('วันที่', on),
          f('เรื่อง', kind),
          f('เนื้อประกาศ', body, true),
          f('ลงชื่อ', ctx.signer),
        ];
      }
      return letterShell(kind, ctx, on, kind, addressee(kind, ctx), body);
    }
    if (meta.finalStep === 'sub' || meta.finalStep === 'tdc') {
      const sub = meta.finalStep === 'sub';
      const meet = meetingFields(kind, ctx, on, agenda, resolution, 'พิจารณาผลการไต่สวนชั้นที่สุดมาตรการปกป้อง');
      if (meet.length) return meet;
      return letterShell(
        kind,
        ctx,
        on,
        kind.includes('ขออนุมัติ') ? `ขออนุมัติบรรจุระเบียบวาระพิจารณาผลชั้นที่สุด เสนอ${sub ? 'อนุกรรมการ' : ctx.board}` : kind,
        sub ? 'ประธานคณะอนุกรรมการไต่สวนมาตรการปกป้อง' : `ประธาน ${ctx.board}`,
        `${base}\n${agenda}\n\n${resolution}`,
      );
    }
    if (kind.includes('ประกาศ') && !kind.startsWith('บันทึก') && !kind.startsWith('หนังสือ')) {
      return [
        f('ที่', 'กพ. / กองปกป้องและตอบโต้ทางการค้า'),
        f('วันที่', on),
        f('เรื่อง', kind),
        f('เนื้อประกาศ', announceFinal(ctx) + (kind.includes('ที่ลงนามแล้ว') ? `\n\nลงนามแล้ว เมื่อวันที่ ${on}` : ''), true),
        f('ลงชื่อ', ctx.signer),
      ];
    }
    if (kind.startsWith('Disclosures')) {
      return [
        f('วันที่', on),
        f('เรื่อง', kind),
        f(
          'เนื้อความ',
          `${kind.includes('เปิดเผย') ? 'ฉบับเปิดเผย' : 'ฉบับปกปิด'}\nผลชั้นที่สุดมาตรการปกป้อง\nผลตามแฟ้ม: ${ctx.status}\n${injuryBlock(ctx)}`,
          true,
        ),
        f('ลงชื่อ', ctx.signer),
      ];
    }
    return letterShell(kind, ctx, on, kind, addressee(kind, ctx), `${base}\n${agenda}\n\n${resolution}\nจึงจัดทำ${kind}`);
  }

  return null;
}

/** ตัวอย่างเอกสารขั้นหลังมติรับคำขอ — ไม่ใช้ชุด VN/EG ของ AD1046 */
export type SgMeetingSampleFile = { title: string; name: string; dir: string; preview: boolean; root?: string };

export function sgMeetingPostSamples(
  key: string,
  ctx: { code: string; goods: string; origins: string; applicant: string; review?: boolean },
): SgMeetingSampleFile[] | null {
  const g = ctx.goods.split(' ความหนา')[0].replace(/^สินค้า/u, '');
  const origins = ctx.origins || 'ทุกแหล่งกำเนิด';
  const openWord = ctx.review ? 'เปิดทบทวน' : 'เปิดไต่สวน';
  const root = ctx.code.toLowerCase().startsWith('sg')
    ? `assets/samples/${ctx.code.toLowerCase()}/`
    : 'assets/samples/sg1006/';
  const virtual = (title: string, name: string): SgMeetingSampleFile => ({
    title,
    name,
    dir: 'docs',
    preview: false,
    root: '',
  });
  if (key === 'prenotify') {
    return [
      virtual(
        'บันทึกถึงอธิบดี แจ้ง Pre-notify และค่าธรรมเนียม (มาตรการปกป้อง)',
        `บันทึก-prenotify-${ctx.code}.docx`,
      ),
      virtual(
        `Pre-notify แจ้งรัฐบาลที่เกี่ยวข้อง (${origins}) — WTO Agreement on Safeguards`,
        `Pre-notify-รัฐบาล-${ctx.code}.docx`,
      ),
      virtual(
        `หนังสือแจ้งสถานทูตที่เกี่ยวข้องกับสินค้า${g}`,
        `หนังสือแจ้งสถานทูต-${ctx.code}.docx`,
      ),
      virtual(`ฉบับลงนามแล้ว — Pre-notify (สแกน)`, `Pre-notify-ลงนาม-${ctx.code}.pdf`),
    ];
  }
  if (key === 'cover') {
    return [
      virtual(`บันทึกแจ้งรับคำขอหลังมติ คปป. (${openWord})`, `บันทึกแจ้งรับคำขอ-${ctx.code}.docx`),
      virtual('ประเด็นเพื่อพิจารณา และ มติ คปป.', `มติ-คปป-${ctx.code}.docx`),
    ];
  }
  if (key === 'fee') {
    return [
      virtual('หนังสือแจ้งผู้ยื่นชำระค่าธรรมเนียมคำขอ SG', `นส-ค่าธรรมเนียม-${ctx.code}.docx`),
      virtual('บันทึกถึงคลัง รับชำระค่าธรรมเนียมคำขอ SG', `บันทึกคลัง-ค่าธรรมเนียม-${ctx.code}.docx`),
      virtual(`ฉบับลงนามแล้ว — แจ้ง${ctx.applicant.split(' ')[0] || 'ผู้ยื่น'} (สแกน)`, `แจ้งชำระ-ลงนาม-${ctx.code}.pdf`),
      virtual('ใบแจ้งชำระเงินค่าธรรมเนียมคำขอมาตรการปกป้อง', `ใบแจ้งชำระ-SG-${ctx.code}.pdf`),
    ];
  }
  if (key === 'treasury') {
    return [virtual('บันทึกถึงคลัง รับชำระค่าธรรมเนียมคำขอ SG', `บันทึกคลัง-ค่าธรรมเนียม-${ctx.code}.docx`)];
  }
  if (key === 'proof') {
    return [
      virtual('ใบแจ้งชำระเงินค่าธรรมเนียมคำขอมาตรการปกป้อง', `ใบแจ้งชำระ-SG-${ctx.code}.pdf`),
      virtual('หลักฐานการชำระที่ผู้ยื่นแนบ', `หลักฐานชำระ-${ctx.code}.pdf`),
    ];
  }
  if (key === 'tdcAgenda' || key === 'tdcResolution' || key === 'tdcMinutes') {
    const label = key === 'tdcAgenda' ? 'วาระ' : key === 'tdcResolution' ? 'มติ' : 'รายงานการประชุม';
    return [
      virtual(`${label} คปป. ${openWord} — ${g}`, `${label}-คปป-${ctx.code}.docx`),
      {
        title: `เอกสารประกอบจากแฟ้ม ${ctx.code}`,
        name: ctx.code === 'SG1008' ? 'Petition_(NON-Confidential) SG-PP.pdf' : '1. คำขอ (ฉบับเปิดเผย).pdf',
        dir: 'form',
        preview: false,
        root,
      },
    ];
  }
  return null;
}

/** ผู้รับแบบสอบถามตัวอย่างจากรายชื่อในแฟ้ม SG */
export function sgQnSeedList(
  contacts: Record<string, { name: string }[]>,
): { slug: string; party: 'exporter' | 'importer' | 'domestic'; name: string }[] {
  const out: { slug: string; party: 'exporter' | 'importer' | 'domestic'; name: string }[] = [];
  let i = 0;
  const push = (party: 'exporter' | 'importer' | 'domestic', name: string) => {
    if (!name.trim() || name === '-') return;
    out.push({ slug: `sg${i++}`, party, name });
  };
  for (const row of contacts['3.1'] ?? []) push('exporter', row.name);
  for (const row of contacts['3.2'] ?? []) push('importer', row.name);
  for (const row of contacts['annex-b1'] ?? []) push('domestic', row.name);
  if (!out.length) {
    push('domestic', 'ผู้ผลิตในประเทศตามแฟ้ม');
    push('importer', 'ผู้นำเข้าตามแฟ้ม');
    push('exporter', 'ผู้ส่งออกตามแฟ้ม');
  }
  return out;
}
