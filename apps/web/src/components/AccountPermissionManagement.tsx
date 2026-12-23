'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FolderTree,
  Lock,
  Network,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AuthRbacApiService,
  type AppFeatureRecord,
  type AppModuleRecord,
  type AppUserRecord,
  type CrossDeptRuleRecord,
  type PositionFeaturePermRecord,
  type RbacBootstrapPayload,
} from '@/lib/authRbacApiService';

interface Props {
  onPermissionsUpdated?: () => void;
}

type TabKey = 'users' | 'archive' | 'matrix' | 'cross';

const SCOPE_LABELS: Record<string, string> = {
  own: 'Cá nhân',
  dept: 'Phòng / Xưởng',
  cross: 'Phòng / Xưởng + Chéo',
  all: 'Toàn công ty',
};

export default function AccountPermissionManagement({ onPermissionsUpdated }: Props) {
  const [data, setData] = useState<RbacBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('users');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Tab 1 User Modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    userId: '',
    email: '',
    password: '123456',
    employeeId: '',
    positionId: '',
    dataScope: 'dept' as 'own' | 'dept' | 'cross' | 'all',
    crossDepartments: [] as string[],
    status: 'active' as 'active' | 'locked' | 'archived',
  });

  // Tab 2 Matrix state
  const [selectedPositionId, setSelectedPositionId] = useState<string>('POS_GD');
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [showAddSubModal, setShowAddSubModal] = useState<string | null>(null);
  const [subForm, setSubForm] = useState({ featureKey: '', featureName: '' });

  // Tab 3 Cross Dept Modal
  const [showCrossModal, setShowCrossModal] = useState(false);
  const [crossForm, setCrossForm] = useState({
    employeeId: 'NV003',
    targetKey: '08_quan_ly_cham_diem',
    targetDepartments: ['Xưởng Sản xuất'],
    permissions: ['Xem', 'Đánh giá chéo'],
    note: '',
  });

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 2800);
  };

  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const payload = await AuthRbacApiService.fetchAll();
      setData(payload);
      if (payload.positions.length > 0 && !payload.positions.some((p) => p.position_id === selectedPositionId)) {
        setSelectedPositionId(payload.positions[0].position_id);
      }
      if (Object.keys(expandedModules).length === 0 && payload.modules.length > 0) {
        const init: Record<string, boolean> = {};
        payload.modules.forEach((m, idx) => {
          init[m.module_key] = idx < 2;
        });
        setExpandedModules(init);
      }
    } catch (e) {
      const msg = (e as Error).message;
      setLoadError(msg);
      notify('error', msg);
    } finally {
      setLoading(false);
    }
  }, [selectedPositionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const empMap = useMemo(() => {
    const m = new Map<string, { full_name: string; dept_id: string; position_id: string; email: string; status: string }>();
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

  const userByEmpMap = useMemo(() => {
    const m = new Map<string, AppUserRecord[]>();
    for (const u of data?.users ?? []) {
      if (!u.employee_id || u.status === 'archived') continue;
      const list = m.get(u.employee_id) ?? [];
      list.push(u);
      m.set(u.employee_id, list);
    }
    return m;
  }, [data?.users]);

  const archivedUsers = useMemo(
    () => (data?.users ?? []).filter((u) => u.status === 'archived'),
    [data?.users],
  );

  const diagnostics = useMemo(() => {
    const users = (data?.users ?? []).filter((u) => u.status !== 'archived');
    const employees = data?.employees ?? [];
    const unlinkedUsers = users.filter((u) => !u.employee_id || !empMap.has(u.employee_id));
    const duplicateEmpLinks = Array.from(userByEmpMap.entries())
      .filter(([, list]) => list.length > 1)
      .map(([empId, list]) => ({ empId, emails: list.map((u) => u.email) }));
    const positionMismatches = users.filter((u) => {
      const emp = empMap.get(u.employee_id);
      return Boolean(emp?.position_id && emp.position_id !== u.position_id);
    });
    const missingCrossDepts = users.filter(
      (u) => u.data_scope === 'cross' && (!u.cross_departments || u.cross_departments.length === 0),
    );
    const employeesWithoutAccount = employees.filter(
      (e) => e.status !== 'TERMINATED' && e.status !== 'RESIGNED' && !userByEmpMap.has(e.emp_id),
    );
    const issueCount =
      unlinkedUsers.length + duplicateEmpLinks.length + positionMismatches.length + missingCrossDepts.length;
    return {
      unlinkedUsers,
      duplicateEmpLinks,
      positionMismatches,
      missingCrossDepts,
      employeesWithoutAccount,
      issueCount,
    };
  }, [data?.users, data?.employees, empMap, userByEmpMap]);

  const filteredUsers = useMemo<AppUserRecord[]>(() => {
    const q = search.trim().toLowerCase();
    return (data?.users ?? []).filter((u) => {
      if (u.status === 'archived') return false;
      const emp = empMap.get(u.employee_id);
      const pos = posMap.get(u.position_id);
      return (
        !q ||
        `${u.user_id} ${u.email} ${u.employee_id} ${emp?.full_name ?? ''} ${pos?.position_name ?? ''}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [data?.users, search, empMap, posMap]);

  const filteredArchivedUsers = useMemo<AppUserRecord[]>(() => {
    const q = search.trim().toLowerCase();
    return archivedUsers.filter((u) => {
      const emp = empMap.get(u.employee_id);
      const pos = posMap.get(u.position_id);
      return (
        !q ||
        `${u.user_id} ${u.email} ${u.employee_id} ${emp?.full_name ?? ''} ${pos?.position_name ?? ''}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [archivedUsers, search, empMap, posMap]);

  const permLookup = useMemo(() => {
    const m = new Map<string, PositionFeaturePermRecord>();
    for (const p of data?.permissions ?? []) {
      if (p.position_id === selectedPositionId) {
        m.set(p.feature_key, p);
      }
    }
    return m;
  }, [data?.permissions, selectedPositionId]);

  const getPerm = (featureKey: string): PositionFeaturePermRecord => {
    return (
      permLookup.get(featureKey) ?? {
        perm_id: `P-${selectedPositionId}-${featureKey}`,
        position_id: selectedPositionId,
        feature_key: featureKey,
        can_view: true,
        can_create: false,
        can_edit: false,
        can_delete: false,
        can_approve: false,
        can_export: false,
        default_scope: 'Phòng / Xưởng',
      }
    );
  };

  const runAction = async (payload: Record<string, unknown>, msg: string) => {
    try {
      await AuthRbacApiService.postAction(payload);
      await loadData();
      onPermissionsUpdated?.();
      notify('success', msg);
    } catch (e) {
      notify('error', (e as Error).message);
    }
  };

  const toggleFeatureField = async (
    featureKey: string,
    field: 'can_view' | 'can_create' | 'can_edit' | 'can_delete' | 'can_approve' | 'can_export',
    val: boolean,
  ) => {
    const cur = getPerm(featureKey);
    const updated = { ...cur, [field]: val };
    await runAction(
      {
        action: 'UPSERT_POSITION_PERMISSIONS',
        items: [
          {
            positionId: selectedPositionId,
            featureKey,
            canView: updated.can_view,
            canCreate: updated.can_create,
            canEdit: updated.can_edit,
            canDelete: updated.can_delete,
            canApprove: updated.can_approve,
            canExport: updated.can_export,
            defaultScope: updated.default_scope,
          },
        ],
      },
      `Đã cập nhật quyền ${featureKey}`,
    );
  };

  const toggleParentModuleView = async (mod: AppModuleRecord, childFeatures: AppFeatureRecord[], targetVal: boolean) => {
    const items = childFeatures.map((f) => {
      const cur = getPerm(f.feature_key);
      return {
        positionId: selectedPositionId,
        featureKey: f.feature_key,
        canView: targetVal,
        canCreate: targetVal ? cur.can_create : false,
        canEdit: targetVal ? cur.can_edit : false,
        canDelete: targetVal ? cur.can_delete : false,
        canApprove: targetVal ? cur.can_approve : false,
        canExport: targetVal ? cur.can_export : false,
        defaultScope: cur.default_scope,
      };
    });
    await runAction(
      { action: 'UPSERT_POSITION_PERMISSIONS', items },
      `${targetVal ? 'Đã bật' : 'Đã tắt'} toàn bộ quyền xem phân hệ ${mod.module_name}`,
    );
  };

  const exportCsv = () => {
    let csv = '';
    if (activeTab === 'users') {
      csv = 'MaTK,Email,MaNV,HoTen,ViTri,PhamVi,TrangThai\n' +
        filteredUsers
          .map((u) => `${u.user_id},${u.email},${u.employee_id},"${empMap.get(u.employee_id)?.full_name ?? ''}","${posMap.get(u.position_id)?.position_name ?? ''}",${u.data_scope},${u.status}`)
          .join('\n');
    } else if (activeTab === 'matrix') {
      csv = 'ViTri,TinhNang,Xem,Tao,Sua,Xoa,Duyet,Xuat,PhamVi\n' +
        (data?.features ?? [])
          .map((f) => {
            const p = getPerm(f.feature_key);
            return `${selectedPositionId},"${f.feature_name}",${p.can_view},${p.can_create},${p.can_edit},${p.can_delete},${p.can_approve},${p.can_export},"${p.default_scope}"`;
          })
          .join('\n');
    } else {
      csv = 'MaQuyTac,MaNV,HoTen,MucTieu,PhongBanCheo,Quyen,GhiChu\n' +
        (data?.crossRules ?? [])
          .map((r) => `${r.rule_id},${r.employee_id},"${empMap.get(r.employee_id)?.full_name ?? ''}",${r.target_key},"${(r.target_departments || []).join('; ')}","${(r.permissions || []).join('; ')}","${r.note}"`)
          .join('\n');
    }
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `1_tai_khoan_phan_quyen_${activeTab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Đã xuất file CSV chuẩn UTF-8 BOM');
  };

  const copyJson = async () => {
    const payload =
      activeTab === 'users'
        ? filteredUsers
        : activeTab === 'matrix'
          ? (data?.features ?? []).map((f) => getPerm(f.feature_key))
          : data?.crossRules ?? [];
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    notify('success', 'Đã copy JSON (NocoBase) vào clipboard');
  };

  const stats = useMemo(() => {
    const totalUsers = data?.users.length ?? 0;
    const linkedUsers = (data?.users ?? []).filter((u) => Boolean(u.employee_id)).length;
    const totalModules = data?.modules.length ?? 0;
    const totalFeatures = data?.features.length ?? 0;
    const totalCross = data?.crossRules.length ?? 0;
    return { totalUsers, linkedUsers, totalModules, totalFeatures, totalCross };
  }, [data]);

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
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#1B1E6B', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={20} color="#454CF2" /> 1. Tài khoản &amp; Phân quyền Hệ thống (`ERP-ST RBAC`)
            </h2>
            <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
              Gắn tài khoản ↔ Nhân viên (`hr_employees`), Ma trận quyền theo Vị trí (`hr_positions`) &amp; Phân quyền liên phòng ban
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
              <Download size={14} /> Xuất CSV
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={14} /> Copy JSON
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '14px 20px' }}>
          <div style={{ background: '#F4F5F9', borderRadius: 12, padding: 12, border: '1px solid #E2E3FB' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Tổng tài khoản</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#1B1E6B' }}>{stats.totalUsers}</div>
          </div>
          <div style={{ background: '#E2E3FB', borderRadius: 12, padding: 12, border: '1px solid #c7d2fe' }}>
            <div style={{ fontSize: 12, color: '#1B1E6B' }}>Đã gắn nhân viên</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#454CF2' }}>{stats.linkedUsers} / {stats.totalUsers}</div>
          </div>
          <div style={{ background: '#f0fdf4', borderRadius: 12, padding: 12, border: '1px solid #bbf7d0' }}>
            <div style={{ fontSize: 12, color: '#166534' }}>Phân hệ &amp; Tính năng con</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#15803d' }}>{stats.totalModules} / {stats.totalFeatures}</div>
          </div>
          <div style={{ background: '#fefce8', borderRadius: 12, padding: 12, border: '1px solid #fef08a' }}>
            <div style={{ fontSize: 12, color: '#854d0e' }}>Quyền liên phòng ban</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#a16207' }}>{stats.totalCross}</div>
          </div>
        </div>

        {/* 4 Main Tabs */}
        <div style={{ padding: '0 20px', borderBottom: '1px solid #E2E3FB', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {[
            { key: 'users' as TabKey, label: 'Tài khoản & Gắn nhân viên', icon: Users },
            { key: 'archive' as TabKey, label: `Khu vực Lưu trữ (${archivedUsers.length})`, icon: Archive },
            { key: 'matrix' as TabKey, label: 'Ma trận Phân quyền (Theo Vị trí)', icon: FolderTree },
            { key: 'cross' as TabKey, label: 'Quyền Liên phòng ban & 360°', icon: Network },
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
          {loading && !data ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#64748B' }}>Đang tải dữ liệu phân quyền...</div>
          ) : loadError && !data ? (
            <div style={{ textAlign: 'center', padding: 36, background: '#fef2f2', borderRadius: 12, border: '1px solid #fecaca', color: '#991b1b' }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>{loadError}</div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => loadData()}>
                <RefreshCw size={14} /> Thử tải lại
              </button>
            </div>
          ) : (
            <>
              {/* TAB 1: USERS */}
              {activeTab === 'users' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748B' }} />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm email, mã NV, vị trí..."
                        style={{ padding: '7px 12px 7px 30px', background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 13, minWidth: 260 }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {diagnostics.positionMismatches.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            runAction(
                              { action: 'SYNC_USER_POSITIONS' },
                              'Đã đồng bộ Vị trí – Chức danh từ Hồ sơ Nhân viên!',
                            )
                          }
                        >
                          <RefreshCw size={14} /> Đồng bộ vị trí ({diagnostics.positionMismatches.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const firstAvailableEmp =
                            diagnostics.employeesWithoutAccount[0] ?? data?.employees[0];
                          setUserForm({
                            userId: '',
                            email: firstAvailableEmp?.email ?? '',
                            password: '123456',
                            employeeId: firstAvailableEmp?.emp_id ?? '',
                            positionId: firstAvailableEmp?.position_id ?? '',
                            dataScope: 'dept',
                            crossDepartments: [],
                            status: 'active',
                          });
                          setShowUserModal(true);
                        }}
                        style={{
                          background: '#454CF2',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 8,
                          padding: '8px 14px',
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <UserPlus size={15} /> Tạo &amp; Gắn tài khoản
                      </button>
                    </div>
                  </div>

                  {/* Diagnostics Banner: Liên kết Tài khoản <-> Mã số nhân viên & Quy tắc */}
                  <div
                    style={{
                      marginBottom: 14,
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: diagnostics.issueCount > 0 ? '1px solid #fcd34d' : '1px solid #bbf7d0',
                      background: diagnostics.issueCount > 0 ? '#fffbeb' : '#f0fdf4',
                      fontSize: 12.5,
                      color: diagnostics.issueCount > 0 ? '#92400e' : '#166534',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      {diagnostics.issueCount > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          <strong>Phát hiện {diagnostics.issueCount} vấn đề liên kết / quy tắc phân quyền:</strong>
                          {diagnostics.unlinkedUsers.length > 0 && (
                            <span>• {diagnostics.unlinkedUsers.length} tài khoản chưa gắn Mã số nhân viên hợp lệ ({diagnostics.unlinkedUsers.map((u) => u.email).join(', ')})</span>
                          )}
                          {diagnostics.duplicateEmpLinks.length > 0 && (
                            <span>• Nhân viên bị gắn trùng nhiều tài khoản: {diagnostics.duplicateEmpLinks.map((d) => `${d.empId} (${d.emails.join(', ')})`).join('; ')}</span>
                          )}
                          {diagnostics.positionMismatches.length > 0 && (
                            <span>• {diagnostics.positionMismatches.length} tài khoản có Vị trí RBAC lệch với Hồ sơ nhân sự ({diagnostics.positionMismatches.map((u) => u.employee_id).join(', ')})</span>
                          )}
                          {diagnostics.missingCrossDepts.length > 0 && (
                            <span>• {diagnostics.missingCrossDepts.length} tài khoản có Phạm vi Liên phòng ban nhưng chưa chọn phòng ban chéo</span>
                          )}
                        </div>
                      ) : (
                        <span>
                          <strong>✓ Liên kết &amp; Quy tắc hợp lệ:</strong> Tất cả tài khoản đăng nhập (Email hoặc Mã NV) đều đã liên kết 1-1 với Mã số nhân viên (`hr_employees`) và đồng bộ Vị trí.
                        </span>
                      )}
                    </div>
                    {diagnostics.employeesWithoutAccount.length > 0 && (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          background: '#EEF2FF',
                          color: '#3730A3',
                          padding: '3px 9px',
                          borderRadius: 999,
                          border: '1px solid #C7D2FE',
                        }}
                      >
                        Còn {diagnostics.employeesWithoutAccount.length} NV chưa có tài khoản đăng nhập
                      </span>
                    )}
                  </div>

                  <div className="table-wrap">
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Mã TK</th>
                          <th>Đăng nhập (Email / Mã NV)</th>
                          <th>Nhân viên gắn kết</th>
                          <th>Vị trí – Chức danh</th>
                          <th>Phạm vi dữ liệu</th>
                          <th>Trạng thái</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((u) => {
                          const emp = empMap.get(u.employee_id);
                          const pos = posMap.get(u.position_id);
                          const deptName = emp ? deptMap.get(emp.dept_id) ?? emp.dept_id : '';
                          const isUnlinked = !u.employee_id || !emp;
                          const isPosMismatch = Boolean(emp?.position_id && emp.position_id !== u.position_id);
                          const isDupEmp = Boolean(u.employee_id && (userByEmpMap.get(u.employee_id)?.length ?? 0) > 1);
                          return (
                            <tr key={u.user_id}>
                              <td className="mono">{u.user_id}</td>
                              <td>
                                <div className="mono" style={{ fontWeight: 600 }}>{u.email}</div>
                                {u.employee_id && (
                                  <div style={{ fontSize: 11, color: '#64748B' }}>
                                    Hoặc nhập mã: <span className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{u.employee_id}</span>
                                  </div>
                                )}
                              </td>
                              <td>
                                {isUnlinked ? (
                                  <span className="badge badge-danger">Chưa gắn Mã NV hợp lệ ({u.employee_id || 'Trống'})</span>
                                ) : (
                                  <>
                                    <div>
                                      <span className="mono" style={{ fontWeight: 700, color: '#1B1E6B', background: '#EEF2FF', padding: '1px 6px', borderRadius: 4, marginRight: 6 }}>
                                        {u.employee_id}
                                      </span>
                                      <span style={{ fontWeight: 600 }}>{emp.full_name}</span>
                                    </div>
                                    <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                                      {deptName}
                                      {isDupEmp && <span style={{ color: '#dc2626', fontWeight: 700, marginLeft: 6 }}>• Trùng liên kết!</span>}
                                    </div>
                                  </>
                                )}
                              </td>
                              <td>
                                <span className="badge badge-info">{pos?.code ?? u.position_id}</span>{' '}
                                <span style={{ fontSize: 12.5 }}>{pos?.position_name ?? u.position_id}</span>
                                {isPosMismatch && (
                                  <div style={{ fontSize: 11, color: '#b45309', fontWeight: 600, marginTop: 2 }}>
                                    Lệch hồ sơ NV ({posMap.get(emp!.position_id)?.position_name ?? emp!.position_id})
                                  </div>
                                )}
                              </td>
                              <td>
                                <span className="badge badge-info">{SCOPE_LABELS[u.data_scope] ?? u.data_scope}</span>
                                {(u.cross_departments || []).length > 0 && (
                                  <div style={{ fontSize: 11, color: '#454CF2', marginTop: 2 }}>
                                    + {(u.cross_departments || []).join(', ')}
                                  </div>
                                )}
                                {u.data_scope === 'cross' && (u.cross_departments || []).length === 0 && (
                                  <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>
                                    Chưa chọn phòng ban chéo
                                  </div>
                                )}
                              </td>
                              <td>
                                <span className={`badge ${u.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                                  {u.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                      setUserForm({
                                        userId: u.user_id,
                                        email: u.email,
                                        password: '',
                                        employeeId: u.employee_id,
                                        positionId: u.position_id,
                                        dataScope: u.data_scope,
                                        crossDepartments: u.cross_departments ?? [],
                                        status: u.status,
                                      });
                                      setShowUserModal(true);
                                    }}
                                  >
                                    <Pencil size={12} /> Sửa
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() =>
                                      runAction(
                                        { action: 'TOGGLE_USER_STATUS', userId: u.user_id, status: u.status === 'active' ? 'locked' : 'active' },
                                        u.status === 'active' ? `Đã khóa ${u.email}` : `Đã mở khóa ${u.email}`,
                                      )
                                    }
                                  >
                                    {u.status === 'active' ? <><Lock size={12} /> Khóa</> : <><Unlock size={12} /> Mở khóa</>}
                                  </button>
                                  {u.user_id !== 'USR-01' && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      style={{ color: '#b45309' }}
                                      onClick={() => {
                                        if (
                                          window.confirm(
                                            `Chuyển tài khoản ${u.email} (${u.user_id}) vào Khu vực Lưu trữ?\nTài khoản sẽ mất hiệu lực và bị chặn đăng nhập cho tới khi được khôi phục.`,
                                          )
                                        ) {
                                          runAction(
                                            { action: 'ARCHIVE_APP_USER', userId: u.user_id },
                                            `Đã chuyển ${u.email} vào Khu vực Lưu trữ`,
                                          );
                                        }
                                      }}
                                      title="Chuyển vào Khu vực Lưu trữ (vô hiệu hóa đăng nhập)"
                                    >
                                      <Archive size={12} /> Lưu trữ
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
                </div>
              )}

              {/* TAB: ARCHIVE (KHU VỰC LƯU TRỮ) */}
              {activeTab === 'archive' && (
                <div>
                  <div
                    style={{
                      marginBottom: 14,
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1px solid #fed7aa',
                      background: '#fff7ed',
                      color: '#9a3412',
                      fontSize: 12.5,
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <strong>Khu vực Lưu trữ Tài khoản:</strong> Tất cả tài khoản trong khu vực này đã{' '}
                      <strong>mất hiệu lực và bị chặn đăng nhập</strong>. Chỉ tại đây mới có quyền{' '}
                      <strong>Xóa vĩnh viễn</strong> hoặc <strong>Khôi phục</strong> lại tài khoản.
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748B' }} />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm tài khoản đã lưu trữ..."
                        style={{ padding: '7px 12px 7px 30px', background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 13, minWidth: 260 }}
                      />
                    </div>
                  </div>

                  <div className="table-wrap">
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Mã TK</th>
                          <th>Email / Mã NV</th>
                          <th>Nhân viên gắn kết</th>
                          <th>Vị trí – Chức danh</th>
                          <th>Trạng thái</th>
                          <th>Thao tác (Khôi phục / Xóa)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredArchivedUsers.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#64748B' }}>
                              Khu vực Lưu trữ đang trống.
                            </td>
                          </tr>
                        ) : (
                          filteredArchivedUsers.map((u) => {
                            const emp = empMap.get(u.employee_id);
                            const pos = posMap.get(u.position_id);
                            const deptName = emp ? deptMap.get(emp.dept_id) ?? emp.dept_id : '';
                            return (
                              <tr key={u.user_id} style={{ background: '#fafafa' }}>
                                <td className="mono">{u.user_id}</td>
                                <td className="mono" style={{ color: '#64748B' }}>{u.email}</td>
                                <td>
                                  <div>
                                    <span className="mono" style={{ fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '1px 6px', borderRadius: 4, marginRight: 6 }}>
                                      {u.employee_id || '—'}
                                    </span>
                                    <span style={{ fontWeight: 600 }}>{emp?.full_name ?? u.employee_id ?? '—'}</span>
                                  </div>
                                  {deptName && <div style={{ fontSize: 11, color: '#64748B' }}>{deptName}</div>}
                                </td>
                                <td>
                                  <span className="badge badge-info">{pos?.code ?? u.position_id}</span>{' '}
                                  <span style={{ fontSize: 12.5 }}>{pos?.position_name ?? u.position_id}</span>
                                </td>
                                <td>
                                  <span className="badge badge-danger">Đã lưu trữ • Chặn đăng nhập</span>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      style={{ color: '#15803d' }}
                                      onClick={() =>
                                        runAction(
                                          { action: 'RESTORE_APP_USER', userId: u.user_id },
                                          `Đã khôi phục tài khoản ${u.email}`,
                                        )
                                      }
                                    >
                                      <RotateCcw size={12} /> Khôi phục
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      style={{ color: '#dc2626', borderColor: '#fecaca', background: '#fef2f2' }}
                                      onClick={() => {
                                        if (
                                          window.confirm(
                                            `XÓA VĨNH VIỄN tài khoản ${u.email} (${u.user_id})?\nThao tác này không thể hoàn tác!`,
                                          )
                                        ) {
                                          runAction(
                                            { action: 'DELETE_APP_USER', userId: u.user_id },
                                            `Đã xóa vĩnh viễn tài khoản ${u.email}`,
                                          );
                                        }
                                      }}
                                    >
                                      <Trash2 size={12} /> Xóa vĩnh viễn
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2: MATRIX ACCORDION BY POSITION */}
              {activeTab === 'matrix' && (
                <div>
                  {/* Position Chips directly from hr_positions */}
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#1B1E6B', marginBottom: 8 }}>
                      Chọn Vị trí – Chức danh (`sys_positions` / `hr_positions`):
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(data?.positions ?? []).map((p) => {
                        const active = selectedPositionId === p.position_id;
                        return (
                          <button
                            key={p.position_id}
                            type="button"
                            onClick={() => setSelectedPositionId(p.position_id)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: 999,
                              border: `1px solid ${active ? '#454CF2' : '#CBD5E1'}`,
                              background: active ? '#454CF2' : '#F4F5F9',
                              color: active ? '#ffffff' : '#334155',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {p.code || p.position_id} · {p.position_name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Toolbar: Scan Modules + Expand/Collapse */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          const next: Record<string, boolean> = {};
                          (data?.modules ?? []).forEach((m) => (next[m.module_key] = true));
                          setExpandedModules(next);
                        }}
                      >
                        Mở tất cả
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setExpandedModules({})}
                      >
                        Thu gọn
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => runAction({ action: 'SCAN_MODULES_AUTO' }, 'Đã quét & đồng bộ phân hệ + tính năng con tự động!')}
                      style={{
                        background: '#454CF2',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 8,
                        padding: '7px 14px',
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <RefreshCw size={14} /> Quét phân hệ mới (Tự động)
                    </button>
                  </div>

                  {/* Accordion Tree Table */}
                  <div className="table-wrap">
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th style={{ minWidth: 260 }}>Phân hệ / Tính năng con</th>
                          <th style={{ textAlign: 'center' }}>Xem</th>
                          <th style={{ textAlign: 'center' }}>Tạo</th>
                          <th style={{ textAlign: 'center' }}>Sửa</th>
                          <th style={{ textAlign: 'center' }}>Xóa</th>
                          <th style={{ textAlign: 'center' }}>Duyệt</th>
                          <th style={{ textAlign: 'center' }}>Xuất</th>
                          <th>Phạm vi mặc định</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(data?.modules ?? []).map((mod) => {
                          const children = (data?.features ?? []).filter((f) => f.module_key === mod.module_key);
                          const isOpen = Boolean(expandedModules[mod.module_key]);
                          const viewCount = children.filter((f) => getPerm(f.feature_key).can_view).length;
                          const allChecked = children.length > 0 && viewCount === children.length;
                          const someChecked = viewCount > 0 && viewCount < children.length;

                          return (
                            <React.Fragment key={mod.module_key}>
                              <tr style={{ background: '#F4F5F9' }}>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                    <button
                                      type="button"
                                      onClick={() => setExpandedModules((prev) => ({ ...prev, [mod.module_key]: !prev[mod.module_key] }))}
                                      style={{ background: 'none', border: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, color: '#1B1E6B', cursor: 'pointer', padding: 0 }}
                                    >
                                      {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                      {mod.module_name}
                                      <span className="badge badge-info">{children.length}</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => {
                                        setSubForm({ featureKey: `${mod.module_key}_`, featureName: '' });
                                        setShowAddSubModal(mod.module_key);
                                      }}
                                    >
                                      <Plus size={12} /> Mục con
                                    </button>
                                  </div>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <input
                                    type="checkbox"
                                    checked={allChecked}
                                    ref={(el) => {
                                      if (el) el.indeterminate = someChecked;
                                    }}
                                    onChange={(e) => toggleParentModuleView(mod, children, e.target.checked)}
                                    style={{ width: 16, height: 16, accentColor: '#454CF2', cursor: 'pointer' }}
                                  />
                                </td>
                                <td colSpan={6} style={{ fontSize: 12, color: '#64748B' }}>
                                  {viewCount}/{children.length} mục con được phép xem
                                </td>
                              </tr>

                              {isOpen &&
                                children.map((feat) => {
                                  const p = getPerm(feat.feature_key);
                                  return (
                                    <tr key={feat.feature_key}>
                                      <td style={{ paddingLeft: 32 }}>
                                        <span style={{ fontWeight: 600 }}>{feat.feature_name}</span>
                                        <span className="mono" style={{ fontSize: 11, color: '#94A3B8', marginLeft: 8 }}>{feat.feature_key}</span>
                                      </td>
                                      {(['can_view', 'can_create', 'can_edit', 'can_delete', 'can_approve', 'can_export'] as const).map((field) => (
                                        <td key={field} style={{ textAlign: 'center' }}>
                                          <input
                                            type="checkbox"
                                            checked={Boolean(p[field])}
                                            onChange={(e) => toggleFeatureField(feat.feature_key, field, e.target.checked)}
                                            style={{ width: 15, height: 15, accentColor: '#454CF2', cursor: 'pointer' }}
                                          />
                                        </td>
                                      ))}
                                      <td>
                                        <span className="badge badge-info">{p.default_scope}</span>
                                      </td>
                                    </tr>
                                  );
                                })}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: CROSS DEPARTMENT RULES */}
              {activeTab === 'cross' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div style={{ fontSize: 13, color: '#475569' }}>
                      Cấp quyền ngoại lệ cho cá nhân xem/duyệt/đánh giá chéo các phòng ban hoặc xưởng khác.
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCrossModal(true)}
                      style={{
                        background: '#454CF2',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 8,
                        padding: '8px 14px',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Plus size={14} /> Thêm quyền liên phòng ban
                    </button>
                  </div>

                  <div className="table-wrap">
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Mã quy tắc</th>
                          <th>Nhân viên</th>
                          <th>Phân hệ / Tính năng áp dụng</th>
                          <th>Phòng ban / Xưởng được cấp chéo</th>
                          <th>Quyền hạn</th>
                          <th>Ghi chú</th>
                          <th>Xóa</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(data?.crossRules ?? []).map((r: CrossDeptRuleRecord) => (
                          <tr key={r.rule_id}>
                            <td className="mono">{r.rule_id}</td>
                            <td style={{ fontWeight: 600 }}>{empMap.get(r.employee_id)?.full_name ?? r.employee_id}</td>
                            <td><span className="badge badge-info">{r.target_key}</span></td>
                            <td>{(r.target_departments || []).join(', ')}</td>
                            <td>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {(r.permissions || []).map((perm) => (
                                  <span key={perm} className="badge badge-success">{perm}</span>
                                ))}
                              </div>
                            </td>
                            <td style={{ fontSize: 12 }}>{r.note}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => runAction({ action: 'DELETE_CROSS_RULE', ruleId: r.rule_id }, `Đã xóa quy tắc ${r.rule_id}`)}
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal: Create/Edit User */}
      {showUserModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <form
            style={{ width: 520, maxWidth: '95%', maxHeight: '92vh', overflowY: 'auto', background: '#fff', borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              const isEdit = Boolean(userForm.userId);
              try {
                await AuthRbacApiService.postAction({
                  action: isEdit ? 'UPDATE_APP_USER' : 'CREATE_APP_USER',
                  ...userForm,
                });
                await loadData();
                onPermissionsUpdated?.();
                notify('success', isEdit ? `Đã cập nhật tài khoản ${userForm.email}` : `Đã tạo tài khoản ${userForm.email}`);
                setShowUserModal(false);
              } catch (err) {
                notify('error', (err as Error).message);
              }
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1B1E6B' }}>
                {userForm.userId ? `Chỉnh sửa tài khoản (${userForm.userId})` : 'Tạo & Gắn tài khoản Nhân viên'}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowUserModal(false)}><X size={14} /></button>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                Liên kết Mã số nhân viên * (1 Nhân viên ↔ 1 Tài khoản)
              </label>
              <select
                required
                value={userForm.employeeId}
                onChange={(e) => {
                  const emp = empMap.get(e.target.value);
                  setUserForm({
                    ...userForm,
                    employeeId: e.target.value,
                    positionId: emp?.position_id ?? userForm.positionId,
                    email: emp?.email || userForm.email,
                  });
                }}
                style={{ width: '100%', padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }}
              >
                <option value="">-- Chọn nhân viên để gắn kết --</option>
                {(data?.employees ?? []).map((emp) => {
                  const linkedUsers = userByEmpMap.get(emp.emp_id) ?? [];
                  const linkedOther = linkedUsers.find((lu) => lu.user_id !== userForm.userId);
                  const dName = deptMap.get(emp.dept_id) ?? emp.dept_id;
                  return (
                    <option key={emp.emp_id} value={emp.emp_id} disabled={Boolean(linkedOther)}>
                      {emp.emp_id} — {emp.full_name} ({dName}){linkedOther ? ` [Đã gắn: ${linkedOther.email}]` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                Email đăng nhập * (có thể đăng nhập bằng Email hoặc Mã NV)
              </label>
              <input
                required
                type="email"
                placeholder="Email công ty"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                style={{ width: '100%', padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                Mật khẩu
              </label>
              <input
                type="password"
                placeholder={userForm.userId ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu (mặc định 123456)'}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                style={{ width: '100%', padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                Vị trí – Chức danh phân quyền (mặc định kế thừa từ Hồ sơ NV)
              </label>
              <select
                value={userForm.positionId}
                onChange={(e) => setUserForm({ ...userForm, positionId: e.target.value })}
                style={{ width: '100%', padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }}
              >
                {(data?.positions ?? []).map((p) => (
                  <option key={p.position_id} value={p.position_id}>
                    {p.code || p.position_id} — {p.position_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                Phạm vi dữ liệu
              </label>
              <select
                value={userForm.dataScope}
                onChange={(e) => setUserForm({ ...userForm, dataScope: e.target.value as 'own' | 'dept' | 'cross' | 'all' })}
                style={{ width: '100%', padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }}
              >
                <option value="own">Cá nhân</option>
                <option value="dept">Phòng / Xưởng trực thuộc</option>
                <option value="cross">Phòng / Xưởng + Liên phòng ban</option>
                <option value="all">Toàn công ty</option>
              </select>
            </div>
            {userForm.dataScope === 'cross' && (
              <div style={{ background: '#F8FAFC', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1B1E6B', marginBottom: 6 }}>
                  Chọn Phòng ban / Xưởng được phép truy cập chéo:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, maxHeight: 140, overflowY: 'auto' }}>
                  {(data?.departments ?? []).map((d) => {
                    const checked = userForm.crossDepartments.includes(d.dept_name);
                    return (
                      <label key={d.dept_id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setUserForm((prev) => ({
                              ...prev,
                              crossDepartments: checked
                                ? prev.crossDepartments.filter((name) => name !== d.dept_name)
                                : [...prev.crossDepartments, d.dept_name],
                            }))
                          }
                        />
                        <span>{d.dept_name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowUserModal(false)}>Hủy</button>
              <button type="submit" style={{ background: '#454CF2', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>
                {userForm.userId ? 'Cập nhật tài khoản' : 'Lưu tài khoản'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: + Mục con */}
      {showAddSubModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <form
            style={{ width: 400, maxWidth: '95%', background: '#fff', borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction({ action: 'ADD_FEATURE_SUB', moduleKey: showAddSubModal, ...subForm }, `Đã thêm mục con ${subForm.featureName}`);
              setShowAddSubModal(null);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1B1E6B' }}>Thêm Mục con (Phân hệ {showAddSubModal})</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddSubModal(null)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã key (VD: 01_bao_cao)" value={subForm.featureKey} onChange={(e) => setSubForm({ ...subForm, featureKey: e.target.value })} style={{ padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }} />
            <input required placeholder="Tên tính năng hiển thị" value={subForm.featureName} onChange={(e) => setSubForm({ ...subForm, featureName: e.target.value })} style={{ padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddSubModal(null)}>Hủy</button>
              <button type="submit" style={{ background: '#454CF2', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>Thêm mục con</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Cross Department Rule */}
      {showCrossModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <form
            style={{ width: 520, maxWidth: '95%', maxHeight: '92vh', overflowY: 'auto', background: '#fff', borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await AuthRbacApiService.postAction({ action: 'CREATE_CROSS_RULE', ...crossForm });
                await loadData();
                onPermissionsUpdated?.();
                notify('success', 'Đã thêm quyền liên phòng ban');
                setShowCrossModal(false);
              } catch (err) {
                notify('error', (err as Error).message);
              }
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1B1E6B' }}>Thêm Quyền Liên phòng ban</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCrossModal(false)}><X size={14} /></button>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Nhân viên *</label>
              <select value={crossForm.employeeId} onChange={(e) => setCrossForm({ ...crossForm, employeeId: e.target.value })} style={{ width: '100%', padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }}>
                {(data?.employees ?? []).map((emp) => (
                  <option key={emp.emp_id} value={emp.emp_id}>{emp.emp_id} — {emp.full_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Tính năng áp dụng *</label>
              <select value={crossForm.targetKey} onChange={(e) => setCrossForm({ ...crossForm, targetKey: e.target.value })} style={{ width: '100%', padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }}>
                {(data?.features ?? []).map((f) => (
                  <option key={f.feature_key} value={f.feature_key}>{f.feature_name}</option>
                ))}
              </select>
            </div>
            <div style={{ background: '#F8FAFC', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1B1E6B', marginBottom: 6 }}>
                Phòng ban / Xưởng được cấp chéo * ({crossForm.targetDepartments.length} đã chọn)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, maxHeight: 130, overflowY: 'auto' }}>
                {(data?.departments ?? []).map((d) => {
                  const checked = crossForm.targetDepartments.includes(d.dept_name);
                  return (
                    <label key={d.dept_id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCrossForm((prev) => ({
                            ...prev,
                            targetDepartments: checked
                              ? prev.targetDepartments.filter((name) => name !== d.dept_name)
                              : [...prev.targetDepartments, d.dept_name],
                          }))
                        }
                      />
                      <span>{d.dept_name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div style={{ background: '#F8FAFC', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1B1E6B', marginBottom: 6 }}>Quyền hạn được cấp *</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {['Xem', 'Tạo', 'Sửa', 'Duyệt', 'Đánh giá chéo', 'Xuất'].map((perm) => {
                  const checked = crossForm.permissions.includes(perm);
                  return (
                    <label key={perm} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCrossForm((prev) => ({
                            ...prev,
                            permissions: checked
                              ? prev.permissions.filter((p) => p !== perm)
                              : [...prev.permissions, perm],
                          }))
                        }
                      />
                      <span>{perm}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <input required placeholder="Ghi chú lý do cấp quyền chéo" value={crossForm.note} onChange={(e) => setCrossForm({ ...crossForm, note: e.target.value })} style={{ padding: 8, background: '#F4F5F9', border: '1px solid #cbd5e1', borderRadius: 8 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowCrossModal(false)}>Hủy</button>
              <button type="submit" style={{ background: '#454CF2', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>Lưu quy tắc</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
