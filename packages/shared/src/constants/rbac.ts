export type RoleCode =
  | 'ADMIN'
  | 'DIRECTOR'
  | 'MANAGER'
  | 'SALES'
  | 'WAREHOUSE'
  | 'ACCOUNTANT'
  | 'STAFF';

export type Permission =
  | 'dashboard:view'
  | 'projects:read'
  | 'projects:manage'
  | 'production:read'
  | 'production:manage'
  | 'users:read'
  | 'users:manage'
  | 'hrm:read'
  | 'hrm:approve'
  | 'inventory:read'
  | 'inventory:move'
  | 'orders:read'
  | 'orders:create'
  | 'orders:approve'
  | 'finance:read'
  | 'finance:manage'
  | 'audit:read';

export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: 'Quản trị hệ thống',
  DIRECTOR: 'Ban Giám Đốc',
  MANAGER: 'Quản lý Dự án / Xưởng',
  SALES: 'Thiết kế & Kinh doanh',
  WAREHOUSE: 'Thủ kho Vật tư',
  ACCOUNTANT: 'Kế toán Công trình',
  STAFF: 'KTS / Giám sát / Thợ',
};

export const ROLE_PERMISSIONS: Record<RoleCode, Permission[]> = {
  ADMIN: [
    'dashboard:view',
    'projects:read',
    'projects:manage',
    'production:read',
    'production:manage',
    'users:read',
    'users:manage',
    'hrm:read',
    'hrm:approve',
    'inventory:read',
    'inventory:move',
    'orders:read',
    'orders:create',
    'orders:approve',
    'finance:read',
    'finance:manage',
    'audit:read',
  ],
  DIRECTOR: [
    'dashboard:view',
    'projects:read',
    'projects:manage',
    'production:read',
    'users:read',
    'hrm:read',
    'hrm:approve',
    'inventory:read',
    'orders:read',
    'orders:approve',
    'finance:read',
    'audit:read',
  ],
  MANAGER: [
    'dashboard:view',
    'projects:read',
    'projects:manage',
    'production:read',
    'production:manage',
    'users:read',
    'hrm:read',
    'hrm:approve',
    'inventory:read',
    'orders:read',
    'orders:create',
    'orders:approve',
  ],
  SALES: [
    'dashboard:view',
    'projects:read',
    'projects:manage',
    'inventory:read',
    'orders:read',
    'orders:create',
    'hrm:read',
  ],
  WAREHOUSE: [
    'dashboard:view',
    'projects:read',
    'production:read',
    'production:manage',
    'inventory:read',
    'inventory:move',
    'orders:read',
    'hrm:read',
  ],
  ACCOUNTANT: [
    'dashboard:view',
    'projects:read',
    'orders:read',
    'finance:read',
    'finance:manage',
    'hrm:read',
  ],
  STAFF: ['dashboard:view', 'projects:read', 'production:read', 'hrm:read'],
};

export function hasPermission(role: RoleCode, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
