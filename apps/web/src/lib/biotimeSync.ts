import { sbAudit, sbFetch } from '@/lib/supabase';

export const DEFAULT_BIOTIME_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1r0ppEvT7ZWqSffLr-rij-zht2DlX8FxLki5nj-Jcr7k/edit?usp=sharing';

export interface BiotimeSyncOptions {
  sheetUrl?: string;
  fromDate?: string;
  toDate?: string;
  machines?: string[];
  applyDebounce?: boolean;
  applyDualKey?: boolean;
  incremental?: boolean;
  actorName?: string;
}

export interface BiotimeSyncResult {
  ok: true;
  spreadsheetId: string;
  totalInSheet: number;
  filteredCount: number;
  inserted: number;
  insertedNew: number;
  matchedCount: number;
  unmappedCount: number;
  duplicateCount: number;
  machinesFound: string[];
}

async function sbFetchAllIds(path: string): Promise<Set<string>> {
  const pageSize = 1000;
  let offset = 0;
  const ids = new Set<string>();
  while (true) {
    const sep = path.includes('?') ? '&' : '?';
    const res = await sbFetch<Array<{ log_id?: string }>>(`${path}${sep}limit=${pageSize}&offset=${offset}`);
    const chunk = res.data ?? [];
    for (const row of chunk) {
      if (row.log_id) ids.add(String(row.log_id));
    }
    if (chunk.length < pageSize) break;
    offset += pageSize;
  }
  return ids;
}

