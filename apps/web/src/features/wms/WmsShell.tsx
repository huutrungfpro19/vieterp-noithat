'use client';
// ERP-ST • Phân hệ 04. Kho & Vật tư (WMS Nội Thất) — Shell điều phối 8 màn hình con
import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { WmsDb, WmsSubKey } from './wms.types';
import { loadWmsDb, saveWmsDb } from './wmsApiService';
import { MOCK_WMS_DB } from './wmsMockData';
import WmsOverview from './WmsOverview';
import WmsWarehouses from './WmsWarehouses';
import Warehouse3DViewer from './Warehouse3DViewer';
import WmsInbound from './WmsInbound';
import WmsOutbound from './WmsOutbound';
import WmsBorrow from './WmsBorrow';
import WmsInventory from './WmsInventory';
import WmsCycleCount from './WmsCycleCount';
import WmsCatalog from './WmsCatalog';

interface Props {
  activeSub: WmsSubKey;
  onNavigateSub: (sub: WmsSubKey) => void;
  operatorName: string;
}

export default function WmsShell({ activeSub, onNavigateSub, operatorName }: Props) {
  const [db, setDb] = useState<WmsDb>(MOCK_WMS_DB);
  const [loading, setLoading] = useState(true);
  const [focusWhId, setFocusWhId] = useState<string | undefined>(undefined);
  const [focusSku, setFocusSku] = useState<string | undefined>(undefined);
  const [toastState, setToastState] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const toast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToastState({ msg, type });
    window.setTimeout(() => setToastState((c) => (c?.msg === msg ? null : c)), 3200);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadWmsDb()
      .then((data) => {
        if (mounted) setDb(data);
      })
      .catch(() => {
        if (mounted) toast('Không tải được dữ liệu WMS, dùng dữ liệu mẫu', 'error');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [toast]);

  const update = useCallback((fn: (d: WmsDb) => WmsDb) => {
    setDb((prev) => {
      const next = fn(prev);
      void saveWmsDb(next);
      return next;
    });
  }, []);

  const jumpTo3D = (warehouseId: string, sku?: string) => {
    setFocusWhId(warehouseId);
    setFocusSku(sku ?? '');
    onNavigateSub('wms_3d');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toastState && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 10,
            background: toastState.type === 'error' ? '#991B1B' : '#065F46',
            color: '#fff',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          }}
        >
          {toastState.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toastState.msg}</span>
        </div>
      )}

      {loading && (
        <div className="panel" style={{ padding: 14, fontSize: 13, color: 'var(--text-muted)' }}>
          Đang đồng bộ dữ liệu Kho &amp; Vật tư (WMS)...
        </div>
      )}

      {activeSub === 'wms_overview' && <WmsOverview db={db} onNavigate={onNavigateSub} toast={toast} />}
      {activeSub === 'wms_warehouses' && <WmsWarehouses db={db} update={update} onOpen3D={(id) => jumpTo3D(id)} toast={toast} />}
      {activeSub === 'wms_3d' && (
        <Warehouse3DViewer
          warehouses={db.warehouses}
          zones={db.zones3d}
          balances={db.balances}
          initialWarehouseId={focusWhId}
          initialHighlightSku={focusSku}
          onSaveZones={(whId, nextZones) =>
            update((d) => ({
              ...d,
              zones3d: [...d.zones3d.filter((z) => z.warehouseId !== whId), ...nextZones],
            }))
          }
          toast={toast}
        />
      )}
      {activeSub === 'wms_inbound' && <WmsInbound db={db} update={update} operatorName={operatorName} toast={toast} />}
      {activeSub === 'wms_outbound' && <WmsOutbound db={db} update={update} operatorName={operatorName} toast={toast} />}
      {activeSub === 'wms_borrow' && <WmsBorrow db={db} update={update} operatorName={operatorName} toast={toast} />}
      {activeSub === 'wms_inventory' && <WmsInventory db={db} onJumpTo3D={jumpTo3D} toast={toast} />}
      {activeSub === 'wms_cycle_count' && <WmsCycleCount db={db} update={update} operatorName={operatorName} toast={toast} />}
      {activeSub === 'wms_catalog' && <WmsCatalog toast={toast} />}
    </div>
  );
}
