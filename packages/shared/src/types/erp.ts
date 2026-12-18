import type { RoleCode } from '../constants/rbac';

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  managerName: string;
  employeeCount?: number;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  roleCode: RoleCode;
  departmentId: string;
  departmentName?: string;
  phone: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Employee {
  id: string;
  userId: string;
  employeeCode: string;
  fullName: string;
  email: string;
  departmentName: string;
  position: string;
  joinDate: string;
  status: 'WORKING' | 'ON_LEAVE' | 'RESIGNED';
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  departmentName: string;
  leaveType: 'ANNUAL' | 'SICK' | 'UNPAID' | 'REMOTE';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  stockQty: number;
  minStockAlert: number;
  warehouseName: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  movementType: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  referenceCode: string;
  note: string;
  actorName: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  taxCode: string;
  address: string;
}

export type OrderStatus = 'PENDING' | 'APPROVED' | 'SHIPPED' | 'CANCELLED';

export interface SalesOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  createdByName: string;
  status: OrderStatus;
  totalAmount: number;
  itemCount: number;
  note: string;
  createdAt: string;
}

export type ProjectStage =
  | 'SURVEY'
  | 'DESIGN_3D'
  | 'PRODUCTION'
  | 'INSTALLATION'
  | 'HANDOVER';

export interface InteriorProject {
  id: string;
  projectCode: string;
  name: string;
  customerName: string;
  architectName: string;
  supervisorName: string;
  stage: ProjectStage;
  budget: number;
  progressPct: number;
  deadline: string;
  note: string;
  createdAt: string;
}

export type WorkOrderStage =
  | 'PENDING'
  | 'CUTTING'
  | 'ASSEMBLY'
  | 'FINISHING'
  | 'QC_PASSED';

export interface WorkOrder {
  id: string;
  workCode: string;
  projectId: string;
  projectName: string;
  itemName: string;
  materialSummary: string;
  quantity: number;
  stage: WorkOrderStage;
  workshopTeam: string;
  dueDate: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  txCode: string;
  txType: 'INCOME' | 'EXPENSE';
  category: string;
  amount: number;
  description: string;
  referenceCode: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  detail: string;
  createdAt: string;
}

export interface DashboardSummary {
  totalUsers: number;
  activeUsers: number;
  totalDepartments: number;
  activeProjects: number;
  inProductionOrders: number;
  pendingOrders: number;
  monthlyRevenue: number;
  monthlyExpense: number;
  lowStockCount: number;
  pendingLeaves: number;
  recentOrders: SalesOrder[];
  recentAudits: AuditLog[];
}
