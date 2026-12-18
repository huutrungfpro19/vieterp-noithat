// ERP-ST • Unified Heavy File Storage Service
// Quy chuẩn: File nặng (ảnh, PDF, bản vẽ CAD/3D, hợp đồng scan, CV) lưu tại Google Drive;
// Metadata, drive_file_id & link xem lưu tại Supabase (bảng erp_file_attachments).

export interface UploadedFileMeta {
  id: string;
  module: string;
  entityType: string;
  entityId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: 'gdrive' | 'supabase_storage' | 'inline_fallback';
  driveFileId: string | null;
  fileUrl: string;
  viewUrl: string;
  createdAt: string;
  warning?: string;
}

export interface UploadHeavyFileOptions {
  module: string; // VD: 'crm', 'hrm', 'projects', 'warehouse', 'accounting'
  entityType: string; // VD: 'customer_logo', 'candidate_cv', 'candidate_photo', 'survey_photo', 'contract_pdf'
  entityId: string;
  folder?: string;
  uploadedBy?: string;
}

export async function uploadHeavyFile(
  file: File,
  opts: UploadHeavyFileOptions,
): Promise<UploadedFileMeta> {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('module', opts.module);
  fd.append('entityType', opts.entityType);
  fd.append('entityId', opts.entityId);
  if (opts.folder) fd.append('folder', opts.folder);
  if (opts.uploadedBy) fd.append('uploadedBy', opts.uploadedBy);

  const res = await fetch('/api/v1/files/upload', {
    method: 'POST',
    body: fd,
  });

  const json = (await res.json()) as { data?: UploadedFileMeta; error?: string };
  if (!res.ok || !json.data) {
    throw new Error(json.error || 'Tải tệp lên thất bại');
  }
  return json.data;
}

export async function listHeavyFiles(module: string, entityId: string): Promise<UploadedFileMeta[]> {
  const params = new URLSearchParams({ module, entityId });
  const res = await fetch(`/api/v1/files/upload?${params.toString()}`, { cache: 'no-store' });
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: UploadedFileMeta[] };
  return json.data ?? [];
}

export async function deleteHeavyFile(id: string): Promise<void> {
  await fetch(`/api/v1/files/upload?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}
