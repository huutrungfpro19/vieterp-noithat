'use client';
// 05. Trạm Xưởng 1-Chạm (Shop-floor QR Terminal — Tối ưu Tablet/Mobile tại xưởng)
import React, { useEffect, useState } from 'react';
import { CheckCircle2, QrCode, ScanLine, Wrench } from 'lucide-react';
import { PageHeader, Pill } from '@/features/crm/crmUi';
import { useProductionStore } from '../store/useProductionStore';
import { DEFECT_REASONS } from '../types/production';

export default function MesShopfloorScreen({
  initialOrderId,
  toast,
}: {
  initialOrderId?: string | null;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const { state, dispatch } = useProductionStore();
  const [orderId, setOrderId] = useState(initialOrderId || state.orders[0]?.id || '');
  const [stageId, setStageId] = useState(() => {
    const o = state.orders.find((x) => x.id === (initialOrderId || state.orders[0]?.id));
    return o?.currentStageId ?? state.stages[0]?.id ?? 'stg_1';
  });
  const [qtyOk, setQtyOk] = useState(5);
  const [qtyNg, setQtyNg] = useState(0);
  const [defectReason, setDefectReason] = useState(DEFECT_REASONS[0]);

  useEffect(() => {
    if (initialOrderId) {
      setOrderId(initialOrderId);
      const found = state.orders.find((o) => o.id === initialOrderId);
      if (found) setStageId(found.currentStageId);
    }
  }, [initialOrderId, state.orders]);

  const selectedOrder = state.orders.find((o) => o.id === orderId) ?? state.orders[0];
  const doneAtStage = selectedOrder ? (selectedOrder.stageProgressMap[stageId] ?? 0) : 0;

  const simulateQrScan = () => {
    const randomOrder = state.orders[Math.floor(Math.random() * state.orders.length)];
    if (!randomOrder) return;
    setOrderId(randomOrder.id);
    setStageId(randomOrder.currentStageId);
    const stg = state.stages.find((s) => s.id === randomOrder.currentStageId);
    toast(`Đã quét QR: ${randomOrder.orderCode} → Tự chọn "${stg?.shortName ?? ''}"`);
  };

  const submitLog = () => {
    if (!selectedOrder) return;
    if (qtyOk <= 0 && qtyNg <= 0) return toast('Nhập số lượng Đạt (OK) hoặc Lỗi (NG) > 0', 'error');
    dispatch({
      type: 'LOG_SHOPFLOOR',
      payload: { orderId: selectedOrder.id, stageId, qtyOk, qtyNg, defectReason },
    });
    toast(`Đã ghi nhận ${qtyOk} OK${qtyNg > 0 ? `, ${qtyNg} NG` : ''} cho ${selectedOrder.orderCode}`);
    setQtyNg(0);
  };

  return (
    <>
      <PageHeader
        icon={<QrCode size={18} />}
        color="#059669"
        title="05. Trạm Xưởng 1-Chạm (Shop-floor QR Terminal)"
        subtitle="Báo sản lượng Đạt (OK) / Lỗi (NG) trong 3 chạm • Cập nhật live toàn Dashboard & Báo cáo 18:30"
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={simulateQrScan}>
            <ScanLine size={14} /> Mô phỏng Quét QR Lệnh
          </button>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16, alignItems: 'start' }}>
        {/* Cột trái: Bàn phím nhập 3 bước */}
        <div className="panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#454CF2', marginBottom: 8 }}>BƯỚC 1: CHỌN TỔ / CÔNG ĐOẠN</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              {state.stages.map((st) => {
                const active = stageId === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStageId(st.id)}
                    style={{
                      padding: '12px 10px',
                      borderRadius: 10,
                      border: active ? `2px solid ${st.colorHex}` : '1px solid var(--border-color)',
                      background: active ? `${st.colorHex}18` : '#fff',
                      color: active ? st.colorHex : 'var(--text-primary)',
                      fontWeight: 700,
                      fontSize: 13,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div>{st.name}</div>
                    <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)' }}>{st.workcenterName}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#454CF2', marginBottom: 6 }}>BƯỚC 2: CHỌN LỆNH SẢN XUẤT</div>
            <select className="select" style={{ width: '100%', height: 42, fontWeight: 600 }} value={orderId} onChange={(e) => setOrderId(e.target.value)}>
              {state.orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderCode} • {o.projectName} ({o.stageProgressMap[stageId] ?? 0}/{o.qtyPlanned})
                </option>
              ))}
            </select>
            {selectedOrder && (
              <div style={{ marginTop: 6, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Sản phẩm: <b>{selectedOrder.productName}</b> • Tại tổ này: <b>{doneAtStage}/{selectedOrder.qtyPlanned}</b>
              </div>
            )}
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#454CF2', marginBottom: 6 }}>BƯỚC 3: NHẬP SẢN LƯỢNG ĐẠT (OK) / LỖI (NG)</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field">
                <label>Số lượng Đạt (OK)</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input className="input" style={{ height: 42, fontSize: 16, fontWeight: 700, color: '#059669' }} type="number" min={0} value={qtyOk} onChange={(e) => setQtyOk(Math.max(0, Number(e.target.value)))} />
                  <button type="button" className="btn btn-teal" style={{ height: 42 }} onClick={() => setQtyOk((v) => v + 5)}>+5</button>
                </div>
              </div>
              <div className="field">
                <label>Số lượng Lỗi (NG)</label>
                <input className="input" style={{ height: 42, fontSize: 16, fontWeight: 700, color: '#dc2626' }} type="number" min={0} value={qtyNg} onChange={(e) => setQtyNg(Math.max(0, Number(e.target.value)))} />
              </div>
            </div>
            {qtyNg > 0 && (
              <div className="field" style={{ marginTop: 8 }}>
                <label>Lý do lỗi (NG)</label>
                <select className="select" value={defectReason} onChange={(e) => setDefectReason(e.target.value)}>
                  {DEFECT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            )}
          </div>

          <button type="button" className="btn btn-primary" style={{ height: 46, fontSize: 14.5 }} onClick={submitLog}>
            <CheckCircle2 size={17} /> Xác nhận Ghi nhận Sản lượng
          </button>
        </div>

        {/* Cột phải: Nhật ký sản lượng thời gian thực */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Wrench size={15} color="#454CF2" /> Nhật ký sản lượng hôm nay ({state.logs.length} lượt)
            </h3>
            <span className="badge badge-success">Live</span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Giờ</th><th>LSX / Công đoạn</th><th>Đạt (OK)</th><th>Lỗi (NG)</th><th>Ghi chú</th></tr></thead>
              <tbody>
                {state.logs.map((lg) => (
                  <tr key={lg.id}>
                    <td className="mono" style={{ fontSize: 12 }}>{lg.timestamp.slice(11)}</td>
                    <td><div className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{lg.orderCode}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lg.stageName}</div></td>
                    <td><Pill text={`+${lg.qtyOk} OK`} color="#059669" /></td>
                    <td>{lg.qtyNg > 0 ? <Pill text={`${lg.qtyNg} NG`} color="#dc2626" /> : <span style={{ color: 'var(--text-muted)' }}>0</span>}</td>
                    <td style={{ fontSize: 12 }}>{lg.defectReason || lg.operatorTeam}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
