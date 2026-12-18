'use client';
// 02. Quản lý Đơn hàng Gia công (OEM) — Tùy biến công đoạn & số lượng máy + Tiến độ từng trạm
import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Cpu, Factory, Plus, Settings2, Trash2, Wrench } from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import { Drawer, Field, KpiGrid, Modal, PageHeader, Pill, SectionTitle, gridForm } from '@/features/crm/crmUi';
import {
  DEFAULT_STATION_TEMPLATES,
  PHASE_LABEL,
  type OrderItemStatus,
  type OrderStationStep,
  type ProcessingOrder,
  type ProcessingOrderItem,
  type ProdDb,
  type ProdOrderPhase,
  type ProdSubKey,
} from './prod.types';
import { nextProdCode, orderProgressPct, prodUid, updateStationProgress } from './prodApiService';

const calcDaysBetween = (start: string, end: string): number => {
  if (!start || !end) return 1;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.max(1, Math.round((e - s) / 86_400_000) + 1);
};

interface StationDraft {
  stationCode: string;
  stationName: string;
  enabled: boolean;
  machineCount: number;
  machinesUsed: string;
  operatorGroup: string;
}

export default function ProductionOrdersModule({
  db,
  update,
  onNavigate,
  toast,
}: {
  db: ProdDb;
  update: (fn: (d: ProdDb) => ProdDb) => void;
  onNavigate: (sub: ProdSubKey) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [q, setQ] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<'ALL' | ProdOrderPhase>('ALL');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProcessingOrder | null>(null);

  // Create form state
  const [customerName, setCustomerName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [materialSpec, setMaterialSpec] = useState('MDF CARB P2 17mm + Chỉ PVC 1mm');
  const [totalSheets, setTotalSheets] = useState(100);
  const [totalParts, setTotalParts] = useState(400);
  const [priority, setPriority] = useState<ProcessingOrder['priority']>('HIGH');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10));
  const [cncEngineer, setCncEngineer] = useState('Nguyễn Minh Tuấn');
  const [note, setNote] = useState('');
  const [stationDrafts, setStationDrafts] = useState<StationDraft[]>(() =>
    DEFAULT_STATION_TEMPLATES.map((t) => ({
      stationCode: t.stationCode,
      stationName: t.stationName,
      enabled: true,
      machineCount: t.defaultMachines,
      machinesUsed: `${t.stationCode}-01`,
      operatorGroup: t.operatorGroup,
    })),
  );
  const [customStationName, setCustomStationName] = useState('');
  const [addStationName, setAddStationName] = useState('');

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.orders.filter(
      (o) =>
        (phaseFilter === 'ALL' || o.phase === phaseFilter) &&
        (!s || `${o.code} ${o.customerName} ${o.projectName} ${o.materialSpec}`.toLowerCase().includes(s)),
    );
  }, [db.orders, q, phaseFilter]);

  const detailOrder = db.orders.find((o) => o.id === detailId) ?? null;

  const createOrder = () => {
    if (!customerName.trim() || !projectName.trim()) {
      return toast('Vui lòng nhập Tên khách hàng và Tên đơn gia công', 'error');
    }
    const activeDrafts = stationDrafts.filter((s) => s.enabled);
    if (activeDrafts.length === 0) {
      return toast('Đơn gia công phải có ít nhất 1 công đoạn', 'error');
    }

    const code = nextProdCode('GC-2026', db.orders.map((o) => o.code));
    const stations: OrderStationStep[] = activeDrafts.map((s, idx) => ({
      id: prodUid('st'),
      stationCode: s.stationCode,
      stationName: s.stationName,
      orderIndex: idx + 1,
      machineCount: Math.max(1, s.machineCount),
      machinesUsed: s.machinesUsed,
      operatorGroup: s.operatorGroup,
      targetQty: Math.max(1, totalParts),
      completedQty: 0,
      defectQty: 0,
      status: 'WAITING',
    }));

    const newOrder: ProcessingOrder = {
      id: prodUid('po'),
      code,
      customerName: customerName.trim(),
      projectName: projectName.trim(),
      materialSpec: materialSpec.trim(),
      totalSheets: Math.max(1, totalSheets),
      totalParts: Math.max(1, totalParts),
      phase: 'WAIT_CNC',
      priority,
      dueDate,
      cncEngineer: cncEngineer.trim(),
      cncStatus: 'PENDING',
      cncNotes: '',
      cncFiles: [],
      stations,
      createdAt: new Date().toISOString().slice(0, 10),
      note: note.trim(),
    };

    update((d) => ({ ...d, orders: [newOrder, ...d.orders] }));
    toast(`Đã tạo đơn ${code} (${stations.length} công đoạn) → Chờ Kỹ thuật CNC`);
    setCreateOpen(false);
    setCustomerName('');
    setProjectName('');
    setNote('');
  };

  const addCustomStationToDraft = () => {
    if (!customStationName.trim()) return;
    const code = customStationName.trim().slice(0, 6).toUpperCase().replace(/\s+/g, '');
    setStationDrafts((p) => [
      ...p,
      {
        stationCode: code,
        stationName: customStationName.trim(),
        enabled: true,
        machineCount: 1,
        machinesUsed: `${code}-01`,
        operatorGroup: `Tổ ${customStationName.trim()}`,
      },
    ]);
    setCustomStationName('');
  };

  const addStationToOrder = (order: ProcessingOrder) => {
    if (!addStationName.trim()) return;
    const code = addStationName.trim().slice(0, 6).toUpperCase().replace(/\s+/g, '');
    const step: OrderStationStep = {
      id: prodUid('st'),
      stationCode: code,
      stationName: addStationName.trim(),
      orderIndex: order.stations.length + 1,
      machineCount: 1,
      machinesUsed: `${code}-01`,
      operatorGroup: `Tổ ${addStationName.trim()}`,
      targetQty: order.totalParts,
      completedQty: 0,
      defectQty: 0,
      status: 'WAITING',
    };
    update((d) => ({
      ...d,
      orders: d.orders.map((o) => (o.id === order.id ? { ...o, stations: [...o.stations, step] } : o)),
    }));
    setAddStationName('');
    toast(`Đã thêm công đoạn "${step.stationName}" cho ${order.code}`);
  };

  const confirmDeleteOrder = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    update((d) => ({
      ...d,
      orders: d.orders.filter((o) => o.id !== target.id),
    }));
    if (detailId === target.id) setDetailId(null);
    setDeleteTarget(null);
    toast(`Đã xóa đơn gia công ${target.code}`);
  };

  const updateOrderItem = (orderId: string, itemId: string, patch: Partial<ProcessingOrderItem>) => {
    update((d) => ({
      ...d,
      orders: d.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextItems = (o.items ?? []).map((it) => {
          if (it.id !== itemId) return it;
          const merged = { ...it, ...patch };
          if (patch.startDate !== undefined || patch.endDate !== undefined) {
            merged.days = calcDaysBetween(merged.startDate, merged.endDate);
          }
          if (patch.status === 'DONE' && patch.percentDone === undefined) {
            merged.percentDone = 100;
          }
          return merged;
        });
        return { ...o, items: nextItems };
      }),
    }));
  };

  const addOrderItem = (order: ProcessingOrder) => {
    const existing = order.items ?? [];
    const lastWbsNum = existing.reduce((max, it) => {
      const n = Number(it.wbs);
      return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    const today = new Date().toISOString().slice(0, 10);
    const newItem: ProcessingOrderItem = {
      id: prodUid('itm'),
      wbs: String(lastWbsNum ? lastWbsNum + 1 : existing.length + 1),
      po: existing[0]?.po || order.code,
      itemCode: '',
      batch: existing[existing.length - 1]?.batch || '1',
      setQty: 0,
      sheets: 0,
      edgeMeters: 0,
      qualityQty: 0,
      status: 'PENDING',
      startDate: today,
      endDate: order.dueDate || today,
      days: calcDaysBetween(today, order.dueDate || today),
      percentDone: 0,
    };
    update((d) => ({
      ...d,
      orders: d.orders.map((o) => (o.id === order.id ? { ...o, items: [...(o.items ?? []), newItem] } : o)),
    }));
    toast(`Đã thêm dòng WBS ${newItem.wbs} vào ${order.code}`);
  };

  const removeOrderItem = (orderId: string, itemId: string) => {
    update((d) => ({
      ...d,
      orders: d.orders.map((o) => (o.id === orderId ? { ...o, items: (o.items ?? []).filter((it) => it.id !== itemId) } : o)),
    }));
  };

  return (
    <>
      <PageHeader
        icon={<Factory size={18} />}
        color="#454CF2"
        title="02. Quản lý Đơn hàng Gia công (OEM)"
        subtitle="Tiếp nhận → Kỹ thuật CNC → Sản xuất qua các trạm (tùy biến số công đoạn & số máy)"
        search={q}
        onSearch={setQ}
        filters={
          <select className="select" value={phaseFilter} onChange={(e) => setPhaseFilter(e.target.value as typeof phaseFilter)}>
            <option value="ALL">Tất cả giai đoạn</option>
            {Object.entries(PHASE_LABEL).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        }
        onExportCsv={() => exportCsv('don-hang-gia-cong', rows, [
          { header: 'Mã đơn', value: (o) => o.code }, { header: 'Khách hàng', value: (o) => o.customerName },
          { header: 'Đơn hàng', value: (o) => o.projectName }, { header: 'Vật liệu', value: (o) => o.materialSpec },
          { header: 'Số tấm', value: (o) => o.totalSheets }, { header: 'Số chi tiết', value: (o) => o.totalParts },
          { header: 'Số công đoạn', value: (o) => o.stations.length }, { header: 'Tiến độ %', value: (o) => orderProgressPct(o) },
          { header: 'Giai đoạn', value: (o) => PHASE_LABEL[o.phase].label },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON đơn gia công' : 'Không copy được')}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}><Plus size={14} /> Tạo đơn gia công</button>}
      />

      <KpiGrid items={[
        { label: 'Tổng đơn gia công', value: String(db.orders.length), sub: `${db.orders.reduce((s, o) => s + o.totalParts, 0).toLocaleString('vi-VN')} chi tiết`, icon: <Factory size={16} /> },
        { label: 'Chờ Kỹ thuật CNC', value: String(db.orders.filter((o) => o.phase === 'WAIT_CNC').length), sub: 'Chưa xuất DXF / Nesting', color: '#64748b', icon: <Cpu size={16} /> },
        { label: 'Đang chạy trên trạm', value: String(db.orders.filter((o) => o.phase === 'IN_PRODUCTION').length), sub: 'Đang gia công qua các máy', color: '#454CF2', icon: <Wrench size={16} /> },
        { label: 'Hoàn tất đóng kiện', value: String(db.orders.filter((o) => o.phase === 'COMPLETED').length), sub: 'Sẵn sàng giao / nhập kho', color: '#059669', icon: <CheckCircle2 size={16} /> },
      ]} />

      {/* Smart Order Cards with Horizontal Pipeline Stepper */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {rows.map((o) => {
          const pct = orderProgressPct(o);
          const ph = PHASE_LABEL[o.phase];
          const totalMachines = o.stations.reduce((s, st) => s + st.machineCount, 0);
          return (
            <div key={o.id} className="panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontWeight: 800, fontSize: 14, color: '#454CF2' }}>{o.code}</span>
                    <Pill text={ph.label} color={ph.color} />
                    <Pill text={o.priority === 'URGENT' ? 'Khẩn cấp' : o.priority === 'HIGH' ? 'Ưu tiên cao' : 'Bình thường'} color={o.priority === 'URGENT' ? '#dc2626' : o.priority === 'HIGH' ? '#d97706' : '#64748b'} />
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{o.stations.length} công đoạn • {totalMachines} lượt máy</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>{o.projectName}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    Khách: <b>{o.customerName}</b> • {o.materialSpec} • <b>{o.totalSheets}</b> tấm / <b>{o.totalParts}</b> chi tiết • Hạn giao: <b>{o.dueDate}</b>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ textAlign: 'right', marginRight: 6 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Tiến độ tổng</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: pct >= 100 ? '#059669' : '#454CF2' }}>{pct}%</div>
                  </div>
                  {o.phase === 'WAIT_CNC' && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('prod_cnc')}>
                      <Cpu size={13} /> Làm file CNC
                    </button>
                  )}
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setDetailId(o.id)}>
                    <Settings2 size={13} /> Điều độ &amp; Cập nhật trạm
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ color: '#dc2626', borderColor: '#fecaca' }}
                    title={`Xóa đơn ${o.code}`}
                    onClick={() => setDeleteTarget(o)}
                  >
                    <Trash2 size={13} /> Xóa
                  </button>
                </div>
              </div>

              {/* Horizontal Station Pipeline Stepper */}
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4, alignItems: 'stretch' }}>
                {o.stations.map((st, idx) => {
                  const stPct = st.targetQty ? Math.round((st.completedQty / st.targetQty) * 100) : 0;
                  const stColor = st.status === 'DONE' ? '#059669' : st.status === 'RUNNING' ? '#454CF2' : '#94a3b8';
                  return (
                    <React.Fragment key={st.id}>
                      <div
                        onClick={() => setDetailId(o.id)}
                        style={{
                          flex: '1 1 130px',
                          minWidth: 128,
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: `1px solid ${st.status === 'RUNNING' ? '#454CF2' : 'var(--border-color)'}`,
                          background: st.status === 'DONE' ? '#ecfdf5' : st.status === 'RUNNING' ? '#eef2ff' : '#f8fafc',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 700, color: stColor }}>
                          <span>{idx + 1}. {st.stationName}</span>
                          <span>{stPct}%</span>
                        </div>
                        <div style={{ height: 5, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                          <div style={{ width: `${stPct}%`, height: '100%', background: stColor }} />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {st.completedQty}/{st.targetQty} • <b>{st.machineCount} máy</b>
                        </div>
                      </div>
                      {idx < o.stations.length - 1 && (
                        <div style={{ display: 'grid', placeItems: 'center', color: '#cbd5e1', flexShrink: 0 }}>
                          <ArrowRight size={14} />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Tạo đơn gia công mới (Dynamic Routing + Machine Count) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        width={860}
        title="Tạo đơn hàng gia công mới (Tùy biến công đoạn & máy)"
        footer={<><button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Hủy</button><button type="button" className="btn btn-primary" onClick={createOrder}>Tạo đơn → Chờ Kỹ thuật CNC</button></>}
      >
        <SectionTitle>Thông tin đơn hàng gia công</SectionTitle>
        <div style={gridForm}>
          <Field label="Khách hàng / Đối tác *"><input className="input" placeholder="VD: Fursys Vina, Gỗ Cana..." value={customerName} onChange={(e) => setCustomerName(e.target.value)} /></Field>
          <Field label="Tên đơn hàng / hạng mục *"><input className="input" placeholder="VD: Gia công 500 cánh tủ bếp..." value={projectName} onChange={(e) => setProjectName(e.target.value)} /></Field>
          <Field label="Quy cách vật liệu" span><input className="input" value={materialSpec} onChange={(e) => setMaterialSpec(e.target.value)} /></Field>
          <Field label="Tổng số tấm ván"><input className="input" type="number" min={1} value={totalSheets} onChange={(e) => setTotalSheets(Number(e.target.value))} /></Field>
          <Field label="Tổng số chi tiết"><input className="input" type="number" min={1} value={totalParts} onChange={(e) => setTotalParts(Number(e.target.value))} /></Field>
          <Field label="Mức độ ưu tiên"><select className="select" value={priority} onChange={(e) => setPriority(e.target.value as ProcessingOrder['priority'])}><option value="URGENT">Khẩn cấp</option><option value="HIGH">Ưu tiên cao</option><option value="NORMAL">Bình thường</option></select></Field>
          <Field label="Hạn giao hàng"><input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
          <Field label="Kỹ thuật CNC phụ trách"><input className="input" value={cncEngineer} onChange={(e) => setCncEngineer(e.target.value)} /></Field>
          <Field label="Ghi chú"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>

        <SectionTitle>Tùy biến công đoạn &amp; Số lượng máy sử dụng</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {stationDrafts.map((st, idx) => (
            <div key={`${st.stationCode}_${idx}`} style={{ display: 'grid', gridTemplateColumns: '28px 140px 100px 1fr', gap: 8, alignItems: 'center', padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', background: st.enabled ? '#fff' : '#f8fafc', opacity: st.enabled ? 1 : 0.6 }}>
              <input type="checkbox" checked={st.enabled} onChange={(e) => setStationDrafts((p) => p.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x)))} />
              <b style={{ fontSize: 13 }}>{st.stationName}</b>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <input className="input" style={{ width: 58, height: 30 }} type="number" min={1} max={10} disabled={!st.enabled} value={st.machineCount} onChange={(e) => setStationDrafts((p) => p.map((x, i) => (i === idx ? { ...x, machineCount: Number(e.target.value) } : x)))} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>máy</span>
              </div>
              <input className="input" style={{ height: 30 }} disabled={!st.enabled} placeholder="Mã máy sử dụng..." value={st.machinesUsed} onChange={(e) => setStationDrafts((p) => p.map((x, i) => (i === idx ? { ...x, machinesUsed: e.target.value } : x)))} />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="input" style={{ flex: 1 }} placeholder="Thêm công đoạn khác (vd: Sơn PU 2K, Phay CNC 3D)..." value={customStationName} onChange={(e) => setCustomStationName(e.target.value)} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={addCustomStationToDraft}><Plus size={13} /> Thêm công đoạn</button>
        </div>
      </Modal>

      {/* Drawer Điều độ & Cập nhật tiến độ trạm */}
      <Drawer
        open={!!detailOrder}
        onClose={() => setDetailId(null)}
        width={1160}
        title={detailOrder ? `Điều độ công đoạn • ${detailOrder.code} (${detailOrder.customerName})` : ''}
      >
        {detailOrder && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{detailOrder.projectName}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kỹ thuật CNC: <b>{detailOrder.cncEngineer}</b> • {detailOrder.materialSpec}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {detailOrder.phase !== 'IN_PRODUCTION' && detailOrder.phase !== 'COMPLETED' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      update((d) => ({
                        ...d,
                        orders: d.orders.map((o) =>
                          o.id === detailOrder.id
                            ? {
                                ...o,
                                phase: 'IN_PRODUCTION',
                                cncStatus: 'APPROVED',
                                stations: o.stations.map((s, idx) => (idx === 0 && s.status === 'WAITING' ? { ...s, status: 'RUNNING' } : s)),
                              }
                            : o,
                        ),
                      }));
                      toast(`Đã đẩy ${detailOrder.code} xuống sản xuất`);
                    }}
                  >
                    Đẩy xuống Sản xuất ngay →
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ color: '#dc2626', borderColor: '#fecaca' }}
                  onClick={() => setDeleteTarget(detailOrder)}
                >
                  <Trash2 size={13} /> Xóa đơn
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <SectionTitle>Chi tiết hạng mục đơn hàng (WBS • PO • Mã Hàng • Đợt)</SectionTitle>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => addOrderItem(detailOrder)}>
                <Plus size={13} /> Thêm dòng WBS
              </button>
            </div>
            <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8, overflowX: 'auto' }}>
              <table className="erp-table" style={{ minWidth: 1020 }}>
                <thead>
                  <tr>
                    <th style={{ width: 58 }}>WBS</th>
                    <th style={{ minWidth: 175 }}>PO</th>
                    <th style={{ width: 90 }}>Mã Hàng</th>
                    <th style={{ width: 64 }}>Đợt</th>
                    <th style={{ width: 78 }}>Set</th>
                    <th style={{ width: 82 }}>Tấm ván</th>
                    <th style={{ width: 88 }}>M Chỉ</th>
                    <th style={{ width: 88 }}>Quality</th>
                    <th style={{ width: 132 }}>Status</th>
                    <th style={{ width: 122 }}>Start</th>
                    <th style={{ width: 122 }}>End</th>
                    <th style={{ width: 64 }}>Days</th>
                    <th style={{ width: 72 }}>% Done</th>
                    <th style={{ width: 42 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {(detailOrder.items ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={14} style={{ textAlign: 'center', padding: 16, color: 'var(--text-muted)', fontSize: 12.5 }}>
                        Chưa có dòng chi tiết WBS/PO nào. Bấm <b>+ Thêm dòng WBS</b> để nhập danh sách mã hàng theo đợt.
                      </td>
                    </tr>
                  ) : (
                    (detailOrder.items ?? []).map((it) => {
                      const statusBg = it.status === 'DONE' ? '#dcfce7' : it.status === 'IN_PRODUCTION' ? '#fef9c3' : '#f1f5f9';
                      const statusColor = it.status === 'DONE' ? '#166534' : it.status === 'IN_PRODUCTION' ? '#854d0e' : '#475569';
                      return (
                        <tr key={it.id}>
                          <td>
                            <input
                              className="input mono"
                              style={{ width: 48, height: 28, padding: '0 6px', color: '#dc2626', fontWeight: 700 }}
                              value={it.wbs}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { wbs: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="input mono"
                              style={{ width: '100%', minWidth: 165, height: 28, padding: '0 6px', fontWeight: 600 }}
                              value={it.po}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { po: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="input mono"
                              style={{ width: 78, height: 28, padding: '0 6px', textAlign: 'center' }}
                              value={it.itemCode}
                              placeholder="1303"
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { itemCode: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              style={{ width: 52, height: 28, padding: '0 6px', textAlign: 'center' }}
                              value={it.batch}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { batch: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              type="number"
                              min={0}
                              style={{ width: 68, height: 28, padding: '0 6px', textAlign: 'right' }}
                              value={it.setQty}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { setQty: Math.max(0, Number(e.target.value)) })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              type="number"
                              min={0}
                              style={{ width: 70, height: 28, padding: '0 6px', textAlign: 'right' }}
                              value={it.sheets}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { sheets: Math.max(0, Number(e.target.value)) })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              type="number"
                              min={0}
                              style={{ width: 76, height: 28, padding: '0 6px', textAlign: 'right' }}
                              value={it.edgeMeters}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { edgeMeters: Math.max(0, Number(e.target.value)) })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              type="number"
                              min={0}
                              style={{ width: 76, height: 28, padding: '0 6px', textAlign: 'right' }}
                              value={it.qualityQty}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { qualityQty: Math.max(0, Number(e.target.value)) })}
                            />
                          </td>
                          <td>
                            <select
                              className="select"
                              style={{ height: 28, padding: '0 6px', fontSize: 12, fontWeight: 700, background: statusBg, color: statusColor }}
                              value={it.status}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { status: e.target.value as OrderItemStatus })}
                            >
                              <option value="PENDING">Chờ sản xuất</option>
                              <option value="IN_PRODUCTION">Đang sản xuất</option>
                              <option value="DONE">Hoàn thành</option>
                            </select>
                          </td>
                          <td>
                            <input
                              className="input"
                              type="date"
                              style={{ width: 116, height: 28, padding: '0 4px', fontSize: 11.5 }}
                              value={it.startDate}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { startDate: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              type="date"
                              style={{ width: 116, height: 28, padding: '0 4px', fontSize: 11.5 }}
                              value={it.endDate}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { endDate: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              type="number"
                              min={1}
                              style={{ width: 52, height: 28, padding: '0 6px', textAlign: 'center' }}
                              value={it.days}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { days: Math.max(1, Number(e.target.value)) })}
                            />
                          </td>
                          <td>
                            <input
                              className="input"
                              type="number"
                              min={0}
                              max={100}
                              style={{ width: 58, height: 28, padding: '0 6px', textAlign: 'right', fontWeight: 700, color: it.percentDone >= 100 ? '#059669' : '#454CF2' }}
                              value={it.percentDone}
                              onChange={(e) => updateOrderItem(detailOrder.id, it.id, { percentDone: Math.min(100, Math.max(0, Number(e.target.value))) })}
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#dc2626', padding: '4px 6px' }}
                              title="Xóa dòng"
                              onClick={() => removeOrderItem(detailOrder.id, it.id)}
                            >
                              <Trash2 size={12} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {(detailOrder.items ?? []).length > 0 && (
                  <tfoot>
                    <tr style={{ background: '#f8fafc', fontWeight: 700, fontSize: 12 }}>
                      <td colSpan={4}>Tổng ({detailOrder.items!.length} dòng)</td>
                      <td style={{ textAlign: 'right' }}>{detailOrder.items!.reduce((s, it) => s + it.setQty, 0).toLocaleString('vi-VN')}</td>
                      <td style={{ textAlign: 'right' }}>{detailOrder.items!.reduce((s, it) => s + it.sheets, 0).toLocaleString('vi-VN')}</td>
                      <td style={{ textAlign: 'right' }}>{detailOrder.items!.reduce((s, it) => s + it.edgeMeters, 0).toLocaleString('vi-VN')}</td>
                      <td style={{ textAlign: 'right' }}>{detailOrder.items!.reduce((s, it) => s + it.qualityQty, 0).toLocaleString('vi-VN')}</td>
                      <td colSpan={4}></td>
                      <td style={{ textAlign: 'right', color: '#454CF2' }}>
                        {Math.round(detailOrder.items!.reduce((s, it) => s + it.percentDone, 0) / detailOrder.items!.length)}%
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <SectionTitle>Tiến độ từng công đoạn &amp; Số máy đang chạy</SectionTitle>
            <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
              <table className="erp-table">
                <thead><tr><th>Trạm</th><th>Số máy &amp; Mã máy</th><th>SL Đạt / Tổng</th><th>Lỗi</th><th>Thao tác nhanh</th><th></th></tr></thead>
                <tbody>
                  {detailOrder.stations.map((st, idx) => (
                    <tr key={st.id}>
                      <td>
                        <b>{idx + 1}. {st.stationName}</b>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{st.operatorGroup}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input
                            className="input"
                            style={{ width: 52, height: 30 }}
                            type="number"
                            min={1}
                            value={st.machineCount}
                            onChange={(e) => {
                              const mc = Math.max(1, Number(e.target.value));
                              update((d) => ({
                                ...d,
                                orders: d.orders.map((o) =>
                                  o.id === detailOrder.id
                                    ? { ...o, stations: o.stations.map((x) => (x.id === st.id ? { ...x, machineCount: mc } : x)) }
                                    : o,
                                ),
                              }));
                            }}
                          />
                          <input
                            className="input"
                            style={{ width: 135, height: 30 }}
                            value={st.machinesUsed}
                            onChange={(e) => {
                              const mu = e.target.value;
                              update((d) => ({
                                ...d,
                                orders: d.orders.map((o) =>
                                  o.id === detailOrder.id
                                    ? { ...o, stations: o.stations.map((x) => (x.id === st.id ? { ...x, machinesUsed: mu } : x)) }
                                    : o,
                                ),
                              }));
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            className="input"
                            style={{ width: 78, height: 30 }}
                            type="number"
                            min={0}
                            max={st.targetQty}
                            value={st.completedQty}
                            onChange={(e) => update((d) => updateStationProgress(d, detailOrder.id, st.id, Number(e.target.value), st.defectQty))}
                          />
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>/ {st.targetQty}</span>
                        </div>
                      </td>
                      <td>
                        <input
                          className="input"
                          style={{ width: 55, height: 30 }}
                          type="number"
                          min={0}
                          value={st.defectQty}
                          onChange={(e) => update((d) => updateStationProgress(d, detailOrder.id, st.id, st.completedQty, Number(e.target.value)))}
                        />
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => update((d) => updateStationProgress(d, detailOrder.id, st.id, st.completedQty + 50, st.defectQty))}>+50</button>{' '}
                        <button type="button" className="btn btn-teal btn-sm" onClick={() => { update((d) => updateStationProgress(d, detailOrder.id, st.id, st.targetQty, st.defectQty)); toast(`Hoàn tất trạm ${st.stationName}`); }}>Xong trạm</button>
                      </td>
                      <td>
                        {detailOrder.stations.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ color: '#dc2626' }}
                            onClick={() =>
                              update((d) => ({
                                ...d,
                                orders: d.orders.map((o) =>
                                  o.id === detailOrder.id
                                    ? { ...o, stations: o.stations.filter((x) => x.id !== st.id) }
                                    : o,
                                ),
                              }))
                            }
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <input className="input" style={{ flex: 1 }} placeholder="Thêm công đoạn bổ sung cho đơn này..." value={addStationName} onChange={(e) => setAddStationName(e.target.value)} />
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => addStationToOrder(detailOrder)}>
                <Plus size={13} /> Thêm công đoạn
              </button>
            </div>
          </>
        )}
      </Drawer>

      {/* Modal xác nhận xóa đơn gia công */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        width={460}
        title="Xác nhận xóa đơn gia công"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ background: '#dc2626', borderColor: '#dc2626' }}
              onClick={confirmDeleteOrder}
            >
              <Trash2 size={14} /> Xóa đơn gia công
            </button>
          </>
        }
      >
        {deleteTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
            <div>
              Bạn có chắc chắn muốn xóa đơn gia công{' '}
              <b className="mono" style={{ color: '#454CF2' }}>{deleteTarget.code}</b> — <b>{deleteTarget.projectName}</b>?
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Khách hàng: <b>{deleteTarget.customerName}</b> • {deleteTarget.stations.length} công đoạn. Thao tác này không thể hoàn tác.
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
