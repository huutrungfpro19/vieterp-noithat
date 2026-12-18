'use client';
// 04. Định mức BOM 3 cấp & Tự động MRP (thanh lam m dài, Bắn đinh, giờ công & PR 1 chạm)
import React, { useState } from 'react';
import { ArrowRight, Boxes, Clock, DollarSign, ShoppingCart } from 'lucide-react';
import { copyJson, exportCsv, fmtVnd } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader, Pill } from '@/features/crm/crmUi';
import { bomTotals, useProductionStore } from '../store/useProductionStore';

export default function MesBomMrpScreen({
  toast,
}: {
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const { state, dispatch } = useProductionStore();
  const [bomId, setBomId] = useState(state.boms[0]?.id ?? 'bom_1');
  const [qty, setQty] = useState(30);

  const bom = state.boms.find((b) => b.id === bomId) ?? state.boms[0];
  const calc = bomTotals(bom, Math.max(1, qty));

  return (
    <>
      <PageHeader
        icon={<Boxes size={18} />}
        color="#0ea5e9"
        title="04. Định mức BOM 3 cấp & Tự động MRP"
        subtitle="Dự án → Sản phẩm → Chi tiết & Vật tư (thanh lam/chỉ tính m dài, công đoạn Bắn đinh) • Tạo PR 1 chạm"
        filters={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="select" value={bomId} onChange={(e) => setBomId(e.target.value)}>
              {state.boms.map((b) => <option key={b.id} value={b.id}>{b.code} • {b.productName}</option>)}
            </select>
            <input
              className="input"
              style={{ width: 95 }}
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
              title="Số lượng sản xuất"
            />
          </div>
        }
        onExportCsv={() =>
          exportCsv(`bom-mrp-${bom.code}`, bom.materials, [
            { header: 'Mã VT', value: (m) => m.materialCode },
            { header: 'Tên vật tư', value: (m) => m.materialName },
            { header: 'ĐVT', value: (m) => m.unit },
            { header: 'ĐM / 1 SP', value: (m) => m.qtyPerUnit },
            { header: 'Hao hụt %', value: (m) => m.wastePercent },
            { header: 'Tổng cần', value: (m) => Math.round(m.qtyPerUnit * (1 + m.wastePercent / 100) * qty * 100) / 100 },
            { header: 'Tồn kho', value: (m) => m.currentStock },
          ])
        }
        onCopyJson={async () => toast((await copyJson({ bom, qty, calc })) ? 'Đã copy JSON BOM & MRP' : 'Không copy được')}
      />

      <KpiGrid
        items={[
          { label: 'Tổng giá thành định mức', value: fmtVnd(calc.totalCost), sub: `Vật tư ${fmtVnd(calc.materialCost)} + NC ${fmtVnd(calc.laborCost)}`, icon: <DollarSign size={16} />, color: '#454CF2' },
          { label: 'Tổng giờ công định mức', value: `${calc.laborHours.toFixed(1)} giờ`, sub: `${bom.laborNormHours}h/${bom.unit} × ${fmtVnd(bom.laborRatePerHour)}/h`, color: '#0ea5e9', icon: <Clock size={16} /> },
          { label: 'Vật tư thiếu (MRP)', value: String(calc.shortages.length), sub: calc.shortages.length > 0 ? 'Bấm Tạo PR ngay bên dưới' : 'Kho đáp ứng đủ', color: calc.shortages.length > 0 ? '#dc2626' : '#059669' },
          { label: 'Phiếu mua hàng (PR) đã lập', value: String(state.purchaseRequests.length), sub: 'Đồng bộ trạng thái lên LSX', color: '#059669', icon: <ShoppingCart size={16} /> },
        ]}
      />

      {/* Sơ đồ Routing công đoạn */}
      <div className="panel" style={{ padding: 14 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>QUY TRÌNH CÔNG ĐOẠN (ROUTING) — {bom.code}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {bom.routingStages.map((sid, idx) => {
            const st = state.stages.find((x) => x.id === sid);
            if (!st) return null;
            return (
              <React.Fragment key={sid}>
                <span className="badge" style={{ background: `${st.colorHex}18`, color: st.colorHex, padding: '6px 10px', fontSize: 12 }}>
                  {st.name}
                </span>
                {idx < bom.routingStages.length - 1 && <ArrowRight size={14} color="#94a3b8" />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Bảng Dự trù Vật tư & Auto-MRP */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Bảng Dự trù Vật tư &amp; Đối chiếu Tồn kho (Auto-MRP cho {qty} {bom.unit})</h3>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã / Tên vật tư</th><th>ĐM / 1 {bom.unit}</th><th>% Hao hụt</th><th>Tổng cần</th><th>Tồn kho khả dụng</th><th>Trạng thái / Thiếu</th><th></th></tr></thead>
            <tbody>
              {bom.materials.map((m) => {
                const needed = Math.round(m.qtyPerUnit * (1 + m.wastePercent / 100) * qty * 100) / 100;
                const missing = Math.max(0, Math.round((needed - m.currentStock) * 100) / 100);
                const alreadyPr = state.purchaseRequests.some((p) => p.materialCode === m.materialCode);
                return (
                  <tr key={m.id} style={{ background: missing > 0 ? '#fef2f2' : undefined }}>
                    <td><div className="mono" style={{ fontWeight: 700 }}>{m.materialCode}</div><div style={{ fontSize: 12.5 }}>{m.materialName}</div></td>
                    <td>{m.qtyPerUnit} <b>{m.unit}</b></td>
                    <td>{m.wastePercent}%</td>
                    <td style={{ fontWeight: 700 }}>{needed.toLocaleString('vi-VN')} {m.unit}</td>
                    <td style={{ fontWeight: 700 }}>{m.currentStock.toLocaleString('vi-VN')} {m.unit}</td>
                    <td>
                      {missing === 0 ? (
                        <Pill text="Đủ tồn kho" color="#059669" />
                      ) : alreadyPr ? (
                        <Pill text={`Đã tạo PR (${missing} ${m.unit})`} color="#0ea5e9" />
                      ) : (
                        <Pill text={`Thiếu ${missing.toLocaleString('vi-VN')} ${m.unit}`} color="#dc2626" />
                      )}
                    </td>
                    <td>
                      {missing > 0 && !alreadyPr && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            dispatch({
                              type: 'CREATE_PR',
                              payload: { materialCode: m.materialCode, materialName: m.materialName, qtyRequested: missing, unit: m.unit },
                            });
                            toast(`Đã tạo Phiếu Mua (PR) ${missing} ${m.unit} ${m.materialCode} & đồng bộ LSX`);
                          }}
                        >
                          <ShoppingCart size={12} /> Tạo Phiếu Mua (PR)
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

      {state.purchaseRequests.length > 0 && (
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Phiếu yêu cầu mua hàng (PR) vừa phát hành</h3></div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã PR</th><th>Vật tư</th><th>Số lượng đề nghị mua</th><th>Thời gian</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {state.purchaseRequests.map((pr) => (
                  <tr key={pr.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{pr.prCode}</td>
                    <td><b>{pr.materialCode}</b> • {pr.materialName}</td>
                    <td style={{ fontWeight: 700 }}>{pr.qtyRequested} {pr.unit}</td>
                    <td style={{ fontSize: 12 }}>{pr.createdAt}</td>
                    <td><Pill text="Chờ đặt hàng NCC" color="#0ea5e9" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
