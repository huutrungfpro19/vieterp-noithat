import type {
  AuditLog,
  Customer,
  DashboardSummary,
  Department,
  LeaveRequest,
  PaginatedResponse,
  Product,
  SalesOrder,
  StockMovement,
  Transaction,
  User,
} from '../types/erp';

/**
 * Framework-agnostic API client used by Next.js Web App
 * and ready to be reused directly in React Native (Expo) Mobile App.
 */
export class ErpApiClient {
  constructor(
    private readonly baseUrl: string = '',
    private readonly getToken?: () => string | null,
  ) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = this.getToken?.();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init?.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
    });

    const text = await res.text();
    let data: { error?: string } | null = null;
    try {
      data = text ? (JSON.parse(text) as { error?: string }) : null;
    } catch {
      // non-JSON response body
    }
    if (!res.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    return data as T;
  }

  getDashboard() {
    return this.request<DashboardSummary>('/api/v1/dashboard');
  }

  getUsers(params: { page?: number; pageSize?: number; search?: string; role?: string; departmentId?: string }) {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.pageSize) qs.set('pageSize', String(params.pageSize));
    if (params.search) qs.set('search', params.search);
    if (params.role) qs.set('role', params.role);
    if (params.departmentId) qs.set('departmentId', params.departmentId);
    return this.request<PaginatedResponse<User>>(`/api/v1/users?${qs.toString()}`);
  }

  createUser(payload: {
    email: string;
    fullName: string;
    roleCode: string;
    departmentId: string;
    phone: string;
  }) {
    return this.request<User>('/api/v1/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  toggleUserStatus(id: string, isActive: boolean) {
    return this.request<User>(`/api/v1/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  }

  getDepartments() {
    return this.request<{ items: Department[] }>('/api/v1/departments');
  }

  getLeaves() {
    return this.request<{ items: LeaveRequest[] }>('/api/v1/hrm/leaves');
  }

  createLeave(payload: {
    employeeId: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string;
  }) {
    return this.request<LeaveRequest>('/api/v1/hrm/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateLeaveStatus(id: string, status: 'APPROVED' | 'REJECTED') {
    return this.request<LeaveRequest>(`/api/v1/hrm/leaves/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  getProducts(search?: string) {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request<{ items: Product[]; movements: StockMovement[] }>(`/api/v1/inventory${qs}`);
  }

  createStockMovement(payload: {
    productId: string;
    movementType: 'IN' | 'OUT';
    quantity: number;
    note: string;
  }) {
    return this.request<{ ok: boolean }>('/api/v1/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getOrders() {
    return this.request<{ items: SalesOrder[]; customers: Customer[] }>('/api/v1/orders');
  }

  createOrder(payload: {
    customerId: string;
    productId: string;
    quantity: number;
    note: string;
  }) {
    return this.request<SalesOrder>('/api/v1/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateOrderStatus(id: string, status: 'APPROVED' | 'SHIPPED' | 'CANCELLED') {
    return this.request<SalesOrder>(`/api/v1/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  getFinance() {
    return this.request<{ items: Transaction[]; summary: { income: number; expense: number; balance: number } }>(
      '/api/v1/finance',
    );
  }

  createTransaction(payload: {
    txType: 'INCOME' | 'EXPENSE';
    category: string;
    amount: number;
    description: string;
  }) {
    return this.request<Transaction>('/api/v1/finance', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getAuditLogs() {
    return this.request<{ items: AuditLog[] }>('/api/v1/audit');
  }
}
