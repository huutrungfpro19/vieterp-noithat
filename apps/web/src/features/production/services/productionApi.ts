// ERP-ST • Smart MES Service Layer (REST /api/v1/production/mes + USE_MOCK_DATA)
import type { MesState } from '../types/production';
import { SEED_MES_STATE } from '../data/seedProduction';

export const USE_MOCK_DATA = false;
const STORAGE_KEY = 'erp_st_smart_mes_v1';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export async function loadMesState(): Promise<MesState> {
  if (!USE_MOCK_DATA) {
    const res = await fetch('/api/v1/production/mes', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không tải được dữ liệu Smart MES');
    return (await res.json()).data as MesState;
  }
  if (typeof window === 'undefined') return clone(SEED_MES_STATE);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as MesState;
  } catch {
    /* ignore */
  }
  return clone(SEED_MES_STATE);
}

export async function saveMesState(state: MesState): Promise<void> {
  if (!USE_MOCK_DATA) {
    await fetch('/api/v1/production/mes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    return;
  }
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
