import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck, Mail, RefreshCw } from 'lucide-react';
import { messagesApi } from '@/api';
import type { MessageItem } from '@/api/types';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/FormControls';
import { DataTable, Pagination } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Tabs } from '@/components/ui/Tabs';
import { AsyncBoundary, EmptyState } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { qk } from '@/lib/queryKeys';

const TYPE_LABEL: Record<MessageItem['type'], string> = {
  TODO: '待办',
  RESULT: '结果',
  REMIND: '提醒',
  SYSTEM: '系统',
};

export function MessagesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pending, setPending] = useState(false);
  const status = searchParams.get('status') ?? 'ALL';
  const type = searchParams.get('type') ?? '';
  const page = Number(searchParams.get('page') ?? '1');
  const size = Number(searchParams.get('size') ?? '10');

  const filters = useMemo(() => ({ status: status === 'ALL' ? undefined : status, type: type || undefined, page, size }), [status, type, page, size]);
  const listQuery = useQuery({ queryKey: qk.messages(filters), queryFn: () => messagesApi.list(filters) });
  const unreadQuery = useQuery({ queryKey: ['messages', 'unread'], queryFn: () => messagesApi.unreadCount() });

  const update = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      if (key !== 'page') next.set('page', '1');
      return next;
    });
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['messages'] });
  };

  const openMessage = async (message: MessageItem) => {
    if (!message.read) {
      try {
        await messagesApi.read(message.id);
        await invalidate();
      } catch {
        // 已读失败不阻断跳转
      }
    }
    if (!message.targetExists) {
      error('该消息关联的对象不存在或已被删除，已停留在消息中心。');
      return;
    }
    navigate(message.jumpUrl);
  };

  const readAll = async () => {
    setPending(true);
    try {
      const result = await messagesApi.readAll();
      await invalidate();
      success(`已将 ${result.count} 条消息标记为已读`);
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '操作失败');
    } finally {
      setPending(false);
    }
  };

  const columns: Column<MessageItem>[] = [
    { key: 'read', header: '状态', render: (row) => row.read ? <Badge tone="neutral">已读</Badge> : <Badge tone="warning">未读</Badge> },
    { key: 'type', header: '类型', render: (row) => TYPE_LABEL[row.type] },
    { key: 'title', header: '标题 / 摘要', render: (row) => <div className="max-w-[420px]"><p className={`truncate text-sm ${row.read ? 'text-ink-secondary' : 'font-medium text-ink'}`}>{row.title}</p><p className="truncate text-xs text-ink-secondary">{row.summary}</p></div> },
    { key: 'createdAt', header: '时间', render: (row) => <span className="whitespace-nowrap text-xs text-ink-secondary">{formatDateTime(row.createdAt)}</span> },
    { key: 'target', header: '关联对象', render: (row) => row.targetExists ? <span className="text-xs text-ink-secondary">可跳转</span> : <Badge tone="danger">目标不存在</Badge> },
  ];

  return (
    <>
      <PageHeader
        title="消息中心"
        description={`未读 ${unreadQuery.data?.count ?? 0} 条；待办、结果、提醒与系统消息统一查看`}
        actions={<><Button variant="secondary" onClick={() => { void listQuery.refetch(); void unreadQuery.refetch(); }} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>刷新</Button><Button onClick={() => { void readAll(); }} loading={pending} icon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}>全部已读</Button></>}
      />
      <PageBody>
        <Card>
          <div className="flex flex-wrap items-end gap-3 border-b border-line p-3">
            <Tabs
              label="消息已读状态"
              value={status}
              onChange={(key) => update('status', key)}
              items={[{ key: 'ALL', label: '全部', count: listQuery.data?.total }, { key: 'UNREAD', label: '未读', count: unreadQuery.data?.count }, { key: 'READ', label: '已读' }]}
            />
            <Select label="消息类型" value={type} onChange={(event) => update('type', event.target.value)} placeholder="全部类型" options={[{ value: 'TODO', label: '待办' }, { value: 'RESULT', label: '结果' }, { value: 'REMIND', label: '提醒' }, { value: 'SYSTEM', label: '系统' }]} containerClassName="w-full sm:w-36" />
          </div>
          <div className="p-3 md:p-4">
            <AsyncBoundary
              loading={listQuery.isLoading}
              error={listQuery.error}
              onRetry={() => { void listQuery.refetch(); }}
              empty={(listQuery.data?.items.length ?? 0) === 0}
              emptyState={<EmptyState title="暂无消息" description={status === 'UNREAD' ? '所有消息均已读。' : '当前筛选条件下没有消息。'} icon={<Mail className="h-6 w-6" />} />}
            >
              <DataTable
                caption="消息列表"
                columns={columns}
                rows={listQuery.data?.items ?? []}
                rowKey={(row) => row.id}
                onRowClick={(row) => { void openMessage(row); }}
                rowActions={(row) => <Button size="sm" variant="ghost" onClick={() => { void openMessage(row); }}>查看</Button>}
                mobileCard={(row) => (
                  <div className="card card-pad">
                    <p className="flex items-center gap-2 text-sm font-medium text-ink">{row.read ? null : <span className="h-2 w-2 rounded-full bg-danger" aria-label="未读" />}{row.title}</p>
                    <p className="mt-0.5 text-xs text-ink-secondary">{row.summary}</p>
                    <p className="mt-1 text-xs text-ink-secondary">{TYPE_LABEL[row.type]} · {formatDateTime(row.createdAt)}</p>
                    <div className="mt-2"><Button size="sm" variant="secondary" onClick={() => { void openMessage(row); }}>查看</Button></div>
                  </div>
                )}
              />
              {(listQuery.data?.total ?? 0) > 0 ? <Pagination page={page} size={size} total={listQuery.data?.total ?? 0} onPageChange={(next) => update('page', String(next))} onSizeChange={(next) => { update('size', String(next)); update('page', '1'); }} /> : null}
            </AsyncBoundary>
          </div>
        </Card>
      </PageBody>
    </>
  );
}
