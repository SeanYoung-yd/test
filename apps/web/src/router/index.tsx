import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AppShell } from '@/layouts/AppShell';
import { AuthLayout } from '@/layouts/AuthLayout';
import { useAuth } from '@/contexts/AuthContext';
import { hasPermission } from '@/domain/access';
import { TableSkeleton } from '@/components/feedback/States';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { RouteErrorPage } from '@/pages/errors/RouteErrorPage';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';

const LoginPage = lazy(() => import('@/pages/login/LoginPage').then((m) => ({ default: m.LoginPage })));
const WorkbenchPage = lazy(() => import('@/pages/workbench/WorkbenchPage').then((m) => ({ default: m.WorkbenchPage })));
const ContractListPage = lazy(() => import('@/pages/contracts/ContractListPage').then((m) => ({ default: m.ContractListPage })));
const ContractDraftPage = lazy(() => import('@/pages/contracts/ContractDraftPage').then((m) => ({ default: m.ContractDraftPage })));
const ContractDetailPage = lazy(() => import('@/pages/contracts/ContractDetailPage').then((m) => ({ default: m.ContractDetailPage })));
const ContractComparePage = lazy(() => import('@/pages/contracts/ContractComparePage').then((m) => ({ default: m.ContractComparePage })));
const ReviewPage = lazy(() => import('@/pages/review/ReviewPage').then((m) => ({ default: m.ReviewPage })));
const ApprovalPage = lazy(() => import('@/pages/approval/ApprovalPage').then((m) => ({ default: m.ApprovalPage })));
const SignPage = lazy(() => import('@/pages/sign/SignPage').then((m) => ({ default: m.SignPage })));
const ArchivePage = lazy(() => import('@/pages/archive/ArchivePage').then((m) => ({ default: m.ArchivePage })));
const PerformancePage = lazy(() => import('@/pages/performance/PerformancePage').then((m) => ({ default: m.PerformancePage })));
const LibraryListPage = lazy(() => import('@/pages/library/LibraryListPage').then((m) => ({ default: m.LibraryListPage })));
const LibraryFormPage = lazy(() => import('@/pages/library/LibraryFormPage').then((m) => ({ default: m.LibraryFormPage })));
const TaskCenterPage = lazy(() => import('@/pages/tasks/TaskCenterPage').then((m) => ({ default: m.TaskCenterPage })));
const MessagesPage = lazy(() => import('@/pages/messages/MessagesPage').then((m) => ({ default: m.MessagesPage })));
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const AdminCrudPage = lazy(() => import('@/pages/admin/AdminCrudPage').then((m) => ({ default: m.AdminCrudPage })));
const RolesPage = lazy(() => import('@/pages/admin/RolesPage').then((m) => ({ default: m.RolesPage })));
const FormsPage = lazy(() => import('@/pages/admin/FormsPage').then((m) => ({ default: m.FormsPage })));
const WorkflowsPage = lazy(() => import('@/pages/admin/WorkflowsPage').then((m) => ({ default: m.WorkflowsPage })));
const WorkflowEditorPage = lazy(() => import('@/pages/admin/WorkflowsPage').then((m) => ({ default: m.WorkflowEditorPage })));

function page(node: ReactNode): ReactNode {
  return <Suspense fallback={<TableSkeleton rows={5} columns={4} />}>{node}</Suspense>;
}

function ProtectedRoute() {
  const { me, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-page text-sm text-ink-secondary">正在恢复演示会话…</div>;
  }
  if (!me) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return <Outlet />;
}

function PermissionRoute({ permission, children }: { permission: string; children: ReactNode }) {
  const { me } = useAuth();
  if (!hasPermission(me, permission)) return <Navigate to="/403" replace />;
  return <>{children}</>;
}

function AdminGuard() {
  const { me } = useAuth();
  if (!me?.isAdmin) return <Navigate to="/403" replace />;
  return <Outlet />;
}

function RoleHome() {
  const { me } = useAuth();
  return <Navigate to={me?.isAdmin ? '/admin/members' : '/workbench'} replace />;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <AuthLayout />,
    errorElement: <RouteErrorPage />,
    children: [{ index: true, element: page(<LoginPage />) }],
  },
  {
    path: '/',
    element: (
      <ErrorBoundary>
        <ProtectedRoute />
      </ErrorBoundary>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <RoleHome /> },
          { path: 'workbench', element: page(<WorkbenchPage />) },
          { path: 'contracts', element: <PermissionRoute permission="contract:read">{page(<ContractListPage />)}</PermissionRoute> },
          { path: 'contracts/new', element: <PermissionRoute permission="contract:create">{page(<ContractDraftPage />)}</PermissionRoute> },
          { path: 'contracts/:id', element: <PermissionRoute permission="contract:read">{page(<ContractDetailPage />)}</PermissionRoute> },
          { path: 'contracts/:id/draft', element: <PermissionRoute permission="contract:read">{page(<ContractDraftPage />)}</PermissionRoute> },
          { path: 'contracts/:id/review', element: <PermissionRoute permission="review:read">{page(<ReviewPage />)}</PermissionRoute> },
          { path: 'contracts/:id/approval', element: <PermissionRoute permission="approval:read">{page(<ApprovalPage />)}</PermissionRoute> },
          { path: 'contracts/:id/sign', element: <PermissionRoute permission="sign:read">{page(<SignPage />)}</PermissionRoute> },
          { path: 'contracts/:id/archive', element: <PermissionRoute permission="archive:read">{page(<ArchivePage />)}</PermissionRoute> },
          { path: 'contracts/:id/performance', element: <PermissionRoute permission="performance:read">{page(<PerformancePage />)}</PermissionRoute> },
          { path: 'contracts/:id/compare', element: <PermissionRoute permission="contract:compare">{page(<ContractComparePage />)}</PermissionRoute> },
          { path: 'tasks', element: page(<TaskCenterPage />) },
          { path: 'messages', element: page(<MessagesPage />) },
          { path: 'library/:kind', element: page(<LibraryListPage />) },
          { path: 'library/:kind/new', element: page(<LibraryFormPage />) },
          { path: 'library/:kind/:id/edit', element: page(<LibraryFormPage />) },
          {
            path: 'admin',
            element: <AdminGuard />,
            children: [
              {
                element: page(<AdminLayout />),
                children: [
                  { index: true, element: <Navigate to="/admin/members" replace /> },
                  { path: 'members', element: page(<AdminCrudPage resource="members" />) },
                  { path: 'orgs', element: page(<AdminCrudPage resource="orgs" />) },
                  { path: 'roles', element: page(<RolesPage />) },
                  { path: 'counterparties', element: page(<AdminCrudPage resource="counterparties" />) },
                  { path: 'contract-types', element: page(<AdminCrudPage resource="contract-types" />) },
                  { path: 'performance-types', element: page(<AdminCrudPage resource="performance-types" />) },
                  { path: 'fields', element: page(<AdminCrudPage resource="fields" />) },
                  { path: 'forms', element: page(<FormsPage />) },
                  { path: 'workflows', element: page(<WorkflowsPage />) },
                  { path: 'workflows/:id/editor', element: page(<WorkflowEditorPage />) },
                ],
              },
            ],
          },
          { path: '403', element: page(<ForbiddenPage />) },
          { path: '*', element: page(<NotFoundPage />) },
        ],
      },
    ],
  },
]);
