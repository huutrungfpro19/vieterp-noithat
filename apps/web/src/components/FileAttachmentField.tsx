'use client';
// ERP-ST • Reusable Heavy File Attachment Field (Google Drive + Supabase erp_file_attachments)
import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Trash2, UploadCloud } from 'lucide-react';
import {
  deleteHeavyFile,
  listHeavyFiles,
  uploadHeavyFile,
  type UploadedFileMeta,
} from '@/lib/fileStorageService';

interface Props {
  module: string;
  entityType: string;
  entityId: string;
  accept?: string;
  label?: string;
  onUploaded?: (meta: UploadedFileMeta) => void;
  onError?: (msg: string) => void;
}

export default function FileAttachmentField({
  module,
  entityType,
  entityId,
  accept = '*',
  label = 'Tài liệu đính kèm (Google Drive)',
  onUploaded,
  onError,
}: Props) {
  const [files, setFiles] = useState<UploadedFileMeta[]>([]);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!entityId) return;
    listHeavyFiles(module, entityId)
      .then(setFiles)
      .catch(() => undefined);
  }, [module, entityId]);

  const handleSelect = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const meta = await uploadHeavyFile(file, {
        module,
        entityType,
        entityId: entityId || 'draft',
      });
      setFiles((prev) => [meta, ...prev]);
      onUploaded?.(meta);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Không tải lên được tệp');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteHeavyFile(id);
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>{label}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloud size={13} /> {uploading ? 'Đang đẩy lên Drive...' : 'Tải tệp lên'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            void handleSelect(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>

      {files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {files.map((f) => (
            <div
              key={f.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid var(--border-color)',
                background: '#f8fafc',
                fontSize: 12.5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <FileText size={14} color="#454CF2" />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {f.fileName}
                </span>
                <span className="badge badge-info" style={{ fontSize: 10.5 }}>
                  {f.storageProvider === 'gdrive' ? 'Google Drive' : 'Fallback'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <a
                  href={f.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                  style={{ height: 26, padding: '0 8px' }}
                >
                  <ExternalLink size={12} /> Mở
                </a>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ height: 26, padding: '0 8px', color: '#dc2626' }}
                  onClick={() => void handleDelete(f.id)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
