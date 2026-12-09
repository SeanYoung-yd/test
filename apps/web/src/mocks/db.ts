import type {
  AdminMember,
  AdminOrg,
  AdminRole,
  ApprovalInstance,
  ArchiveInstance,
  Category,
  CommentItem,
  ContractDetail,
  ContractType,
  ContractVersion,
  Counterparty,
  DemoRoleKey,
  FieldDefRecord,
  FileRef,
  FormDefinition,
  LibraryItem,
  MessageItem,
  OrgRef,
  PerformanceCase,
  PerformanceType,
  ReviewOpinion,
  ReviewRound,
  SignInstance,
  TaskItem,
  UserRef,
  WorkflowDefinition,
} from '@/api/types';

export interface DemoUser extends UserRef {
  username: string;
  email: string;
  phone: string;
  roleKeys: DemoRoleKey[];
  status: 'ACTIVE' | 'DISABLED';
  orgIds: string[];
  primaryOrgId: string | null;
}

export interface AuditEntry {
  id: string;
  action: string;
  at: string;
  actor: string;
  detail: string;
}

export interface MockDb {
  seedVersion: string;
  users: DemoUser[];
  orgs: OrgRef[];
  contracts: ContractDetail[];
  versions: ContractVersion[];
  reviewRounds: ReviewRound[];
  opinions: ReviewOpinion[];
  approvals: ApprovalInstance[];
  signs: SignInstance[];
  archives: ArchiveInstance[];
  performances: PerformanceCase[];
  library: LibraryItem[];
  categories: Category[];
  members: AdminMember[];
  adminOrgs: AdminOrg[];
  roles: AdminRole[];
  counterparties: Counterparty[];
  contractTypes: ContractType[];
  performanceTypes: PerformanceType[];
  fields: FieldDefRecord[];
  forms: FormDefinition[];
  workflows: WorkflowDefinition[];
  tasks: TaskItem[];
  messages: MessageItem[];
  comments: CommentItem[];
  files: FileRef[];
  audit: AuditEntry[];
}

export { SEED_VERSION, SESSION_STORAGE_KEY as SESSION_KEY, DB_STORAGE_KEY as DB_KEY, DEMO_PASSWORD } from '@/domain/constants';
