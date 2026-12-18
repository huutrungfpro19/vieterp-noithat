// ERP-ST • CRM mock data sát thực tế Công ty TNHH XD Nội thất Sĩ Tấn
import type { CatalogItem, CrmDb, Customer } from './crm.types';

const C = (c: Partial<Customer> & Pick<Customer, 'id' | 'code' | 'name' | 'shortName' | 'type'>): Customer => ({
  logoUrl: '',
  website: '',
  taxCode: '',
  industry: 'Nội thất / Xây dựng',
  tier: 'B',
  source: 'Giới thiệu',
  address: '',
  province: 'TP. Hồ Chí Minh',
  deliveryAddress: '',
  contactName: '',
  contactTitle: '',
  phone: '',
  zalo: '',
  email: '',
  paymentDays: 30,
  creditLimit: 500_000_000,
  salesId: 'NV003',
  notes: '',
  createdAt: '2026-09-01',
  ...c,
});

export const MOCK_CUSTOMERS: Customer[] = [
  C({ id: 'c1', code: 'KH-0001', name: 'Ban QLDA Chung cư CC1 – 26 Mai Thị Lựu', shortName: 'CC1', type: 'CONTRACTOR', tier: 'A', taxCode: '0312456789', address: '26 Mai Thị Lựu, P. Đa Kao, Q.1', deliveryAddress: 'Công trình CC1 – 26 Mai Thị Lựu, Q.1', contactName: 'Nguyễn Văn Khải', contactTitle: 'Giám đốc dự án', phone: '0903 112 233', zalo: '0903112233', email: 'khai.nv@cc1-mtl.vn', paymentDays: 45, creditLimit: 3_000_000_000, source: 'Đấu thầu', notes: 'Bàn giao căn hộ mẫu trước 15/01/2027, yêu cầu ván MDF chống ẩm E1.' }),
  C({ id: 'c2', code: 'KH-0002', name: 'Fursys Vina Co., Ltd', shortName: 'FSY', type: 'OEM', tier: 'A', website: 'fursys.com', taxCode: '3702998877', industry: 'Nội thất văn phòng (Hàn Quốc)', address: 'KCN VSIP II, Thủ Dầu Một', province: 'Bình Dương', deliveryAddress: 'Kho Fursys VSIP II', contactName: 'Mr. Kim Ji-hoon', contactTitle: 'Purchasing Manager', phone: '0918 456 789', zalo: '0918456789', email: 'jihoon.kim@fursys.com', paymentDays: 60, creditLimit: 5_000_000_000, source: 'Khách cũ', notes: 'Gia công OEM theo đợt — hiện đang chạy Đợt 37 (bàn làm việc & tủ hồ sơ).' }),
  C({ id: 'c3', code: 'KH-0003', name: 'Honda HEAD Củ Chi (Cty TNHH TM DV Phú Cường)', shortName: 'HDA', type: 'CHAIN', tier: 'B', website: 'honda.com.vn', address: 'Tỉnh lộ 8, TT. Củ Chi', contactName: 'Trần Minh Phúc', contactTitle: 'Quản lý showroom', phone: '0937 222 456', email: 'phuc.tm@headcuchi.vn', creditLimit: 800_000_000, source: 'Website' }),
  C({ id: 'c4', code: 'KH-0004', name: 'Ngân hàng TMCP Quốc tế Việt Nam (VIB)', shortName: 'VIB', type: 'CHAIN', tier: 'A', website: 'vib.com.vn', taxCode: '0100233488', industry: 'Ngân hàng – Chuỗi chi nhánh', address: '111A Pasteur, Q.1', contactName: 'Lê Thu Trang', contactTitle: 'Chuyên viên Hành chính – Xây dựng', phone: '0909 333 888', email: 'trang.lt@vib.com.vn', paymentDays: 30, creditLimit: 2_000_000_000, source: 'Đấu thầu', notes: 'Chuẩn nhận diện thương hiệu VIB, quầy giao dịch Laminate.' }),
  C({ id: 'c5', code: 'KH-0005', name: 'Roi Cafe & Roastery', shortName: 'ROI', type: 'CHAIN', tier: 'B', address: '45 Nguyễn Thị Minh Khai, Q.3', contactName: 'Phạm Quốc Huy', contactTitle: 'Founder', phone: '0988 765 432', zalo: '0988765432', email: 'huy@roicafe.vn', creditLimit: 400_000_000, source: 'Facebook' }),
  C({ id: 'c6', code: 'KH-0006', name: 'Pachira Residence – Chị Ngọc Anh', shortName: 'PCR', type: 'RESIDENTIAL', tier: 'C', address: 'Pachira Residence, Thảo Điền, TP. Thủ Đức', contactName: 'Đỗ Ngọc Anh', contactTitle: 'Chủ nhà', phone: '0912 000 555', zalo: '0912000555', email: 'ngocanh.do@gmail.com', paymentDays: 7, creditLimit: 150_000_000, source: 'Giới thiệu' }),
];

