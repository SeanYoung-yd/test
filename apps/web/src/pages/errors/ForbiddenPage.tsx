import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/Page';
import { ForbiddenState } from '@/components/feedback/States';

export function ForbiddenPage() {
  const navigate = useNavigate();
  return (
    <>
      <PageHeader title="403" description="权限校验" />
      <div className="card">
        <ForbiddenState onBack={() => navigate(-1)} />
      </div>
    </>
  );
}
