// ERP-ST • Phân hệ 03. CRM & Bán hàng — Domain types

export type CrmSubKey =
  | 'crm_overview'
  | 'crm_customers'
  | 'crm_pipeline'
  | 'crm_surveys'
  | 'crm_boq'
  | 'crm_quotes'
  | 'crm_contracts'
  | 'crm_catalog';

export type CustomerType = 'CONTRACTOR' | 'OEM' | 'CHAIN' | 'RESIDENTIAL';
export type CustomerTier = 'A' | 'B' | 'C';

export interface Customer {
  id: string;
  code: string; // KH-0001
  name: string;
  shortName: string; // <= 4 ký tự
  logoUrl: string;
  website: string;
  taxCode: string;
  type: CustomerType;
  industry: string;
  tier: CustomerTier;
  source: string;
  address: string;
  province: string;
  deliveryAddress: string;
  contactName: string;
  contactTitle: string;
  phone: string;
  zalo: string;
  email: string;
  paymentDays: number;
  creditLimit: number;
  salesId: string; // employees.emp_id
  notes: string;
  createdAt: string;
}

export type PipelineStage = 'LEAD' | 'SURVEY' | 'DESIGN' | 'BOQ' | 'NEGOTIATION' | 'WON';
export type BusinessLine = 'TURNKEY' | 'OEM' | 'RETAIL';
export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface Opportunity {
  id: string;
  code: string; // CH-0001
  name: string;
  customerId: string;
  businessLine: BusinessLine;
  value: number;
  priority: Priority;
  stage: PipelineStage;
  salesId: string;
  expectedClose: string;
  createdAt: string;
}

export type SurveyStage = 'PENDING' | 'MEASURED' | 'MODELING' | 'APPROVED' | 'TECH_DONE';

export interface Survey {
  id: string;
  code: string; // KS-0001
  opportunityId: string;
  customerId: string;
  address: string;
  scheduledDate: string;
  stage: SurveyStage;
  areaM2: number;
  ceilingHeight: number;
  hasFreightElevator: boolean;
  hasThreePhase: boolean;
  architectId: string;
  materialNotes: string;
}

export type CatalogGroup = 'PRODUCT' | 'OEM_SERVICE' | 'MATERIAL';

export interface CatalogItem {
  id: string;
  code: string;
  name: string;
  group: CatalogGroup;
  unit: string;
  spec: string;
  supplier: string;
  costPrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  leadTimeDays: number;
}

export interface BoqLine {
  id: string;
  itemId: string;
  name: string;
  unit: string;
  qty: number;
  wastePct: number;
  unitCost: number;
}

export type BoqStatus = 'DRAFT' | 'PENDING' | 'APPROVED';

export interface Boq {
  id: string;
  code: string; // BOQ-0001
  surveyId: string;
  opportunityId: string;
  customerId: string;
  estimatorId: string;
  status: BoqStatus;
  lines: BoqLine[];
  createdAt: string;
}

export interface QuoteLine {
  id: string;
  itemId: string;
  name: string;
  unit: string;
  qty: number;
  unitCost: number;
  unitPrice: number;
}

export type QuoteStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED';

export interface Quote {
  id: string;
  code: string; // BG-0001
  boqId: string;
  opportunityId: string;
  customerId: string;
  version: number;
  status: QuoteStatus;
  discountPct: number;
  vatPct: 8 | 10;
  lines: QuoteLine[];
  createdAt: string;
}

export interface Milestone {
  id: string;
  name: string;
  pct: number;
  dueDate: string;
  paid: boolean;
  paidDate?: string;
}

export type ContractType = 'MAIN' | 'APPENDIX' | 'OEM_PO';
export type ContractStatus = 'DRAFT' | 'SIGNED' | 'IN_PRODUCTION' | 'COMPLETED';

export interface Contract {
  id: string;
  code: string; // HD-0001 / PL-0001 / PO-0001
  type: ContractType;
  parentId?: string;
  quoteId?: string;
  customerId: string;
  opportunityId: string;
  name: string;
  value: number;
  signedDate: string;
  status: ContractStatus;
  milestones: Milestone[];
}

export interface MonthlyRevenue {
  month: string; // 2026-07
  target: number;
  signed: number;
}

export interface CrmDb {
  customers: Customer[];
  opportunities: Opportunity[];
  surveys: Survey[];
  boqs: Boq[];
  quotes: Quote[];
  contracts: Contract[];
  catalog: CatalogItem[];
  monthly: MonthlyRevenue[];
}

export interface CrmEmployee {
  id: string;
  name: string;
}

// ---------- Labels ----------
export const CUSTOMER_TYPE_LABEL: Record<CustomerType, string> = {
  CONTRACTOR: 'Nhà thầu / CĐT',
  OEM: 'Gia công OEM',
  CHAIN: 'Chuỗi / Thương hiệu',
  RESIDENTIAL: 'Khách nhà ở',
};

export const PIPELINE_STAGES: { key: PipelineStage; label: string; color: string }[] = [
  { key: 'LEAD', label: 'Tiếp nhận', color: '#64748b' },
  { key: 'SURVEY', label: 'Khảo sát', color: '#0ea5e9' },
  { key: 'DESIGN', label: 'Thiết kế 3D', color: '#8b5cf6' },
  { key: 'BOQ', label: 'Báo giá BOQ', color: '#d97706' },
  { key: 'NEGOTIATION', label: 'Đàm phán', color: '#454CF2' },
  { key: 'WON', label: 'Chốt HĐ', color: '#059669' },
];

export const SURVEY_STAGES: { key: SurveyStage; label: string; color: string }[] = [
  { key: 'PENDING', label: 'Chờ khảo sát', color: '#64748b' },
  { key: 'MEASURED', label: 'Đã đo hiện trạng', color: '#0ea5e9' },
  { key: 'MODELING', label: 'Đang lên 3D', color: '#8b5cf6' },
  { key: 'APPROVED', label: 'Khách đã duyệt', color: '#d97706' },
  { key: 'TECH_DONE', label: 'Xong BV kỹ thuật', color: '#059669' },
];

export const BUSINESS_LINE_LABEL: Record<BusinessLine, string> = {
  TURNKEY: 'Thi công trọn gói',
  OEM: 'Gia công OEM',
  RETAIL: 'Nội thất đóng lẻ',
};

export const PRIORITY_LABEL: Record<Priority, string> = { HIGH: 'Cao', MEDIUM: 'Trung bình', LOW: 'Thấp' };

export const CATALOG_GROUP_LABEL: Record<CatalogGroup, string> = {
  PRODUCT: 'Sản phẩm thành phẩm',
  OEM_SERVICE: 'Dịch vụ gia công OEM',
  MATERIAL: 'Nguyên vật liệu / Phụ kiện',
};

export const BOQ_STATUS_LABEL: Record<BoqStatus, string> = {
  DRAFT: 'Đang bóc tách',
  PENDING: 'Chờ duyệt kỹ thuật',
  APPROVED: 'Đã duyệt',
};

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  DRAFT: 'Nháp',
  SENT: 'Đã gửi khách',
  ACCEPTED: 'Khách chấp thuận',
  REJECTED: 'Từ chối',
};

export const CONTRACT_TYPE_LABEL: Record<ContractType, string> = {
  MAIN: 'Hợp đồng gốc',
  APPENDIX: 'Phụ lục',
  OEM_PO: 'PO gia công',
};

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  DRAFT: 'Dự thảo',
  SIGNED: 'Đã ký',
  IN_PRODUCTION: 'Đã đẩy Xưởng',
  COMPLETED: 'Hoàn tất',
};
