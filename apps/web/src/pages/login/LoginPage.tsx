import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { DEMO_ACCOUNTS, DEMO_PASSWORD_HINT } from '@/domain/demoAccounts';
import { cn } from '@/lib/utils';

const schema = z.object({
  username: z.string().trim().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [pending, setPending] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
    mode: 'onBlur',
  });

  const onSubmit = async (values: FormValues) => {
    setPending(true);
    setGlobalError('');
    try {
      await login(values.username, values.password);
      const redirect = searchParams.get('redirect');
      const safeRedirect = redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/workbench';
      navigate(safeRedirect, { replace: true });
    } catch (cause) {
      const code = cause && typeof cause === 'object' && 'code' in cause ? String((cause as { code: unknown }).code) : '';
      if (code === 'ERR-4010') {
        setError('password', { message: '用户名或密码错误，演示口令为 demo1234' });
      } else {
        setGlobalError(cause instanceof Error ? cause.message : '登录失败，请检查用户名与密码');
      }
    } finally {
      setPending(false);
    }
  };

  const fillAccount = (username: string) => {
    setValue('username', username, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD_HINT, { shouldValidate: true });
    setGlobalError('');
  };

  return (
    <div className="card card-pad shadow-overlay">
      <h1 className="text-xl font-semibold text-ink">登录工作台</h1>
      <p className="mt-1 text-sm text-ink-secondary">
        演示环境，非真实鉴权；请选择演示账号或输入用户名与演示口令。
      </p>

      <div className="mt-4 rounded-control border border-warning bg-warning-bg px-3 py-2 text-xs text-warning" role="note">
        演示账号口令统一为 <span className="font-mono font-semibold">{DEMO_PASSWORD_HINT}</span>；所有数据均为虚构 mock 数据。
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4" noValidate>
        {globalError ? <p className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">{globalError}</p> : null}
        <Input
          label="用户名"
          autoComplete="username"
          required
          error={errors.username?.message}
          placeholder="如 chenxiao"
          {...register('username')}
        />
        <div className="relative">
          <Input
            label="密码"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            error={errors.password?.message}
            placeholder="演示口令 demo1234"
            className="pr-10"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? '隐藏密码' : '显示密码'}
            className="absolute right-2 top-[30px] rounded p-1.5 text-ink-secondary hover:bg-subtle"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
        <Button type="submit" block size="lg" loading={pending} icon={<LogIn className="h-4 w-4" aria-hidden="true" />}>登录</Button>
      </form>

      <section className="mt-5" aria-labelledby="demo-accounts-title">
        <h2 id="demo-accounts-title" className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">演示角色账号</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.roleKey}
              type="button"
              onClick={() => fillAccount(account.username)}
              className={cn('rounded-control border border-line px-2.5 py-2 text-left transition-colors duration-150 hover:border-brand-700 hover:bg-info-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700')}
            >
              <span className="flex items-center justify-between gap-1">
                <span className="text-sm font-medium text-ink">{account.name}</span>
                <span className="rounded-full bg-neutral-bg px-1.5 py-0.5 text-[10px] text-ink-secondary">{account.roleLabel}</span>
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-ink-secondary">{account.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <p className="mt-4 text-center text-[11px] text-ink-secondary">
        边界账号：<span className="font-mono">guyan</span>（单组织）、<span className="font-mono">suhe</span>（无组织）
      </p>
    </div>
  );
}
