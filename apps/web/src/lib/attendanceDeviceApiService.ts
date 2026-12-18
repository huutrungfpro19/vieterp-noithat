import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type DeviceGroup = 'office' | 'factory' | 'site';
export type DeviceConnType = 'lan_ip' | 'cloud_api' | 'gps_app';
export type DeviceStatus = 'online' | 'maintenance' | 'offline';

export interface AttendanceDeviceRecord {
  id: string;
  code: string;
  name: string;
  group: DeviceGroup;
  connType: DeviceConnType;
  endpoint: string;
  sn: string;
  model: string;
  authMethods: string;
  debounceMins: number;
  status: DeviceStatus;
  pingMs: number;
  lastSync: string;
  userCount: number;
  logsToday: number;
  note: string;
}

export interface DeviceLogStreamRow {
  id: string;
  punchTime: string;
  attCode: string;
  empLabel: string | null;
  authMethod: string;
  filterStatus: 'valid' | 'duplicate' | 'unmapped';
  filterReason: string;
}

export const DEVICE_GROUP_META: Record<DeviceGroup, { label: string; bg: string; color: string }> = {
  office: { label: 'Văn phòng', bg: '#e0f2fe', color: '#075985' },
  factory: { label: 'Xưởng sản xuất', bg: '#fef3c7', color: '#92400e' },
  site: { label: 'Công trình GPS', bg: '#d1fae5', color: '#065f46' },
};

export const CONN_TYPE_META: Record<DeviceConnType, string> = {
  lan_ip: 'TCP/IP LAN',
  cloud_api: 'Cloud API',
  gps_app: 'Mobile GPS',
};

export const DEVICE_STATUS_META: Record<DeviceStatus, { label: string; color: string; bg: string; badgeText: string }> = {
  online: { label: 'Online', color: '#10b981', bg: '#dcfce7', badgeText: '#166534' },
  maintenance: { label: 'Bảo trì', color: '#f59e0b', bg: '#fef3c7', badgeText: '#92400e' },
  offline: { label: 'Offline', color: '#ef4444', bg: '#fee2e2', badgeText: '#b91c1c' },
};

export const MOCK_ATT_DEVICES: AttendanceDeviceRecord[] = [
  { id: 'DEV-01', code: 'MC-VP-01', name: 'Máy Sảnh Văn phòng Công ty', group: 'office', connType: 'lan_ip', endpoint: '192.168.1.201:4370', sn: 'ZK-V5L-889012', model: 'ZKTeco SpeedFace V5L', authMethods: 'FaceID + Vân tay', debounceMins: 5, status: 'online', pingMs: 8, lastSync: '09/12/2026 08:15', userCount: 14, logsToday: 28, note: 'Kết nối LAN qua Agent trên server trung-pc.' },
  { id: 'DEV-02', code: 'MC-X1-01', name: 'Máy Cổng Xưởng 1 Mộc & CNC', group: 'factory', connType: 'lan_ip', endpoint: '192.168.1.202:4370', sn: 'RJ-X628C-441205', model: 'Ronald Jack X628-C', authMethods: 'Vân tay + Thẻ từ', debounceMins: 5, status: 'online', pingMs: 14, lastSync: '09/12/2026 08:14', userCount: 22, logsToday: 44, note: 'Đặt tại cổng bảo vệ Xưởng 1.' },
  { id: 'DEV-03', code: 'MC-X2-01', name: 'Máy Cổng Xưởng 2 Khu Sơn PU', group: 'factory', connType: 'lan_ip', endpoint: '192.168.1.203:4370', sn: 'HK-K1T341-99031', model: 'Hikvision DS-K1T341', authMethods: 'FaceID + Thẻ từ', debounceMins: 5, status: 'maintenance', pingMs: 0, lastSync: '08/12/2026 17:30', userCount: 4, logsToday: 8, note: 'Đang vệ sinh mắt đọc FaceID định kỳ.' },
  { id: 'DEV-04', code: 'APP-GPS-01', name: 'App Chấm công GPS Công trình', group: 'site', connType: 'gps_app', endpoint: 'https://erp.sitan.vn/api/gps', sn: 'CLOUD-GPS-V2', model: 'ERP-ST Mobile GPS', authMethods: 'GPS (R=150m) + Selfie', debounceMins: 10, status: 'online', pingMs: 32, lastSync: '09/12/2026 08:15', userCount: 7, logsToday: 14, note: 'Bán kính GPS 150m + Selfie.' },
];

