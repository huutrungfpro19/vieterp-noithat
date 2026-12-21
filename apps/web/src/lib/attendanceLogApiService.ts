import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export interface AttDeviceItem {
  code: string;
  name: string;
  group: string;
  connType: string;
  endpoint: string;
  debounceMins: number;
  status: 'online' | 'maintenance' | 'offline';
  lastSync: string;
  logsToday: number;
}

export interface DeviceMappingItem {
  mapId: string;
  deviceCode: string;
  attCode: string;
  dualKey: string; // `${deviceCode}::${attCode}`
  empCode: string;
  fullName: string;
  dept: string;
  status: 'mapped' | 'unmapped' | 'disabled';
}

export interface AttendanceLogRecord {
  id: string;
  deviceCode: string;
  attCode: string;
  dualKey: string;
  empCode: string | null;
  fullName: string | null;
  dept: string | null;
  checkTime: string; // ISO string
  date: string; // YYYY-MM-DD
  time: string; // HH:mm:ss
  authMethod: string;
  isDuplicate: boolean;
  rawPayload: Record<string, unknown>;
}

export interface DailyInOutSummary {
  key: string; // `${date}::${empCode}`
  date: string;
  empCode: string;
  fullName: string;
  dept: string;
  firstIn: string;
  inDevice: string;
  lastOut: string | null;
  outDevice: string | null;
  punchCount: number;
  totalHours: number;
  status: 'complete' | 'missing_out';
}

export function makeDualKey(deviceCode: string, attCode: string): string {
  return `${deviceCode.trim()}::${attCode.trim()}`;
}

export function normalizeDeviceCodeFromMapping(rawDevice: string): string {
  const u = rawDevice.trim().toUpperCase();
  if (u === 'MCC-VP') return 'MC-VP-01';
  if (u === 'MCC-X1') return 'MC-X1-01';
  if (u === 'MCC-X2') return 'MC-X2-01';
  if (u === 'APP-GPS') return 'APP-GPS-01';
  return rawDevice.trim();
}

export const MOCK_ATT_DEVICES: AttDeviceItem[] = [
  {
    code: 'MC-VP-01',
    name: 'Máy Sảnh Văn phòng Công ty',
    group: 'office',
    connType: 'lan_ip',
    endpoint: '192.168.1.201:4370',
    debounceMins: 5,
    status: 'online',
    lastSync: '10/12/2026 08:15',
    logsToday: 28,
  },
  {
    code: 'MC-X1-01',
    name: 'Máy Cổng Xưởng 1 Mộc & CNC',
    group: 'factory',
    connType: 'lan_ip',
    endpoint: '192.168.1.202:4370',
    debounceMins: 5,
    status: 'online',
    lastSync: '10/12/2026 08:14',
    logsToday: 44,
  },
  {
    code: 'MC-X2-01',
    name: 'Máy Cổng Xưởng 2 Khu Sơn PU',
    group: 'factory',
    connType: 'lan_ip',
    endpoint: '192.168.1.203:4370',
    debounceMins: 5,
    status: 'maintenance',
    lastSync: '09/12/2026 17:30',
    logsToday: 8,
  },
  {
    code: 'APP-GPS-01',
    name: 'App Chấm công GPS Công trình',
    group: 'site',
    connType: 'gps_app',
    endpoint: 'https://erp.sitan.vn/api/gps',
    debounceMins: 10,
    status: 'online',
    lastSync: '10/12/2026 08:15',
    logsToday: 14,
  },
];

export const MOCK_DEVICE_MAPPINGS: DeviceMappingItem[] = [
  {
    mapId: 'MAP-01',
    deviceCode: 'MC-VP-01',
    attCode: '0001',
    dualKey: 'MC-VP-01::0001',
    empCode: 'NV001',
    fullName: 'Nguyễn Minh Quân',
    dept: 'Ban Giám Đốc',
    status: 'mapped',
  },
  {
    mapId: 'MAP-02',
    deviceCode: 'MC-VP-01',
    attCode: '0002',
    dualKey: 'MC-VP-01::0002',
    empCode: 'NV002',
    fullName: 'Đặng Quốc Bảo',
    dept: 'Phòng Nhân Sự & Hành Chính',
    status: 'mapped',
  },
  {
    mapId: 'MAP-03',
    deviceCode: 'MC-VP-01',
    attCode: '0003',
    dualKey: 'MC-VP-01::0003',
    empCode: 'NV003',
    fullName: 'Trần Thu Hà',
    dept: 'Phòng Thiết Kế & Kiến Trúc',
    status: 'mapped',
  },
  {
    mapId: 'MAP-05',
    deviceCode: 'MC-X1-01',
    attCode: '1004',
    dualKey: 'MC-X1-01::1004',
    empCode: 'NV004',
    fullName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất Nội Thất',
    status: 'mapped',
  },
  {
    mapId: 'MAP-07',
    deviceCode: 'APP-GPS-01',
    attCode: '3006',
    dualKey: 'APP-GPS-01::3006',
    empCode: 'NV006',
    fullName: 'Phạm Quốc Huy',
    dept: 'Đội Thi Công Công Trình',
    status: 'mapped',
  },
];

