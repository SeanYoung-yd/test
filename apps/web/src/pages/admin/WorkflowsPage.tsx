import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Pencil, Plus, RefreshCw, Save, Send, ShieldCheck, Workflow } from 'lucide-react';
import { adminApi, metaApi } from '@/api';
import type { WorkflowDefinition } from '@/api/types';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/layout/Page';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Checkbox, Input, Select } from '@/components/ui/FormControls';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { AsyncBoundary, ErrorState, TableSkeleton } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { qk } from '@/lib/queryKeys';

export function WorkflowsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [keyword, setKeyword] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', bizType: 'CONTRACT' });
  const [pending, setPending] = useState(false);

  const query = useQuery({ queryKey: qk.admin('workflows', { keyword }), queryFn: () => adminApi.workflows({ keyword: keyword || undefined, size: 50 }) });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'workflows'] });
  };

  const create = async () => {
    if (form.name.trim().length < 2 || form.code.trim().length < 2) {
      error('请填写流程名称与编码');
      return;
    }
    setPending(true);
    try {
      const workflow = await adminApi.createWorkflow({ ...form, bizType: form.bizType as WorkflowDefinition['bizType'] });
      await refresh();
      setCreateOpen(false);
      success('流程已创建');
      navigate(`/admin/workflows/${workflow.id}/editor`);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '创建失败');
    } finally {
      setPending(false);
    }
  };

  const copy = async (workflow: WorkflowDefinition) => {
    try {
      const copied = await adminApi.copyWorkflow(workflow.id);
      await refresh();
      success('流程已复制为草稿');
      navigate(`/admin/workflows/${copied.id}/editor`);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '复制失败');
    }
  };

  const validate = async (workflow: WorkflowDefinition) => {
    try {
      const result = await adminApi.validateWorkflow(workflow.id);
      if (result.valid) success('流程校验通过');
      else error(`流程校验未通过：${result.errors.join('；')}`);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '校验失败');
    }
  };

  const publish = async (workflow: WorkflowDefinition) => {
    try {
      await adminApi.publishWorkflow(workflow.id);
      await refresh();
      success('流程已发布');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '发布失败');
    }
  };

  const disable = async (workflow: WorkflowDefinition) => {
    try {
      await adminApi.disableWorkflow(workflow.id);
      await refresh();
      success('流程已停用');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '停用失败');
    }
  };

  const BIZ_LABEL: Record<string, string> = { CONTRACT: '合同主流程', REVIEW: '评审', APPROVAL: '审批', SIGN: '签署', ARCHIVE: '归档' };
  const columns: Column<WorkflowDefinition>[] = [
    { key: 'name', header: '流程名称', render: (row) => <div><p className="font-medium text-ink">{row.name}</p><p className="text-xs text-ink-secondary">{row.code}</p></div> },
    { key: 'bizType', header: '业务类型', render: (row) => BIZ_LABEL[row.bizType] ?? row.bizType },
    { key: 'status', header: '状态', render: (row) => <Badge tone={row.status === 'PUBLISHED' ? 'success' : row.status === 'DRAFT' ? 'warning' : 'neutral'}>{row.status === 'PUBLISHED' ? '已发布' : row.status === 'DRAFT' ? '草稿' : '停用'}</Badge> },
    { key: 'version', header: '版本', render: (row) => `v${row.version}` },
    { key: 'stages', header: '阶段/节点', render: (row) => <span className="text-xs text-ink-secondary">{row.stages.length} 阶段 / {row.stages.reduce((sum, stage) => sum + stage.nodes.length, 0)} 节点</span> },
    { key: 'updatedAt', header: '更新时间', render: (row) => <span className="text-xs text-ink-secondary">{formatDateTime(row.updatedAt)}</span> },
  ];

  return (
    <>
      <PageHeader title="流程配置" description="主流程与各阶段规则；基础编辑器非 BPMN 画布，保存/发布校验节点与退回配置" actions={<Button onClick={() => setCreateOpen(true)} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>新建流程</Button>} />
      <Card>
        <div className="flex flex-wrap items-end gap-2 border-b border-line p-3">
          <Input label="搜索" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="流程名称 / 编码" containerClassName="w-full sm:w-64" />
          <Button variant="secondary" onClick={() => setKeyword('')} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>重置</Button>
          <span className="ml-auto text-xs text-ink-secondary">一期主流程保留批量节点占位，不提供批量入口</span>
        </div>
        <div className="p-3 md:p-4">
          <AsyncBoundary loading={query.isLoading} error={query.error} onRetry={() => { void query.refetch(); }} empty={(query.data?.items.length ?? 0) === 0} skeleton={<TableSkeleton rows={6} columns={6} />}>
            <DataTable
              caption="流程列表"
              columns={columns}
              rows={query.data?.items ?? []}
              rowKey={(row) => row.id}
              rowActions={(row) => (
                <>
                  <Link to={`/admin/workflows/${row.id}/editor`}><Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" aria-hidden="true" />}>编辑</Button></Link>
                  <Button size="sm" variant="ghost" onClick={() => { void validate(row); }} icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}>校验</Button>
                  <Button size="sm" variant="ghost" onClick={() => { void copy(row); }} icon={<Copy className="h-4 w-4" aria-hidden="true" />}>复制</Button>
                  {row.status !== 'PUBLISHED' ? <Button size="sm" variant="ghost" onClick={() => { void publish(row); }} icon={<Send className="h-4 w-4" aria-hidden="true" />}>发布</Button> : <Button size="sm" variant="ghost" onClick={() => { void disable(row); }}>停用</Button>}
                </>
              )}
            />
          </AsyncBoundary>
        </div>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="新建流程" footer={<><Button variant="secondary" onClick={() => setCreateOpen(false)}>取消</Button><Button onClick={() => { void create(); }} loading={pending}>创建并编辑</Button></>}>
        <div className="space-y-3">
          <Input label="流程名称" required value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
          <Input label="流程编码" required value={form.code} onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))} />
          <Select label="业务类型" value={form.bizType} onChange={(event) => setForm((prev) => ({ ...prev, bizType: event.target.value }))} options={[{ value: 'CONTRACT', label: '合同主流程' }, { value: 'APPROVAL', label: '审批' }, { value: 'SIGN', label: '签署' }, { value: 'ARCHIVE', label: '归档' }]} />
          <p className="text-xs text-ink-secondary">创建后进入基础编辑器；未发布流程不会参与发起匹配。</p>
        </div>
      </Modal>
    </>
  );
}

