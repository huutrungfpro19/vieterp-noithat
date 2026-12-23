import { NextRequest, NextResponse } from 'next/server';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { hasPermission, type Permission, type RoleCode } from '@erp/shared';

export const SESSION_COOKIE_NAME = 'erp_session';

export interface RequestActor {
  userId?: string;
  name: string;
  role: RoleCode;
}

interface SessionPayload {
  userId: string;
  name: string;
  role: RoleCode;
  exp: number;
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

declare global {
  var __erpSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  const configured =
    process.env.ERP_SESSION_SECRET ||
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (configured && configured.length >= 16) {
    return configured;
  }
  const supabaseFallback = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_URL;
  if (supabaseFallback && supabaseFallback.length >= 16) {
    return createHmac('sha256', 'next9erp-session-fallback-v1')
      .update(`${process.env.SUPABASE_URL ?? ''}:${supabaseFallback}`)
      .digest('hex');
  }
  if (!globalThis.__erpSessionSecret) {
    globalThis.__erpSessionSecret = randomBytes(32).toString('hex');
  }
  return globalThis.__erpSessionSecret;
}

function signPayload(encodedPayload: string): string {
  return createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function signSessionToken(
  actor: { userId: string; name: string; role: RoleCode },
  ttlSeconds = 7 * 24 * 60 * 60,
): string {
  const payload: SessionPayload = {
    userId: actor.userId,
    name: actor.name,
    role: VALID_ROLES.includes(actor.role) ? actor.role : 'STAFF',
    exp: Date.now() + ttlSeconds * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string | null | undefined): RequestActor | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const expectedSig = signPayload(encodedPayload);

  const sigA = Buffer.from(providedSig, 'utf8');
  const sigB = Buffer.from(expectedSig, 'utf8');
  if (sigA.length !== sigB.length || !timingSafeEqual(sigA, sigB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (
      !parsed ||
      typeof parsed.name !== 'string' ||
      typeof parsed.role !== 'string' ||
      !VALID_ROLES.includes(parsed.role as RoleCode) ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      userId: typeof parsed.userId === 'string' ? parsed.userId : undefined,
      name: parsed.name,
      role: parsed.role as RoleCode,
    };
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!password || !stored) return false;
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    if (!salt || !hashHex) return false;
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  }
  const a = Buffer.from(password, 'utf8');
  const b = Buffer.from(stored, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Extracts verified actor identity from HttpOnly session cookie or Bearer token.
 * Never trusts client-supplied role/actor headers and never falls back to ADMIN.
 */
export function getActorFromRequest(req: NextRequest): RequestActor | null {
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieToken) {
    return verifySessionToken(cookieToken);
  }
  const authHeader = req.headers.get('authorization');
  if (authHeader && /^Bearer\s+/i.test(authHeader)) {
    return verifySessionToken(authHeader.replace(/^Bearer\s+/i, '').trim());
  }
  return null;
}

export function assertPermission(actor: RequestActor | null, permission: Permission): string | null {
  if (!actor) {
    return 'Chưa đăng nhập hoặc phiên làm việc đã hết hạn.';
  }
  if (!hasPermission(actor.role, permission)) {
    return `Vai trò ${actor.role} không có quyền thực hiện thao tác (${permission}).`;
  }
  return null;
}

export function requireActor(
  req: NextRequest,
  permission?: Permission,
): { actor: RequestActor; errorResponse?: never } | { actor?: never; errorResponse: NextResponse } {
  const actor = getActorFromRequest(req);
  if (!actor) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Chưa đăng nhập hoặc phiên làm việc đã hết hạn.' },
        { status: 401 },
      ),
    };
  }
  if (permission) {
    const denied = assertPermission(actor, permission);
    if (denied) {
      return {
        errorResponse: NextResponse.json({ error: denied }, { status: 403 }),
      };
    }
  }
  return { actor };
}
