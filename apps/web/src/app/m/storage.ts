import type {
  DailyAttendanceRecord,
  LeaveRequestItem,
  MobileUser,
  PayslipItem,
  ProposalItem,
} from './types';

const KEYS = {
  session: 'vieterp_mobile_v1_session',
  attendance: 'vieterp_mobile_v1_attendance',
  leaves: 'vieterp_mobile_v1_leaves',
  proposals: 'vieterp_mobile_v1_proposals',
};

export const DEMO_USERS: Array<MobileUser & { passwordHint: string }> = [
  {
    id: 'demo-staff-01',
    employeeCode: 'NV-0108',
    fullName: 'Nguyễn Minh Tuấn',
    email: 'tuan.nguyen@next9erp.vn',
    phone: '0901234567',
    departmentName: 'Phòng Kỹ thuật & Thi công',
    roleCode: 'STAFF',
    positionTitle: 'Chuyên viên Triển khai Nội thất',
    passwordHint: '123456',
  },
  {
    id: 'demo-manager-01',
    employeeCode: 'QL-0021',
    fullName: 'Trần Thị Lan Anh',
    email: 'lananh.tran@next9erp.vn',
    phone: '0912345678',
    departmentName: 'Phòng Hành chính Nhân sự',
    roleCode: 'MANAGER',
    positionTitle: 'Trưởng phòng Nhân sự',
    passwordHint: '123456',
  },
];

function todayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildSeedAttendance(): DailyAttendanceRecord[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const today = now.getDate();
  const records: DailyAttendanceRecord[] = [];

  for (let day = 1; day < today; day++) {
    const dt = new Date(y, m, day);
    const dow = dt.getDay();
    if (dow === 0) continue; // Chủ nhật nghỉ

    const date = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (day === 5) {
      records.push({
        id: `att-${date}`,
        date,
        checkInTime: '08:42',
        checkOutTime: '17:35',
        locationLabel: 'Văn phòng chính — Q. Bình Thạnh',
        workHours: 7.9,
        workUnit: 1,
        status: 'late',
        note: 'Đi muộn 12 phút',
      });
    } else if (day === 11) {
      records.push({
        id: `att-${date}`,
        date,
        checkInTime: null,
        checkOutTime: null,
        locationLabel: 'Nghỉ phép năm (Đã duyệt)',
        workHours: 0,
        workUnit: 1,
        status: 'leave',
        note: 'Đơn phép #LV-102',
      });
    } else if (dow === 6) {
      records.push({
        id: `att-${date}`,
        date,
        checkInTime: '08:22',
        checkOutTime: '12:05',
        locationLabel: 'Văn phòng chính — Q. Bình Thạnh',
        workHours: 3.7,
        workUnit: 0.5,
        status: 'on_time',
        note: 'Ca sáng thứ 7',
      });
    } else {
      records.push({
        id: `att-${date}`,
        date,
        checkInTime: '08:19',
        checkOutTime: '17:34',
        locationLabel: 'Văn phòng chính — Q. Bình Thạnh',
        workHours: 8.0,
        workUnit: 1,
        status: 'on_time',
      });
    }
  }

  return records.sort((a, b) => b.date.localeCompare(a.date));
}

const SEED_LEAVES: LeaveRequestItem[] = [
  {
    id: 'LV-104',
    type: 'Nghỉ phép năm',
    fromDate: '2026-12-28',
    toDate: '2026-12-29',
    days: 2,
    reason: 'Về quê giải quyết việc gia đình cuối năm',
    status: 'pending',
    approverName: 'Trần Thị Lan Anh',
    createdAt: '2026-12-21 09:15',
  },
  {
    id: 'LV-102',
    type: 'Nghỉ phép năm',
    fromDate: '2026-12-11',
    toDate: '2026-12-11',
    days: 1,
    reason: 'Khám sức khỏe định kỳ',
    status: 'approved',
    approverName: 'Trần Thị Lan Anh',
    createdAt: '2026-12-09 14:20',
  },
  {
    id: 'LV-098',
    type: 'Đi muộn / Về sớm',
    fromDate: '2026-11-26',
    toDate: '2026-11-26',
    days: 0.25,
    reason: 'Kẹt xe tuyến đường Nguyễn Hữu Cảnh',
    status: 'approved',
    approverName: 'Đặng Quốc Bảo',
    createdAt: '2026-11-26 08:40',
  },
];

