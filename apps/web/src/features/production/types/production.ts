// ERP-ST • Phân hệ 04. Quản lý Sản xuất Thông minh (Smart MES) — Data Models

export type MesSubKey =
  | 'mes_overview'
  | 'mes_orders'
  | 'mes_capacity'
  | 'mes_bom_mrp'
  | 'mes_shopfloor'
  | 'mes_reports'
  | 'prod_orders'
  | 'prod_cnc'
  | 'prod_packing';

export interface ProductionStage {
  id: string;
  code: 'SAW' | 'EDGE' | 'CNC' | 'NAIL_ASM' | 'PAINT' | 'QC_PACK';
  name: string;
  shortName: string;
  workcenterName: string;
  dailyCapacityHours: number;
  sequenceOrder: number;
  colorHex: string;
}

export interface BomMaterialItem {
  id: string;
  materialCode: string;
  materialName: string;
  unit: string; // 'Tấm' | 'm²' | 'm dài' | 'Cái' | 'Bộ' | 'Lít'
  qtyPerUnit: number;
  wastePercent: number;
  currentStock: number;
  unitCost: number;
}

export interface BomHeader {
  id: string;
  code: string;
  productName: string;
  unit: string;
  laborNormHours: number;
  laborRatePerHour: number;
  routingStages: string[]; // stage IDs
  materials: BomMaterialItem[];
}

export type OrderType = 'PROJECT' | 'OEM' | 'SAMPLE';
export type OrderPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type MaterialStatus = 'ENOUGH' | 'SHORTAGE' | 'PR_CREATED';

export interface OrderGoodsLine {
  id: string;
  itemCode: string;
  itemName: string;
  unit: string;
  qtyPlanned: number;
  qtyProduced: number;
  qtyNg: number;
  qtyWarehoused: number; // Đã nhập kho thành phẩm theo LSX
  binLocation: string;
}

export interface ProductionOrder {
  id: string;
  orderCode: string; // LSX-2026-001
  projectName: string;
  orderType: OrderType;
  bomId: string;
  productName: string;
  qtyPlanned: number;
  qtyCompleted: number;
  qtyNg: number;
  currentStageId: string;
  priority: OrderPriority;
  dueDate: string; // YYYY-MM-DD
  materialStatus: MaterialStatus;
  hoursRemainingByStage: Record<string, number>;
  stageProgressMap: Record<string, number>; // qty completed at each stage
  goodsLines: OrderGoodsLine[]; // Quản lý hàng theo lệnh sản xuất
  actualCost?: number;
}

export interface ShopfloorLog {
  id: string;
  timestamp: string;
  orderId: string;
  orderCode: string;
  stageId: string;
  stageName: string;
  qtyOk: number;
  qtyNg: number;
  defectReason: string;
  operatorTeam: string;
}

export interface PurchaseRequest {
  id: string;
  prCode: string;
  materialCode: string;
  materialName: string;
  qtyRequested: number;
  unit: string;
  sourceOrderId?: string;
  status: 'PENDING' | 'ORDERED';
  createdAt: string;
}

export interface MesState {
  stages: ProductionStage[];
  boms: BomHeader[];
  orders: ProductionOrder[];
  logs: ShopfloorLog[];
  purchaseRequests: PurchaseRequest[];
}

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  PROJECT: 'Dự án Nội thất',
  OEM: 'Gia công OEM',
  SAMPLE: 'Hàng mẫu',
};

export const PRIORITY_LABEL: Record<OrderPriority, { label: string; color: string }> = {
  HIGH: { label: 'Cao', color: '#dc2626' },
  MEDIUM: { label: 'Trung bình', color: '#d97706' },
  LOW: { label: 'Thấp', color: '#64748b' },
};

export const DEFECT_REASONS = [
  'Mẻ cạnh / Xước mặt ván',
  'Hở keo dán chỉ',
  'Sai lệch lỗ khoan CNC',
  'Bắn đinh lệch / Nứt lam',
  'Lỗi bề mặt sơn',
];
