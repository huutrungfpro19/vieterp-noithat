// ERP-ST • Phân hệ Sản xuất — Mô phỏng Xếp Pallet & Chất Container / Thùng Xe 3D

export type PackPattern = 'auto' | 'split' | '0' | '90';
export type PalletOrientationRule = 'auto' | 'mixed' | '0' | '90';
export type CameraViewPreset = 'perspective' | 'top' | 'side' | 'rear';
export type PackingTabKey = 'container' | 'pallet' | 'multisku' | 'bom';

export interface ContainerPreset {
  id: string;
  name: string;
  category: 'container' | 'truck';
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  doorHeightMm: number;
  maxPayloadKg: number;
}

export interface PalletPreset {
  id: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  weightKg: number;
}

export interface BoxPreset {
  id: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  weightKg: number;
}

export interface ContainerConfig {
  presetId: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  doorHeightMm: number;
  maxPayloadKg: number;
}

export interface PalletConfig {
  presetId: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  weightKg: number;
  maxHeightMode: 'auto' | 'manual';
  manualMaxHeightMm: number;
}

export interface BoxConfig {
  presetId: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  weightKg: number;
  packPattern: PackPattern;
  overhangMm: number;
  interlock: boolean;
  allowTilt: boolean;
}

export interface LoadingRulesConfig {
  palletOrientation: PalletOrientationRule;
  forkliftGapMm: number;
  allowDoubleStack: boolean;
}

export interface PlacedLayerBox {
  x: number; // relative to pallet origin (mm)
  y: number; // relative to pallet origin (mm)
  l: number; // along pallet X (mm)
  w: number; // along pallet Y (mm)
  rotated: boolean;
}

export interface PalletLayerResult {
  boxes: PlacedLayerBox[];
  countPerLayer: number;
  boxH: number;
  coveragePct: number;
  usedL: number;
  usedW: number;
  effectivePattern: '0' | '90' | 'split';
}

export interface PlacedPallet {
  index: number; // 1-based loading sequence (deepest to door)
  x: number; // mm from container front wall
  y: number; // mm from container left wall
  z: number; // mm from floor (0 for tier 1, totalPalletHeightMm for tier 2)
  l: number; // along container X
  w: number; // along container Y
  tier: 1 | 2;
  rotated: boolean;
}

export interface PackingWarning {
  level: 'error' | 'warning' | 'info';
  message: string;
}

export interface PackingSimulationResult {
  layer: PalletLayerResult;
  layersPerPallet: number;
  boxesPerPallet: number;
  cargoHeightMm: number;
  totalPalletHeightMm: number;
  effectiveMaxHeightMm: number;
  clearanceToDoorMm: number;
  singlePalletWeightKg: number;
  tiers: 1 | 2;
  floorPositions: number;
  theoreticalPallets: number;
  actualPallets: number;
  weightLimited: boolean;
  pallets: PlacedPallet[];
  totalBoxes: number;
  totalWeightKg: number;
  payloadPct: number;
  usedVolumeM3: number;
  containerVolumeM3: number;
  volumePct: number;
  floorAreaM2: number;
  ldm: number;
  tailGapMm: number;
  sideGapMm: number;
  cogXMm: number;
  cogYMm: number;
  cogOffsetXPct: number;
  cogOffsetYPct: number;
  looseLoadBoxes: number;
  warnings: PackingWarning[];
}

export interface MultiSkuItem {
  id: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  weightKg: number;
  quantity: number;
  priorityGroup: 1 | 2 | 3; // 1 = sâu nhất, 2 = giữa, 3 = gần cửa
  allowTilt: boolean;
}

export interface PlacedSkuBox {
  id: string;
  itemId: string;
  name: string;
  priorityGroup: 1 | 2 | 3;
  x: number;
  y: number;
  z: number;
  l: number;
  w: number;
  h: number;
  weightKg: number;
}

export interface MultiSkuPackResult {
  placed: PlacedSkuBox[];
  unplaced: { item: MultiSkuItem; unplacedQty: number; reason: string }[];
  totalRequested: number;
  totalPlaced: number;
  totalVolumeM3: number;
  fillPct: number;
  totalWeightKg: number;
}

// 3-tier NocoBase BOM schema
export interface PackingProject {
  id: string;
  name: string;
  code: string;
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED';
  warehouseId?: string;
  projectCode?: string;
  createdAt: string;
}

export interface PackingProduct {
  id: string;
  projectId: string;
  name: string;
  sku: string;
  exportQty: number;
}

