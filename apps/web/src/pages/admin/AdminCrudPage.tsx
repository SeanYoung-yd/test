import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import type { Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { adminApi } from '@/api';
import type { AdminMember, AdminOrg, AdminRole, ContractType, Counterparty, FieldDefRecord, PerformanceType } from '@/api/types';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/layout/Page';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Switch, Textarea, Checkbox } from '@/components/ui/FormControls';
import { DataTable, Pagination } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { AsyncBoundary, TableSkeleton } from '@/components/feedback/States';
import { qk } from '@/lib/queryKeys';

export type AdminResource = 'members' | 'orgs' | 'counterparties' | 'contract-types' | 'performance-types' | 'fields';
type Row = Record<string, unknown>;

export interface AdminFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'select' | 'switch' | 'multiselect';
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  hint?: string;
  disabled?: boolean;
}

interface FieldModalProps {
  open: boolean;
  title: string;
  fields: AdminFieldConfig[];
  initial: Record<string, string | boolean | string[]>;
  pending: boolean;
  onClose: () => void;
  onSubmit: (values: Record<string, unknown>) => void;
}

function AdminFieldModal({ open, title, fields, initial, pending, onClose, onSubmit }: FieldModalProps) {
  const schema = useMemo(() => {
    const shape: Record<string, z.ZodTypeAny> = {};
    fields.forEach((field) => {
      if (field.type === 'switch') shape[field.key] = z.boolean();
      else if (field.type === 'multiselect') shape[field.key] = z.array(z.string());
      else if (field.required) shape[field.key] = z.string().min(1, `请填写${field.label}`);
      else shape[field.key] = z.string().optional();
    });
    return z.object(shape);
  }, [fields]);

  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema) as Resolver<Record<string, unknown>>,
    defaultValues: initial,
    mode: 'onBlur',
  });

  useEffect(() => {
    if (open) reset(initial);
  }, [open, initial, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={<><Button variant="secondary" onClick={onClose} disabled={pending}>取消</Button><Button onClick={() => { void handleSubmit(onSubmit)(); }} loading={pending}>保存</Button></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 md:grid-cols-2" noValidate>
        {fields.map((field) => {
          if (field.type === 'switch') {
            return (
              <div key={field.key} className="rounded-control border border-line px-3 py-2.5">
                <Controller control={control} name={field.key} render={({ field: controlled }) => (
                  <Switch label={field.label} checked={Boolean(controlled.value)} onChange={controlled.onChange} disabled={field.disabled} />
                )} />
              </div>
            );
          }
          if (field.type === 'multiselect') {
            return (
              <fieldset key={field.key} className="rounded-control border border-line px-3 py-2">
                <legend className="px-1 text-xs text-ink-secondary">{field.label}</legend>
                <Controller control={control} name={field.key} render={({ field: controlled }) => (
                  <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-2">
                    {(field.options ?? []).map((option) => {
                      const values = Array.isArray(controlled.value) ? controlled.value as string[] : [];
                      return (
                        <Checkbox
                          key={option.value}
                          label={option.label}
                          checked={values.includes(option.value)}
                          onChange={(event) => controlled.onChange(event.target.checked ? [...values, option.value] : values.filter((item) => item !== option.value))}
                        />
                      );
                    })}
                  </div>
                )} />
              </fieldset>
            );
          }
          const message = (errors as Record<string, { message?: string } | undefined>)[field.key]?.message;
          const common = { label: field.label, required: field.required, error: message, hint: field.hint, disabled: field.disabled };
          if (field.type === 'select') return <Select key={field.key} {...common} options={field.options ?? []} placeholder="请选择" {...register(field.key)} />;
          if (field.type === 'textarea') return <Textarea key={field.key} {...common} rows={3} containerClassName="md:col-span-2" {...register(field.key)} />;
          return <Input key={field.key} {...common} type={field.type === 'number' ? 'number' : 'text'} {...register(field.key)} />;
        })}
      </form>
    </Modal>
  );
}

const RESOURCE_CONFIG: Record<AdminResource, { title: string; description: string; fields: AdminFieldConfig[]; columns: Array<{ key: string; label: string; align?: 'left' | 'right' | 'center'; render: (row: Row) => ReactNode }> }> = {
  members: {
    title: '成员管理',
    description: '维护成员、组织归属、角色与状态；停用前需处理未完成待办',
    fields: [
      { key: 'name', label: '姓名', type: 'text', required: true },
      { key: 'username', label: '登录名', type: 'text', required: true },
      { key: 'email', label: '邮箱', type: 'text' },
      { key: 'phone', label: '手机号', type: 'text' },
      { key: 'orgIds', label: '组织归属', type: 'multiselect' },
      { key: 'primaryOrgId', label: '主组织', type: 'select', hint: '必须从组织归属中选择一项' },
      { key: 'roleNames', label: '角色', type: 'multiselect' },
      { key: 'status', label: '状态', type: 'select', options: [{ value: 'ACTIVE', label: '启用' }, { value: 'DISABLED', label: '停用' }] },
    ],
    columns: [
      { key: 'name', label: '姓名', render: (row) => <span className="font-medium text-ink">{String(row.name)}</span> },
      { key: 'username', label: '登录名', render: (row) => <span className="font-mono text-xs">{String(row.username)}</span> },
      { key: 'email', label: '邮箱 / 手机', render: (row) => <div><p className="text-xs">{String(row.email ?? '')}</p><p className="text-xs text-ink-secondary">{String(row.phone ?? '')}</p></div> },
      { key: 'orgs', label: '组织', render: (row) => <span className="text-xs text-ink-secondary">{Array.isArray(row.orgNames) ? (row.orgNames as string[]).join('、') : Array.isArray(row.orgIds) ? (row.orgIds as string[]).join('、') : '—'}</span> },
      { key: 'roles', label: '角色', render: (row) => <span className="text-xs">{Array.isArray(row.roleNames) ? (row.roleNames as string[]).join('、') : '—'}</span> },
      { key: 'status', label: '状态', render: (row) => <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status === 'ACTIVE' ? '启用' : '停用'}</Badge> },
      { key: 'pendingTodoCount', label: '未完成待办', align: 'right', render: (row) => String(row.pendingTodoCount ?? 0) },
    ],
  },
  orgs: {
    title: '组织管理',
    description: '组织树、父子层级与启停；有子组织/成员的组织不可删除',
    fields: [
      { key: 'name', label: '组织名称', type: 'text', required: true },
      { key: 'code', label: '组织编码', type: 'text', required: true },
      { key: 'parentId', label: '父级组织', type: 'select' },
      { key: 'status', label: '状态', type: 'select', options: [{ value: 'ACTIVE', label: '启用' }, { value: 'DISABLED', label: '停用' }] },
    ],
    columns: [
      { key: 'name', label: '组织名称', render: (row) => <span className="font-medium text-ink">{String(row.name)}</span> },
      { key: 'code', label: '编码', render: (row) => <span className="font-mono text-xs">{String(row.code)}</span> },
      { key: 'parentId', label: '父级', render: (row) => <span className="text-xs text-ink-secondary">{row.parentId ? String(row.parentId) : '—'}</span> },
      { key: 'memberCount', label: '成员数', align: 'right', render: (row) => String(row.memberCount ?? 0) },
      { key: 'childCount', label: '子组织', align: 'right', render: (row) => String(row.childCount ?? 0) },
      { key: 'status', label: '状态', render: (row) => <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status === 'ACTIVE' ? '启用' : '停用'}</Badge> },
    ],
  },
  counterparties: {
    title: '相对方管理',
    description: '内部/外部相对方、资质与风险标记；一键填入仅补空字段',
    fields: [
      { key: 'name', label: '名称', type: 'text', required: true },
      { key: 'type', label: '类型', type: 'select', options: [{ value: 'EXTERNAL', label: '外部' }, { value: 'INTERNAL', label: '内部' }] },
      { key: 'creditCode', label: '统一社会信用代码', type: 'text' },
      { key: 'contact', label: '联系人', type: 'text' },
      { key: 'phone', label: '联系电话', type: 'text' },
      { key: 'email', label: '邮箱', type: 'text' },
      { key: 'riskLevel', label: '风险等级', type: 'select', options: [{ value: 'LOW', label: '低' }, { value: 'MEDIUM', label: '中' }, { value: 'HIGH', label: '高' }] },
      { key: 'riskNote', label: '风险说明', type: 'textarea' },
    ],
    columns: [
      { key: 'name', label: '名称', render: (row) => <span className="font-medium text-ink">{String(row.name)}</span> },
      { key: 'type', label: '类型', render: (row) => <Badge tone={row.type === 'INTERNAL' ? 'info' : 'neutral'}>{row.type === 'INTERNAL' ? '内部' : '外部'}</Badge> },
      { key: 'contact', label: '联系人', render: (row) => `${String(row.contact ?? '—')} ${String(row.phone ?? '')}` },
      { key: 'creditCode', label: '统一社会信用代码', render: (row) => <span className="font-mono text-xs">{String(row.creditCode ?? '—')}</span> },
      { key: 'riskLevel', label: '风险', render: (row) => <Badge tone={row.riskLevel === 'HIGH' ? 'danger' : row.riskLevel === 'MEDIUM' ? 'warning' : 'success'}>{row.riskLevel === 'HIGH' ? '高' : row.riskLevel === 'MEDIUM' ? '中' : '低'}</Badge> },
    ],
  },
  'contract-types': {
    title: '合同类型',
    description: '类型树、启停与审查清单；批量创建为二期占位',
    fields: [
      { key: 'name', label: '类型名称', type: 'text', required: true },
      { key: 'code', label: '类型编码', type: 'text', required: true },
      { key: 'parentId', label: '父级类型', type: 'select' },
      { key: 'reviewChecklist', label: '审查清单', type: 'textarea', hint: '每行一项' },
      { key: 'enabled', label: '启用', type: 'switch' },
    ],
    columns: [
      { key: 'name', label: '类型名称', render: (row) => <span className="font-medium text-ink">{String(row.name)}</span> },
      { key: 'code', label: '编码', render: (row) => <span className="font-mono text-xs">{String(row.code)}</span> },
      { key: 'parentId', label: '父级', render: (row) => <span className="text-xs text-ink-secondary">{row.parentId ? String(row.parentId) : '—'}</span> },
      { key: 'checklist', label: '审查清单', render: (row) => <span className="text-xs text-ink-secondary">{Array.isArray(row.reviewChecklist) ? `${(row.reviewChecklist as string[]).length} 项` : '—'}</span> },
      { key: 'enabled', label: '状态', render: (row) => <Badge tone={row.enabled ? 'success' : 'neutral'}>{row.enabled ? '启用' : '停用'}</Badge> },
    ],
  },
  'performance-types': {
    title: '履约类型',
    description: '可用合同类型、部分完成开关、提醒间隔；付款审批为二期占位',
    fields: [
      { key: 'name', label: '类型名称', type: 'text', required: true },
      { key: 'code', label: '类型编码', type: 'text', required: true },
      { key: 'allowPartial', label: '允许部分完成', type: 'switch' },
      { key: 'reminderIntervalDays', label: '提醒间隔（天）', type: 'number' },
      { key: 'allowedContractTypeIds', label: '可用合同类型', type: 'multiselect' },
      { key: 'paymentApprovalEnabled', label: '付款审批（二期未开放）', type: 'switch', disabled: true },
    ],
    columns: [
      { key: 'name', label: '类型名称', render: (row) => <span className="font-medium text-ink">{String(row.name)}</span> },
      { key: 'code', label: '编码', render: (row) => <span className="font-mono text-xs">{String(row.code)}</span> },
      { key: 'partial', label: '部分完成', render: (row) => <Badge tone={row.allowPartial ? 'success' : 'neutral'}>{row.allowPartial ? '允许' : '禁止'}</Badge> },
      { key: 'reminder', label: '提醒间隔', align: 'right', render: (row) => `${String(row.reminderIntervalDays ?? 3)} 天` },
      { key: 'payment', label: '付款审批', render: () => <Badge tone="warning">二期未开放</Badge> },
    ],
  },
  fields: {
    title: '字段池',
    description: '字段类型、格式、精度与状态；类型创建后不可修改，被引用不可删除',
    fields: [
      { key: 'name', label: '字段名称', type: 'text', required: true },
      { key: 'code', label: '字段编码', type: 'text', required: true },
      { key: 'type', label: '字段类型', type: 'select', options: ['TEXT', 'TEXTAREA', 'NUMBER', 'MONEY', 'PERCENT', 'DATE', 'SELECT', 'MULTI_SELECT', 'FILE', 'USER', 'ORG', 'SWITCH'].map((value) => ({ value, label: value })) },
      { key: 'required', label: '必填', type: 'switch' },
      { key: 'status', label: '状态', type: 'select', options: [{ value: 'ACTIVE', label: '启用' }, { value: 'DISABLED', label: '停用' }] },
    ],
    columns: [
      { key: 'label', label: '字段名称', render: (row) => <span className="font-medium text-ink">{String(row.label)}</span> },
      { key: 'code', label: '编码', render: (row) => <span className="font-mono text-xs">{String(row.code)}</span> },
      { key: 'type', label: '类型', render: (row) => <Badge tone="info">{String(row.type)}</Badge> },
      { key: 'required', label: '必填', render: (row) => (row.required ? '是' : '否') },
      { key: 'status', label: '状态', render: (row) => <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status === 'ACTIVE' ? '启用' : '停用'}</Badge> },
      { key: 'referenced', label: '引用', render: (row) => (row.referenced ? <Badge tone="warning">已引用</Badge> : '—') },
    ],
  },
};