export function WorkflowEditorPage() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [pending, setPending] = useState(false);
  const [validation, setValidation] = useState<string[]>([]);
  const [editor, setEditor] = useState<{ stageKey: string; nodeKey: string | null } | null>(null);

  const query = useQuery({ queryKey: ['admin', 'workflow', id], queryFn: () => adminApi.workflow(id), enabled: Boolean(id) });
    const workflow = query.data;

  const updateStage = (stageKey: string, updater: (stage: WorkflowDefinition['stages'][number]) => WorkflowDefinition['stages'][number]) => {
    if (!workflow) return;
    queryClient.setQueryData(['admin', 'workflow', id], { ...workflow, stages: workflow.stages.map((stage) => stage.key === stageKey ? updater(stage) : stage) });
  };

  const addStage = (stageType: WorkflowDefinition['stages'][number]['stageType'], name: string) => {
    if (!workflow) return;
    const stage = { key: `stage-${Date.now()}`, name, stageType, enabled: true, nodes: [] };
    queryClient.setQueryData(['admin', 'workflow', id], { ...workflow, stages: [...workflow.stages, stage] });
  };

  const save = async (publish = false) => {
    if (!workflow) return;
    setPending(true);
    try {
      await adminApi.updateWorkflow(id, { stages: workflow.stages });
      if (publish) {
        const result = await adminApi.validateWorkflow(id);
        if (!result.valid) {
          setValidation(result.errors);
          error('校验未通过，未发布');
          return;
        }
        await adminApi.publishWorkflow(id);
        success('流程已保存并发布');
      } else {
        success('流程已保存');
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'workflow', id] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'workflows'] });
      setValidation([]);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setPending(false);
    }
  };

  const validate = async () => {
    try {
      const result = await adminApi.validateWorkflow(id);
      setValidation(result.errors);
      if (result.valid) success('流程校验通过');
      else error('流程校验未通过，请查看错误列表');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '校验失败');
    }
  };

  if (query.isLoading) return <><PageHeader title="流程编辑器" /><TableSkeleton rows={6} columns={4} /></>;
  if (query.error || !workflow) return <><PageHeader title="流程编辑器" /><ErrorState error={query.error} onRetry={() => { void query.refetch(); }} /></>;

  return (
    <>
      <PageHeader
        title={`流程编辑器 · ${workflow.name}`}
        description={`${workflow.code} · 当前版本 v${workflow.version} · ${workflow.status === 'PUBLISHED' ? '已发布' : workflow.status === 'DRAFT' ? '草稿' : '停用'}`}
        breadcrumb={[{ label: '流程配置', to: '/admin/workflows' }, { label: '编辑器' }]}
        actions={<><Button variant="secondary" onClick={() => { void validate(); }} icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}>校验</Button><Button variant="secondary" onClick={() => { void save(false); }} loading={pending} icon={<Save className="h-4 w-4" aria-hidden="true" />}>保存</Button><Button onClick={() => { void save(true); }} loading={pending} icon={<Send className="h-4 w-4" aria-hidden="true" />}>保存并发布</Button></>}
      />
      <div className="space-y-4">
        {validation.length > 0 ? <div className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-sm text-danger" role="alert"><p className="font-medium">校验未通过</p><ul className="mt-1 list-inside list-disc">{validation.map((item) => <li key={item}>{item}</li>)}</ul></div> : null}
        <div className="flex flex-wrap gap-2">
          {(['REVIEW', 'APPROVAL', 'SIGN', 'ARCHIVE', 'PERFORMANCE'] as const).map((stageType) => (
            <Button key={stageType} size="sm" variant="secondary" onClick={() => addStage(stageType, { REVIEW: '合同评审', APPROVAL: '合同审批', SIGN: '签署', ARCHIVE: '归档', PERFORMANCE: '履约' }[stageType])} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>{({ REVIEW: '评审', APPROVAL: '审批', SIGN: '签署', ARCHIVE: '归档', PERFORMANCE: '履约' } as Record<string, string>)[stageType]}阶段</Button>
          ))}
        </div>
        {workflow.stages.map((stage) => (
          <Card key={stage.key} className="card-pad">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Workflow className="h-4 w-4 text-brand-700" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-ink">{stage.name}</h2>
                <Badge tone="neutral">{stage.stageType}</Badge>
              </div>
              <label className="flex items-center gap-2 text-xs text-ink-secondary">
                <input type="checkbox" checked={stage.enabled} onChange={(event) => updateStage(stage.key, (item) => ({ ...item, enabled: event.target.checked }))} />启用阶段
              </label>
            </div>
            <div className="mt-3 space-y-2">
              {stage.nodes.length === 0 ? <p className="rounded border border-dashed border-line-strong px-3 py-4 text-center text-sm text-ink-secondary">暂无节点，请添加</p> : null}
              {stage.nodes.map((node, index) => (
                <div key={node.key} className="flex flex-wrap items-center gap-2 rounded-control border border-line px-3 py-2">
                  <span className="text-xs text-ink-secondary">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{node.name}</p>
                    <p className="text-xs text-ink-secondary">{node.assigneeStrategy} · {node.multiMode === 'ALL' ? '会签' : '或签'} · 退回 {node.returnMode} · 撤回 {node.withdrawMode}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setEditor({ stageKey: stage.key, nodeKey: node.key })}>编辑</Button>
                  <Button size="sm" variant="ghost" onClick={() => updateStage(stage.key, (item) => ({ ...item, nodes: item.nodes.filter((n) => n.key !== node.key).map((n, order) => ({ ...n, order: order + 1 })) }))}>删除</Button>
                </div>
              ))}
              <Button size="sm" variant="secondary" onClick={() => setEditor({ stageKey: stage.key, nodeKey: null })} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>添加节点</Button>
            </div>
          </Card>
        ))}
      </div>

      {editor ? (
        <NodeEditor
          workflow={workflow}
          stageKey={editor.stageKey}
          nodeKey={editor.nodeKey}
          onClose={() => setEditor(null)}
          onSave={(node) => {
            updateStage(editor.stageKey, (stage) => ({
              ...stage,
              nodes: editor.nodeKey
                ? stage.nodes.map((item) => item.key === editor.nodeKey ? node : item)
                : [...stage.nodes, node],
            }));
            setEditor(null);
          }}
        />
      ) : null}
    </>
  );
}

