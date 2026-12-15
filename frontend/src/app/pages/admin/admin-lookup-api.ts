import { integrateCall } from '../../audit/integration-log';
import { SearchSelectOption } from '../../fields/search-select';
import { OrgSettingsStore } from './org-settings-store';

function match(q: string, ...parts: Array<string | undefined>): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return parts.join(' ').toLowerCase().includes(needle);
}

/** AJAX ค้นหาหน่วยงาน (ไม่รวมกลุ่มงาน) — บันทึก request/response ใน Integration log */
export async function fetchOrgUnitOptions(store: OrgSettingsStore, query: string): Promise<SearchSelectOption[]> {
  const { body } = await integrateCall({
    system: 'lookup',
    method: 'GET',
    endpoint: '/api/lookup/v1/org-units',
    summary: `ค้นหาหน่วยงาน · q=${query || '(ว่าง)'}`,
    query: { q: query, type: 'org' },
    request: undefined,
    mock: () => ({
      statusCode: 200,
      body: store
        .orgUnits()
        .filter((row) => row.type !== 'work_group' && row.active)
        .filter((row) => match(query, row.code, row.nameTh, row.alias))
        .slice(0, 40)
        .map((row) => ({
          value: row.code,
          label: `${row.code} — ${row.nameTh}`,
          meta: row.type,
        })),
    }),
  });
  return body;
}

/** AJAX ค้นหากลุ่มงาน */
export async function fetchWorkGroupOptions(store: OrgSettingsStore, query: string): Promise<SearchSelectOption[]> {
  const { body } = await integrateCall({
    system: 'lookup',
    method: 'GET',
    endpoint: '/api/lookup/v1/work-groups',
    summary: `ค้นหากลุ่มงาน · q=${query || '(ว่าง)'}`,
    query: { q: query, type: 'work_group' },
    request: undefined,
    mock: () => ({
      statusCode: 200,
      body: store
        .workGroups()
        .filter((row) => row.active)
        .filter((row) => match(query, row.code, row.nameTh, row.alias, row.parentCode || undefined))
        .slice(0, 40)
        .map((row) => ({
          value: row.code,
          label: `${row.code} — ${row.nameTh}`,
          meta: row.parentCode || undefined,
        })),
    }),
  });
  return body;
}

/** AJAX ค้นหาบทบาทในระบบ */
export async function fetchRoleOptions(store: OrgSettingsStore, query: string): Promise<SearchSelectOption[]> {
  const { body } = await integrateCall({
    system: 'lookup',
    method: 'GET',
    endpoint: '/api/lookup/v1/roles',
    summary: `ค้นหาบทบาท · q=${query || '(ว่าง)'}`,
    query: { q: query },
    request: undefined,
    mock: () => ({
      statusCode: 200,
      body: store
        .systemRoles()
        .filter((row) => row.active)
        .filter((row) => match(query, row.code, row.labelTh, row.audience))
        .slice(0, 40)
        .map((row) => ({
          value: row.labelTh,
          label: row.labelTh,
          meta: `${row.code} · ${row.audience}`,
        })),
    }),
  });
  return body;
}
