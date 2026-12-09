import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Pencil, Plus, RefreshCw } from 'lucide-react';
import { adminApi } from '@/api';
import type { FieldDefRecord, FormDefinition } from '@/api/types';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/layout/Page';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Checkbox, Input, Select } from '@/components/ui/FormControls';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { AsyncBoundary, TableSkeleton } from '@/components/feedback/States';
import { qk } from '@/lib/queryKeys';

interface FormFieldDraft {
  fieldId: string;
  required: boolean;
  readonly: boolean;
  group: string;
  order: number;
}

interface EditorState {
  id: string | null;
  name: string;
  category: string;
  status: FormDefinition['status'];
  fields: FormFieldDraft[];
}

const EMPTY_EDITOR: EditorState = { id: null, name: '', category: '通用', status: 'DRAFT', fields: [] };

export function FormsPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [keyword, setKeyword] = useState('');
  const [open, setOpen] = useState(false);
  const [editor, setEditor] = useState<EditorState>(EMPTY_EDITOR);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const formsQuery = useQuery({ queryKey: qk.admin('forms', { keyword }), queryFn: () => adminApi.forms({ keyword: keyword || undefined, size: 50 }) });
  const fieldsQuery = useQuery({ queryKey: ['admin', 'fields', 'all'], queryFn: () => adminApi.fields({ size: 100 }) });

  useEffect(() => {
    if (!open) setEditor(EMPTY_EDITOR);
  }, [open]);

  const fieldMap = new Map((fieldsQuery.data?.items ?? []).map((field) => [field.id, field]));

  const openCreate = () => { setEditor(EMPTY_EDITOR); setErrors({}); setOpen(true); };
  const openEdit = (form: FormDefinition) => {
    setEditor({ id: form.id, name: form.name, category: form.category, status: form.status, fields: [...form.fields].sort((a, b) => a.order - b.order) });
    setErrors({});
    setOpen(true);
  };

  const toggleField = (field: FieldDefRecord, checked: boolean) => {
    setEditor((prev) => ({
      ...prev,
      fields: checked
        ? [...prev.fields, { fieldId: field.id, required: Boolean(field.required), readonly: false, group: '基本信息', order: prev.fields.length + 1 }]
        : prev.fields.filter((item) => item.fieldId !== field.id),
    }));
  };

  const move = (index: number, direction: -1 | 1) => {
    setEditor((prev) => {
      const next = [...prev.fields];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, fields: next.map((item, order) => ({ ...item, order: order + 1 })) };
    });
  };

  const save = async () => {
    const nextErrors: Record<string, string> = {};
    if (editor.name.trim().length < 2) nextErrors.name = '请输入表单名称';
    if (editor.fields.length === 0) nextErrors.fields = '请至少选择一个字段';
    if (Object.keys(nextErrors).length > 0) { setErrors(nextErrors); return; }
    setPending(true);
    try {
      const payload = { name: editor.name, category: editor.category, status: editor.status, fields: editor.fields.map((item, index) => ({ ...item, order: index + 1 })) };
      if (editor.id) await adminApi.updateForm(editor.id, payload);
      else await adminApi.createForm(payload);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'forms'] });
      success('表单已保存');
      setOpen(false);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setPending(false);
    }
  };

  const publish = async (form: FormDefinition) => {
    setPending(true);
    try {
      await adminApi.publishForm(form.id);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'forms'] });
      success('表单已发布，可用于起草（mock）');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '发布失败');
    } finally {
      setPending(false);
    }
  };

  const columns: Column<FormDefinition>[] = [
    { key: 'name', header: '表单名称', render: (row) => <span className="font-medium text-ink">{row.name}</span> },
    { key: 'category', header: '分类', render: (row) => row.category },
    { key: 'status', header: '状态', render: (row) => <Badge tone={row.status === 'PUBLISHED' ? 'success' : row.status === 'DRAFT' ? 'warning' : 'neutral'}>{row.status === 'PUBLISHED' ? '已发布' : row.status === 'DRAFT' ? '草稿' : '停用'}</Badge> },
    { key: 'version', header: '版本', render: (row) => `v${row.version}` },
    { key: 'fields', header: '字段数', align: 'right', render: (row) => row.fields.length },
  ];

  return (
    <>
      <PageHeader title="表单配置" description="选择字段、分组/排序、保存与发布；不做拖拽设计器（P1）" actions={<Button onClick={openCreate} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>新建表单</Button>} />
      <Card>
        <div className="flex flex-wrap items-end gap-2 border-b border-line p-3">
          <Input label="搜索" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="表单名称" containerClassName="w-full sm:w-64" />
          <Button variant="secondary" onClick={() => setKeyword('')} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>重置</Button>
        </div>
        <div className="p-3 md:p-4">
          <AsyncBoundary loading={formsQuery.isLoading} error={formsQuery.error} onRetry={() => { void formsQuery.refetch(); }} empty={(formsQuery.data?.items.length ?? 0) === 0} skeleton={<TableSkeleton rows={6} columns={5} />}>
            <DataTable
              caption="表单列表"
              columns={columns}
              rows={formsQuery.data?.items ?? []}
              rowKey={(row) => row.id}
              rowActions={(row) => (
                <>
                  <Button size="sm" variant="ghost" onClick={() => openEdit(row)} icon={<Pencil className="h-4 w-4" aria-hidden="true" />}>编辑</Button>
                  {row.status !== 'PUBLISHED' ? <Button size="sm" variant="ghost" onClick={() => { void publish(row); }} disabled={pending}>发布</Button> : null}
                </>
              )}
            />
          </AsyncBoundary>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editor.id ? '编辑表单' : '新建表单'} size="lg" footer={<><Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>取消</Button><Button onClick={() => { void save(); }} loading={pending}>保存</Button></>}>
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="表单名称" required value={editor.name} onChange={(event) => setEditor((prev) => ({ ...prev, name: event.target.value }))} error={errors.name} />
          <Input label="分类" value={editor.category} onChange={(event) => setEditor((prev) => ({ ...prev, category: event.target.value }))} />
          <Select label="状态" value={editor.status} onChange={(event) => setEditor((prev) => ({ ...prev, status: event.target.value as EditorState['status'] }))} options={[{ value: 'DRAFT', label: '草稿' }, { value: 'PUBLISHED', label: '已发布' }, { value: 'DISABLED', label: '停用' }]} />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className="rounded-control border border-line p-3" aria-label="可用字段">
            <h3 className="text-sm font-semibold text-ink">可选字段</h3>
            <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
              {(fieldsQuery.data?.items ?? []).map((field) => (
                <Checkbox key={field.id} label={`${field.label}（${field.type}）`} checked={editor.fields.some((item) => item.fieldId === field.id)} onChange={(event) => toggleField(field, event.target.checked)} />
              ))}
            </div>
          </section>
          <section className="rounded-control border border-line p-3" aria-label="已选字段">
            <h3 className="text-sm font-semibold text-ink">已选字段与顺序</h3>
            {errors.fields ? <p className="field-error">{errors.fields}</p> : null}
            <ol className="mt-2 space-y-1">
              {editor.fields.map((item, index) => {
                const field = fieldMap.get(item.fieldId);
                return (
                  <li key={item.fieldId} className="flex flex-wrap items-center gap-1.5 rounded border border-line px-2 py-1.5 text-xs">
                    <span className="min-w-0 flex-1 truncate">{index + 1}. {field?.label ?? item.fieldId}</span>
                    <label className="flex items-center gap-1"><input type="checkbox" checked={item.required} onChange={(event) => setEditor((prev) => ({ ...prev, fields: prev.fields.map((fieldItem) => fieldItem.fieldId === item.fieldId ? { ...fieldItem, required: event.target.checked } : fieldItem) }))} />必填</label>
                    <label className="flex items-center gap-1"><input type="checkbox" checked={item.readonly} onChange={(event) => setEditor((prev) => ({ ...prev, fields: prev.fields.map((fieldItem) => fieldItem.fieldId === item.fieldId ? { ...fieldItem, readonly: event.target.checked } : fieldItem) }))} />只读</label>
                    <Button size="sm" variant="ghost" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`上移 ${field?.label ?? ''}`}><ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => move(index, 1)} disabled={index === editor.fields.length - 1} aria-label={`下移 ${field?.label ?? ''}`}><ArrowDown className="h-3.5 w-3.5" aria-hidden="true" /></Button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </Modal>
    </>
  );
}
