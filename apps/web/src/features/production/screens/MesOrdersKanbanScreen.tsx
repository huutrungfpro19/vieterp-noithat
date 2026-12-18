'use client';
// 02. Lệnh SX & Kanban Công đoạn + Quản lý Hàng theo Lệnh Sản Xuất
import React, { useMemo, useState } from 'react';
import { ChevronRight, GripVertical, KanbanSquare, PackageCheck, Plus, QrCode, Trash2, Warehouse } from 'lucide-react';
import { copyJson, exportCsv, fmtVnd } from '@/features/crm/exportUtils';
import { Drawer, Field, KpiGrid, Modal, PageHeader, Pill, SectionTitle, ViewToggle, gridForm } from '@/features/crm/crmUi';
import { bomTotals, useProductionStore } from '../store/useProductionStore';
import {
  ORDER_TYPE_LABEL,
  PRIORITY_LABEL,
  type OrderPriority,
  type OrderType,
  type ProductionOrder,
} from '../types/production';

export default function MesOrdersKanbanScreen({
  selectedOrderId,
  onSelectOrder,
  onOpenShopfloor,
  toast,
}: {
  selectedOrderId: string | null;
  onSelectOrder: (id: string | null) => void;
  onOpenShopfloor: (orderId: string) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const { state, dispatch } = useProductionStore();
  const [mode, setMode] = useState<'kanban' | 'table' | 'goods'>('kanban');
  const [q, setQ] = useState('');
  const [prioFilter, setPrioFilter] = useState<'ALL' | OrderPriority>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductionOrder | null>(null);
  const [draggingOrderId, setDraggingOrderId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  // Create LSX form
  const [projectName, setProjectName] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('PROJECT');
  const [bomId, setBomId] = useState(state.boms[0]?.id ?? 'bom_1');
  const [qtyPlanned, setQtyPlanned] = useState(20);
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  const [priority, setPriority] = useState<OrderPriority>('HIGH');

  // Add goods line form inside Drawer
  const [newItemCode, setNewItemCode] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(10);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return state.orders.filter(
      (o) =>
        (prioFilter === 'ALL' || o.priority === prioFilter) &&
        (!s || `${o.orderCode} ${o.projectName} ${o.productName}`.toLowerCase().includes(s)),
    );
  }, [state.orders, q, prioFilter]);

  const selectedBom = state.boms.find((b) => b.id === bomId) ?? state.boms[0];
  const previewMrp = selectedBom ? bomTotals(selectedBom, Math.max(1, qtyPlanned)) : null;

  const activeOrder: ProductionOrder | null =
    state.orders.find((o) => o.id === selectedOrderId) ?? null;
  const activeBom = activeOrder ? state.boms.find((b) => b.id === activeOrder.bomId) : undefined;

  const submitCreate = () => {
    if (!projectName.trim()) return toast('Vui lòng nhập Tên dự án / Khách hàng', 'error');
    dispatch({
      type: 'CREATE_ORDER',
      payload: { projectName: projectName.trim(), orderType, bomId, qtyPlanned: Math.max(1, qtyPlanned), dueDate, priority },
    });
    toast('Đã phát hành Lệnh Sản Xuất mới');
    setCreateOpen(false);
    setProjectName('');
  };

  const confirmDeleteOrder = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    dispatch({ type: 'DELETE_ORDER', orderId: target.id });
    if (selectedOrderId === target.id) onSelectOrder(null);
    setDeleteTarget(null);
    toast(`Đã xóa Lệnh SX ${target.orderCode}`);
  };

  const allGoodsRows = useMemo(
    () => state.orders.flatMap((o) => o.goodsLines.map((gl) => ({ order: o, line: gl }))),
    [state.orders],
  );

  return (
    <>
      <PageHeader
        icon={<KanbanSquare size={18} />}
        color="#454CF2"
        title="02. Lệnh SX & Kanban Công đoạn"
        subtitle="6 Công đoạn chuẩn Nội thất • Quản lý hàng hóa theo Lệnh Sản Xuất • Auto-MRP Preview"
        search={q}
        onSearch={setQ}
        filters={
          <>
            <select className="select" value={prioFilter} onChange={(e) => setPrioFilter(e.target.value as typeof prioFilter)}>
              <option value="ALL">Tất cả ưu tiên</option>
              <option value="HIGH">Cao</option>
              <option value="MEDIUM">Trung bình</option>
              <option value="LOW">Thấp</option>
            </select>
            <ViewToggle
              value={mode}
              onChange={setMode}
              options={[
                { key: 'kanban', label: 'Kanban 6 tổ' },
                { key: 'table', label: 'Danh sách LSX' },
                { key: 'goods', label: 'Hàng theo LSX' },
              ]}
            />
          </>
        }
        onExportCsv={() =>
          exportCsv('lenh-san-xuat', rows, [
            { header: 'Mã LSX', value: (o) => o.orderCode },
            { header: 'Dự án', value: (o) => o.projectName },
            { header: 'Loại', value: (o) => ORDER_TYPE_LABEL[o.orderType] },
            { header: 'Sản phẩm', value: (o) => o.productName },
            { header: 'Kế hoạch', value: (o) => o.qtyPlanned },
            { header: 'Hoàn thành', value: (o) => o.qtyCompleted },
            { header: 'Công đoạn', value: (o) => state.stages.find((s) => s.id === o.currentStageId)?.shortName },
          ])
        }
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON Lệnh SX' : 'Không copy được')}
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} /> Tạo Lệnh Sản Xuất
          </button>
        }
      />

      <KpiGrid
        items={[
          { label: 'Tổng Lệnh SX', value: String(rows.length), sub: `${rows.reduce((s, o) => s + o.qtyPlanned, 0)} sản phẩm kế hoạch`, icon: <KanbanSquare size={16} /> },
          { label: 'Đủ vật tư (MRP)', value: String(rows.filter((o) => o.materialStatus === 'ENOUGH').length), sub: 'Sẵn sàng sản xuất liên tục', color: '#059669' },
          { label: 'Thiếu vật tư', value: String(rows.filter((o) => o.materialStatus === 'SHORTAGE').length), sub: 'Cần tạo Phiếu Mua (PR)', color: '#dc2626' },
          { label: 'Hàng đã nhập kho TP', value: `${allGoodsRows.reduce((s, r) => s + r.line.qtyWarehoused, 0)}/${allGoodsRows.reduce((s, r) => s + r.line.qtyPlanned, 0)}`, sub: 'Theo dõi lô hàng theo LSX', color: '#454CF2', icon: <PackageCheck size={16} /> },
        ]}
      />

      {/* VIEW 1: KANBAN 6 CONG DOAN (Trello-style drag & drop) */}
      {mode === 'kanban' && (
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8, alignItems: 'stretch' }}>
          {state.stages.map((stg, idx) => {
            const colOrders = rows.filter((o) => o.currentStageId === stg.id);
            const isOver = dragOverStageId === stg.id;
            return (
              <div
                key={stg.id}
                data-stage-id={stg.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverStageId !== stg.id) setDragOverStageId(stg.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverStageId((cur) => (cur === stg.id ? null : cur));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const orderId = e.dataTransfer.getData('text/plain') || draggingOrderId;
                  setDraggingOrderId(null);
                  setDragOverStageId(null);
                  if (!orderId) return;
                  const ord = state.orders.find((x) => x.id === orderId);
                  if (!ord || ord.currentStageId === stg.id) return;
                  dispatch({ type: 'MOVE_ORDER_STAGE', orderId, targetStageId: stg.id });
                  toast(`Đã kéo ${ord.orderCode} sang "${stg.shortName}"`);
                }}
                style={{
                  flex: '1 1 215px',
                  minWidth: 215,
                  minHeight: 340,
                  background: isOver ? '#e0e7ff' : '#f1f5f9',
                  border: isOver ? `2px dashed ${stg.colorHex}` : '1px solid var(--border-color)',
                  borderTop: `3px solid ${stg.colorHex}`,
                  borderRadius: 12,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  transition: 'background 0.15s ease, border-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: 12.5, color: stg.colorHex }}>{stg.name}</b>
                  <span className="badge badge-info">{colOrders.length}</span>
                </div>
                {colOrders.length === 0 && (
                  <div
                    style={{
                      flex: 1,
                      minHeight: 70,
                      borderRadius: 8,
                      border: `1px dashed ${isOver ? stg.colorHex : '#cbd5e1'}`,
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 11.5,
                      color: isOver ? stg.colorHex : '#94a3b8',
                      fontWeight: isOver ? 700 : 500,
                      padding: 8,
                      textAlign: 'center',
                    }}
                  >
                    {isOver ? `Thả vào ${stg.shortName}` : 'Kéo thả thẻ vào đây'}
                  </div>
                )}
                {colOrders.map((o) => {
                  const doneAtStage = o.stageProgressMap[stg.id] ?? 0;
                  const pct = o.qtyPlanned ? Math.round((doneAtStage / o.qtyPlanned) * 100) : 0;
                  const isDragging = draggingOrderId === o.id;
                  return (
                    <div
                      key={o.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', o.id);
                        e.dataTransfer.effectAllowed = 'move';
                        setDraggingOrderId(o.id);
                      }}
                      onDragEnd={() => {
                        setDraggingOrderId(null);
                        setDragOverStageId(null);
                      }}
                      onClick={() => onSelectOrder(o.id)}
                      style={{
                        background: '#fff',
                        border: isDragging ? `1.5px dashed ${stg.colorHex}` : '1px solid var(--border-color)',
                        borderRadius: 10,
                        padding: 10,
                        cursor: isDragging ? 'grabbing' : 'grab',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        boxShadow: 'var(--shadow-sm)',
                        opacity: isDragging ? 0.55 : 1,
                        transition: 'opacity 0.12s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <GripVertical size={13} style={{ color: '#94a3b8' }} />
                          <span className="mono" style={{ fontWeight: 800, fontSize: 12, color: '#454CF2' }}>{o.orderCode}</span>
                        </span>
                        <Pill text={PRIORITY_LABEL[o.priority].label} color={PRIORITY_LABEL[o.priority].color} />
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 12.5 }}>{o.projectName}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{o.productName}</div>
                      <div>
                        <div style={{ height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: stg.colorHex }} />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                          {doneAtStage}/{o.qtyPlanned} ({pct}%) • Hạn {o.dueDate}
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                        <Pill
                          text={o.materialStatus === 'ENOUGH' ? 'Đủ vật tư' : o.materialStatus === 'PR_CREATED' ? 'Đã tạo PR' : 'Thiếu VT'}
                          color={o.materialStatus === 'ENOUGH' ? '#059669' : o.materialStatus === 'PR_CREATED' ? '#0ea5e9' : '#dc2626'}
                        />
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          {idx < state.stages.length - 1 && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ height: 24, padding: '0 7px', fontSize: 11 }}
                              onClick={() => {
                                dispatch({ type: 'ADVANCE_STAGE', orderId: o.id });
                                toast(`Đã chuyển ${o.orderCode} sang "${state.stages[idx + 1].shortName}"`);
                              }}
                            >
                              Chuyển tiếp <ChevronRight size={11} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ height: 24, padding: '0 6px', color: '#dc2626', borderColor: '#fecaca' }}
                            title={`Xóa ${o.orderCode}`}
                            onClick={() => setDeleteTarget(o)}
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: TABLE */}
      {mode === 'table' && (
        <div className="panel">
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã LSX</th><th>Dự án / Khách hàng</th><th>Loại</th><th>Sản phẩm</th><th>Công đoạn</th><th>Tiến độ</th><th>Vật tư</th><th></th></tr></thead>
              <tbody>
                {rows.map((o) => {
                  const stg = state.stages.find((s) => s.id === o.currentStageId);
                  return (
                    <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => onSelectOrder(o.id)}>
                      <td className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{o.orderCode}</td>
                      <td style={{ fontWeight: 600 }}>{o.projectName}</td>
                      <td>{ORDER_TYPE_LABEL[o.orderType]}</td>
                      <td>{o.productName}</td>
                      <td><Pill text={stg?.shortName ?? '—'} color={stg?.colorHex ?? '#454CF2'} /></td>
                      <td><b>{o.qtyCompleted}/{o.qtyPlanned}</b></td>
                      <td><Pill text={o.materialStatus === 'ENOUGH' ? 'Đủ vật tư' : o.materialStatus === 'PR_CREATED' ? 'Đã tạo PR' : 'Thiếu VT'} color={o.materialStatus === 'ENOUGH' ? '#059669' : o.materialStatus === 'PR_CREATED' ? '#0ea5e9' : '#dc2626'} /></td>
                      <td style={{ whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelectOrder(o.id)}>Chi tiết</button>{' '}
                        <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626', borderColor: '#fecaca' }} onClick={() => setDeleteTarget(o)}>
                          <Trash2 size={12} /> Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: QUAN LY HANG THEO LENH SAN XUAT */}
      {mode === 'goods' && (
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Quản lý Hàng hóa / Thành phẩm theo từng Lệnh Sản Xuất ({allGoodsRows.length} mã hàng)</h3>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã LSX / Dự án</th><th>Mã hàng</th><th>Tên hạng mục hàng</th><th>KH / Đã SX / Lỗi NG</th><th>Đã nhập kho TP</th><th>Vị trí Bin</th><th></th></tr></thead>
              <tbody>
                {allGoodsRows.map(({ order, line }) => {
                  const readyToStore = line.qtyProduced > line.qtyWarehoused;
                  return (
                    <tr key={line.id}>
                      <td><div className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{order.orderCode}</div><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{order.projectName}</div></td>
                      <td className="mono">{line.itemCode}</td>
                      <td style={{ fontWeight: 600 }}>{line.itemName}</td>
                      <td><b>{line.qtyPlanned}</b> / <b style={{ color: '#059669' }}>{line.qtyProduced}</b> / <b style={{ color: '#dc2626' }}>{line.qtyNg}</b> {line.unit}</td>
                      <td><span className="badge" style={{ background: line.qtyWarehoused >= line.qtyPlanned ? '#ecfdf5' : '#eff6ff', color: line.qtyWarehoused >= line.qtyPlanned ? '#059669' : '#2563eb' }}>{line.qtyWarehoused} / {line.qtyPlanned}</span></td>
                      <td><span className="badge badge-info">{line.binLocation}</span></td>
                      <td>
                        {readyToStore && (
                          <button
                            type="button"
                            className="btn btn-teal btn-sm"
                            onClick={() => {
                              dispatch({ type: 'WAREHOUSE_GOODS', orderId: order.id, lineId: line.id });
                              toast(`Đã nhập kho TP ${line.qtyProduced} ${line.unit} (${line.itemCode}) vào ${line.binLocation}`);
                            }}
                          >
                            <Warehouse size={12} /> Nhập kho TP
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tạo Lệnh Sản Xuất + Auto-MRP Preview */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        width={760}
        title="Tạo Lệnh Sản Xuất mới"
        footer={<><button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Hủy</button><button type="button" className="btn btn-primary" onClick={submitCreate}>Phát hành Lệnh SX</button></>}
      >
        <div style={gridForm}>
          <Field label="Dự án / Khách hàng *" span><input className="input" placeholder="VD: CC1 – 26 Mai Thị Lựu..." value={projectName} onChange={(e) => setProjectName(e.target.value)} /></Field>
          <Field label="Loại hình"><select className="select" value={orderType} onChange={(e) => setOrderType(e.target.value as OrderType)}>{Object.entries(ORDER_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Sản phẩm (gắn sẵn BOM)"><select className="select" value={bomId} onChange={(e) => setBomId(e.target.value)}>{state.boms.map((b) => <option key={b.id} value={b.id}>{b.code} • {b.productName}</option>)}</select></Field>
          <Field label="Số lượng sản xuất"><input className="input" type="number" min={1} value={qtyPlanned} onChange={(e) => setQtyPlanned(Math.max(1, Number(e.target.value)))} /></Field>
          <Field label="Hạn giao"><input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
          <Field label="Độ ưu tiên"><select className="select" value={priority} onChange={(e) => setPriority(e.target.value as OrderPriority)}><option value="HIGH">Cao</option><option value="MEDIUM">Trung bình</option><option value="LOW">Thấp</option></select></Field>
        </div>
        {previewMrp && (
          <div style={{ padding: 12, borderRadius: 10, background: previewMrp.shortages.length > 0 ? '#fffbeb' : '#ecfdf5', border: `1px solid ${previewMrp.shortages.length > 0 ? '#fde68a' : '#a7f3d0'}`, fontSize: 13 }}>
            <b>Kiểm tra tự động BOM &amp; Tồn kho (Auto-MRP):</b> Giá thành định mức dự kiến <b>{fmtVnd(previewMrp.totalCost)}</b> ({previewMrp.laborHours.toFixed(1)} giờ công).{' '}
            {previewMrp.shortages.length === 0 ? (
              <span style={{ color: '#059669', fontWeight: 700 }}>✓ Đủ toàn bộ vật tư trong kho.</span>
            ) : (
              <span style={{ color: '#dc2626', fontWeight: 700 }}>
                ⚠ Thiếu {previewMrp.shortages.map((s) => `${s.materialName} (${s.missing} ${s.unit})`).join(', ')}.
              </span>
            )}
          </div>
        )}
      </Modal>

      {/* Slide-over Drawer Chi tiết LSX + Quản lý hàng theo LSX */}
      <Drawer
        open={!!activeOrder}
        onClose={() => onSelectOrder(null)}
        width={780}
        title={activeOrder ? `Chi tiết Lệnh SX • ${activeOrder.orderCode}` : ''}
        footer={
          activeOrder && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ color: '#dc2626', borderColor: '#fecaca', marginRight: 'auto' }}
                onClick={() => setDeleteTarget(activeOrder)}
              >
                <Trash2 size={13} /> Xóa Lệnh SX
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpenShopfloor(activeOrder.id)}>
                <QrCode size={13} /> Mở Trạm Xưởng 1-Chạm
              </button>
              {activeOrder.currentStageId !== state.stages[state.stages.length - 1].id && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    dispatch({ type: 'ADVANCE_STAGE', orderId: activeOrder.id });
                    toast(`Đã chuyển ${activeOrder.orderCode} sang công đoạn kế tiếp`);
                  }}
                >
                  Chuyển công đoạn tiếp theo →
                </button>
              )}
            </>
          )
        }
      >
        {activeOrder && (
          <>
            <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{activeOrder.projectName}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{activeOrder.productName} • SL: <b>{activeOrder.qtyCompleted}/{activeOrder.qtyPlanned}</b> • Lỗi NG: <b>{activeOrder.qtyNg}</b></div>
            </div>

            <SectionTitle>Tiến độ 6 công đoạn</SectionTitle>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
              {state.stages.map((st) => {
                const done = activeOrder.stageProgressMap[st.id] ?? 0;
                const pct = activeOrder.qtyPlanned ? Math.round((done / activeOrder.qtyPlanned) * 100) : 0;
                return (
                  <div key={st.id} style={{ padding: 8, borderRadius: 8, border: activeOrder.currentStageId === st.id ? `1.5px solid ${st.colorHex}` : '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: st.colorHex }}>{st.shortName} ({pct}%)</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{done}/{activeOrder.qtyPlanned} • Còn {activeOrder.hoursRemainingByStage[st.id] ?? 0}h</div>
                  </div>
                );
              })}
            </div>

            <SectionTitle>Quản lý Hàng hóa / Thành phẩm theo Lệnh SX ({activeOrder.goodsLines.length})</SectionTitle>
            <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
              <table className="erp-table">
                <thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>KH / SX / Đã nhập kho</th><th>Bin</th><th></th></tr></thead>
                <tbody>
                  {activeOrder.goodsLines.map((gl) => (
                    <tr key={gl.id}>
                      <td className="mono">{gl.itemCode}</td>
                      <td>{gl.itemName}</td>
                      <td><b>{gl.qtyPlanned}</b> / {gl.qtyProduced} / <b style={{ color: '#059669' }}>{gl.qtyWarehoused}</b> {gl.unit}</td>
                      <td><span className="badge badge-info">{gl.binLocation}</span></td>
                      <td>
                        {gl.qtyProduced > gl.qtyWarehoused && (
                          <button type="button" className="btn btn-teal btn-sm" onClick={() => { dispatch({ type: 'WAREHOUSE_GOODS', orderId: activeOrder.id, lineId: gl.id }); toast(`Đã nhập kho ${gl.itemCode}`); }}>
                            Nhập kho TP
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <input className="input" style={{ width: 120 }} placeholder="Mã hàng" value={newItemCode} onChange={(e) => setNewItemCode(e.target.value.toUpperCase())} />
              <input className="input" style={{ flex: 1, minWidth: 160 }} placeholder="Tên chi tiết / hàng hóa theo LSX" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} />
              <input className="input" style={{ width: 75 }} type="number" min={1} value={newItemQty} onChange={(e) => setNewItemQty(Number(e.target.value))} />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (!newItemCode.trim() || !newItemName.trim()) return toast('Nhập mã và tên hàng', 'error');
                  dispatch({
                    type: 'ADD_GOODS_LINE',
                    orderId: activeOrder.id,
                    line: { itemCode: newItemCode.trim(), itemName: newItemName.trim(), unit: 'bộ', qtyPlanned: newItemQty, qtyProduced: 0, qtyNg: 0, qtyWarehoused: 0, binLocation: 'PACK-01' },
                  });
                  setNewItemCode('');
                  setNewItemName('');
                  toast('Đã thêm hạng mục hàng vào LSX');
                }}
              >
                + Thêm hàng
              </button>
            </div>

            {activeBom && (
              <>
                <SectionTitle>Vật tư định mức theo BOM ({activeBom.code})</SectionTitle>
                <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
                  <table className="erp-table">
                    <thead><tr><th>Vật tư</th><th>ĐM / 1 ĐVT</th><th>Tổng cần ({activeOrder.qtyPlanned})</th><th>Tồn kho</th></tr></thead>
                    <tbody>
                      {activeBom.materials.map((m) => {
                        const need = Math.round(m.qtyPerUnit * (1 + m.wastePercent / 100) * activeOrder.qtyPlanned * 100) / 100;
                        return (
                          <tr key={m.id}>
                            <td><b className="mono">{m.materialCode}</b> • {m.materialName}</td>
                            <td>{m.qtyPerUnit} {m.unit} (+{m.wastePercent}%)</td>
                            <td style={{ fontWeight: 700 }}>{need} {m.unit}</td>
                            <td style={{ color: m.currentStock < need ? '#dc2626' : '#059669', fontWeight: 700 }}>{m.currentStock}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </Drawer>

      {/* Modal xác nhận xóa Lệnh Sản Xuất */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        width={460}
        title="Xác nhận xóa Lệnh Sản Xuất"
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
              <Trash2 size={14} /> Xóa Lệnh SX
            </button>
          </>
        }
      >
        {deleteTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
            <div>
              Bạn có chắc chắn muốn xóa Lệnh Sản Xuất{' '}
              <b className="mono" style={{ color: '#454CF2' }}>{deleteTarget.orderCode}</b> — <b>{deleteTarget.projectName}</b>?
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Sản phẩm: <b>{deleteTarget.productName}</b> • SL kế hoạch: <b>{deleteTarget.qtyPlanned}</b>. Thao tác này không thể hoàn tác.
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
