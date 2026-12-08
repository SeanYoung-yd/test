import { Navigate, Outlet } from 'react-router-dom';
import { FileSignature } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function AuthLayout() {
  const { me, loading } = useAuth();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-page text-sm text-ink-secondary">正在恢复演示会话…</div>;
  }
  if (me) return <Navigate to="/workbench" replace />;
  return (
    <div className="grid min-h-screen bg-page lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-10 text-white lg:flex" aria-label="品牌介绍">
        <div className="absolute inset-0 opacity-20" aria-hidden="true">
          <div className="absolute -right-24 top-10 h-72 w-72 rounded-full border border-white/40" />
          <div className="absolute -right-10 top-32 h-96 w-96 rounded-full border border-white/20" />
          <div className="absolute bottom-0 left-10 h-40 w-[420px] rounded-t-full border border-white/20" />
        </div>
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-card bg-brand-700 font-bold" aria-hidden="true">MF</span>
            <div>
              <p className="text-lg font-semibold">MF3 合同管理系统</p>
              <p className="text-xs text-slate-300">合同全生命周期管理平台</p>
            </div>
          </div>
          <p className="mt-16 max-w-lg text-3xl font-semibold leading-snug">
            起草 · 评审 · 审批 · 签署 · 归档 · 履约
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            面向企业法务、行政与业务团队的一体化合同协作平台。当前为前端 mock 演示，不连接真实后端、不做真实鉴权。
          </p>
          <ul className="mt-8 space-y-2 text-sm text-slate-200">
            <li>• 以流程节点驱动的任务中心与角色可见性</li>
            <li>• 合同正文、表单、评审意见与版本统一追踪</li>
            <li>• 线下签署、线上归档与履约金额口径演示</li>
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-slate-400">
          <FileSignature className="h-4 w-4" aria-hidden="true" />
          演示环境 · 全部数据为虚构 mock 数据
        </p>
      </section>
      <section className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[420px]">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-900 text-sm font-bold text-white" aria-hidden="true">MF</span>
            <div>
              <p className="text-base font-semibold text-ink">MF3 合同管理系统</p>
              <p className="text-xs text-ink-secondary">演示环境，非真实鉴权</p>
            </div>
          </div>
          <Outlet />
        </div>
      </section>
    </div>
  );
}
