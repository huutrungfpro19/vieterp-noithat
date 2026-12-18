'use client';
// ERP-ST • Phân hệ 04/05. Quản lý Sản xuất Thông minh (Smart MES + Hàng Gia công OEM & CNC)
import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ProdDb } from './prod.types';
import type { MesSubKey } from './types/production';
import { loadProdDb, saveProdDb } from './prodApiService';
import { MOCK_PROD_DB } from './prodMockData';
import { ProductionProvider } from './store/useProductionStore';
import MesOverviewScreen from './screens/MesOverviewScreen';
import MesOrdersKanbanScreen from './screens/MesOrdersKanbanScreen';
import MesCapacityScreen from './screens/MesCapacityScreen';
import MesBomMrpScreen from './screens/MesBomMrpScreen';
import MesShopfloorScreen from './screens/MesShopfloorScreen';
import MesReportsScreen from './screens/MesReportsScreen';
import ProductionOrdersModule from './ProductionOrdersModule';
import ProductionCncModule from './ProductionCncModule';
import PackingModule from './packing/PackingModule';

export default function ProductionShell({
  activeSub,
  onNavigateSub,
}: {
  activeSub: MesSubKey;
  onNavigateSub: (sub: MesSubKey) => void;
}) {
  const [oemDb, setOemDb] = useState<ProdDb>(MOCK_PROD_DB);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [shopfloorOrderId, setShopfloorOrderId] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const toast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToastState({ msg, type });
    window.setTimeout(() => setToastState((c) => (c?.msg === msg ? null : c)), 3200);
  }, []);

  useEffect(() => {
    loadProdDb()
      .then(setOemDb)
      .catch(() => undefined);
  }, []);

  const updateOem = useCallback((fn: (d: ProdDb) => ProdDb) => {
    setOemDb((prev) => {
      const next = fn(prev);
      void saveProdDb(next);
      return next;
    });
  }, []);

  return (
    <ProductionProvider>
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

        {activeSub === 'mes_overview' && (
          <MesOverviewScreen
            onNavigate={onNavigateSub}
            onOpenOrder={(id) => {
              setSelectedOrderId(id);
              onNavigateSub('mes_orders');
            }}
            toast={toast}
          />
        )}

        {activeSub === 'mes_orders' && (
          <MesOrdersKanbanScreen
            selectedOrderId={selectedOrderId}
            onSelectOrder={setSelectedOrderId}
            onOpenShopfloor={(id) => {
              setShopfloorOrderId(id);
              setSelectedOrderId(null);
              onNavigateSub('mes_shopfloor');
            }}
            toast={toast}
          />
        )}

        {activeSub === 'mes_capacity' && <MesCapacityScreen toast={toast} />}
        {activeSub === 'mes_bom_mrp' && <MesBomMrpScreen toast={toast} />}
        {activeSub === 'mes_shopfloor' && <MesShopfloorScreen initialOrderId={shopfloorOrderId} toast={toast} />}
        {activeSub === 'mes_reports' && <MesReportsScreen toast={toast} />}

        {activeSub === 'prod_orders' && (
          <ProductionOrdersModule
            db={oemDb}
            update={updateOem}
            onNavigate={(s) => onNavigateSub(s === 'prod_cnc' ? 'prod_cnc' : 'prod_orders')}
            toast={toast}
          />
        )}
        {activeSub === 'prod_cnc' && (
          <ProductionCncModule
            db={oemDb}
            update={updateOem}
            onNavigate={() => onNavigateSub('prod_orders')}
            toast={toast}
          />
        )}
        {activeSub === 'prod_packing' && <PackingModule toast={toast} />}
      </div>
    </ProductionProvider>
  );
}