const SEED_PROPOSALS: ProposalItem[] = [
  {
    id: 'DX-209',
    category: 'Tạm ứng',
    title: 'Tạm ứng chi phí khảo sát công trình Quận 2',
    amount: 3500000,
    description: 'Chi phí di chuyển, đo đạc hiện trạng và gửi mẫu vật liệu cho khách hàng dự án Thảo Điền.',
    status: 'pending',
    approverName: 'Đặng Quốc Bảo',
    createdAt: '2026-12-20 16:05',
  },
  {
    id: 'DX-204',
    category: 'Thanh toán chi phí',
    title: 'Thanh toán tiền tiếp khách ký hợp đồng nội thất',
    amount: 1850000,
    description: 'Có hóa đơn VAT đính kèm theo quy định công ty.',
    status: 'approved',
    approverName: 'Trần Thị Lan Anh',
    createdAt: '2026-12-14 11:30',
  },
  {
    id: 'DX-199',
    category: 'Mua sắm thiết bị',
    title: 'Đề xuất cấp thêm thước đo laser Bosch GLM 50',
    amount: 2450000,
    description: 'Thước cũ bị hỏng cảm biến, cần thay thế để kịp tiến độ nghiệm thu.',
    status: 'rejected',
    approverName: 'Đặng Quốc Bảo',
    createdAt: '2026-12-04 10:12',
  },
];

export const SEED_PAYSLIPS: PayslipItem[] = [
  {
    id: 'PS-2026-12',
    month: '2026-12',
    monthLabel: 'Tháng 12 / 2026 (Tạm tính)',
    standardWorkDays: 24,
    actualWorkDays: 18.5,
    baseSalary: 16500000,
    allowance: 1800000,
    overtimePay: 950000,
    bonus: 1500000,
    insuranceDeduction: 1732500,
    taxDeduction: 415000,
    otherDeduction: 0,
    netSalary: 18602500,
    paidDate: 'Dự kiến 05/01/2027',
    status: 'processing',
  },
  {
    id: 'PS-2026-11',
    month: '2026-11',
    monthLabel: 'Tháng 11 / 2026',
    standardWorkDays: 24,
    actualWorkDays: 24,
    baseSalary: 16500000,
    allowance: 1800000,
    overtimePay: 1420000,
    bonus: 2000000,
    insuranceDeduction: 1732500,
    taxDeduction: 560000,
    otherDeduction: 0,
    netSalary: 19427500,
    paidDate: 'Đã chi 05/12/2026',
    status: 'paid',
  },
  {
    id: 'PS-2026-10',
    month: '2026-10',
    monthLabel: 'Tháng 10 / 2026',
    standardWorkDays: 25,
    actualWorkDays: 24.5,
    baseSalary: 16500000,
    allowance: 1800000,
    overtimePay: 680000,
    bonus: 1000000,
    insuranceDeduction: 1732500,
    taxDeduction: 380000,
    otherDeduction: 100000,
    netSalary: 17767500,
    paidDate: 'Đã chi 05/11/2026',
    status: 'paid',
  },
];

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors in private mode
  }
}

export function getSavedSession(): MobileUser | null {
  return safeRead<MobileUser | null>(KEYS.session, null);
}

export function saveSession(user: MobileUser | null): void {
  if (typeof window === 'undefined') return;
  if (!user) {
    window.localStorage.removeItem(KEYS.session);
    return;
  }
  safeWrite(KEYS.session, user);
}

export function getAttendanceRecords(): DailyAttendanceRecord[] {
  const existing = safeRead<DailyAttendanceRecord[] | null>(KEYS.attendance, null);
  if (existing) return existing;
  const seeded = buildSeedAttendance();
  safeWrite(KEYS.attendance, seeded);
  return seeded;
}

export function saveAttendanceRecords(records: DailyAttendanceRecord[]): void {
  safeWrite(KEYS.attendance, records);
}

export function getTodayAttendance(records: DailyAttendanceRecord[]): DailyAttendanceRecord | undefined {
  const today = todayStr();
  return records.find((r) => r.date === today);
}

export function getTodayDateStr(): string {
  return todayStr();
}

export function getLeaveRequests(): LeaveRequestItem[] {
  const existing = safeRead<LeaveRequestItem[] | null>(KEYS.leaves, null);
  if (existing) return existing;
  safeWrite(KEYS.leaves, SEED_LEAVES);
  return SEED_LEAVES;
}

export function saveLeaveRequests(items: LeaveRequestItem[]): void {
  safeWrite(KEYS.leaves, items);
}

export function getProposals(): ProposalItem[] {
  const existing = safeRead<ProposalItem[] | null>(KEYS.proposals, null);
  if (existing) return existing;
  safeWrite(KEYS.proposals, SEED_PROPOSALS);
  return SEED_PROPOSALS;
}

export function saveProposals(items: ProposalItem[]): void {
  safeWrite(KEYS.proposals, items);
}
