// ERP-ST • Production Processing Service Layer (REST /api/v1/production + USE_MOCK_DATA)
import type { OrderStationStep, ProdDb, ProcessingOrder } from './prod.types';
import { MOCK_PROD_DB } from './prodMockData';

export const USE_MOCK_DATA = false;
const STORAGE_KEY = 'erp_st_production_v1';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export function prodUid(prefix = 'pr'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function nextProdCode(prefix: string, codes: string[]): string {
  const max = codes
    .filter((c) => c.startsWith(prefix + '-'))
    .map((c) => Number(c.slice(prefix.length + 1)) || 0)
    .reduce((a, b) => Math.max(a, b), 0);
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

export async function loadProdDb(): Promise<ProdDb> {
  if (!USE_MOCK_DATA) {
    const res = await fetch('/api/v1/production', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không tải được dữ liệu Sản xuất');
    return (await res.json()).data as ProdDb;
  }
  if (typeof window === 'undefined') return clone(MOCK_PROD_DB);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as ProdDb;
  } catch {
    /* ignore */
  }
  return clone(MOCK_PROD_DB);
}

export async function saveProdDb(db: ProdDb): Promise<void> {
  if (!USE_MOCK_DATA) {
    await fetch('/api/v1/production', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    });
    return;
  }
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function orderProgressPct(order: ProcessingOrder): number {
  if (order.stations.length === 0) return 0;
  const totalTarget = order.stations.reduce((s, st) => s + Math.max(st.targetQty, 1), 0);
  const totalDone = order.stations.reduce((s, st) => s + Math.min(st.completedQty, st.targetQty), 0);
  return Math.round((totalDone / totalTarget) * 100);
}

export function currentActiveStation(order: ProcessingOrder): OrderStationStep | undefined {
  return (
    order.stations.find((s) => s.status === 'RUNNING') ??
    order.stations.find((s) => s.status === 'WAITING') ??
    order.stations[order.stations.length - 1]
  );
}

export function updateStationProgress(
  db: ProdDb,
  orderId: string,
  stationId: string,
  completedQty: number,
  defectQty: number,
): ProdDb {
  const nowStr = new Date().toISOString().slice(0, 10);
  return {
    ...db,
    orders: db.orders.map((o) => {
      if (o.id !== orderId) return o;
      const nextStations = o.stations.map((st) => {
        if (st.id !== stationId) return st;
        const clamped = Math.max(0, Math.min(st.targetQty, completedQty));
        const nextStatus: OrderStationStep['status'] =
          clamped >= st.targetQty ? 'DONE' : clamped > 0 ? 'RUNNING' : 'WAITING';
        return { ...st, completedQty: clamped, defectQty: Math.max(0, defectQty), status: nextStatus, updatedAt: nowStr };
      });
      const allDone = nextStations.length > 0 && nextStations.every((s) => s.status === 'DONE');
      return {
        ...o,
        stations: nextStations,
        phase: allDone ? 'COMPLETED' : o.phase === 'COMPLETED' ? 'IN_PRODUCTION' : o.phase,
      };
    }),
  };
}
