import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';
import {
  RecruitmentRequestApiService,
  RecruitmentRequestRecord,
} from './recruitmentRequestApiService';

export const USE_MOCK_DATA = false;

export type PlanStage = 'sourcing' | 'testing' | 'offer' | 'onboarded';
export type PlanStatus = 'active' | 'planned' | 'overdue' | 'completed';

export interface PlanMilestone {
  title: string;
  done: boolean;
}

export interface RecruitmentPlanRecord {
  id: string;
  planCode: string;
  reqCode: string;
  planName: string;
  position: string;
  dept: string;
  owner: string;
  reviewer: string;
  targetQty: number;
  hiredQty: number;
  stage: PlanStage;
  startDate: string;
  endDate: string;
  budget: number;
  spent: number;
  channels: string;
  milestones: PlanMilestone[];
  status: PlanStatus;
}

export const PLAN_STAGE_ORDER: PlanStage[] = ['sourcing', 'testing', 'offer', 'onboarded'];

export const PLAN_STAGE_META: Record<
  PlanStage,
  { label: string; shortLabel: string; bg: string; text: string; border: string }
> = {
  sourcing: { label: '1. Đăng tin & Lọc CV', shortLabel: 'Đăng tin & Lọc CV', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  testing: { label: '2. Phỏng vấn & Test nghề', shortLabel: 'PV & Test nghề', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  offer: { label: '3. Gửi Offer nhận việc', shortLabel: 'Gửi Offer', bg: '#F5F3FF', text: '#6D28D9', border: '#DDD6FE' },
  onboarded: { label: '4. Nhận việc & Thử việc', shortLabel: 'Nhận việc', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
};

export const PLAN_STATUS_META: Record<
  PlanStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  active: { label: 'Đang triển khai', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  planned: { label: 'Chuẩn bị mở', bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  overdue: { label: 'Sắp trễ / Cần thúc đẩy', bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
  completed: { label: 'Hoàn thành', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
};

export const MOCK_RECRUITMENT_PLANS: RecruitmentPlanRecord[] = [
  {
    id: 'PL-01',
    planCode: 'KHTD-2026/12-A',
    reqCode: 'YCTD-2026/01',
    planName: 'Chiến dịch KTS 3D & BOQ Dự án Q4',
    position: 'Kiến trúc sư 3D / BOQ Nội thất',
    dept: 'Phòng Thiết Kế',
    owner: 'Đặng Quốc Bảo',
    reviewer: 'Trần Thu Hà',
    targetQty: 2,
    hiredQty: 1,
    stage: 'offer',
    startDate: '2026-11-25',
    endDate: '2027-01-05',
    budget: 8000000,
    spent: 5200000,
    channels: 'TopCV • VietnamWorks • Portfolio Behance',
    milestones: [
      { title: 'Đăng tin & lọc Portfolio', done: true },
      { title: 'Test dựng phối cảnh 60 phút', done: true },
      { title: 'Phỏng vấn chuyên môn & Offer', done: true },
      { title: 'Nhận việc & Bàn giao máy', done: false },
    ],
    status: 'active',
  },
  {
    id: 'PL-02',
    planCode: 'KHTD-2026/12-B',
    reqCode: 'YCTD-2026/03',
    planName: 'Đợt tuyển Thợ lắp đặt Công trình Tết',
    position: 'Thợ lắp đặt nội thất Công trình',
    dept: 'Thi công Công trình',
    owner: 'Đặng Quốc Bảo',
    reviewer: 'Phạm Quốc Huy',
    targetQty: 4,
    hiredQty: 2,
    stage: 'testing',
    startDate: '2026-12-01',
    endDate: '2026-12-28',
    budget: 10000000,
    spent: 6800000,
    channels: 'Facebook Nhóm thợ • Thưởng giới thiệu nội bộ 1tr/người',
    milestones: [
      { title: 'Chạy tin nhóm Thợ Mộc / Công trình', done: true },
      { title: 'Kiểm tra thẻ ATLĐ Nhóm 3', done: true },
      { title: 'Test lắp đặt thực tế tại công trình', done: false },
      { title: 'Ký HĐ & Cấp bảo hộ lao động', done: false },
    ],
    status: 'overdue',
  },
  {
    id: 'PL-03',
    planCode: 'KHTD-2026/12-C',
    reqCode: 'YCTD-2026/02',
    planName: 'Chuẩn bị đợt tuyển Thợ CNC Xưởng 1',
    position: 'Thợ mộc CNC & Ván công nghiệp',
    dept: 'Xưởng Sản Xuất',
    owner: 'Đặng Quốc Bảo',
    reviewer: 'Lê Hoàng Nam',
    targetQty: 3,
    hiredQty: 0,
    stage: 'sourcing',
    startDate: '2026-12-10',
    endDate: '2027-01-10',
    budget: 9000000,
    spent: 1500000,
    channels: 'Facebook Nhóm thợ CNC • Chợ Tốt • Treo băng rôn KCN',
    milestones: [
      { title: 'Duyệt ngân sách & Kênh đăng tin', done: true },
      { title: 'Sàng lọc hồ sơ kinh nghiệm CNC', done: false },
      { title: 'Test máy CNC Nesting tại Xưởng 1', done: false },
      { title: 'Nhận việc & Đào tạo 5S', done: false },
    ],
    status: 'planned',
  },
  {
    id: 'PL-04',
    planCode: 'KHTD-2026/11-D',
    reqCode: 'YCTD-2026/04',
    planName: 'Tuyển Sales Admin Dự án Nội thất',
    position: 'Chuyên viên Sales Admin dự án',
    dept: 'Kinh doanh & Sales Admin',
    owner: 'Đặng Quốc Bảo',
    reviewer: 'Nguyễn Minh Quân',
    targetQty: 1,
    hiredQty: 1,
    stage: 'onboarded',
    startDate: '2026-11-05',
    endDate: '2026-12-05',
    budget: 5000000,
    spent: 4100000,
    channels: 'TopCV • LinkedIn',
    milestones: [
      { title: 'Đăng tin tuyển dụng TopCV', done: true },
      { title: 'Test Excel & Bóc tách báo giá', done: true },
      { title: 'Gửi thư mời nhận việc', done: true },
      { title: 'Onboarding & Thử việc 60 ngày', done: true },
    ],
    status: 'completed',
  },
];

export class RecruitmentPlanApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  async list(): Promise<RecruitmentPlanRecord[]> {
    if (USE_MOCK_DATA) {
      return [...MOCK_RECRUITMENT_PLANS];
    }
    const rows = this.specData?.recruitmentPlans || [];
    if (rows.length === 0) return [...MOCK_RECRUITMENT_PLANS];

    return rows.map((r) => ({
      id: r.plan_id,
      planCode: r.plan_code,
      reqCode: r.req_code,
      planName: r.plan_name,
      position: r.position,
      dept: r.dept,
      owner: r.owner,
      reviewer: r.reviewer,
      targetQty: Number(r.target_qty ?? 1),
      hiredQty: Number(r.hired_qty ?? 0),
      stage: (r.stage as PlanStage) || 'sourcing',
      startDate: r.start_date ? String(r.start_date).slice(0, 10) : '',
      endDate: r.end_date ? String(r.end_date).slice(0, 10) : '',
      budget: Number(r.budget ?? 0),
      spent: Number(r.spent ?? 0),
      channels: r.channels || '',
      milestones: Array.isArray(r.milestones) ? r.milestones : [],
      status: (r.status as PlanStatus) || 'active',
    }));
  }

  async listApprovedRequests(): Promise<RecruitmentRequestRecord[]> {
    const reqApi = new RecruitmentRequestApiService({ specData: this.specData, suiteAction: this.suiteAction });
    const all = await reqApi.list();
    return all.filter((r) => r.status === 'recruiting');
  }

  async create(payload: Omit<RecruitmentPlanRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_REC_PLAN', ...payload }, `Đã lập kế hoạch ${payload.planCode}`);
  }

  async update(id: string, payload: Partial<RecruitmentPlanRecord>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_REC_PLAN', planId: id, ...payload }, `Đã cập nhật kế hoạch ${payload.planCode || id}`);
  }

  async destroy(id: string, planCode?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_REC_PLAN', planId: id }, `Đã xóa kế hoạch ${planCode || id}`);
  }

  async advanceStage(id: string, nextStage: PlanStage) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      { action: 'ADVANCE_REC_PLAN_STAGE', planId: id, nextStage },
      `Đã chuyển sang giai đoạn ${PLAN_STAGE_META[nextStage].shortLabel}`,
    );
  }

  async completePlan(id: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'COMPLETE_REC_PLAN', planId: id }, `Đã hoàn thành kế hoạch tuyển dụng`);
  }
}
