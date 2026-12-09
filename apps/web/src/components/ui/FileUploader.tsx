import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Eye, FileText, Trash2, UploadCloud, XCircle } from 'lucide-react';
import type { FileRef } from '@/api/types';
import { filesApi } from '@/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { formatDateTime, formatFileSize } from '@/domain/format';
import { ALLOWED_FILE_EXTS, MAX_FILE_SIZE } from '@/domain/constants';
import { cn } from '@/lib/utils';

interface UploadingFile {
  key: string;
  name: string;
  progress: number;
  cancelled: boolean;
}

interface FileUploaderProps {
  files: FileRef[];
  onChange: (files: FileRef[]) => void;
  label?: string;
  hint?: string;
  multiple?: boolean;
  disabled?: boolean;
  onDelete?: (file: FileRef) => void;
  required?: boolean;
}

const UPLOAD_TICK = 120;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => { window.setTimeout(resolve, ms); });
}

function extOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index + 1).toLowerCase() : '';
}

export function FileUploader({
  files,
  onChange,
  label = '文件上传',
  hint = '支持 Word（.doc/.docx）与 PDF，单文件不超过 20MB',
  multiple = true,
  disabled = false,
  onDelete,
  required = false,
}: FileUploaderProps) {
  const { success, error } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<UploadingFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [validation, setValidation] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [preview, setPreview] = useState<FileRef | null>(null);
  const filesRef = useRef<FileRef[]>(files);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  const uploadOne = async (file: File): Promise<void> => {
    const ext = extOf(file.name);
    if (!ALLOWED_FILE_EXTS.includes(ext as typeof ALLOWED_FILE_EXTS[number])) {
      setValidation(`「${file.name}」类型不支持，仅允许 Word 或 PDF`);
      return;
    }
    if (file.size <= 0) {
      setValidation(`「${file.name}」为空文件，无法上传`);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setValidation(`「${file.name}」超过 20MB 上限`);
      return;
    }
    setValidation('');
    const key = `upload-${Date.now()}-${file.name}`;
    setUploading((prev) => [...prev, { key, name: file.name, progress: 0, cancelled: false }]);
    try {
      const presign = await filesApi.presign(file.name, file.size, ext);
      for (const progress of [25, 55, 80]) {
        await sleep(UPLOAD_TICK);
        setUploading((prev) => prev.map((item) => (item.key === key ? { ...item, progress } : item)));
      }
      const ref = await filesApi.complete(presign.fileId, file.name, file.size);
      setUploading((prev) => prev.filter((item) => item.key !== key));
      const nextFiles = multiple ? [...filesRef.current, ref] : [ref];
      filesRef.current = nextFiles;
      onChange(nextFiles);
      success(`文件「${file.name}」上传完成`);
    } catch (cause) {
      setUploading((prev) => prev.filter((item) => item.key !== key));
      error(cause instanceof Error ? cause.message : '文件上传失败，请重试');
    }
  };

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const selected = Array.from(list);
    const targets = multiple ? selected : selected.slice(0, 1);
    targets.forEach((file) => { void uploadOne(file); });
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    handleFiles(event.dataTransfer.files);
  };

  const remove = (file: FileRef) => {
    if (onDelete) {
      onDelete(file);
      return;
    }
    onChange(files.map((item) => (item.id === file.id ? { ...item, status: 'DELETED' } : item)));
    success(`文件「${file.name}」已删除（软删除，可在“显示已删除”中查看）`);
  };

  const visible = files.filter((file) => showDeleted || file.status === 'ACTIVE');

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-ink">
          {label}
          {required ? <><span aria-hidden="true" className="ml-0.5 text-danger">*</span><span className="sr-only">必填</span></> : null}
        </span>
        <label className="flex items-center gap-1.5 text-xs text-ink-secondary">
          <input type="checkbox" checked={showDeleted} onChange={(event) => setShowDeleted(event.target.checked)} className="h-3.5 w-3.5" />
          显示已删除
        </label>
      </div>
      <div
        onDragOver={(event) => { event.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'rounded-control border border-dashed p-4 text-center transition-colors duration-150',
          dragging ? 'border-brand-700 bg-info-bg' : 'border-line-strong bg-subtle',
          disabled && 'opacity-60',
        )}
      >
        <UploadCloud className="mx-auto h-6 w-6 text-ink-secondary" aria-hidden="true" />
        <p className="mt-1 text-sm text-ink-secondary">拖拽文件到此处，或</p>
        <Button variant="outline" size="sm" className="mt-2" disabled={disabled} onClick={() => inputRef.current?.click()}>
          选择文件
        </Button>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept=".doc,.docx,.pdf"
          multiple={multiple}
          disabled={disabled}
          onChange={(event) => { handleFiles(event.target.files); event.target.value = ''; }}
          aria-label={`${label}文件选择`}
        />
        <p className="mt-2 text-xs text-ink-secondary">{hint}</p>
      </div>
      {validation ? <p className="field-error" role="alert">{validation}</p> : null}
      {uploading.length > 0 ? (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {uploading.map((item) => (
            <li key={item.key} className="flex items-center gap-2 rounded-control border border-line px-3 py-2">
              <FileText className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-sm text-ink">{item.name}</span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={item.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${item.name} 上传进度`}>
                <div className="h-full bg-brand-700 transition-all duration-150" style={{ width: `${item.progress}%` }} />
              </div>
              <span className="w-9 text-right text-xs tabular text-ink-secondary">{item.progress}%</span>
            </li>
          ))}
        </ul>
      ) : null}
      {visible.length > 0 ? (
        <ul className="mt-3 divide-y divide-line rounded-control border border-line">
          {visible.map((file) => (
            <li key={file.id} className={cn('flex flex-wrap items-center gap-2 px-3 py-2.5', file.status === 'DELETED' && 'bg-subtle')}>
              <FileText className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-ink">
                  {file.name}
                  {file.status === 'DELETED' ? <span className="ml-2 rounded-full bg-danger-bg px-1.5 py-0.5 text-xs text-danger">已删除</span> : null}
                  {file.immutable ? <span className="ml-2 rounded-full bg-info-bg px-1.5 py-0.5 text-xs text-info">不可变</span> : null}
                </p>
                <p className="text-xs text-ink-secondary">{formatFileSize(file.size)} · {file.uploadedBy.name} · {formatDateTime(file.uploadedAt)}</p>
              </div>
              <Button variant="ghost" size="sm" disabled={file.status === 'DELETED'} onClick={() => setPreview(file)} icon={<Eye className="h-4 w-4" aria-hidden="true" />}>预览</Button>
              <Button variant="ghost" size="sm" disabled={file.status === 'DELETED' || file.immutable || disabled} onClick={() => remove(file)} icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}>删除</Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-ink-secondary">暂无文件</p>
      )}
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.name ?? '文件预览'}
        description="演示环境不解析真实文件，以下为文件元数据占位。"
        footer={<Button variant="secondary" onClick={() => setPreview(null)}>关闭</Button>}
      >
        {preview ? (
          <div className="space-y-2 text-sm">
            <p><span className="text-ink-secondary">类型：</span>{preview.ext.toUpperCase()}</p>
            <p><span className="text-ink-secondary">大小：</span>{formatFileSize(preview.size)}</p>
            <p><span className="text-ink-secondary">上传人：</span>{preview.uploadedBy.name}</p>
            <div className="mt-3 flex items-center gap-2 rounded-control border border-dashed border-line-strong bg-subtle p-6 text-ink-secondary">
              <XCircle className="h-5 w-5" aria-hidden="true" />
              预览服务未接入，演示环境不提供真实文件下载。
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
