import { NextRequest, NextResponse } from 'next/server';
import { requireActor } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';
import { loadModuleState, saveModuleState } from '@/lib/moduleStateStore';
import {
  createSeedApprovalWorkflowDb,
  DEFAULT_DOCUMENT_TYPES,
  type ApprovalDirectoryDepartment,
  type ApprovalDirectoryEmployee,
  type ApprovalDirectoryPosition,
  type ApprovalStepConfig,
  type ApprovalWorkflowConfig,
  type ApprovalWorkflowDb,
  type DocumentTypeItem,
} from '@/lib/approvalWorkflowApiService';

const MODULE_KEY = 'approval_workflows_db';

let localMemoryFallback: ApprovalWorkflowDb | null = null;

async function readWorkflowDb(): Promise<ApprovalWorkflowDb> {
  if (!isSupabaseEnabled()) {
    if (!localMemoryFallback) {
      localMemoryFallback = createSeedApprovalWorkflowDb();
    }
    return localMemoryFallback;
  }
  const data = await loadModuleState<ApprovalWorkflowDb>(MODULE_KEY, createSeedApprovalWorkflowDb);
  // Ensure default document types are present if missing
  const existingKeys = new Set((data.documentTypes || []).map((d) => d.doc_type_key));
  const mergedDocTypes = [...(data.documentTypes || [])];
  for (const def of DEFAULT_DOCUMENT_TYPES) {
    if (!existingKeys.has(def.doc_type_key)) {
      mergedDocTypes.push(def);
    }
  }
  return {
    workflows: Array.isArray(data.workflows) ? data.workflows : [],
    documentTypes: mergedDocTypes,
  };
}

async function writeWorkflowDb(dbState: ApprovalWorkflowDb): Promise<ApprovalWorkflowDb> {
  if (!isSupabaseEnabled()) {
    localMemoryFallback = dbState;
    return dbState;
  }
  return saveModuleState(MODULE_KEY, dbState);
}