export const MOCK_ATT_LOGS: AttendanceLogRecord[] = [
  {
    id: 'LOG-01',
    deviceCode: 'MC-VP-01',
    attCode: '0001',
    dualKey: 'MC-VP-01::0001',
    empCode: 'NV001',
    fullName: 'Nguyễn Minh Quân',
    dept: 'Ban Giám Đốc',
    checkTime: '2026-12-10T07:55:12+07:00',
    date: '2026-12-10',
    time: '07:55:12',
    authMethod: 'FaceID',
    isDuplicate: false,
    rawPayload: { sn: 'ZK-VP-9981', verify: '15' },
  },
  {
    id: 'LOG-02',
    deviceCode: 'MC-VP-01',
    attCode: '0001',
    dualKey: 'MC-VP-01::0001',
    empCode: 'NV001',
    fullName: 'Nguyễn Minh Quân',
    dept: 'Ban Giám Đốc',
    checkTime: '2026-12-10T07:56:40+07:00',
    date: '2026-12-10',
    time: '07:56:40',
    authMethod: 'FaceID',
    isDuplicate: true,
    rawPayload: { sn: 'ZK-VP-9981', reason: 'debounce<5m' },
  },
  {
    id: 'LOG-06',
    deviceCode: 'MC-X1-01',
    attCode: '1048',
    dualKey: 'MC-X1-01::1048',
    empCode: null,
    fullName: null,
    dept: null,
    checkTime: '2026-12-10T07:26:11+07:00',
    date: '2026-12-10',
    time: '07:26:11',
    authMethod: 'Thẻ từ',
    isDuplicate: false,
    rawPayload: { sn: 'RJ-X1-4421', note: 'Mã lạ chưa nối NV' },
  },
  {
    id: 'LOG-07',
    deviceCode: 'MC-X2-01',
    attCode: '0001',
    dualKey: 'MC-X2-01::0001',
    empCode: null,
    fullName: null,
    dept: null,
    checkTime: '2026-12-10T07:28:45+07:00',
    date: '2026-12-10',
    time: '07:28:45',
    authMethod: 'FaceID',
    isDuplicate: false,
    rawPayload: { sn: 'HK-X2-3310', note: 'Trùng mã 0001 khác máy MC-VP-01' },
  },
];

function normDeviceAlias(dev: string): string {
  const u = dev.trim().toUpperCase();
  if (u === 'MCC 1' || u === 'MCC-1' || u === 'MCC-X1' || u === 'MC-X1-01') return 'MCC1';
  if (u === 'MCC 2' || u === 'MCC-2' || u === 'MCC-X2' || u === 'MC-X2-01') return 'MCC2';
  return u;
}

export function resolveDualKeyMapping(
  deviceCode: string,
  attCode: string,
  mappings: DeviceMappingItem[],
): DeviceMappingItem | null {
  const key = makeDualKey(deviceCode, attCode);
  const exact = mappings.find((m) => m.dualKey === key && m.status === 'mapped' && m.empCode);
  if (exact) return exact;
  const devNorm = normDeviceAlias(deviceCode);
  return (
    mappings.find(
      (m) =>
        m.status === 'mapped' &&
        Boolean(m.empCode) &&
        m.attCode.trim() === attCode.trim() &&
        normDeviceAlias(m.deviceCode) === devNorm,
    ) || null
  );
}

export function applyDebounceFilter(
  logs: AttendanceLogRecord[],
  devices: AttDeviceItem[],
): AttendanceLogRecord[] {
  const sorted = [...logs].sort(
    (a, b) => new Date(a.checkTime).getTime() - new Date(b.checkTime).getTime(),
  );
  const lastSeenByKey = new Map<string, number>();

  const processed = sorted.map((log) => {
    const dev = devices.find((d) => d.code === log.deviceCode);
    const debounceMins = dev?.debounceMins ?? 5;
    const ts = new Date(log.checkTime).getTime();
    const prevTs = lastSeenByKey.get(log.dualKey);
    let isDuplicate = log.isDuplicate;
    if (prevTs !== undefined && !Number.isNaN(ts)) {
      const diffMins = (ts - prevTs) / 60000;
      if (diffMins >= 0 && diffMins < debounceMins) {
        isDuplicate = true;
      } else {
        lastSeenByKey.set(log.dualKey, ts);
      }
    } else if (!Number.isNaN(ts)) {
      lastSeenByKey.set(log.dualKey, ts);
    }
    return { ...log, isDuplicate };
  });

  return processed.sort(
    (a, b) => new Date(b.checkTime).getTime() - new Date(a.checkTime).getTime(),
  );
}

