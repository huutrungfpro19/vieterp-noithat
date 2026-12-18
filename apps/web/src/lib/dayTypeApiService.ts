import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type DayTypeGroup = 'all' | 'office' | 'factory' | 'site';

export interface DayTypeRecord {
  id: string;
  code: string;
  name: string;
  group: DayTypeGroup;
  stdFactor: number;
  workPct: number;
  otPct: number;
  defaultAtt: string;
  note: string;
}

export const DAY_GROUP_META: Record<DayTypeGroup, { label: string }> = {
  all: { label: 'Toàn công ty' },
  office: { label: 'Văn phòng' },
  factory: { label: 'Xưởng sản xuất' },
  site: { label: 'Công trình' },
};

export const DAY_CODE_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  NORMAL: { bg: '#dcfce7', color: '#166534', border: '#86efac' },
  SAT_FULL: { bg: '#e0f2fe', color: '#075985', border: '#bae6fd' },
  SAT_HALF: { bg: '#fef9c3', color: '#854d0e', border: '#fde047' },
  WEEKEND: { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
  HOLIDAY: { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  COMP_OFF: { bg: '#ede9fe', color: '#5b21b6', border: '#ddd6fe' },
  NIGHT: { bg: '#e0e7ff', color: '#3730a3', border: '#c7d2fe' },
};

export const CALENDAR_CYCLE_CODES = ['NORMAL', 'HOLIDAY', 'COMP_OFF', 'WEEKEND'];

export const MOCK_DAY_TYPES: DayTypeRecord[] = [
  { id: 'DT-01', code: 'NORMAL', name: 'Ngày làm việc bình thường (T2–T6)', group: 'all', stdFactor: 1.0, workPct: 100, otPct: 150, defaultAtt: 'X', note: 'Ngày làm việc tiêu chuẩn T2–T6.' },
  { id: 'DT-02', code: 'SAT_FULL', name: 'Thứ 7 làm việc cả ngày (Xưởng)', group: 'factory', stdFactor: 1.0, workPct: 100, otPct: 150, defaultAtt: 'X', note: 'Áp dụng khối Xưởng & Công trình.' },
  { id: 'DT-03', code: 'SAT_HALF', name: 'Thứ 7 làm việc nửa ngày sáng (VP)', group: 'office', stdFactor: 0.5, workPct: 100, otPct: 150, defaultAtt: 'X/2', note: 'Áp dụng khối Văn phòng sáng Thứ 7.' },
  { id: 'DT-04', code: 'WEEKEND', name: 'Ngày nghỉ hàng tuần (Chủ nhật)', group: 'all', stdFactor: 0.0, workPct: 200, otPct: 200, defaultAtt: '—', note: 'Nghỉ hàng tuần Chủ nhật; đi làm 200%.' },
  { id: 'DT-05', code: 'HOLIDAY', name: 'Ngày Lễ / Tết theo Luật Lao động', group: 'all', stdFactor: 1.0, workPct: 300, otPct: 300, defaultAtt: 'L', note: 'Hưởng 100% lương; đi làm +300%.' },
  { id: 'DT-06', code: 'COMP_OFF', name: 'Ngày nghỉ bù / Hoán đổi lịch', group: 'all', stdFactor: 0.0, workPct: 100, otPct: 150, defaultAtt: 'NB', note: 'Hoán đổi ngày nghỉ ghép dịp Lễ.' },
  { id: 'DT-07', code: 'NIGHT', name: 'Ca làm việc ban đêm (22:00–06:00)', group: 'factory', stdFactor: 1.0, workPct: 130, otPct: 200, defaultAtt: 'X-Đ', note: 'Phụ cấp làm đêm +30%.' },
];

export interface CalendarDayCell {
  dayNum: number;
  weekday: number; // 0=Mon .. 6=Sun
  dayTypeCode: string;
  attSymbol: string;
  stdFactor: number;
  isOverridden: boolean;
}

export function buildDec2026Calendar(
  calendarMode: 'factory' | 'office',
  overrides: Record<number, string>,
  dayTypes: DayTypeRecord[],
) {
  const byCode = new Map(dayTypes.map((d) => [d.code, d]));
  const cells: CalendarDayCell[] = [];

  // Dec 1, 2026 is Tuesday (weekday = 1 in 0=Mon..6=Sun)
  for (let day = 1; day <= 31; day++) {
    const jsDay = new Date(2026, 11, day).getDay(); // 0=Sun..6=Sat
    const weekday = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun

    let defaultCode = 'NORMAL';
    if (weekday === 6) defaultCode = 'WEEKEND';
    else if (weekday === 5) defaultCode = calendarMode === 'factory' ? 'SAT_FULL' : 'SAT_HALF';

    const overrideCode = overrides[day];
    const finalCode = overrideCode || defaultCode;
    const meta = byCode.get(finalCode);

    const stdFactor = meta
      ? meta.stdFactor
      : finalCode === 'WEEKEND' || finalCode === 'COMP_OFF'
        ? 0
        : finalCode === 'SAT_HALF'
          ? 0.5
          : 1.0;

    const attSymbol = meta
      ? meta.defaultAtt
      : finalCode === 'WEEKEND'
        ? '—'
        : finalCode === 'SAT_HALF'
          ? 'X/2'
          : finalCode === 'HOLIDAY'
            ? 'L'
            : finalCode === 'COMP_OFF'
              ? 'NB'
              : 'X';

    cells.push({
      dayNum: day,
      weekday,
      dayTypeCode: finalCode,
      attSymbol,
      stdFactor,
      isOverridden: Boolean(overrideCode),
    });
  }

  const normalCount = cells.filter((c) => c.dayTypeCode === 'NORMAL').length;
  const satCount = cells.filter((c) => c.dayTypeCode === 'SAT_FULL' || c.dayTypeCode === 'SAT_HALF').length;
  const sunCount = cells.filter((c) => c.dayTypeCode === 'WEEKEND').length;
  const holidayCount = cells.filter((c) => c.dayTypeCode === 'HOLIDAY').length;
  const totalStdWorkdays = Math.round(cells.reduce((s, c) => s + c.stdFactor, 0) * 10) / 10;

  return {
    cells,
    normalCount,
    satCount,
    sunCount,
    holidayCount,
    totalStdWorkdays,
  };
}

export const DayTypeApiService = {
  list(specData: HrSpecData): DayTypeRecord[] {
    if (USE_MOCK_DATA || !specData.dayTypes || specData.dayTypes.length === 0) {
      return MOCK_DAY_TYPES;
    }
    return specData.dayTypes.map((d) => ({
      id: d.dt_id,
      code: d.code,
      name: d.name,
      group: (['all', 'office', 'factory', 'site'].includes(d.apply_group) ? d.apply_group : 'all') as DayTypeGroup,
      stdFactor: Number(d.std_factor ?? 1.0),
      workPct: Number(d.work_pct ?? 100),
      otPct: Number(d.ot_pct ?? 150),
      defaultAtt: d.default_att || 'X',
      note: d.note || '',
    }));
  },

  async create(payload: Omit<DayTypeRecord, 'id'>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'CREATE_DAY_TYPE', ...payload }, `Đã thêm loại ngày công ${payload.code} (${payload.name}).`);
  },

  async update(dtId: string, patch: Partial<Omit<DayTypeRecord, 'id'>>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'UPDATE_DAY_TYPE', dtId, ...patch }, `Đã cập nhật loại ngày công ${dtId}.`);
  },

  async remove(dtId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'DELETE_DAY_TYPE', dtId }, `Đã xóa loại ngày công ${code}.`);
  },
};
