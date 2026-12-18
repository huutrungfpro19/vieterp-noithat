import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type AttDeviceKey = 'MCC-VP' | 'MCC-X1' | 'APP-GPS';
export type AttMethod = 'Khuôn mặt' | 'Vân tay' | 'Thẻ từ' | 'GPS Check-in';
export type AttMapStatus = 'mapped' | 'unmapped' | 'disabled';

export interface AttendanceMappingRecord {
  id: string;
  att_code: string;
  device: AttDeviceKey;
  method: AttMethod;
  emp_id: string | null;
  empName: string | null;
  deptName: string | null;
  shift: string;
  status: AttMapStatus;
  lastPunch: string;
}

export interface RawPunchLogRecord {
  id: string;
  punchTime: string;
  device: AttDeviceKey;
  att_code: string;
  punchType: string;
  matchedMapping: AttendanceMappingRecord | null;
}

export const DEVICE_META: Record<AttDeviceKey, { label: string; shortLabel: string; color: string; bg: string }> = {
  'MCC-VP': {
    label: 'MCC-VP — Máy Vân tay Văn phòng',
    shortLabel: 'MCC-VP',
    color: '#075985',
    bg: '#e0f2fe',
  },
  'MCC-X1': {
    label: 'MCC-X1 — Máy Khuôn mặt Xưởng 1',
    shortLabel: 'MCC-X1',
    color: '#92400e',
    bg: '#fef3c7',
  },
  'APP-GPS': {
    label: 'APP-GPS — App GPS Công trình',
    shortLabel: 'APP-GPS',
    color: '#065f46',
    bg: '#d1fae5',
  },
};

export const SHIFT_OPTIONS = [
  'Ca HC Văn phòng (08:00–17:30)',
  'Ca Xưởng 1 (07:30–17:00)',
  'Ca Linh hoạt Công trình',
];

export const METHOD_OPTIONS: AttMethod[] = ['Khuôn mặt', 'Vân tay', 'Thẻ từ', 'GPS Check-in'];

export const MOCK_ATT_MAPPINGS: Omit<AttendanceMappingRecord, 'empName' | 'deptName'>[] = [
  { id: 'MAP-01', att_code: '0001', device: 'MCC-VP', method: 'Vân tay', emp_id: 'NV001', shift: 'Ca HC Văn phòng (08:00–17:30)', status: 'mapped', lastPunch: '09/12/2026 08:02' },
  { id: 'MAP-08', att_code: '1048', device: 'MCC-X1', method: 'Khuôn mặt', emp_id: null, shift: 'Ca Xưởng 1 (07:30–17:00)', status: 'unmapped', lastPunch: '09/12/2026 07:28' },
  { id: 'MAP-09', att_code: '2011', device: 'APP-GPS', method: 'GPS Check-in', emp_id: null, shift: 'Ca Linh hoạt Công trình', status: 'unmapped', lastPunch: '09/12/2026 08:11' },
];

const SAMPLE_RAW_PUNCHES: { id: string; punchTime: string; device: AttDeviceKey; att_code: string; punchType: string }[] = [
  { id: 'LOG-01', punchTime: '09/12/2026 08:11:04', device: 'APP-GPS', att_code: '2011', punchType: 'Check-in Công trình' },
  { id: 'LOG-02', punchTime: '09/12/2026 08:05:19', device: 'MCC-VP', att_code: '0003', punchType: 'Vào ca' },
  { id: 'LOG-03', punchTime: '09/12/2026 08:02:41', device: 'MCC-VP', att_code: '0001', punchType: 'Vào ca' },
  { id: 'LOG-04', punchTime: '09/12/2026 07:58:12', device: 'MCC-VP', att_code: '0005', punchType: 'Vào ca' },
  { id: 'LOG-05', punchTime: '09/12/2026 07:45:30', device: 'APP-GPS', att_code: '3006', punchType: 'Check-in Công trình' },
  { id: 'LOG-06', punchTime: '09/12/2026 07:28:55', device: 'MCC-X1', att_code: '1048', punchType: 'Vào ca' },
  { id: 'LOG-07', punchTime: '09/12/2026 07:24:10', device: 'MCC-X1', att_code: '1004', punchType: 'Vào ca' },
];

export const attendanceMappingApiService = {
  list(specData: HrSpecData): AttendanceMappingRecord[] {
    const empById = new Map(specData.employees.map((e) => [e.emp_id, e]));
    const deptById = new Map(specData.departments.map((d) => [d.dept_id, d]));

    const rawList =
      USE_MOCK_DATA || !specData.attendanceMappings || specData.attendanceMappings.length === 0
        ? MOCK_ATT_MAPPINGS.map((m) => ({
            map_id: m.id,
            att_code: m.att_code,
            device: m.device,
            method: m.method,
            emp_id: m.emp_id,
            shift_name: m.shift,
            status: m.status,
            last_punch: m.lastPunch,
          }))
        : specData.attendanceMappings;

    return rawList.map((m) => {
      const emp = m.emp_id ? empById.get(m.emp_id) : undefined;
      const dept = emp ? deptById.get(emp.dept_id) : undefined;
      const device: AttDeviceKey =
        m.device === 'MCC-X1' || m.device === 'APP-GPS' || m.device === 'MCC-VP' ? m.device : 'MCC-VP';
      const method: AttMethod = METHOD_OPTIONS.includes(m.method as AttMethod)
        ? (m.method as AttMethod)
        : 'Vân tay';
      const status: AttMapStatus =
        m.status === 'unmapped' || m.status === 'disabled' || m.status === 'mapped'
          ? m.status
          : m.emp_id
            ? 'mapped'
            : 'unmapped';

      return {
        id: m.map_id,
        att_code: m.att_code,
        device,
        method,
        emp_id: m.emp_id,
        empName: emp?.full_name ?? null,
        deptName: dept?.dept_name ?? null,
        shift: m.shift_name,
        status,
        lastPunch: m.last_punch || '—',
      };
    });
  },

  listRawLogs(mappings: AttendanceMappingRecord[]): RawPunchLogRecord[] {
    const mapByKey = new Map<string, AttendanceMappingRecord>();
    for (const m of mappings) {
      mapByKey.set(`${m.device}::${m.att_code}`, m);
    }

    return SAMPLE_RAW_PUNCHES.map((log) => ({
      ...log,
      matchedMapping: mapByKey.get(`${log.device}::${log.att_code}`) ?? null,
    }));
  },

  async create(
    payload: {
      attCode: string;
      device: AttDeviceKey;
      method: AttMethod;
      empId: string | null;
      shift: string;
      status: AttMapStatus;
    },
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'CREATE_ATT_MAPPING',
        ...payload,
      },
      `Đã nối mã chấm công ${payload.attCode} (${payload.device}) thành công.`,
    );
  },

  async update(
    mapId: string,
    patch: Partial<{
      attCode: string;
      device: AttDeviceKey;
      method: AttMethod;
      empId: string | null;
      shift: string;
      status: AttMapStatus;
    }>,
    onSuiteAction: SuiteActionFn,
    successMsg = `Đã cập nhật ánh xạ mã chấm công ${mapId}.`,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'UPDATE_ATT_MAPPING',
        mapId,
        ...patch,
      },
      successMsg,
    );
  },

  async destroy(mapId: string, attCode: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'DELETE_ATT_MAPPING',
        mapId,
      },
      `Đã xóa ánh xạ mã ${attCode}.`,
    );
  },
};
