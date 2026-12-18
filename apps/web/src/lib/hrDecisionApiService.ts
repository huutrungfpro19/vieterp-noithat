import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type HrDecisionType =
  | 'appointment'
  | 'salary_adjust'
  | 'reward'
  | 'discipline'
  | 'termination';

export type HrDecisionStatus = 'pending' | 'signed' | 'applied' | 'cancelled';

export interface HrDecisionRecord {
  id: string;
  decNo: string;
  type: HrDecisionType;
  empCode: string;
  empName: string;
  dept: string;
  title: string;
  changeSummary: string;
  effectiveDate: string;
  amount: number;
  syncTarget: string;
  status: HrDecisionStatus;
  signer: string;
  reason: string;
}

export const DECISION_TYPE_META: Record<
  HrDecisionType,
  { label: string; shortLabel: string; bg: string; text: string; border: string }
> = {
  appointment: {
    label: 'Bổ nhiệm / Điều chuyển',
    shortLabel: 'Bổ nhiệm',
    bg: '#EFF6FF',
    text: '#1D4ED8',
    border: '#BFDBFE',
  },
  salary_adjust: {
    label: 'Điều chỉnh lương / Nâng bậc',
    shortLabel: 'Điều chỉnh lương',
    bg: '#F5F3FF',
    text: '#6D28D9',
    border: '#DDD6FE',
  },
  reward: {
    label: 'Khen thưởng',
    shortLabel: 'Khen thưởng',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
  },
  discipline: {
    label: 'Kỷ luật / Phạt',
    shortLabel: 'Kỷ luật',
    bg: '#FFFBEB',
    text: '#B45309',
    border: '#FDE68A',
  },
  termination: {
    label: 'Nghỉ việc / Thanh lý HĐ',
    shortLabel: 'Nghỉ việc',
    bg: '#FEF2F2',
    text: '#B91C1C',
    border: '#FECACA',
  },
};