export const MOCK_CATALOG: CatalogItem[] = [
  { id: 'i1', code: 'SP-TB-01', name: 'Tủ bếp trên dưới MDF chống ẩm phủ Melamine', group: 'PRODUCT', unit: 'md', spec: 'MDF lõi xanh 17mm, cánh Acrylic', supplier: 'Xưởng Sĩ Tấn', costPrice: 3_800_000, salePrice: 5_200_000, stock: 0, minStock: 0, leadTimeDays: 15 },
  { id: 'i2', code: 'SP-TA-02', name: 'Tủ áo cánh lùa Laminate kịch trần', group: 'PRODUCT', unit: 'm²', spec: 'HDF chống ẩm 18mm, ray giảm chấn', supplier: 'Xưởng Sĩ Tấn', costPrice: 2_900_000, salePrice: 4_100_000, stock: 0, minStock: 0, leadTimeDays: 12 },
  { id: 'i3', code: 'SP-QG-03', name: 'Quầy giao dịch ngân hàng chuẩn nhận diện', group: 'PRODUCT', unit: 'bộ', spec: 'Plywood 18mm + Solid surface', supplier: 'Xưởng Sĩ Tấn', costPrice: 18_500_000, salePrice: 25_000_000, stock: 0, minStock: 0, leadTimeDays: 20 },
  { id: 'i4', code: 'GC-CNC-01', name: 'Gia công cắt CNC Nesting Weeke', group: 'OEM_SERVICE', unit: 'tấm', spec: 'Khổ 1220×2440, file DXF khách cấp', supplier: 'Xưởng Sĩ Tấn', costPrice: 95_000, salePrice: 140_000, stock: 0, minStock: 0, leadTimeDays: 3 },
  { id: 'i5', code: 'GC-DC-02', name: 'Gia công dán chỉ cạnh PVC', group: 'OEM_SERVICE', unit: 'md', spec: 'Chỉ 1mm/2mm, máy dán cạnh tự động', supplier: 'Xưởng Sĩ Tấn', costPrice: 6_500, salePrice: 10_000, stock: 0, minStock: 0, leadTimeDays: 2 },
  { id: 'i6', code: 'GC-SON-03', name: 'Gia công sơn PU 2K hoàn thiện', group: 'OEM_SERVICE', unit: 'm²', spec: '2 lót + 2 phủ, độ bóng 30%', supplier: 'Xưởng Sĩ Tấn', costPrice: 180_000, salePrice: 260_000, stock: 0, minStock: 0, leadTimeDays: 5 },
  { id: 'i7', code: 'VT-MDF-17', name: 'Ván MDF chống ẩm lõi xanh 17mm', group: 'MATERIAL', unit: 'tấm', spec: '1220×2440×17mm, E1', supplier: 'An Cường', costPrice: 385_000, salePrice: 460_000, stock: 120, minStock: 80, leadTimeDays: 5 },
  { id: 'i8', code: 'VT-HDF-18', name: 'Ván HDF chống ẩm 18mm', group: 'MATERIAL', unit: 'tấm', spec: '1220×2440×18mm', supplier: 'Thái Dương', costPrice: 520_000, salePrice: 620_000, stock: 35, minStock: 50, leadTimeDays: 7 },
  { id: 'i9', code: 'VT-PLY-18', name: 'Plywood Okal phủ phim 18mm', group: 'MATERIAL', unit: 'tấm', spec: '1220×2440×18mm', supplier: 'Plywood Việt', costPrice: 610_000, salePrice: 720_000, stock: 60, minStock: 40, leadTimeDays: 7 },
  { id: 'i10', code: 'VT-CHI-01', name: 'Chỉ dán cạnh PVC 1mm', group: 'MATERIAL', unit: 'cuộn', spec: 'Cuộn 200m, đồng màu Melamine', supplier: 'Rehau', costPrice: 280_000, salePrice: 340_000, stock: 18, minStock: 20, leadTimeDays: 4 },
  { id: 'i11', code: 'VT-SON-PU', name: 'Sơn PU 2K Inchem (bộ 5L)', group: 'MATERIAL', unit: 'bộ', spec: 'Lót + phủ + đóng rắn', supplier: 'Inchem', costPrice: 1_150_000, salePrice: 1_350_000, stock: 42, minStock: 15, leadTimeDays: 3 },
  { id: 'i12', code: 'PK-BL-HF', name: 'Bản lề giảm chấn Hafele Metallamat', group: 'MATERIAL', unit: 'cái', spec: 'Trùm ngoài 110°', supplier: 'Hafele VN', costPrice: 48_000, salePrice: 65_000, stock: 650, minStock: 300, leadTimeDays: 5 },
  { id: 'i13', code: 'PK-RAY-BL', name: 'Ray hộp Blum Tandembox 500mm', group: 'MATERIAL', unit: 'bộ', spec: 'Giảm chấn Blumotion', supplier: 'Blum VN', costPrice: 1_450_000, salePrice: 1_850_000, stock: 24, minStock: 30, leadTimeDays: 10 },
];

