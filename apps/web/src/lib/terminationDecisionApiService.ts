import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type TerminationType =
  | 'resignation'
  | 'contract_end'
  | 'probation_fail'
  | 'layoff'
  | 'dismissal';

export type ReasonGroup =
  | 'compensation'
  | 'environment'
  | 'personal'
  | 'career'
  | 'performance';

export type TerminationStatus = 'pending' | 'signed' | 'settled' | 'cancelled';

export interface TerminationDecisionRecord {
  id: string;
  decNo: string;
  termType: TerminationType;
  empCode: string;
  empName: string;
  dept: string;
  position: string;
  tenureMonths: number;
  reasonGroup: ReasonGroup;
  reasonDetail: string;
  submitDate: string;
  lastWorkDate: string;
  noticeDays: number;
  handoverDone: boolean;
  settlementAmount: number;
  status: TerminationStatus;
  signer: string;
}

export const TERM_TYPE_META: Record<
  TerminationType,
  { label: string; bg: string; text: string; border: string }
> = {
  resignation: { label: 'Xin nghỉ theo nguyện vọng', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  contract_end: { label: 'Hết hạn HĐ không tái ký', bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  probation_fail: { label: 'Không đạt thử việc', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  layoff: { label: 'Thỏa thuận chấm dứt HĐ', bg: '#F5F3FF', text: '#6D28D9', border: '#DDD6FE' },
  dismissal: { label: 'Sa thải kỷ luật', bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
};

export const REASON_GROUP_META: Record<
  ReasonGroup,
  { label: string; color: string; recommendation: string }
> = {
  compensation: {
    label: 'Lương & Phúc lợi',
    color: '#2563EB',
    recommendation: 'Rà soát thang lương ngành nội thất & bổ sung phụ cấp tay nghề/khoán sản lượng.',
  },
  environment: {
    label: 'Môi trường & Áp lực công việc',
    color: '#F59E0B',
    recommendation: 'Cân đối lại khối lượng bản vẽ / ca kíp xưởng và cải thiện thông gió, 5S.',
  },
  personal: {
    label: 'Cá nhân / Gia đình / Sức khỏe',
    color: '#10B981',
    recommendation: 'Hỗ trợ linh hoạt phép năm hoặc chuyển ca phù hợp nếu nhân sự có tay nghề cao.',
  },
  career: {
    label: 'Định hướng / Chuyển nghề',
    color: '#8B5CF6',
    recommendation: 'Xây dựng lộ trình thăng bậc (L1–L5) và đào tạo chéo nội bộ.',
  },
  performance: {
    label: 'Kỷ luật / Tay nghề không đạt',
    color: '#EF4444',
    recommendation: 'Siết chặt bài test tay nghề CNC/Sơn PU đầu vào và kèm cặp 14 ngày đầu.',
  },
};

export const TERM_STATUS_META: Record<
  TerminationStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: { label: 'Chờ duyệt ký', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  signed: { label: 'Đã ký ban hành', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  settled: { label: 'Đã chốt & thanh toán', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  cancelled: { label: 'Đã hủy - Giữ lại', bg: '#F1F5F9', text: '#64748B', border: '#CBD5E1' },
};

export const MOCK_TERMINATION_DECISIONS: TerminationDecisionRecord[] = [
  {
    id: 'TD-01',
    decNo: 'QĐTV-2026/01',
    termType: 'resignation',
    empCode: 'NV007',
    empName: 'Nguyễn Thảo Vy',
    dept: 'Phòng Thiết Kế',
    position: 'Kiến trúc sư 3D',
    tenureMonths: 2,
    reasonGroup: 'environment',
    reasonDetail: 'Áp lực tiến độ hồ sơ bản vẽ gấp & di chuyển xa công trình.',
    submitDate: '2026-12-01',
    lastWorkDate: '2026-12-20',
    noticeDays: 19,
    handoverDone: false,
    settlementAmount: 6500000,
    status: 'pending',
    signer: 'Ong Hữu Trung',
  },
  {
    id: 'TD-02',
    decNo: 'QĐTV-2026/02',
    termType: 'resignation',
    empCode: 'NV012',
    empName: 'Hoàng Minh Trí',
    dept: 'Xưởng Sản Xuất',
    position: 'Thợ CNC Nesting',
    tenureMonths: 5,
    reasonGroup: 'compensation',
    reasonDetail: 'Nhận được đề nghị mức lương cao hơn 20% tại xưởng gỗ lân cận.',
    submitDate: '2026-11-15',
    lastWorkDate: '2026-12-15',
    noticeDays: 30,
    handoverDone: true,
    settlementAmount: 11200000,
    status: 'signed',
    signer: 'Ong Hữu Trung',
  },
  {
    id: 'TD-03',
    decNo: 'QĐTV-2026/03',
    termType: 'probation_fail',
    empCode: 'NV018',
    empName: 'Trần Văn Lộc',
    dept: 'Xưởng Sản Xuất',
    position: 'Thợ Sơn PU',
    tenureMonths: 2,
    reasonGroup: 'performance',
    reasonDetail: 'Tay nghề bắn sơn lót & pha màu chưa đạt chuẩn nghiệm thu xưởng.',
    submitDate: '2026-11-25',
    lastWorkDate: '2026-11-30',
    noticeDays: 5,
    handoverDone: true,
    settlementAmount: 4800000,
    status: 'settled',
    signer: 'Ong Hữu Trung',
  },
  {
    id: 'TD-04',
    decNo: 'QĐTV-2026/04',
    termType: 'contract_end',
    empCode: 'NV021',
    empName: 'Lê Thị Mai',
    dept: 'Kế toán - Hành chính',
    position: 'Nhân viên Hành chính',
    tenureMonths: 12,
    reasonGroup: 'career',
    reasonDetail: 'Hết hạn HĐ 12 tháng, chuyển hướng học lên cao học quản trị.',
    submitDate: '2026-11-10',
    lastWorkDate: '2026-12-10',
    noticeDays: 30,
    handoverDone: true,
    settlementAmount: 13400000,
    status: 'settled',
    signer: 'Ong Hữu Trung',
  },
  {
    id: 'TD-05',
    decNo: 'QĐTV-2026/05',
    termType: 'layoff',
    empCode: 'NV025',
    empName: 'Phạm Văn Tùng',
    dept: 'Thi công Công trình',
    position: 'Thợ lắp đặt nội thất',
    tenureMonths: 16,
    reasonGroup: 'compensation',
    reasonDetail: 'Thỏa thuận chấm dứt HĐ do giãn tiến độ dự án cuối năm; giữ thiện chí tái hợp tác.',
    submitDate: '2026-12-05',
    lastWorkDate: '2026-12-28',
    noticeDays: 23,
    handoverDone: false,
    settlementAmount: 15800000,
    status: 'pending',
    signer: 'Ong Hữu Trung',
  },
  {
    id: 'TD-06',
    decNo: 'QĐTV-2026/06',
    termType: 'resignation',
    empCode: 'NV029',
    empName: 'Võ Hoàng Nam',
    dept: 'Kinh doanh & Sales Admin',
    position: 'Chuyên viên Kinh doanh',
    tenureMonths: 24,
    reasonGroup: 'personal',
    reasonDetail: 'Xin nghỉ do chuyển chỗ ở về quê; sau phỏng vấn giữ người đã đồng ý điều chỉnh phụ cấp và ở lại.',
    submitDate: '2026-11-20',
    lastWorkDate: '2026-12-20',
    noticeDays: 30,
    handoverDone: false,
    settlementAmount: 0,
    status: 'cancelled',
    signer: 'Ong Hữu Trung',
  },
];

export class TerminationDecisionApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  async list(): Promise<TerminationDecisionRecord[]> {
    if (USE_MOCK_DATA) {
      return [...MOCK_TERMINATION_DECISIONS];
    }
    const rows = this.specData?.terminationDecisions || [];
    if (rows.length === 0) return [...MOCK_TERMINATION_DECISIONS];

    return rows.map((r) => ({
      id: r.td_id,
      decNo: r.dec_no,
      termType: (r.term_type as TerminationType) || 'resignation',
      empCode: r.emp_code,
      empName: r.emp_name,
      dept: r.dept || '',
      position: r.position || '',
      tenureMonths: Number(r.tenure_months ?? 6),
      reasonGroup: (r.reason_group as ReasonGroup) || 'personal',
      reasonDetail: r.reason_detail || '',
      submitDate: r.submit_date ? String(r.submit_date).slice(0, 10) : '',
      lastWorkDate: r.last_work_date ? String(r.last_work_date).slice(0, 10) : '',
      noticeDays: Number(r.notice_days ?? 30),
      handoverDone: Boolean(r.handover_done),
      settlementAmount: Number(r.settlement_amount ?? 0),
      status: (r.status as TerminationStatus) || 'pending',
      signer: r.signer || 'Ong Hữu Trung',
    }));
  }

  async create(payload: Omit<TerminationDecisionRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_TERMINATION_DECISION', ...payload }, `Đã lập QĐ thôi việc ${payload.decNo}`);
  }

  async update(id: string, payload: Partial<TerminationDecisionRecord>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_TERMINATION_DECISION', tdId: id, ...payload }, `Đã cập nhật QĐ ${payload.decNo || id}`);
  }

  async destroy(id: string, decNo?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_TERMINATION_DECISION', tdId: id }, `Đã xóa QĐ thôi việc ${decNo || id}`);
  }

  async approveAndSign(id: string, signer = 'Ong Hữu Trung') {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'SIGN_TERMINATION_DECISION', tdId: id, signer }, `Đã duyệt & ký ban hành QĐ thôi việc`);
  }

  async cancelAndRetain(id: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CANCEL_TERMINATION_RETAIN', tdId: id }, `Đã hủy QĐ & giữ lại nhân sự thành công`);
  }

  async settleAndSync(item: TerminationDecisionRecord) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      { action: 'SETTLE_TERMINATION_SYNC', tdId: item.id, empCode: item.empCode },
      `Đã chốt công, thanh toán ${item.settlementAmount.toLocaleString('vi-VN')} đ & đồng bộ ERP`,
    );
  }
}