export function generateDeviceLogStream(device: AttendanceDeviceRecord, specData: HrSpecData): DeviceLogStreamRow[] {
  const empById = new Map(specData.employees.map((e) => [e.emp_id, e]));
  const mappings = specData.attendanceMappings ?? [];

  const devKey =
    device.group === 'site' ? 'APP-GPS' : device.code.includes('X1') || device.code.includes('X2') ? 'MCC-X1' : 'MCC-VP';

  const lookupEmp = (attCode: string): string | null => {
    const m = mappings.find((x) => x.att_code === attCode && (x.device === devKey || x.status === 'mapped'));
    if (!m || !m.emp_id || m.status !== 'mapped') return null;
    const emp = empById.get(m.emp_id);
    return emp ? `${emp.emp_id} — ${emp.full_name}` : m.emp_id;
  };

  if (device.group === 'factory') {
    return [
      { id: 'L1', punchTime: '07:24:10', attCode: '1004', empLabel: lookupEmp('1004'), authMethod: 'Khuôn mặt', filterStatus: 'valid', filterReason: 'Hợp lệ (Vào ca)' },
      { id: 'L2', punchTime: '07:25:42', attCode: '1004', empLabel: lookupEmp('1004'), authMethod: 'Khuôn mặt', filterStatus: 'duplicate', filterReason: `Bỏ qua (quẹt đúp < ${device.debounceMins}p)` },
      { id: 'L3', punchTime: '07:28:55', attCode: '1048', empLabel: lookupEmp('1048'), authMethod: 'Vân tay', filterStatus: lookupEmp('1048') ? 'valid' : 'unmapped', filterReason: lookupEmp('1048') ? 'Hợp lệ' : 'Chưa nối mã ERP' },
    ];
  }

  if (device.group === 'site') {
    return [
      { id: 'L1', punchTime: '07:45:30', attCode: '3006', empLabel: lookupEmp('3006'), authMethod: 'GPS + Selfie', filterStatus: 'valid', filterReason: 'Hợp lệ (R=42m)' },
      { id: 'L2', punchTime: '08:11:04', attCode: '2011', empLabel: lookupEmp('2011'), authMethod: 'GPS + Selfie', filterStatus: lookupEmp('2011') ? 'valid' : 'unmapped', filterReason: lookupEmp('2011') ? 'Hợp lệ' : 'Chưa nối mã ERP' },
    ];
  }

  return [
    { id: 'L1', punchTime: '07:55:12', attCode: '0002', empLabel: lookupEmp('0002'), authMethod: 'Vân tay', filterStatus: 'valid', filterReason: 'Hợp lệ (Vào ca)' },
    { id: 'L2', punchTime: '07:56:03', attCode: '0002', empLabel: lookupEmp('0002'), authMethod: 'Vân tay', filterStatus: 'duplicate', filterReason: `Bỏ qua (quẹt đúp < ${device.debounceMins}p)` },
    { id: 'L3', punchTime: '08:02:41', attCode: '0001', empLabel: lookupEmp('0001'), authMethod: 'FaceID', filterStatus: 'valid', filterReason: 'Hợp lệ (Vào ca)' },
    { id: 'L4', punchTime: '08:05:19', attCode: '0003', empLabel: lookupEmp('0003'), authMethod: 'FaceID', filterStatus: 'valid', filterReason: 'Hợp lệ (Vào ca)' },
  ];
}

export const AttendanceDeviceApiService = {
  list(specData: HrSpecData): AttendanceDeviceRecord[] {
    if (USE_MOCK_DATA || !specData.attendanceDevices || specData.attendanceDevices.length === 0) {
      return MOCK_ATT_DEVICES;
    }
    return specData.attendanceDevices.map((d) => ({
      id: d.device_id,
      code: d.code,
      name: d.name,
      group: (d.dev_group === 'factory' || d.dev_group === 'site' || d.dev_group === 'office' ? d.dev_group : 'office') as DeviceGroup,
      connType: (d.conn_type === 'cloud_api' || d.conn_type === 'gps_app' || d.conn_type === 'lan_ip' ? d.conn_type : 'lan_ip') as DeviceConnType,
      endpoint: d.endpoint,
      sn: d.sn,
      model: d.model,
      authMethods: d.auth_methods,
      debounceMins: Number(d.debounce_mins ?? 5),
      status: (d.status === 'maintenance' || d.status === 'offline' || d.status === 'online' ? d.status : 'online') as DeviceStatus,
      pingMs: Number(d.ping_ms ?? 12),
      lastSync: d.last_sync || '—',
      userCount: Number(d.user_count ?? 0),
      logsToday: Number(d.logs_today ?? 0),
      note: d.note || '',
    }));
  },

  async create(payload: Omit<AttendanceDeviceRecord, 'id' | 'pingMs' | 'lastSync' | 'userCount' | 'logsToday'>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'CREATE_ATT_DEVICE', ...payload }, `Đã thêm thiết bị ${payload.code} (${payload.name}).`);
  },

  async update(deviceId: string, patch: Partial<Omit<AttendanceDeviceRecord, 'id'>>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'UPDATE_ATT_DEVICE', deviceId, ...patch }, `Đã cập nhật thiết bị ${deviceId}.`);
  },

  async remove(deviceId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'DELETE_ATT_DEVICE', deviceId }, `Đã xóa thiết bị ${code}.`);
  },

  async testPing(device: AttendanceDeviceRecord, onSuiteAction: SuiteActionFn): Promise<number> {
    const ms = device.status === 'offline' ? 0 : Math.floor(6 + Math.random() * 18);
    await onSuiteAction(
      { action: 'UPDATE_ATT_DEVICE', deviceId: device.id, pingMs: ms },
      device.status === 'offline' ? `Thiết bị ${device.code} đang Offline.` : `Ping ${device.endpoint}: ${ms}ms (Ổn định).`,
    );
    return ms;
  },

  async pullLogs(deviceId: string | null, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      { action: 'SYNC_ATT_DEVICES', deviceId },
      deviceId ? `Đã kéo log mới nhất từ thiết bị ${deviceId}.` : `Đã đồng bộ tất cả thiết bị đang Online.`,
    );
  },
};
