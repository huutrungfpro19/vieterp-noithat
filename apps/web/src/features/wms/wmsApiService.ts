// ERP-ST • WMS Service Layer (REST /api/v1/wms + USE_MOCK_DATA + Atomic Ledger Logic)
import type {
  BorrowSlip,
  CycleCountLine,
  InboundDoc,
  InventoryBalance,
  LedgerTxType,
  MaterialReturn,
  OutboundDoc,
  StockLedgerEntry,
  WmsDb,
} from './wms.types';
import { MOCK_WMS_DB } from './wmsMockData';

export const USE_MOCK_DATA = false;
const STORAGE_KEY = 'erp_st_wms_v1';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export function wmsUid(prefix = 'wms'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function nextWmsCode(prefix: string, codes: string[]): string {
  const max = codes
    .filter((c) => c.startsWith(prefix + '-'))
    .map((c) => Number(c.slice(prefix.length + 1)) || 0)
    .reduce((a, b) => Math.max(a, b), 0);
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

export async function loadWmsDb(): Promise<WmsDb> {
  if (!USE_MOCK_DATA) {
    const res = await fetch('/api/v1/wms', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không tải được dữ liệu Kho & Vật tư');
    return (await res.json()).data as WmsDb;
  }
  if (typeof window === 'undefined') return clone(MOCK_WMS_DB);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as WmsDb;
  } catch {
    /* ignore */
  }
  return clone(MOCK_WMS_DB);
}

export async function saveWmsDb(db: WmsDb): Promise<void> {
  if (!USE_MOCK_DATA) {
    await fetch('/api/v1/wms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    });
    return;
  }
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function applyStockDelta(
  balances: InventoryBalance[],
  ledger: StockLedgerEntry[],
  opts: {
    sku: string;
    name: string;
    unit: string;
    warehouseId: string;
    binCode: string;
    lotCode: string;
    expiryDate?: string;
    delta: number;
    unitCost: number;
    txType: LedgerTxType;
    docCode: string;
    operatorName: string;
    note: string;
  },
): { balances: InventoryBalance[]; ledger: StockLedgerEntry[] } {
  const nextBalances = [...balances];
  const idx = nextBalances.findIndex(
    (b) => b.sku === opts.sku && b.warehouseId === opts.warehouseId && b.lotCode === opts.lotCode,
  );
  const qtyBefore = idx >= 0 ? nextBalances[idx].onHand : 0;
  const qtyAfter = Math.max(0, qtyBefore + opts.delta);

  if (idx >= 0) {
    nextBalances[idx] = { ...nextBalances[idx], onHand: qtyAfter, binCode: opts.binCode || nextBalances[idx].binCode };
  } else if (opts.delta > 0) {
    nextBalances.unshift({
      id: wmsUid('bal'),
      sku: opts.sku,
      name: opts.name,
      category: 'MATERIAL',
      unit: opts.unit,
      warehouseId: opts.warehouseId,
      binCode: opts.binCode || 'A1-01',
      lotCode: opts.lotCode || 'LOT-NEW',
      expiryDate: opts.expiryDate,
      onHand: qtyAfter,
      reserved: 0,
      onOrder: 0,
      rop: 20,
      unitCost: opts.unitCost,
      abcClass: 'B',
    });
  }

  const entry: StockLedgerEntry = {
    id: wmsUid('lg'),
    sku: opts.sku,
    itemName: opts.name,
    warehouseId: opts.warehouseId,
    binCode: opts.binCode || 'A1-01',
    lotCode: opts.lotCode || 'LOT-NEW',
    txType: opts.txType,
    docCode: opts.docCode,
    qtyBefore,
    qtyDelta: opts.delta,
    qtyAfter,
    operatorName: opts.operatorName,
    note: opts.note,
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };

  return { balances: nextBalances, ledger: [entry, ...ledger] };
}

/** Putaway phiếu nhập vào Bin 3D & ghi Thẻ kho */
export function putawayInboundDoc(db: WmsDb, inboundId: string, operatorName: string): WmsDb {
  const doc = db.inbounds.find((i) => i.id === inboundId);
  if (!doc || doc.status === 'COMPLETED') return db;

  let balances = db.balances;
  let ledger = db.ledger;
  for (const line of doc.lines) {
    if (line.passedQty <= 0) continue;
    const res = applyStockDelta(balances, ledger, {
      sku: line.sku,
      name: line.name,
      unit: line.unit,
      warehouseId: doc.warehouseId,
      binCode: line.targetBin,
      lotCode: line.lotCode,
      expiryDate: line.expiryDate,
      delta: line.passedQty,
      unitCost: line.unitPrice,
      txType: 'NHAP_KHO',
      docCode: doc.code,
      operatorName,
      note: `Putaway từ ${doc.supplierName}`,
    });
    balances = res.balances;
    ledger = res.ledger;
  }

  return {
    ...db,
    balances,
    ledger,
    inbounds: db.inbounds.map((i) =>
      i.id === inboundId ? { ...i, status: 'COMPLETED', operatorName } : i,
    ),
  };
}

/** Tạo phiếu xuất kho & trừ tồn + ghi Thẻ kho */
export function createOutboundAndDeduct(db: WmsDb, doc: OutboundDoc): WmsDb {
  let balances = db.balances;
  let ledger = db.ledger;
  for (const l of doc.lines) {
    const res = applyStockDelta(balances, ledger, {
      sku: l.sku,
      name: l.name,
      unit: l.unit,
      warehouseId: doc.warehouseId,
      binCode: l.binCode,
      lotCode: l.lotCode,
      delta: -Math.abs(l.qty),
      unitCost: l.unitCost,
      txType: doc.bomCode ? 'XUAT_BOM' : 'XUAT_KHO',
      docCode: doc.code,
      operatorName: doc.operatorName,
      note: `${doc.receiveDept} • ${doc.receiverName}`,
    });
    balances = res.balances;
    ledger = res.ledger;
  }
  return { ...db, balances, ledger, outbounds: [doc, ...db.outbounds] };
}

/** Hoàn trả vật tư thừa từ xưởng vào kho */
export function recordMaterialReturn(db: WmsDb, ret: MaterialReturn): WmsDb {
  const res = applyStockDelta(db.balances, db.ledger, {
    sku: ret.sku,
    name: ret.itemName,
    unit: ret.unit,
    warehouseId: ret.toWarehouseId,
    binCode: ret.binCode,
    lotCode: 'LOT-RET',
    delta: ret.qty,
    unitCost: db.balances.find((b) => b.sku === ret.sku)?.unitCost ?? 0,
    txType: 'HOAN_TRA',
    docCode: ret.code,
    operatorName: ret.operatorName,
    note: `Hoàn trả từ ${ret.fromDept} (${ret.condition})`,
  });
  return { ...db, balances: res.balances, ledger: res.ledger, returns: [ret, ...db.returns] };
}

/** Cấp bù trừ nợ phiếu mượn (ghi Thẻ kho cả 2 đầu kho) */
export function offsetBorrowSlip(
  db: WmsDb,
  borrowId: string,
  returnQty: number,
  sourceWarehouseId: string,
  operatorName: string,
): WmsDb {
  const slip = db.borrows.find((b) => b.id === borrowId);
  if (!slip || returnQty <= 0) return db;
  const remaining = slip.borrowedQty - slip.returnedQty;
  const qty = Math.min(remaining, returnQty);
  const nextReturned = slip.returnedQty + qty;
  const nextStatus: BorrowSlip['status'] =
    nextReturned >= slip.borrowedQty ? 'RETURNED' : 'PARTIAL';

  const cost = db.balances.find((b) => b.sku === slip.sku)?.unitCost ?? 0;
  // Trừ ở kho nguồn cấp bù
  let res = applyStockDelta(db.balances, db.ledger, {
    sku: slip.sku,
    name: slip.itemName,
    unit: slip.unit,
    warehouseId: sourceWarehouseId,
    binCode: 'A1-01',
    lotCode: 'LOT-BU',
    delta: -qty,
    unitCost: cost,
    txType: 'CAP_BU',
    docCode: slip.code,
    operatorName,
    note: `Cấp bù trừ nợ cho phiếu ${slip.code}`,
  });
  // Cộng trả về kho cho mượn ban đầu
  res = applyStockDelta(res.balances, res.ledger, {
    sku: slip.sku,
    name: slip.itemName,
    unit: slip.unit,
    warehouseId: slip.fromWarehouseId,
    binCode: 'A1-01',
    lotCode: 'LOT-BU',
    delta: qty,
    unitCost: cost,
    txType: 'CAP_BU',
    docCode: slip.code,
    operatorName,
    note: `Nhận cấp bù từ phiếu ${slip.code}`,
  });

  return {
    ...db,
    balances: res.balances,
    ledger: res.ledger,
    borrows: db.borrows.map((b) =>
      b.id === borrowId ? { ...b, returnedQty: nextReturned, status: nextStatus } : b,
    ),
  };
}

/** Chốt kiểm kê ABC & ghi bút toán KIEM_KE vào Thẻ kho */
export function reconcileCycleCount(db: WmsDb, line: CycleCountLine, operatorName: string): WmsDb {
  const delta = line.actualQty - line.systemQty;
  let balances = db.balances;
  let ledger = db.ledger;
  if (delta !== 0) {
    const res = applyStockDelta(balances, ledger, {
      sku: line.sku,
      name: line.name,
      unit: line.unit,
      warehouseId: line.warehouseId,
      binCode: line.binCode,
      lotCode: line.lotCode,
      delta,
      unitCost: line.unitCost,
      txType: 'KIEM_KE',
      docCode: `KK-${new Date().toISOString().slice(0, 10)}`,
      operatorName,
      note: `Kiểm kê ABC (${line.mode}): Hệ thống ${line.systemQty} → Thực tế ${line.actualQty}`,
    });
    balances = res.balances;
    ledger = res.ledger;
  }
  return {
    ...db,
    balances,
    ledger,
    cycleCounts: db.cycleCounts.map((c) =>
      c.id === line.id ? { ...c, systemQty: line.actualQty, reconciled: true } : c,
    ),
  };
}
