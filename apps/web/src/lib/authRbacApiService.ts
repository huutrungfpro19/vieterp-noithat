export const USE_MOCK_DATA = false;

export interface AppUserRecord {
  user_id: string;
  email: string;
  employee_id: string;
  position_id: string;
  data_scope: 'own' | 'dept' | 'cross' | 'all';
  cross_departments: string[];
  status: 'active' | 'locked' | 'archived';
  last_login_at: string | null;
}

export interface AppModuleRecord {
  module_key: string;
  module_name: string;
  sort_order: number;
  is_active: boolean;
}

export interface AppFeatureRecord {
  feature_key: string;
  module_key: string;
  feature_name: string;
  sort_order: number;
}

export interface PositionFeaturePermRecord {
  perm_id: string;
  position_id: string;
  feature_key: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  can_export: boolean;
  default_scope: string;
}

export interface CrossDeptRuleRecord {
  rule_id: string;
  employee_id: string;
  target_key: string;
  target_departments: string[];
  permissions: string[];
  note: string;
}

export interface RbacBootstrapPayload {
  users: AppUserRecord[];
  modules: AppModuleRecord[];
  features: AppFeatureRecord[];
  permissions: PositionFeaturePermRecord[];
  crossRules: CrossDeptRuleRecord[];
  employees: { emp_id: string; full_name: string; dept_id: string; position_id: string; email: string; status: string }[];
  positions: { position_id: string; position_name: string; code: string }[];
  departments: { dept_id: string; dept_name: string }[];
}

export class AuthRbacApiService {
  static async fetchAll(): Promise<RbacBootstrapPayload> {
    const res = await fetch('/api/v1/rbac', { cache: 'no-store' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 401 && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('vieterp:session-expired'));
      }
      throw new Error(err.error || 'Không tải được dữ liệu Tài khoản & Phân quyền');
    }
    return res.json();
  }

  static async postAction(payload: Record<string, unknown>) {
    const res = await fetch('/api/v1/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 401 && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('vieterp:session-expired'));
      }
      throw new Error(err.error || 'Thao tác phân quyền thất bại');
    }
    return res.json();
  }
}