export function aggregateInOutByDay(logs: AttendanceLogRecord[]): DailyInOutSummary[] {
  const groups = new Map<string, AttendanceLogRecord[]>();
  for (const log of logs) {
    if (log.isDuplicate || !log.empCode) continue;
    const key = `${log.date}::${log.empCode}`;
    const arr = groups.get(key) || [];
    arr.push(log);
    groups.set(key, arr);
  }

  const summaries: DailyInOutSummary[] = [];
  for (const [key, list] of groups.entries()) {
    const sorted = [...list].sort(
      (a, b) => new Date(a.checkTime).getTime() - new Date(b.checkTime).getTime(),
    );
    const first = sorted[0];
    const last = sorted.length > 1 ? sorted[sorted.length - 1] : null;
    const totalHours = last
      ? Math.round(
          ((new Date(last.checkTime).getTime() - new Date(first.checkTime).getTime()) / 3600000) *
            100,
        ) / 100
      : 0;

    summaries.push({
      key,
      date: first.date,
      empCode: first.empCode || '',
      fullName: first.fullName || first.empCode || '',
      dept: first.dept || '—',
      firstIn: first.time.slice(0, 5),
      inDevice: first.deviceCode,
      lastOut: last ? last.time.slice(0, 5) : null,
      outDevice: last ? last.deviceCode : null,
      punchCount: sorted.length,
      totalHours,
      status: last ? 'complete' : 'missing_out',
    });
  }

  return summaries.sort((a, b) => b.date.localeCompare(a.date) || a.empCode.localeCompare(b.empCode));
}

function formatDateTimeParts(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: iso.slice(0, 10), time: iso.slice(11, 19) || '08:00:00' };
  }
  // Format in Asia/Ho_Chi_Minh (+07:00) consistently
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  return {
    date: vn.toISOString().slice(0, 10),
    time: vn.toISOString().slice(11, 19),
  };
}

export class AttendanceLogApiService {
  static getDevices(specData?: HrSpecData | null): AttDeviceItem[] {
    if (USE_MOCK_DATA) return [...MOCK_ATT_DEVICES];
    const raw = (specData?.attendanceDevices as Array<Record<string, unknown>> | undefined) ?? [];
    if (!raw.length) return [...MOCK_ATT_DEVICES];
    return raw.map((r) => ({
      code: String(r.code || ''),
      name: String(r.name || ''),
      group: String(r.group_name || 'office'),
      connType: String(r.conn_type || 'lan_ip'),
      endpoint: String(r.endpoint || ''),
      debounceMins: Number(r.debounce_mins ?? 5),
      status: (String(r.status || 'online') as AttDeviceItem['status']),
      lastSync: String(r.last_sync || '—'),
      logsToday: Number(r.logs_today ?? 0),
    }));
  }

  static getDeviceMappings(specData?: HrSpecData | null): DeviceMappingItem[] {
    if (USE_MOCK_DATA) return [...MOCK_DEVICE_MAPPINGS];
    const raw = (specData?.attendanceMappings as Array<Record<string, unknown>> | undefined) ?? [];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
    if (!raw.length) return [...MOCK_DEVICE_MAPPINGS];

    return raw.map((r) => {
      const deviceCode = normalizeDeviceCodeFromMapping(String(r.device || ''));
      const attCode = String(r.att_code || '');
      const empCode = r.emp_id ? String(r.emp_id) : '';
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const dept = depts.find((d) => String(d.dept_id) === String(emp?.dept_id || ''));
      return {
        mapId: String(r.map_id || ''),
        deviceCode,
        attCode,
        dualKey: makeDualKey(deviceCode, attCode),
        empCode,
        fullName: String(emp?.full_name || empCode || ''),
        dept: String(dept?.dept_name || emp?.dept_id || ''),
        status: (String(r.status || 'mapped') as DeviceMappingItem['status']),
      };
    });
  }