function NodeEditor({ workflow, stageKey, nodeKey, onClose, onSave }: { workflow: WorkflowDefinition; stageKey: string; nodeKey: string | null; onClose: () => void; onSave: (node: WorkflowDefinition['stages'][number]['nodes'][number]) => void }) {
  const stage = workflow.stages.find((item) => item.key === stageKey);
  const existing = stage?.nodes.find((item) => item.key === nodeKey);
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    type: existing?.type ?? 'USER_TASK',
    assigneeStrategy: existing?.assigneeStrategy ?? 'FIXED_USER',
    assigneeIds: existing?.assigneeIds ?? [],
    multiMode: existing?.multiMode ?? 'ALL',
    returnMode: existing?.returnMode ?? 'DISABLED',
    returnTargetKeys: existing?.returnTargetKeys ?? [],
    withdrawMode: existing?.withdrawMode ?? 'ALLOWED',
  });
  
  return (
    <Modal open onClose={onClose} title={nodeKey ? '编辑节点' : '添加节点'} footer={<><Button variant="secondary" onClick={onClose}>取消</Button><Button onClick={() => {
      if (form.name.trim().length < 1) return;
      onSave({ key: existing?.key ?? `node-${Date.now()}`, name: form.name, order: existing?.order ?? (stage?.nodes.length ?? 0) + 1, type: form.type as 'USER_TASK' | 'END', assigneeStrategy: form.assigneeStrategy as WorkflowDefinition['stages'][number]['nodes'][number]['assigneeStrategy'], assigneeIds: form.assigneeIds, multiMode: form.multiMode as 'ALL' | 'ANY', returnMode: form.returnMode as 'DISABLED' | 'PREV_ONLY' | 'SELECTABLE' | 'FIXED', returnTargetKeys: form.returnTargetKeys, withdrawMode: form.withdrawMode as 'ALLOWED' | 'DISABLED' | 'FIRST_NODE_ONLY' });
    }}>保存节点</Button></>}>
      <div className="space-y-3">
        <Input label="节点名称" required value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
        <Select label="处理人策略" value={form.assigneeStrategy} onChange={(event) => setForm((prev) => ({ ...prev, assigneeStrategy: event.target.value as typeof prev.assigneeStrategy }))} options={[{ value: 'FIXED_USER', label: '固定人员' }, { value: 'ROLE', label: '按角色' }, { value: 'ORG_LEADER', label: '组织负责人' }, { value: 'CONTRACT_HANDLER', label: '合同经办人' }]} />
        <fieldset>
          <legend className="field-label">处理人（固定人员时必选）</legend>
          <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-2">
            {(usersQuery.data ?? []).map((user) => (
              <Checkbox key={user.id} label={user.name} checked={form.assigneeIds.includes(user.id)} onChange={(event) => setForm((prev) => ({ ...prev, assigneeIds: event.target.checked ? [...prev.assigneeIds, user.id] : prev.assigneeIds.filter((id) => id !== user.id) }))} />
            ))}
          </div>
        </fieldset>
        <Select label="会签 / 或签" value={form.multiMode} onChange={(event) => setForm((prev) => ({ ...prev, multiMode: event.target.value as 'ALL' | 'ANY' }))} options={[{ value: 'ALL', label: '会签（全部通过）' }, { value: 'ANY', label: '或签（一人通过）' }]} />
        <Select label="退回策略" value={form.returnMode} onChange={(event) => setForm((prev) => ({ ...prev, returnMode: event.target.value as typeof prev.returnMode }))} options={[{ value: 'DISABLED', label: '禁止退回' }, { value: 'PREV_ONLY', label: '仅前序节点' }, { value: 'SELECTABLE', label: '可选择节点' }, { value: 'FIXED', label: '固定目标' }]} />
        <Select label="撤回策略" value={form.withdrawMode} onChange={(event) => setForm((prev) => ({ ...prev, withdrawMode: event.target.value as typeof prev.withdrawMode }))} options={[{ value: 'ALLOWED', label: '允许' }, { value: 'FIRST_NODE_ONLY', label: '仅首节点' }, { value: 'DISABLED', label: '禁止' }]} />
        <fieldset>
          <legend className="field-label">可选退回节点</legend>
          <div className="space-y-1">
            {(stage?.nodes ?? []).filter((node) => node.key !== nodeKey).map((node) => (
              <Checkbox key={node.key} label={node.name} checked={form.returnTargetKeys.includes(node.key)} onChange={(event) => setForm((prev) => ({ ...prev, returnTargetKeys: event.target.checked ? [...prev.returnTargetKeys, node.key] : prev.returnTargetKeys.filter((key) => key !== node.key) }))} />
            ))}
          </div>
        </fieldset>
      </div>
    </Modal>
  );
}
