# MF3 合同管理系统 · 前端（一期）

MF3 合同管理系统的前端演示应用，覆盖合同起草、评审、审批、线下签署、线上归档、履约，以及我的合同、任务中心、消息、模板/条款/范本库和管理后台。当前为**纯前端 mock 演示**：不连接真实后端，不进行真实鉴权，不解析真实 Word/PDF 内容。

## 技术栈

- Vite 5 + React 18 + TypeScript 5（strict）
- Tailwind CSS 3 + CSS 变量主题 token
- React Router 6（data router + 懒加载）
- TanStack Query 5
- React Hook Form + Zod
- decimal.js（金额/税额/比例）
- Lucide 线性图标

## 快速开始

环境要求：Node.js 20+（本次验证使用 Node `v22.23.5` / npm `10.9.9`）。

```bash
cd apps/web
npm ci
npm run dev        # http://127.0.0.1:5173
```

生产构建与预览：

```bash
npm run build      # 输出 dist/index.html
npm run preview -- --host 127.0.0.1 --port 4173
```

质量检查：

```bash
npm run typecheck
npm run lint
npm run build
```

## 演示账号

演示口令统一为 `demo1234`，登录页可点击账号卡片自动填充。也可以手动输入边界账号 `guyan`（单组织）、`suhe`（无组织）。

| 角色 | 用户名 | 姓名 | 默认落点 |
| --- | --- | --- | --- |
| 起草人 | `chenxiao` | 陈晓 | `/workbench` |
| 评审人 | `linlan` | 林岚 | `/tasks?type=REVIEW` |
| 审批人 | `zhouzheng` | 周正 | `/tasks?type=APPROVAL` |
| 用印管理员/签署负责人 | `hejing` | 何静 | `/tasks?type=SIGN` |
| 归档处理人 | `zhaomin` | 赵敏 | `/tasks?type=ARCHIVE` |
| 履约负责人 | `wutong` | 吴桐 | `/tasks?type=PERFORMANCE` |
| 管理员 | `admin` | 系统管理员 | `/admin/members` |

顶栏（移动端在用户菜单内）提供**演示角色切换器**，切换后菜单、KPI、任务与操作按钮随权限变化。切换器仅用于演示，不构成真实鉴权；真实系统必须由服务端做权限与数据范围校验。

## Mock 范围与边界

- 数据访问统一收敛到 `src/api`（typed client + endpoints）；`src/mocks` 提供 mock adapter、内存数据库与种子数据。页面与组件不直接引用 mock 常量。
- mock 数据写入浏览器 `sessionStorage`（`mf3.mock.db.v1`），刷新后保留；登录会话存 `mf3.session.v1`；演示配置存 `mf3.demo.config.v1`。这些均只包含虚构演示数据，不含令牌或真实个人信息。
- 左下角“演示工具”支持延迟（0/300/1500ms）、强制错误（ERR-5000/4030/4093/4040/4091）、离线模拟、重置演示数据与渲染异常演练。认证与演示工具端点不受故障/离线注入影响，避免无法退出故障状态；离线时顶部显示全局横幅并禁用提交类按钮。
- 文件上传只登记元数据，仅允许 `.doc/.docx/.pdf`，单文件上限 20MB；预览与下载为安全占位，不读取真实内容。删除为软删除，默认过滤，可切换“显示已删除”。
- 合同正文为演示纯文本：起草页提供“编辑器/表单”双视图，编辑器内左侧可编辑正文、右侧实时预览；正文初始内容由表单字段、模板摘要与履约计划生成并随草稿保存，不做 Word/PDF 文本解析，也不渲染 HTML。
- 模板/条款/范本库的“新建/编辑/启停/批量导入/导出”为演示能力：起草人与管理员可操作，其他业务角色只读；导入/导出仅返回模拟结果，不读取或生成真实文件。
- 合同比对为静态差异样例，不包含真实文本差异算法；历史版本“比对”会携带 `targetVersionNo` 参数。
- 发起评审/审批前按合同类型、组织和数据项匹配已发布主流程：无匹配返回 `ERR-4220`、多匹配返回 `ERR-4223`，并在弹窗列出候选；DRAFT 仅在流程未启用评审或为重提 vN+1 时允许直接审批。
- 线下签署为“用印登记 → 签署确认”两个独立动作：用印表单只提交一次，签署确认完成后才进入 `SIGN_COMPLETED`。
- 未实现（二期/待确认）：框架合同、订单起草、批量起草/评审/审批、电子签、电子归档自动回传、Agent 字段提取、付款审批流、合同变更页面、外部分享页、真实文件预览、真实后端接口。

