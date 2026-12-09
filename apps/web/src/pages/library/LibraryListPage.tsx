import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Download, Eye, Pencil, Plus, RefreshCw, Trash2, Upload } from 'lucide-react';
import { libraryApi } from '@/api';
import type { Category, FileRef, LibraryItem, LibraryKind } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/FormControls';
import { DataTable, Pagination } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { AsyncBoundary, EmptyState, TableSkeleton } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { hasPermission } from '@/domain/access';
import { qk } from '@/lib/queryKeys';

const KIND_MAP: Record<string, { kind: LibraryKind; title: string; resourceLabel: string }> = {
  templates: { kind: 'template', title: '模板库', resourceLabel: '模板' },
  clauses: { kind: 'clause', title: '条款库', resourceLabel: '条款' },
  samples: { kind: 'sample', title: '范本库', resourceLabel: '范本' },
};

const STATUS_LABEL: Record<LibraryItem['status'], { label: string; tone: 'success' | 'neutral' | 'warning' }> = {
  ENABLED: { label: '启用', tone: 'success' },
  DISABLED: { label: '停用', tone: 'neutral' },
  DRAFT: { label: '草稿', tone: 'warning' },
};

export function LibraryListPage() {
  const { kind: kindSegment = 'templates' } = useParams();
  const config = KIND_MAP[kindSegment] ?? KIND_MAP.templates;
  const kind = config.kind;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('keyword') ?? '');
  const keywordReady = useRef(false);
  const [preview, setPreview] = useState<{ title: string; sections: Array<{ title: string; content: string }>; file?: FileRef } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LibraryItem | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const categoryId = searchParams.get('categoryId') ?? '';
  const page = Number(searchParams.get('page') ?? '1');
  const size = Number(searchParams.get('size') ?? '10');
  const filters = useMemo(() => ({ categoryId: categoryId || undefined, keyword: searchParams.get('keyword') ?? undefined, status: searchParams.get('status') ?? undefined, page, size }), [categoryId, searchParams, page, size]);
  const categoriesQuery = useQuery({ queryKey: ['library', kind, 'categories'], queryFn: () => libraryApi.categories(kind), staleTime: 60000 });
  const listQuery = useQuery({ queryKey: qk.library(kind, filters), queryFn: () => libraryApi.list(kind, filters) });

  useEffect(() => {
    if (!keywordReady.current) {
      keywordReady.current = true;
      return undefined;
    }
    if ((searchParams.get('keyword') ?? '') === keyword) return undefined;
    const handle = window.setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (keyword) next.set('keyword', keyword); else next.delete('keyword');
        next.set('page', '1');
        return next;
      }, { replace: true });
    }, 300);
    return () => window.clearTimeout(handle);
  }, [keyword, searchParams, setSearchParams]);

  const update = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      if (key !== 'page') next.set('page', '1');
      return next;
    });
  };

  const managePermission = kind === 'template' ? 'template:manage' : kind === 'clause' ? 'clause:manage' : 'sample:manage';
  const canManage = hasPermission(me, managePermission);

  const toggleStatus = async (item: LibraryItem) => {
    setPending(true);
    // mock 会原地修改同一个对象，必须在 await 前缓存原状态，否则 Toast 文案会反向。
    const wasEnabled = item.status === 'ENABLED';
    try {
      await libraryApi.setStatus(kind, item.id, wasEnabled ? 'DISABLED' : 'ENABLED');
      await queryClient.invalidateQueries({ queryKey: qk.library(kind, filters) });
      success(wasEnabled ? '已停用，起草页将不再可选' : '已启用');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '状态更新失败');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setPending(true);
    try {
      await libraryApi.remove(kind, deleteTarget.id);
      await queryClient.invalidateQueries({ queryKey: qk.library(kind, filters) });
      success('已删除');
      setDeleteTarget(null);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '删除失败');
    } finally {
      setPending(false);
    }
  };

  const openPreview = async (item: LibraryItem) => {
    try {
      const result = await libraryApi.preview(kind, item.id);
      setPreview({ title: result.title, sections: result.sections, file: result.file });
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '预览失败，可尝试下载');
    }
  };

  const doImport = async () => {
    setPending(true);
    try {
      const result = await libraryApi.importItems(kind);
      success(`导入完成：共 ${result.total} 条，成功 ${result.success} 条，失败 ${result.failed} 条（演示）`);
      setImportOpen(false);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '导入失败');
    } finally {
      setPending(false);
    }
  };

  const doExport = async () => {
    try {
      const result = await libraryApi.exportItems(kind);
      success(`已生成演示导出文件：${result.fileName}（不产生真实下载）`);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '导出失败');
    }
  };

  const columns: Column<LibraryItem>[] = [
    { key: 'name', header: '名称', render: (row) => <div><p className="font-medium text-ink">{row.name}</p><p className="text-xs text-ink-secondary">{row.code}{row.publisher ? ` · ${row.publisher}` : ''}</p></div> },
    { key: 'category', header: '分类', render: (row) => row.categoryName },
    { key: 'status', header: '状态', render: (row) => <Badge tone={STATUS_LABEL[row.status].tone}>{STATUS_LABEL[row.status].label}</Badge> },
    { key: 'version', header: '版本', render: (row) => `v${row.version}` },
    { key: 'usage', header: '使用次数', align: 'right', render: (row) => row.usageCount },
    { key: 'updated', header: '更新时间', render: (row) => <span className="whitespace-nowrap text-xs text-ink-secondary">{formatDateTime(row.updatedAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        title={config.title}
        description={`${config.resourceLabel}分类、检索、预览、启停与批量操作；当前为前端 mock 数据`}
        actions={canManage ? (
          <>
            <Button variant="secondary" onClick={() => setImportOpen(true)} icon={<Upload className="h-4 w-4" aria-hidden="true" />}>批量导入</Button>
            <Button variant="secondary" onClick={() => { void doExport(); }} icon={<Download className="h-4 w-4" aria-hidden="true" />}>导出</Button>
            <Link to={`/library/${kindSegment}/new`}><Button icon={<Plus className="h-4 w-4" aria-hidden="true" />}>新建{config.resourceLabel}</Button></Link>
          </>
        ) : undefined}
      />
      <PageBody>
        <div className="grid gap-4 xl:grid-cols-12">
          <aside className="xl:col-span-3" aria-label="分类筛选">
            <SectionCard title="分类" description="点击筛选，选“全部分类”重置">
              <ul className="space-y-1">
                <li>
                  <button type="button" onClick={() => update('categoryId', '')} className={`w-full rounded-control px-2.5 py-1.5 text-left text-sm ${!categoryId ? 'bg-info-bg font-medium text-brand-700' : 'text-ink hover:bg-subtle'}`}>全部分类 <span className="float-right text-xs text-ink-secondary">{listQuery.data?.total ?? 0}</span></button>
                </li>
                {(categoriesQuery.data ?? []).map((category: Category) => (
                  <li key={category.id}>
                    <button type="button" onClick={() => update('categoryId', category.id)} className={`w-full rounded-control px-2.5 py-1.5 text-left text-sm ${categoryId === category.id ? 'bg-info-bg font-medium text-brand-700' : 'text-ink hover:bg-subtle'}`}>{category.name} <span className="float-right text-xs text-ink-secondary">{category.count}</span></button>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </aside>
          <div className="space-y-3 xl:col-span-9">
            <Card className="card-pad">
              <div className="flex flex-wrap items-end gap-3">
                <Input label="关键词" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="名称 / 编码" containerClassName="w-full sm:w-56" />
                <Select label="状态" value={searchParams.get('status') ?? ''} onChange={(event) => update('status', event.target.value)} placeholder="全部状态" options={[{ value: 'ENABLED', label: '启用' }, { value: 'DISABLED', label: '停用' }, { value: 'DRAFT', label: '草稿' }]} containerClassName="w-full sm:w-36" />
                <Button variant="secondary" onClick={() => { setKeyword(''); setSearchParams(new URLSearchParams({ page: '1', size: String(size) })); }} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>重置</Button>
              </div>
            </Card>
            <Card>
              <div className="p-3 md:p-4">
                <AsyncBoundary
                  loading={listQuery.isLoading}
                  error={listQuery.error}
                  onRetry={() => { void listQuery.refetch(); }}
                  empty={(listQuery.data?.items.length ?? 0) === 0}
                  emptyState={<EmptyState title={keyword || categoryId ? '筛选无结果' : `暂无${config.resourceLabel}`} description={keyword || categoryId ? '调整关键词或分类后重试。' : `可创建第一个${config.resourceLabel}。`} icon={<BookOpen className="h-6 w-6" />} action={canManage ? <Link to={`/library/${kindSegment}/new`}><Button>新建{config.resourceLabel}</Button></Link> : undefined} />}
                  skeleton={<TableSkeleton rows={6} columns={6} />}
                >
                  <DataTable
                    caption={`${config.title}列表`}
                    columns={columns}
                    rows={listQuery.data?.items ?? []}
                    rowKey={(row) => row.id}
                    rowActions={(row) => (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => { void openPreview(row); }} icon={<Eye className="h-4 w-4" aria-hidden="true" />}>预览</Button>
                        {canManage ? <Button size="sm" variant="ghost" onClick={() => navigate(`/library/${kindSegment}/${row.id}/edit`)} icon={<Pencil className="h-4 w-4" aria-hidden="true" />}>编辑</Button> : null}
                        {canManage ? <Button size="sm" variant="ghost" disabled={pending} onClick={() => { void toggleStatus(row); }}>{row.status === 'ENABLED' ? '停用' : '启用'}</Button> : null}
                        {canManage ? <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)} icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}>删除</Button> : null}
                      </>
                    )}
                    mobileCard={(row) => (
                      <div className="card card-pad">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{row.name}</p><p className="text-xs text-ink-secondary">{row.code} · {row.categoryName}</p></div>
                          <Badge tone={STATUS_LABEL[row.status].tone}>{STATUS_LABEL[row.status].label}</Badge>
                        </div>
                        <p className="mt-2 text-xs text-ink-secondary">v{row.version} · 使用 {row.usageCount} 次 · {formatDateTime(row.updatedAt)}</p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          <Button size="sm" variant="secondary" onClick={() => { void openPreview(row); }}>预览</Button>
                          {canManage ? <Button size="sm" variant="ghost" onClick={() => navigate(`/library/${kindSegment}/${row.id}/edit`)}>编辑</Button> : null}
                          {canManage ? <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)}>删除</Button> : null}
                        </div>
                      </div>
                    )}
                  />
                  {(listQuery.data?.total ?? 0) > 0 ? <Pagination page={page} size={size} total={listQuery.data?.total ?? 0} onPageChange={(next) => update('page', String(next))} onSizeChange={(next) => { update('size', String(next)); update('page', '1'); }} /> : null}
                </AsyncBoundary>
              </div>
            </Card>
          </div>
        </div>
      </PageBody>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.title ?? '预览'} description="演示环境仅展示文本占位，不解析真实文件。" footer={<Button variant="secondary" onClick={() => setPreview(null)}>关闭</Button>}>
        <div className="space-y-3">
          {(preview?.sections ?? []).map((section) => (
            <section key={section.title}>
              <h3 className="text-sm font-semibold text-ink">{section.title}</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink-secondary">{section.content}</p>
            </section>
          ))}
          {preview?.file ? <p className="rounded-control border border-line bg-subtle px-3 py-2 text-xs text-ink-secondary">主文件：{preview.file.name}（{preview.file.ext.toUpperCase()}）</p> : null}
        </div>
      </Modal>

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title={`批量导入${config.resourceLabel}`} description="演示环境仅模拟导入结果，不会读取真实 Excel/ZIP 内容。" footer={<><Button variant="secondary" onClick={() => setImportOpen(false)}>取消</Button><Button onClick={() => { void doImport(); }} loading={pending}>开始模拟导入</Button></>}>
        <div className="flex flex-col items-center gap-2 rounded-control border border-dashed border-line-strong bg-subtle p-6 text-center">
          <Upload className="h-6 w-6 text-ink-secondary" aria-hidden="true" />
          <p className="text-sm text-ink">选择 Excel/ZIP 导入文件</p>
          <p className="text-xs text-ink-secondary">导入模板示例：名称、编码、分类、状态。演示环境不读取文件内容。</p>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title={`删除${config.resourceLabel}`} description={`删除「${deleteTarget?.name ?? ''}」后默认列表不再显示；被合同/表单/流程引用时将阻断。`} confirmLabel="删除" onConfirm={() => { void remove(); }} />
    </>
  );
}
