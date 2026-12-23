import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type MobilePunchType = 'check_in' | 'check_out';
export type MobileLogStatus = 'approved' | 'pending' | 'rejected';
export type DeviceSecurityType = 'valid_device' | 'unknown_device' | 'fake_gps';

export interface MobileAttendanceLogRecord {
  id: string;
  empCode: string;
  fullName: string;
  dept: string;
  siteCode: string;
  siteName: string;
  punchType: MobilePunchType;
  checkTime: string; // ISO
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  gpsLat: number;
  gpsLng: number;
  distanceM: number;
  allowedRadiusM: number;
  faceMatchPct: number;
  deviceSecurity: DeviceSecurityType;
  deviceId: string;
  employeeNote: string;
  reviewerNote: string;
  status: MobileLogStatus;
}

export interface MobileAttendanceLocationRecord {
  id: string;
  siteCode: string;
  siteName: string;
  address: string;
  gpsLat: number;
  gpsLng: number;
  allowedRadiusM: number;
  isActive: boolean;
  note: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export interface MobileDailySummaryRow {
  key: string; // `${date}::${empCode}`
  date: string;
  empCode: string;
  fullName: string;
  dept: string;
  siteCode: string;
  siteName: string;
  firstIn: string | null;
  lastOut: string | null;
  totalHours: number;
  convertedWorkday: 1.0 | 0.5 | 0.0;
  summaryStatusLabel: 'Đủ công' | 'Đã tổng hợp' | 'Thiếu Check-out';
  pendingCount: number;
  approvedLogs: MobileAttendanceLogRecord[];
  allLogs: MobileAttendanceLogRecord[];
}

export const SECURITY_META: Record<
  DeviceSecurityType,
  { label: string; bg: string; color: string; border: string }
> = {
  valid_device: {
    label: 'Đúng thiết bị',
    bg: '#ECFDF5',
    color: '#047857',
    border: '#A7F3D0',
  },
  unknown_device: {
    label: 'Máy lạ',
    bg: '#FFFBEB',
    color: '#B45309',
    border: '#FDE68A',
  },
  fake_gps: {
    label: 'Fake GPS!',
    bg: '#FEF2F2',
    color: '#B91C1C',
    border: '#FECACA',
  },
};

export const MOBILE_STATUS_META: Record<
  MobileLogStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  approved: {
    label: 'Đã duyệt hợp lệ',
    bg: '#ECFDF5',
    color: '#047857',
    border: '#A7F3D0',
  },
  pending: {
    label: 'Chờ duyệt / Cảnh báo',
    bg: '#FFFBEB',
    color: '#B45309',
    border: '#FDE68A',
  },
  rejected: {
    label: 'Đã từ chối',
    bg: '#FEF2F2',
    color: '#B91C1C',
    border: '#FECACA',
  },
};

export const MOCK_MOBILE_LOGS: MobileAttendanceLogRecord[] = [
  {
    id: 'MOB-01',
    empCode: 'NV006',
    fullName: 'Phạm Quốc Huy',
    dept: 'Đội Thi Công Công Trình',
    siteCode: 'CT-THU-DUC',
    siteName: 'Biệt thự Thảo Điền - Thủ Đức',
    punchType: 'check_in',
    checkTime: '2026-12-10T07:32:00+07:00',
    date: '2026-12-10',
    time: '07:32',
    gpsLat: 10.80312,
    gpsLng: 106.73345,
    distanceM: 18,
    allowedRadiusM: 150,
    faceMatchPct: 98,
    deviceSecurity: 'valid_device',
    deviceId: 'iPhone14Pro-HUY',
    employeeNote: 'Có mặt kiểm tra vật tư gỗ óc chó',
    reviewerNote: 'Hợp lệ',
    status: 'approved',
  },
  {
    id: 'MOB-02',
    empCode: 'NV006',
    fullName: 'Phạm Quốc Huy',
    dept: 'Đội Thi Công Công Trình',
    siteCode: 'CT-THU-DUC',
    siteName: 'Biệt thự Thảo Điền - Thủ Đức',
    punchType: 'check_out',
    checkTime: '2026-12-10T17:15:00+07:00',
    date: '2026-12-10',
    time: '17:15',
    gpsLat: 10.80318,
    gpsLng: 106.73341,
    distanceM: 22,
    allowedRadiusM: 150,
    faceMatchPct: 97,
    deviceSecurity: 'valid_device',
    deviceId: 'iPhone14Pro-HUY',
    employeeNote: 'Hoàn thành nghiệm thu phần thô',
    reviewerNote: 'Hợp lệ',
    status: 'approved',
  },
];

