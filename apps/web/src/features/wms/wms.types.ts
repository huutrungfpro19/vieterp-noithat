// ERP-ST • Phân hệ 04. Kho & Vật tư (WMS Nội Thất) — Domain Types (12 Collections)

export type WmsSubKey =
  | 'wms_overview'
  | 'wms_warehouses'
  | 'wms_3d'
  | 'wms_inbound'
  | 'wms_outbound'
  | 'wms_borrow'
  | 'wms_inventory'
  | 'wms_cycle_count'
  | 'wms_catalog';

export type WarehouseGroup = 'MAIN' | 'CHEMICAL' | 'PROJECT';

export interface Warehouse {
  id: string;
  code: string; // KHO-TONG, KHO-SON, KHO-CC1
  name: string;
  group: WarehouseGroup;
  address: string;
  keeperName: string;
  projectCode?: string;
  capacityM3: number;
  fillPct: number;
  isActive: boolean;
}

export type ZoneKind = 'PALLET_RACK' | 'MDF_ZONE' | 'QC_ZONE' | 'PAINT_CABINET' | 'PACKING' | 'DOCK';

export interface WarehouseZone3D {
  id: string;
  warehouseId: string;
  binCode: string; // A1-01, MDF-01, KCS-01, SON-01
  name: string;
  kind: ZoneKind;
  x: number;
  z: number;
  length: number;
  width: number;
  height: number;
  levels: number;
  rotationDeg: number; // 0 | 90 | 180 | 270
  fillPct: number; // 0..100
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  taxCode: string;
  address: string;
  phone: string;
  contactName: string;
}

export type AbcClass = 'A' | 'B' | 'C';
export type ItemCategory = 'MATERIAL' | 'PRODUCT' | 'HARDWARE';

export interface InventoryBalance {
  id: string;
  sku: string;
  name: string;
  category: ItemCategory;
  unit: string;
  warehouseId: string;
  binCode: string;
  lotCode: string;
  expiryDate?: string; // YYYY-MM-DD (FEFO cho sơn/keo/hóa chất)
  onHand: number;
  reserved: number; // giữ chỗ cho BOM
  onOrder: number; // đang về trên PO
  rop: number; // điểm đặt hàng lại
  unitCost: number;
  abcClass: AbcClass;
  bomCode?: string;
  lengthMm?: number;
  widthMm?: number;
  heightMm?: number;
  weightKg?: number;
}

export type LedgerTxType =
  | 'NHAP_KHO'
  | 'XUAT_KHO'
  | 'XUAT_BOM'
  | 'HOAN_TRA'
  | 'MUON_VAT_TU'
  | 'CAP_BU'
  | 'CHUYEN_KHO'
  | 'KIEM_KE';

export interface StockLedgerEntry {
  id: string;
  sku: string;
  itemName: string;
  warehouseId: string;
  binCode: string;
  lotCode: string;
  txType: LedgerTxType;
  docCode: string;
  qtyBefore: number;
  qtyDelta: number;
  qtyAfter: number;
  operatorName: string;
  note: string;
  createdAt: string;
}

export type InboundStatus = 'WAIT_QC' | 'WAIT_PUTAWAY' | 'COMPLETED';

export interface InboundLine {
  id: string;
  sku: string;
  name: string;
  unit: string;
  docQty: number;
  actualQty: number;
  passedQty: number;
  failedQty: number;
  unitPrice: number;
  lotCode: string;
  expiryDate?: string;
  targetBin: string;
}

export interface InboundDoc {
  id: string;
  code: string; // PNK-2026-001
  warehouseId: string;
  supplierId: string;
  supplierName: string;
  supplierTaxCode: string;
  supplierAddress: string;
  delivererName: string;
  delivererPhone: string;
  vehiclePlate: string;
  invoiceNo: string;
  invoiceDate: string;
  ocrImageUrl?: string;
  skipQc: boolean;
  status: InboundStatus;
  vatPct: number;
  operatorName: string;
  note: string;
  lines: InboundLine[];
  createdAt: string;
}

export interface OutboundLine {
  id: string;
  sku: string;
  name: string;
  unit: string;
  qty: number;
  unitCost: number;
  binCode: string;
  lotCode: string;
}

export interface OutboundDoc {
  id: string;
  code: string; // PXK-2026-001
  warehouseId: string;
  projectCode: string;
  bomCode: string;
  receiveDept: string;
  receiverName: string;
  receiverPhone: string;
  vehiclePlate: string;
  reason: string;
  note: string;
  operatorName: string;
  lines: OutboundLine[];
  createdAt: string;
}

export interface BomIssue {
  id: string;
  bomCode: string;
  projectCode: string;
  projectName: string;
  sku: string;
  itemName: string;
  unit: string;
  quotaQty: number; // Định mức
  issuedQty: number; // Đã cấp
  consumedQty: number; // Tiêu hao thực tế
  warehouseId: string;
  status: 'OPEN' | 'PARTIAL' | 'DONE';
}

