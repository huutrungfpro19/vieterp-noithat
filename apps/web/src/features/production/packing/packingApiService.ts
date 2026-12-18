// ERP-ST • Service layer cho BOM Đóng Kiện (NocoBase REST API + Mock Fallback)
import type { PackingBomDb, PackingPart, PackingProduct, PackingProject } from './packing.types';
import { MOCK_PACKING_BOM_DB } from './packingMockData';

export const USE_MOCK_DATA = false;
const STORAGE_KEY = 'erpx_packing_bom_db_v1';

function readLocal(): PackingBomDb {
  if (typeof window === 'undefined') return MOCK_PACKING_BOM_DB;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PackingBomDb;
      if (parsed && Array.isArray(parsed.projects)) return parsed;
    }
  } catch {
    // ignore storage parse error
  }
  return MOCK_PACKING_BOM_DB;
}

function writeLocal(db: PackingBomDb) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota error
  }
}

async function nocoFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== 'undefined' ? window.localStorage.getItem('nocobase_token') ?? '' : '';
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

export const packingApiService = {
  async loadBomDb(): Promise<PackingBomDb> {
    if (USE_MOCK_DATA) return readLocal();
    const res = await fetch('/api/v1/production/packing', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không tải được dữ liệu Đóng kiện 3D');
    return (await res.json()).data as PackingBomDb;
  },

  async saveBomDb(db: PackingBomDb): Promise<void> {
    if (USE_MOCK_DATA) {
      writeLocal(db);
      return;
    }
    await fetch('/api/v1/production/packing', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    });
  },

  async createProject(payload: Omit<PackingProject, 'id' | 'createdAt'>): Promise<PackingProject> {
    const record: PackingProject = {
      ...payload,
      id: `prj_${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    if (!USE_MOCK_DATA) {
      const res = await nocoFetch<{ data?: PackingProject }>('/api/packing_projects:create', {
        method: 'POST',
        body: JSON.stringify(record),
      });
      if (res.data) return res.data;
    }
    return record;
  },

  async createProduct(payload: Omit<PackingProduct, 'id'>): Promise<PackingProduct> {
    const record: PackingProduct = { ...payload, id: `prd_${Date.now()}` };
    if (!USE_MOCK_DATA) {
      const res = await nocoFetch<{ data?: PackingProduct }>('/api/packing_products:create', {
        method: 'POST',
        body: JSON.stringify(record),
      });
      if (res.data) return res.data;
    }
    return record;
  },

  async createPart(payload: Omit<PackingPart, 'id'>): Promise<PackingPart> {
    const record: PackingPart = { ...payload, id: `prt_${Date.now()}` };
    if (!USE_MOCK_DATA) {
      const res = await nocoFetch<{ data?: PackingPart }>('/api/packing_parts:create', {
        method: 'POST',
        body: JSON.stringify(record),
      });
      if (res.data) return res.data;
    }
    return record;
  },
};