function formatDateTimeParts(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) || '08:00' };
  }
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  return {
    date: vn.toISOString().slice(0, 10),
    time: vn.toISOString().slice(11, 16),
  };
}

export function aggregateMobileDailySummary(
  logs: MobileAttendanceLogRecord[],
): MobileDailySummaryRow[] {
  const groups = new Map<string, MobileAttendanceLogRecord[]>();
  for (const log of logs) {
    const key = `${log.date}::${log.empCode}`;
    const arr = groups.get(key) || [];
    arr.push(log);
    groups.set(key, arr);
  }

  const rows: MobileDailySummaryRow[] = [];
  for (const [key, list] of groups.entries()) {
    const sortedAll = [...list].sort(
      (a, b) => new Date(a.checkTime).getTime() - new Date(b.checkTime).getTime(),
    );
    const pendingCount = sortedAll.filter((l) => l.status === 'pending').length;
    const approved = sortedAll.filter((l) => l.status === 'approved');

    const checkIns = approved.filter((l) => l.punchType === 'check_in');
    const checkOuts = approved.filter((l) => l.punchType === 'check_out');

    const firstInLog = checkIns[0] || approved[0] || null;
    const lastOutLog =
      checkOuts.length > 0
        ? checkOuts[checkOuts.length - 1]
        : approved.length > 1
          ? approved[approved.length - 1]
          : null;

    let totalHours = 0;
    if (firstInLog && lastOutLog && firstInLog.id !== lastOutLog.id) {
      totalHours =
        Math.round(
          ((new Date(lastOutLog.checkTime).getTime() -
            new Date(firstInLog.checkTime).getTime()) /
            3600000) *
            100,
        ) / 100;
      if (totalHours < 0) totalHours = 0;
    }

    let convertedWorkday: 1.0 | 0.5 | 0.0 = 0.0;
    let summaryStatusLabel: MobileDailySummaryRow['summaryStatusLabel'] = 'Thiếu Check-out';
    if (firstInLog && lastOutLog && totalHours >= 7.5) {
      convertedWorkday = 1.0;
      summaryStatusLabel = 'Đủ công';
    } else if (firstInLog && lastOutLog && totalHours >= 3.5) {
      convertedWorkday = 0.5;
      summaryStatusLabel = 'Đã tổng hợp';
    }

    const rep = firstInLog || sortedAll[0];
    rows.push({
      key,
      date: rep.date,
      empCode: rep.empCode,
      fullName: rep.fullName,
      dept: rep.dept,
      siteCode: rep.siteCode,
      siteName: rep.siteName,
      firstIn: firstInLog ? firstInLog.time : null,
      lastOut: lastOutLog ? lastOutLog.time : null,
      totalHours,
      convertedWorkday,
      summaryStatusLabel,
      pendingCount,
      approvedLogs: approved,
      allLogs: sortedAll,
    });
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date) || a.empCode.localeCompare(b.empCode));
}

