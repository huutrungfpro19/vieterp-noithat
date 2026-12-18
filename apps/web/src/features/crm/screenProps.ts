import type { CrmDb, CrmEmployee, CrmSubKey } from './crm.types';

export interface ScreenProps {
  db: CrmDb;
  update: (fn: (d: CrmDb) => CrmDb) => void;
  emps: CrmEmployee[];
  empName: (id: string) => string;
  toast: (msg: string, type?: 'success' | 'error') => void;
  navigate: (sub: CrmSubKey) => void;
}
