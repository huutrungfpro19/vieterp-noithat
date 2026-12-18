import { NextRequest } from 'next/server';
import { hasPermission, type Permission, type RoleCode } from '@erp/shared';

export interface RequestActor {
  name: string;
  role: RoleCode;
}

const VALID_ROLES: RoleCode[] = [
  'ADMIN',
  'DIRECTOR',
  'MANAGER',
  'SALES',
  'WAREHOUSE',
  'ACCOUNTANT',
  'STAFF',
];

/**
 * Extracts actor identity from headers (compatible with Web session & Mobile Bearer JWT).
 */
export function getActorFromRequest(req: NextRequest): RequestActor {
  const roleHeader = req.headers.get('x-erp-role') as RoleCode | null;
  const nameHeader = req.headers.get('x-erp-actor');
  const role: RoleCode = roleHeader && VALID_ROLES.includes(roleHeader) ? roleHeader : 'ADMIN';
  const name = nameHeader ? decodeURIComponent(nameHeader) : 'Đặng Quốc Bảo';
  return { name, role };
}

export function assertPermission(actor: RequestActor, permission: Permission): string | null {
  if (!hasPermission(actor.role, permission)) {
    return `Vai trò ${actor.role} không có quyền thực hiện thao tác (${permission}).`;
  }
  return null;
}