  static getLogs(
    params?: {
      fromDate?: string;
      toDate?: string;
      deviceCode?: string;
      status?: string;
      search?: string;
    },
    specData?: HrSpecData | null,
  ): AttendanceLogRecord[] {
    const mappings = this.getDeviceMappings(specData);
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    let list: AttendanceLogRecord[];
    if (USE_MOCK_DATA) {
      list = [...MOCK_ATT_LOGS];
    } else {
      const raw =
        ((specData as unknown as { attendanceLogs?: Array<Record<string, unknown>> })
          ?.attendanceLogs) ?? [];
      list = raw.map((r) => {
        const deviceCode = String(r.device_code || '');
        const attCode = String(r.att_code || '');
        const dualKey = makeDualKey(deviceCode, attCode);
        const mapped = resolveDualKeyMapping(deviceCode, attCode, mappings);
        const normAttNum = (s: string) => (/^\d+$/.test(s) ? String(Number(s)) : s);
        const empByAtt =
          !mapped && attCode
            ? emps.find((e) =>
                String(e.att_code || '')
                  .split(/[,;|]+/)
                  .some((part) => {
                    const p = part.trim();
                    return p && (p === attCode.trim() || normAttNum(p) === normAttNum(attCode.trim()));
                  }),
              )
            : null;
        const empCode =
          mapped?.empCode ||
          (r.emp_code ? String(r.emp_code) : null) ||
          (empByAtt?.emp_id ? String(empByAtt.emp_id) : null);
        const emp = empCode ? emps.find((e) => String(e.emp_id) === empCode) : empByAtt;
        const dept = emp ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || '')) : null;
        const checkTime = String(r.check_time || new Date().toISOString());
        const parts = formatDateTimeParts(checkTime);
        return {
          id: String(r.log_id || ''),
          deviceCode,
          attCode,
          dualKey,
          empCode,
          fullName: mapped?.fullName || (emp ? String(emp.full_name || '') : null),
          dept: mapped?.dept || (dept ? String(dept.dept_name || '') : null),
          checkTime,
          date: parts.date,
          time: parts.time,
          authMethod: String(r.auth_method || 'FaceID'),
          isDuplicate: Boolean(r.is_duplicate),
          rawPayload: (r.raw_payload as Record<string, unknown>) || {},
        };
      });
    }

    if (!params) return list;
    const q = (params.search || '').trim().toLowerCase();
    return list.filter((item) => {
      if (params.fromDate && item.date < params.fromDate) return false;
      if (params.toDate && item.date > params.toDate) return false;
      if (params.deviceCode && params.deviceCode !== 'all' && item.deviceCode !== params.deviceCode) {
        return false;
      }
      if (params.status === 'matched' && (!item.empCode || item.isDuplicate)) return false;
      if (params.status === 'unmapped' && (item.empCode || item.isDuplicate)) return false;
      if (params.status === 'duplicate' && !item.isDuplicate) return false;
      if (q) {
        const hay = `${item.empCode || ''} ${item.fullName || ''} ${item.attCode} ${item.deviceCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  static readonly DEFAULT_BIOTIME_SHEET_URL =
    'https://docs.google.com/spreadsheets/d/1r0ppEvT7ZWqSffLr-rij-zht2DlX8FxLki5nj-Jcr7k/edit?usp=sharing';

  static async syncFromBiotimeSheet(
    payload: {
      sheetUrl: string;
      fromDate: string;
      toDate: string;
      machines: string[];
      applyDebounce: boolean;
      applyDualKey: boolean;
    },
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'SYNC_BIOTIME_SHEET',
          ...payload,
        },
        'Đã đồng bộ dữ liệu chấm công từ Biotime Google Sheet',
      );
    }
  }

  static async pullFromDevices(
    payload: {
      deviceCodes: string[];
      fromDate: string;
      toDate: string;
      records: AttendanceLogRecord[];
    },
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'PULL_DEVICE_LOGS',
          deviceCodes: payload.deviceCodes,
          fromDate: payload.fromDate,
          toDate: payload.toDate,
          records: payload.records,
        },
        `Đã kéo ${payload.records.length} lượt quét từ ${payload.deviceCodes.length} máy chấm công`,
      );
    }
  }

  static async saveDeviceMapping(
    payload: { deviceCode: string; attCode: string; empCode: string; method?: string },
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'SAVE_DEVICE_MAPPING', ...payload },
        `Đã gắn khóa kép ${payload.deviceCode}::${payload.attCode} → ${payload.empCode}`,
      );
    }
  }

  static async toggleDuplicate(
    id: string,
    isDuplicate: boolean,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'TOGGLE_LOG_DUPLICATE', logId: id, isDuplicate },
        isDuplicate ? 'Đã đánh dấu quẹt đúp' : 'Đã khôi phục log hợp lệ',
      );
    }
  }

  static async importLogs(
    records: AttendanceLogRecord[],
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'IMPORT_ATTENDANCE_LOGS', records },
        `Đã import ${records.length} dòng dữ liệu chấm công`,
      );
    }
  }
}