export const MOCK_DB: CrmDb = {
  customers: MOCK_CUSTOMERS,
  catalog: MOCK_CATALOG,
  opportunities: [
    { id: 'o1', code: 'CH-0001', name: 'Nội thất 120 căn hộ CC1 – 26 Mai Thị Lựu', customerId: 'c1', businessLine: 'TURNKEY', value: 6_800_000_000, priority: 'HIGH', stage: 'NEGOTIATION', salesId: 'NV003', expectedClose: '2027-01-10', createdAt: '2026-09-15' },
    { id: 'o2', code: 'CH-0002', name: 'Fursys Đợt 37 – Bàn & tủ hồ sơ', customerId: 'c2', businessLine: 'OEM', value: 2_450_000_000, priority: 'HIGH', stage: 'WON', salesId: 'NV003', expectedClose: '2026-11-30', createdAt: '2026-10-02' },
    { id: 'o3', code: 'CH-0003', name: 'Showroom Honda HEAD Củ Chi', customerId: 'c3', businessLine: 'TURNKEY', value: 1_150_000_000, priority: 'MEDIUM', stage: 'BOQ', salesId: 'NV005', expectedClose: '2027-01-25', createdAt: '2026-10-20' },
    { id: 'o4', code: 'CH-0004', name: 'VIB – Chuỗi 5 PGD chuẩn nhận diện 2027', customerId: 'c4', businessLine: 'TURNKEY', value: 3_200_000_000, priority: 'HIGH', stage: 'DESIGN', salesId: 'NV003', expectedClose: '2027-02-20', createdAt: '2026-11-05' },
    { id: 'o5', code: 'CH-0005', name: 'Roi Cafe – Chi nhánh Thảo Điền', customerId: 'c5', businessLine: 'RETAIL', value: 620_000_000, priority: 'MEDIUM', stage: 'SURVEY', salesId: 'NV005', expectedClose: '2027-01-30', createdAt: '2026-11-22' },
    { id: 'o6', code: 'CH-0006', name: 'Pachira – Nội thất căn 3PN', customerId: 'c6', businessLine: 'RETAIL', value: 480_000_000, priority: 'LOW', stage: 'LEAD', salesId: 'NV005', expectedClose: '2027-02-15', createdAt: '2026-12-08' },
  ],
  surveys: [
    { id: 's1', code: 'KS-0001', opportunityId: 'o1', customerId: 'c1', address: '26 Mai Thị Lựu, Q.1 – căn mẫu 12A', scheduledDate: '2026-10-05', stage: 'TECH_DONE', areaM2: 86, ceilingHeight: 3.0, hasFreightElevator: true, hasThreePhase: true, architectId: 'NV006', materialNotes: 'MDF lõi xanh, cánh Acrylic bóng gương, tay nắm âm.' },
    { id: 's2', code: 'KS-0002', opportunityId: 'o3', customerId: 'c3', address: 'Showroom Tỉnh lộ 8, Củ Chi', scheduledDate: '2026-11-02', stage: 'APPROVED', areaM2: 420, ceilingHeight: 4.5, hasFreightElevator: false, hasThreePhase: true, architectId: 'NV006', materialNotes: 'Quầy lễ tân Plywood + Laminate đỏ Honda.' },
    { id: 's3', code: 'KS-0003', opportunityId: 'o4', customerId: 'c4', address: 'VIB PGD Phú Nhuận', scheduledDate: '2026-11-20', stage: 'MODELING', areaM2: 210, ceilingHeight: 3.2, hasFreightElevator: true, hasThreePhase: false, architectId: 'NV007', materialNotes: 'Theo brand guideline VIB 2027.' },
    { id: 's4', code: 'KS-0004', opportunityId: 'o5', customerId: 'c5', address: 'Thảo Điền, TP. Thủ Đức', scheduledDate: '2026-12-20', stage: 'PENDING', areaM2: 0, ceilingHeight: 0, hasFreightElevator: false, hasThreePhase: false, architectId: 'NV007', materialNotes: '' },
  ],
  boqs: [
    { id: 'b1', code: 'BOQ-0001', surveyId: 's1', opportunityId: 'o1', customerId: 'c1', estimatorId: 'NV008', status: 'APPROVED', createdAt: '2026-10-20', lines: [
      { id: 'bl1', itemId: 'i1', name: 'Tủ bếp trên dưới MDF chống ẩm phủ Melamine', unit: 'md', qty: 480, wastePct: 3, unitCost: 3_800_000 },
      { id: 'bl2', itemId: 'i2', name: 'Tủ áo cánh lùa Laminate kịch trần', unit: 'm²', qty: 720, wastePct: 5, unitCost: 2_900_000 },
      { id: 'bl3', itemId: 'i12', name: 'Bản lề giảm chấn Hafele Metallamat', unit: 'cái', qty: 2400, wastePct: 2, unitCost: 48_000 },
    ] },
    { id: 'b2', code: 'BOQ-0002', surveyId: 's2', opportunityId: 'o3', customerId: 'c3', estimatorId: 'NV008', status: 'PENDING', createdAt: '2026-11-25', lines: [
      { id: 'bl4', itemId: 'i9', name: 'Plywood Okal phủ phim 18mm', unit: 'tấm', qty: 180, wastePct: 8, unitCost: 610_000 },
      { id: 'bl5', itemId: 'i6', name: 'Gia công sơn PU 2K hoàn thiện', unit: 'm²', qty: 260, wastePct: 5, unitCost: 180_000 },
    ] },
  ],
  quotes: [
    { id: 'q1', code: 'BG-0001', boqId: 'b1', opportunityId: 'o1', customerId: 'c1', version: 1, status: 'REJECTED', discountPct: 3, vatPct: 10, createdAt: '2026-10-25', lines: [
      { id: 'ql1', itemId: 'i1', name: 'Tủ bếp trên dưới MDF chống ẩm phủ Melamine', unit: 'md', qty: 494.4, unitCost: 3_800_000, unitPrice: 4_650_000 },
      { id: 'ql2', itemId: 'i2', name: 'Tủ áo cánh lùa Laminate kịch trần', unit: 'm²', qty: 756, unitCost: 2_900_000, unitPrice: 3_500_000 },
    ] },
    { id: 'q2', code: 'BG-0002', boqId: 'b1', opportunityId: 'o1', customerId: 'c1', version: 2, status: 'SENT', discountPct: 2, vatPct: 10, createdAt: '2026-11-18', lines: [
      { id: 'ql3', itemId: 'i1', name: 'Tủ bếp trên dưới MDF chống ẩm phủ Melamine', unit: 'md', qty: 494.4, unitCost: 3_800_000, unitPrice: 5_100_000 },
      { id: 'ql4', itemId: 'i2', name: 'Tủ áo cánh lùa Laminate kịch trần', unit: 'm²', qty: 756, unitCost: 2_900_000, unitPrice: 3_950_000 },
    ] },
  ],
  contracts: [
    { id: 'h1', code: 'PO-0001', type: 'OEM_PO', customerId: 'c2', opportunityId: 'o2', name: 'PO Fursys Đợt 37 – 1.200 bộ bàn & tủ', value: 2_450_000_000, signedDate: '2026-11-28', status: 'SIGNED', milestones: [
      { id: 'm1', name: 'Tạm ứng 30%', pct: 30, dueDate: '2026-12-05', paid: true, paidDate: '2026-12-04' },
      { id: 'm2', name: 'Giao hàng đợt 1 – 40%', pct: 40, dueDate: '2027-01-10', paid: false },
      { id: 'm3', name: 'Nghiệm thu & quyết toán 30%', pct: 30, dueDate: '2027-02-20', paid: false },
    ] },
    { id: 'h2', code: 'HD-0001', type: 'MAIN', customerId: 'c4', opportunityId: 'o4', name: 'HĐ thi công PGD VIB Quận 7 (2026)', value: 980_000_000, signedDate: '2026-08-12', status: 'IN_PRODUCTION', milestones: [
      { id: 'm4', name: 'Tạm ứng 40%', pct: 40, dueDate: '2026-08-20', paid: true, paidDate: '2026-08-19' },
      { id: 'm5', name: 'Lắp đặt hoàn thiện 50%', pct: 50, dueDate: '2026-10-30', paid: true, paidDate: '2026-11-02' },
      { id: 'm6', name: 'Bảo hành 10%', pct: 10, dueDate: '2027-10-30', paid: false },
    ] },
    { id: 'h3', code: 'PL-0001', type: 'APPENDIX', parentId: 'h2', customerId: 'c4', opportunityId: 'o4', name: 'PL01 – Bổ sung vách kính & tủ ATM', value: 145_000_000, signedDate: '2026-10-05', status: 'SIGNED', milestones: [
      { id: 'm7', name: 'Thanh toán 100% sau nghiệm thu', pct: 100, dueDate: '2026-12-30', paid: false },
    ] },
  ],
  monthly: [
    { month: '2026-07', target: 1_800_000_000, signed: 1_420_000_000 },
    { month: '2026-08', target: 1_800_000_000, signed: 2_100_000_000 },
    { month: '2026-09', target: 2_000_000_000, signed: 1_650_000_000 },
    { month: '2026-10', target: 2_200_000_000, signed: 2_380_000_000 },
    { month: '2026-11', target: 2_500_000_000, signed: 2_450_000_000 },
    { month: '2026-12', target: 2_800_000_000, signed: 1_120_000_000 },
  ],
};