export class MobileAttendanceApiService {
  static getMobileLogs(
    params?: {
      fromDate?: string;
      toDate?: string;
      siteCode?: string;
      status?: string;
      search?: string;
    },
    specData?: HrSpecData | null,
  ): MobileAttendanceLogRecord[] {
    let list: MobileAttendanceLogRecord[];
    if (USE_MOCK_DATA) {
      list = [...MOCK_MOBILE_LOGS];
    } else {
      const raw =
        ((specData as unknown as { mobileAttendanceLogs?: Array<Record<string, unknown>> })
          ?.mobileAttendanceLogs) ?? [];
      const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
      const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
      list = raw.map((r) => {
        const empCode = String(r.emp_code || '');
        const emp = emps.find((e) => String(e.emp_id) === empCode);
        const dept = emp
          ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || ''))
          : null;
        const checkTime = String(r.check_time || new Date().toISOString());
        const parts = formatDateTimeParts(checkTime);
        return {
          id: String(r.log_id || ''),
          empCode,
          fullName: String(emp?.full_name || empCode),
          dept: String(dept?.dept_name || emp?.dept_id || '—'),
          siteCode: String(r.site_code || ''),
          siteName: String(r.site_name || ''),
          punchType: (String(r.punch_type || 'check_in') as MobilePunchType),
          checkTime,
          date: parts.date,
          time: parts.time,
          gpsLat: Number(r.gps_lat ?? 10.8),
          gpsLng: Number(r.gps_lng ?? 106.7),
          distanceM: Number(r.distance_m ?? 0),
          allowedRadiusM: Number(r.allowed_radius_m ?? 150),
          faceMatchPct: Number(r.face_match_pct ?? 95),
          deviceSecurity: (String(r.device_security || 'valid_device') as DeviceSecurityType),
          deviceId: String(r.device_id || ''),
          employeeNote: String(r.employee_note || ''),
          reviewerNote: String(r.reviewer_note || ''),
          status: (String(r.status || 'pending') as MobileLogStatus),
        };
      });
    }

    if (!params) return list;
    const q = (params.search || '').trim().toLowerCase();
    return list.filter((item) => {
      if (params.fromDate && item.date < params.fromDate) return false;
      if (params.toDate && item.date > params.toDate) return false;
      if (params.siteCode && params.siteCode !== 'all' && item.siteCode !== params.siteCode) {
        return false;
      }
      if (params.status && params.status !== 'all' && item.status !== params.status) {
        return false;
      }
      if (q) {
        const hay =
          `${item.empCode} ${item.fullName} ${item.siteName} ${item.siteCode} ${item.employeeNote}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  static getLocations(specData?: HrSpecData | null): MobileAttendanceLocationRecord[] {
    const raw =
      ((specData as unknown as { mobileAttendanceLocations?: Array<Record<string, unknown>> })
        ?.mobileAttendanceLocations) ?? [];
    return raw.map((r) => ({
      id: String(r.location_id || r.id || ''),
      siteCode: String(r.site_code || ''),
      siteName: String(r.site_name || ''),
      address: String(r.address || ''),
      gpsLat: Number(r.gps_lat ?? 10.80312),
      gpsLng: Number(r.gps_lng ?? 106.73345),
      allowedRadiusM: Number(r.allowed_radius_m ?? 150),
      isActive: r.is_active !== undefined ? Boolean(r.is_active) : true,
      note: String(r.note || ''),
      createdBy: String(r.created_by || ''),
      createdAt: String(r.created_at || ''),
      updatedAt: String(r.updated_at || ''),
    }));
  }

  static async createLocation(
    payload: Omit<MobileAttendanceLocationRecord, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<MobileAttendanceLocationRecord> {
    const id = `LOC-${Date.now().toString().slice(-6)}`;
    const record: MobileAttendanceLocationRecord = {
      id,
      ...payload,
      siteCode: payload.siteCode.trim().toUpperCase(),
      siteName: payload.siteName.trim(),
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'CREATE_MOBILE_LOCATION', ...record },
        `Đã thêm vị trí chấm công ${record.siteName} (${record.siteCode})`,
      );
    }
    return record;
  }

  static async updateLocation(
    id: string,
    payload: Partial<Omit<MobileAttendanceLocationRecord, 'id'>>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'UPDATE_MOBILE_LOCATION', id, ...payload },
        `Đã cập nhật vị trí chấm công ${payload.siteName || id}`,
      );
    }
  }

  static async toggleLocationActive(
    id: string,
    isActive: boolean,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'TOGGLE_MOBILE_LOCATION', id, isActive },
        isActive ? 'Đã kích hoạt hiệu lực vị trí chấm công' : 'Đã ngưng hiệu lực vị trí chấm công',
      );
    }
  }

  static async deleteLocation(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'DELETE_MOBILE_LOCATION', id },
        `Đã xóa vị trí chấm công ${id}`,
      );
    }
  }

  static async syncFromMobileWebhook(
    specData?: HrSpecData | null,
    onSuiteAction?: SuiteActionFn,
    currentLocations?: MobileAttendanceLocationRecord[],
  ): Promise<MobileAttendanceLogRecord[]> {
    const locations = currentLocations ?? MobileAttendanceApiService.getLocations(specData);
    const activeLocations = locations.filter((loc) => loc.isActive);
    if (activeLocations.length === 0) {
      throw new Error(
        'Không thể ghi nhận chấm công: Hiện không có vị trí nào đang còn hiệu lực trong Cấu hình vị trí.',
      );
    }

    const targetLoc = activeLocations[0];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const emp6 = emps.find((e) => String(e.emp_id) === 'NV006');
    const nowIso = new Date().toISOString();
    const parts = formatDateTimeParts(nowIso);
    const gpsLat = Number((targetLoc.gpsLat + 0.00004).toFixed(6));
    const gpsLng = Number((targetLoc.gpsLng - 0.00003).toFixed(6));
    const distanceM = haversineMeters(gpsLat, gpsLng, targetLoc.gpsLat, targetLoc.gpsLng);

    const newBatch: MobileAttendanceLogRecord[] = [
      {
        id: `MOB-${Date.now().toString().slice(-5)}`,
        empCode: 'NV006',
        fullName: String(emp6?.full_name || 'Phạm Quốc Huy'),
        dept: 'Đội Thi Công Công Trình',
        siteCode: targetLoc.siteCode,
        siteName: targetLoc.siteName,
        punchType: 'check_in',
        checkTime: nowIso,
        date: parts.date,
        time: parts.time,
        gpsLat,
        gpsLng,
        distanceM,
        allowedRadiusM: targetLoc.allowedRadiusM,
        faceMatchPct: 97,
        deviceSecurity: 'valid_device',
        deviceId: 'iPhone14Pro-HUY',
        employeeNote: `Đồng bộ từ Webhook APP-GPS-01 (${targetLoc.siteCode})`,
        reviewerNote: '',
        status: 'pending',
      },
    ];
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'SYNC_MOBILE_ATTENDANCE_LOGS', records: newBatch },
        `Đã nhận ${newBatch.length} bản ghi mới từ Mobile App (APP-GPS-01)`,
      );
    }
    return newBatch;
  }

  static async approveLog(
    id: string,
    reviewerNote: string,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'APPROVE_MOBILE_LOG', logId: id, reviewerNote },
        `Đã duyệt bản ghi Mobile ${id}`,
      );
    }
  }

  static async rejectLog(
    id: string,
    reason: string,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'REJECT_MOBILE_LOG', logId: id, reason },
        `Đã từ chối bản ghi Mobile ${id}`,
      );
    }
  }

  static async resetToPending(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'RESET_MOBILE_LOG_PENDING', logId: id },
        `Đã đưa bản ghi ${id} về Chờ duyệt lại`,
      );
    }
  }

  static async pushSummaryToTimesheet(
    rows: MobileDailySummaryRow[],
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'PUSH_MOBILE_SUMMARY_TO_TIMESHEET', rows },
        `Đã đẩy ${rows.length} dòng công quy đổi sang Bảng chấm công tổng hợp`,
      );
    }
  }
}
