import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/Page';
import { NotFoundState } from '@/components/feedback/States';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <>
      <PageHeader title="404" description="页面不存在" />
      <div className="card">
        <NotFoundState onBack={() => navigate(-1)} />
      </div>
    </>
  );
}