## 页面与路由

- `/login` 登录
- `/workbench` 工作台（KPI、最近合同、待办、快捷入口、阶段分布；管理员为管理统计）
- `/contracts` 我的合同（阶段 Tab、筛选、排序、分页、移动端卡片）
- `/contracts/new`、`/contracts/:id/draft` 合同起草
- `/contracts/:id` 合同详情（正文/表单/附件/评审/审批/签署/归档/履约/留言/历史版本）
- `/contracts/:id/review|approval|sign|archive|performance` 各阶段办理页
- `/contracts/:id/compare` 合同比对
- `/tasks` 任务中心、`/messages` 消息中心
- `/library/templates|clauses|samples` 模板/条款/范本库及新建、编辑
- `/admin/*` 管理后台：成员、组织、角色、相对方、合同类型、履约类型、字段池、表单、流程配置与基础流程编辑器
- `/403`、`*` 403/404

## 目录结构

```text
apps/web/
├─ src/
│  ├─ api/          # typed client、endpoints、错误映射
│  ├─ mocks/        # adapter、内存 DB、种子数据
│  ├─ domain/       # 状态机、权限、金额、格式化、表单 schema（纯函数/常量）
│  ├─ contexts/     # 认证、Toast、演示工具
│  ├─ layouts/      # AppShell、Sidebar、Topbar、AuthLayout
│  ├─ components/   # UI、反馈、布局、业务、开发工具
│  ├─ pages/        # 12 组页面与子页
│  ├─ router/       # 路由、守卫、懒加载
│  └─ styles/       # tokens.css、global.css
├─ dist/            # 构建产物（npm run build）
├─ package.json / package-lock.json
└─ vite.config.ts
```

## 关键实现说明

- **权限门禁**：`src/domain/capabilities.ts` 的 `evaluateAction()` 统一计算动作可见/启用与原因；mock 端独立校验权限、状态与数据范围。
- **状态机**：合同状态、Tab 映射、默认落点集中在 `src/domain/contractStatus.ts`；审批/签署/归档/履约写操作在 mock handler 中按状态迁移，非法迁移返回 `ERR-4094`。
- **流程匹配**：`src/mocks/adapter.ts` 按已发布 `bizType=CONTRACT` 流程与阶段/条件匹配；审批节点与处理人来自流程快照，不使用固定默认人。
- **冲突与离线**：草稿保存遇到 `ERR-4093` 弹出“重新加载/保留我的修改”；离线由 `NetworkStatusContext` 统一驱动横幅与提交禁用。
- **金额口径**：含税计划金额；不含税 = round(计划金额 ÷ (1+税率), 2)；税额 = 计划金额 − 不含税；使用 decimal.js，禁止浮点运算业务金额。
- **文件**：`FileUploader` 校验类型/大小并模拟进度，mock 只保存元数据；软删除文件展示徽标且禁用预览/下载。
- **可访问性**：跳过导航、单一 h1、语义化地标、表格 caption/scope/aria-sort、Tabs 方向键、弹窗焦点陷阱/Esc/焦点返回、表单 label/aria-invalid/错误摘要、Toast aria-live、减弱动画。
- **响应式**：桌面 240px 侧边栏、平板 72px 图标栏、移动端抽屉；1440/1024/390 三档均无页面级横向滚动（表格在容器内滚动或移动端卡片化）。

## 已知限制

1. 无真实后端、接口联调、身份系统、文件存储或预览服务；所有“通过/完成”均为 mock 交互结果，不代表线上验收。
2. 预览/下载、合同比对、模板批量导入导出与正文文本解析均为演示占位。
3. 管理后台为“列表 + 表单 + 保存反馈”的基础骨架，流程编辑器非 BPMN 画布；拖拽表单设计器为 P1。
4. 二期能力与 P1 页面（变更、外部分享、Agent）未实现，直接访问相关路径返回 404。
5. 浏览器建议 Chrome/Edge 最近两个大版本；未验证 Safari/Firefox。
6. 仓库 `test` 的 `main` 仅有产品文档，本应用为本次新增的一期前端实现。

## 构建产物

`npm run build` 生成 `apps/web/dist/index.html` 与静态资源。Vite preview / 静态服务器需启用 SPA fallback，直接刷新 `/contracts/CT-2026-0001` 等子路由也应返回 `index.html`。

本仓库为便于离线预览，`apps/web/dist/` 已随提交提供；如仓库规范要求构建产物不入库，可删除该目录并改为发布流水线构建。