async function loadDirectory(): Promise<{
  employees: ApprovalDirectoryEmployee[];
  departments: ApprovalDirectoryDepartment[];
  positions: ApprovalDirectoryPosition[];
}> {
  if (isSupabaseEnabled()) {
    const [empRes, deptRes, posRes] = await Promise.all([
      sbFetch<ApprovalDirectoryEmployee[]>(
        'hr_employees?select=emp_id,full_name,dept_id,position_id,email,status&order=emp_id.asc',
      ),
      sbFetch<ApprovalDirectoryDepartment[]>(
        'sys_departments?select=dept_id,dept_name&order=dept_id.asc',
      ),
      sbFetch<ApprovalDirectoryPosition[]>(
        'sys_positions?select=position_id,position_name,code&order=position_id.asc',
      ),
    ]);
    return {
      employees: empRes.data ?? [],
      departments: deptRes.data ?? [],
      positions: posRes.data ?? [],
    };
  }

  // Fallback to local SQLite directory when Supabase is not configured
  try {
    const db = getDb();
    const deptRows = db.prepare('SELECT id, name FROM departments ORDER BY id ASC').all() as {
      id: string;
      name: string;
    }[];
    const userRows = db
      .prepare('SELECT id, email, full_name, role_code, department_id, is_active FROM users ORDER BY id ASC')
      .all() as {
      id: string;
      email: string;
      full_name: string;
      role_code: string;
      department_id: string;
      is_active: number;
    }[];

    return {
      departments: deptRows.map((d) => ({ dept_id: d.id, dept_name: d.name })),
      employees: userRows.map((u) => ({
        emp_id: u.id,
        full_name: u.full_name,
        dept_id: u.department_id,
        position_id: u.role_code,
        email: u.email,
        status: u.is_active ? 'WORKING' : 'INACTIVE',
      })),
      positions: [
        { position_id: 'ADMIN', position_name: 'Quản trị hệ thống / Giám đốc', code: 'ADMIN' },
        { position_id: 'HR_MANAGER', position_name: 'Trưởng phòng Nhân sự', code: 'HR_MANAGER' },
        { position_id: 'ACCOUNTANT', position_name: 'Kế toán trưởng', code: 'ACCOUNTANT' },
        { position_id: 'DEPT_MANAGER', position_name: 'Trưởng bộ phận', code: 'DEPT_MANAGER' },
        { position_id: 'STAFF', position_name: 'Nhân viên', code: 'STAFF' },
      ],
    };
  } catch {
    return { employees: [], departments: [], positions: [] };
  }
}

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const [dbState, directory] = await Promise.all([readWorkflowDb(), loadDirectory()]);
    return NextResponse.json({
      workflows: dbState.workflows,
      documentTypes: dbState.documentTypes,
      employees: directory.employees,
      departments: directory.departments,
      positions: directory.positions,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu quy trình duyệt chứng từ' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { actor } = auth;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const dbState = await readWorkflowDb();
    const now = new Date().toISOString();

    if (action === 'SAVE_WORKFLOW') {
      const raw = (body.workflow ?? {}) as Partial<ApprovalWorkflowConfig>;
      const workflowName = String(raw.workflow_name ?? '').trim();
      if (!workflowName) {
        return NextResponse.json({ error: 'Vui lòng nhập tên quy trình duyệt.' }, { status: 400 });
      }
      const rawSteps = Array.isArray(raw.steps) ? raw.steps : [];
      if (rawSteps.length === 0) {
        return NextResponse.json({ error: 'Quy trình duyệt phải có ít nhất 1 cấp duyệt.' }, { status: 400 });
      }

      const normalizedSteps: ApprovalStepConfig[] = rawSteps.map((s, idx) => ({
        step_id: String(s.step_id || `STEP-${Date.now().toString().slice(-4)}-${idx + 1}`),
        level: idx + 1,
        step_name: String(s.step_name || `Cấp ${idx + 1}`).trim(),
        approver_type: (s.approver_type as ApprovalStepConfig['approver_type']) || 'specific_user',
        approver_emp_ids: Array.isArray(s.approver_emp_ids) ? s.approver_emp_ids.map(String) : [],
        approver_names: Array.isArray(s.approver_names) ? s.approver_names.map(String) : [],
        approver_position_id: s.approver_position_id ? String(s.approver_position_id) : undefined,
        approver_position_name: s.approver_position_name ? String(s.approver_position_name) : undefined,
        next_department_id: String(s.next_department_id || 'END'),
        next_department_name: String(s.next_department_name || 'Hoàn tất quy trình'),
        approval_mode: s.approval_mode === 'all' ? 'all' : 'any',
        sla_hours: typeof s.sla_hours === 'number' && s.sla_hours > 0 ? s.sla_hours : 24,
        note: s.note ? String(s.note) : '',
      }));

      const workflowId = String(raw.workflow_id || `WF-${Date.now().toString().slice(-5)}`);
      const docTypeKeys = Array.isArray(raw.doc_type_keys)
        ? Array.from(new Set(raw.doc_type_keys.map(String)))
        : [];
      const isActive = raw.is_active !== false;

      const existingIdx = dbState.workflows.findIndex((w) => w.workflow_id === workflowId);
      const savedWorkflow: ApprovalWorkflowConfig = {
        workflow_id: workflowId,
        workflow_code:
          String(raw.workflow_code || `QT-${workflowId.replace('WF-', '')}`)
            .trim()
            .toUpperCase(),
        workflow_name: workflowName,
        description: String(raw.description ?? '').trim(),
        doc_type_keys: docTypeKeys,
        apply_scope: raw.apply_scope === 'departments' ? 'departments' : 'all',
        department_ids: Array.isArray(raw.department_ids) ? raw.department_ids.map(String) : [],
        is_active: isActive,
        steps: normalizedSteps,
        created_at: existingIdx >= 0 ? dbState.workflows[existingIdx].created_at : now,
        updated_at: now,
        updated_by: actor.name,
      };

      // If this workflow is active and claims docTypeKeys, detach those docTypeKeys from other active workflows
      // so each document type has a single unambiguous active workflow
      const nextWorkflows = dbState.workflows.map((w) => {
        if (w.workflow_id === workflowId) return w;
        if (isActive && docTypeKeys.length > 0) {
          return {
            ...w,
            doc_type_keys: w.doc_type_keys.filter((k) => !docTypeKeys.includes(k)),
          };
        }
        return w;
      });

      if (existingIdx >= 0) {
        nextWorkflows[existingIdx] = savedWorkflow;
      } else {
        nextWorkflows.unshift(savedWorkflow);
      }

      const updated = await writeWorkflowDb({
        ...dbState,
        workflows: nextWorkflows,
      });

      if (isSupabaseEnabled()) {
        await sbAudit(
          actor.name,
          existingIdx >= 0 ? 'UPDATE_APPROVAL_WORKFLOW' : 'CREATE_APPROVAL_WORKFLOW',
          'APPROVAL_WORKFLOW',
          workflowId,
          `${savedWorkflow.workflow_name} (${normalizedSteps.length} cấp, ${docTypeKeys.length} loại chứng từ)`,
        );
      }

      return NextResponse.json({ ok: true, data: updated, workflowId });
    }

    if (action === 'TOGGLE_WORKFLOW') {
      const workflowId = String(body.workflowId ?? '');
      const isActive = Boolean(body.isActive);
      const nextWorkflows = dbState.workflows.map((w) =>
        w.workflow_id === workflowId ? { ...w, is_active: isActive, updated_at: now, updated_by: actor.name } : w,
      );
      const updated = await writeWorkflowDb({ ...dbState, workflows: nextWorkflows });
      if (isSupabaseEnabled()) {
        await sbAudit(actor.name, 'TOGGLE_APPROVAL_WORKFLOW', 'APPROVAL_WORKFLOW', workflowId, `Trạng thái -> ${isActive ? 'Bật' : 'Tắt'}`);
      }
      return NextResponse.json({ ok: true, data: updated });
    }

    if (action === 'DUPLICATE_WORKFLOW') {
      const workflowId = String(body.workflowId ?? '');
      const src = dbState.workflows.find((w) => w.workflow_id === workflowId);
      if (!src) {
        return NextResponse.json({ error: 'Không tìm thấy quy trình để nhân bản.' }, { status: 404 });
      }
      const newId = `WF-${Date.now().toString().slice(-5)}`;
      const cloned: ApprovalWorkflowConfig = {
        ...JSON.parse(JSON.stringify(src)),
        workflow_id: newId,
        workflow_code: `${src.workflow_code}-COPY`,
        workflow_name: `${src.workflow_name} (Bản sao)`,
        doc_type_keys: [],
        is_active: false,
        created_at: now,
        updated_at: now,
        updated_by: actor.name,
      };
      const updated = await writeWorkflowDb({
        ...dbState,
        workflows: [cloned, ...dbState.workflows],
      });
      return NextResponse.json({ ok: true, data: updated, workflowId: newId });
    }

    if (action === 'DELETE_WORKFLOW') {
      const workflowId = String(body.workflowId ?? '');
      const nextWorkflows = dbState.workflows.filter((w) => w.workflow_id !== workflowId);
      const updated = await writeWorkflowDb({ ...dbState, workflows: nextWorkflows });
      if (isSupabaseEnabled()) {
        await sbAudit(actor.name, 'DELETE_APPROVAL_WORKFLOW', 'APPROVAL_WORKFLOW', workflowId, `Xóa quy trình ${workflowId}`);
      }
      return NextResponse.json({ ok: true, data: updated });
    }

    if (action === 'ASSIGN_DOC_TYPE') {
      const docTypeKey = String(body.docTypeKey ?? '');
      const workflowId = String(body.workflowId ?? '');
      if (!docTypeKey) {
        return NextResponse.json({ error: 'Thiếu mã loại chứng từ.' }, { status: 400 });
      }
      const nextWorkflows = dbState.workflows.map((w) => {
        const filtered = w.doc_type_keys.filter((k) => k !== docTypeKey);
        if (workflowId && w.workflow_id === workflowId) {
          return {
            ...w,
            doc_type_keys: [...filtered, docTypeKey],
            updated_at: now,
            updated_by: actor.name,
          };
        }
        return filtered.length !== w.doc_type_keys.length
          ? { ...w, doc_type_keys: filtered, updated_at: now, updated_by: actor.name }
          : w;
      });
      const updated = await writeWorkflowDb({ ...dbState, workflows: nextWorkflows });
      if (isSupabaseEnabled()) {
        await sbAudit(
          actor.name,
          'ASSIGN_DOC_TYPE_WORKFLOW',
          'APPROVAL_WORKFLOW',
          workflowId || 'NONE',
          `Gắn chứng từ ${docTypeKey} -> ${workflowId || 'Không yêu cầu duyệt'}`,
        );
      }
      return NextResponse.json({ ok: true, data: updated });
    }

    if (action === 'ADD_DOC_TYPE') {
      const docTypeName = String(body.docTypeName ?? '').trim();
      if (!docTypeName) {
        return NextResponse.json({ error: 'Vui lòng nhập tên loại chứng từ.' }, { status: 400 });
      }
      const rawKey = String(body.docTypeKey ?? '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_]/g, '_');
      const docTypeKey = rawKey || `CUSTOM_${Date.now().toString().slice(-5)}`;
      if (dbState.documentTypes.some((d) => d.doc_type_key === docTypeKey)) {
        return NextResponse.json({ error: `Mã loại chứng từ "${docTypeKey}" đã tồn tại.` }, { status: 400 });
      }
      const newDoc: DocumentTypeItem = {
        doc_type_key: docTypeKey,
        doc_type_name: docTypeName,
        module_group: String(body.moduleGroup || 'Tùy chỉnh').trim(),
        is_custom: true,
        description: String(body.description || '').trim(),
      };
      const updated = await writeWorkflowDb({
        ...dbState,
        documentTypes: [...dbState.documentTypes, newDoc],
      });
      if (isSupabaseEnabled()) {
        await sbAudit(actor.name, 'ADD_APPROVAL_DOC_TYPE', 'APPROVAL_DOC_TYPE', docTypeKey, `Thêm loại chứng từ ${docTypeName}`);
      }
      return NextResponse.json({ ok: true, data: updated, docTypeKey });
    }

    if (action === 'DELETE_DOC_TYPE') {
      const docTypeKey = String(body.docTypeKey ?? '');
      const nextDocTypes = dbState.documentTypes.filter((d) => !(d.doc_type_key === docTypeKey && d.is_custom));
      const nextWorkflows = dbState.workflows.map((w) => ({
        ...w,
        doc_type_keys: w.doc_type_keys.filter((k) => k !== docTypeKey),
      }));
      const updated = await writeWorkflowDb({
        workflows: nextWorkflows,
        documentTypes: nextDocTypes,
      });
      return NextResponse.json({ ok: true, data: updated });
    }

    return NextResponse.json({ error: `Hành động không hợp lệ: ${action}` }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lỗi xử lý cấu hình quy trình duyệt' },
      { status: 500 },
    );
  }
}
