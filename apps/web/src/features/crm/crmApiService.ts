// ERP-ST • CRM API service — REST /api/v1/crm hoặc Mock (localStorage)
import type { Boq, BoqLine, CrmDb, Quote } from './crm.types';
import { MOCK_DB } from './crmMockData';

export const USE_MOCK_DATA = false;
const STORAGE_KEY = 'erp_st_crm_v2';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export async function loadCrmDb(): Promise<CrmDb> {
  if (!USE_MOCK_DATA) {
    const res = await fetch('/api/v1/crm', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không tải được dữ liệu CRM');
    return (await res.json()).data as CrmDb;
  }
  if (typeof window === 'undefined') return clone(MOCK_DB);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as CrmDb;
  } catch {
    /* ignore */
  }
  return clone(MOCK_DB);
}

export async function saveCrmDb(db: CrmDb): Promise<void> {
  if (!USE_MOCK_DATA) {
    await fetch('/api/v1/crm', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    });
    return;
  }
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetCrmDb(): CrmDb {
  if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
  return clone(MOCK_DB);
}

// ---------- Helpers nghiệp vụ ----------
export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Sequence mã theo tiền tố: KH-0007, CH-0012, BOQ-0003 ... */
export function nextCode(prefix: string, codes: string[]): string {
  const max = codes
    .filter((c) => c.startsWith(prefix + '-'))
    .map((c) => Number(c.slice(prefix.length + 1)) || 0)
    .reduce((a, b) => Math.max(a, b), 0);
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
}

export function boqTotals(lines: BoqLine[]) {
  const base = lines.reduce((s, l) => s + l.qty * l.unitCost, 0);
  const withWaste = lines.reduce((s, l) => s + l.qty * (1 + l.wastePct / 100) * l.unitCost, 0);
  const avgWaste = base > 0 ? ((withWaste - base) / base) * 100 : 0;
  return { base, withWaste, avgWaste };
}

export function quoteTotals(q: Pick<Quote, 'lines' | 'discountPct' | 'vatPct'>) {
  const cost = q.lines.reduce((s, l) => s + l.qty * l.unitCost, 0);
  const revenue = q.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  const discount = (revenue * q.discountPct) / 100;
  const net = revenue - discount;
  const vat = (net * q.vatPct) / 100;
  const total = net + vat;
  const margin = net > 0 ? ((net - cost) / net) * 100 : 0;
  return { cost, revenue, discount, net, vat, total, margin };
}

export function marginTone(m: number): { color: string; bg: string } {
  if (m >= 22) return { color: '#059669', bg: '#ecfdf5' };
  if (m >= 18) return { color: '#d97706', bg: '#fffbeb' };
  return { color: '#dc2626', bg: '#fef2f2' };
}

export function boqToQuoteLines(boq: Boq, salePriceOf: (itemId: string) => number | undefined) {
  return boq.lines.map((l) => ({
    id: uid('ql'),
    itemId: l.itemId,
    name: l.name,
    unit: l.unit,
    qty: Math.round(l.qty * (1 + l.wastePct / 100) * 100) / 100,
    unitCost: l.unitCost,
    unitPrice: salePriceOf(l.itemId) ?? Math.round(l.unitCost * 1.3),
  }));
}
