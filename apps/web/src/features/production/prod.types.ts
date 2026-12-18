// ERP-ST • Phân hệ 05. Sản xuất — Quản lý Hàng Gia công (OEM) & Tiến độ Công đoạn

export type ProdSubKey =
  | 'prod_overview'
  | 'prod_orders'
  | 'prod_cnc'
  | 'prod_stations';

export type ProdOrderPhase =
  | 'WAIT_CNC'        // Mới tiếp nhận, chờ Kỹ thuật làm file CNC
  | 'CNC_READY'       // Kỹ thuật đang làm / đã xong file CNC, chờ đẩy SX
  | 'IN_PRODUCTION'   // Đang chạy qua các trạm gia công
  | 'COMPLETED';      // Đã đóng kiện & hoàn tất

export type StationStatus = 'WAITING' | 'RUNNING' | 'DONE';

export interface OrderStationStep {
  id: string;
  stationCode: string; // SAW, EDGE, DRILL, DOWEL, CORNER, CLEAN, PACK, hoặc custom
  stationName: string; // Cưa, Dán cạnh, Khoan, Đóng Chốt, Đánh góc, Vệ sinh, Đóng kiện
  orderIndex: number;
  machineCount: number; // Số lượng máy sử dụng cho công đoạn này (tùy nhu cầu đơn)
  machinesUsed: string; // VD: "CNC Weeke #1, #2"
  operatorGroup: string;
  targetQty: number;
  completedQty: number;
  defectQty: number;
  status: StationStatus;
  updatedAt?: string;
}

export interface CncFileAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string; // DXF | NC | PDF | ZIP
  uploadedBy: string;
  uploadedAt: string;
}

export type OrderItemStatus = 'PENDING' | 'IN_PRODUCTION' | 'DONE';

export interface ProcessingOrderItem {
  id: string;
  wbs: string;
  po: string;
  itemCode: string;
  batch: string;
  setQty: number;
  sheets: number;
  edgeMeters: number;
  qualityQty: number;
  status: OrderItemStatus;
  startDate: string;
  endDate: string;
  days: number;
  percentDone: number;
}

export interface ProcessingOrder {
  id: string;
  code: string; // GC-2026-001
  customerName: string; // Fursys Vina, Gỗ Cana, Hithank, CC1...
  projectName: string;
  materialSpec: string; // VD: MDF 17mm chống ẩm An Cường + chỉ PVC 1mm
  totalSheets: number; // Tổng số tấm ván
  totalParts: number; // Tổng số chi tiết cần gia công
  phase: ProdOrderPhase;
  priority: 'URGENT' | 'HIGH' | 'NORMAL';
  dueDate: string; // YYYY-MM-DD
  cncEngineer: string;
  cncStatus: 'PENDING' | 'CODING' | 'APPROVED';
  cncNotes: string;
  cncFiles: CncFileAttachment[];
  stations: OrderStationStep[];
  items?: ProcessingOrderItem[];
  createdAt: string;
  note: string;
}

export interface MachineMaster {
  id: string;
  code: string;
  name: string;
  stationCode: string;
  status: 'ACTIVE' | 'MAINTENANCE';
}

export interface ProdDb {
  orders: ProcessingOrder[];
  machines: MachineMaster[];
}

export const DEFAULT_STATION_TEMPLATES: {
  stationCode: string;
  stationName: string;
  defaultMachines: number;
  operatorGroup: string;
}[] = [
  { stationCode: 'SAW', stationName: 'Cưa', defaultMachines: 1, operatorGroup: 'Tổ Cưa / CNC' },
  { stationCode: 'EDGE', stationName: 'Dán cạnh', defaultMachines: 1, operatorGroup: 'Tổ Dán cạnh' },
  { stationCode: 'DRILL', stationName: 'Khoan', defaultMachines: 1, operatorGroup: 'Tổ Khoan liên kết' },
  { stationCode: 'DOWEL', stationName: 'Đóng Chốt', defaultMachines: 1, operatorGroup: 'Tổ Hoàn thiện phôi' },
  { stationCode: 'CORNER', stationName: 'Đánh góc', defaultMachines: 1, operatorGroup: 'Tổ Bo góc / Cạnh' },
  { stationCode: 'CLEAN', stationName: 'Vệ sinh', defaultMachines: 1, operatorGroup: 'Tổ Vệ sinh / KCS' },
  { stationCode: 'PACK', stationName: 'Đóng kiện', defaultMachines: 1, operatorGroup: 'Tổ Đóng gói' },
];

export const PHASE_LABEL: Record<ProdOrderPhase, { label: string; color: string }> = {
  WAIT_CNC: { label: 'Chờ Kỹ thuật CNC', color: '#64748b' },
  CNC_READY: { label: 'Đã có File CNC', color: '#0ea5e9' },
  IN_PRODUCTION: { label: 'Đang gia công', color: '#454CF2' },
  COMPLETED: { label: 'Hoàn tất đóng kiện', color: '#059669' },
};
