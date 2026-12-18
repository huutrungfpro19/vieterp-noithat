'use client';
// ERP-ST • Phân hệ 03. CRM & Bán hàng — Shell điều phối 8 màn hình con
import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { CrmDb, CrmEmployee, CrmSubKey } from './crm.types';
import { loadCrmDb, saveCrmDb } from './crmApiService';
import { MOCK_DB } from './crmMockData';
import CrmOverview from './CrmOverview';
import CrmCustomers from './CrmCustomers';
import CrmPipeline from './CrmPipeline';
import CrmSurveys from './CrmSurveys';
import CrmBoq from './CrmBoq';
import CrmQuotes from './CrmQuotes';
import CrmContracts from './CrmContracts';
import CrmCatalog from './CrmCatalog';

const DEFAULT_EMPS: CrmEmployee[] = [
  { id: 'NV003', name: 'Trần Thu Hà (Sales)' },
  { id: 'NV005', name: 'Phạm Quốc Huy (Sales)' },
  { id: 'NV006', name: 'Nguyễn Minh Tuấn (KTS)' },
  { id: 'NV007', name: 'Lê Thảo Vy (KTS 3D)' },
  { id: 'NV008', name: 'Võ Thành Đạt (KS Dự toán)' },
];

export interface CrmShellProps {
  activeSub: CrmSubKey;
  onNavigateSub: (sub: CrmSubKey) => void;
  employees?: CrmEmployee[];
}

export default function CrmShell({ activeSub, onNavigateSub, employees }: CrmShellProps) {
  const [db, setDb] = useState<CrmDb>(MOCK_DB);
  const [loading, setLoading] = useState(true);
  const [toastState, setToastState] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const emps = employees && employees.length > 0 ? employees : DEFAULT_EMPS;
  const empName = useCallback(
    (id: string) => emps.find((e) => e.id === id)?.name ?? id,
    [emps],
  );

  const toast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToastState({ msg, type });
    window.setTimeout(() => setToastState((cur) => (cur?.msg === msg ? null : cur)), 3200);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadCrmDb()
      .then((data) => {
        if (mounted) setDb(data);
      })
      .catch(() => {
        if (mounted) toast('Không tải được dữ liệu CRM, dùng dữ liệu mẫu', 'error');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [toast]);

  const update = useCallback((fn: (d: CrmDb) => CrmDb) => {
    setDb((prev) => {
      const next = fn(prev);
      void saveCrmDb(next);
      return next;
    });
  }, []);

  const props = {
    db,
    update,
    emps,
    empName,
    toast,
    navigate: onNavigateSub,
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
            color: '#FFFFFF',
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
        <div className="panel" style={{ padding: 16, fontSize: 13, color: 'var(--text-muted)' }}>
          Đang đồng bộ dữ liệu CRM &amp; Bán hàng...
        </div>
      )}

      {activeSub === 'crm_overview' && <CrmOverview {...props} />}
      {activeSub === 'crm_customers' && <CrmCustomers {...props} />}
      {activeSub === 'crm_pipeline' && <CrmPipeline {...props} />}
      {activeSub === 'crm_surveys' && <CrmSurveys {...props} />}
      {activeSub === 'crm_boq' && <CrmBoq {...props} />}
      {activeSub === 'crm_quotes' && <CrmQuotes {...props} />}
      {activeSub === 'crm_contracts' && <CrmContracts {...props} />}
      {activeSub === 'crm_catalog' && <CrmCatalog {...props} />}
    </div>
  );
}
