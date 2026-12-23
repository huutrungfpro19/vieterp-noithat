'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  FilePlus2,
  GitBranch,
  Layers,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ApprovalWorkflowApiService,
  type ApprovalMode,
  type ApprovalStepConfig,
  type ApprovalWorkflowBootstrapPayload,
  type ApprovalWorkflowConfig,
  type ApproverType,
  type DocumentTypeItem,
} from '@/lib/approvalWorkflowApiService';

interface Props {
  currentUserName?: string;
}

type TabKey = 'workflows' | 'doc_mapping' | 'approver_list';

const APPROVER_TYPE_LABELS: Record<ApproverType, string> = {
  specific_user: 'Chọn người duyệt cụ thể',
  position: 'Theo chức vụ',
  dept_head: 'Trưởng bộ phận trực tiếp',
};

const MODULE_GROUPS = [
  'Nhân sự & Chấm công',
  'CRM - Bán hàng',
  'Kho & Vật tư',
  'Sản xuất',
  'Tài chính & Hành chính',
  'Tùy chỉnh',
];

const MODULE_DOC_TEMPLATES: Record<string, { key: string; name: string }[]> = {
  'Nhân sự & Chấm công': [
    { key: 'LEAVE_REQUEST', name: 'Đơn nghỉ phép' },
    { key: 'MID_SHIFT_LEAVE', name: 'Đơn nghỉ giữa giờ' },
    { key: 'OVERTIME_REG', name: 'Đăng ký tăng ca' },
    { key: 'OVERTIME_APPROVAL', name: 'Phiếu duyệt tăng ca' },
    { key: 'COMP_LEAVE', name: 'Đơn nghỉ bù' },
    { key: 'RECRUITMENT_REQUEST', name: 'Đề xuất tuyển dụng' },
    { key: 'RECRUITMENT_PLAN', name: 'Kế hoạch tuyển dụng' },
    { key: 'LABOR_CONTRACT', name: 'Hợp đồng lao động' },
    { key: 'HR_DECISION', name: 'Quyết định nhân sự' },
    { key: 'TERMINATION_DECISION', name: 'Đơn / Quyết định thôi việc' },
    { key: 'TRAINING_NEED', name: 'Đề xuất đào tạo' },
    { key: 'EVAL_ACTION', name: 'Đề xuất sau đánh giá' },
    { key: 'PROBATION_EVAL', name: 'Phiếu đánh giá thử việc' },
    { key: 'BUSINESS_TRIP', name: 'Đề nghị đi công tác' },
  ],
  'CRM - Bán hàng': [
    { key: 'CRM_SURVEY', name: 'Phiếu khảo sát hiện trường' },
    { key: 'CRM_QUOTE', name: 'Báo giá khách hàng' },
    { key: 'CRM_BOQ', name: 'Bảng dự toán (BOQ)' },
    { key: 'CRM_CONTRACT', name: 'Hợp đồng bán hàng / Thi công' },
    { key: 'CRM_WARRANTY', name: 'Phiếu bảo hành / Bảo trì' },
    { key: 'CRM_ACCEPTANCE', name: 'Biên bản nghiệm thu bàn giao' },
  ],
  'Kho & Vật tư': [
    { key: 'WMS_INBOUND', name: 'Phiếu nhập kho' },
    { key: 'WMS_OUTBOUND', name: 'Phiếu xuất kho' },
    { key: 'WMS_BORROW', name: 'Phiếu mượn vật tư / Dụng cụ' },
    { key: 'WMS_CYCLE_COUNT', name: 'Phiếu kiểm kê kho' },
    { key: 'WMS_TRANSFER', name: 'Phiếu điều chuyển kho' },
    { key: 'WMS_RETURN', name: 'Phiếu hoàn trả vật tư' },
  ],
  'Sản xuất': [
    { key: 'PROD_ORDER', name: 'Lệnh sản xuất' },
    { key: 'PROD_MATERIAL', name: 'Đề xuất cấp vật tư sản xuất' },
    { key: 'PROD_CNC', name: 'Lệnh cắt CNC' },
    { key: 'PROD_PACKING', name: 'Phiếu đóng gói & Giao hàng' },
    { key: 'PROD_QC', name: 'Phiếu kiểm tra chất lượng (QC)' },
  ],
  'Tài chính & Hành chính': [
    { key: 'PAYMENT_REQUEST', name: 'Đề nghị thanh toán / Tạm ứng' },
    { key: 'PURCHASE_REQUEST', name: 'Đề xuất mua sắm vật tư / VPP' },
    { key: 'GENERAL_REQUEST', name: 'Tờ trình / Đề xuất chung' },
    { key: 'EXPENSE_SETTLEMENT', name: 'Phiếu quyết toán công tác phí' },
    { key: 'ASSET_HANDOVER', name: 'Biên bản bàn giao tài sản / CCDC' },
  ],
  'Tùy chỉnh': [
    { key: 'CUSTOM_PROPOSAL', name: 'Phiếu đề xuất nội bộ' },
    { key: 'CUSTOM_INCIDENT', name: 'Biên bản xử lý sự cố' },
  ],
};

function createEmptyStep(level: number): ApprovalStepConfig {
  return {
    step_id: `STEP-${Date.now().toString().slice(-4)}-${level}`,
    level,
    step_name: `Cấp ${level}: Phê duyệt`,
    approver_type: 'specific_user',
    approver_emp_ids: [],
    approver_names: [],
    approver_position_id: '',
    approver_position_name: '',
    next_department_id: 'END',
    next_department_name: 'Hoàn tất quy trình',
    approval_mode: 'any',
    sla_hours: 24,
    note: '',
  };
}

