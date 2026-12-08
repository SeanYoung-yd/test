import { useState } from 'react';
import { AlertTriangle, Bug, RefreshCw, Wrench } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useDemoTools } from '@/contexts/DemoToolsContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { DemoConfig } from '@/api/types';

export function DemoToolsPanel() {
  const { config, demoMode, update, reset } = useDemoTools();
  const { success, error } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [crash, setCrash] = useState(false);
  const [pending, setPending] = useState(false);

  if (!demoMode) return null;
  if (crash) throw new Error('演示工具触发的渲染异常（ErrorBoundary 演练）');

  const delayMode = config?.delayMode ?? 'NORMAL';
  const fault = config?.fault ?? 'NONE';
  const offline = config?.offline ?? false;

  const change = async (patch: Partial<DemoConfig>) => {
    try {
      await update(patch);
      queryClient.invalidateQueries();
      success('演示配置已更新');
    } catch {
      error('演示配置更新失败');
    }
  };

  const doReset = async () => {
    setPending(true);
    try {
      await reset();
      queryClient.clear();
      success('演示数据已重置');
      window.setTimeout(() => window.location.reload(), 400);
    } catch {
      error('重置演示数据失败');
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="打开演示工具"
        className="fixed bottom-4 left-4 z-[70] inline-flex items-center gap-1.5 rounded-full bg-brand-900 px-3 py-2 text-xs font-medium text-white shadow-overlay transition-colors hover:bg-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 md:left-[88px] xl:left-[264px]"
      >
        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
        演示工具
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="演示工具"
        description="仅 mock 模式可用，不会写入真实环境；刷新后配置保留。"
        size="sm"
        footer={<Button variant="secondary" onClick={() => setOpen(false)}>关闭</Button>}
      >
        <div className="space-y-4 text-sm">
          <div>
            <label htmlFor="demo-delay" className="field-label">接口延迟</label>
            <select
              id="demo-delay"
              value={delayMode}
              onChange={(event) => { void change({ delayMode: event.target.value as DemoConfig['delayMode'], delayMs: event.target.value === 'SLOW' ? 1500 : event.target.value === 'NONE' ? 0 : 300 }); }}
              className="input-base"
            >
              <option value="NONE">无延迟</option>
              <option value="NORMAL">正常（约 300ms）</option>
              <option value="SLOW">慢（1500ms）</option>
            </select>
          </div>
          <div>
            <label htmlFor="demo-fault" className="field-label">强制错误</label>
            <select
              id="demo-fault"
              value={fault}
              onChange={(event) => { void change({ fault: event.target.value as DemoConfig['fault'] }); }}
              className="input-base"
            >
              <option value="NONE">无</option>
              <option value="ERR-5000">ERR-5000 系统错误</option>
              <option value="ERR-4030">ERR-4030 无权限</option>
              <option value="ERR-4093">ERR-4093 版本冲突</option>
              <option value="ERR-4040">ERR-4040 未找到</option>
              <option value="ERR-4091">ERR-4091 任务已处理</option>
            </select>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={offline} onChange={(event) => { void change({ offline: event.target.checked }); }} className="h-4 w-4" />
            <span>模拟离线（请求立即失败）</span>
          </label>
          <div className="rounded-control border border-line bg-subtle px-3 py-2 text-xs text-ink-secondary">
            <p>种子版本：<span className="font-mono">{config?.seedVersion ?? '2026-12-08.2'}</span></p>
            <p>当前模式：mock（无真实后端请求）</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" size="sm" allowOffline onClick={() => { void doReset(); }} loading={pending} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>重置演示数据</Button>
            <Button variant="secondary" size="sm" onClick={() => setCrash(true)} icon={<Bug className="h-4 w-4" aria-hidden="true" />}>触发渲染异常</Button>
          </div>
          <p className="flex items-start gap-1.5 text-xs text-warning">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            强制错误关闭前，所有请求都会失败；用于验证错误态与重试。
          </p>
        </div>
      </Modal>
    </>
  );
}
