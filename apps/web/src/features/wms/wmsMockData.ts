// ERP-ST • Mock data thực tế Phân hệ 04. Kho & Vật tư — Công ty TNHH XD Nội Thất Sĩ Tấn
import type { WarehouseZone3D, WmsDb } from './wms.types';

const dayOffset = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10);

export function createDefaultZones3D(warehouseId: string): WarehouseZone3D[] {
  return [
    { id: `${warehouseId}_z1`, warehouseId, binCode: 'DOCK-01', name: 'Cửa Dock Nhập/Xuất', kind: 'DOCK', x: -10, z: -7, length: 4.5, width: 3.0, height: 0.6, levels: 1, rotationDeg: 0, fillPct: 30 },
    { id: `${warehouseId}_z2`, warehouseId, binCode: 'KCS-01', name: 'Khu Kiểm KCS (QC)', kind: 'QC_ZONE', x: -4, z: -7, length: 4.0, width: 3.0, height: 1.2, levels: 1, rotationDeg: 0, fillPct: 45 },
    { id: `${warehouseId}_z3`, warehouseId, binCode: 'MDF-01', name: 'Khu Ván MDF 17mm', kind: 'MDF_ZONE', x: -8, z: 0, length: 5.5, width: 3.5, height: 3.2, levels: 3, rotationDeg: 0, fillPct: 78 },
    { id: `${warehouseId}_z4`, warehouseId, binCode: 'MDF-02', name: 'Khu Plywood & HDF', kind: 'MDF_ZONE', x: -1, z: 0, length: 5.5, width: 3.5, height: 3.2, levels: 3, rotationDeg: 0, fillPct: 52 },
    { id: `${warehouseId}_z5`, warehouseId, binCode: 'A1-01', name: 'Kệ Pallet Phụ kiện A1', kind: 'PALLET_RACK', x: 6.5, z: -2, length: 4.5, width: 2.4, height: 4.2, levels: 4, rotationDeg: 0, fillPct: 88 },
    { id: `${warehouseId}_z6`, warehouseId, binCode: 'PACK-01', name: 'Khu Đóng gói Thành phẩm', kind: 'PACKING', x: 6.5, z: 5, length: 5.0, width: 3.5, height: 1.4, levels: 1, rotationDeg: 0, fillPct: 40 },
  ];
}

