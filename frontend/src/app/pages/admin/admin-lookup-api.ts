import { SearchSelectOption } from '../../fields/search-select';
import { OrgSettingsStore } from './org-settings-store';

/** จำลอง latency ของ API สำหรับ select ค้นหา */
function ajaxDelay(ms = 220 + Math.floor(Math.random() * 180)): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function match(q: string, ...parts: Array<string | undefined>): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return parts.join(' ').toLowerCase().includes(needle);
}

/** AJAX ค้นหาหน่วยงาน (ไม่รวมกลุ่มงาน) */
export async function fetchOrgUnitOptions(store: OrgSettingsStore, query: string): Promise<SearchSelectOption[]> {
  await ajaxDelay();
  return store
    .orgUnits()
    .filter((row) => row.type !== 'work_group' && row.active)
    .filter((row) => match(query, row.code, row.nameTh, row.alias))
    .slice(0, 40)
    .map((row) => ({
      value: row.code,
      label: `${row.code} — ${row.nameTh}`,
      meta: row.type,
    }));
}

/** AJAX ค้นหากลุ่มงาน */
export async function fetchWorkGroupOptions(store: OrgSettingsStore, query: string): Promise<SearchSelectOption[]> {
  await ajaxDelay();
  return store
    .workGroups()
    .filter((row) => row.active)
    .filter((row) => match(query, row.code, row.nameTh, row.alias, row.parentCode || undefined))
    .slice(0, 40)
    .map((row) => ({
      value: row.code,
      label: `${row.code} — ${row.nameTh}`,
      meta: row.parentCode || undefined,
    }));
}

/** AJAX ค้นหาบทบาทในระบบ */
export async function fetchRoleOptions(store: OrgSettingsStore, query: string): Promise<SearchSelectOption[]> {
  await ajaxDelay();
  return store
    .systemRoles()
    .filter((row) => row.active)
    .filter((row) => match(query, row.code, row.labelTh, row.audience))
    .slice(0, 40)
    .map((row) => ({
      value: row.labelTh,
      label: row.labelTh,
      meta: `${row.code} · ${row.audience}`,
    }));
}
