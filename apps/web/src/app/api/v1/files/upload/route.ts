import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireActor } from '@/lib/auth';
import { isSupabaseEnabled, sbFetch } from '@/lib/supabase';
import type { UploadedFileMeta } from '@/lib/fileStorageService';

export const runtime = 'nodejs';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15MB
const MAX_MEM_ATTACHMENTS = 200;
const BLOCKED_MIME_PREFIXES = ['text/html', 'application/x-msdownload', 'application/x-sh', 'application/javascript', 'text/javascript'];

// In-memory fallback index when Supabase erp_file_attachments table is not yet created
const memAttachments: UploadedFileMeta[] = [];

function base64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getGoogleDriveAccessToken(): Promise<string | null> {
  if (process.env.GOOGLE_DRIVE_ACCESS_TOKEN) {
    return process.env.GOOGLE_DRIVE_ACCESS_TOKEN;
  }
  const clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY;
  if (!clientEmail || !rawPrivateKey) return null;

  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: 'https://www.googleapis.com/auth/drive.file',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    }),
  );
  const unsigned = `${header}.${claim}`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(unsigned);
  const signature = base64Url(sign.sign(privateKey));

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { access_token?: string };
  return data.access_token ?? null;
}

async function ensureDriveSubfolder(token: string, parentId: string, folderName: string): Promise<string> {
  const q = `name='${folderName.replace(/'/g, "\\'")}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (searchRes.ok) {
    const found = (await searchRes.json()) as { files?: { id: string }[] };
    if (found.files?.[0]?.id) return found.files[0].id;
  }
  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });
  if (createRes.ok) {
    const created = (await createRes.json()) as { id?: string };
    if (created.id) return created.id;
  }
  return parentId;
}

async function uploadToGoogleDrive(
  file: File,
  buffer: Buffer,
  folderLabel: string,
): Promise<{ driveFileId: string; fileUrl: string; viewUrl: string } | null> {
  const token = await getGoogleDriveAccessToken();
  if (!token) return null;

  const rootId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
  const parentId = rootId ? await ensureDriveSubfolder(token, rootId, folderLabel.toUpperCase()) : undefined;

  const boundary = `erp_st_${crypto.randomUUID()}`;
  const metadata = {
    name: `${Date.now()}_${file.name}`,
    ...(parentId ? { parents: [parentId] } : {}),
  };

  const part1 = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${file.type || 'application/octet-stream'}\r\n\r\n`,
    'utf8',
  );
  const ending = Buffer.from(`\r\n--${boundary}--`, 'utf8');
  const body = Buffer.concat([part1, buffer, ending]);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!uploadRes.ok) return null;

  const uploaded = (await uploadRes.json()) as { id: string; webViewLink?: string; webContentLink?: string };
  if (!uploaded.id) return null;

  if (process.env.GOOGLE_DRIVE_PUBLIC_READ !== 'false') {
    await fetch(`https://www.googleapis.com/drive/v3/files/${uploaded.id}/permissions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role: 'reader', type: 'anyone' }),
    }).catch(() => undefined);
  }

  const isImage = file.type.startsWith('image/');
  const fileUrl = isImage
    ? `https://drive.google.com/uc?export=view&id=${uploaded.id}`
    : uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`;
  const viewUrl = uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`;

  return { driveFileId: uploaded.id, fileUrl, viewUrl };
}

async function persistMetadataToSupabase(meta: UploadedFileMeta): Promise<void> {
  if (!isSupabaseEnabled()) return;
  try {
    await sbFetch('erp_file_attachments', {
      method: 'POST',
      body: JSON.stringify({
        id: meta.id,
        module: meta.module,
        entity_type: meta.entityType,
        entity_id: meta.entityId,
        file_name: meta.fileName,
        mime_type: meta.mimeType,
        size_bytes: meta.sizeBytes,
        storage_provider: meta.storageProvider,
        drive_file_id: meta.driveFileId,
        file_url: meta.fileUrl,
        view_url: meta.viewUrl,
      }),
    });
  } catch {
    // Graceful if table erp_file_attachments hasn't been migrated yet
  }
}

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const mod = searchParams.get('module') || '';
  const entityId = searchParams.get('entityId') || '';

  if (isSupabaseEnabled()) {
    try {
      const filters: string[] = [];
      if (mod) filters.push(`module=eq.${encodeURIComponent(mod)}`);
      if (entityId) filters.push(`entity_id=eq.${encodeURIComponent(entityId)}`);
      const qs = filters.length ? `&${filters.join('&')}` : '';
      const res = await sbFetch<Record<string, unknown>[]>(
        `erp_file_attachments?select=*&order=created_at.desc${qs}`,
      );
      const mapped: UploadedFileMeta[] = (res.data || []).map((r) => ({
        id: String(r.id),
        module: String(r.module),
        entityType: String(r.entity_type),
        entityId: String(r.entity_id),
        fileName: String(r.file_name),
        mimeType: String(r.mime_type || 'application/octet-stream'),
        sizeBytes: Number(r.size_bytes || 0),
        storageProvider: (r.storage_provider as UploadedFileMeta['storageProvider']) || 'gdrive',
        driveFileId: r.drive_file_id ? String(r.drive_file_id) : null,
        fileUrl: String(r.file_url || ''),
        viewUrl: String(r.view_url || r.file_url || ''),
        createdAt: String(r.created_at || ''),
      }));
      return NextResponse.json({ data: mapped });
    } catch {
      // fall through to memory list
    }
  }

  const list = memAttachments.filter(
    (x) => (!mod || x.module === mod) && (!entityId || x.entityId === entityId),
  );
  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Thiếu tệp tải lên' }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Dung lượng tệp vượt quá giới hạn 15MB.' },
        { status: 400 },
      );
    }

    const mime = (file.type || 'application/octet-stream').toLowerCase();
    if (BLOCKED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix))) {
      return NextResponse.json(
        { error: 'Định dạng tệp không được phép tải lên vì lý do bảo mật.' },
        { status: 400 },
      );
    }

    const mod = String(formData.get('module') || 'general');
    const entityType = String(formData.get('entityType') || 'attachment');
    const entityId = String(formData.get('entityId') || 'temp');
    const folder = String(formData.get('folder') || mod);
    const buffer = Buffer.from(await file.arrayBuffer());

    let storageProvider: UploadedFileMeta['storageProvider'] = 'gdrive';
    let driveFileId: string | null = null;
    let fileUrl = '';
    let viewUrl = '';
    let warning: string | undefined;

    const driveRes = await uploadToGoogleDrive(file, buffer, folder);
    if (driveRes) {
      driveFileId = driveRes.driveFileId;
      fileUrl = driveRes.fileUrl;
      viewUrl = driveRes.viewUrl;
    } else {
      storageProvider = 'inline_fallback';
      if (buffer.byteLength > 1_500_000) {
        return NextResponse.json(
          {
            error:
              'Chưa cấu hình Google Drive (GOOGLE_DRIVE_CLIENT_EMAIL / GOOGLE_DRIVE_PRIVATE_KEY) nên không thể lưu tệp lớn hơn 1.5MB.',
          },
          { status: 400 },
        );
      }
      fileUrl = `data:${file.type || 'application/octet-stream'};base64,${buffer.toString('base64')}`;
      viewUrl = fileUrl;
      warning =
        'Chưa cấu hình biến môi trường Google Drive — tạm dùng fallback cục bộ. Khi thêm GOOGLE_DRIVE_* sẽ tự đẩy lên Google Drive.';
    }

    const meta: UploadedFileMeta = {
      id: crypto.randomUUID(),
      module: mod,
      entityType,
      entityId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: buffer.byteLength,
      storageProvider,
      driveFileId,
      fileUrl,
      viewUrl,
      createdAt: new Date().toISOString(),
      ...(warning ? { warning } : {}),
    };

    memAttachments.unshift(meta);
    if (memAttachments.length > MAX_MEM_ATTACHMENTS) {
      memAttachments.length = MAX_MEM_ATTACHMENTS;
    }
    await persistMetadataToSupabase(meta);

    return NextResponse.json({ data: meta });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lỗi upload tệp' },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Thiếu id tệp' }, { status: 400 });

  const idx = memAttachments.findIndex((x) => x.id === id);
  if (idx >= 0) memAttachments.splice(idx, 1);

  if (isSupabaseEnabled()) {
    await sbFetch(`erp_file_attachments?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(
      () => undefined,
    );
  }
  return NextResponse.json({ ok: true });
}
