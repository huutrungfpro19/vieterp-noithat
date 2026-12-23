export interface MobileUser {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  departmentName: string;
  roleCode: string;
  positionTitle: string;
}

export type AttendanceStatus = 'on_time' | 'late' | 'early_leave' | 'leave' | 'absent';

export interface DailyAttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  checkInTime: string | null; // HH:mm
  checkOutTime: string | null; // HH:mm
  locationLabel: string;
  coordinates?: { lat: number; lng: number };
  workHours: number;
  workUnit: number; // 1.0, 0.5, 0
  status: AttendanceStatus;
  note?: string;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveRequestItem {
  id: string;
  type: 'Nghỉ phép năm' | 'Nghỉ ốm' | 'Đi muộn / Về sớm' | 'Công tác' | 'Nghỉ không lương';
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: RequestStatus;
  approverName: string;
  createdAt: string;
}

export interface ProposalItem {
  id: string;
  category: 'Tạm ứng' | 'Thanh toán chi phí' | 'Mua sắm thiết bị' | 'Đề xuất tăng ca' | 'Đề xuất khác';
  title: string;
  amount: number; // VND, 0 if non-financial
  description: string;
  status: RequestStatus;
  approverName: string;
  createdAt: string;
}

export interface PayslipItem {
  id: string;
  month: string; // YYYY-MM
  monthLabel: string; // Tháng 12/2026
  standardWorkDays: number;
  actualWorkDays: number;
  baseSalary: number;
  allowance: number;
  overtimePay: number;
  bonus: number;
  insuranceDeduction: number;
  taxDeduction: number;
  otherDeduction: number;
  netSalary: number;
  paidDate: string;
  status: 'paid' | 'processing';
}
