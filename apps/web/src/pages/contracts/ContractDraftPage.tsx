import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import type { Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, Eye, FileText, ListPlus, Pencil, Plus, Save, Send, Trash2, Wand2 } from 'lucide-react';
import Decimal from 'decimal.js';
import { ApiError, approvalsApi, contractsApi, libraryApi, metaApi, reviewsApi } from '@/api';
import type { FileRef, FormValue, PerformancePlanDraft, UserRef } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { Button } from '@/components/ui/Button';
import { Input, Select, Switch, Textarea, AmountInput, Checkbox } from '@/components/ui/FormControls';
import { FileUploader } from '@/components/ui/FileUploader';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/Badge';
import { DetailSkeleton, EmptyState, ErrorState } from '@/components/feedback/States';
import { Card, SectionCard } from '@/components/ui/Card';
import { DEFAULT_FORM_SCHEMA, DEFAULT_FORM_VALUES, contractSchema } from '@/domain/contractForm';
import { composeContractBody } from '@/domain/contractBody';
import { cn } from '@/lib/utils';
import type { ContractFormValues } from '@/domain/contractForm';
import { calcAmounts, formatMoney, sumMoney, toRatioPercent } from '@/domain/money';
import { describeErrorText } from '@/domain/apiError';
import { qk } from '@/lib/queryKeys';

interface PlanModalState {
  index: number | null;
  open: boolean;
  draft: PerformancePlanDraft;
  errors: Record<string, string>;
}

const EMPTY_PLAN: PerformancePlanDraft = {
  name: '',
  amount: '',
  taxRate: '0.0600',
  ratio: '',
  dueDate: '2026-12-31',
  ownerId: 'u-wu',
  allowPartial: true,
};