export interface PackingPart {
  id: string;
  productId: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  weightKg: number;
  qtyPerProduct: number;
  priorityGroup: 1 | 2 | 3;
  allowTilt: boolean;
}

export interface PackingBomDb {
  projects: PackingProject[];
  products: PackingProduct[];
  parts: PackingPart[];
}

export const CONTAINER_PRESETS: ContainerPreset[] = [
  { id: 'c20gp', name: 'Container 20ft GP', category: 'container', lengthMm: 5898, widthMm: 2352, heightMm: 2393, doorHeightMm: 2280, maxPayloadKg: 28200 },
  { id: 'c40gp', name: 'Container 40ft GP', category: 'container', lengthMm: 12032, widthMm: 2352, heightMm: 2393, doorHeightMm: 2280, maxPayloadKg: 26680 },
  { id: 'c40hc', name: 'Container 40ft HC', category: 'container', lengthMm: 12032, widthMm: 2352, heightMm: 2698, doorHeightMm: 2585, maxPayloadKg: 26580 },
  { id: 'c45hc', name: 'Container 45ft HC', category: 'container', lengthMm: 13556, widthMm: 2352, heightMm: 2698, doorHeightMm: 2585, maxPayloadKg: 27700 },
  { id: 'c20rf', name: 'Container 20ft Lạnh', category: 'container', lengthMm: 5444, widthMm: 2294, heightMm: 2276, doorHeightMm: 2180, maxPayloadKg: 27400 },
  { id: 'c40rf', name: 'Container 40ft Lạnh', category: 'container', lengthMm: 11584, widthMm: 2294, heightMm: 2557, doorHeightMm: 2450, maxPayloadKg: 29150 },
  { id: 't1_5', name: 'Xe tải VN 1.5 Tấn', category: 'truck', lengthMm: 3200, widthMm: 1650, heightMm: 1700, doorHeightMm: 1650, maxPayloadKg: 1450 },
  { id: 't2_5', name: 'Xe tải VN 2.5 Tấn', category: 'truck', lengthMm: 4300, widthMm: 1850, heightMm: 1850, doorHeightMm: 1800, maxPayloadKg: 2400 },
  { id: 't3_5', name: 'Xe tải VN 3.5 Tấn', category: 'truck', lengthMm: 5100, widthMm: 2050, heightMm: 2050, doorHeightMm: 2000, maxPayloadKg: 3450 },
  { id: 't5', name: 'Xe tải VN 5 Tấn', category: 'truck', lengthMm: 6200, widthMm: 2200, heightMm: 2200, doorHeightMm: 2150, maxPayloadKg: 4950 },
  { id: 't8', name: 'Xe tải VN 8 Tấn', category: 'truck', lengthMm: 7800, widthMm: 2350, heightMm: 2350, doorHeightMm: 2300, maxPayloadKg: 7900 },
  { id: 't15', name: 'Xe tải VN 15 Tấn', category: 'truck', lengthMm: 9500, widthMm: 2380, heightMm: 2500, doorHeightMm: 2420, maxPayloadKg: 14800 },
];

export const PALLET_PRESETS: PalletPreset[] = [
  { id: 'iso_vn', name: 'ISO / VN Chuẩn (1200×1000)', lengthMm: 1200, widthMm: 1000, heightMm: 150, weightKg: 25 },
  { id: 'asia', name: 'Châu Á (1100×1100)', lengthMm: 1100, widthMm: 1100, heightMm: 150, weightKg: 24 },
  { id: 'epal', name: 'Euro EPAL (1200×800)', lengthMm: 1200, widthMm: 800, heightMm: 144, weightKg: 22 },
  { id: 'gma', name: 'Bắc Mỹ GMA (1219×1016)', lengthMm: 1219, widthMm: 1016, heightMm: 145, weightKg: 25 },
];

export const BOX_PRESETS: BoxPreset[] = [
  { id: 'b_cabinet', name: 'Thùng Tủ Bếp 600×400×350', lengthMm: 600, widthMm: 400, heightMm: 350, weightKg: 18 },
  { id: 'b_panel', name: 'Kiện Ván Phẳng 1150×550×180', lengthMm: 1150, widthMm: 550, heightMm: 180, weightKg: 28 },
  { id: 'b_chair', name: 'Thùng Ghế Xuất Khẩu 580×480×450', lengthMm: 580, widthMm: 480, heightMm: 450, weightKg: 14 },
  { id: 'b_hw', name: 'Thùng Phụ Kiện 400×300×250', lengthMm: 400, widthMm: 300, heightMm: 250, weightKg: 12 },
];
