'use client';
// 02. Danh sách & Quản lý Kho (Kho Tổng, Kho Chuyên dụng, Kho Dự án)
import React, { useMemo, useState } from 'react';
import { Box, Building, Plus, Warehouse as WhIcon } from 'lucide-react';
import { copyJson, exportCsv, fmtTr, fmtVnd } from '@/features/crm/exportUtils';
import { Field, KpiGrid, Modal, PageHeader, Pill, gridForm } from '@/features/crm/crmUi';
import { WAREHOUSE_GROUP_LABEL, type Warehouse, type WarehouseGroup, type WmsDb } from './wms.types';
import { createDefaultZones3D } from './wmsMockData';
import { wmsUid } from './wmsApiService';

export default function WmsWarehouses({
  db,
  update,
  onOpen3D,
  toast,
}: {
  db: WmsDb;
  update: (fn: (d: WmsDb) => WmsDb) => void;
  onOpen3D: (warehouseId: string) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [selectedWhId, setSelectedWhId] = useState(db.warehouses[0]?.id ?? 'wh_main');
  const [groupFilter, setGroupFilter] = useState<'ALL' | WarehouseGroup>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [group, setGroup] = useState<WarehouseGroup>('PROJECT');
  const [address, setAddress] = useState('');
  const [keeper, setKeeper] = useState('Nguyễn Văn Tùng');
  const [projectCode, setProjectCode] = useState('');

  const filtered = useMemo(
    () => db.warehouses.filter((w) => groupFilter === 'ALL' || w.group === groupFilter),
    [db.warehouses, groupFilter],
  );

  const activeWh = db.warehouses.find((w) => w.id === selectedWhId) ?? db.warehouses[0];
  const whBalances = db.balances.filter((b) => b.warehouseId === activeWh?.id);
  const whValue = whBalances.reduce((s, b) => s + b.onHand * b.unitCost, 0);

  const createWarehouse = () => {
    if (!code.trim() || !name.trim()) return toast('Nhập mã kho và tên kho', 'error');
    const id = wmsUid('wh');
    const newWh: Warehouse = {
      id,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      group,
      address: address.trim() || '59 Phạm Văn Chèo, Củ Chi, TP.HCM',
      keeperName: keeper.trim() || 'Thủ kho',
      projectCode: projectCode.trim() || undefined,
      capacityM3: 400,
      fillPct: 15,
      isActive: true,
    };
    const defaultZones = createDefaultZones3D(id);
    update((d) => ({
      ...d,
      warehouses: [...d.warehouses, newWh],
      zones3d: [...d.zones3d, ...defaultZones],
    }));
    setSelectedWhId(id);
    setFormOpen(false);
    setCode('');
    setName('');
    setAddress('');
    setProjectCode('');
    toast(`Đã tạo kho ${newWh.code} kèm sơ đồ 3D mặc định`);
  };

  return (
    <>
      <PageHeader
        icon={<WhIcon size={18} />}
        title="02. Danh sách & Quản lý Kho"
        subtitle="Kho Tổng • Kho Chuyên dụng (Sơn PU) • Kho Dự án (tự sinh sơ đồ 3D)"
        filters={
          <select className="select" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value as typeof groupFilter)}>
            <option value="ALL">Tất cả nhóm kho</option>
            {Object.entries(WAREHOUSE_GROUP_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        }
        onExportCsv={() =>
          exportCsv('danh-sach-kho', filtered, [
            { header: 'Mã kho', value: (w) => w.code },
            { header: 'Tên kho', value: (w) => w.name },
            { header: 'Nhóm', value: (w) => WAREHOUSE_GROUP_LABEL[w.group] },
            { header: 'Thủ kho', value: (w) => w.keeperName },
            { header: '% lấp đầy', value: (w) => w.fillPct },
          ])
        }
        onCopyJson={async () => toast((await copyJson(filtered)) ? 'Đã copy JSON danh sách kho' : 'Không copy được')}
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setFormOpen(true)}>
            <Plus size={14} /> Tạo kho mới
          </button>
        }
      />

      {/* Warehouse Selector Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
        {filtered.map((w) => {
          const val = db.balances.filter((b) => b.warehouseId === w.id).reduce((s, b) => s + b.onHand * b.unitCost, 0);
          const isSelected = w.id === activeWh?.id;
          return (
            <div
              key={w.id}
              onClick={() => setSelectedWhId(w.id)}
              className="kpi-card"
              style={{
                cursor: 'pointer',
                border: isSelected ? '2px solid #454CF2' : '1px solid var(--border-color)',
                background: isSelected ? '#eef2ff40' : '#fff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{w.code}</span>
                <Pill text={WAREHOUSE_GROUP_LABEL[w.group].split(' ')[1] || w.group} color={w.group === 'MAIN' ? '#454CF2' : w.group === 'CHEMICAL' ? '#dc2626' : '#059669'} />
              </div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{w.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Thủ kho: {w.keeperName} • {w.fillPct}% đầy</div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#059669' }}>{fmtTr(val)}</div>
            </div>
          );
        })}
      </div>

      {/* Selected Warehouse Detail View */}
      {activeWh && (
        <>
          <KpiGrid
            items={[
              { label: `Giá trị tồn (${activeWh.code})`, value: fmtVnd(whValue), sub: activeWh.name, icon: <Building size={16} /> },
              { label: 'Số dòng SKU / Lô', value: String(whBalances.length), sub: `${new Set(whBalances.map((b) => b.sku)).size} mã vật tư khác nhau`, color: '#454CF2' },
              { label: '% Lấp đầy kho', value: `${activeWh.fillPct}%`, sub: `Dung tích ${activeWh.capacityM3} m³`, color: activeWh.fillPct >= 85 ? '#dc2626' : '#059669' },
              { label: 'Thủ kho phụ trách', value: activeWh.keeperName, sub: activeWh.address, color: '#d97706' },
            ]}
          />

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Tồn kho chi tiết theo Lô/FEFO &amp; Bin 3D — {activeWh.name}</h3>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpen3D(activeWh.id)}>
                <Box size={14} /> Xem &amp; Thiết kế sơ đồ 3D
              </button>
            </div>
            <div className="table-wrap">
              <table className="erp-table">
                <thead><tr><th>SKU</th><th>Tên vật tư</th><th>Bin 3D</th><th>Lô / HSD (FEFO)</th><th>Thực tế</th><th>Giữ chỗ</th><th>Khả dụng</th><th>Giá trị</th></tr></thead>
                <tbody>
                  {whBalances.map((b) => (
                    <tr key={b.id}>
                      <td className="mono" style={{ fontWeight: 700 }}>{b.sku}</td>
                      <td>{b.name}</td>
                      <td><span className="badge badge-info">{b.binCode}</span></td>
                      <td><span className="mono">{b.lotCode}</span>{b.expiryDate ? <div style={{ fontSize: 11, color: '#d97706' }}>HSD: {b.expiryDate}</div> : null}</td>
                      <td style={{ fontWeight: 700 }}>{b.onHand} {b.unit}</td>
                      <td>{b.reserved}</td>
                      <td style={{ fontWeight: 700, color: '#059669' }}>{b.onHand - b.reserved}</td>
                      <td>{fmtVnd(b.onHand * b.unitCost)}</td>
                    </tr>
                  ))}
                  {whBalances.length === 0 && (
                    <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>Kho chưa có tồn vật tư</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Tạo kho mới (tự sinh sơ đồ 3D)" footer={<><button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>Hủy</button><button type="button" className="btn btn-primary" onClick={createWarehouse}>Tạo kho</button></>}>
        <div style={gridForm}>
          <Field label="Mã kho * (vd: KHO-VIB)"><input className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /></Field>
          <Field label="Nhóm kho"><select className="select" value={group} onChange={(e) => setGroup(e.target.value as WarehouseGroup)}>{Object.entries(WAREHOUSE_GROUP_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Tên kho *" span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Địa chỉ" span><input className="input" value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
          <Field label="Thủ kho"><input className="input" value={keeper} onChange={(e) => setKeeper(e.target.value)} /></Field>
          <Field label="Mã dự án (nếu là Kho Dự án)"><input className="input" value={projectCode} onChange={(e) => setProjectCode(e.target.value)} /></Field>
        </div>
      </Modal>
    </>
  );
}
