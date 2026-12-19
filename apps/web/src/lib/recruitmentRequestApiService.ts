import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type RecruitmentReason = 'replacement' | 'new_headcount' | 'project';
export type RecruitmentPriority = 'urgent' | 'high' | 'normal';
export type RecruitmentRequestStatus = 'pending' | 'recruiting' | 'completed' | 'paused';

export interface RecruitmentRequestRecord {
  id: string;
  reqCode: string;
  position: string;
  qualId?: string;
  qualification?: string;
  dept: string;
  requester: string;
  reason: RecruitmentReason;
  quantity: number;
  filledCount: number;
  priority: RecruitmentPriority;
  salaryRange: string;
  deadline: string;
  candidatesCount: number;
  interviewCount: number;
  channels: string;
  conditions: string;
  status: RecruitmentRequestStatus;
}

export const REC_REASON_META: Record<RecruitmentReason, string> = {
  replacement: 'Thay thế nhân sự nghỉ',
  new_headcount: 'Tăng cường sản lượng',
  project: 'Phục vụ công trình mới',
};

export const REC_PRIORITY_META: Record<
  RecruitmentPriority,
  { label: string; bg: string; text: string; border: string }
> = {
  urgent: { label: 'Khẩn cấp', bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
  high: { label: 'Ưu tiên cao', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  normal: { label: 'Bình thường', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
};

export const REC_STATUS_META: Record<
  RecruitmentRequestStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: { label: 'Chờ duyệt định biên', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  recruiting: { label: 'Đang tuyển dụng', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  completed: { label: 'Đã tuyển đủ', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  paused: { label: 'Tạm hoãn / Hủy', bg: '#F1F5F9', text: '#64748B', border: '#CBD5E1' },
};

export const MOCK_RECRUITMENT_REQUESTS: RecruitmentRequestRecord[] = [
  {
    id: 'REQ-2026-01',
    reqCode: 'YCTD-2026/01',
    position: 'Kiến trúc sư 3D / BOQ Nội thất',
    dept: 'Phòng Thiết Kế',
    requester: 'Trần Thu Hà',
    reason: 'project',
    quantity: 2,
    filledCount: 1,
    priority: 'urgent',
    salaryRange: '15 - 22 triệu',
    deadline: '2027-01-05',
    candidatesCount: 14,
    interviewCount: 4,
    channels: 'TopCV, VietnamWorks',
    conditions: 'ĐH Kiến trúc/Nội thất, thành thạo AutoCAD, 3DMax/SketchUp; test dựng phối cảnh 60 phút.',
    status: 'recruiting',
  },
  {
    id: 'REQ-2026-02',
    reqCode: 'YCTD-2026/02',
    position: 'Thợ mộc CNC & Ván công nghiệp',
    dept: 'Xưởng Sản Xuất',
    requester: 'Lê Hoàng Nam',
    reason: 'new_headcount',
    quantity: 3,
    filledCount: 0,
    priority: 'urgent',
    salaryRange: '14 - 18 triệu',
    deadline: '2027-01-10',
    candidatesCount: 6,
    interviewCount: 2,
    channels: 'Facebook Nhóm thợ, Chợ Tốt',
    conditions: '>= 1 năm vận hành CNC Nesting / Cưa bàn trượt; bắt buộc test tay nghề tại xưởng.',
    status: 'pending',
  },
  {
    id: 'REQ-2026-03',
    reqCode: 'YCTD-2026/03',
    position: 'Thợ lắp đặt nội thất Công trình',
    dept: 'Thi công Công trình',
    requester: 'Phạm Quốc Huy',
    reason: 'project',
    quantity: 4,
    filledCount: 2,
    priority: 'high',
    salaryRange: '12 - 16 triệu',
    deadline: '2026-12-28',
    candidatesCount: 11,
    interviewCount: 5,
    channels: 'Giới thiệu nội bộ, Facebook Nhóm thợ',
    conditions: 'Có thẻ ATLĐ Nhóm 3 còn hiệu lực, sẵn sàng đi công trình tỉnh và tăng ca theo tiến độ.',
    status: 'recruiting',
  },
  {
    id: 'REQ-2026-04',
    reqCode: 'YCTD-2026/04',
    position: 'Chuyên viên Sales Admin dự án',
    dept: 'Kinh doanh & Sales Admin',
    requester: 'Đặng Quốc Bảo',
    reason: 'replacement',
    quantity: 1,
    filledCount: 1,
    priority: 'normal',
    salaryRange: '10 - 13 triệu',
    deadline: '2026-12-05',
    candidatesCount: 18,
    interviewCount: 6,
    channels: 'TopCV, LinkedIn',
    conditions: 'Thành thạo Excel, bóc tách báo giá sơ bộ và chăm sóc khách hàng thiết kế thi công.',
    status: 'completed',
  },
];

function mapStatusFromDb(raw: string): RecruitmentRequestStatus {
  const u = (raw || '').toUpperCase();
  if (u === 'APPROVED' || u === 'RECRUITING') return 'recruiting';
  if (u === 'COMPLETED') return 'completed';
  if (u === 'PAUSED' || u === 'CANCELLED' || u === 'REJECTED') return 'paused';
  return 'pending';
}

export class RecruitmentRequestApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  listSync(): RecruitmentRequestRecord[] {
    if (USE_MOCK_DATA || !this.specData) {
      return [...MOCK_RECRUITMENT_REQUESTS];
    }
    const rows = (this.specData.recRequests || []) as Array<Record<string, unknown>>;
    if (rows.length === 0) return [];

    const depts = this.specData?.departments || [];
    const positions = this.specData?.positions || [];
    const quals = this.specData?.qualifications || [];

    return rows.map((r) => {
      const deptId = String(r.dept_id || '');
      const posId = String(r.position_id || '');
      const qualId = String(r.qual_id || '');
      const deptObj = depts.find((d) => d.dept_id === deptId);
      const posObj = positions.find((p) => p.position_id === posId);
      const qualObj = quals.find((q) => q.qual_id === qualId);
      return {
        id: String(r.req_id || ''),
        reqCode: String(r.req_code || r.req_id || ''),
        position: String(r.position_title || posObj?.position_name || posId),
        qualId,
        qualification: String(r.qual_name || qualObj?.name || ''),
        dept: String(r.dept_name || deptObj?.dept_name || deptId),
        requester: String(r.requester || 'Trưởng bộ phận'),
        reason: (String(r.reason || 'new_headcount') as RecruitmentReason),
        quantity: Number(r.quantity ?? 1),
        filledCount: Number(r.filled_count ?? 0),
        priority: (String(r.priority || 'high') as RecruitmentPriority),
        salaryRange: String(r.salary_range || '12 - 16 triệu'),
        deadline: r.expected_date ? String(r.expected_date).slice(0, 10) : '',
        candidatesCount: Number(r.candidates_count ?? 0),
        interviewCount: Number(r.interview_count ?? 0),
        channels: String(r.channels || 'TopCV, Facebook'),
        conditions: String(r.conditions || ''),
        status: mapStatusFromDb(String(r.status || 'PENDING')),
      };
    });
  }

  async list(): Promise<RecruitmentRequestRecord[]> {
    return this.listSync();
  }

  private resolveDeptId(deptName?: string): string | undefined {
    if (!deptName) return undefined;
    const found = this.specData?.departments?.find((d) => d.dept_name === deptName);
    return found?.dept_id;
  }

  private resolvePositionId(positionName?: string, deptId?: string): string | undefined {
    if (!positionName) return undefined;
    const positions = this.specData?.positions || [];
    const exactInDept = deptId
      ? positions.find((p) => p.position_name === positionName && p.department_id === deptId)
      : undefined;
    const anyMatch = positions.find((p) => p.position_name === positionName);
    return (exactInDept || anyMatch)?.position_id;
  }

  async create(payload: Omit<RecruitmentRequestRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    const deptId = this.resolveDeptId(payload.dept);
    const positionId = this.resolvePositionId(payload.position, deptId);
    await this.suiteAction(
      { action: 'CREATE_REC_REQUEST', ...payload, deptId, positionId, deptName: payload.dept },
      `Đã tạo yêu cầu ${payload.reqCode}`,
    );
  }

  async update(id: string, payload: Partial<RecruitmentRequestRecord>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    const deptId = this.resolveDeptId(payload.dept);
    const positionId = this.resolvePositionId(payload.position, deptId);
    await this.suiteAction(
      { action: 'UPDATE_REC_REQUEST', reqId: id, ...payload, deptId, positionId, deptName: payload.dept },
      `Đã cập nhật yêu cầu ${payload.reqCode || id}`,
    );
  }

  async destroy(id: string, reqCode?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_REC_REQUEST', reqId: id }, `Đã xóa yêu cầu ${reqCode || id}`);
  }

  async approveAndOpen(id: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'APPROVE_REC_REQUEST', reqId: id }, `Đã duyệt & mở tuyển dụng`);
  }

  async pauseRequest(id: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'PAUSE_REC_REQUEST', reqId: id }, `Đã tạm hoãn yêu cầu tuyển dụng`);
  }

  async incrementFilled(id: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'INCREMENT_REC_FILLED', reqId: id }, `Đã cập nhật +1 nhân sự nhận việc`);
  }

  async completeRequest(id: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'COMPLETE_REC_REQUEST', reqId: id }, `Đã chốt tuyển đủ chỉ tiêu`);
  }
}
