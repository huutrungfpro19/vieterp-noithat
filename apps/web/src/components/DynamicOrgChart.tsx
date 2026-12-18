'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  ArrowDownUp,
  ArrowLeftRight,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Expand,
  GitBranch,
  Layers,
  Mail,
  Maximize2,
  Minus,
  Network,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Table2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import {
  DEPT_META,
  orgApiService,
  STATUS_META,
  type OrgDeptKey,
  type OrgEmployee,
  type OrgStatusKey,
  type SuiteActionFn,
} from '@/lib/orgApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

interface TreeNodeData extends OrgEmployee {
  children?: TreeNodeData[];
}

interface LayoutNode {
  data: OrgEmployee;
  x: number;
  y: number;
  depth: number;
  parentId: string | null;
  directCount: number;
  totalSubCount: number;
  hasHiddenChildren: boolean;
}

interface LayoutLink {
  sourceId: string;
  targetId: string;
  path: string;
}

const CARD_W = 236;
const CARD_H = 122;

function getInitials(name: string, status: OrgStatusKey): string {
  if (status === 'vacant') return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function DynamicOrgChart({ specData, onSuiteAction }: Props) {
  const employees = useMemo(() => orgApiService.list(specData), [specData]);

  // View & Filter state
  const [viewMode, setViewMode] = useState<'tree' | 'table'>('tree');
  const [adminMode, setAdminMode] = useState(false);
  const [orientation, setOrientation] = useState<'V' | 'H'>('V');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<'all' | OrgDeptKey>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OrgStatusKey>('all');

  // Tree interaction state
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);

  // Toast state
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Modals: Add/Edit Employee, Confirm Reassign (Drag-Drop), Confirm Delete
  const [editModal, setEditModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    empId?: string;
    name: string;
    managerId: string;
    deptId: string;
    positionId: string;
    status: string;
    phone: string;
    email: string;
    approval: string;
    projectsText: string;
  } | null>(null);

  const [confirmModal, setConfirmModal] = useState<
    | null
    | {
        type: 'reassign';
        emp: OrgEmployee;
        newManager: OrgEmployee;
      }
    | {
        type: 'delete';
        emp: OrgEmployee;
        directReportsCount: number;
        parentManagerName: string;
      }
  >(null);

  const [busyAction, setBusyAction] = useState(false);

  // Drag & Drop state (Admin mode)
  const [dragState, setDragState] = useState<{
    draggingId: string;
    startX: number;
    startY: number;
    currX: number;
    currY: number;
    active: boolean;
    hoverTargetId: string | null;
  } | null>(null);

  // Refs for D3 zoom
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Map helpers
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const childrenByManager = useMemo(() => {
    const map = new Map<string, OrgEmployee[]>();
    for (const e of employees) {
      if (e.manager_id) {
        const list = map.get(e.manager_id) ?? [];
        list.push(e);
        map.set(e.manager_id, list);
      }
    }
    return map;
  }, [employees]);

  // Count direct & total descendants for any node
  const countMap = useMemo(() => {
    const res = new Map<string, { direct: number; total: number }>();
    const dfs = (id: string, visited = new Set<string>()): number => {
      if (visited.has(id)) return 0;
      visited.add(id);
      const kids = childrenByManager.get(id) ?? [];
      let total = kids.length;
      for (const k of kids) {
        total += dfs(k.id, visited);
      }
      res.set(id, { direct: kids.length, total });
      return total;
    };
    for (const e of employees) {
      if (!res.has(e.id)) dfs(e.id);
    }
    return res;
  }, [employees, childrenByManager]);

  // Check if targetId is a descendant of sourceId (cycle prevention)
  const isDescendant = useCallback(
    (sourceId: string, targetId: string): boolean => {
      if (sourceId === targetId) return true;
      const stack = [...(childrenByManager.get(sourceId) ?? [])];
      const visited = new Set<string>([sourceId]);
      while (stack.length > 0) {
        const cur = stack.pop()!;
        if (cur.id === targetId) return true;
        if (!visited.has(cur.id)) {
          visited.add(cur.id);
          stack.push(...(childrenByManager.get(cur.id) ?? []));
        }
      }
      return false;
    },
    [childrenByManager],
  );

  // Live stats
  const stats = useMemo(() => {
    const total = employees.length;
    const onSite = employees.filter((e) => e.status === 'on_site').length;
    const vacant = employees.filter((e) => e.status === 'vacant').length;
    return { total, onSite, vacant };
  }, [employees]);

  // Filter matching
  const matchesFilter = useCallback(
    (e: OrgEmployee) => {
      if (deptFilter !== 'all' && e.dept !== deptFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const deptLabel = DEPT_META[e.dept].label.toLowerCase();
        const hit =
          e.name.toLowerCase().includes(q) ||
          e.title.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q) ||
          deptLabel.includes(q);
        if (!hit) return false;
      }
      return true;
    },
    [deptFilter, statusFilter, searchQuery],
  );

  const hasActiveFilter = deptFilter !== 'all' || statusFilter !== 'all' || searchQuery.trim().length > 0;

  // Reporting line highlight (from selectedId up to root)
  const reportingLineIds = useMemo(() => {
    const set = new Set<string>();
    if (!selectedId) return set;
    let cur: OrgEmployee | undefined = empMap.get(selectedId);
    const guard = new Set<string>();
    while (cur && !guard.has(cur.id)) {
      guard.add(cur.id);
      set.add(cur.id);
      cur = cur.manager_id ? empMap.get(cur.manager_id) : undefined;
    }
    return set;
  }, [selectedId, empMap]);

  // Build D3 hierarchy & compute layout
  const { nodes, links, bounds } = useMemo(() => {
    if (employees.length === 0) {
      return { nodes: [] as LayoutNode[], links: [] as LayoutLink[], bounds: { minX: 0, maxX: 400, minY: 0, maxY: 300 } };
    }

    const roots = employees.filter((e) => !e.manager_id || !empMap.has(e.manager_id));
    const mainRoot = roots[0] ?? employees[0];

    const buildNode = (emp: OrgEmployee, visited = new Set<string>()): TreeNodeData => {
      visited.add(emp.id);
      const isCollapsed = collapsedIds.has(emp.id);
      const kids = isCollapsed ? [] : (childrenByManager.get(emp.id) ?? []).filter((c) => !visited.has(c.id));
      return {
        ...emp,
        children: kids.map((c) => buildNode(c, new Set(visited))),
      };
    };

    const treeData = buildNode(mainRoot);
    const rootHierarchy = d3.hierarchy<TreeNodeData>(treeData);

    const nodeSize: [number, number] =
      orientation === 'V' ? [CARD_W + 34, CARD_H + 68] : [CARD_H + 28, CARD_W + 84];

    const treeLayout = d3.tree<TreeNodeData>().nodeSize(nodeSize);
    const laidOut = treeLayout(rootHierarchy);

    const layoutNodes: LayoutNode[] = laidOut.descendants().map((d) => {
      const counts = countMap.get(d.data.id) ?? { direct: 0, total: 0 };
      const px = orientation === 'V' ? d.x : d.y;
      const py = orientation === 'V' ? d.y : d.x;
      return {
        data: d.data,
        x: px,
        y: py,
        depth: d.depth,
        parentId: d.parent ? d.parent.data.id : null,
        directCount: counts.direct,
        totalSubCount: counts.total,
        hasHiddenChildren: collapsedIds.has(d.data.id) && counts.direct > 0,
      };
    });

    const layoutLinks: LayoutLink[] = laidOut.links().map((lnk) => {
      const sx = orientation === 'V' ? lnk.source.x : lnk.source.y;
      const sy = orientation === 'V' ? lnk.source.y : lnk.source.x;
      const tx = orientation === 'V' ? lnk.target.x : lnk.target.y;
      const ty = orientation === 'V' ? lnk.target.y : lnk.target.x;

      let path = '';
      if (orientation === 'V') {
        const startX = sx;
        const startY = sy + CARD_H / 2;
        const endX = tx;
        const endY = ty - CARD_H / 2;
        const midY = (startY + endY) / 2;
        path = `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`;
      } else {
        const startX = sx + CARD_W / 2;
        const startY = sy;
        const endX = tx - CARD_W / 2;
        const endY = ty;
        const midX = (startX + endX) / 2;
        path = `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`;
      }

      return {
        sourceId: lnk.source.data.id,
        targetId: lnk.target.data.id,
        path,
      };
    });

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of layoutNodes) {
      minX = Math.min(minX, n.x - CARD_W / 2);
      maxX = Math.max(maxX, n.x + CARD_W / 2);
      minY = Math.min(minY, n.y - CARD_H / 2);
      maxY = Math.max(maxY, n.y + CARD_H / 2);
    }

    return {
      nodes: layoutNodes,
      links: layoutLinks,
      bounds: { minX, maxX, minY, maxY },
    };
  }, [employees, empMap, collapsedIds, childrenByManager, orientation, countMap]);

  // Setup D3 zoom on SVG
  useEffect(() => {
    if (viewMode !== 'tree' || !svgRef.current || !gRef.current) return;
    const svg = d3.select(svgRef.current);
    const g = d3.select(gRef.current);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 2.2])
      .on('zoom', (event) => {
        g.attr('transform', event.transform.toString());
        setZoomPct(Math.round(event.transform.k * 100));
      });

    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

    return () => {
      svg.on('.zoom', null);
    };
  }, [viewMode]);

  // Fit to screen helper
  const fitToScreen = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current || !containerRef.current || nodes.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const w = Math.max(rect.width, 320);
    const h = Math.max(rect.height, 360);
    const treeW = Math.max(bounds.maxX - bounds.minX, CARD_W);
    const treeH = Math.max(bounds.maxY - bounds.minY, CARD_H);
    const pad = 64;
    const scale = Math.min(1.05, Math.max(0.32, Math.min((w - pad) / treeW, (h - pad) / treeH)));
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const tx = w / 2 - cx * scale;
    const ty = h / 2 - cy * scale;

    d3.select(svgRef.current)
      .transition()
      .duration(420)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  }, [bounds, nodes.length]);

  // Initial fit on mount or orientation change
  useEffect(() => {
    if (viewMode === 'tree') {
      const t = setTimeout(() => fitToScreen(), 80);
      return () => clearTimeout(t);
    }
  }, [viewMode, orientation, fitToScreen]);

  // Expand ancestors & focus/zoom to a specific employee
  const focusEmployee = useCallback(
    (empId: string, openDetails = true) => {
      // Expand all ancestors so the node is visible
      const nextCollapsed = new Set(collapsedIds);
      let cur = empMap.get(empId);
      const guard = new Set<string>();
      while (cur && cur.manager_id && !guard.has(cur.id)) {
        guard.add(cur.id);
        nextCollapsed.delete(cur.manager_id);
        cur = empMap.get(cur.manager_id);
      }
      setCollapsedIds(nextCollapsed);
      setSelectedId(empId);
      if (openDetails) setDrawerOpen(true);
      setViewMode('tree');

      // Zoom to node after layout updates
      setTimeout(() => {
        if (!svgRef.current || !zoomBehaviorRef.current || !containerRef.current) return;
        const targetNode = nodes.find((n) => n.data.id === empId);
        if (!targetNode) return;
        const rect = containerRef.current.getBoundingClientRect();
        const scale = 1;
        const tx = rect.width / 2 - targetNode.x * scale;
        const ty = rect.height / 2 - targetNode.y * scale;
        d3.select(svgRef.current)
          .transition()
          .duration(450)
          .call(zoomBehaviorRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
      }, 90);
    },
    [collapsedIds, empMap, nodes],
  );

  // Search Enter handler
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const hit = employees.find((emp) => matchesFilter(emp));
      if (hit) {
        focusEmployee(hit.id, true);
      } else {
        showToast('Không tìm thấy nhân sự khớp từ khóa.', 'info');
      }
    }
  };

  // Zoom controls
  const zoomBy = (factor: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(220).call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const expandAll = () => {
    setCollapsedIds(new Set());
    showToast('Đã mở rộng toàn bộ sơ đồ.', 'info');
  };

  const collapseToTwoLevels = () => {
    const next = new Set<string>();
    for (const e of employees) {
      const parent = e.manager_id ? empMap.get(e.manager_id) : null;
      // If node has a parent that is NOT root, collapse its children (keeps root + level 1 visible = 2 levels)
      if (parent && parent.manager_id) {
        if ((childrenByManager.get(e.id)?.length ?? 0) > 0) {
          next.add(e.id);
        }
      }
    }
    setCollapsedIds(next);
    showToast('Đã thu gọn sơ đồ về 2 cấp.', 'info');
  };

  // Toggle collapse on a single node
  const toggleCollapse = (empId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(collapsedIds);
    if (next.has(empId)) next.delete(empId);
    else next.add(empId);
    setCollapsedIds(next);
  };

  // Copy text helper
  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Đã copy ${label}: ${text}`, 'success');
    } catch {
      showToast(`Không thể truy cập clipboard.`, 'error');
    }
  };

  // Open Add / Edit Modal
  const openCreateModal = (defaultManagerId?: string | null) => {
    const rootId = employees.find((e) => !e.manager_id)?.id ?? employees[0]?.id ?? '';
    setEditModal({
      open: true,
      mode: 'create',
      name: '',
      managerId: defaultManagerId ?? rootId,
      deptId: specData.departments[0]?.dept_id ?? 'DEPT_TK',
      positionId: specData.positions[0]?.position_id ?? 'POS_KTS',
      status: 'ACTIVE',
      phone: '',
      email: '',
      approval: '',
      projectsText: '',
    });
  };

  const openEditModal = (emp: OrgEmployee) => {
    setEditModal({
      open: true,
      mode: 'edit',
      empId: emp.id,
      name: emp.name,
      managerId: emp.manager_id ?? '',
      deptId: emp.deptId,
      positionId: emp.positionId,
      status: emp.rawStatus || STATUS_META[emp.status].hrStatus,
      phone: emp.phone,
      email: emp.email,
      approval: emp.approval,
      projectsText: emp.projects.join(', '),
    });
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusyAction(true);
    try {
      const projects = editModal.projectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editModal.mode === 'create') {
        await orgApiService.create(
          {
            name: editModal.name,
            managerId: editModal.managerId || null,
            deptId: editModal.deptId,
            positionId: editModal.positionId,
            status: editModal.status,
            phone: editModal.phone,
            email: editModal.email,
            approval: editModal.approval,
            projects,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm "${editModal.name}" thành công.`, 'success');
      } else if (editModal.empId) {
        if (editModal.managerId && isDescendant(editModal.empId, editModal.managerId)) {
          showToast('Không thể chọn chính mình hoặc cấp dưới làm quản lý trực tiếp!', 'error');
          setBusyAction(false);
          return;
        }
        await orgApiService.update(
          editModal.empId,
          {
            name: editModal.name,
            managerId: editModal.managerId || null,
            deptId: editModal.deptId,
            positionId: editModal.positionId,
            status: editModal.status,
            phone: editModal.phone,
            email: editModal.email,
            approval: editModal.approval,
            projects,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật "${editModal.name}" thành công.`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusyAction(false);
    }
  };

  // Drag & Drop handlers (Admin Mode)
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - dragState.startX;
      const dy = ev.clientY - dragState.startY;
      const active = dragState.active || Math.hypot(dx, dy) > 8;

      let hoverTargetId: string | null = null;
      if (active) {
        const els = document.elementsFromPoint(ev.clientX, ev.clientY);
        for (const el of els) {
          const card = (el as HTMLElement).closest?.('[data-org-card-id]') as HTMLElement | null;
          if (card) {
            const targetId = card.getAttribute('data-org-card-id');
            if (targetId && targetId !== dragState.draggingId) {
              hoverTargetId = targetId;
            }
            break;
          }
        }
      }

      setDragState((prev) =>
        prev ? { ...prev, currX: ev.clientX, currY: ev.clientY, active, hoverTargetId } : null,
      );
    };

    const handleUp = () => {
      if (dragState.active && dragState.hoverTargetId) {
        const dragged = empMap.get(dragState.draggingId);
        const target = empMap.get(dragState.hoverTargetId);
        if (dragged && target) {
          if (isDescendant(dragged.id, target.id)) {
            showToast(`Không thể chuyển "${dragged.name}" vào chính mình hoặc cấp dưới!`, 'error');
          } else if (dragged.manager_id === target.id) {
            showToast(`"${dragged.name}" đã trực thuộc "${target.name}" rồi.`, 'info');
          } else {
            setConfirmModal({ type: 'reassign', emp: dragged, newManager: target });
          }
        }
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragState, empMap, isDescendant, showToast]);

  const handleConfirmSubmit = async () => {
    if (!confirmModal) return;
    setBusyAction(true);
    try {
      if (confirmModal.type === 'reassign') {
        await orgApiService.update(
          confirmModal.emp.id,
          { managerId: confirmModal.newManager.id },
          onSuiteAction,
          `Đã điều chuyển "${confirmModal.emp.name}" sang quản lý "${confirmModal.newManager.name}".`,
        );
        showToast(`Đã điều chuyển "${confirmModal.emp.name}" → "${confirmModal.newManager.name}".`, 'success');
      } else if (confirmModal.type === 'delete') {
        await orgApiService.destroy(confirmModal.emp.id, confirmModal.emp.name, onSuiteAction);
        if (selectedId === confirmModal.emp.id) {
          setSelectedId(null);
          setDrawerOpen(false);
        }
        showToast(`Đã xóa "${confirmModal.emp.name}" khỏi sơ đồ.`, 'success');
      }
      setConfirmModal(null);
    } finally {
      setBusyAction(false);
    }
  };

  const selectedEmp = selectedId ? empMap.get(selectedId) ?? null : null;
  const selectedManager = selectedEmp?.manager_id ? empMap.get(selectedEmp.manager_id) ?? null : null;
  const selectedDirectReports = selectedEmp ? childrenByManager.get(selectedEmp.id) ?? [] : [];
  const selectedCounts = selectedEmp ? countMap.get(selectedEmp.id) ?? { direct: 0, total: 0 } : { direct: 0, total: 0 };
  const filteredEmployees = useMemo(() => employees.filter(matchesFilter), [employees, matchesFilter]);

  return (
    <div className="panel" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* A. THANH CÔNG CỤ TRÊN CÙNG */}
      <div
        className="panel-header"
        style={{
          flexWrap: 'wrap',
          gap: 8,
          padding: '10px 14px',
          background: '#ffffff',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        {/* Left: Icon + Title + Live Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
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
            <Network size={19} />
          </div>
          <div>
            <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
              Sơ đồ tổ chức động
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
              <span>
                Tổng nhân sự: <strong style={{ color: 'var(--text-primary)' }}>{stats.total}</strong>
              </span>
              <span>•</span>
              <span style={{ color: '#b45309' }}>
                Đang ở công trình: <strong>{stats.onSite}</strong>
              </span>
              <span>•</span>
              <span style={{ color: '#4338ca' }}>
                Vị trí đang tuyển: <strong>{stats.vacant}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Search + Filters + View Mode + Admin Mode */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 28, height: 30, fontSize: 12 }}
              placeholder="Tìm tên, mã NV, chức danh (Enter)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
          </div>

          <select
            className="select"
            style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as 'all' | OrgDeptKey)}
          >
            <option value="all">Tất cả khối/phòng</option>
            {(Object.keys(DEPT_META) as OrgDeptKey[]).map((k) => (
              <option key={k} value={k}>
                {DEPT_META[k].label}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrgStatusKey)}
          >
            <option value="all">Tất cả trạng thái</option>
            {(Object.keys(STATUS_META) as OrgStatusKey[]).map((k) => (
              <option key={k} value={k}>
                {STATUS_META[k].label}
              </option>
            ))}
          </select>

          {/* View Mode Toggle */}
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
              <GitBranch size={13} /> Sơ đồ
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                border: 'none',
                padding: '5px 9px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'table' ? '#4f46e5' : 'transparent',
                color: viewMode === 'table' ? '#fff' : '#475569',
              }}
            >
              <Table2 size={13} /> Bảng dữ liệu
            </button>
          </div>

          {/* Admin Mode Toggle */}
          <button
            type="button"
            onClick={() => setAdminMode((v) => !v)}
            className="btn btn-sm"
            style={{
              height: 30,
              background: adminMode ? '#059669' : '#f1f5f9',
              color: adminMode ? '#ffffff' : '#334155',
              border: adminMode ? '1px solid #047857' : '1px solid var(--border-color)',
              fontWeight: 600,
            }}
          >
            <ShieldCheck size={14} /> Admin: {adminMode ? 'Bật' : 'Tắt'}
          </button>
        </div>
      </div>

      {/* E. BANNER CHẾ ĐỘ ADMIN */}
      {adminMode && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '9px 18px',
            background: '#ecfdf5',
            borderBottom: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: 12.5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={16} />
            <span>
              <strong>Chế độ Admin đang bật:</strong> Kéo-thả thẻ nhân sự lên thẻ quản lý mới để điều chuyển, bấm nút{' '}
              <strong>+</strong> cạnh thẻ để thêm nhanh cấp dưới, hoặc chỉnh sửa trực tiếp (đồng bộ 2 chiều với{' '}
              <code>hr_employees</code>).
            </span>
          </div>
          <button type="button" className="btn btn-sm" style={{ background: '#059669', color: '#fff' }} onClick={() => openCreateModal()}>
            <UserPlus size={14} /> Thêm nhân sự
          </button>
        </div>
      )}

      {/* B. KHU VỰC SƠ ĐỒ CÂY (ORG TREE CANVAS) */}
      {viewMode === 'tree' && (
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            height: 'calc(100vh - 235px)',
            minHeight: 520,
            backgroundColor: '#f8fafc',
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '18px 18px',
            overflow: 'hidden',
            userSelect: 'none',
          }}
        >
          {employees.length === 0 ? (
            <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
              Chưa có dữ liệu nhân sự trong `hr_employees`.
            </div>
          ) : (
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              style={{ cursor: dragState?.active ? 'grabbing' : 'grab', display: 'block' }}
              onClick={() => {
                setSelectedId(null);
              }}
            >
              <g ref={gRef}>
                {/* Orthogonal Elbow Links */}
                {links.map((lnk) => {
                  const isHighlighted =
                    selectedId !== null && reportingLineIds.has(lnk.sourceId) && reportingLineIds.has(lnk.targetId);
                  return (
                    <path
                      key={`${lnk.sourceId}-${lnk.targetId}`}
                      d={lnk.path}
                      fill="none"
                      stroke={isHighlighted ? '#4f46e5' : '#cbd5e1'}
                      strokeWidth={isHighlighted ? 2.6 : 1.6}
                      strokeLinejoin="round"
                    />
                  );
                })}

                {/* Employee Node Cards via foreignObject */}
                {nodes.map((node) => {
                  const emp = node.data;
                  const deptMeta = DEPT_META[emp.dept];
                  const statusMeta = STATUS_META[emp.status];
                  const isVacant = emp.status === 'vacant';
                  const isSelected = selectedId === emp.id;
                  const inReportingLine = reportingLineIds.has(emp.id);
                  const isMatched = !hasActiveFilter || matchesFilter(emp);
                  const isDropTarget = dragState?.active && dragState.hoverTargetId === emp.id;
                  const isBeingDragged = dragState?.active && dragState.draggingId === emp.id;

                  return (
                    <g
                      key={emp.id}
                      transform={`translate(${node.x - CARD_W / 2}, ${node.y - CARD_H / 2})`}
                      style={{
                        opacity: isBeingDragged ? 0.45 : isMatched ? 1 : 0.25,
                        transition: 'opacity 0.2s ease',
                      }}
                    >
                      <foreignObject width={CARD_W + 28} height={CARD_H + 20} style={{ overflow: 'visible' }}>
                        <div style={{ position: 'relative', width: CARD_W, height: CARD_H }}>
                          <div
                            data-org-card-id={emp.id}
                            onPointerDown={(ev) => {
                              if (!adminMode) return;
                              // Ignore clicks on buttons inside the card
                              if ((ev.target as HTMLElement).closest('button')) return;
                              ev.stopPropagation();
                              setDragState({
                                draggingId: emp.id,
                                startX: ev.clientX,
                                startY: ev.clientY,
                                currX: ev.clientX,
                                currY: ev.clientY,
                                active: false,
                                hoverTargetId: null,
                              });
                            }}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setSelectedId(emp.id);
                              setDrawerOpen(true);
                            }}
                            style={{
                              width: CARD_W,
                              height: CARD_H,
                              background: isDropTarget ? '#ecfdf5' : '#ffffff',
                              borderRadius: 12,
                              border: isDropTarget
                                ? '2px solid #059669'
                                : isSelected || inReportingLine
                                  ? '2px solid #4f46e5'
                                  : isVacant
                                    ? '1.5px dashed #818cf8'
                                    : '1px solid #e2e8f0',
                              boxShadow:
                                isSelected || inReportingLine
                                  ? '0 8px 24px rgba(79, 70, 229, 0.18)'
                                  : '0 3px 10px rgba(15, 23, 42, 0.06)',
                              overflow: 'hidden',
                              cursor: adminMode ? 'grab' : 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                            }}
                          >
                            {/* Top Dept Color Bar */}
                            <div style={{ height: 4, background: emp.deptColor || deptMeta.color, width: '100%' }} />

                            {/* Card Body */}
                            <div style={{ padding: '10px 12px 6px', display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1 }}>
                              {/* Avatar + Status Dot */}
                              <div style={{ position: 'relative', flexShrink: 0 }}>
                                <div
                                  style={{
                                    width: 38,
                                    height: 38,
                                    borderRadius: '50%',
                                    background: isVacant ? '#eef2ff' : deptMeta.bg,
                                    color: isVacant ? '#4f46e5' : deptMeta.badgeText,
                                    border: isVacant ? '1.5px dashed #818cf8' : 'none',
                                    display: 'grid',
                                    placeItems: 'center',
                                    fontWeight: 700,
                                    fontSize: 13.5,
                                  }}
                                >
                                  {getInitials(emp.name, emp.status)}
                                </div>
                                <span
                                  title={statusMeta.label}
                                  style={{
                                    position: 'absolute',
                                    right: 0,
                                    bottom: 0,
                                    width: 10,
                                    height: 10,
                                    borderRadius: '50%',
                                    background: statusMeta.dot,
                                    border: '2px solid #ffffff',
                                  }}
                                />
                              </div>

                              {/* Name, Title, Tag, ID */}
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div
                                  style={{
                                    fontWeight: 700,
                                    fontSize: 13,
                                    color: '#0f172a',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                  title={emp.name}
                                >
                                  {emp.name}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11.5,
                                    color: '#475569',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    marginTop: 1,
                                  }}
                                  title={emp.title}
                                >
                                  {emp.title}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                                  <span
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: 600,
                                      padding: '2px 7px',
                                      borderRadius: 999,
                                      background: deptMeta.bg,
                                      color: deptMeta.badgeText,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      maxWidth: 118,
                                    }}
                                  >
                                    {deptMeta.label}
                                  </span>
                                  <span className="mono" style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 600 }}>
                                    {emp.id}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Bottom Badge: Direct / Total Subordinates */}
                            <div
                              style={{
                                height: 24,
                                borderTop: '1px solid #f1f5f9',
                                background: '#f8fafc',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '0 10px',
                                fontSize: 11,
                                color: '#64748b',
                              }}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <span
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    background: statusMeta.dot,
                                  }}
                                />
                                {statusMeta.label}
                              </span>

                              {node.directCount > 0 && (
                                <button
                                  type="button"
                                  onClick={(ev) => toggleCollapse(emp.id, ev)}
                                  title={node.hasHiddenChildren ? 'Mở rộng nhánh' : 'Thu gọn nhánh'}
                                  style={{
                                    border: 'none',
                                    background: node.hasHiddenChildren ? '#e0e7ff' : '#e2e8f0',
                                    color: node.hasHiddenChildren ? '#3730a3' : '#334155',
                                    borderRadius: 999,
                                    padding: '1px 7px',
                                    fontSize: 10.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                  }}
                                >
                                  {node.directCount} / {node.totalSubCount}{' '}
                                  {node.hasHiddenChildren ? <ChevronDown size={11} /> : <ChevronUp size={11} />}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Admin Mode: Quick "+" button on right side of card */}
                          {adminMode && (
                            <button
                              type="button"
                              title={`Thêm cấp dưới trực tiếp cho ${emp.name}`}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                openCreateModal(emp.id);
                              }}
                              style={{
                                position: 'absolute',
                                right: -12,
                                top: '50%',
                                transform: 'translateY(-50%)',
                                width: 24,
                                height: 24,
                                borderRadius: '50%',
                                background: '#059669',
                                color: '#ffffff',
                                border: '2px solid #ffffff',
                                boxShadow: '0 2px 6px rgba(5, 150, 105, 0.35)',
                                display: 'grid',
                                placeItems: 'center',
                                cursor: 'pointer',
                                zIndex: 5,
                              }}
                            >
                              <Plus size={13} />
                            </button>
                          )}
                        </div>
                      </foreignObject>
                    </g>
                  );
                })}
              </g>
            </svg>
          )}

          {/* Floating Drag Ghost Card */}
          {dragState?.active && (
            <div
              style={{
                position: 'fixed',
                left: dragState.currX + 12,
                top: dragState.currY + 12,
                zIndex: 999,
                pointerEvents: 'none',
                background: '#ffffff',
                border: '2px solid #059669',
                borderRadius: 10,
                padding: '8px 12px',
                boxShadow: '0 10px 25px rgba(15, 23, 42, 0.2)',
                fontSize: 12.5,
                fontWeight: 600,
                color: '#0f172a',
              }}
            >
              Đang điều chuyển: {empMap.get(dragState.draggingId)?.name}
            </div>
          )}

          {/* Bottom-Left Floating Controls */}
          <div
            style={{
              position: 'absolute',
              left: 16,
              bottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(6px)',
              border: '1px solid var(--border-color)',
              borderRadius: 10,
              padding: 5,
              boxShadow: '0 6px 20px rgba(15, 23, 42, 0.1)',
              flexWrap: 'wrap',
              maxWidth: 'calc(100% - 32px)',
            }}
          >
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => zoomBy(0.82)} title="Thu nhỏ">
              <Minus size={14} />
            </button>
            <span className="mono" style={{ fontSize: 12, fontWeight: 700, padding: '0 6px', minWidth: 44, textAlign: 'center' }}>
              {zoomPct}%
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => zoomBy(1.22)} title="Phóng to">
              <Plus size={14} />
            </button>
            <div style={{ width: 1, height: 20, background: 'var(--border-color)', margin: '0 2px' }} />
            <button type="button" className="btn btn-secondary btn-sm" onClick={fitToScreen} title="Vừa màn hình">
              <Maximize2 size={13} /> Fit
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={expandAll} title="Mở rộng toàn bộ">
              <Expand size={13} /> Mở hết
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={collapseToTwoLevels} title="Thu gọn về 2 cấp">
              <Layers size={13} /> 2 cấp
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setOrientation((o) => (o === 'V' ? 'H' : 'V'))}
              title="Đổi hướng sơ đồ Dọc / Ngang"
            >
              {orientation === 'V' ? <ArrowDownUp size={13} /> : <ArrowLeftRight size={13} />}
              {orientation === 'V' ? 'Dọc' : 'Ngang'}
            </button>
          </div>
        </div>
      )}

      {/* D. TAB BẢNG DỮ LIỆU (TABLE VIEW) */}
      {viewMode === 'table' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 18px',
              background: '#f8fafc',
              borderBottom: '1px solid var(--border-color)',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredEmployees.length}</strong> / {employees.length} nhân sự (đồng bộ trực tiếp với{' '}
              <code>hr_employees</code>)
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => copyText(JSON.stringify(filteredEmployees, null, 2), 'JSON nhân sự')}
              >
                <Copy size={13} /> Copy JSON
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openCreateModal()}>
                <Plus size={14} /> Thêm dòng mới
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Họ tên</th>
                  <th>Chức danh</th>
                  <th>Khối / Phòng</th>
                  <th>Quản lý trực tiếp</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => {
                  const deptMeta = DEPT_META[emp.dept];
                  const statusMeta = STATUS_META[emp.status];
                  const mgr = emp.manager_id ? empMap.get(emp.manager_id) : null;
                  return (
                    <tr key={emp.id}>
                      <td className="mono" style={{ fontWeight: 700 }}>{emp.id}</td>
                      <td style={{ fontWeight: 600 }}>{emp.name}</td>
                      <td>{emp.title}</td>
                      <td>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: deptMeta.bg,
                            color: deptMeta.badgeText,
                          }}
                        >
                          {deptMeta.label}
                        </span>
                      </td>
                      <td>{mgr ? `${mgr.id} — ${mgr.name}` : '— (Cấp cao nhất)'}</td>
                      <td>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: statusMeta.badgeBg,
                            color: statusMeta.badgeColor,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusMeta.dot }} />
                          {statusMeta.label}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => focusEmployee(emp.id, true)}
                          >
                            <Network size={13} /> Xem sơ đồ
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Không có nhân sự nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* C. NGĂN CHI TIẾT TRƯỢT BÊN PHẢI (SIDE DRAWER) */}
      {drawerOpen && selectedEmp && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 390,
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
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: DEPT_META[selectedEmp.dept].bg,
                    color: DEPT_META[selectedEmp.dept].badgeText,
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 800,
                    fontSize: 16,
                    flexShrink: 0,
                  }}
                >
                  {getInitials(selectedEmp.name, selectedEmp.status)}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{selectedEmp.name}</h3>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{selectedEmp.title}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: DEPT_META[selectedEmp.dept].bg,
                        color: DEPT_META[selectedEmp.dept].badgeText,
                      }}
                    >
                      {DEPT_META[selectedEmp.dept].label}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: STATUS_META[selectedEmp.status].badgeBg,
                        color: STATUS_META[selectedEmp.status].badgeColor,
                      }}
                    >
                      {STATUS_META[selectedEmp.status].label}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* 2 ô chỉ số */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Cấp dưới trực tiếp</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#4f46e5', marginTop: 2 }}>
                  {selectedCounts.direct}
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Tổng quy mô nhánh</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#059669', marginTop: 2 }}>
                  {selectedCounts.total}
                </div>
              </div>
            </div>

            {/* Thông tin liên hệ */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Thông tin &amp; Liên hệ
              </div>
              <div style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Mã nhân viên</span>
                <strong className="mono">{selectedEmp.id}</strong>
              </div>
              <div style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={13} /> SĐT / Zalo
                </span>
                <button
                  type="button"
                  onClick={() => copyText(selectedEmp.phone || 'Chưa cập nhật', 'SĐT')}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  {selectedEmp.phone || '—'} <Copy size={12} color="#64748b" />
                </button>
              </div>
              <div style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={13} /> Email
                </span>
                <button
                  type="button"
                  onClick={() => copyText(selectedEmp.email || 'Chưa cập nhật', 'Email')}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 600, color: '#4f46e5', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  {selectedEmp.email || '—'} <Copy size={12} color="#64748b" />
                </button>
              </div>
              <div style={{ fontSize: 13, paddingTop: 4 }}>
                <div style={{ color: 'var(--text-secondary)', marginBottom: 3 }}>Quyền phê duyệt / Vai trò</div>
                <div style={{ background: '#f8fafc', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: 12.5 }}>
                  {selectedEmp.approval}
                </div>
              </div>
            </div>

            {/* Báo cáo trực tiếp cho */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Báo cáo trực tiếp cho
              </div>
              {selectedManager ? (
                <button
                  type="button"
                  onClick={() => focusEmployee(selectedManager.id, true)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border-color)',
                    background: '#f8fafc',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{selectedManager.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{selectedManager.title}</div>
                  </div>
                  <span className="mono" style={{ fontSize: 11.5, color: '#4f46e5', fontWeight: 700 }}>
                    {selectedManager.id}
                  </span>
                </button>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Cấp cao nhất (Không có quản lý cấp trên)</div>
              )}
            </div>

            {/* Dự án đang phụ trách */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Dự án đang phụ trách
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedEmp.projects.length > 0 ? (
                  selectedEmp.projects.map((p) => (
                    <span
                      key={p}
                      style={{
                        fontSize: 12,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: '#eef2ff',
                        color: '#3730a3',
                        fontWeight: 600,
                      }}
                    >
                      <Building2 size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                      {p}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa gắn dự án cụ thể</span>
                )}
              </div>
            </div>

            {/* Cấp dưới trực tiếp */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Cấp dưới trực tiếp ({selectedDirectReports.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedDirectReports.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => focusEmployee(sub.id, true)}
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
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 12.5 }}>{sub.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{sub.title}</div>
                    </div>
                    <Users size={13} color="#64748b" />
                  </button>
                ))}
                {selectedDirectReports.length === 0 && (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa có nhân sự trực thuộc.</span>
                )}
              </div>
            </div>
          </div>

          {/* Drawer Footer */}
          <div
            style={{
              padding: 14,
              borderTop: '1px solid var(--border-color)',
              background: '#f8fafc',
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => openCreateModal(selectedEmp.id)}>
              <UserPlus size={13} /> Thêm cấp dưới
            </button>
            {selectedEmp.manager_id && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
                onClick={() =>
                  setConfirmModal({
                    type: 'delete',
                    emp: selectedEmp,
                    directReportsCount: selectedDirectReports.length,
                    parentManagerName: selectedManager?.name ?? 'Cấp trên',
                  })
                }
              >
                <Trash2 size={13} /> Xóa
              </button>
            )}
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA NHÂN SỰ */}
      {editModal?.open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 90,
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 14,
              width: '100%',
              maxWidth: 520,
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm nhân sự / vị trí mới' : `Chỉnh sửa: ${editModal.name}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveModal} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>Họ tên hoặc Tên vị trí đang tuyển *</label>
                <input
                  className="input"
                  value={editModal.name}
                  onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                  required
                  placeholder="VD: Trần Minh Anh hoặc [Tuyển] KTS Nội thất"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Phòng ban / Khối</label>
                  <select
                    className="select"
                    value={editModal.deptId}
                    onChange={(e) => setEditModal({ ...editModal, deptId: e.target.value })}
                  >
                    {specData.departments.map((d) => (
                      <option key={d.dept_id} value={d.dept_id}>
                        {d.dept_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Chức danh</label>
                  <select
                    className="select"
                    value={editModal.positionId}
                    onChange={(e) => setEditModal({ ...editModal, positionId: e.target.value })}
                  >
                    {specData.positions.map((p) => (
                      <option key={p.position_id} value={p.position_id}>
                        {p.position_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Quản lý trực tiếp</label>
                  <select
                    className="select"
                    value={editModal.managerId}
                    onChange={(e) => setEditModal({ ...editModal, managerId: e.target.value })}
                  >
                    <option value="">— Cấp cao nhất (Root) —</option>
                    {employees
                      .filter((e) => e.id !== editModal.empId)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.id} — {e.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="field">
                  <label>Trạng thái</label>
                  <select
                    className="select"
                    value={editModal.status}
                    onChange={(e) => setEditModal({ ...editModal, status: e.target.value })}
                  >
                    <option value="ACTIVE">Đang làm việc (ACTIVE)</option>
                    <option value="PROBATION">Thử việc (PROBATION)</option>
                    <option value="ON_SITE">Đi công trình (ON_SITE)</option>
                    <option value="ON_LEAVE">Nghỉ phép (ON_LEAVE)</option>
                    <option value="VACANT">Vị trí đang tuyển (VACANT)</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Số điện thoại / Zalo</label>
                  <input
                    className="input"
                    value={editModal.phone}
                    onChange={(e) => setEditModal({ ...editModal, phone: e.target.value })}
                    placeholder="090xxxxxxx"
                  />
                </div>
                <div className="field">
                  <label>Email</label>
                  <input
                    className="input"
                    value={editModal.email}
                    onChange={(e) => setEditModal({ ...editModal, email: e.target.value })}
                    placeholder="ten@noithat-erp.vn"
                  />
                </div>
              </div>
              <div className="field">
                <label>Quyền phê duyệt / Vai trò chính</label>
                <input
                  className="input"
                  value={editModal.approval}
                  onChange={(e) => setEditModal({ ...editModal, approval: e.target.value })}
                  placeholder="VD: Phê duyệt bản vẽ 3D & BOQ"
                />
              </div>
              <div className="field">
                <label>Dự án đang phụ trách (cách nhau bởi dấu phẩy)</label>
                <input
                  className="input"
                  value={editModal.projectsText}
                  onChange={(e) => setEditModal({ ...editModal, projectsText: e.target.value })}
                  placeholder="VD: Villa Sala, Penthouse Landmark 81"
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busyAction}>
                  {busyAction ? 'Đang lưu...' : 'Lưu & Đồng bộ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN (KHÔNG DÙNG CONFIRM MẶC ĐỊNH) */}
      {confirmModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 95,
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 440, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>
              {confirmModal.type === 'reassign' ? 'Xác nhận điều chuyển nhân sự' : 'Xác nhận xóa nhân sự'}
            </h3>
            {confirmModal.type === 'reassign' ? (
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
                Bạn có muốn điều chuyển <strong>{confirmModal.emp.name}</strong> ({confirmModal.emp.id}) sang báo cáo trực tiếp cho{' '}
                <strong>{confirmModal.newManager.name}</strong> ({confirmModal.newManager.id})? Hệ thống sẽ tự động cập nhật{' '}
                <code>manager_id</code> trong <code>hr_employees</code>.
              </p>
            ) : (
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
                Bạn chắc chắn muốn xóa <strong>{confirmModal.emp.name}</strong> khỏi Sơ đồ tổ chức?
                {confirmModal.directReportsCount > 0 && (
                  <>
                    <br />
                    <span style={{ color: '#b45309', fontWeight: 600 }}>
                      Lưu ý: {confirmModal.directReportsCount} cấp dưới trực tiếp sẽ được chuyển tự động lên dưới quyền{' '}
                      {confirmModal.parentManagerName}.
                    </span>
                  </>
                )}
              </p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmModal(null)}>
                Hủy
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  background: confirmModal.type === 'delete' ? '#dc2626' : '#059669',
                  color: '#ffffff',
                }}
                disabled={busyAction}
                onClick={handleConfirmSubmit}
              >
                {busyAction ? 'Đang xử lý...' : confirmModal.type === 'delete' ? 'Xác nhận xóa' : 'Xác nhận điều chuyển'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST THÔNG BÁO TRONG TRANG */}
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
