'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  LayoutGrid,
  MapPin,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import {
  DEPT_COLOR_SWATCHES,
  departmentApiService,
  type DepartmentComputed,
  type DeptCostType,
  type DeptLocation,
  type DeptStatus,
} from '@/lib/departmentApiService';
import { orgApiService, type SuiteActionFn } from '@/lib/orgApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

interface TreeRow {
  dept: DepartmentComputed;
  depth: number;
  hasChildren: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function DepartmentsMasterModule({ specData, onSuiteAction }: Props) {
  const departments = useMemo(() => departmentApiService.list(specData), [specData]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  // Filters & View State
  const [viewMode, setViewMode] = useState<'grid' | 'tree'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [costFilter, setCostFilter] = useState<'all' | DeptCostType>('all');
  const [locationFilter, setLocationFilter] = useState<'all' | DeptLocation>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | 'all'>('active');
  const [onlyUnderstaffed, setOnlyUnderstaffed] = useState(false);

  // Tree Table Collapse State
  const [collapsedTreeIds, setCollapsedTreeIds] = useState<Set<string>>(() => new Set());

  // Drawer & Modals
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    deptId?: string;
    code: string;
    name: string;
    parentId: string;
    managerEmpId: string;
    costType: DeptCostType;
    location: DeptLocation;
    headcountTarget: number;
    color: string;
    status: DeptStatus;
    mission: string;
  } | null>(null);

  const [vacantModal, setVacantModal] = useState<{
    deptId: string;
    deptName: string;
    titleName: string;
    positionId: string;
    approval: string;
  } | null>(null);

  const [deleteModal, setDeleteModal] = useState<{
    dept: DepartmentComputed;
    blockedReason: string | null;
  } | null>(null);

  // Toast
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Children map
  const childrenByParent = useMemo(() => {
    const map = new Map<string, DepartmentComputed[]>();
    for (const d of departments) {
      if (d.parent_id && deptMap.has(d.parent_id)) {
        const list = map.get(d.parent_id) ?? [];
        list.push(d);
        map.set(d.parent_id, list);
      }
    }
    return map;
  }, [departments, deptMap]);

  // Descendants helper (for cycle prevention in parent_id dropdown)
  const getDescendantIds = useCallback(
    (rootId: string): Set<string> => {
      const set = new Set<string>([rootId]);
      const stack = [...(childrenByParent.get(rootId) ?? [])];
      while (stack.length > 0) {
        const cur = stack.pop()!;
        if (!set.has(cur.id)) {
          set.add(cur.id);
          stack.push(...(childrenByParent.get(cur.id) ?? []));
        }
      }
      return set;
    },
    [childrenByParent],
  );

  // KPI Metrics (computed over active departments)
  const kpi = useMemo(() => {
    const activeDepts = departments.filter((d) => d.status === 'active');
    // Phân tách Khối/Phòng (level 0 or 1, i.e., parent_id == null or parent_id == root) vs Tổ chuyên môn (level >= 2)
    const rootIds = new Set(activeDepts.filter((d) => !d.parent_id).map((d) => d.id));
    const teamCount = activeDepts.filter((d) => d.parent_id && !rootIds.has(d.parent_id)).length;
    const divisionCount = activeDepts.length - teamCount;

    const totalActual = activeDepts.reduce((s, d) => s + d.actual, 0);
    const totalTarget = activeDepts.reduce((s, d) => s + d.headcount_target, 0);
    const fillPct = totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0;

    const understaffedDepts = activeDepts.filter((d) => d.gap > 0);
    const totalMissing = understaffedDepts.reduce((s, d) => s + d.gap, 0);

    const directActual = activeDepts.filter((d) => d.cost_type === 'direct').reduce((s, d) => s + d.actual, 0);
    const indirectActual = activeDepts.filter((d) => d.cost_type === 'indirect').reduce((s, d) => s + d.actual, 0);
    const directPct = totalActual > 0 ? Math.round((directActual / totalActual) * 100) : 0;
    const indirectPct = totalActual > 0 ? 100 - directPct : 0;

    return {
      activeCount: activeDepts.length,
      divisionCount,
      teamCount,
      totalActual,
      totalTarget,
      fillPct,
      understaffedCount: understaffedDepts.length,
      totalMissing,
      directActual,
      indirectActual,
      directPct,
      indirectPct,
    };
  }, [departments]);

  // Filtered list
  const filteredDepts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return departments.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (costFilter !== 'all' && d.cost_type !== costFilter) return false;
      if (locationFilter !== 'all' && d.location !== locationFilter) return false;
      if (onlyUnderstaffed && d.gap <= 0) return false;
      if (q) {
        const hit =
          d.code.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.head.toLowerCase().includes(q) ||
          d.location.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [departments, statusFilter, costFilter, locationFilter, onlyUnderstaffed, searchQuery]);

  // Tree rows for Tree Table view
  const treeRows = useMemo(() => {
    const filteredSet = new Set(filteredDepts.map((d) => d.id));
    const hasFilter =
      searchQuery.trim().length > 0 ||
      costFilter !== 'all' ||
      locationFilter !== 'all' ||
      onlyUnderstaffed ||
      statusFilter !== 'active';

    // If filtered, show matching rows flatly or preserve hierarchy for matching roots
    if (hasFilter && (searchQuery.trim() || onlyUnderstaffed || costFilter !== 'all' || locationFilter !== 'all')) {
      return filteredDepts.map((d) => ({
        dept: d,
        depth: d.parent_id ? (deptMap.get(d.parent_id)?.parent_id ? 2 : 1) : 0,
        hasChildren: (childrenByParent.get(d.id)?.length ?? 0) > 0,
      }));
    }

    const rows: TreeRow[] = [];
    const roots = departments.filter((d) => (!d.parent_id || !deptMap.has(d.parent_id)) && filteredSet.has(d.id));
    const walk = (d: DepartmentComputed, depth: number, visited = new Set<string>()) => {
      if (visited.has(d.id)) return;
      visited.add(d.id);
      const kids = (childrenByParent.get(d.id) ?? []).filter((k) => filteredSet.has(k.id));
      rows.push({ dept: d, depth, hasChildren: kids.length > 0 });
      if (!collapsedTreeIds.has(d.id)) {
        for (const k of kids) {
          walk(k, depth + 1, visited);
        }
      }
    };
    for (const r of roots) walk(r, 0);
    return rows;
  }, [
    departments,
    filteredDepts,
    deptMap,
    childrenByParent,
    collapsedTreeIds,
    searchQuery,
    costFilter,
    locationFilter,
    onlyUnderstaffed,
    statusFilter,
  ]);

  const getAutoDeptCode = (parentId?: string) => {
    const parentObj = parentId ? deptMap.get(parentId) : undefined;
    const prefix = (parentObj?.code || 'BP').trim().toUpperCase();
    const usedCodes = new Set(departments.map((d) => d.code.toUpperCase()));
    let seq = parentObj
      ? (childrenByParent.get(parentObj.id)?.length || 0) + 1
      : departments.length + 1;
    let candidate = `${prefix}-${String(seq).padStart(2, '0')}`;
    while (usedCodes.has(candidate)) {
      seq += 1;
      candidate = `${prefix}-${String(seq).padStart(2, '0')}`;
    }
    return candidate;
  };

  // Open Create Modal (optionally prefilled from parent)
  const openCreateModal = (parent?: DepartmentComputed) => {
    const defaultParentId = parent?.id ?? '';
    setEditModal({
      mode: 'create',
      code: getAutoDeptCode(defaultParentId),
      name: '',
      parentId: defaultParentId,
      managerEmpId: parent?.head_employee_id || '',
      costType: parent?.cost_type ?? 'direct',
      location: parent?.location ?? 'Văn phòng',
      headcountTarget: 4,
      color: parent?.color ?? '#4f46e5',
      status: 'active',
      mission: '',
    });
  };

  const openEditModal = (d: DepartmentComputed) => {
    setEditModal({
      mode: 'edit',
      deptId: d.id,
      code: d.code,
      name: d.name,
      parentId: d.parent_id ?? '',
      managerEmpId: d.head_employee_id,
      costType: d.cost_type,
      location: d.location,
      headcountTarget: d.headcount_target,
      color: d.color,
      status: d.status,
      mission: d.mission,
    });
  };

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      if (editModal.mode === 'create') {
        await departmentApiService.create(
          {
            code: editModal.code,
            deptName: editModal.name,
            parentId: editModal.parentId || null,
            managerEmpId: editModal.managerEmpId,
            costType: editModal.costType,
            location: editModal.location,
            headcountTarget: editModal.headcountTarget,
            color: editModal.color,
            status: editModal.status,
            mission: editModal.mission,
          },
          onSuiteAction,
        );
        showToast(`Đã tạo bộ phận "${editModal.name}" (${editModal.code.toUpperCase()}).`, 'success');
      } else if (editModal.deptId) {
        await departmentApiService.update(
          editModal.deptId,
          {
            code: editModal.code,
            deptName: editModal.name,
            parentId: editModal.parentId || null,
            managerEmpId: editModal.managerEmpId,
            costType: editModal.costType,
            location: editModal.location,
            headcountTarget: editModal.headcountTarget,
            color: editModal.color,
            status: editModal.status,
            mission: editModal.mission,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật "${editModal.name}" (đồng bộ màu & thông tin).`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (d: DepartmentComputed) => {
    const nextStatus: DeptStatus = d.status === 'active' ? 'inactive' : 'active';
    setBusy(true);
    try {
      await departmentApiService.update(
        d.id,
        { status: nextStatus },
        onSuiteAction,
        `Đã chuyển "${d.name}" sang ${nextStatus === 'active' ? 'Đang hoạt động' : 'Tạm ngưng'}.`,
      );
      showToast(
        nextStatus === 'active' ? `Đã kích hoạt lại "${d.name}".` : `Đã tạm ngưng "${d.name}".`,
        'info',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateVacant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacantModal) return;
    setBusy(true);
    try {
      const dept = deptMap.get(vacantModal.deptId);
      await orgApiService.create(
        {
          name: vacantModal.titleName,
          managerId: dept?.head_employee_id || '',
          deptId: vacantModal.deptId,
          positionId: vacantModal.positionId,
          status: 'VACANT',
          phone: '',
          email: '',
          approval: vacantModal.approval || 'Vị trí đang tuyển bổ sung định biên',
          projects: [],
        },
        onSuiteAction,
      );
      showToast(`Đã tạo vị trí tuyển "${vacantModal.titleName}" (đồng bộ sang Sơ đồ tổ chức).`, 'success');
      setVacantModal(null);
    } finally {
      setBusy(false);
    }
  };

  const openDeleteCheck = (d: DepartmentComputed) => {
    const totalMembers = d.actual + d.vacant;
    if (totalMembers > 0 || d.childrenCount > 0) {
      setDeleteModal({
        dept: d,
        blockedReason: `Bộ phận "${d.name}" hiện đang có ${totalMembers} nhân sự/vị trí và ${d.childrenCount} tổ con trực thuộc. Để bảo toàn lịch sử dữ liệu, hệ thống không cho phép xóa cứng — vui lòng chuyển nhân sự/tổ con sang bộ phận khác hoặc chọn "Tạm ngưng".`,
      });
    } else {
      setDeleteModal({ dept: d, blockedReason: null });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal || deleteModal.blockedReason) return;
    setBusy(true);
    try {
      await departmentApiService.destroy(deleteModal.dept.id, deleteModal.dept.name, onSuiteAction);
      if (selectedDeptId === deleteModal.dept.id) {
        setSelectedDeptId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa bộ phận "${deleteModal.dept.name}".`, 'success');
      setDeleteModal(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(departments, null, 2));
      showToast('Đã copy JSON cấu trúc bảng departments!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedDept = selectedDeptId ? deptMap.get(selectedDeptId) ?? null : null;
  const selectedParent = selectedDept?.parent_id ? deptMap.get(selectedDept.parent_id) ?? null : null;
  const selectedChildren = selectedDept ? childrenByParent.get(selectedDept.id) ?? [] : [];
  const selectedMembers = useMemo(() => {
    if (!selectedDept) return [];
    return specData.employees.filter(
      (e) => e.dept_id === selectedDept.id && (e.status || '').toUpperCase() !== 'RESIGNED',
    );
  }, [selectedDept, specData.employees]);

  const progressColor = (actual: number, target: number) => {
    if (actual > target) return '#dc2626'; // Vượt định biên (Đỏ)
    if (actual < target) return '#d97706'; // Thiếu (Cam)
    return '#059669'; // Đủ (Xanh lá)
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* A. HEADER TOOLBAR */}
      <div className="panel">
        <div
          className="panel-header"
          style={{
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Building2 size={19} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.2 Danh mục Bộ phận
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Hoạt động: <strong>{kpi.activeCount}</strong> bộ phận
                </span>
                <span>•</span>
                <span>
                  Quân số / Định biên: <strong>{kpi.totalActual} / {kpi.totalTarget}</strong> ({kpi.fillPct}%)
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, height: 30, fontSize: 12 }}
                placeholder="Tìm mã, tên, trưởng BP, địa điểm..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 112, padding: '0 8px' }}
              value={costFilter}
              onChange={(e) => setCostFilter(e.target.value as 'all' | DeptCostType)}
            >
              <option value="all">Loại chi phí: Tất cả</option>
              <option value="direct">Trực tiếp (Giá vốn)</option>
              <option value="indirect">Gián tiếp (Vận hành)</option>
            </select>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 108, padding: '0 8px' }}
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value as 'all' | DeptLocation)}
            >
              <option value="all">Địa điểm: Tất cả</option>
              <option value="Văn phòng">Văn phòng</option>
              <option value="Xưởng">Xưởng</option>
              <option value="Công trình">Công trình</option>
            </select>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'active' | 'inactive' | 'all')}
            >
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Ngừng hoạt động</option>
              <option value="all">Tất cả trạng thái</option>
            </select>

            <div
              style={{
                display: 'inline-flex',
                border: '1px solid var(--border-color)',
                borderRadius: 8,
                overflow: 'hidden',
                background: '#f8fafc',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'grid' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'grid' ? '#fff' : '#475569',
                }}
              >
                <LayoutGrid size={13} /> Thẻ
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tree')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'tree' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'tree' ? '#fff' : '#475569',
                }}
              >
                <Users size={13} /> Bảng phân cấp
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={() => openCreateModal()}>
              <Plus size={14} /> Thêm bộ phận
            </button>
          </div>
        </div>
      </div>

      {/* B. THANH 4 Ô KPI TỔNG QUAN */}
      <div className="kpi-grid">
        {/* KPI 1 */}
        <div className="kpi-card">
          <div className="kpi-label">Bộ phận hoạt động</div>
          <div className="kpi-value">{kpi.activeCount}</div>
          <div className="kpi-sub">
            {kpi.divisionCount} Khối / Phòng • {kpi.teamCount} Tổ chuyên môn
          </div>
        </div>

        {/* KPI 2 */}
        <div className="kpi-card">
          <div className="kpi-label">Quân số / Định biên</div>
          <div className="kpi-value">
            {kpi.totalActual} <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-muted)' }}>/ {kpi.totalTarget}</span>
          </div>
          <div style={{ marginTop: 8 }}>
            <div style={{ height: 6, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(100, kpi.fillPct)}%`, height: '100%', background: '#4f46e5' }} />
            </div>
            <div className="kpi-sub" style={{ marginTop: 4 }}>Tỷ lệ lấp đầy: {kpi.fillPct}%</div>
          </div>
        </div>

        {/* KPI 3 - Interactive */}
        <button
          type="button"
          onClick={() => setOnlyUnderstaffed((v) => !v)}
          className="kpi-card"
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            border: onlyUnderstaffed ? '2px solid #d97706' : undefined,
            background: onlyUnderstaffed ? '#fffbeb' : undefined,
            transition: 'all 0.15s ease',
          }}
        >
          <div className="kpi-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Cần tuyển bổ sung</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#b45309' }}>
              {onlyUnderstaffed ? 'Đang lọc ✓' : 'Bấm để lọc'}
            </span>
          </div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{kpi.totalMissing} vị trí</div>
          <div className="kpi-sub">Tại {kpi.understaffedCount} bộ phận đang thiếu định biên</div>
        </button>

        {/* KPI 4 */}
        <div className="kpi-card">
          <div className="kpi-label">Cơ cấu Trực tiếp / Gián tiếp</div>
          <div className="kpi-value" style={{ fontSize: 20 }}>
            {kpi.directPct}% <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>/ {kpi.indirectPct}%</span>
          </div>
          <div className="kpi-sub">
            Trực tiếp: <strong>{kpi.directActual}</strong> • Gián tiếp: <strong>{kpi.indirectActual}</strong> NV
          </div>
        </div>
      </div>

      {/* Understaffed Banner */}
      {onlyUnderstaffed && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            borderRadius: 10,
            background: '#fffbeb',
            border: '1px solid #fde68a',
            color: '#92400e',
            fontSize: 13,
          }}
        >
          <span>
            Đang lọc nhanh: Chỉ hiển thị <strong>{filteredDepts.length}</strong> bộ phận đang thiếu định biên nhân sự.
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOnlyUnderstaffed(false)}>
            Bỏ lọc
          </button>
        </div>
      )}

      {/* C. CHẾ ĐỘ DẠNG THẺ (CARD GRID) */}
      {viewMode === 'grid' && (
        <div className="grid-3" style={{ gap: 16 }}>
          {filteredDepts.map((d) => {
            const parent = d.parent_id ? deptMap.get(d.parent_id) : null;
            const barColor = progressColor(d.actual, d.headcount_target);
            const pct = d.headcount_target > 0 ? Math.min(100, Math.round((d.actual / d.headcount_target) * 100)) : 100;
            const atOffice = Math.max(0, d.actual - d.on_site);

            return (
              <div
                key={d.id}
                onClick={() => {
                  setSelectedDeptId(d.id);
                  setDrawerOpen(true);
                }}
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border-color)',
                  borderRadius: 12,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: 'var(--shadow-sm)',
                  opacity: d.status === 'inactive' ? 0.68 : 1,
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                {/* Top Color Bar */}
                <div style={{ height: 5, background: d.color }} />

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                  {/* Tags & Title */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                      <span
                        className="mono"
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 6,
                          background: '#f1f5f9',
                          color: '#0f172a',
                        }}
                      >
                        {d.code}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: d.cost_type === 'direct' ? '#fef3c7' : '#e0f2fe',
                          color: d.cost_type === 'direct' ? '#92400e' : '#075985',
                        }}
                      >
                        {d.cost_type === 'direct' ? 'Trực tiếp' : 'Gián tiếp'}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 500,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          color: '#475569',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <MapPin size={10} /> {d.location}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{d.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                      Trực thuộc: <strong>{parent ? parent.name : 'Cấp cao nhất'}</strong>
                      {d.childrenCount > 0 && ` • ${d.childrenCount} tổ con`}
                    </div>
                  </div>

                  {/* Trưởng bộ phận Box */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: '#f8fafc',
                      border: '1px solid #f1f5f9',
                    }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 30,
                        borderRadius: '50%',
                        background: `${d.color}18`,
                        color: d.color,
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 700,
                        fontSize: 12.5,
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(d.head)}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {d.head}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {d.headTitle}
                      </div>
                    </div>
                  </div>

                  {/* Thanh tiến độ Định biên */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        Định biên: <strong>{d.actual} / {d.headcount_target} người</strong>
                      </span>
                      <span style={{ fontWeight: 700, color: barColor }}>
                        {d.gap > 0 ? `Thiếu ${d.gap}` : d.gap < 0 ? `Vượt ${Math.abs(d.gap)}` : 'Đủ định biên'}
                      </span>
                    </div>
                    <div style={{ height: 7, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: barColor, transition: 'width 0.25s ease' }} />
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div
                  style={{
                    padding: '9px 16px',
                    background: '#f8fafc',
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 11.5,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 10 }}>
                    <span>Tại chỗ: <strong>{atOffice}</strong></span>
                    <span>Công trình: <strong style={{ color: '#b45309' }}>{d.on_site}</strong></span>
                    <span>Tuyển: <strong style={{ color: '#4f46e5' }}>{d.vacant}</strong></span>
                  </div>
                  <span style={{ color: '#4f46e5', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    Chi tiết <ArrowRight size={12} />
                  </span>
                </div>
              </div>
            );
          })}
          {filteredDepts.length === 0 && (
            <div className="panel" style={{ gridColumn: '1 / -1', padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
              Không có bộ phận nào khớp điều kiện lọc.
            </div>
          )}
        </div>
      )}

      {/* D. CHẾ ĐỘ BẢNG PHÂN CẤP (TREE TABLE) */}
      {viewMode === 'tree' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Cấu trúc phân cấp 3 tầng ({treeRows.length} bộ phận hiển thị)
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Bộ phận / Tổ nhóm</th>
                  <th>Mã</th>
                  <th>Trưởng bộ phận</th>
                  <th>Chi phí</th>
                  <th>Địa điểm</th>
                  <th style={{ minWidth: 165 }}>Định biên</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {treeRows.map(({ dept: d, depth, hasChildren }) => {
                  const isCollapsed = collapsedTreeIds.has(d.id);
                  const barColor = progressColor(d.actual, d.headcount_target);
                  const pct = d.headcount_target > 0 ? Math.min(100, Math.round((d.actual / d.headcount_target) * 100)) : 100;
                  return (
                    <tr key={d.id} style={{ opacity: d.status === 'inactive' ? 0.65 : 1 }}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingLeft: depth * 22 }}>
                          {hasChildren ? (
                            <button
                              type="button"
                              onClick={() => {
                                const next = new Set(collapsedTreeIds);
                                if (next.has(d.id)) next.delete(d.id);
                                else next.add(d.id);
                                setCollapsedTreeIds(next);
                              }}
                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 2, color: '#64748b' }}
                            >
                              {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                            </button>
                          ) : (
                            <span style={{ width: 18 }} />
                          )}
                          <span style={{ width: 10, height: 10, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDeptId(d.id);
                              setDrawerOpen(true);
                            }}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              cursor: 'pointer',
                              fontWeight: depth === 0 ? 700 : 600,
                              color: '#0f172a',
                              textAlign: 'left',
                              padding: 0,
                            }}
                          >
                            {d.name}
                          </button>
                        </div>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>{d.code}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.head}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{d.headTitle}</div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: d.cost_type === 'direct' ? '#fef3c7' : '#e0f2fe',
                            color: d.cost_type === 'direct' ? '#92400e' : '#075985',
                          }}
                        >
                          {d.cost_type === 'direct' ? 'Trực tiếp' : 'Gián tiếp'}
                        </span>
                      </td>
                      <td>{d.location}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 6, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: barColor }} />
                          </div>
                          <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: barColor }}>
                            {d.actual}/{d.headcount_target}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openCreateModal(d)}>
                            <Plus size={12} /> Con
                          </button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(d)}>
                            <Edit3 size={12} /> Sửa
                          </button>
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

      {/* E. NGĂN CHI TIẾT TRƯỢT BÊN PHẢI (SIDE DRAWER) */}
      {drawerOpen && selectedDept && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 420,
            maxWidth: '94vw',
            background: '#ffffff',
            borderLeft: '1px solid var(--border-color)',
            boxShadow: '-10px 0 30px rgba(15, 23, 42, 0.12)',
            zIndex: 75,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Drawer Header */}
          <div style={{ padding: 18, borderBottom: '1px solid var(--border-color)', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: selectedDept.color }} />
                  <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: '#0f172a' }}>
                    {selectedDept.code}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: selectedDept.cost_type === 'direct' ? '#fef3c7' : '#e0f2fe',
                      color: selectedDept.cost_type === 'direct' ? '#92400e' : '#075985',
                    }}
                  >
                    {selectedDept.cost_type === 'direct' ? 'Trực tiếp' : 'Gián tiếp'}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedDept.name}</h3>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4, display: 'flex', gap: 10 }}>
                  <span>📍 {selectedDept.location}</span>
                  <span>•</span>
                  <span style={{ fontWeight: 600, color: selectedDept.status === 'active' ? '#059669' : '#64748b' }}>
                    {selectedDept.status === 'active' ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                  </span>
                </div>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Khối Định biên */}
            <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                <span>Định biên nhân sự</span>
                <strong style={{ color: progressColor(selectedDept.actual, selectedDept.headcount_target) }}>
                  {selectedDept.actual} / {selectedDept.headcount_target} (
                  {selectedDept.gap > 0
                    ? `Thiếu ${selectedDept.gap}`
                    : selectedDept.gap < 0
                      ? `Vượt ${Math.abs(selectedDept.gap)}`
                      : 'Đủ'}
                  )
                </strong>
              </div>
              <div style={{ height: 7, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden', marginBottom: 10 }}>
                <div
                  style={{
                    width: `${selectedDept.headcount_target > 0 ? Math.min(100, Math.round((selectedDept.actual / selectedDept.headcount_target) * 100)) : 100}%`,
                    height: '100%',
                    background: progressColor(selectedDept.actual, selectedDept.headcount_target),
                  }}
                />
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Trưởng bộ phận: <strong>{selectedDept.head}</strong> ({selectedDept.headTitle})
              </div>
            </div>

            {/* Chức năng & nhiệm vụ */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Chức năng &amp; nhiệm vụ
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedDept.mission}
              </div>
            </div>

            {/* Trực thuộc */}
            {selectedParent && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Trực thuộc
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDeptId(selectedParent.id)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border-color)',
                    background: '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{selectedParent.name}</span>
                  <span className="mono" style={{ fontSize: 11.5, color: '#4f46e5' }}>{selectedParent.code}</span>
                </button>
              </div>
            )}

            {/* Tổ / Nhóm trực thuộc */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Tổ / Nhóm trực thuộc ({selectedChildren.length})
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openCreateModal(selectedDept)}>
                  <Plus size={12} /> Thêm tổ con
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedChildren.map((child) => (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => setSelectedDeptId(child.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 11px',
                      borderRadius: 8,
                      border: '1px solid var(--border-color)',
                      background: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: 12.5 }}>{child.name}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {child.actual}/{child.headcount_target}
                    </span>
                  </button>
                ))}
                {selectedChildren.length === 0 && (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa có tổ / nhóm trực thuộc.</span>
                )}
              </div>
            </div>

            {/* Danh sách nhân sự */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Nhân sự trong bộ phận ({selectedMembers.length})
                </span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    setVacantModal({
                      deptId: selectedDept.id,
                      deptName: selectedDept.name,
                      titleName: `[Tuyển] Nhân sự ${selectedDept.code}`,
                      positionId: specData.positions[0]?.position_id ?? 'POS_KTS',
                      approval: '',
                    })
                  }
                >
                  <UserPlus size={12} /> Tạo vị trí tuyển
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedMembers.map((m) => {
                  const isVacant = (m.status || '').toUpperCase() === 'VACANT';
                  return (
                    <div
                      key={m.emp_id}
                      style={{
                        padding: '8px 11px',
                        borderRadius: 8,
                        border: isVacant ? '1.5px dashed #f59e0b' : '1px solid var(--border-color)',
                        background: isVacant ? '#fffbeb' : '#ffffff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{m.full_name}</div>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {m.emp_id} • {m.status}
                        </div>
                      </div>
                      <span
                        className={`badge ${isVacant ? 'badge-warning' : m.status === 'ON_SITE' ? 'badge-info' : 'badge-success'}`}
                      >
                        {isVacant ? 'Đang tuyển' : m.status}
                      </span>
                    </div>
                  );
                })}
                {selectedMembers.length === 0 && (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa có nhân sự nào trong bộ phận.</span>
                )}
              </div>
            </div>
          </div>

          {/* Drawer Footer */}
          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedDept)}>
              <Edit3 size={13} /> Chỉnh sửa
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={() => handleToggleStatus(selectedDept)}
            >
              {selectedDept.status === 'active' ? <PauseCircle size={13} /> : <PlayCircle size={13} />}
              {selectedDept.status === 'active' ? 'Tạm ngưng' : 'Kích hoạt'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => openDeleteCheck(selectedDept)}
            >
              <Trash2 size={13} /> Xóa
            </button>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA BỘ PHẬN */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Bộ phận / Tổ nhóm mới' : `Chỉnh sửa: ${editModal.name}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveDept} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã bộ phận *</label>
                  <input
                    className="input mono"
                    value={editModal.code}
                    onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })}
                    required
                    placeholder="VD: SX-CNC"
                  />
                </div>
                <div className="field">
                  <label>Tên bộ phận *</label>
                  <input
                    className="input"
                    value={editModal.name}
                    onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                    required
                    placeholder="VD: Tổ Gia công CNC"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Bộ phận cha</label>
                  <select
                    className="select"
                    value={editModal.parentId}
                    onChange={(e) => {
                      const nextParentId = e.target.value;
                      setEditModal({
                        ...editModal,
                        parentId: nextParentId,
                        code: editModal.mode === 'create' ? getAutoDeptCode(nextParentId) : editModal.code,
                      });
                    }}
                  >
                    <option value="">— Cấp cao nhất (Root) —</option>
                    {(() => {
                      const excluded = editModal.deptId ? getDescendantIds(editModal.deptId) : new Set<string>();
                      return departments
                        .filter((d) => !excluded.has(d.id))
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.code} — {d.name}
                          </option>
                        ));
                    })()}
                  </select>
                </div>
                <div className="field">
                  <label>Trưởng bộ phận</label>
                  <select
                    className="select"
                    value={editModal.managerEmpId}
                    onChange={(e) => setEditModal({ ...editModal, managerEmpId: e.target.value })}
                  >
                    <option value="">— Chưa có trưởng bộ phận —</option>
                    {specData.employees
                      .filter((e) => (e.status || '').toUpperCase() !== 'RESIGNED')
                      .map((e) => (
                        <option key={e.emp_id} value={e.emp_id}>
                          {e.emp_id} — {e.full_name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Loại chi phí</label>
                  <select
                    className="select"
                    value={editModal.costType}
                    onChange={(e) => setEditModal({ ...editModal, costType: e.target.value as DeptCostType })}
                  >
                    <option value="direct">Trực tiếp (Giá vốn)</option>
                    <option value="indirect">Gián tiếp (Vận hành)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Địa điểm</label>
                  <select
                    className="select"
                    value={editModal.location}
                    onChange={(e) => setEditModal({ ...editModal, location: e.target.value as DeptLocation })}
                  >
                    <option value="Văn phòng">Văn phòng</option>
                    <option value="Xưởng">Xưởng</option>
                    <option value="Công trình">Công trình</option>
                  </select>
                </div>
                <div className="field">
                  <label>Định biên (người)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    value={editModal.headcountTarget}
                    onChange={(e) => setEditModal({ ...editModal, headcountTarget: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Màu nhận diện (đồng bộ sang Sơ đồ tổ chức)</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4 }}>
                  {DEPT_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setEditModal({ ...editModal, color: hex })}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: hex,
                        border: editModal.color === hex ? '3px solid #0f172a' : '2px solid #ffffff',
                        boxShadow: '0 0 0 1px #cbd5e1',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="field">
                <label>Chức năng, nhiệm vụ &amp; quyền hạn</label>
                <textarea
                  className="input"
                  rows={3}
                  style={{ height: 'auto', padding: 10 }}
                  value={editModal.mission}
                  onChange={(e) => setEditModal({ ...editModal, mission: e.target.value })}
                  placeholder="Mô tả nhiệm vụ chính của bộ phận..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu bộ phận'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TẠO NHANH VỊ TRÍ ĐANG TUYỂN */}
      {vacantModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 92, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 440, padding: 20, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Tạo vị trí đang tuyển ({vacantModal.deptName})</h3>
            <form onSubmit={handleCreateVacant} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>Tên vị trí cần tuyển *</label>
                <input
                  className="input"
                  value={vacantModal.titleName}
                  onChange={(e) => setVacantModal({ ...vacantModal, titleName: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Chức danh</label>
                <select
                  className="select"
                  value={vacantModal.positionId}
                  onChange={(e) => setVacantModal({ ...vacantModal, positionId: e.target.value })}
                >
                  {specData.positions.map((p) => (
                    <option key={p.position_id} value={p.position_id}>
                      {p.position_name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setVacantModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang tạo...' : 'Tạo vị trí (VACANT)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÓA AN TOÀN (SAFE DELETE) */}
      {deleteModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 450, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={20} color={deleteModal.blockedReason ? '#d97706' : '#dc2626'} />
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {deleteModal.blockedReason ? 'Không thể xóa cứng bộ phận' : 'Xác nhận xóa bộ phận'}
              </h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              {deleteModal.blockedReason
                ? deleteModal.blockedReason
                : `Bạn chắc chắn muốn xóa bộ phận "${deleteModal.dept.name}" (${deleteModal.dept.code})?`}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteModal(null)}>
                Đóng
              </button>
              {deleteModal.blockedReason ? (
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#d97706', color: '#ffffff' }}
                  onClick={async () => {
                    await handleToggleStatus(deleteModal.dept);
                    setDeleteModal(null);
                  }}
                >
                  Chuyển sang Tạm ngưng
                </button>
              ) : (
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#dc2626', color: '#ffffff' }}
                  disabled={busy}
                  onClick={handleConfirmDelete}
                >
                  Xác nhận xóa
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            zIndex: 100,
            background: toast.type === 'error' ? '#dc2626' : toast.type === 'info' ? '#0f172a' : '#059669',
            color: '#ffffff',
            padding: '10px 16px',
            borderRadius: 10,
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <Check size={15} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