export type BorrowStatus = 'BORROWING' | 'PARTIAL' | 'RETURNED';

export interface BorrowSlip {
  id: string;
  code: string; // PMV-2026-001
  fromWarehouseId: string;
  toWarehouseId: string;
  sku: string;
  itemName: string;
  unit: string;
  borrowedQty: number;
  returnedQty: number;
  dueDate: string; // YYYY-MM-DD
  status: BorrowStatus;
  operatorName: string;
  note: string;
  createdAt: string;
}

export interface WarehouseTransfer {
  id: string;
  code: string; // DCK-2026-001
  fromWarehouseId: string;
  toWarehouseId: string;
  projectCode: string;
  sku: string;
  itemName: string;
  unit: string;
  qty: number;
  unitCost: number;
  receiveDept: string;
  receiverName: string;
  operatorName: string;
  createdAt: string;
}

export type ReturnCondition = 'FULL_SHEET' | 'OFFCUT' | 'SEALED_BOX';

export interface MaterialReturn {
  id: string;
  code: string; // HTV-2026-001
  fromDept: string;
  toWarehouseId: string;
  projectCode: string;
  sku: string;
  itemName: string;
  unit: string;
  qty: number;
  condition: ReturnCondition;
  binCode: string;
  operatorName: string;
  note: string;
  createdAt: string;
}

export type CycleCountMode = 'PRODUCT' | 'MATERIAL' | 'BOM_OUTBOUND';

export interface CycleCountLine {
  id: string;
  balanceId: string;
  sku: string;
  name: string;
  unit: string;
  warehouseId: string;
  binCode: string;
  lotCode: string;
  mode: CycleCountMode;
  bomCode?: string;
  systemQty: number;
  actualQty: number;
  unitCost: number;
  reconciled: boolean;
}

export interface MonthlyWmsFlow {
  month: string;
  inboundValue: number;
  outboundValue: number;
}

export interface WmsDb {
  warehouses: Warehouse[];
  zones3d: WarehouseZone3D[];
  suppliers: Supplier[];
  balances: InventoryBalance[];
  ledger: StockLedgerEntry[];
  inbounds: InboundDoc[];
  outbounds: OutboundDoc[];
  bomIssues: BomIssue[];
  borrows: BorrowSlip[];
  transfers: WarehouseTransfer[];
  returns: MaterialReturn[];
  cycleCounts: CycleCountLine[];
  monthlyFlow: MonthlyWmsFlow[];
}

export const WAREHOUSE_GROUP_LABEL: Record<WarehouseGroup, string> = {
  MAIN: 'Kho Tổng',
  CHEMICAL: 'Kho Chuyên dụng (Sơn & Hóa chất)',
  PROJECT: 'Kho Dự án',
};

export const ZONE_KIND_LABEL: Record<ZoneKind, string> = {
  PALLET_RACK: 'Kệ Pallet',
  MDF_ZONE: 'Khu ván MDF',
  QC_ZONE: 'Khu KCS (QC)',
  PAINT_CABINET: 'Tủ sơn PU',
  PACKING: 'Khu đóng gói',
  DOCK: 'Cửa Dock',
};

export const ZONE_KIND_COLOR: Record<ZoneKind, string> = {
  PALLET_RACK: '#454CF2',
  MDF_ZONE: '#0ea5e9',
  QC_ZONE: '#d97706',
  PAINT_CABINET: '#dc2626',
  PACKING: '#059669',
  DOCK: '#64748b',
};

export const INBOUND_STATUS_LABEL: Record<InboundStatus, string> = {
  WAIT_QC: 'Chờ kiểm KCS',
  WAIT_PUTAWAY: 'Chờ Putaway',
  COMPLETED: 'Hoàn tất',
};

export const BORROW_STATUS_LABEL: Record<BorrowStatus, string> = {
  BORROWING: 'Đang mượn',
  PARTIAL: 'Cấp bù một phần',
  RETURNED: 'Đã hoàn trả đủ',
};

export const RETURN_CONDITION_LABEL: Record<ReturnCondition, string> = {
  FULL_SHEET: 'Nguyên tấm',
  OFFCUT: 'Tấm lỡ (Offcut)',
  SEALED_BOX: 'Phụ kiện nguyên bao bì',
};

export const TX_TYPE_LABEL: Record<LedgerTxType, string> = {
  NHAP_KHO: 'Nhập kho',
  XUAT_KHO: 'Xuất kho',
  XUAT_BOM: 'Xuất theo BOM',
  HOAN_TRA: 'Hoàn trả xưởng',
  MUON_VAT_TU: 'Mượn vật tư',
  CAP_BU: 'Cấp bù trừ nợ',
  CHUYEN_KHO: 'Chuyển Kho tổng → DA',
  KIEM_KE: 'Điều chỉnh kiểm kê',
};
