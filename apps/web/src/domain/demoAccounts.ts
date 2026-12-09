import type { DemoRoleKey } from '@/api/types';

export interface DemoAccount {
  roleKey: DemoRoleKey;
  name: string;
  username: string;
  roleLabel: string;
  hint: string;
  defaultRoute: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { roleKey: 'drafter', name: '陈晓', username: 'chenxiao', roleLabel: '起草人', hint: '华北事业部 · 本人合同', defaultRoute: '/workbench' },
  { roleKey: 'reviewer', name: '林岚', username: 'linlan', roleLabel: '评审人', hint: '华北事业部 · 参与评审', defaultRoute: '/tasks?type=REVIEW' },
  { roleKey: 'approver', name: '周正', username: 'zhouzheng', roleLabel: '审批人', hint: '集团法务 · 参与审批', defaultRoute: '/tasks?type=APPROVAL' },
  { roleKey: 'signer', name: '何静', username: 'hejing', roleLabel: '用印管理员', hint: '集团行政 · 签署办理', defaultRoute: '/tasks?type=SIGN' },
  { roleKey: 'archivist', name: '赵敏', username: 'zhaomin', roleLabel: '归档处理人', hint: '集团档案 · 归档审核', defaultRoute: '/tasks?type=ARCHIVE' },
  { roleKey: 'performer', name: '吴桐', username: 'wutong', roleLabel: '履约负责人', hint: '华北事业部 · 履约登记', defaultRoute: '/tasks?type=PERFORMANCE' },
  { roleKey: 'admin', name: '系统管理员', username: 'admin', roleLabel: '管理员', hint: '无合同业务数据权限', defaultRoute: '/admin/members' },
];

export const DEMO_PASSWORD_HINT = 'demo1234';