export function AdminCrudPage({ resource }: { resource: AdminResource }) {
  const config = RESOURCE_CONFIG[resource];
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [pending, setPending] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
  const [handoverTarget, setHandoverTarget] = useState<Row | null>(null);
  const [transferToId, setTransferToId] = useState('');
  const [markPending, setMarkPending] = useState(false);
  const [handoverError, setHandoverError] = useState('');

  const orgsQuery = useQuery({ queryKey: ['admin', 'orgs', 'all'], queryFn: () => adminApi.orgs() });
  const rolesQuery = useQuery({ queryKey: ['admin', 'roles', 'all'], queryFn: () => adminApi.roles({ size: 100 }) });
  const typesQuery = useQuery({ queryKey: ['admin', 'contract-types', 'all'], queryFn: () => adminApi.contractTypes() });
  const transferOptionsQuery = useQuery({
    queryKey: ['admin', 'members', 'transfer-options'],
    queryFn: () => adminApi.members({ status: 'ACTIVE', size: 100 }),
    enabled: Boolean(handoverTarget),
  });

  const filters = { keyword: keyword || undefined, page, size };
  const listQuery = useQuery({
    queryKey: qk.admin(resource, filters),
    queryFn: async (): Promise<{ items: Row[]; total: number }> => {
      if (resource === 'orgs') { const list = await adminApi.orgs(); return { items: list as unknown as Row[], total: list.length }; }
      if (resource === 'contract-types') { const list = await adminApi.contractTypes(); return { items: list as unknown as Row[], total: list.length }; }
      if (resource === 'performance-types') { const list = await adminApi.performanceTypes(); return { items: list as unknown as Row[], total: list.length }; }
      if (resource === 'members') { const result = await adminApi.members(filters); return { items: result.items as unknown as Row[], total: result.total }; }
      if (resource === 'counterparties') { const result = await adminApi.counterparties(filters); return { items: result.items as unknown as Row[], total: result.total }; }
      const result = await adminApi.fields(filters);
      return { items: result.items as unknown as Row[], total: result.total };
    },
  });

  const dynamicFields: AdminFieldConfig[] = config.fields.map((field) => {
    if (field.key === 'orgIds') return { ...field, options: (orgsQuery.data ?? []).map((org) => ({ value: org.id, label: org.name })) };
    if (field.key === 'primaryOrgId') return { ...field, options: (orgsQuery.data ?? []).map((org) => ({ value: org.id, label: org.name })) };
    if (field.key === 'roleNames') return { ...field, options: (rolesQuery.data?.items ?? []).map((role: AdminRole) => ({ value: role.name, label: role.name })) };
    if (field.key === 'parentId') return { ...field, options: resource === 'orgs' ? (orgsQuery.data ?? []).map((org) => ({ value: org.id, label: org.name })) : (typesQuery.data ?? []).map((type) => ({ value: type.id, label: type.name })) };
    if (field.key === 'allowedContractTypeIds') return { ...field, options: (typesQuery.data ?? []).map((type) => ({ value: type.id, label: type.name })) };
    return field;
  });

  const initial = useMemo((): Record<string, string | boolean | string[]> => {
    if (!editing) {
      return {
        name: '', username: '', email: '', phone: '', orgIds: [], primaryOrgId: '', roleNames: [], status: 'ACTIVE',
        code: '', parentId: '', type: 'EXTERNAL', creditCode: '', contact: '', riskLevel: 'LOW', riskNote: '',
        reviewChecklist: '', enabled: true, allowPartial: true, reminderIntervalDays: '3', allowedContractTypeIds: [], paymentApprovalEnabled: false,
        required: false,
      };
    }
    const result: Record<string, string | boolean | string[]> = {};
    config.fields.forEach((field) => {
      const value = editing[field.key];
      if (field.type === 'switch') result[field.key] = Boolean(value);
      else if (field.type === 'multiselect') result[field.key] = Array.isArray(value) ? value as string[] : [];
      else if (field.key === 'reviewChecklist') result[field.key] = Array.isArray(value) ? (value as string[]).join('\n') : '';
      else if (field.key === 'name' && resource === 'fields') result[field.key] = String(editing.label ?? '');
      else result[field.key] = value === null || value === undefined ? '' : String(value);
    });
    return result;
  }, [editing, config.fields, resource]);

  const openCreate = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (row: Row) => { setEditing(row); setModalOpen(true); };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', resource] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const save = async (values: Record<string, unknown>) => {
    setPending(true);
    try {
      if (resource === 'members') {
        const orgIds = Array.isArray(values.orgIds) ? values.orgIds.map(String) : [];
        const requestedPrimary = values.primaryOrgId ? String(values.primaryOrgId) : (orgIds[0] ?? null);
        if (requestedPrimary && !orgIds.includes(requestedPrimary)) {
          error('主组织必须属于组织归属中的一项');
          return;
        }
        const payload = {
          name: String(values.name ?? ''),
          username: String(values.username ?? ''),
          email: String(values.email ?? ''),
          phone: String(values.phone ?? ''),
          orgIds,
          primaryOrgId: requestedPrimary,
          roleNames: Array.isArray(values.roleNames) ? values.roleNames : [],
        };
        if (!editing) {
          await adminApi.createMember(payload as Partial<AdminMember>);
        } else {
          const wantsDisable = values.status !== 'ACTIVE';
          const saveStatus = values.status === 'ACTIVE' || editing.status === 'ACTIVE' ? 'ACTIVE' : 'DISABLED';
          await adminApi.updateMember(String(editing.id), {
            ...payload,
            status: saveStatus,
          } as Partial<AdminMember>);
          if (wantsDisable && editing.status === 'ACTIVE') {
            const pending = Number(editing.pendingTodoCount ?? 0);
            if (pending > 0) {
              setModalOpen(false);
              setHandoverTarget(editing);
              setTransferToId('');
              setMarkPending(false);
              setHandoverError('');
              success('成员资料已保存；该成员存在未完成待办，请先完成转交');
              await refresh();
              return;
            }
            await adminApi.disableMember(String(editing.id), { markPending: false });
          }
        }
      } else if (resource === 'orgs') {
        const payload = { name: String(values.name ?? ''), code: String(values.code ?? ''), parentId: values.parentId ? String(values.parentId) : null, status: values.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE' };
        if (editing) await adminApi.updateOrg(String(editing.id), payload as Partial<AdminOrg>);
        else await adminApi.createOrg(payload as Partial<AdminOrg>);
      } else if (resource === 'counterparties') {
        const payload = {
          name: String(values.name ?? ''), type: values.type === 'INTERNAL' ? 'INTERNAL' : 'EXTERNAL', creditCode: String(values.creditCode ?? ''),
          contact: String(values.contact ?? ''), phone: String(values.phone ?? ''), email: String(values.email ?? ''),
          riskLevel: values.riskLevel === 'HIGH' ? 'HIGH' : values.riskLevel === 'MEDIUM' ? 'MEDIUM' : 'LOW', riskNote: String(values.riskNote ?? ''),
        };
        if (editing) await adminApi.updateCounterparty(String(editing.id), payload as Partial<Counterparty>);
        else await adminApi.createCounterparty(payload as Partial<Counterparty>);
      } else if (resource === 'contract-types') {
        const payload = {
          name: String(values.name ?? ''), code: String(values.code ?? ''), parentId: values.parentId ? String(values.parentId) : null,
          enabled: Boolean(values.enabled), reviewChecklist: String(values.reviewChecklist ?? '').split('\n').map((line) => line.trim()).filter(Boolean),
        };
        if (editing) await adminApi.updateContractType(String(editing.id), payload as Partial<ContractType>);
        else await adminApi.createContractType(payload as Partial<ContractType>);
      } else if (resource === 'performance-types') {
        const payload = {
          name: String(values.name ?? ''), code: String(values.code ?? ''), allowPartial: Boolean(values.allowPartial),
          reminderIntervalDays: Number(values.reminderIntervalDays ?? 3), allowedContractTypeIds: Array.isArray(values.allowedContractTypeIds) ? values.allowedContractTypeIds : [],
        };
        if (editing) await adminApi.updatePerformanceType(String(editing.id), payload as Partial<PerformanceType>);
        else await adminApi.createPerformanceType(payload as Partial<PerformanceType>);
      } else if (resource === 'fields') {
        const payload = { label: String(values.name ?? ''), name: String(values.name ?? ''), code: String(values.code ?? ''), type: String(values.type ?? 'TEXT'), required: Boolean(values.required), status: values.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE' };
        if (editing) await adminApi.updateField(String(editing.id), payload as Partial<FieldDefRecord>);
        else await adminApi.createField(payload as Partial<FieldDefRecord>);
      }
      await refresh();
      success('保存成功');
      setModalOpen(false);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setPending(true);
    try {
      if (resource === 'orgs') await adminApi.deleteOrg(String(deleteTarget.id));
      else if (resource === 'fields') await adminApi.deleteField(String(deleteTarget.id));
      await refresh();
      success('删除成功');
      setDeleteTarget(null);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '删除失败');
    } finally {
      setPending(false);
    }
  };

  const openHandover = (row: Row) => {
    setHandoverTarget(row);
    setTransferToId('');
    setMarkPending(false);
    setHandoverError('');
  };

  const confirmHandover = async () => {
    if (!handoverTarget) return;
    if (!markPending && !transferToId) {
      setHandoverError('请选择转交人，或勾选“标记待转交”');
      return;
    }
    setPending(true);
    try {
      const updated = await adminApi.disableMember(String(handoverTarget.id), {
        transferToUserId: markPending ? undefined : transferToId,
        markPending,
      });
      await refresh();
      success(markPending ? `成员已停用，${updated.pendingTodoCount} 条待办已标记待转交` : '成员已停用，未完成待办已转交');
      setHandoverTarget(null);
    } catch (cause) {
      setHandoverError(cause instanceof Error ? cause.message : '停用失败');
    } finally {
      setPending(false);
    }
  };

  const toggle = async (row: Row) => {
    try {
      if (resource === 'contract-types') {
        await adminApi.setContractTypeEnabled(String(row.id), !row.enabled);
        success('合同类型状态已更新');
      } else if (resource === 'members') {
        if (row.status === 'ACTIVE') {
          if (Number(row.pendingTodoCount ?? 0) > 0) {
            openHandover(row);
            return;
          }
          await adminApi.disableMember(String(row.id), { markPending: false });
          success('成员已停用');
        } else {
          await adminApi.updateMember(String(row.id), { status: 'ACTIVE' });
          success('成员已启用');
        }
      }
      await refresh();
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '操作失败');
    }
  };

  const sync = async (row: Row) => {
    try {
      const result = await adminApi.syncCounterparty(String(row.id));
      success(`已从 ${result.source} 补全空字段（演示）`);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '一键填入失败');
    }
  };

  const columns: Column<Row>[] = config.columns.map((column) => ({ key: column.key, header: column.label, align: column.align ?? (column.key.includes('Count') ? 'right' : undefined), render: column.render }));
  const rows = useMemo(() => {
    const items = listQuery.data?.items ?? [];
    if (resource !== 'members') return items;
    const names = new Map((orgsQuery.data ?? []).map((org) => [org.id, org.name]));
    return items.map((row) => ({
      ...row,
      orgNames: Array.isArray(row.orgIds) ? (row.orgIds as string[]).map((id) => names.get(id) ?? id) : [],
    }));
  }, [resource, listQuery.data, orgsQuery.data]);

  return (
    <>
      <PageHeader title={config.title} description={config.description} actions={<Button onClick={openCreate} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>新建</Button>} />
      <Card>
        <div className="flex flex-wrap items-end gap-2 border-b border-line p-3">
          <Input label="搜索" value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="名称 / 编码 / 登录名" containerClassName="w-full sm:w-64" />
          <Button variant="secondary" onClick={() => setKeyword('')} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>重置</Button>
          <span className="ml-auto text-xs text-ink-secondary">共 {listQuery.data?.total ?? 0} 条 · 保存后立即生效（mock）</span>
        </div>
        <div className="p-3 md:p-4">
          <AsyncBoundary loading={listQuery.isLoading} error={listQuery.error} onRetry={() => { void listQuery.refetch(); }} empty={rows.length === 0} skeleton={<TableSkeleton rows={6} columns={6} />}>
            <DataTable
              caption={`${config.title}列表`}
              columns={columns}
              rows={rows}
              rowKey={(row) => String(row.id)}
              rowActions={(row) => (
                <>
                  <Button size="sm" variant="ghost" onClick={() => openEdit(row)} icon={<Pencil className="h-4 w-4" aria-hidden="true" />}>编辑</Button>
                  {resource === 'members' ? <Button size="sm" variant="ghost" onClick={() => { void toggle(row); }}>{row.status === 'ACTIVE' ? '停用' : '启用'}</Button> : null}
                  {resource === 'contract-types' ? <Button size="sm" variant="ghost" onClick={() => { void toggle(row); }}>{row.enabled ? '停用' : '启用'}</Button> : null}
                  {resource === 'counterparties' ? <Button size="sm" variant="ghost" onClick={() => { void sync(row); }}>一键填入</Button> : null}
                  {resource === 'orgs' || resource === 'fields' ? <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)} icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}>删除</Button> : null}
                </>
              )}
            />
            {(listQuery.data?.total ?? 0) > size ? <Pagination page={page} size={size} total={listQuery.data?.total ?? 0} onPageChange={setPage} onSizeChange={(next) => { setSize(next); setPage(1); }} /> : null}
          </AsyncBoundary>
        </div>
      </Card>

      <AdminFieldModal open={modalOpen} title={editing ? `编辑${config.title}` : `新建${config.title}`} fields={dynamicFields} initial={initial} pending={pending} onClose={() => setModalOpen(false)} onSubmit={(values) => { void save(values); }} />

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title={`删除${config.title}`} description={resource === 'orgs' ? '有子组织或成员的组织不可删除，请改为停用。' : '字段被表单引用时不可删除。'} confirmLabel="删除" onConfirm={() => { void remove(); }} />

      <Modal
        open={Boolean(handoverTarget)}
        onClose={() => setHandoverTarget(null)}
        title="停用成员前处理未完成待办"
        description="停用/离职不能静默留下无人处理的评审、审批、签署、归档或履约任务。"
        footer={<><Button variant="secondary" onClick={() => setHandoverTarget(null)} disabled={pending}>取消</Button><Button onClick={() => { void confirmHandover(); }} loading={pending}>确认停用</Button></>}
      >
        <div className="space-y-3 text-sm">
          <div className="rounded-control border border-warning bg-warning-bg px-3 py-2 text-warning">
            成员「{String(handoverTarget?.name ?? '')}」有 {String(handoverTarget?.pendingTodoCount ?? 0)} 条未完成待办。
          </div>
          <Select
            label="转交人"
            value={transferToId}
            onChange={(event) => { setTransferToId(event.target.value); setMarkPending(false); setHandoverError(''); }}
            options={(transferOptionsQuery.data?.items ?? []).filter((member) => member.id !== handoverTarget?.id).map((member) => ({ value: member.id, label: `${member.name}${member.primaryOrgId ? ` · ${member.primaryOrgId}` : ''}` }))}
            placeholder="请选择转交人"
            disabled={markPending}
          />
          <Checkbox
            label="标记待转交（暂时不指定转交人，待管理员后续处理）"
            checked={markPending}
            onChange={(event) => { setMarkPending(event.target.checked); setTransferToId(''); setHandoverError(''); }}
          />
          {handoverError ? <p className="field-error" role="alert">{handoverError}</p> : null}
          <p className="text-xs text-ink-secondary">转交后原成员待办清零，接收入收到待办消息；选择“标记待转交”时保留待办数量并记录状态，不会静默推进流程节点。</p>
        </div>
      </Modal>
    </>
  );
}

// 保持类型引用，避免配置文件被误删
export type AdminEntityRefs = AdminMember | AdminOrg | AdminRole | Counterparty | ContractType | PerformanceType | FieldDefRecord | null;
