import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type QualCategory = 'education' | 'craft' | 'certificate';

export interface QualificationRecord {
  id: string;
  code: string;
  name: string;
  category: QualCategory;
  rank: number;
  validity: string;
  allowanceK: number;
  criteria: string;
  requiredFor: string[];
  count: number;
  holders: string[];
}

export interface QualComplianceRecord {
  id: string;
  empId: string;
  empName: string;
  deptName: string;
  qualCode: string;
  qualName: string;
  expiryDate: string;
  daysLeft: number;
  status: 'EXPIRING' | 'SCHEDULED';
}

export const QUAL_CATEGORY_META: Record<
  QualCategory,
  { label: string; shortLabel: string; bg: string; color: string; border: string }
> = {
  education: {
    label: 'Học vấn / Bằng cấp',
    shortLabel: 'Học vấn',
    bg: '#e0f2fe',
    color: '#075985',
    border: '#bae6fd',
  },
  craft: {
    label: 'Bậc tay nghề Xưởng',
    shortLabel: 'Tay nghề Xưởng',
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fde68a',
  },
  certificate: {
    label: 'Chứng chỉ / An toàn / PM',
    shortLabel: 'Chứng chỉ / ATLĐ',
    bg: '#ede9fe',
    color: '#5b21b6',
    border: '#ddd6fe',
  },
};

export const MOCK_QUALIFICATIONS: QualificationRecord[] = [
  { id: 'Q-01', code: 'HV-SDH', name: 'Thạc sĩ / Sau Đại học', category: 'education', rank: 5, validity: 'Vĩnh viễn', allowanceK: 1000, criteria: 'Tốt nghiệp Thạc sĩ Kiến trúc, Quản trị KD hoặc Kỹ thuật.', requiredFor: ['Giám đốc Điều hành'], count: 1, holders: ['NV001 • Nguyễn Minh Quân'] },
  { id: 'Q-02', code: 'HV-DH', name: 'Đại học Chính quy', category: 'education', rank: 4, validity: 'Vĩnh viễn', allowanceK: 0, criteria: 'Bằng Cử nhân / Kỹ sư / Kiến trúc sư hệ chính quy.', requiredFor: ['Trưởng phòng Thiết kế', 'Kiến trúc sư 3D / BOQ'], count: 4, holders: ['NV002 • Đặng Quốc Bảo', 'NV003 • Trần Thu Hà'] },
  { id: 'Q-06', code: 'TN-B4', name: 'Tay nghề Thợ Chính Bậc 4', category: 'craft', rank: 4, validity: 'Xét lại 12T', allowanceK: 1200, criteria: 'Làm chủ máy CNC Nesting / pha sơn PU chuẩn mẫu.', requiredFor: ['Tổ trưởng Tổ CNC', 'Tổ trưởng Tổ Sơn PU'], count: 3, holders: ['NV004 • Lê Hoàng Nam'] },
  { id: 'Q-08', code: 'CC-ATLD', name: 'Chứng chỉ An toàn Lao động (Nhóm 3)', category: 'certificate', rank: 0, validity: '24 tháng', allowanceK: 300, criteria: 'Huấn luyện ATLĐ theo Nghị định 44/2016/NĐ-CP.', requiredFor: ['Quản đốc Xưởng', 'Giám sát Công trình'], count: 4, holders: ['NV004 • Lê Hoàng Nam', 'NV006 • Phạm Quốc Huy'] },
];

export const MOCK_COMPLIANCE: QualComplianceRecord[] = [
  { id: 'COMP-01', empId: 'NV004', empName: 'Lê Hoàng Nam', deptName: 'Xưởng Sản Xuất Nội Thất', qualCode: 'CC-PCCC', qualName: 'Chứng nhận Nghiệp vụ PCCC & CNCH', expiryDate: '2026-12-18', daysLeft: 9, status: 'EXPIRING' },
];

export const qualificationApiService = {
  list(specData: HrSpecData): QualificationRecord[] {
    if (USE_MOCK_DATA || !specData.qualifications || specData.qualifications.length === 0) {
      return MOCK_QUALIFICATIONS;
    }
    return specData.qualifications.map((q) => ({
      id: q.qual_id,
      code: q.code,
      name: q.name,
      category: (q.category === 'education' || q.category === 'craft' || q.category === 'certificate' ? q.category : 'education') as QualCategory,
      rank: Number(q.rank_num ?? 0),
      validity: q.validity || 'Vĩnh viễn',
      allowanceK: Number(q.allowance_k ?? 0),
      criteria: q.criteria || '',
      requiredFor: Array.isArray(q.required_for) ? q.required_for : [],
      count: Number(q.holders_count ?? 0),
      holders: Array.isArray(q.holders) ? q.holders : [],
    }));
  },

  listCompliance(specData: HrSpecData): QualComplianceRecord[] {
    if (USE_MOCK_DATA || !specData.qualificationCompliance || specData.qualificationCompliance.length === 0) {
      return MOCK_COMPLIANCE;
    }
    const now = new Date();
    return specData.qualificationCompliance.map((c) => {
      const exp = new Date(c.expiry_date);
      const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return {
        id: c.comp_id,
        empId: c.emp_id,
        empName: c.emp_name,
        deptName: c.dept_name,
        qualCode: c.qual_code,
        qualName: c.qual_name,
        expiryDate: c.expiry_date,
        daysLeft,
        status: c.status === 'SCHEDULED' ? 'SCHEDULED' : 'EXPIRING',
      };
    });
  },

  async create(
    payload: Omit<QualificationRecord, 'id' | 'count' | 'holders'>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'CREATE_QUALIFICATION',
        ...payload,
      },
      `Đã thêm chuẩn trình độ ${payload.code} (${payload.name}).`,
    );
  },

  async update(
    qualId: string,
    patch: Partial<Omit<QualificationRecord, 'id' | 'count' | 'holders'>>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'UPDATE_QUALIFICATION',
        qualId,
        ...patch,
      },
      `Đã cập nhật chuẩn trình độ ${qualId}.`,
    );
  },

  async destroy(qualId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'DELETE_QUALIFICATION',
        qualId,
      },
      `Đã xóa chuẩn trình độ ${code}.`,
    );
  },

  async scheduleRenewal(compId: string, empName: string, qualCode: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'SCHEDULE_CERT_RENEWAL',
        compId,
      },
      `Đã xếp lịch thi lại / gia hạn ${qualCode} cho ${empName}.`,
    );
  },
};
