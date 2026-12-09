import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, RefreshCw } from 'lucide-react';
import { adminApi } from '@/api';
import type { AdminRole } from '@/api/types';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/layout/Page';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { AsyncBoundary, TableSkeleton } from '@/components/feedback/States';
import { qk } from '@/lib/queryKeys';

interface FormState {
  name: string;
  code: string;
  description: string;
  status: 'ACTIVE' | 'DISABLED';
  permissions: string[];
}

const EMPTY: FormState = { name: '', code: '', description: '', status: 'ACTIVE', permissions: [] };

export function RolesPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [keyword, setKeyword] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminRole | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const rolesQuery = useQuery({ queryKey: qk.admin('roles', { keyword }), queryFn: () => adminApi.roles({ keyword: keyword || undefined, size: 50 }) });
  const permissionsQuery = useQuery({ queryKey: ['admin', 'permissions'], queryFn: () => adminApi.permissions(), staleTime: 60000 });

  useEffect(() => {
    if (!editing) { setForm(EMPTY); return; }
    setForm({ name: editing.name, code: editing.code, description: editing.description, status: editing.status, permissions: editing.permissions });
  }, [editing, open]);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setErrors({}); setOpen(true); };
  const openEdit = (role: AdminRole) => { setEditing(role); setErrors({}); setOpen(true); };

  const save = async () => {
    const nextErrors: Record<string, string> = {};
    if (form.name.trim().length < 2) nextErrors.name = '请输入角色名称';
    if (!form.code.trim()) nextErrors.code = '请输入角色编码';
    if (Object.keys(nextErrors).length > 0) { setErrors(nextErrors); return; }
    setPending(true);
    try {
      if (editing) await adminApi.updateRole(editing.id, { ...form });
      else await adminApi.createRole({ ...form });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
      success('角色已保存，权限即时影响演示数据');
      setOpen(false);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setPending(false);
    }
  };

  const columns: Column<AdminRole>[] = [
    { key: 'name', header: '角色名称', render: (row) => <span className="font-medium text-ink">{row.name}</span> },
    { key: 'code', header: '编码', render: (row) => <span className="font-mono text-xs">{row.code}</span> },
    { key: 'description', header: '描述', render: (row) => <span className="text-xs text-ink-secondary">{row.description}</span> },
    { key: 'permissions', header: '权限数', align: 'right', render: (row) => row.permissions.length },
    { key: 'memberCount', header: '成员数', align: 'right', render: (row) => row.memberCount },
    { key: 'status', header: '状态', render: (row) => <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status === 'ACTIVE' ? '启用' : '停用'}</Badge> },
  ];

  return (
    <>
      <PageHeader title="角色与权限" description="权限树按域分组；保存后回显一致，演示环境即时生效" actions={<Button onClick={openCreate} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>新建角色</Button>} />
      <Card>
        <div className="flex flex-wrap items-end gap-2 border-b border-line p-3">
          <Input label="搜索" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="角色名称 / 编码" containerClassName="w-full sm:w-64" />
          <Button variant="secondary" onClick={() => setKeyword('')} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>重置</Button>
        </div>
        <div className="p-3 md:p-4">
          <AsyncBoundary loading={rolesQuery.isLoading} error={rolesQuery.error} onRetry={() => { void rolesQuery.refetch(); }} empty={(rolesQuery.data?.items.length ?? 0) === 0} skeleton={<TableSkeleton rows={6} columns={6} />}>
            <DataTable
              caption="角色列表"
              columns={columns}
              rows={rolesQuery.data?.items ?? []}
              rowKey={(row) => row.id}
              rowActions={(row) => <Button size="sm" variant="ghost" onClick={() => openEdit(row)} icon={<Pencil className="h-4 w-4" aria-hidden="true" />}>编辑</Button>}
            />
          </AsyncBoundary>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? '编辑角色' : '新建角色'} size="lg" footer={<><Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>取消</Button><Button onClick={() => { void save(); }} loading={pending}>保存</Button></>}>
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="角色名称" required value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} error={errors.name} />
          <Input label="角色编码" required value={form.code} onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))} error={errors.code} />
          <Textarea label="描述" value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} containerClassName="md:col-span-2" rows={2} />
          <Select label="状态" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as FormState['status'] }))} options={[{ value: 'ACTIVE', label: '启用' }, { value: 'DISABLED', label: '停用' }]} />
        </div>
        <fieldset className="mt-4">
          <legend className="field-label">权限树</legend>
          <div className="space-y-3">
            {(permissionsQuery.data ?? []).map((group) => {
              const children = group.children ?? [];
              const allSelected = children.length > 0 && children.every((child) => form.permissions.includes(child.key));
              return (
                <div key={group.key} className="rounded-control border border-line px-3 py-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(node) => { if (node) node.indeterminate = !allSelected && children.some((child) => form.permissions.includes(child.key)); }}
                      onChange={(event) => {
                        setForm((prev) => ({
                          ...prev,
                          permissions: event.target.checked
                            ? Array.from(new Set([...prev.permissions, ...children.map((child) => child.key)]))
                            : prev.permissions.filter((permission) => !children.some((child) => child.key === permission)),
                        }));
                      }}
                    />
                    {group.label}
                  </label>
                  <div className="mt-1.5 grid gap-1 pl-6 sm:grid-cols-2 lg:grid-cols-3">
                    {children.map((child) => (
                      <label key={child.key} className="flex items-center gap-1.5 text-xs text-ink-secondary">
                        <input
                          type="checkbox"
                          checked={form.permissions.includes(child.key)}
                          onChange={(event) => setForm((prev) => ({ ...prev, permissions: event.target.checked ? [...prev.permissions, child.key] : prev.permissions.filter((permission) => permission !== child.key) }))}
                        />
                        {child.label}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>
      </Modal>
    </>
  );
}