export function ContractDraftPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error } = useToast();

  const contractQuery = useQuery({ queryKey: qk.contract(id ?? 'new'), queryFn: () => contractsApi.detail(id as string), enabled: isEdit });
  const typesQuery = useQuery({ queryKey: ['meta', 'contract-types'], queryFn: () => metaApi.contractTypes(), staleTime: 60000 });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });
  const templatesQuery = useQuery({ queryKey: ['library', 'template', 'draft-picker'], queryFn: () => libraryApi.list('template', { status: 'ENABLED', size: 50 }), staleTime: 30000 });

  const [typeId, setTypeId] = useState('');
  const [orgId, setOrgId] = useState<string>(me?.primaryOrgId ?? me?.orgs[0]?.id ?? '');
  const [mainFileSource, setMainFileSource] = useState<'TEMPLATE' | 'UPLOAD'>('TEMPLATE');
  const [templateId, setTemplateId] = useState('');
  const [mainFile, setMainFile] = useState<FileRef | null>(null);
  const [attachments, setAttachments] = useState<FileRef[]>([]);
  const [plans, setPlans] = useState<PerformancePlanDraft[]>([]);
  const [viewMode, setViewMode] = useState<'editor' | 'form'>('editor');
  const [bodyDraft, setBodyDraft] = useState(() => composeContractBody({ formData: DEFAULT_FORM_VALUES as unknown as Record<string, unknown> }));
  const [bodyDirty, setBodyDirty] = useState(false);
  const [localDirty, setLocalDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewerIds, setReviewerIds] = useState<string[]>(['u-lin']);
  const [reviewError, setReviewError] = useState('');
  const [planModal, setPlanModal] = useState<PlanModalState>({ index: null, open: false, draft: EMPTY_PLAN, errors: {} });
  const [deletePlanIndex, setDeletePlanIndex] = useState<number | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictValues, setConflictValues] = useState<ContractFormValues | null>(null);
  const [conflictMessage, setConflictMessage] = useState('');
  const [conflictPending, setConflictPending] = useState(false);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvalError, setApprovalError] = useState('');
  const justSavedRef = useRef(false);

  const approvalMatchQuery = useQuery({
    queryKey: ['contract', id ?? 'new', 'workflow-match', 'APPROVAL'],
    queryFn: () => contractsApi.workflowMatch(id as string, 'APPROVAL'),
    enabled: approvalOpen && isEdit,
    retry: false,
  });

  const reviewMatchQuery = useQuery({
    queryKey: ['contract', id ?? 'new', 'workflow-match', 'REVIEW'],
    queryFn: () => contractsApi.workflowMatch(id as string, 'REVIEW'),
    enabled: reviewOpen && isEdit,
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    getValues,
    formState: { errors, isDirty },
  } = useForm<ContractFormValues>({
    resolver: zodResolver(contractSchema),
    defaultValues: DEFAULT_FORM_VALUES as unknown as ContractFormValues,
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const contract = contractQuery.data;
  const reviewMatchBlocked = reviewMatchQuery.isLoading || Boolean(reviewMatchQuery.error) || (reviewMatchQuery.data ? !reviewMatchQuery.data.allowed : false);
  const readonly = isEdit && Boolean(contract) && (contract?.status !== 'DRAFT' || contract?.createdBy.id !== me?.userId);
  const formSchema = contract?.formSchema ?? DEFAULT_FORM_SCHEMA;
  const amount = watch('amount');
  const taxRate = watch('taxRate');
  const selectedTypeName = typesQuery.data?.find((type) => type.id === typeId)?.name;

  useEffect(() => {
    if (!typesQuery.data || typesQuery.data.length === 0) return;
    if (!typeId) setTypeId(typesQuery.data[0].id);
  }, [typesQuery.data, typeId]);

  useEffect(() => {
    if (!contract) return;
    setTypeId(contract.typeId);
    setOrgId(contract.orgId);
    setMainFile(contract.mainFile);
    setAttachments(contract.attachments);
    setPlans(contract.plans);
    setMainFileSource(contract.mainFile ? 'UPLOAD' : 'TEMPLATE');
    reset(contract.formData as unknown as ContractFormValues);
    setBodyDraft(contract.body ?? composeContractBody({
      formData: contract.formData as unknown as Record<string, unknown>,
      typeName: contract.typeName,
      orgName: contract.orgName,
      mainFileName: contract.mainFile?.name,
      plans: contract.plans,
    }));
    setBodyDirty(false);
  }, [contract, reset]);

  useEffect(() => {
    if (!localDirty) return undefined;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [localDirty]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => !justSavedRef.current && (isDirty || localDirty) && currentLocation.pathname !== nextLocation.pathname);

  const orgs = me?.orgs ?? [];
  const selectedOrg = orgs.find((org) => org.id === orgId);
  const authorizedTemplates = (templatesQuery.data?.items ?? []).filter((template) => {
    if (!template.authorizedOrgIds || template.authorizedOrgIds.length === 0) return true;
    return !orgId || template.authorizedOrgIds.includes(orgId);
  });
  const selectedTemplate = authorizedTemplates.find((template) => template.id === templateId);

  const ratioSum = useMemo(() => plans.reduce((sum, plan) => sum.plus(new Decimal(plan.ratio || 0)), new Decimal(0)), [plans]);
  const totalAmount = useMemo(() => sumMoney(plans.map((plan) => plan.amount)), [plans]);
  const planAmounts = calcAmounts(amount || '0', taxRate || '0');

  const markDirty = () => { justSavedRef.current = false; setLocalDirty(true); };

  const changeOrg = (nextOrgId: string) => {
    setOrgId(nextOrgId);
    markDirty();
    if (selectedTemplate && selectedTemplate.authorizedOrgIds && !selectedTemplate.authorizedOrgIds.includes(nextOrgId)) {
      setTemplateId('');
      setMainFile(null);
      success('该模板在当前组织未授权，已清除主合同');
    }
  };

  const buildBody = (options?: { templateName?: string; templateBody?: string; mainFileName?: string; orgName?: string; typeName?: string }) => composeContractBody({
    formData: getValues() as unknown as Record<string, unknown>,
    typeName: options?.typeName ?? selectedTypeName,
    orgName: options?.orgName ?? selectedOrg?.name,
    templateName: options?.templateName,
    templateBody: options?.templateBody,
    mainFileName: options?.mainFileName ?? mainFile?.name,
    plans,
  });

  const chooseTemplate = (nextId: string) => {
    setTemplateId(nextId);
    const template = authorizedTemplates.find((item) => item.id === nextId);
    setMainFile(template?.mainFile ?? null);
    if (!bodyDirty) {
      setBodyDraft(buildBody({ templateName: template?.name, templateBody: template?.body, mainFileName: template?.mainFile?.name }));
    }
    markDirty();
  };

  const changeSource = (source: 'TEMPLATE' | 'UPLOAD') => {
    setMainFileSource(source);
    setMainFile(null);
    setTemplateId('');
    if (!bodyDirty) {
      setBodyDraft(composeContractBody({
        formData: getValues() as unknown as Record<string, unknown>,
        typeName: selectedTypeName,
        orgName: selectedOrg?.name,
        mainFileName: source === 'UPLOAD' ? '待上传主合同' : undefined,
        plans,
      }));
    }
    markDirty();
  };

  const regenerateBody = () => {
    setBodyDraft(buildBody({
      templateName: selectedTemplate?.name,
      templateBody: selectedTemplate?.body,
      mainFileName: mainFile?.name,
    }));
    setBodyDirty(false);
    markDirty();
    success('已按当前表单、模板与履约计划重新生成演示正文');
  };

  const onBodyChange = (value: string) => {
    setBodyDraft(value);
    setBodyDirty(true);
    markDirty();
  };

  const validatePlans = (): boolean => {
    if (ratioSum.gt(1)) {
      error('履约计划比例合计不能超过 100%');
      return false;
    }
    const invalid = plans.find((plan) => !plan.name || !plan.amount || !plan.ratio || !plan.dueDate);
    if (invalid) {
      error('存在不完整的履约计划，请补全后再保存');
      return false;
    }
    return true;
  };

  const persist = async (values: ContractFormValues, options?: { version?: number; silentConflict?: boolean }): Promise<string | null> => {
    if (!typeId) {
      error('请选择合同类型');
      return null;
    }
    if (!orgId) {
      error('请选择组织');
      return null;
    }
    if (!validatePlans()) return null;
    setSaving(true);
    try {
      const formData = values as unknown as Record<string, FormValue>;
      if (isEdit && contract) {
        const updated = await contractsApi.update(contract.id, {
          typeId,
          orgId,
          formData,
          mainFile: mainFile ?? undefined,
          attachments,
          plans,
          body: bodyDraft,
          version: options?.version ?? contract.lockVersion,
        });
        queryClient.setQueryData(qk.contract(contract.id), updated);
        await queryClient.invalidateQueries({ queryKey: ['contracts'] });
        await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        await queryClient.invalidateQueries({ queryKey: ['contract', contract.id, 'workflow-match'] });
        justSavedRef.current = true;
        setLocalDirty(false);
        reset(values);
        if (!options?.silentConflict) success('草稿保存成功');
        return updated.id;
      }
      const created = await contractsApi.create({
        typeId,
        orgId,
        mainFileSource,
        templateId: templateId || undefined,
        mainFile,
        attachments,
        formData,
        plans,
        body: bodyDraft,
      });
      await queryClient.invalidateQueries({ queryKey: ['contracts'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['contract', created.id, 'workflow-match'] });
      justSavedRef.current = true;
      setLocalDirty(false);
      success('合同草稿已创建');
      return created.id;
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 'ERR-4093' && !options?.silentConflict) {
        setConflictValues(values);
        setConflictMessage(cause.message);
        setConflictOpen(true);
        return null;
      }
      error(cause instanceof Error ? cause.message : '保存失败，请重试');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const reloadAfterConflict = async () => {
    if (!contract) return;
    setConflictPending(true);
    try {
      const latest = await contractsApi.detail(contract.id);
      queryClient.setQueryData(qk.contract(contract.id), latest);
      setTypeId(latest.typeId);
      setOrgId(latest.orgId);
      setMainFile(latest.mainFile);
      setAttachments(latest.attachments);
      setPlans(latest.plans);
      setBodyDraft(latest.body ?? composeContractBody({
        formData: latest.formData as unknown as Record<string, unknown>,
        typeName: latest.typeName,
        orgName: latest.orgName,
        mainFileName: latest.mainFile?.name,
        plans: latest.plans,
      }));
      setBodyDirty(false);
      reset(latest.formData as unknown as ContractFormValues);
      justSavedRef.current = true;
      setLocalDirty(false);
      setConflictOpen(false);
      setConflictValues(null);
      void contractQuery.refetch();
      success('已重新加载服务器最新草稿；本地未保存修改已丢弃');
    } catch (cause) {
      setConflictMessage(cause instanceof Error ? cause.message : '重新加载失败，请重试');
    } finally {
      setConflictPending(false);
    }
  };

  const keepMyChanges = async () => {
    if (!contract || !conflictValues) return;
    setConflictPending(true);
    setConflictMessage('');
    try {
      const latest = await contractsApi.detail(contract.id);
      const updated = await contractsApi.update(contract.id, {
        typeId,
        orgId,
        formData: conflictValues as unknown as Record<string, FormValue>,
        mainFile: mainFile ?? undefined,
        attachments,
        plans,
        body: bodyDraft,
        version: latest.lockVersion,
      });
      queryClient.setQueryData(qk.contract(contract.id), updated);
      await queryClient.invalidateQueries({ queryKey: ['contracts'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      justSavedRef.current = true;
      setLocalDirty(false);
      setConflictOpen(false);
      setConflictValues(null);
      reset(conflictValues);
      void contractQuery.refetch();
      success('已保留本地修改，并按最新版本号覆盖保存');
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 'ERR-4093') {
        setConflictMessage('保存期间数据再次被更新，请重新加载或再次选择保留修改。');
      } else {
        setConflictMessage(cause instanceof Error ? cause.message : '保存失败，请重试');
      }
    } finally {
      setConflictPending(false);
    }
  };

  const startDirectApproval = handleSubmit(async (values) => {
    if (!isEdit || !contract) {
      setApprovalError('请先保存草稿，再按配置直接发起审批');
      return;
    }
    if (approvalMatchQuery.data && !approvalMatchQuery.data.allowed) {
      setApprovalError(approvalMatchQuery.data.message ?? '流程匹配失败');
      return;
    }
    const savedId = await persist(values);
    if (!savedId) return;
    try {
      await approvalsApi.start(savedId);
      await queryClient.invalidateQueries({ queryKey: ['contracts'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
      setApprovalOpen(false);
      success('已按流程配置直接发起审批');
      navigate(`/contracts/${savedId}/approval`);
    } catch (cause) {
      setApprovalError(cause instanceof Error ? cause.message : '发起审批失败');
    }
  });

  const onSave = handleSubmit(async (values) => {
    const savedId = await persist(values);
    if (savedId && !isEdit) navigate(`/contracts/${savedId}/draft`, { replace: true });
  });

  const openReview = handleSubmit(async (values) => {
    if (reviewerIds.length === 0) {
      setReviewError('请至少选择一位评审人');
      return;
    }
    const savedId = await persist(values);
    if (!savedId) return;
    try {
      // D-005：发起前按最新保存内容做流程唯一匹配预检；0 条/多条均不得提交。
      const match = await contractsApi.workflowMatch(savedId, 'REVIEW');
      queryClient.setQueryData(['contract', savedId, 'workflow-match', 'REVIEW'], match);
      if (!match.allowed) {
        setReviewError([match.message, ...match.matched.map((item) => `候选流程：${item.name}（${item.code} v${item.version}）`)].filter(Boolean).join('；'));
        return;
      }
      await reviewsApi.start(savedId, reviewerIds);
      setReviewOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['contracts'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
      success('评审已发起，已通知评审人');
      navigate(`/contracts/${savedId}/review`);
    } catch (cause) {
      setReviewError(describeErrorText(cause));
    }
  });

  const savePlan = () => {
    const draft = planModal.draft;
    const errorsMap: Record<string, string> = {};
    if (!draft.name.trim()) errorsMap.name = '请输入计划名称';
    if (!/^\d+(\.\d{1,2})?$/.test(draft.amount) || new Decimal(draft.amount).lte(0)) errorsMap.amount = '请输入大于 0 的金额';
    if (!/^(0|1)(\.\d{1,4})?$/.test(draft.taxRate)) errorsMap.taxRate = '税率格式不正确';
    if (!/^(0(\.\d{1,4})?|1(\.0{1,4})?)$/.test(draft.ratio)) errorsMap.ratio = '比例需在 0–1 之间';
    if (!draft.dueDate) errorsMap.dueDate = '请选择到期日';
    if (Object.keys(errorsMap).length > 0) {
      setPlanModal((prev) => ({ ...prev, errors: errorsMap }));
      return;
    }
    const next = [...plans];
    if (planModal.index === null) next.push(draft);
    else next[planModal.index] = draft;
    setPlans(next);
    setPlanModal({ index: null, open: false, draft: EMPTY_PLAN, errors: {} });
    markDirty();
  };

  const removePlan = (index: number) => {
    setPlans((prev) => prev.filter((_, i) => i !== index));
    setDeletePlanIndex(null);
    markDirty();
  };

  if (isEdit && contractQuery.isLoading && !contract) return <><PageHeader title="合同起草" /><DetailSkeleton /></>;
  if (isEdit && contractQuery.error && !contract) return <><PageHeader title="合同起草" /><ErrorState error={contractQuery.error} onRetry={() => { void contractQuery.refetch(); }} /></>;

  if (!me || orgs.length === 0) {
    return (
      <>
        <PageHeader title={isEdit ? '合同起草' : '新建合同'} breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: '起草' }]} />
        <Card><EmptyState title="当前账号未归属任何组织" description="起草合同前需要由管理员配置组织归属。请联系系统管理员后重试。" icon={<AlertTriangle className="h-6 w-6" />} action={<Link to="/workbench"><Button variant="secondary">返回工作台</Button></Link>} /></Card>
      </>
    );
  }

  const fieldError = (key: string): string | undefined => {
    const record = errors as Record<string, { message?: string } | undefined>;
    return record[key]?.message;
  };

  const renderField = (field: typeof formSchema.sections[number]['fields'][number]) => {
    const common = { label: field.label, required: field.required, hint: field.help, error: fieldError(field.key) };
    if (field.hidden) return null;
    if (field.type === 'MONEY') {
      return (
        <Controller
          key={field.key}
          control={control}
          name={field.key as Path<ContractFormValues>}
          render={({ field: controlled }) => (
            <AmountInput
              {...common}
              suffix="元"
              value={String(controlled.value ?? '')}
              onChange={(value) => { controlled.onChange(value); markDirty(); }}
              onBlur={controlled.onBlur}
              disabled={readonly}
            />
          )}
        />
      );
    }
    if (field.type === 'PERCENT') {
      return (
        <div key={field.key}>
          <Controller
            control={control}
            name={field.key as Path<ContractFormValues>}
            render={({ field: controlled }) => (
              <Input
                {...common}
                inputMode="decimal"
                value={String(controlled.value ?? '')}
                onChange={(event) => { controlled.onChange(event.target.value); markDirty(); }}
                onBlur={controlled.onBlur}
                disabled={readonly}
              />
            )}
          />
          <p className="field-hint">示例：13% 填写 0.1300；当前金额不含税 {formatMoney(planAmounts.netAmount)} 元，税额 {formatMoney(planAmounts.taxAmount)} 元。</p>
        </div>
      );
    }
    if (field.type === 'SWITCH') {
      return (
        <Controller
          key={field.key}
          control={control}
          name={field.key as Path<ContractFormValues>}
          render={({ field: controlled }) => (
            <div key={field.key} className="rounded-control border border-line px-3 py-2.5">
              <Switch label={field.label} checked={Boolean(controlled.value)} onChange={(next) => { controlled.onChange(next); markDirty(); }} disabled={readonly} />
            </div>
          )}
        />
      );
    }
    if (field.type === 'SELECT') {
      return (
        <Select
          key={field.key}
          {...common}
          options={field.options ?? []}
          placeholder="请选择"
          disabled={readonly}
          {...register(field.key as Path<ContractFormValues>, { onChange: markDirty })}
        />
      );
    }
    if (field.type === 'TEXTAREA') {
      return <Textarea key={field.key} {...common} rows={3} disabled={readonly} {...register(field.key as Path<ContractFormValues>, { onChange: markDirty })} />;
    }
    if (field.type === 'DATE') {
      return <Input key={field.key} {...common} type="date" disabled={readonly} {...register(field.key as Path<ContractFormValues>, { onChange: markDirty })} />;
    }
    return <Input key={field.key} {...common} maxLength={field.maxLength} disabled={readonly} {...register(field.key as Path<ContractFormValues>, { onChange: markDirty })} />;
  };

  const summaryCard = (
    <Card className="card-pad xl:sticky xl:top-20">
      <h2 className="text-sm font-semibold text-ink">起草摘要</h2>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between gap-2"><dt className="text-ink-secondary">状态</dt><dd>{contract ? <StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} /> : <span className="rounded-full bg-neutral-bg px-2 py-0.5 text-xs">未保存草稿</span>}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-ink-secondary">合同类型</dt><dd className="text-right text-ink">{typesQuery.data?.find((type) => type.id === typeId)?.name ?? '—'}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-ink-secondary">组织</dt><dd className="text-right text-ink">{selectedOrg?.name ?? '—'}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-ink-secondary">合同金额</dt><dd className="tabular text-ink">¥{formatMoney(amount || '0')}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-ink-secondary">履约计划</dt><dd className="tabular text-ink">{plans.length} 条 / 合计 ¥{formatMoney(totalAmount)}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-ink-secondary">比例合计</dt><dd className={ratioSum.gt(1) ? 'tabular font-medium text-danger' : 'tabular text-ink'}>{toRatioPercent(ratioSum.toFixed(4))}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-ink-secondary">主合同</dt><dd className="max-w-[150px] truncate text-right text-ink">{mainFile?.name ?? '未上传'}</dd></div>
      </dl>
      <div className="mt-4 space-y-2">
        <Button block onClick={() => { void onSave(); }} loading={saving} disabled={readonly} icon={<Save className="h-4 w-4" aria-hidden="true" />}>保存草稿</Button>
        {contract?.status === 'DRAFT' ? (
          <Button block variant="secondary" onClick={() => { setReviewError(''); setReviewOpen(true); }} disabled={readonly || !mainFile} disabledReason={!mainFile ? '请先选择模板或上传主合同' : undefined} icon={<Send className="h-4 w-4" aria-hidden="true" />}>发起评审</Button>
        ) : null}
        {contract?.status === 'DRAFT' && contract.directApprovalAllowed ? (
          <Button block variant="secondary" onClick={() => { setApprovalError(''); setApprovalOpen(true); }} disabled={readonly} icon={<Send className="h-4 w-4" aria-hidden="true" />}>{contract.currentVersionNo > 1 ? '重新发起审批' : '按配置直接审批'}</Button>
        ) : null}
        {contract ? <Link to={`/contracts/${contract.id}`} className="block"><Button block variant="ghost" icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>返回详情</Button></Link> : null}
      </div>
      <p className="mt-3 text-xs text-ink-secondary">当前为前端 mock 演示，文件仅登记元数据，不解析真实正文。</p>
    </Card>
  );

  return (
    <>
      <PageHeader
        title={isEdit ? contract?.name ?? '合同起草' : '新建合同'}
        description={isEdit ? `合同编号 ${contract?.contractNo} · 版本 v${contract?.currentVersionNo}` : '选择类型与组织，上传或选择主合同，填写基本信息并维护履约计划'}
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, ...(isEdit ? [{ label: contract?.contractNo ?? '合同', to: `/contracts/${id}` }] : []), { label: isEdit ? '起草详情' : '新建' }]}
        actions={(
          <>
            <div role="group" aria-label="起草视图切换" className="inline-flex items-center rounded-control border border-line bg-surface p-0.5">
              <button
                type="button"
                aria-pressed={viewMode === 'editor'}
                onClick={() => setViewMode('editor')}
                className={cn('inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700', viewMode === 'editor' ? 'bg-info-bg text-brand-700' : 'text-ink-secondary hover:text-ink')}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />编辑器
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'form'}
                onClick={() => setViewMode('form')}
                className={cn('inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700', viewMode === 'form' ? 'bg-info-bg text-brand-700' : 'text-ink-secondary hover:text-ink')}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />表单
              </button>
            </div>
            <Button onClick={() => { void onSave(); }} loading={saving} disabled={readonly} icon={<Save className="h-4 w-4" aria-hidden="true" />}>保存草稿</Button>
          </>
        )}
        meta={contract ? <StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} /> : undefined}
      />

      {isEdit && contractQuery.error && contract ? (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-control border border-warning bg-warning-bg px-3 py-2 text-sm text-warning" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">当前展示缓存草稿：{contractQuery.error instanceof Error ? contractQuery.error.message : '刷新失败'}。保存时将校验最新版本号，冲突会弹出处理选项。</span>
          <Button size="sm" variant="secondary" onClick={() => { void contractQuery.refetch(); }}>重试刷新</Button>
        </div>
      ) : null}

      {readonly ? (
        <div className="mb-4 flex items-start gap-2 rounded-control border border-warning bg-warning-bg px-3 py-2 text-sm text-warning" role="status">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          当前合同状态为「{contract ? contract.status : '未知'}」或你不是合同经办人，页面为只读；仅起草中且由本人创建的合同可编辑。
        </div>
      ) : null}

      <PageBody className="pb-24 md:pb-4">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="min-w-0 space-y-4 xl:col-span-8">
            {viewMode === 'editor' ? (
              <SectionCard
                title="合同正文（演示）"
                description="编辑器模式：左侧编辑纯文本正文，右侧实时预览；不解析 Word/PDF，不渲染 HTML。"
                id="section-body"
                actions={<Button size="sm" variant="secondary" onClick={regenerateBody} disabled={readonly} icon={<Wand2 className="h-4 w-4" aria-hidden="true" />}>按表单重新生成</Button>}
              >
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="min-w-0">
                    <Textarea
                      label="正文内容"
                      value={bodyDraft}
                      onChange={(event) => onBodyChange(event.target.value)}
                      rows={18}
                      maxLength={20000}
                      disabled={readonly}
                      hint={`${bodyDraft.length} 字 · 支持纯文本；保存草稿时一并保存`}
                    />
                    <p className="mt-2 text-xs text-ink-secondary">正文初始内容由表单字段、模板摘要与履约计划生成，可手动修改；切换“表单”模式不会丢失未保存内容。</p>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-ink">正文预览</h3>
                    <article aria-label="合同正文预览" className="mt-2 max-h-[430px] overflow-auto whitespace-pre-wrap rounded-control border border-line bg-subtle p-4 text-sm leading-7 text-ink">
                      {bodyDraft || '暂无正文内容，请在上方编辑或点击“按表单重新生成”。'}
                    </article>
                  </div>
                </div>
              </SectionCard>
            ) : null}
            <SectionCard title="合同类型与组织" description="合同分类固定为普通合同；变更能力为 P1，本期未开放" id="section-type">
              <div className="grid gap-4 md:grid-cols-2">
                <Select label="合同类型" required value={typeId} onChange={(event) => { setTypeId(event.target.value); markDirty(); }} options={(typesQuery.data ?? []).map((type) => ({ value: type.id, label: type.name }))} placeholder="请选择合同类型" disabled={readonly} />
                <Select label="起草分类" value="NORMAL" onChange={() => undefined} options={[{ value: 'NORMAL', label: '普通合同' }, { value: 'CHANGE', label: '变更合同（P1 未开放）', disabled: true }]} disabled />
                {orgs.length === 1 ? (
                  <Input label="组织" value={orgs[0].name} readOnly disabled hint="当前账号仅归属一个组织，已自动选择" />
                ) : (
                  <Select label="组织" required value={orgId} onChange={(event) => changeOrg(event.target.value)} options={orgs.map((org) => ({ value: org.id, label: org.name }))} placeholder="请选择组织" disabled={readonly} />
                )}
              </div>
            </SectionCard>

            <SectionCard title="主合同" description="从已授权模板选择，或上传 Word / PDF 文件" id="section-main-file">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="主合同来源">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="mainFileSource" checked={mainFileSource === 'TEMPLATE'} onChange={() => changeSource('TEMPLATE')} disabled={readonly} />
                    使用模板
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="mainFileSource" checked={mainFileSource === 'UPLOAD'} onChange={() => changeSource('UPLOAD')} disabled={readonly} />
                    上传文件
                  </label>
                </div>
                {mainFileSource === 'TEMPLATE' ? (
                  <>
                    <Select
                      label="选择模板"
                      value={templateId}
                      onChange={(event) => chooseTemplate(event.target.value)}
                      options={authorizedTemplates.map((template) => ({ value: template.id, label: `${template.name} · v${template.version}` }))}
                      placeholder={authorizedTemplates.length === 0 ? '当前组织暂无可用模板' : '请选择模板'}
                      disabled={readonly || authorizedTemplates.length === 0}
                      hint="模板库仅展示已发布且当前组织已授权的模板"
                    />
                    {selectedTemplate ? (
                      <div className="rounded-control border border-line bg-subtle px-3 py-2 text-sm">
                        <p className="font-medium text-ink">{selectedTemplate.name}</p>
                        <p className="text-xs text-ink-secondary">编码 {selectedTemplate.code} · 版本 v{selectedTemplate.version} · 使用 {selectedTemplate.usageCount} 次</p>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <FileUploader label="上传主合同" files={mainFile ? [mainFile] : []} onChange={(files) => { setMainFile(files[0] ?? null); markDirty(); }} multiple={false} disabled={readonly} required hint="仅支持 .doc/.docx/.pdf，单文件不超过 20MB" />
                )}
              </div>
            </SectionCard>

            <SectionCard title="附件" description="可上传多份附件；删除为软删除，默认过滤" id="section-attachments">
              <FileUploader label="合同附件" files={attachments} onChange={(files) => { setAttachments(files); markDirty(); }} multiple disabled={readonly} />
            </SectionCard>

            <SectionCard title="基本信息" description="由表单 schema 驱动，金额与税率联动计算" id="section-basic">
              <form onSubmit={onSave} noValidate>
                {formSchema.sections.map((section) => (
                  <fieldset key={section.key} className="mb-5 last:mb-0" disabled={readonly}>
                    <legend className="mb-2 text-sm font-semibold text-ink">{section.title}</legend>
                    {section.description ? <p className="mb-2 text-xs text-ink-secondary">{section.description}</p> : null}
                    <div className={viewMode === 'editor' ? 'grid gap-4 md:grid-cols-2' : 'space-y-3'}>
                      {section.fields.filter((field) => !field.hidden).map((field) => (
                        <div key={field.key} className={field.type === 'TEXTAREA' ? 'md:col-span-2' : undefined}>{renderField(field)}</div>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <div className="rounded-control border border-line bg-subtle px-3 py-2 text-xs text-ink-secondary">
                  不含税金额：<span className="font-medium tabular text-ink">{formatMoney(planAmounts.netAmount)}</span> 元 · 税额：<span className="font-medium tabular text-ink">{formatMoney(planAmounts.taxAmount)}</span> 元（按合同金额与税率实时计算）
                </div>
              </form>
            </SectionCard>

            <SectionCard
              title="履约计划"
              description={`比例合计 ${toRatioPercent(ratioSum.toFixed(4))}，不得超过 100%`}
              id="section-plans"
              actions={<Button size="sm" variant="secondary" onClick={() => setPlanModal({ index: null, open: true, draft: EMPTY_PLAN, errors: {} })} disabled={readonly} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>添加计划</Button>}
            >
              {plans.length === 0 ? (
                <EmptyState title="暂无履约计划" description="可添加分期计划；发起履约前至少需要一条计划。" icon={<ListPlus className="h-6 w-6" />} action={<Button size="sm" variant="secondary" disabled={readonly} onClick={() => setPlanModal({ index: null, open: true, draft: EMPTY_PLAN, errors: {} })}>添加第一条计划</Button>} />
              ) : (
                <div className="table-wrap">
                  <table className="table-base min-w-[760px]">
                    <caption>履约计划列表</caption>
                    <thead>
                      <tr>
                        <th scope="col">计划名称</th>
                        <th scope="col" className="text-right">含税金额</th>
                        <th scope="col" className="text-right">税率</th>
                        <th scope="col" className="text-right">不含税 / 税额</th>
                        <th scope="col" className="text-right">比例</th>
                        <th scope="col">到期日</th>
                        <th scope="col">负责人</th>
                        <th scope="col" className="text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plans.map((plan, index) => {
                        const amounts = calcAmounts(plan.amount, plan.taxRate);
                        return (
                          <tr key={`${plan.name}-${index}`}>
                            <td className="font-medium text-ink">{plan.name}<span className="ml-1 text-xs text-ink-secondary">{plan.allowPartial ? '允许部分完成' : '需一次完成'}</span></td>
                            <td className="text-right tabular">¥{formatMoney(plan.amount)}</td>
                            <td className="text-right tabular">{toRatioPercent(plan.taxRate)}</td>
                            <td className="text-right tabular text-xs">{formatMoney(amounts.netAmount)} / {formatMoney(amounts.taxAmount)}</td>
                            <td className="text-right tabular">{toRatioPercent(plan.ratio)}</td>
                            <td>{plan.dueDate}</td>
                            <td>{usersQuery.data?.find((user) => user.id === plan.ownerId)?.name ?? plan.ownerId}</td>
                            <td className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button size="sm" variant="ghost" disabled={readonly} onClick={() => setPlanModal({ index, open: true, draft: plan, errors: {} })} icon={<Pencil className="h-4 w-4" aria-hidden="true" />}>编辑</Button>
                                <Button size="sm" variant="ghost" disabled={readonly} onClick={() => setDeletePlanIndex(index)} icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}>删除</Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          </div>

          <aside className="min-w-0 xl:col-span-4" aria-label="起草摘要与操作">{summaryCard}</aside>
        </div>
      </PageBody>

      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-line bg-surface p-3 md:hidden" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <Button block variant="secondary" onClick={() => { void onSave(); }} loading={saving} disabled={readonly} icon={<Save className="h-4 w-4" aria-hidden="true" />}>保存草稿</Button>
        {contract?.status === 'DRAFT' ? <Button block onClick={() => { setReviewError(''); setReviewOpen(true); }} disabled={readonly || !mainFile} icon={<Send className="h-4 w-4" aria-hidden="true" />}>发起评审</Button> : null}
      </div>

      <Modal
        open={planModal.open}
        onClose={() => setPlanModal((prev) => ({ ...prev, open: false }))}
        title={planModal.index === null ? '添加履约计划' : '编辑履约计划'}
        footer={(
          <>
            <Button variant="secondary" onClick={() => setPlanModal((prev) => ({ ...prev, open: false }))}>取消</Button>
            <Button onClick={savePlan}>保存计划</Button>
          </>
        )}
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="计划名称" required value={planModal.draft.name} onChange={(event) => setPlanModal((prev) => ({ ...prev, draft: { ...prev.draft, name: event.target.value }, errors: { ...prev.errors, name: '' } }))} error={planModal.errors.name} containerClassName="md:col-span-2" />
          <AmountInput label="含税金额" required suffix="元" value={planModal.draft.amount} onChange={(value) => setPlanModal((prev) => ({ ...prev, draft: { ...prev.draft, amount: value }, errors: { ...prev.errors, amount: '' } }))} error={planModal.errors.amount} />
          <Input label="税率" required inputMode="decimal" value={planModal.draft.taxRate} onChange={(event) => setPlanModal((prev) => ({ ...prev, draft: { ...prev.draft, taxRate: event.target.value } }))} error={planModal.errors.taxRate} hint="例如 0.1300" />
          <Input label="计划比例" required inputMode="decimal" value={planModal.draft.ratio} onChange={(event) => setPlanModal((prev) => ({ ...prev, draft: { ...prev.draft, ratio: event.target.value } }))} error={planModal.errors.ratio} hint="存储 0–1，例如 0.5000" />
          <Input label="到期日" type="date" required value={planModal.draft.dueDate} onChange={(event) => setPlanModal((prev) => ({ ...prev, draft: { ...prev.draft, dueDate: event.target.value } }))} error={planModal.errors.dueDate} />
          <Select label="负责人" required value={planModal.draft.ownerId} onChange={(event) => setPlanModal((prev) => ({ ...prev, draft: { ...prev.draft, ownerId: event.target.value } }))} options={(usersQuery.data ?? []).map((user: UserRef) => ({ value: user.id, label: `${user.name}${user.title ? ` · ${user.title}` : ''}` }))} />
          <div className="rounded-control border border-line px-3 py-2.5">
            <Switch label="允许部分完成" checked={planModal.draft.allowPartial} onChange={(next) => setPlanModal((prev) => ({ ...prev, draft: { ...prev.draft, allowPartial: next } }))} hint="关闭后必须累计 100% 完成" />
          </div>
          <p className="text-xs text-ink-secondary md:col-span-2">
            不含税：<span className="font-medium tabular text-ink">{formatMoney(calcAmounts(planModal.draft.amount || '0', planModal.draft.taxRate || '0').netAmount)}</span> 元 · 税额：<span className="font-medium tabular text-ink">{formatMoney(calcAmounts(planModal.draft.amount || '0', planModal.draft.taxRate || '0').taxAmount)}</span> 元
          </p>
        </div>
      </Modal>

      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="发起评审"
        description="选择评审人后，系统先校验合同类型/组织是否唯一匹配已发布评审流程，再生成评审任务。"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setReviewOpen(false)}>取消</Button>
            <Button onClick={() => { void openReview(); }} loading={saving} disabled={reviewMatchBlocked} disabledReason={reviewMatchQuery.error ? '流程匹配校验失败，请重试' : reviewMatchQuery.data && !reviewMatchQuery.data.allowed ? '未满足流程唯一匹配，不能发起评审' : undefined}>确认发起</Button>
          </>
        )}
      >
        <div className="mb-4 space-y-2 text-sm" aria-live="polite">
          {reviewMatchQuery.isLoading ? <p className="text-ink-secondary" role="status">正在校验评审流程匹配…</p> : null}
          {reviewMatchQuery.error ? <p className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-danger" role="alert">{describeErrorText(reviewMatchQuery.error)}</p> : null}
          {reviewMatchQuery.data ? (
            reviewMatchQuery.data.allowed ? (
              <p className="rounded-control border border-success bg-success-bg px-3 py-2 text-success">流程唯一匹配：{reviewMatchQuery.data.matched[0].name}（{reviewMatchQuery.data.matched[0].code} v{reviewMatchQuery.data.matched[0].version}）</p>
            ) : (
              <div className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-danger" role="alert">
                <p>{reviewMatchQuery.data.message}</p>
                {reviewMatchQuery.data.matched.length > 0 ? (
                  <ul className="mt-1 list-disc pl-5 text-xs">
                    {reviewMatchQuery.data.matched.map((item) => <li key={item.id}>{item.name}（{item.code} v{item.version}）{item.conditions.length > 0 ? ` · 条件：${item.conditions.join('；')}` : ''}</li>)}
                  </ul>
                ) : null}
              </div>
            )
          ) : null}
        </div>
        <fieldset>
          <legend className="field-label">评审人（至少 1 人）</legend>
          <div className="space-y-2">
            {(usersQuery.data ?? []).filter((user) => user.id !== me.userId).map((user) => (
              <Checkbox
                key={user.id}
                label={`${user.name}${user.title ? ` · ${user.title}` : ''}`}
                checked={reviewerIds.includes(user.id)}
                onChange={(event) => {
                  setReviewerIds((prev) => event.target.checked ? [...prev, user.id] : prev.filter((item) => item !== user.id));
                  setReviewError('');
                }}
              />
            ))}
          </div>
          {reviewError ? <p className="field-error" role="alert">{reviewError}</p> : null}
        </fieldset>
        <p className="mt-3 text-xs text-ink-secondary">演示中默认勾选林岚；流程未配置、类型/组织不匹配或匹配到多条时，确认按钮会被禁用并展示原因与候选。</p>
      </Modal>

      <ConfirmDialog
        open={deletePlanIndex !== null}
        onClose={() => setDeletePlanIndex(null)}
        title="删除履约计划"
        description="删除后需保存草稿才会生效；已发起履约的计划不可删除。"
        confirmLabel="删除"
        onConfirm={() => { if (deletePlanIndex !== null) removePlan(deletePlanIndex); }}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onClose={() => { if (blocker.state === 'blocked') blocker.reset(); }}
        title="有未保存的修改"
        description="离开当前页面将丢失未保存的合同内容。确定要离开吗？"
        confirmLabel="离开"
        tone="danger"
        onConfirm={() => { if (blocker.state === 'blocked') blocker.proceed(); }}
      />

      <Modal
        open={conflictOpen}
        onClose={() => setConflictOpen(false)}
        title="检测到版本冲突（409）"
        description="该合同已被他人更新，服务器版本号与本页不一致。请选择如何处理本地未保存的修改。"
        footer={(
          <>
            <Button variant="secondary" onClick={() => { void reloadAfterConflict(); }} loading={conflictPending}>重新加载（丢弃本地修改）</Button>
            <Button onClick={() => { void keepMyChanges(); }} loading={conflictPending}>保留我的修改</Button>
          </>
        )}
      >
        <div className="space-y-3 text-sm">
          <p className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-danger" role="alert">{conflictMessage || '数据已被他人更新，请重新加载'}</p>
          <p className="text-ink-secondary">“重新加载”会拉取服务器最新草稿并清空本页未保存内容；“保留我的修改”会读取最新锁版本后重试保存，仅覆盖本页正在编辑的草稿字段。</p>
          <p className="text-xs text-ink-secondary">关闭弹窗不会丢失本地内容，可继续编辑后再保存；再次保存仍会走版本冲突校验。</p>
        </div>
      </Modal>

      <Modal
        open={approvalOpen}
        onClose={() => setApprovalOpen(false)}
        title={contract && contract.currentVersionNo > 1 ? '重新发起审批（vN+1）' : '按配置直接审批'}
        description="当前合同匹配到免评审审批流程或为重提版本；确认后将跳过评审直接进入审批。"
        footer={<><Button variant="secondary" onClick={() => setApprovalOpen(false)}>取消</Button><Button onClick={() => { void startDirectApproval(); }} loading={saving} disabled={approvalMatchQuery.data ? !approvalMatchQuery.data.allowed : false}>确认发起</Button></>}
      >
        <div className="space-y-3 text-sm">
          {approvalMatchQuery.isLoading ? <p className="text-ink-secondary" role="status">正在校验流程配置…</p> : null}
          {approvalMatchQuery.error ? <p className="text-danger" role="alert">{approvalMatchQuery.error instanceof Error ? approvalMatchQuery.error.message : '流程校验失败'}</p> : null}
          {approvalMatchQuery.data ? (
            approvalMatchQuery.data.allowed ? (
              <p className="rounded-control border border-success bg-success-bg px-3 py-2 text-success">流程唯一匹配：{approvalMatchQuery.data.matched[0].name}（{approvalMatchQuery.data.matched[0].code} v{approvalMatchQuery.data.matched[0].version}）</p>
            ) : (
              <div className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-danger">
                <p>{approvalMatchQuery.data.message}</p>
                {approvalMatchQuery.data.matched.length > 0 ? <ul className="mt-1 list-disc pl-5 text-xs">{approvalMatchQuery.data.matched.map((item) => <li key={item.id}>{item.name}（{item.code}）</li>)}</ul> : null}
              </div>
            )
          ) : null}
          {approvalError ? <p className="field-error" role="alert">{approvalError}</p> : null}
          <p className="text-xs text-ink-secondary">审批节点与处理人来自匹配流程；审批通过后版本号不变。</p>
        </div>
      </Modal>
    </>
  );
}