function parseCsv(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r') {
      continue;
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

export async function syncBiotimeSheet(options: BiotimeSyncOptions = {}): Promise<BiotimeSyncResult> {
  const sheetUrl = String(options.sheetUrl || DEFAULT_BIOTIME_SHEET_URL).trim() || DEFAULT_BIOTIME_SHEET_URL;
  const fromDate = options.fromDate ? String(options.fromDate).trim() : '';
  const toDate = options.toDate ? String(options.toDate).trim() : '';
  const machinesFilter = Array.isArray(options.machines)
    ? options.machines.map((m) => String(m).trim()).filter(Boolean)
    : [];
  const applyDebounce = options.applyDebounce !== false;
  const applyDualKey = options.applyDualKey !== false;
  const incremental = Boolean(options.incremental);
  const actorName = options.actorName || 'Hệ thống Biotime';

  const idMatch = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) {
    throw new Error('Link Google Sheet không hợp lệ.');
  }
  const spreadsheetId = idMatch[1];
  const gidMatch = sheetUrl.match(/[#&?]gid=([0-9]+)/);
  const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv${
    gidMatch ? `&gid=${gidMatch[1]}` : ''
  }`;

  const sheetRes = await fetch(exportUrl, { cache: 'no-store', redirect: 'follow' });
  const contentType = sheetRes.headers.get('content-type') || '';
  if (!sheetRes.ok) {
    throw new Error(
      `Không thể tải Google Sheet (HTTP ${sheetRes.status}). Hãy đảm bảo file được chia sẻ ở chế độ "Bất kỳ ai có đường liên kết đều có thể xem".`,
    );
  }
  const csvText = await sheetRes.text();
  if (contentType.includes('text/html') || csvText.trimStart().startsWith('<!DOCTYPE html')) {
    throw new Error(
      'Google Sheet đang ở chế độ riêng tư. Vui lòng bật chia sẻ "Bất kỳ ai có đường liên kết" (Viewer).',
    );
  }

  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return {
      ok: true,
      spreadsheetId,
      totalInSheet: 0,
      filteredCount: 0,
      inserted: 0,
      insertedNew: 0,
      matchedCount: 0,
      unmappedCount: 0,
      duplicateCount: 0,
      machinesFound: [],
    };
  }

  const headers = rows[0].map((h) => h.toLowerCase());
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const idxId = findCol(['id']);
  const idxAttCode = findCol(['mã nv', 'ma nv', 'att_code', 'user_id', 'pin']);
  const idxName = findCol(['họ tên', 'ho ten', 'name']);
  const idxDept = findCol(['bộ phận', 'bo phan', 'dept']);
  const idxDate = findCol(['ngày', 'ngay', 'date']);
  const idxTime = findCol(['giờ', 'gio', 'time']);
  const idxDateTime = findCol(['thời gian chấm', 'thoi gian cham', 'punch_time', 'check_time']);
  const idxStatus = findCol(['trạng thái', 'trang thai', 'status']);
  const idxMachine = findCol(['máy chấm công', 'may cham cong', 'device', 'terminal']);

  const [mappingsRes, employeesRes, existingIds] = await Promise.all([
    sbFetch<Array<Record<string, unknown>>>('hr_attendance_mappings?select=att_code,device,emp_id,status'),
    sbFetch<Array<Record<string, unknown>>>('hr_employees?select=emp_id,full_name,att_code'),
    sbFetchAllIds('hr_attendance_logs?select=log_id'),
  ]);
  const mappingsData = mappingsRes.data ?? [];
  const employeesData = employeesRes.data ?? [];

  const normDeviceAlias = (dev: string) => {
    const u = dev.trim().toUpperCase();
    if (u === 'MCC 1' || u === 'MCC-1' || u === 'MCC-X1' || u === 'MC-X1-01') return 'MCC1';
    if (u === 'MCC 2' || u === 'MCC-2' || u === 'MCC-X2' || u === 'MC-X2-01') return 'MCC2';
    return u;
  };

  const resolveEmpCode = (deviceCode: string, attCode: string): string | null => {
    if (!applyDualKey || !attCode) return null;
    const devNorm = normDeviceAlias(deviceCode);
    const exactMap = mappingsData.find(
      (m) =>
        String(m.status || '') === 'mapped' &&
        m.emp_id &&
        String(m.att_code || '').trim() === attCode &&
        (String(m.device || '').trim() === deviceCode ||
          normDeviceAlias(String(m.device || '')) === devNorm),
    );
    if (exactMap?.emp_id) return String(exactMap.emp_id);
    const normNum = (s: string) => (/^\d+$/.test(s) ? String(Number(s)) : s);
    const targetNorm = normNum(attCode);
    const empByAtt = employeesData.find((e) =>
      String(e.att_code || '')
        .split(/[,;|]+/)
        .some((part) => {
          const p = part.trim();
          return p && (p === attCode || normNum(p) === targetNorm);
        }),
    );
    return empByAtt?.emp_id ? String(empByAtt.emp_id) : null;
  };

  interface ParsedSheetRow {
    log_id: string;
    device_code: string;
    att_code: string;
    emp_code: string | null;
    check_time: string;
    auth_method: string;
    is_duplicate: boolean;
    raw_payload: Record<string, unknown>;
  }

  const parsed: ParsedSheetRow[] = [];
  const machinesSet = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rawId = idxId >= 0 ? r[idxId] || '' : '';
    const attCode = idxAttCode >= 0 ? (r[idxAttCode] || '').trim() : '';
    if (!attCode) continue;

    const machine = (idxMachine >= 0 ? r[idxMachine] : '') || 'MCC 1';
    machinesSet.add(machine);
    if (machinesFilter.length > 0 && !machinesFilter.includes(machine)) continue;

    let dateStr = idxDate >= 0 ? (r[idxDate] || '').trim() : '';
    let timeStr = idxTime >= 0 ? (r[idxTime] || '').trim() : '';
    const dtStr = idxDateTime >= 0 ? (r[idxDateTime] || '').trim() : '';

    if ((!dateStr || !timeStr) && dtStr) {
      const parts = dtStr.split(/\s+/);
      if (!dateStr && parts[0]) dateStr = parts[0];
      if (!timeStr && parts[1]) timeStr = parts[1];
    }
    if (!dateStr) continue;
    if (!timeStr) timeStr = '08:00:00';
    if (timeStr.length === 5) timeStr = `${timeStr}:00`;

    if (fromDate && dateStr < fromDate) continue;
    if (toDate && dateStr > toDate) continue;

    const checkTime = `${dateStr}T${timeStr}+07:00`;
    const logId = rawId
      ? `BT-${rawId}`
      : `BT-${machine.replace(/\s+/g, '')}-${attCode}-${dateStr}-${timeStr.replace(/:/g, '')}`;

    if (incremental && existingIds.has(logId)) continue;

    const empCode = resolveEmpCode(machine, attCode);
    parsed.push({
      log_id: logId,
      device_code: machine,
      att_code: attCode,
      emp_code: empCode,
      check_time: checkTime,
      auth_method: 'Biotime Sheet',
      is_duplicate: false,
      raw_payload: {
        source: 'biotime_google_sheet',
        sheetId: spreadsheetId,
        biotimeId: rawId || null,
        sheetName: idxName >= 0 ? r[idxName] || '' : '',
        sheetDept: idxDept >= 0 ? r[idxDept] || '' : '',
        sheetStatus: idxStatus >= 0 ? r[idxStatus] || 'Unknown' : 'Unknown',
      },
    });
  }

  if (applyDebounce && parsed.length > 0) {
    parsed.sort((a, b) => new Date(a.check_time).getTime() - new Date(b.check_time).getTime());
    const lastSeen = new Map<string, number>();
    for (const item of parsed) {
      const key = `${item.device_code}::${item.att_code}`;
      const ts = new Date(item.check_time).getTime();
      const prev = lastSeen.get(key);
      if (prev !== undefined && !Number.isNaN(ts) && ts - prev >= 0 && ts - prev < 5 * 60 * 1000) {
        item.is_duplicate = true;
      } else if (!Number.isNaN(ts)) {
        lastSeen.set(key, ts);
      }
    }
  }

  const newRows = parsed.filter((x) => !existingIds.has(x.log_id));
  const toInsert = incremental ? newRows : parsed;

  const CHUNK = 200;
  for (let i = 0; i < toInsert.length; i += CHUNK) {
    const slice = toInsert.slice(i, i + CHUNK);
    await sbFetch('hr_attendance_logs', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates' },
      body: JSON.stringify(slice),
    });
  }

  const matchedCount = parsed.filter((x) => !x.is_duplicate && Boolean(x.emp_code)).length;
  const unmappedCount = parsed.filter((x) => !x.is_duplicate && !x.emp_code).length;
  const duplicateCount = parsed.filter((x) => x.is_duplicate).length;

  if (newRows.length > 0) {
    await sbAudit(
      actorName,
      'BIOTIME_SHEET_SYNC',
      'HR_ATT_LOG',
      spreadsheetId,
      `Đồng bộ ${newRows.length} log mới từ Biotime Google Sheet (${fromDate || 'all'} → ${toDate || 'all'})`,
    );
  }

  return {
    ok: true,
    spreadsheetId,
    totalInSheet: rows.length - 1,
    filteredCount: parsed.length,
    inserted: toInsert.length,
    insertedNew: newRows.length,
    matchedCount,
    unmappedCount,
    duplicateCount,
    machinesFound: Array.from(machinesSet),
  };
}
