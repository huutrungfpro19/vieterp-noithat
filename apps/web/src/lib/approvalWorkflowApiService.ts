export interface DocumentTypeItem {
  doc_type_key: string;
  doc_type_name: string;
  module_group: string;
  is_custom: boolean;
  description?: string;
}

export type ApproverType = 'specific_user' | 'position' | 'dept_head';
export type ApprovalMode = 'any' | 'all';

export interface ApprovalStepConfig {
  step_id: string;
  level: number;
  step_name: string;
  approver_type: ApproverType;
  approver_emp_ids: string[];
  approver_names: string[];
  approver_position_id?: string;
  approver_position_name?: string;
  next_department_id: string;
  next_department_name: string;
  approval_mode: ApprovalMode;
  sla_hours?: number;
  note?: string;
}

export interface ApprovalWorkflowConfig {
  workflow_id: string;
  workflow_code: string;
  workflow_name: string;
  description: string;
  doc_type_keys: string[];
  apply_scope: 'all' | 'departments';
  department_ids: string[];
  is_active: boolean;
  steps: ApprovalStepConfig[];
  created_at: string;
  updated_at: string;
  updated_by: string;
}

export interface ApprovalWorkflowDb {
  workflows: ApprovalWorkflowConfig[];
  documentTypes: DocumentTypeItem[];
}

export interface ApprovalDirectoryEmployee {
  emp_id: string;
  full_name: string;
  dept_id: string;
  position_id: string;
  email: string;
  status: string;
}

export interface ApprovalDirectoryDepartment {
  dept_id: string;
  dept_name: string;
}

export interface ApprovalDirectoryPosition {
  position_id: string;
  position_name: string;
  code: string;
}

export interface ApprovalWorkflowBootstrapPayload {
  workflows: ApprovalWorkflowConfig[];
  documentTypes: DocumentTypeItem[];
  employees: ApprovalDirectoryEmployee[];
  departments: ApprovalDirectoryDepartment[];
  positions: ApprovalDirectoryPosition[];
}

export const DEFAULT_DOCUMENT_TYPES: DocumentTypeItem[] = [
  // Nhân sự & Chấm công
  { doc_type_key: 'LEAVE_REQUEST', doc_type_name: 'Đơn nghỉ phép', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'MID_SHIFT_LEAVE', doc_type_name: 'Đơn nghỉ giữa giờ', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'OVERTIME_REG', doc_type_name: 'Đăng ký tăng ca', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'OVERTIME_APPROVAL', doc_type_name: 'Phiếu duyệt tăng ca', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'COMP_LEAVE', doc_type_name: 'Đơn nghỉ bù', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'RECRUITMENT_REQUEST', doc_type_name: 'Đề xuất tuyển dụng', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'RECRUITMENT_PLAN', doc_type_name: 'Kế hoạch tuyển dụng', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'LABOR_CONTRACT', doc_type_name: 'Hợp đồng lao động', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'HR_DECISION', doc_type_name: 'Quyết định nhân sự', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'TERMINATION_DECISION', doc_type_name: 'Đơn / Quyết định thôi việc', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'TRAINING_NEED', doc_type_name: 'Đề xuất đào tạo', module_group: 'Nhân sự & Chấm công', is_custom: false },
  { doc_type_key: 'EVAL_ACTION', doc_type_name: 'Đề xuất sau đánh giá', module_group: 'Nhân sự & Chấm công', is_custom: false },

  // CRM - Bán hàng
  { doc_type_key: 'CRM_QUOTE', doc_type_name: 'Báo giá khách hàng', module_group: 'CRM - Bán hàng', is_custom: false },
  { doc_type_key: 'CRM_CONTRACT', doc_type_name: 'Hợp đồng bán hàng / Thi công', module_group: 'CRM - Bán hàng', is_custom: false },
  { doc_type_key: 'CRM_BOQ', doc_type_name: 'Bảng dự toán (BOQ)', module_group: 'CRM - Bán hàng', is_custom: false },

  // Kho & Vật tư
  { doc_type_key: 'WMS_INBOUND', doc_type_name: 'Phiếu nhập kho', module_group: 'Kho & Vật tư', is_custom: false },
  { doc_type_key: 'WMS_OUTBOUND', doc_type_name: 'Phiếu xuất kho', module_group: 'Kho & Vật tư', is_custom: false },
  { doc_type_key: 'WMS_BORROW', doc_type_name: 'Phiếu mượn vật tư / Dụng cụ', module_group: 'Kho & Vật tư', is_custom: false },
  { doc_type_key: 'WMS_CYCLE_COUNT', doc_type_name: 'Phiếu kiểm kê kho', module_group: 'Kho & Vật tư', is_custom: false },

  // Sản xuất
  { doc_type_key: 'PROD_ORDER', doc_type_name: 'Lệnh sản xuất', module_group: 'Sản xuất', is_custom: false },
  { doc_type_key: 'PROD_MATERIAL', doc_type_name: 'Đề xuất cấp vật tư sản xuất', module_group: 'Sản xuất', is_custom: false },
  { doc_type_key: 'PROD_PACKING', doc_type_name: 'Phiếu đóng gói & Giao hàng', module_group: 'Sản xuất', is_custom: false },

  // Tài chính & Hành chính
  { doc_type_key: 'PAYMENT_REQUEST', doc_type_name: 'Đề nghị thanh toán / Tạm ứng', module_group: 'Tài chính & Hành chính', is_custom: false },
  { doc_type_key: 'PURCHASE_REQUEST', doc_type_name: 'Đề xuất mua sắm vật tư / VPP', module_group: 'Tài chính & Hành chính', is_custom: false },
  { doc_type_key: 'GENERAL_REQUEST', doc_type_name: 'Tờ trình / Đề xuất chung', module_group: 'Tài chính & Hành chính', is_custom: false },
];