export default function ApprovalWorkflowManagement({ currentUserName }: Props) {
  const [data, setData] = useState<ApprovalWorkflowBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('workflows');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Workflow Modal
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [wfForm, setWfForm] = useState<{
    workflow_id: string;
    workflow_code: string;
    workflow_name: string;
    description: string;
    doc_type_keys: string[];
    apply_scope: 'all' | 'departments';
    department_ids: string[];
    is_active: boolean;
    steps: ApprovalStepConfig[];
  }>({
    workflow_id: '',
    workflow_code: '',
    workflow_name: '',
    description: '',
    doc_type_keys: [],
    apply_scope: 'all',
    department_ids: [],
    is_active: true,
    steps: [createEmptyStep(1)],
  });
  const [empPickerSearch, setEmpPickerSearch] = useState<Record<number, string>>({});
  const [docSearchInModal, setDocSearchInModal] = useState('');
  const [docModuleInModal, setDocModuleInModal] = useState<string>('all');

  // Custom Document Type Modal
  const [showDocTypeModal, setShowDocTypeModal] = useState(false);
  const [docTypeForm, setDocTypeForm] = useState({
    docTypeName: '',
    docTypeKey: '',
    moduleGroup: 'Nhân sự & Chấm công',
    description: '',
  });

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let cancelled = false;
    ApprovalWorkflowApiService.fetchAll()
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((e) => {
        if (!cancelled) notify('error', (e as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const empMap = useMemo(() => {
    const m = new Map<
      string,
      { emp_id: string; full_name: string; dept_id: string; position_id: string; email: string }
    >();
    for (const e of data?.employees ?? []) m.set(e.emp_id, e);
    return m;
  }, [data?.employees]);

  const deptMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const d of data?.departments ?? []) m.set(d.dept_id, d.dept_name);
    return m;
  }, [data?.departments]);

  const posMap = useMemo(() => {
    const m = new Map<string, { position_name: string; code: string }>();
    for (const p of data?.positions ?? []) m.set(p.position_id, p);
    return m;
  }, [data?.positions]);

  const docTypeMap = useMemo(() => {
    const m = new Map<string, DocumentTypeItem>();
    for (const d of data?.documentTypes ?? []) m.set(d.doc_type_key, d);
    return m;
  }, [data?.documentTypes]);

  const runAction = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    try {
      const res = await ApprovalWorkflowApiService.postAction(payload);
      setData((prev) =>
        prev
          ? {
              ...prev,
              workflows: res.data.workflows,
              documentTypes: res.data.documentTypes,
            }
          : prev,
      );
      notify('success', successMsg);
      return res;
    } catch (e) {
      notify('error', (e as Error).message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  // Map doc_type_key -> active (or assigned) workflow
  const docToWorkflowMap = useMemo(() => {
    const m = new Map<string, ApprovalWorkflowConfig>();
    for (const wf of data?.workflows ?? []) {
      for (const k of wf.doc_type_keys ?? []) {
        if (!m.has(k) || wf.is_active) {
          m.set(k, wf);
        }
      }
    }
    return m;
  }, [data?.workflows]);

  const stats = useMemo(() => {
    const workflows = data?.workflows ?? [];
    const docTypes = data?.documentTypes ?? [];
    const activeCount = workflows.filter((w) => w.is_active).length;
    const mappedDocCount = docTypes.filter((d) => docToWorkflowMap.has(d.doc_type_key)).length;
    const totalSteps = workflows.reduce((sum, w) => sum + (w.steps?.length ?? 0), 0);
    const uniqueApprovers = new Set<string>();
    workflows.forEach((w) =>
      w.steps.forEach((s) => s.approver_names.forEach((n) => uniqueApprovers.add(n))),
    );
    return {
      totalWorkflows: workflows.length,
      activeCount,
      mappedDocCount,
      totalDocTypes: docTypes.length,
      totalSteps,
      uniqueApproversCount: uniqueApprovers.size,
    };
  }, [data, docToWorkflowMap]);

  const filteredWorkflows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.workflows ?? []).filter((w) => {
      if (statusFilter === 'active' && !w.is_active) return false;
      if (statusFilter === 'inactive' && w.is_active) return false;
      if (!q) return true;
      const docNames = w.doc_type_keys.map((k) => docTypeMap.get(k)?.doc_type_name ?? k).join(' ');
      const stepText = w.steps
        .map((s) => `${s.step_name} ${s.approver_names.join(' ')} ${s.next_department_name}`)
        .join(' ');
      return (
        w.workflow_code.toLowerCase().includes(q) ||
        w.workflow_name.toLowerCase().includes(q) ||
        docNames.toLowerCase().includes(q) ||
        stepText.toLowerCase().includes(q)
      );
    });
  }, [data?.workflows, search, statusFilter, docTypeMap]);

  const filteredDocTypes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.documentTypes ?? []).filter((d) => {
      if (moduleFilter !== 'all' && d.module_group !== moduleFilter) return false;
      if (!q) return true;
      const wf = docToWorkflowMap.get(d.doc_type_key);
      return (
        d.doc_type_name.toLowerCase().includes(q) ||
        d.doc_type_key.toLowerCase().includes(q) ||
        d.module_group.toLowerCase().includes(q) ||
        (wf?.workflow_name ?? '').toLowerCase().includes(q)
      );
    });
  }, [data?.documentTypes, moduleFilter, search, docToWorkflowMap]);

  const flatApproverRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows: {
      docKey: string;
      docName: string;
      moduleGroup: string;
      workflowId: string;
      workflowName: string;
      isActive: boolean;
      level: number;
      stepName: string;
      approverNames: string[];
      approverType: ApproverType;
      nextDeptName: string;
      approvalMode: ApprovalMode;
      slaHours?: number;
    }[] = [];

    for (const wf of data?.workflows ?? []) {
      const targetDocs =
        wf.doc_type_keys.length > 0
          ? wf.doc_type_keys
          : ['__UNASSIGNED__'];
      for (const docKey of targetDocs) {
        const doc = docTypeMap.get(docKey);
        const docName = docKey === '__UNASSIGNED__' ? '(Chưa gắn loại chứng từ)' : doc?.doc_type_name ?? docKey;
        const moduleGroup = docKey === '__UNASSIGNED__' ? '—' : doc?.module_group ?? 'Khác';
        for (const step of wf.steps) {
          rows.push({
            docKey,
            docName,
            moduleGroup,
            workflowId: wf.workflow_id,
            workflowName: wf.workflow_name,
            isActive: wf.is_active,
            level: step.level,
            stepName: step.step_name,
            approverNames: step.approver_names,
            approverType: step.approver_type,
            nextDeptName: step.next_department_name,
            approvalMode: step.approval_mode,
            slaHours: step.sla_hours,
          });
        }
      }
    }

    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.docName.toLowerCase().includes(q) ||
        r.workflowName.toLowerCase().includes(q) ||
        r.stepName.toLowerCase().includes(q) ||
        r.approverNames.join(' ').toLowerCase().includes(q) ||
        r.nextDeptName.toLowerCase().includes(q),
    );
  }, [data?.workflows, docTypeMap, search]);

  // Modal helpers
  const openCreateWorkflow = (prefillDocKey?: string) => {
    setWfForm({
      workflow_id: '',
      workflow_code: `QT-${Date.now().toString().slice(-4)}`,
      workflow_name: '',
      description: '',
      doc_type_keys: prefillDocKey ? [prefillDocKey] : [],
      apply_scope: 'all',
      department_ids: [],
      is_active: true,
      steps: [
        {
          ...createEmptyStep(1),
          step_name: 'Cấp 1: Trưởng bộ phận duyệt',
        },
        {
          ...createEmptyStep(2),
          step_name: 'Cấp 2: Ban Giám Đốc phê duyệt',
        },
      ],
    });
    setEmpPickerSearch({});
    setDocSearchInModal('');
    setShowWorkflowModal(true);
  };

  const openEditWorkflow = (wf: ApprovalWorkflowConfig) => {
    setWfForm({
      workflow_id: wf.workflow_id,
      workflow_code: wf.workflow_code,
      workflow_name: wf.workflow_name,
      description: wf.description,
      doc_type_keys: [...wf.doc_type_keys],
      apply_scope: wf.apply_scope,
      department_ids: [...wf.department_ids],
      is_active: wf.is_active,
      steps: wf.steps.map((s) => ({
        ...s,
        approver_emp_ids: [...s.approver_emp_ids],
        approver_names: [...s.approver_names],
      })),
    });
    setEmpPickerSearch({});
    setDocSearchInModal('');
    setShowWorkflowModal(true);
  };

  const updateStep = (idx: number, patch: Partial<ApprovalStepConfig>) => {
    setWfForm((prev) => {
      const next = [...prev.steps];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, steps: next };
    });
  };

  const addStep = () => {
    setWfForm((prev) => {
      const nextLevel = prev.steps.length + 1;
      return {
        ...prev,
        steps: [...prev.steps, createEmptyStep(nextLevel)],
      };
    });
  };

  const removeStep = (idx: number) => {
    setWfForm((prev) => {
      if (prev.steps.length <= 1) return prev;
      const filtered = prev.steps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, level: i + 1 }));
      return { ...prev, steps: filtered };
    });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    setWfForm((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.steps.length) return prev;
      const next = [...prev.steps];
      const tmp = next[idx];
      next[idx] = next[target];
      next[target] = tmp;
      return {
        ...prev,
        steps: next.map((s, i) => ({ ...s, level: i + 1 })),
      };
    });
  };

  const toggleApproverEmp = (stepIdx: number, empId: string) => {
    const step = wfForm.steps[stepIdx];
    const exists = step.approver_emp_ids.includes(empId);
    const nextIds = exists
      ? step.approver_emp_ids.filter((id) => id !== empId)
      : [...step.approver_emp_ids, empId];
    const nextNames = nextIds.map((id) => empMap.get(id)?.full_name ?? id);
    updateStep(stepIdx, {
      approver_emp_ids: nextIds,
      approver_names: nextNames,
    });
  };

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wfForm.workflow_name.trim()) {
      notify('error', 'Vui lòng nhập tên quy trình duyệt.');
      return;
    }
    for (let i = 0; i < wfForm.steps.length; i++) {
      const s = wfForm.steps[i];
      if (!s.step_name.trim()) {
        notify('error', `Vui lòng nhập tên cho Cấp ${i + 1}.`);
        return;
      }
      if (s.approver_type === 'specific_user' && s.approver_emp_ids.length === 0) {
        notify('error', `Vui lòng chọn ít nhất 1 người duyệt ở Cấp ${i + 1}.`);
        return;
      }
      if (s.approver_type === 'position' && !s.approver_position_id) {
        notify('error', `Vui lòng chọn chức vụ duyệt ở Cấp ${i + 1}.`);
        return;
      }
    }

    const res = await runAction(
      {
        action: 'SAVE_WORKFLOW',
        workflow: wfForm,
      },
      wfForm.workflow_id ? 'Đã cập nhật quy trình duyệt chứng từ' : 'Đã tạo quy trình duyệt chứng từ mới',
    );
    if (res) {
      setShowWorkflowModal(false);
    }
  };

  const handleAddDocType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTypeForm.docTypeName.trim()) {
      notify('error', 'Vui lòng nhập tên loại chứng từ.');
      return;
    }
    const res = await runAction(
      {
        action: 'ADD_DOC_TYPE',
        docTypeName: docTypeForm.docTypeName.trim(),
        docTypeKey: docTypeForm.docTypeKey.trim(),
        moduleGroup: docTypeForm.moduleGroup,
        description: docTypeForm.description.trim(),
      },
      `Đã thêm loại chứng từ "${docTypeForm.docTypeName.trim()}"`,
    );
    if (res) {
      if (showWorkflowModal && res.docTypeKey) {
        setWfForm((prev) => ({
          ...prev,
          doc_type_keys: [...prev.doc_type_keys, res.docTypeKey as string],
        }));
      }
      setDocTypeForm({ docTypeName: '', docTypeKey: '', moduleGroup: 'Tùy chỉnh', description: '' });
      setShowDocTypeModal(false);
    }
  };

  const exportCsv = () => {
    const header = 'LoaiChungTu,PhanHe,MaQuyTrinh,TenQuyTrinh,TrangThai,CapDuyet,TenBuoc,NguoiDuyet,BPTiepTheo,CheDoDuyet,SLA_Gio\n';
    const body = flatApproverRows
      .map(
        (r) =>
          `"${r.docName}","${r.moduleGroup}","${r.workflowId}","${r.workflowName}",${r.isActive ? 'DangApDung' : 'TamNgung'},${r.level},"${r.stepName}","${r.approverNames.join('; ')}","${r.nextDeptName}",${r.approvalMode === 'all' ? 'TatCaDuyet' : 'MotNguoiDuyet'},${r.slaHours ?? 24}`,
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '3_quy_trinh_duyet_chung_tu.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Đã xuất bảng quy trình duyệt chứng từ ra CSV');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(
      JSON.stringify({ workflows: data?.workflows ?? [], documentTypes: data?.documentTypes ?? [] }, null, 2),
    );
    notify('success', 'Đã copy cấu hình quy trình duyệt (JSON) vào clipboard');
  };

  const modalDocTypesFiltered = useMemo(() => {
    const q = docSearchInModal.trim().toLowerCase();
    return (data?.documentTypes ?? []).filter((d) => {
      if (docModuleInModal !== 'all' && d.module_group !== docModuleInModal) return false;
      if (!q) return true;
      return (
        d.doc_type_name.toLowerCase().includes(q) ||
        d.doc_type_key.toLowerCase().includes(q) ||
        d.module_group.toLowerCase().includes(q)
      );
    });
  }, [data?.documentTypes, docSearchInModal, docModuleInModal]);

  const moduleSuggestedDocs = useMemo(() => {
    const group = docTypeForm.moduleGroup;
    const templates = MODULE_DOC_TEMPLATES[group] ?? [];
    const existingInGroup = (data?.documentTypes ?? []).filter((d) => d.module_group === group);
    const merged = new Map<string, { key: string; name: string; exists: boolean; workflowName?: string }>();
    for (const d of existingInGroup) {
      merged.set(d.doc_type_key, {
        key: d.doc_type_key,
        name: d.doc_type_name,
        exists: true,
        workflowName: docToWorkflowMap.get(d.doc_type_key)?.workflow_name,
      });
    }
    for (const t of templates) {
      if (!merged.has(t.key)) {
        merged.set(t.key, {
          key: t.key,
          name: t.name,
          exists: false,
        });
      }
    }
    return Array.from(merged.values());
  }, [docTypeForm.moduleGroup, data?.documentTypes, docToWorkflowMap]);

  return (
    <div
      style={{
        fontFamily: "'Open Sans', system-ui, -apple-system, sans-serif",
        background: 'linear-gradient(135deg, #eceaff 0%, #f5f3ff 50%, #fdf2f8 100%)',
        borderRadius: 18,
        padding: 18,
        border: '1px solid #e2e8f0',
      }}
    >
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 9999,
            background: toast.type === 'error' ? '#dc2626' : '#1B1E6B',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 10px 25px rgba(27,30,107,0.25)',
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Main White Card */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 16,
          boxShadow: '0 12px 32px rgba(27, 30, 107, 0.08)',
          border: '1px solid #E2E3FB',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E3FB',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 800,
                color: '#1B1E6B',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <GitBranch size={20} color="#454CF2" /> 3. Quy trình duyệt chứng từ
            </h2>
            <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
              Cấu hình duyệt chứng từ nhiều cấp, gắn cho bất kỳ loại chứng từ nào, liệt kê rõ{' '}
              <strong>Tên người duyệt</strong> &amp; <strong>Bộ phận tiếp theo</strong>
              {currentUserName ? ` • Quản trị bởi: ${currentUserName}` : ''}
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowDocTypeModal(true)}
            >
              <FilePlus2 size={14} /> Thêm loại chứng từ
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
              <Download size={14} /> Xuất CSV
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={14} /> Copy JSON
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openCreateWorkflow()}
            >
              <Plus size={14} /> Tạo quy trình mới
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 12,
            padding: '14px 20px',
          }}
        >
          <div style={{ background: '#F4F5F9', borderRadius: 12, padding: 12, border: '1px solid #E2E3FB' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Quy trình duyệt</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#1B1E6B' }}>
              {stats.activeCount} <span style={{ fontSize: 13, fontWeight: 600, color: '#64748B' }}>/ {stats.totalWorkflows} đang bật</span>
            </div>
          </div>
          <div style={{ background: '#E2E3FB', borderRadius: 12, padding: 12, border: '1px solid #c7d2fe' }}>
            <div style={{ fontSize: 12, color: '#1B1E6B' }}>Chứng từ đã gắn quy trình</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#454CF2' }}>
              {stats.mappedDocCount} <span style={{ fontSize: 13, fontWeight: 600 }}>/ {stats.totalDocTypes} loại</span>
            </div>
          </div>
          <div style={{ background: '#f0fdf4', borderRadius: 12, padding: 12, border: '1px solid #bbf7d0' }}>
            <div style={{ fontSize: 12, color: '#166534' }}>Tổng số cấp duyệt</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#15803d' }}>{stats.totalSteps} cấp</div>
          </div>
          <div style={{ background: '#fefce8', borderRadius: 12, padding: 12, border: '1px solid #fef08a' }}>
            <div style={{ fontSize: 12, color: '#854d0e' }}>Người duyệt tham gia</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#a16207' }}>{stats.uniqueApproversCount} người</div>
          </div>
        </div>

        {/* 3 Main Tabs */}
        <div
          style={{
            padding: '0 20px',
            borderBottom: '1px solid #E2E3FB',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          {[
            { key: 'workflows' as TabKey, label: 'Danh sách Quy trình duyệt nhiều cấp', icon: Layers },
            { key: 'doc_mapping' as TabKey, label: 'Gắn quy trình cho Loại chứng từ', icon: FileCheck2 },
            { key: 'approver_list' as TabKey, label: 'Liệt kê Người duyệt & BP tiếp theo', icon: ListChecks },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                style={{
                  border: 'none',
                  background: active ? '#454CF2' : '#F4F5F9',
                  color: active ? '#ffffff' : '#334155',
                  padding: '9px 14px',
                  borderRadius: '10px 10px 0 0',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Icon size={15} /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB CONTENT */}
        <div style={{ padding: 20 }}>
          {/* Search & Filter Toolbar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748B' }} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm quy trình, loại chứng từ, tên người duyệt, BP tiếp theo..."
                  style={{
                    padding: '7px 12px 7px 30px',
                    background: '#F4F5F9',
                    border: '1px solid #cbd5e1',
                    borderRadius: 8,
                    fontSize: 13,
                    minWidth: 300,
                  }}
                />
              </div>

              {activeTab === 'workflows' && (
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                  style={{
                    padding: '7px 10px',
                    background: '#F4F5F9',
                    border: '1px solid #cbd5e1',
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="active">Đang áp dụng</option>
                  <option value="inactive">Tạm ngưng</option>
                </select>
              )}

              {activeTab === 'doc_mapping' && (
                <select
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  style={{
                    padding: '7px 10px',
                    background: '#F4F5F9',
                    border: '1px solid #cbd5e1',
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                >
                  <option value="all">Tất cả phân hệ</option>
                  {MODULE_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activeTab === 'doc_mapping' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowDocTypeModal(true)}
              >
                <FilePlus2 size={14} /> Thêm loại chứng từ tùy chỉnh
              </button>
            )}
          </div>

          {loading && !data ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#64748B' }}>
              Đang tải dữ liệu quy trình duyệt chứng từ...
            </div>
          ) : (
            <>
              {/* TAB 1: WORKFLOWS LIST */}
              {activeTab === 'workflows' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {filteredWorkflows.length === 0 ? (
                    <div
                      style={{
                        textAlign: 'center',
                        padding: 40,
                        background: '#F8FAFC',
                        borderRadius: 12,
                        border: '1px dashed #cbd5e1',
                        color: '#64748B',
                      }}
                    >
                      Chưa có quy trình duyệt nào phù hợp. Nhấn <strong>&ldquo;Tạo quy trình mới&rdquo;</strong> để bắt đầu.
                    </div>
                  ) : (
                    filteredWorkflows.map((wf) => (
                      <div
                        key={wf.workflow_id}
                        style={{
                          border: wf.is_active ? '1px solid #c7d2fe' : '1px solid #e2e8f0',
                          borderRadius: 14,
                          padding: 16,
                          background: wf.is_active ? '#ffffff' : '#f8fafc',
                          boxShadow: '0 2px 10px rgba(27, 30, 107, 0.04)',
                        }}
                      >
                        {/* Top row */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 12,
                            marginBottom: 12,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span
                                className="mono"
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  background: '#E2E3FB',
                                  color: '#1B1E6B',
                                  padding: '2px 8px',
                                  borderRadius: 6,
                                }}
                              >
                                {wf.workflow_code}
                              </span>
                              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: '#1B1E6B' }}>
                                {wf.workflow_name}
                              </h3>
                              <span
                                className={`badge ${wf.is_active ? 'badge-success' : 'badge-warning'}`}
                                style={{ fontSize: 11.5 }}
                              >
                                {wf.is_active ? 'Đang áp dụng' : 'Tạm ngưng'}
                              </span>
                              <span
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  background: '#f1f5f9',
                                  color: '#475569',
                                  padding: '2px 8px',
                                  borderRadius: 999,
                                }}
                              >
                                {wf.steps.length} cấp duyệt
                              </span>
                            </div>
                            {wf.description && (
                              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 4 }}>
                                {wf.description}
                              </div>
                            )}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={saving}
                              onClick={() =>
                                runAction(
                                  {
                                    action: 'TOGGLE_WORKFLOW',
                                    workflowId: wf.workflow_id,
                                    isActive: !wf.is_active,
                                  },
                                  wf.is_active ? 'Đã tạm ngưng quy trình' : 'Đã kích hoạt quy trình',
                                )
                              }
                            >
                              {wf.is_active ? 'Tạm ngưng' : 'Kích hoạt'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={saving}
                              onClick={() =>
                                runAction(
                                  { action: 'DUPLICATE_WORKFLOW', workflowId: wf.workflow_id },
                                  'Đã nhân bản quy trình',
                                )
                              }
                            >
                              <Copy size={13} /> Nhân bản
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => openEditWorkflow(wf)}
                            >
                              <Pencil size={13} /> Cấu hình
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#dc2626' }}
                              disabled={saving}
                              onClick={() => {
                                if (window.confirm(`Xóa quy trình "${wf.workflow_name}"?`)) {
                                  runAction(
                                    { action: 'DELETE_WORKFLOW', workflowId: wf.workflow_id },
                                    'Đã xóa quy trình duyệt',
                                  );
                                }
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Attached Document Types */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: 6,
                            marginBottom: 12,
                            padding: '8px 10px',
                            background: '#F8FAFC',
                            borderRadius: 10,
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <span style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginRight: 4 }}>
                            Chứng từ áp dụng:
                          </span>
                          {wf.doc_type_keys.length === 0 ? (
                            <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
                              Chưa gắn loại chứng từ nào — nhấn &ldquo;Cấu hình&rdquo; để gắn chứng từ
                            </span>
                          ) : (
                            wf.doc_type_keys.map((k) => {
                              const doc = docTypeMap.get(k);
                              return (
                                <span
                                  key={k}
                                  style={{
                                    fontSize: 12,
                                    fontWeight: 600,
                                    background: '#EEF2FF',
                                    color: '#3730A3',
                                    border: '1px solid #C7D2FE',
                                    padding: '2px 9px',
                                    borderRadius: 999,
                                  }}
                                >
                                  {doc?.doc_type_name ?? k}
                                </span>
                              );
                            })
                          )}
                        </div>

                        {/* Multi-level Visual Flow with Approver Names & Next Department */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'stretch',
                            gap: 10,
                          }}
                        >
                          {wf.steps.map((step, sIdx) => (
                            <React.Fragment key={step.step_id}>
                              <div
                                style={{
                                  flex: '1 1 220px',
                                  maxWidth: 320,
                                  background: '#F4F5F9',
                                  border: '1px solid #E2E3FB',
                                  borderRadius: 12,
                                  padding: '10px 12px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 6,
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 6,
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: 11.5,
                                      fontWeight: 800,
                                      color: '#ffffff',
                                      background: '#454CF2',
                                      padding: '2px 8px',
                                      borderRadius: 6,
                                    }}
                                  >
                                    Cấp {step.level}
                                  </span>
                                  <span style={{ fontSize: 11, color: '#64748B' }}>
                                    {step.approval_mode === 'all' ? 'Tất cả duyệt' : '1 người duyệt'} •{' '}
                                    {step.sla_hours ?? 24}h
                                  </span>
                                </div>

                                <div style={{ fontSize: 13, fontWeight: 700, color: '#1B1E6B' }}>
                                  {step.step_name}
                                </div>

                                {/* Tên người duyệt */}
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: 6,
                                    fontSize: 12.5,
                                    color: '#0f172a',
                                    background: '#ffffff',
                                    padding: '6px 8px',
                                    borderRadius: 8,
                                    border: '1px solid #e2e8f0',
                                  }}
                                >
                                  <UserCheck size={14} color="#454CF2" style={{ marginTop: 2, flexShrink: 0 }} />
                                  <div>
                                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>
                                      Người duyệt ({APPROVER_TYPE_LABELS[step.approver_type]}):
                                    </div>
                                    <div style={{ fontWeight: 700, color: '#1e293b' }}>
                                      {step.approver_names.length > 0
                                        ? step.approver_names.join(', ')
                                        : 'Chưa chọn người duyệt'}
                                    </div>
                                  </div>
                                </div>

                                {/* BP tiếp theo */}
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    fontSize: 12,
                                    color: step.next_department_id === 'END' ? '#166534' : '#9a3412',
                                    background: step.next_department_id === 'END' ? '#f0fdf4' : '#fff7ed',
                                    padding: '5px 8px',
                                    borderRadius: 8,
                                    border:
                                      step.next_department_id === 'END'
                                        ? '1px solid #bbf7d0'
                                        : '1px solid #fed7aa',
                                    fontWeight: 700,
                                  }}
                                >
                                  {step.next_department_id === 'END' ? (
                                    <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
                                  ) : (
                                    <Building2 size={14} style={{ flexShrink: 0 }} />
                                  )}
                                  <span>BP tiếp theo: {step.next_department_name || 'Hoàn tất quy trình'}</span>
                                </div>
                              </div>

                              {sIdx < wf.steps.length - 1 && (
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#454CF2',
                                  }}
                                >
                                  <ArrowRight size={18} />
                                </div>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: DOCUMENT TYPE MAPPING */}
              {activeTab === 'doc_mapping' && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#F4F5F9', color: '#1B1E6B', textAlign: 'left' }}>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Loại chứng từ</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Phân hệ</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB', minWidth: 250 }}>
                          Gắn Quy trình duyệt áp dụng
                        </th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB', minWidth: 320 }}>
                          Chuỗi Người duyệt &amp; BP tiếp theo
                        </th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB', textAlign: 'right' }}>
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDocTypes.map((doc) => {
                        const assignedWf = docToWorkflowMap.get(doc.doc_type_key);
                        return (
                          <tr key={doc.doc_type_key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', verticalAlign: 'top' }}>
                              <div style={{ fontWeight: 700, color: '#1B1E6B' }}>{doc.doc_type_name}</div>
                              <div className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                                {doc.doc_type_key}
                                {doc.is_custom && (
                                  <span
                                    style={{
                                      marginLeft: 6,
                                      background: '#fef3c7',
                                      color: '#92400e',
                                      padding: '1px 6px',
                                      borderRadius: 4,
                                      fontFamily: 'inherit',
                                    }}
                                  >
                                    Tùy chỉnh
                                  </span>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '10px 12px', verticalAlign: 'top', color: '#475569' }}>
                              {doc.module_group}
                            </td>
                            <td style={{ padding: '10px 12px', verticalAlign: 'top' }}>
                              <select
                                value={assignedWf?.workflow_id ?? ''}
                                disabled={saving}
                                onChange={(e) =>
                                  runAction(
                                    {
                                      action: 'ASSIGN_DOC_TYPE',
                                      docTypeKey: doc.doc_type_key,
                                      workflowId: e.target.value,
                                    },
                                    e.target.value
                                      ? `Đã gắn quy trình cho "${doc.doc_type_name}"`
                                      : `Đã bỏ gắn quy trình cho "${doc.doc_type_name}"`,
                                  )
                                }
                                style={{
                                  width: '100%',
                                  padding: '6px 10px',
                                  borderRadius: 8,
                                  border: assignedWf ? '1px solid #818cf8' : '1px solid #cbd5e1',
                                  background: assignedWf ? '#EEF2FF' : '#ffffff',
                                  fontSize: 12.5,
                                  fontWeight: assignedWf ? 700 : 500,
                                  color: assignedWf ? '#1B1E6B' : '#64748B',
                                }}
                              >
                                <option value="">— Không yêu cầu duyệt / Chưa gắn —</option>
                                {(data?.workflows ?? []).map((w) => (
                                  <option key={w.workflow_id} value={w.workflow_id}>
                                    {w.workflow_name} ({w.steps.length} cấp){!w.is_active ? ' [Tạm ngưng]' : ''}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td style={{ padding: '10px 12px', verticalAlign: 'top' }}>
                              {!assignedWf ? (
                                <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
                                  Chưa cấu hình luồng duyệt
                                </span>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                  {assignedWf.steps.map((s) => (
                                    <div
                                      key={s.step_id}
                                      style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        alignItems: 'center',
                                        gap: 6,
                                        fontSize: 12,
                                        background: '#F8FAFC',
                                        padding: '4px 8px',
                                        borderRadius: 6,
                                        border: '1px solid #e2e8f0',
                                      }}
                                    >
                                      <span style={{ fontWeight: 800, color: '#454CF2' }}>Cấp {s.level}:</span>
                                      <span style={{ fontWeight: 700, color: '#0f172a' }}>
                                        {s.approver_names.join(', ') || 'Chưa chọn'}
                                      </span>
                                      <span style={{ color: '#94a3b8' }}>→</span>
                                      <span
                                        style={{
                                          fontWeight: 600,
                                          color: s.next_department_id === 'END' ? '#15803d' : '#b45309',
                                        }}
                                      >
                                        BP tiếp theo: {s.next_department_name}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px', verticalAlign: 'top', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: 6 }}>
                                {assignedWf ? (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => openEditWorkflow(assignedWf)}
                                  >
                                    <Pencil size={13} /> Sửa luồng
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => openCreateWorkflow(doc.doc_type_key)}
                                  >
                                    <Plus size={13} /> Tạo quy trình
                                  </button>
                                )}
                                {doc.is_custom && (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ color: '#dc2626' }}
                                    onClick={() => {
                                      if (window.confirm(`Xóa loại chứng từ "${doc.doc_type_name}"?`)) {
                                        runAction(
                                          { action: 'DELETE_DOC_TYPE', docTypeKey: doc.doc_type_key },
                                          'Đã xóa loại chứng từ tùy chỉnh',
                                        );
                                      }
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 3: FLAT APPROVER & NEXT DEPT SUMMARY */}
              {activeTab === 'approver_list' && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#F4F5F9', color: '#1B1E6B', textAlign: 'left' }}>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Loại chứng từ</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Quy trình</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Cấp</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Tên bước duyệt</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Tên người duyệt</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>BP tiếp theo</th>
                        <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2E3FB' }}>Chế độ / SLA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {flatApproverRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#64748B' }}>
                            Không có dữ liệu phù hợp.
                          </td>
                        </tr>
                      ) : (
                        flatApproverRows.map((row, idx) => (
                          <tr
                            key={`${row.workflowId}-${row.docKey}-${row.level}-${idx}`}
                            style={{ borderBottom: '1px solid #f1f5f9' }}
                          >
                            <td style={{ padding: '9px 12px', fontWeight: 700, color: '#1B1E6B' }}>
                              {row.docName}
                              <div style={{ fontSize: 11, fontWeight: 500, color: '#64748B' }}>
                                {row.moduleGroup}
                              </div>
                            </td>
                            <td style={{ padding: '9px 12px' }}>
                              <div style={{ fontWeight: 600 }}>{row.workflowName}</div>
                              <span
                                className={`badge ${row.isActive ? 'badge-success' : 'badge-warning'}`}
                                style={{ fontSize: 10.5 }}
                              >
                                {row.isActive ? 'Đang áp dụng' : 'Tạm ngưng'}
                              </span>
                            </td>
                            <td style={{ padding: '9px 12px' }}>
                              <span
                                style={{
                                  fontWeight: 800,
                                  color: '#454CF2',
                                  background: '#EEF2FF',
                                  padding: '2px 8px',
                                  borderRadius: 6,
                                }}
                              >
                                Cấp {row.level}
                              </span>
                            </td>
                            <td style={{ padding: '9px 12px', fontWeight: 600 }}>{row.stepName}</td>
                            <td style={{ padding: '9px 12px' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>
                                {row.approverNames.join(', ') || 'Chưa chọn'}
                              </div>
                              <div style={{ fontSize: 11, color: '#64748B' }}>
                                {APPROVER_TYPE_LABELS[row.approverType]}
                              </div>
                            </td>
                            <td style={{ padding: '9px 12px' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  fontWeight: 700,
                                  fontSize: 12,
                                  padding: '3px 9px',
                                  borderRadius: 8,
                                  background: row.nextDeptName.includes('Hoàn tất') ? '#f0fdf4' : '#fff7ed',
                                  color: row.nextDeptName.includes('Hoàn tất') ? '#15803d' : '#9a3412',
                                  border: row.nextDeptName.includes('Hoàn tất')
                                    ? '1px solid #bbf7d0'
                                    : '1px solid #fed7aa',
                                }}
                              >
                                {row.nextDeptName}
                              </span>
                            </td>
                            <td style={{ padding: '9px 12px', fontSize: 12, color: '#475569' }}>
                              {row.approvalMode === 'all' ? 'Tất cả duyệt' : '1 người duyệt'}
                              <div style={{ fontSize: 11, color: '#64748B' }}>SLA: {row.slaHours ?? 24} giờ</div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* MODAL 1: CREATE / EDIT WORKFLOW */}
      {showWorkflowModal && (
        <div className="modal-backdrop" style={{ zIndex: 1000 }}>
          <div
            className="modal-box"
            style={{
              maxWidth: 960,
              width: '96vw',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div className="modal-header">
              <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <GitBranch size={18} color="#454CF2" />
                {wfForm.workflow_id ? 'Cập nhật Quy trình duyệt chứng từ' : 'Tạo Quy trình duyệt chứng từ mới'}
              </h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowWorkflowModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSaveWorkflow}
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
            >
              <div className="modal-body" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Section 1: Basic Info */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 2fr 140px',
                    gap: 12,
                    background: '#F8FAFC',
                    padding: 12,
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                      Mã quy trình
                    </label>
                    <input
                      value={wfForm.workflow_code}
                      onChange={(e) => setWfForm({ ...wfForm, workflow_code: e.target.value })}
                      placeholder="VD: QT-BAO-GIA-3C"
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                      Tên quy trình duyệt *
                    </label>
                    <input
                      required
                      value={wfForm.workflow_name}
                      onChange={(e) => setWfForm({ ...wfForm, workflow_name: e.target.value })}
                      placeholder="VD: Quy trình duyệt Báo giá & Hợp đồng 3 cấp"
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                      Trạng thái
                    </label>
                    <select
                      value={wfForm.is_active ? 'active' : 'inactive'}
                      onChange={(e) => setWfForm({ ...wfForm, is_active: e.target.value === 'active' })}
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                      }}
                    >
                      <option value="active">Đang áp dụng</option>
                      <option value="inactive">Tạm ngưng</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                      Mô tả quy trình
                    </label>
                    <input
                      value={wfForm.description}
                      onChange={(e) => setWfForm({ ...wfForm, description: e.target.value })}
                      placeholder="Ghi chú phạm vi hoặc điều kiện áp dụng quy trình..."
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                      }}
                    />
                  </div>
                </div>

                {/* Section 2: Assign Document Types */}
                <div
                  style={{
                    border: '1px solid #E2E3FB',
                    borderRadius: 12,
                    padding: 12,
                    background: '#ffffff',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1B1E6B' }}>
                        Gắn cho các loại chứng từ cần duyệt ({wfForm.doc_type_keys.length} đã chọn)
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>
                        Chọn bất kỳ loại chứng từ nào muốn áp dụng quy trình này
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <select
                        value={docModuleInModal}
                        onChange={(e) => setDocModuleInModal(e.target.value)}
                        style={{
                          padding: '5px 8px',
                          borderRadius: 8,
                          border: '1px solid #cbd5e1',
                          fontSize: 12.5,
                          background: '#F4F5F9',
                        }}
                      >
                        <option value="all">Tất cả phân hệ</option>
                        {MODULE_GROUPS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                      <input
                        value={docSearchInModal}
                        onChange={(e) => setDocSearchInModal(e.target.value)}
                        placeholder="Lọc loại chứng từ..."
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          border: '1px solid #cbd5e1',
                          fontSize: 12.5,
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowDocTypeModal(true)}
                      >
                        <FilePlus2 size={13} /> + Loại chứng từ mới
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                      gap: 6,
                      maxHeight: 165,
                      overflowY: 'auto',
                      padding: 4,
                      background: '#F8FAFC',
                      borderRadius: 8,
                    }}
                  >
                    {modalDocTypesFiltered.map((doc) => {
                      const checked = wfForm.doc_type_keys.includes(doc.doc_type_key);
                      return (
                        <label
                          key={doc.doc_type_key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '6px 8px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            background: checked ? '#EEF2FF' : '#ffffff',
                            border: checked ? '1px solid #818cf8' : '1px solid #e2e8f0',
                            fontSize: 12.5,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setWfForm((prev) => ({
                                ...prev,
                                doc_type_keys: checked
                                  ? prev.doc_type_keys.filter((k) => k !== doc.doc_type_key)
                                  : [...prev.doc_type_keys, doc.doc_type_key],
                              }));
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: checked ? 700 : 600, color: '#1e293b' }}>
                              {doc.doc_type_name}
                            </div>
                            <div style={{ fontSize: 10.5, color: '#64748B' }}>{doc.module_group}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Section 3: Multi-level Approval Steps */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#1B1E6B' }}>
                        Cấu hình các cấp duyệt ({wfForm.steps.length} cấp)
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>
                        Liệt kê rõ người duyệt và bộ phận tiếp nhận tiếp theo cho từng cấp
                      </div>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={addStep}>
                      <Plus size={14} /> Thêm cấp duyệt
                    </button>
                  </div>

                  {wfForm.steps.map((step, sIdx) => {
                    const empQ = (empPickerSearch[sIdx] ?? '').trim().toLowerCase();
                    const filteredEmps = (data?.employees ?? []).filter(
                      (emp) =>
                        !empQ ||
                        emp.full_name.toLowerCase().includes(empQ) ||
                        emp.emp_id.toLowerCase().includes(empQ) ||
                        (deptMap.get(emp.dept_id) ?? '').toLowerCase().includes(empQ),
                    );

                    return (
                      <div
                        key={step.step_id}
                        style={{
                          border: '1px solid #c7d2fe',
                          borderRadius: 12,
                          padding: 12,
                          background: '#F8FAFC',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 10,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                background: '#454CF2',
                                color: '#fff',
                                fontWeight: 800,
                                fontSize: 12,
                                padding: '3px 10px',
                                borderRadius: 6,
                              }}
                            >
                              Cấp {step.level}
                            </span>
                            <input
                              value={step.step_name}
                              onChange={(e) => updateStep(sIdx, { step_name: e.target.value })}
                              placeholder={`Tên bước cấp ${step.level}...`}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                fontSize: 13,
                                fontWeight: 700,
                                minWidth: 260,
                                background: '#ffffff',
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={sIdx === 0}
                              onClick={() => moveStep(sIdx, -1)}
                              title="Chuyển lên"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={sIdx === wfForm.steps.length - 1}
                              onClick={() => moveStep(sIdx, 1)}
                              title="Chuyển xuống"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#dc2626' }}
                              disabled={wfForm.steps.length <= 1}
                              onClick={() => removeStep(sIdx)}
                              title="Xóa cấp này"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr 120px 100px',
                            gap: 10,
                            marginBottom: 10,
                          }}
                        >
                          <div>
                            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                              Hình thức chỉ định người duyệt
                            </label>
                            <select
                              value={step.approver_type}
                              onChange={(e) => {
                                const nextType = e.target.value as ApproverType;
                                if (nextType === 'dept_head') {
                                  updateStep(sIdx, {
                                    approver_type: nextType,
                                    approver_emp_ids: [],
                                    approver_names: ['Trưởng bộ phận trực tiếp'],
                                  });
                                } else if (nextType === 'position') {
                                  const firstPos = data?.positions?.[0];
                                  updateStep(sIdx, {
                                    approver_type: nextType,
                                    approver_emp_ids: [],
                                    approver_position_id: firstPos?.position_id ?? '',
                                    approver_position_name: firstPos?.position_name ?? '',
                                    approver_names: firstPos ? [firstPos.position_name] : [],
                                  });
                                } else {
                                  updateStep(sIdx, {
                                    approver_type: nextType,
                                    approver_emp_ids: [],
                                    approver_names: [],
                                  });
                                }
                              }}
                              style={{
                                width: '100%',
                                padding: '6px 8px',
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                fontSize: 12.5,
                                background: '#ffffff',
                              }}
                            >
                              <option value="specific_user">Chọn người duyệt cụ thể (Theo tên)</option>
                              <option value="position">Theo chức vụ</option>
                              <option value="dept_head">Trưởng bộ phận trực tiếp</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                              BP tiếp theo (Sau khi cấp này duyệt) *
                            </label>
                            <select
                              value={step.next_department_id}
                              onChange={(e) => {
                                const val = e.target.value;
                                const name =
                                  val === 'END'
                                    ? 'Hoàn tất quy trình'
                                    : deptMap.get(val) ?? val;
                                updateStep(sIdx, {
                                  next_department_id: val,
                                  next_department_name: name,
                                });
                              }}
                              style={{
                                width: '100%',
                                padding: '6px 8px',
                                borderRadius: 8,
                                border: '1px solid #fdba74',
                                fontSize: 12.5,
                                fontWeight: 600,
                                background: '#fff7ed',
                                color: '#9a3412',
                              }}
                            >
                              <option value="END">✓ Hoàn tất quy trình (Kết thúc)</option>
                              {(data?.departments ?? []).map((d) => (
                                <option key={d.dept_id} value={d.dept_id}>
                                  → {d.dept_name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                              Chế độ duyệt
                            </label>
                            <select
                              value={step.approval_mode}
                              onChange={(e) =>
                                updateStep(sIdx, { approval_mode: e.target.value as ApprovalMode })
                              }
                              style={{
                                width: '100%',
                                padding: '6px 8px',
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                fontSize: 12.5,
                                background: '#ffffff',
                              }}
                            >
                              <option value="any">1 người duyệt</option>
                              <option value="all">Tất cả duyệt</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                              SLA (giờ)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={step.sla_hours ?? 24}
                              onChange={(e) =>
                                updateStep(sIdx, { sla_hours: Number(e.target.value) || 24 })
                              }
                              style={{
                                width: '100%',
                                padding: '6px 8px',
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                fontSize: 12.5,
                                background: '#ffffff',
                              }}
                            />
                          </div>
                        </div>

                        {/* Approver Selector */}
                        {step.approver_type === 'specific_user' && (
                          <div
                            style={{
                              background: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderRadius: 8,
                              padding: 8,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: 6,
                                gap: 8,
                              }}
                            >
                              <div style={{ fontSize: 12, fontWeight: 700, color: '#1B1E6B' }}>
                                Chọn tên người duyệt ({step.approver_names.length} đã chọn):{' '}
                                <span style={{ color: '#454CF2' }}>
                                  {step.approver_names.join(', ') || 'Chưa chọn'}
                                </span>
                              </div>
                              <input
                                value={empPickerSearch[sIdx] ?? ''}
                                onChange={(e) =>
                                  setEmpPickerSearch((prev) => ({ ...prev, [sIdx]: e.target.value }))
                                }
                                placeholder="Tìm tên nhân viên..."
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #cbd5e1',
                                  fontSize: 12,
                                  minWidth: 180,
                                }}
                              />
                            </div>
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                                gap: 5,
                                maxHeight: 120,
                                overflowY: 'auto',
                              }}
                            >
                              {filteredEmps.map((emp) => {
                                const selected = step.approver_emp_ids.includes(emp.emp_id);
                                const posName = posMap.get(emp.position_id)?.position_name ?? emp.position_id;
                                const deptName = deptMap.get(emp.dept_id) ?? emp.dept_id;
                                return (
                                  <label
                                    key={emp.emp_id}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      padding: '4px 7px',
                                      borderRadius: 6,
                                      cursor: 'pointer',
                                      background: selected ? '#EEF2FF' : '#F8FAFC',
                                      border: selected ? '1px solid #818cf8' : '1px solid #e2e8f0',
                                      fontSize: 12,
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={selected}
                                      onChange={() => toggleApproverEmp(sIdx, emp.emp_id)}
                                    />
                                    <div style={{ overflow: 'hidden' }}>
                                      <div
                                        style={{
                                          fontWeight: selected ? 700 : 600,
                                          whiteSpace: 'nowrap',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                        }}
                                      >
                                        {emp.full_name}
                                      </div>
                                      <div style={{ fontSize: 10.5, color: '#64748B' }}>
                                        {posName} • {deptName}
                                      </div>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {step.approver_type === 'position' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <label style={{ fontSize: 12, fontWeight: 700 }}>Chức vụ duyệt:</label>
                            <select
                              value={step.approver_position_id ?? ''}
                              onChange={(e) => {
                                const posId = e.target.value;
                                const posName = posMap.get(posId)?.position_name ?? posId;
                                updateStep(sIdx, {
                                  approver_position_id: posId,
                                  approver_position_name: posName,
                                  approver_names: posName ? [posName] : [],
                                });
                              }}
                              style={{
                                padding: '6px 10px',
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                fontSize: 12.5,
                                minWidth: 260,
                                background: '#ffffff',
                              }}
                            >
                              <option value="">-- Chọn chức vụ --</option>
                              {(data?.positions ?? []).map((p) => (
                                <option key={p.position_id} value={p.position_id}>
                                  {p.position_name} ({p.code})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  Tổng cộng: <strong>{wfForm.steps.length} cấp duyệt</strong> •{' '}
                  <strong>{wfForm.doc_type_keys.length} loại chứng từ</strong>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowWorkflowModal(false)}
                  >
                    Hủy
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Đang lưu...' : 'Lưu quy trình duyệt'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD CUSTOM DOCUMENT TYPE */}
      {showDocTypeModal && (
        <div className="modal-backdrop" style={{ zIndex: 1100 }}>
          <div className="modal-box" style={{ maxWidth: 620, width: '95vw' }}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FilePlus2 size={18} color="#454CF2" /> Thêm loại chứng từ mới
              </h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowDocTypeModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddDocType}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                    Thuộc phân hệ *
                  </label>
                  <select
                    value={docTypeForm.moduleGroup}
                    onChange={(e) =>
                      setDocTypeForm({
                        ...docTypeForm,
                        moduleGroup: e.target.value,
                        docTypeName: '',
                        docTypeKey: '',
                      })
                    }
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #818cf8',
                      background: '#EEF2FF',
                      fontWeight: 700,
                      color: '#1B1E6B',
                      fontSize: 13,
                    }}
                  >
                    {MODULE_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Danh sách chứng từ của phân hệ đã chọn */}
                <div
                  style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E3FB',
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#1B1E6B', marginBottom: 6 }}>
                    Chứng từ thuộc phân hệ &ldquo;{docTypeForm.moduleGroup}&rdquo; (nhấn để chọn nhanh hoặc nhập mới bên dưới):
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                      gap: 6,
                      maxHeight: 180,
                      overflowY: 'auto',
                    }}
                  >
                    {moduleSuggestedDocs.map((item) => {
                      const isSelected =
                        docTypeForm.docTypeKey === item.key || docTypeForm.docTypeName === item.name;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() =>
                            setDocTypeForm((prev) => ({
                              ...prev,
                              docTypeName: item.name,
                              docTypeKey: item.key,
                            }))
                          }
                          style={{
                            textAlign: 'left',
                            padding: '6px 9px',
                            borderRadius: 8,
                            border: isSelected ? '1px solid #454CF2' : '1px solid #e2e8f0',
                            background: isSelected ? '#EEF2FF' : '#ffffff',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                          }}
                        >
                          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1e293b' }}>
                            {item.name}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <span className="mono" style={{ fontSize: 10.5, color: '#64748B' }}>
                              {item.key}
                            </span>
                            {item.exists ? (
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  background: item.workflowName ? '#dcfce7' : '#f1f5f9',
                                  color: item.workflowName ? '#166534' : '#475569',
                                }}
                              >
                                {item.workflowName ? 'Đã gắn QT' : 'Đã có'}
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  background: '#EEF2FF',
                                  color: '#454CF2',
                                }}
                              >
                                + Mẫu gợi ý
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                    Tên loại chứng từ *
                  </label>
                  <input
                    required
                    value={docTypeForm.docTypeName}
                    onChange={(e) => setDocTypeForm({ ...docTypeForm, docTypeName: e.target.value })}
                    placeholder="Chọn ở danh sách trên hoặc nhập tên loại chứng từ mới..."
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                    Mã loại chứng từ (tùy chọn)
                  </label>
                  <input
                    value={docTypeForm.docTypeKey}
                    onChange={(e) => setDocTypeForm({ ...docTypeForm, docTypeKey: e.target.value })}
                    placeholder="VD: WARRANTY_CLAIM (để trống sẽ tự sinh)"
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                    Ghi chú
                  </label>
                  <input
                    value={docTypeForm.description}
                    onChange={(e) => setDocTypeForm({ ...docTypeForm, description: e.target.value })}
                    placeholder="Mô tả ngắn về loại chứng từ..."
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowDocTypeModal(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Đang thêm...' : 'Thêm loại chứng từ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
