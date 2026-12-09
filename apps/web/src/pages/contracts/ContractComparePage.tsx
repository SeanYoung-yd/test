import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, GitCompareArrows, Plus, Minus, Pencil } from 'lucide-react';
import { compareApi, contractsApi } from '@/api';
import type { CompareBlock } from '@/api/types';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/States';
import { qk } from '@/lib/queryKeys';

const BLOCK_META: Record<CompareBlock['type'], { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; icon: typeof Pencil }> = {
  UNCHANGED: { label: '未变更', tone: 'neutral', icon: GitCompareArrows },
  ADDED: { label: '新增', tone: 'success', icon: Plus },
  REMOVED: { label: '删除', tone: 'danger', icon: Minus },
  CHANGED: { label: '修改', tone: 'warning', icon: Pencil },
};

export function ContractComparePage() {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const requestedTarget = Number(searchParams.get('targetVersionNo') ?? '') || undefined;
  const contractQuery = useQuery({ queryKey: qk.contract(id), queryFn: () => contractsApi.detail(id), enabled: Boolean(id) });
  const compareQuery = useQuery({ queryKey: [...qk.compare(id), requestedTarget ?? 'auto'], queryFn: () => compareApi.get(id, requestedTarget), enabled: Boolean(id) });

  if (compareQuery.isLoading) return <><PageHeader title="合同比对" /><TableSkeleton rows={4} columns={2} /></>;
  if (compareQuery.error) return <><PageHeader title="合同比对" /><ErrorState error={compareQuery.error} onRetry={() => { void compareQuery.refetch(); }} /></>;
  const result = compareQuery.data;
  if (!result) return null;

  return (
    <>
      <PageHeader
        title="合同比对"
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: contractQuery.data?.contractNo ?? '合同', to: `/contracts/${id}` }, { label: '比对' }]}
        description={result.available ? (requestedTarget ? `指定历史版本 v${result.targetVersionNo} 与当前版本 v${result.baseVersionNo} 的静态差异样例` : `历史版本 v${result.targetVersionNo} → 当前版本 v${result.baseVersionNo} 的静态差异样例`) : '暂无可比对的历史版本'}
        actions={<Link to={`/contracts/${id}`}><Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>返回合同详情</Button></Link>}
      />
      <PageBody>
        {!result.available ? (
          <Card><EmptyState title={result.message ?? '暂无可比对版本'} description="合同仅有单个版本时不展示差异；历史版本生成后可再次比对。" icon={<GitCompareArrows className="h-6 w-6" />} /></Card>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 rounded-control border border-line bg-subtle px-3 py-2 text-sm">
              <GitCompareArrows className="h-4 w-4 text-brand-700" aria-hidden="true" />
              <span>当前版本 v{result.baseVersionNo}</span>
              <span className="text-ink-secondary">← 对比 →</span>
              <span>历史版本 v{result.targetVersionNo}</span>
              <span className="ml-auto text-xs text-ink-secondary">静态差异样例，非真实文本比对算法</span>
            </div>
            <SectionCard title="差异明细" description="差异类型以文本 + 颜色 + 图标三重表达">
              <div className="space-y-3">
                {result.blocks.map((block) => {
                  const meta = BLOCK_META[block.type];
                  const Icon = meta.icon;
                  return (
                    <div key={block.id} className="rounded-control border border-line p-3">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                        <Icon className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                        {block.title}
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </p>
                      <div className="mt-2 grid gap-2 md:grid-cols-2">
                        <div className="rounded border border-line bg-subtle px-3 py-2">
                          <p className="text-[11px] text-ink-secondary">历史版本 v{result.targetVersionNo}</p>
                          <p className="mt-0.5 whitespace-pre-wrap text-sm text-ink">{block.targetText ?? '—'}</p>
                        </div>
                        <div className="rounded border border-line bg-surface px-3 py-2">
                          <p className="text-[11px] text-ink-secondary">当前版本 v{result.baseVersionNo}</p>
                          <p className="mt-0.5 whitespace-pre-wrap text-sm text-ink">{block.baseText ?? '—'}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
            <p className="text-xs text-ink-secondary">比对能力为前端静态样例；真实文本差异与双屏算法未在本期实现。</p>
          </>
        )}
      </PageBody>
    </>
  );
}
