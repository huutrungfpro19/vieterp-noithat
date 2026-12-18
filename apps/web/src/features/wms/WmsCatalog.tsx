'use client';
// 09. Danh mục Vật tư & Hàng hóa (Đồng bộ 2 chiều với CRM mục 08)
import React, { useCallback, useEffect, useState } from 'react';
import type { CrmDb } from '@/features/crm/crm.types';
import { loadCrmDb, saveCrmDb } from '@/features/crm/crmApiService';
import { MOCK_DB } from '@/features/crm/crmMockData';
import CrmCatalog from '@/features/crm/CrmCatalog';

export default function WmsCatalog({
  toast,
}: {
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [crmDb, setCrmDb] = useState<CrmDb>(MOCK_DB);

  useEffect(() => {
    loadCrmDb()
      .then(setCrmDb)
      .catch(() => undefined);
  }, []);

  const update = useCallback((fn: (d: CrmDb) => CrmDb) => {
    setCrmDb((prev) => {
      const next = fn(prev);
      void saveCrmDb(next);
      return next;
    });
  }, []);

  return (
    <CrmCatalog
      db={crmDb}
      update={update}
      emps={[]}
      empName={(id) => id}
      toast={toast}
      navigate={() => undefined}
      title="09. Danh mục Vật tư & Hàng hóa"
    />
  );
}
