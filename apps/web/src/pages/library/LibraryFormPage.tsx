import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';
import { libraryApi, metaApi } from '@/api';
import type { FileRef, LibraryItem, LibraryKind } from '@/api/types';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea, Checkbox } from '@/components/ui/FormControls';
import { FileUploader } from '@/components/ui/FileUploader';
import { DetailSkeleton, ErrorState } from '@/components/feedback/States';
import { useToast } from '@/contexts/ToastContext';

const KIND_MAP: Record<string, { kind: LibraryKind; title: string; resourceLabel: string }> = {
  templates: { kind: 'template', title: '模板', resourceLabel: '模板' },
  clauses: { kind: 'clause', title: '条款', resourceLabel: '条款' },
  samples: { kind: 'sample', title: '范本', resourceLabel: '范本' },
};

const schema = z.object({
  name: z.string().trim().min(2, '请输入名称').max(100, '名称不能超过 100 个字符'),
  code: z.string().trim().max(50, '编码不能超过 50 个字符').optional(),
  categoryId: z.string().min(1, '请选择分类'),
  status: z.enum(['ENABLED', 'DISABLED', 'DRAFT']),
  description: z.string().max(500, '简介不能超过 500 个字符').optional(),
  body: z.string().max(5000, '正文不能超过 5000 个字符').optional(),
  tags: z.string().max(100, '标签不能超过 100 个字符').optional(),
  publisher: z.string().max(100, '发布机构不能超过 100 个字符').optional(),
  publishedAt: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function LibraryFormPage() {
  const { kind: kindSegment = 'templates', id } = useParams();
  const config = KIND_MAP[kindSegment] ?? KIND_MAP.templates;
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [mainFile, setMainFile] = useState<FileRef | null>(null);
  const [authorizedOrgIds, setAuthorizedOrgIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const categoriesQuery = useQuery({ queryKey: ['library', config.kind, 'categories'], queryFn: () => libraryApi.categories(config.kind), staleTime: 60000 });
  const orgsQuery = useQuery({ queryKey: ['meta', 'orgs'], queryFn: () => metaApi.orgs(), staleTime: 60000 });
  const detailQuery = useQuery({ queryKey: ['library', config.kind, 'detail', id], queryFn: () => libraryApi.detail(config.kind, id as string), enabled: isEdit });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', code: '', categoryId: '', status: 'ENABLED', description: '', body: '', tags: '', publisher: '', publishedAt: '' },
    mode: 'onBlur',
  });

  useEffect(() => {
    const item: LibraryItem | undefined = detailQuery.data;
    if (!item) return;
    reset({
      name: item.name,
      code: item.code,
      categoryId: item.categoryId,
      status: item.status,
      description: item.description ?? '',
      body: item.body ?? '',
      tags: item.tags.join('、'),
      publisher: item.publisher ?? '',
      publishedAt: item.publishedAt ?? '',
    });
    setMainFile(item.mainFile ?? null);
    setAuthorizedOrgIds(item.authorizedOrgIds ?? []);
  }, [detailQuery.data, reset]);

  const onSubmit = handleSubmit(async (values) => {
    if (config.kind === 'clause' && !values.body?.trim()) {
      error('请输入条款正文');
      return;
    }
    if (config.kind !== 'clause' && !mainFile) {
      error('请上传主文件（Word/PDF）');
      return;
    }
    setSaving(true);
    try {
      const draft = {
        name: values.name,
        code: values.code,
        categoryId: values.categoryId,
        status: values.status,
        description: values.description,
        body: values.body,
        tags: values.tags ? values.tags.split(/[、,，]/).map((tag) => tag.trim()).filter(Boolean) : [],
        mainFile: mainFile ?? undefined,
        publisher: values.publisher,
        publishedAt: values.publishedAt,
        authorizedOrgIds,
      };
      if (isEdit && id) {
        await libraryApi.update(config.kind, id, { ...draft, version: detailQuery.data?.version ?? 1 });
        success(`${config.title}已保存`);
      } else {
        await libraryApi.create(config.kind, draft);
        success(`${config.title}已创建`);
      }
      await queryClient.invalidateQueries({ queryKey: ['library', config.kind] });
      navigate(`/library/${kindSegment}`);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setSaving(false);
    }
  });

  if (isEdit && detailQuery.isLoading) return <><PageHeader title={`编辑${config.title}`} /><DetailSkeleton /></>;
  if (isEdit && detailQuery.error) return <><PageHeader title={`编辑${config.title}`} /><ErrorState error={detailQuery.error} onRetry={() => { void detailQuery.refetch(); }} /></>;

  return (
    <>
      <PageHeader
        title={isEdit ? `编辑${config.title}` : `新建${config.title}`}
        description="名称与分类必填；模板/范本主文件仅支持 Word/PDF。"
        breadcrumb={[{ label: config.title, to: `/library/${kindSegment}` }, { label: isEdit ? '编辑' : '新建' }]}
        actions={<><Link to={`/library/${kindSegment}`}><Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>返回列表</Button></Link><Button onClick={() => { void onSubmit(); }} loading={saving} icon={<Save className="h-4 w-4" aria-hidden="true" />}>保存</Button></>}
      />
      <PageBody>
        <form onSubmit={onSubmit} noValidate>
          <div className="grid gap-4 xl:grid-cols-3">
            <div className="space-y-4 xl:col-span-2">
              <SectionCard title="基本信息">
                <div className="grid gap-4 md:grid-cols-2">
                  <Input label="名称" required error={errors.name?.message} {...register('name')} />
                  <Input label="编码" error={errors.code?.message} hint="留空时由系统生成" {...register('code')} />
                  <Select label="分类" required error={errors.categoryId?.message} placeholder="请选择分类" options={(categoriesQuery.data ?? []).map((category) => ({ value: category.id, label: category.name }))} {...register('categoryId')} />
                  <Select label="状态" required options={[{ value: 'ENABLED', label: '启用' }, { value: 'DISABLED', label: '停用' }, { value: 'DRAFT', label: '草稿' }]} {...register('status')} />
                  <Textarea label="简介" error={errors.description?.message} containerClassName="md:col-span-2" maxLength={500} {...register('description')} />
                  <Input label="标签" hint="多个标签用、或逗号分隔" error={errors.tags?.message} containerClassName="md:col-span-2" {...register('tags')} />
                </div>
              </SectionCard>

              {config.kind === 'clause' ? (
                <SectionCard title="条款正文" description="条款库核心内容，起草时可按需引用">
                  <Textarea label="正文" required error={errors.body?.message} rows={8} maxLength={5000} {...register('body')} />
                </SectionCard>
              ) : null}

              {config.kind !== 'clause' ? (
                <SectionCard title="主文件" description="演示环境仅登记文件元数据，不解析真实内容">
                  <FileUploader label="上传主文件" files={mainFile ? [mainFile] : []} onChange={(files) => setMainFile(files[files.length - 1] ?? null)} multiple={false} />
                </SectionCard>
              ) : null}

              {config.kind === 'sample' ? (
                <SectionCard title="范本信息">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Input label="发布机构" error={errors.publisher?.message} {...register('publisher')} />
                    <Input label="发布时间" type="date" error={errors.publishedAt?.message} {...register('publishedAt')} />
                  </div>
                </SectionCard>
              ) : null}
            </div>

            <div className="space-y-4">
              <Card className="card-pad">
                <h2 className="text-sm font-semibold text-ink">保存说明</h2>
                <ul className="mt-2 space-y-1 text-xs text-ink-secondary">
                  <li>• 名称/编码在同类库中唯一；重复返回 ERR-4090。</li>
                  <li>• 停用后起草页不再可选，历史引用仍可查看。</li>
                  <li>• 被合同/表单/流程引用时不可删除（ERR-4226）。</li>
                  <li>• 当前为 mock 保存，刷新保留（演示数据可重置）。</li>
                </ul>
              </Card>
              {config.kind === 'template' ? (
                <SectionCard title="授权组织" description="仅被授权组织的起草页可选该模板">
                  <div className="space-y-2">
                    {(orgsQuery.data ?? []).map((org) => (
                      <Checkbox key={org.id} label={org.name} checked={authorizedOrgIds.includes(org.id)} onChange={(event) => setAuthorizedOrgIds((prev) => event.target.checked ? [...prev, org.id] : prev.filter((item) => item !== org.id))} />
                    ))}
                  </div>
                </SectionCard>
              ) : null}
            </div>
          </div>
        </form>
      </PageBody>
    </>
  );
}