export const MOCK_WMS_DB: WmsDb = {
  warehouses: [
    { id: 'wh_main', code: 'KHO-TONG', name: 'Kho Tổng Củ Chi', group: 'MAIN', address: '59 Phạm Văn Chèo, Tân An Hội, Củ Chi, TP.HCM', keeperName: 'Nguyễn Văn Tùng', capacityM3: 1800, fillPct: 72, isActive: true },
    { id: 'wh_chem', code: 'KHO-SON', name: 'Kho Sơn PU & Hóa chất', group: 'CHEMICAL', address: '59 Phạm Văn Chèo (Khu B - PCCC), Củ Chi', keeperName: 'Trần Văn Minh', capacityM3: 320, fillPct: 64, isActive: true },
    { id: 'wh_cc1', code: 'KHO-CC1', name: 'Kho Dự án CC1 – 26 Mai Thị Lựu', group: 'PROJECT', address: '26 Mai Thị Lựu, P. Đa Kao, Q.1, TP.HCM', keeperName: 'Lê Hoàng Nam', projectCode: 'CC1-26MTL', capacityM3: 450, fillPct: 81, isActive: true },
    { id: 'wh_fsy', code: 'KHO-FSY', name: 'Kho Dự án Fursys Đợt 37', group: 'PROJECT', address: 'Xưởng Gia công Củ Chi – Line OEM', keeperName: 'Phạm Quốc Huy', projectCode: 'FSY-D37', capacityM3: 520, fillPct: 58, isActive: true },
    { id: 'wh_hda', code: 'KHO-HDA', name: 'Kho Dự án Honda HEAD Củ Chi', group: 'PROJECT', address: 'Tỉnh lộ 8, TT. Củ Chi, TP.HCM', keeperName: 'Võ Thành Đạt', projectCode: 'HDA-CC', capacityM3: 260, fillPct: 44, isActive: true },
  ],
  zones3d: [
    ...createDefaultZones3D('wh_main'),
    { id: 'wh_chem_z1', warehouseId: 'wh_chem', binCode: 'SON-01', name: 'Tủ Sơn PU 2K Chống cháy', kind: 'PAINT_CABINET', x: -5, z: -2, length: 4.5, width: 2.5, height: 2.8, levels: 3, rotationDeg: 0, fillPct: 86 },
    { id: 'wh_chem_z2', warehouseId: 'wh_chem', binCode: 'SON-02', name: 'Kệ Keo PUR & Dung môi', kind: 'PALLET_RACK', x: 2, z: -2, length: 4.5, width: 2.5, height: 3.2, levels: 3, rotationDeg: 0, fillPct: 54 },
    { id: 'wh_chem_z3', warehouseId: 'wh_chem', binCode: 'KCS-S1', name: 'Khu KCS & Cân định lượng', kind: 'QC_ZONE', x: -1.5, z: 4, length: 4.0, width: 2.8, height: 1.1, levels: 1, rotationDeg: 0, fillPct: 35 },
    ...createDefaultZones3D('wh_cc1'),
    ...createDefaultZones3D('wh_fsy'),
    ...createDefaultZones3D('wh_hda'),
  ],
  suppliers: [
    { id: 'sup_1', code: 'NCC-AC', name: 'Công ty CP Gỗ An Cường', taxCode: '3700748131', address: 'ĐT 747B, KP. Phước Hải, P. Thái Hòa, Tân Uyên, Bình Dương', phone: '1900 6944', contactName: 'Nguyễn Minh Khoa' },
    { id: 'sup_2', code: 'NCC-OSV', name: 'Công ty TNHH Sơn Oseven', taxCode: '0305128945', address: 'KCN Tân Tạo, Q. Bình Tân, TP.HCM', phone: '028 3754 5566', contactName: 'Trần Hữu Lộc' },
    { id: 'sup_3', code: 'NCC-HF', name: 'Công ty TNHH Hafele Việt Nam', taxCode: '0301461681', address: '46A Nguyễn Văn Trỗi, P.15, Q. Phú Nhuận, TP.HCM', phone: '1800 1797', contactName: 'Lê Thị Thanh Mai' },
    { id: 'sup_4', code: 'NCC-ML', name: 'Công ty TNHH Gỗ Minh Long', taxCode: '0102875941', address: 'KCN Phố Nối A, Hưng Yên / Kho Bình Dương', phone: '028 3899 7788', contactName: 'Phạm Hoàng Sơn' },
    { id: 'sup_5', code: 'NCC-BL', name: 'Công ty TNHH Blum Việt Nam', taxCode: '0313456129', address: '18 Phan Văn Trị, Q. Gò Vấp, TP.HCM', phone: '028 3988 1122', contactName: 'Đỗ Quang Vinh' },
  ],
  balances: [
    { id: 'bal_1', sku: 'VT-MDF-17', name: 'Ván MDF CARB P2 chống ẩm 17mm', category: 'MATERIAL', unit: 'tấm', warehouseId: 'wh_main', binCode: 'MDF-01', lotCode: 'LOT-AC-2612', onHand: 185, reserved: 45, onOrder: 120, rop: 80, unitCost: 395_000, abcClass: 'A', bomCode: 'BOM-CC1-01' },
    { id: 'bal_2', sku: 'VT-MDF-09', name: 'Ván MDF CARB P2 chống ẩm 9mm', category: 'MATERIAL', unit: 'tấm', warehouseId: 'wh_main', binCode: 'MDF-01', lotCode: 'LOT-AC-2611', onHand: 62, reserved: 20, onOrder: 0, rop: 70, unitCost: 245_000, abcClass: 'B', bomCode: 'BOM-CC1-01' },
    { id: 'bal_3', sku: 'VT-PLY-18', name: 'Plywood Okal phủ phim 18mm', category: 'MATERIAL', unit: 'tấm', warehouseId: 'wh_main', binCode: 'MDF-02', lotCode: 'LOT-ML-2612', onHand: 94, reserved: 30, onOrder: 50, rop: 40, unitCost: 610_000, abcClass: 'A', bomCode: 'BOM-HDA-01' },
    { id: 'bal_4', sku: 'VT-HDF-18', name: 'Ván HDF siêu chống ẩm 18mm', category: 'MATERIAL', unit: 'tấm', warehouseId: 'wh_main', binCode: 'MDF-02', lotCode: 'LOT-ML-2610', onHand: 34, reserved: 10, onOrder: 40, rop: 45, unitCost: 530_000, abcClass: 'A' },
    { id: 'bal_5', sku: 'VT-CHI-01', name: 'Chỉ dán cạnh PVC 1mm đồng màu', category: 'MATERIAL', unit: 'cuộn', warehouseId: 'wh_main', binCode: 'A1-01', lotCode: 'LOT-PVC-12', onHand: 28, reserved: 8, onOrder: 20, rop: 20, unitCost: 280_000, abcClass: 'B' },
    { id: 'bal_6', sku: 'VT-KEO-PUR', name: 'Keo dán cạnh PUR chống ẩm (bao 20kg)', category: 'MATERIAL', unit: 'bao', warehouseId: 'wh_chem', binCode: 'SON-02', lotCode: 'LOT-PUR-2609', expiryDate: dayOffset(18), onHand: 16, reserved: 4, onOrder: 10, rop: 10, unitCost: 1_850_000, abcClass: 'B' },
    { id: 'bal_7', sku: 'VT-SON-PU', name: 'Sơn PU 2K Oseven (Bộ 5L lót+phủ)', category: 'MATERIAL', unit: 'bộ', warehouseId: 'wh_chem', binCode: 'SON-01', lotCode: 'LOT-OSV-2608', expiryDate: dayOffset(12), onHand: 22, reserved: 6, onOrder: 15, rop: 18, unitCost: 1_150_000, abcClass: 'A' },
    { id: 'bal_8', sku: 'PK-BL-HF', name: 'Bản lề giảm chấn Hafele Metallamat', category: 'HARDWARE', unit: 'cái', warehouseId: 'wh_main', binCode: 'A1-01', lotCode: 'LOT-HF-2612', onHand: 680, reserved: 240, onOrder: 500, rop: 300, unitCost: 48_000, abcClass: 'A', bomCode: 'BOM-CC1-01' },
    { id: 'bal_9', sku: 'PK-RAY-BL', name: 'Ray hộp Blum Tandembox 500mm', category: 'HARDWARE', unit: 'bộ', warehouseId: 'wh_main', binCode: 'A1-01', lotCode: 'LOT-BL-2611', onHand: 26, reserved: 12, onOrder: 40, rop: 30, unitCost: 1_450_000, abcClass: 'A', bomCode: 'BOM-FSY-37' },
    { id: 'bal_10', sku: 'SP-TB-CC1', name: 'Module Tủ bếp dưới MDF CC1 (Thành phẩm)', category: 'PRODUCT', unit: 'bộ', warehouseId: 'wh_cc1', binCode: 'PACK-01', lotCode: 'LOT-TP-CC1', onHand: 18, reserved: 0, onOrder: 0, rop: 5, unitCost: 3_600_000, abcClass: 'A', bomCode: 'BOM-CC1-01', lengthMm: 600, widthMm: 400, heightMm: 350, weightKg: 18 },
    { id: 'bal_11', sku: 'SP-FSY-1303', name: 'Kiện Thân Tủ Hồ Sơ 1303 (Thành phẩm)', category: 'PRODUCT', unit: 'kiện', warehouseId: 'wh_fsy', binCode: 'PACK-01', lotCode: 'LOT-TP-FSY37', onHand: 80, reserved: 0, onOrder: 0, rop: 10, unitCost: 1_250_000, abcClass: 'A', bomCode: 'BOM-FSY-37', lengthMm: 1150, widthMm: 550, heightMm: 180, weightKg: 28 },
    { id: 'bal_12', sku: 'SP-FSY-CANH', name: 'Kiện Cánh Tủ & Hậu 1303 (Thành phẩm)', category: 'PRODUCT', unit: 'kiện', warehouseId: 'wh_fsy', binCode: 'PACK-01', lotCode: 'LOT-TP-FSY37', onHand: 40, reserved: 0, onOrder: 0, rop: 10, unitCost: 680_000, abcClass: 'B', bomCode: 'BOM-FSY-37', lengthMm: 900, widthMm: 450, heightMm: 140, weightKg: 16 },
    { id: 'bal_13', sku: 'SP-FSY-0123D', name: 'Kiện Mặt Bàn Chân Sắt 0123D (Thành phẩm)', category: 'PRODUCT', unit: 'kiện', warehouseId: 'wh_fsy', binCode: 'PACK-01', lotCode: 'LOT-TP-FSY37', onHand: 60, reserved: 0, onOrder: 0, rop: 10, unitCost: 920_000, abcClass: 'A', bomCode: 'BOM-FSY-37', lengthMm: 1200, widthMm: 600, heightMm: 120, weightKg: 22 },
    { id: 'bal_14', sku: 'SP-HDA-QUAY', name: 'Quầy Lễ Tân Honda HEAD (Module Thành phẩm)', category: 'PRODUCT', unit: 'kiện', warehouseId: 'wh_hda', binCode: 'PACK-01', lotCode: 'LOT-TP-HDA', onHand: 12, reserved: 0, onOrder: 0, rop: 2, unitCost: 4_800_000, abcClass: 'A', bomCode: 'BOM-HDA-01', lengthMm: 1180, widthMm: 580, heightMm: 420, weightKg: 34 },
  ],
  ledger: [
    { id: 'lg_1', sku: 'VT-MDF-17', itemName: 'Ván MDF CARB P2 chống ẩm 17mm', warehouseId: 'wh_main', binCode: 'MDF-01', lotCode: 'LOT-AC-2612', txType: 'NHAP_KHO', docCode: 'PNK-2026-014', qtyBefore: 85, qtyDelta: 100, qtyAfter: 185, operatorName: 'Nguyễn Văn Tùng', note: 'Nhập lô An Cường Đợt 12', createdAt: dayOffset(-4) + ' 09:15' },
    { id: 'lg_2', sku: 'PK-BL-HF', itemName: 'Bản lề giảm chấn Hafele Metallamat', warehouseId: 'wh_main', binCode: 'A1-01', lotCode: 'LOT-HF-2612', txType: 'XUAT_BOM', docCode: 'PXK-2026-028', qtyBefore: 800, qtyDelta: -120, qtyAfter: 680, operatorName: 'Lê Hoàng Nam', note: 'Xuất theo BOM-CC1-01', createdAt: dayOffset(-2) + ' 14:30' },
    { id: 'lg_3', sku: 'VT-SON-PU', itemName: 'Sơn PU 2K Oseven (Bộ 5L lót+phủ)', warehouseId: 'wh_chem', binCode: 'SON-01', lotCode: 'LOT-OSV-2608', txType: 'MUON_VAT_TU', docCode: 'PMV-2026-004', qtyBefore: 30, qtyDelta: -8, qtyAfter: 22, operatorName: 'Trần Văn Minh', note: 'Kho Honda HEAD mượn sơn quầy', createdAt: dayOffset(-6) + ' 10:00' },
  ],
  inbounds: [
    {
      id: 'in_1', code: 'PNK-2026-015', warehouseId: 'wh_main', supplierId: 'sup_1', supplierName: 'Công ty CP Gỗ An Cường', supplierTaxCode: '3700748131',
      supplierAddress: 'ĐT 747B, KP. Phước Hải, Tân Uyên, Bình Dương', delivererName: 'Nguyễn Văn Hùng', delivererPhone: '0908 112 334', vehiclePlate: '51C-884.21',
      invoiceNo: 'HDĐT-004892', invoiceDate: dayOffset(-1), skipQc: false, status: 'WAIT_QC', vatPct: 8, operatorName: 'Nguyễn Văn Tùng', note: 'Lô ván phục vụ CC1 & Fursys',
      createdAt: dayOffset(-1),
      lines: [
        { id: 'il_1', sku: 'VT-MDF-17', name: 'Ván MDF CARB P2 chống ẩm 17mm', unit: 'tấm', docQty: 120, actualQty: 120, passedQty: 120, failedQty: 0, unitPrice: 395_000, lotCode: 'LOT-AC-2613', targetBin: 'MDF-01' },
        { id: 'il_2', sku: 'VT-MDF-09', name: 'Ván MDF CARB P2 chống ẩm 9mm', unit: 'tấm', docQty: 50, actualQty: 50, passedQty: 48, failedQty: 2, unitPrice: 245_000, lotCode: 'LOT-AC-2613', targetBin: 'MDF-01' },
      ],
    },
    {
      id: 'in_2', code: 'PNK-2026-014', warehouseId: 'wh_main', supplierId: 'sup_3', supplierName: 'Công ty TNHH Hafele Việt Nam', supplierTaxCode: '0301461681',
      supplierAddress: '46A Nguyễn Văn Trỗi, Q. Phú Nhuận, TP.HCM', delivererName: 'Trần Minh Tâm', delivererPhone: '0913 556 778', vehiclePlate: '51D-332.10',
      invoiceNo: 'HDĐT-009120', invoiceDate: dayOffset(-4), skipQc: false, status: 'COMPLETED', vatPct: 8, operatorName: 'Nguyễn Văn Tùng', note: 'Đủ CO/CQ Hafele',
      createdAt: dayOffset(-4),
      lines: [
        { id: 'il_3', sku: 'PK-BL-HF', name: 'Bản lề giảm chấn Hafele Metallamat', unit: 'cái', docQty: 500, actualQty: 500, passedQty: 500, failedQty: 0, unitPrice: 48_000, lotCode: 'LOT-HF-2612', targetBin: 'A1-01' },
      ],
    },
  ],
  outbounds: [
    {
      id: 'out_1', code: 'PXK-2026-028', warehouseId: 'wh_main', projectCode: 'CC1-26MTL', bomCode: 'BOM-CC1-01',
      receiveDept: 'Tổ CNC & Lắp ráp Xưởng 1', receiverName: 'Lê Hoàng Nam', receiverPhone: '0909 445 667', vehiclePlate: 'Xe nâng xưởng',
      reason: 'Xuất vật tư cắt CNC căn hộ mẫu 12A', note: 'Đã đối chiếu định mức BOQ-0001', operatorName: 'Nguyễn Văn Tùng', createdAt: dayOffset(-2),
      lines: [
        { id: 'ol_1', sku: 'VT-MDF-17', name: 'Ván MDF CARB P2 chống ẩm 17mm', unit: 'tấm', qty: 45, unitCost: 395_000, binCode: 'MDF-01', lotCode: 'LOT-AC-2612' },
        { id: 'ol_2', sku: 'PK-BL-HF', name: 'Bản lề giảm chấn Hafele Metallamat', unit: 'cái', qty: 120, unitCost: 48_000, binCode: 'A1-01', lotCode: 'LOT-HF-2612' },
      ],
    },
  ],
  bomIssues: [
    { id: 'bm_1', bomCode: 'BOM-CC1-01', projectCode: 'CC1-26MTL', projectName: 'CC1 – 26 Mai Thị Lựu', sku: 'VT-MDF-17', itemName: 'Ván MDF CARB P2 chống ẩm 17mm', unit: 'tấm', quotaQty: 240, issuedQty: 140, consumedQty: 128, warehouseId: 'wh_main', status: 'PARTIAL' },
    { id: 'bm_2', bomCode: 'BOM-FSY-37', projectCode: 'FSY-D37', projectName: 'Fursys Đợt 37 OEM', sku: 'PK-RAY-BL', itemName: 'Ray hộp Blum Tandembox 500mm', unit: 'bộ', quotaQty: 60, issuedQty: 30, consumedQty: 28, warehouseId: 'wh_main', status: 'PARTIAL' },
    { id: 'bm_3', bomCode: 'BOM-HDA-01', projectCode: 'HDA-CC', projectName: 'Honda HEAD Củ Chi', sku: 'VT-PLY-18', itemName: 'Plywood Okal phủ phim 18mm', unit: 'tấm', quotaQty: 80, issuedQty: 80, consumedQty: 76, warehouseId: 'wh_main', status: 'DONE' },
  ],
  borrows: [
    { id: 'br_1', code: 'PMV-2026-004', fromWarehouseId: 'wh_chem', toWarehouseId: 'wh_hda', sku: 'VT-SON-PU', itemName: 'Sơn PU 2K Oseven (Bộ 5L lót+phủ)', unit: 'bộ', borrowedQty: 8, returnedQty: 0, dueDate: dayOffset(-2), status: 'BORROWING', operatorName: 'Trần Văn Minh', note: 'Mượn gấp sơn quầy lễ tân Honda HEAD', createdAt: dayOffset(-6) },
    { id: 'br_2', code: 'PMV-2026-005', fromWarehouseId: 'wh_main', toWarehouseId: 'wh_cc1', sku: 'PK-BL-HF', itemName: 'Bản lề giảm chấn Hafele Metallamat', unit: 'cái', borrowedQty: 100, returnedQty: 40, dueDate: dayOffset(5), status: 'PARTIAL', operatorName: 'Lê Hoàng Nam', note: 'Chờ lô Hafele về cấp bù đủ', createdAt: dayOffset(-3) },
  ],
  transfers: [
    { id: 'tr_1', code: 'DCK-2026-011', fromWarehouseId: 'wh_main', toWarehouseId: 'wh_cc1', projectCode: 'CC1-26MTL', sku: 'VT-MDF-17', itemName: 'Ván MDF CARB P2 chống ẩm 17mm', unit: 'tấm', qty: 60, unitCost: 395_000, receiveDept: 'Ban chỉ huy CC1', receiverName: 'Nguyễn Văn Khải', operatorName: 'Nguyễn Văn Tùng', createdAt: dayOffset(-3) },
  ],
  returns: [
    { id: 'rt_1', code: 'HTV-2026-003', fromDept: 'Tổ Mộc Xưởng 1', toWarehouseId: 'wh_main', projectCode: 'HDA-CC', sku: 'VT-PLY-18', itemName: 'Plywood Okal phủ phim 18mm', unit: 'tấm', qty: 4, condition: 'FULL_SHEET', binCode: 'MDF-02', operatorName: 'Lê Hoàng Nam', note: 'Thừa 4 tấm nguyên sau nghiệm thu', createdAt: dayOffset(-1) },
  ],
  cycleCounts: [
    { id: 'cc_1', balanceId: 'bal_1', sku: 'VT-MDF-17', name: 'Ván MDF CARB P2 chống ẩm 17mm', unit: 'tấm', warehouseId: 'wh_main', binCode: 'MDF-01', lotCode: 'LOT-AC-2612', mode: 'MATERIAL', systemQty: 185, actualQty: 185, unitCost: 395_000, reconciled: false },
    { id: 'cc_2', balanceId: 'bal_8', sku: 'PK-BL-HF', name: 'Bản lề giảm chấn Hafele Metallamat', unit: 'cái', warehouseId: 'wh_main', binCode: 'A1-01', lotCode: 'LOT-HF-2612', mode: 'MATERIAL', systemQty: 680, actualQty: 676, unitCost: 48_000, reconciled: false },
    { id: 'cc_3', balanceId: 'bal_10', sku: 'SP-TB-CC1', name: 'Module Tủ bếp dưới MDF CC1 (Thành phẩm)', unit: 'bộ', warehouseId: 'wh_cc1', binCode: 'PACK-01', lotCode: 'LOT-TP-CC1', mode: 'PRODUCT', bomCode: 'BOM-CC1-01', systemQty: 18, actualQty: 18, unitCost: 3_600_000, reconciled: false },
    { id: 'cc_4', balanceId: 'bal_9', sku: 'PK-RAY-BL', name: 'Ray hộp Blum Tandembox 500mm', unit: 'bộ', warehouseId: 'wh_main', binCode: 'A1-01', lotCode: 'LOT-BL-2611', mode: 'BOM_OUTBOUND', bomCode: 'BOM-FSY-37', systemQty: 26, actualQty: 25, unitCost: 1_450_000, reconciled: false },
  ],
  monthlyFlow: [
    { month: '2026-07', inboundValue: 780_000_000, outboundValue: 640_000_000 },
    { month: '2026-08', inboundValue: 920_000_000, outboundValue: 810_000_000 },
    { month: '2026-09', inboundValue: 850_000_000, outboundValue: 790_000_000 },
    { month: '2026-010'.replace('010', '10'), inboundValue: 1_120_000_000, outboundValue: 960_000_000 },
    { month: '2026-11', inboundValue: 1_050_000_000, outboundValue: 980_000_000 },
    { month: '2026-12', inboundValue: 690_000_000, outboundValue: 540_000_000 },
  ],
};