export const DECISION_STATUS_META: Record<
  HrDecisionStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: { label: 'Chờ duyệt ký', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  signed: { label: 'Đã ký ban hành', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  applied: { label: 'Đã đồng bộ ERP', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  cancelled: { label: 'Đã hủy', bg: '#F1F5F9', text: '#64748B', border: '#CBD5E1' },
};

export const MOCK_HR_DECISIONS: HrDecisionRecord[] = [
  {
    id: 'DC-01',
    decNo: 'QĐ-BN-2026/08',
    type: 'appointment',
    empCode: 'NV004',
    empName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất',
    title: 'V/v Bổ nhiệm Quản đốc Xưởng Sản xuất',
    changeSummary: 'Tổ trưởng SX → Quản đốc Xưởng (+1.5tr PC)',
    effectiveDate: '2026-11-01',
    amount: 1500000,
    syncTarget: 'Hồ sơ NV • Phụ lục HĐ',
    status: 'applied',
    signer: 'Nguyễn Minh Quân',
    reason: 'Căn cứ năng lực điều hành sản xuất và nhu cầu mở rộng Xưởng CNC & Mộc.',
  },
  {
    id: 'DC-02',
    decNo: 'QĐ-TL-2026/15',
    type: 'salary_adjust',
    empCode: 'NV005',
    empName: 'Vũ Đức Thịnh',
    dept: 'Phòng Kế Toán',
    title: 'V/v Điều chỉnh nâng bậc lương định kỳ',
    changeSummary: '12.500.000 → 14.500.000 đ (Bậc 3)',
    effectiveDate: '2026-12-20',
    amount: 2000000,
    syncTarget: 'Hồ sơ NV • Hợp đồng LĐ',
    status: 'pending',
    signer: 'Nguyễn Minh Quân',
    reason: 'Hoàn thành xuất sắc công tác quyết toán thuế và kiểm soát chi phí công trình năm 2026.',
  },
  {
    id: 'DC-03',
    decNo: 'QĐ-KT-2026/22',
    type: 'reward',
    empCode: 'NV006',
    empName: 'Phạm Quốc Huy',
    dept: 'Đội Thi Công Công Trình',
    title: 'V/v Khen thưởng tiến độ công trình Villa Q2',
    changeSummary: '+1.000.000 đ (Thưởng dự án)',
    effectiveDate: '2026-12-10',
    amount: 1000000,
    syncTarget: 'Bảng lương T12/2026',
    status: 'signed',
    signer: 'Nguyễn Minh Quân',
    reason: 'Bàn giao công trình nội thất Villa Q2 vượt tiến độ 4 ngày, nghiệm thu 0 lỗi kỹ thuật.',
  },
  {
    id: 'DC-04',
    decNo: 'QĐ-KT-2026/24',
    type: 'reward',
    empCode: 'NV003',
    empName: 'Trần Thu Hà',
    dept: 'Phòng Thiết Kế',
    title: 'V/v Thưởng sáng kiến chuẩn hóa thư viện 3D',
    changeSummary: '+1.500.000 đ (Sáng kiến TK)',
    effectiveDate: '2026-12-15',
    amount: 1500000,
    syncTarget: 'Bảng lương T12/2026',
    status: 'pending',
    signer: 'Nguyễn Minh Quân',
    reason: 'Chuẩn hóa bộ thư viện module tủ bếp giúp rút ngắn 30% thời gian ra bản vẽ shopdrawing.',
  },
  {
    id: 'DC-05',
    decNo: 'QĐ-KL-2026/05',
    type: 'discipline',
    empCode: 'NV004',
    empName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất',
    title: 'V/v Xử lý vi phạm quy định 5S khu vực CNC',
    changeSummary: '-500.000 đ + Cảnh cáo lần 1',
    effectiveDate: '2026-12-08',
    amount: -500000,
    syncTarget: 'Bảng lương T12/2026',
    status: 'applied',
    signer: 'Nguyễn Minh Quân',
    reason: 'Để tồn đọng bụi gỗ và chưa thu dọn dụng cụ cuối ca ngày 07/12/2026.',
  },
  {
    id: 'DC-06',
    decNo: 'QĐ-TV-2026/09',
    type: 'termination',
    empCode: 'NV007',
    empName: 'Nguyễn Thảo Vy',
    dept: 'Phòng Thiết Kế',
    title: 'V/v Chấm dứt thử việc theo nguyện vọng cá nhân',
    changeSummary: 'Nghỉ việc • Khóa mã chấm công',
    effectiveDate: '2026-12-31',
    amount: 0,
    syncTarget: 'Hồ sơ NV • Chấm công • HĐLĐ',
    status: 'pending',
    signer: 'Nguyễn Minh Quân',
    reason: 'Nhân sự có đơn xin nghỉ việc vì lý do gia đình, bàn giao xong file thiết kế.',
  },
];

export class HrDecisionApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  async list(): Promise<HrDecisionRecord[]> {
    if (USE_MOCK_DATA) {
      return [...MOCK_HR_DECISIONS];
    }
    const rows = this.specData?.hrDecisions || [];
    if (rows.length === 0) return [...MOCK_HR_DECISIONS];

    return rows.map((r) => ({
      id: r.dec_id,
      decNo: r.dec_no,
      type: (r.dec_type as HrDecisionType) || 'appointment',
      empCode: r.emp_code,
      empName: r.emp_name,
      dept: r.dept || '',
      title: r.title,
      changeSummary: r.change_summary || '',
      effectiveDate: r.effective_date ? String(r.effective_date).slice(0, 10) : '',
      amount: Number(r.amount ?? 0),
      syncTarget: r.sync_target || '',
      status: (r.status as HrDecisionStatus) || 'pending',
      signer: r.signer || 'Ong Hữu Trung',
      reason: r.reason || '',
    }));
  }

  async create(payload: Omit<HrDecisionRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_HR_DECISION', ...payload }, `Đã lập quyết định ${payload.decNo}`);
  }

  async update(id: string, payload: Partial<HrDecisionRecord>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_HR_DECISION', decId: id, ...payload }, `Đã cập nhật quyết định ${payload.decNo || id}`);
  }

  async destroy(id: string, decNo?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_HR_DECISION', decId: id }, `Đã xóa quyết định ${decNo || id}`);
  }

  async approveAndSign(id: string, signer = 'Ong Hữu Trung') {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'SIGN_HR_DECISION', decId: id, signer }, `Đã duyệt & ký ban hành quyết định`);
  }

  async cancelDecision(id: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CANCEL_HR_DECISION', decId: id }, `Đã hủy quyết định`);
  }

  async syncToErp(decision: HrDecisionRecord) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'SYNC_HR_DECISION_TO_ERP',
        decId: decision.id,
        type: decision.type,
        empCode: decision.empCode,
        amount: decision.amount,
      },
      `Đã đồng bộ ${decision.decNo} sang ${decision.syncTarget || 'ERP'}`,
    );
  }
}
