/** ค่าเริ่มต้นจำนวนแถวต่อหน้าของตารางในระบบ */
export const DEFAULT_TABLE_PAGE_SIZE = 20;
export const TABLE_PAGE_SIZE_OPTIONS = ['10', '20', '50'] as const;

export type TableSortDir = 'asc' | 'desc';

export function compareSortValues(a: string | number | boolean, b: string | number | boolean): number {
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'th', { numeric: true, sensitivity: 'base' });
}

export function sortRows<T>(
  rows: readonly T[],
  key: string,
  dir: TableSortDir,
  getters: Record<string, (row: T) => string | number | boolean>,
): T[] {
  const get = getters[key];
  if (!get) return [...rows];
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((left, right) => compareSortValues(get(left), get(right)) * sign);
}

export function nextSortState(
  currentKey: string,
  currentDir: TableSortDir,
  clickedKey: string,
): { key: string; dir: TableSortDir } {
  if (currentKey === clickedKey) {
    return { key: clickedKey, dir: currentDir === 'asc' ? 'desc' : 'asc' };
  }
  return { key: clickedKey, dir: 'asc' };
}

export function ariaSortState(activeKey: string, dir: TableSortDir, columnKey: string): 'none' | 'ascending' | 'descending' {
  if (activeKey !== columnKey) return 'none';
  return dir === 'asc' ? 'ascending' : 'descending';
}