export function createSeedApprovalWorkflowDb(): ApprovalWorkflowDb {
  const now = new Date().toISOString();
  return {
    documentTypes: DEFAULT_DOCUMENT_TYPES,
    workflows: [
      {
        workflow_id: 'WF-001',
        workflow_code: 'QT-NGHI-PHEP-2C',
        workflow_name: 'Quy trình duyệt Đơn nghỉ phép & Tăng ca (2 cấp)',
        description: 'Trưởng bộ phận duyệt chuyên môn, sau đó chuyển Phòng Hành chính - Nhân sự kiểm tra quỹ phép/công.',
        doc_type_keys: ['LEAVE_REQUEST', 'OVERTIME_REG', 'COMP_LEAVE'],
        apply_scope: 'all',
        department_ids: [],
        is_active: true,
        steps: [
          {
            step_id: 'STEP-101',
            level: 1,
            step_name: 'Cấp 1: Quản lý trực tiếp duyệt',
            approver_type: 'dept_head',
            approver_emp_ids: [],
            approver_names: ['Trưởng bộ phận trực tiếp'],
            next_department_id: 'DEPT_HCNS',
            next_department_name: 'Phòng Hành chính - Nhân sự',
            approval_mode: 'any',
            sla_hours: 12,
            note: 'Kiểm tra sắp xếp nhân sự thay thế trước khi duyệt',
          },
          {
            step_id: 'STEP-102',
            level: 2,
            step_name: 'Cấp 2: HCNS xác nhận & chốt công',
            approver_type: 'position',
            approver_emp_ids: [],
            approver_names: ['Trưởng phòng HCNS'],
            next_department_id: 'END',
            next_department_name: 'Hoàn tất quy trình',
            approval_mode: 'any',
            sla_hours: 24,
            note: 'Cập nhật vào bảng tổng hợp công tháng',
          },
        ],
        created_at: now,
        updated_at: now,
        updated_by: 'Hệ thống',
      },
      {
        workflow_id: 'WF-002',
        workflow_code: 'QT-TAI-CHINH-3C',
        workflow_name: 'Quy trình duyệt Đề nghị thanh toán & Hợp đồng (3 cấp)',
        description: 'Kiểm soát chi phí nhiều cấp qua Trưởng bộ phận, Kế toán và Ban Giám Đốc.',
        doc_type_keys: ['PAYMENT_REQUEST', 'PURCHASE_REQUEST', 'CRM_CONTRACT'],
        apply_scope: 'all',
        department_ids: [],
        is_active: true,
        steps: [
          {
            step_id: 'STEP-201',
            level: 1,
            step_name: 'Cấp 1: Trưởng bộ phận đề xuất',
            approver_type: 'dept_head',
            approver_emp_ids: [],
            approver_names: ['Trưởng bộ phận trực tiếp'],
            next_department_id: 'DEPT_KT',
            next_department_name: 'Phòng Kế toán',
            approval_mode: 'any',
            sla_hours: 24,
            note: 'Xác nhận nhu cầu thực tế phát sinh',
          },
          {
            step_id: 'STEP-202',
            level: 2,
            step_name: 'Cấp 2: Kế toán trưởng kiểm soát ngân sách',
            approver_type: 'position',
            approver_emp_ids: [],
            approver_names: ['Kế toán trưởng'],
            next_department_id: 'DEPT_BGD',
            next_department_name: 'Ban Giám Đốc',
            approval_mode: 'any',
            sla_hours: 24,
            note: 'Kiểm tra chứng từ hợp lệ và hạn mức chi',
          },
          {
            step_id: 'STEP-203',
            level: 3,
            step_name: 'Cấp 3: Ban Giám Đốc phê duyệt chi',
            approver_type: 'position',
            approver_emp_ids: [],
            approver_names: ['Giám đốc'],
            next_department_id: 'DEPT_KT',
            next_department_name: 'Phòng Kế toán (Thực hiện chi)',
            approval_mode: 'any',
            sla_hours: 48,
            note: 'Chuyển Kế toán giải ngân sau khi ký duyệt',
          },
        ],
        created_at: now,
        updated_at: now,
        updated_by: 'Hệ thống',
      },
    ],
  };
}

export class ApprovalWorkflowApiService {
  static async fetchAll(): Promise<ApprovalWorkflowBootstrapPayload> {
    const res = await fetch('/api/v1/approval-workflows', { cache: 'no-store' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Không tải được cấu hình quy trình duyệt chứng từ');
    }
    return res.json();
  }

  static async postAction(payload: Record<string, unknown>): Promise<{ ok: boolean; data: ApprovalWorkflowDb; workflowId?: string; docTypeKey?: string }> {
    const res = await fetch('/api/v1/approval-workflows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Lưu cấu hình quy trình duyệt thất bại');
    }
    return res.json();
  }
}
