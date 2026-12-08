# MF3 合同管理系统 · 详细设计说明书

| 项目 | 内容 |
| --- | --- |
| 文档编号 | DES-MF3-001 |
| 文档版本 | v0.3（第 2 轮返工修订：R2-01；保留首轮 R1-01..R1-05 修复） |
| 文档状态 | 已按第 2 轮 `review.md` 修复 R2-01，待复评、待人工验收；**未实现、未构建、未执行任何测试** |
| 平台工作项 | issue-1796701391409822454 |
| 需求来源 | `requirement.md` v0.1（REQ-MF3-001，2026-12-08），其上游为《MF3 合同管理系统产品需求文档》v0.1 转录的 28 条 FR |
| 本节点 | 产品-方案设计（design） |
| 本节点交付物 | `design.md`（本文件） |
| 下游文档 | `review.md`、`delivery.md` |
| 归档位置 | `docs/requirement-1/`（由交付节点执行归档与 PR；本节点只写任务工作区） |
| 工作分支 | `feature/requirement-1-20261208-0343` → `main` |
| 裁决基线 | `decisions.md` 当前**无已生效裁决**；Q1–Q8 均为“待产品确认” |
| 信息边界 | 工作区无既有源码、原始操作手册、完整 PRD 附件、原型、接口文档、历史数据或线上环境 |

## 目录

- [0. 阅读约定、证据边界与设计立场](#0-阅读约定证据边界与设计立场)
- [1. D1 设计目标、范围、假设与约束](#1-d1-设计目标范围假设与约束)
- [2. D2 总体架构](#2-d2-总体架构)
- [3. D3 领域模型](#3-d3-领域模型)
- [4. D4 数据模型](#4-d4-数据模型)
- [5. D5 合同状态机](#5-d5-合同状态机)
- [6. D6 模块设计](#6-d6-模块设计)
- [7. D7 接口设计](#7-d7-接口设计)
- [8. D8 权限与审计](#8-d8-权限与审计)
- [9. D9 动态表单、字段池与模板](#9-d9-动态表单字段池与模板)
- [10. D10 流程配置引擎](#10-d10-流程配置引擎)
- [11. D11 外部集成](#11-d11-外部集成)
- [12. D12 非功能设计](#12-d12-非功能设计)
- [13. D13 分期实施、迁移、发布切换与恢复](#13-d13-分期实施迁移发布切换与恢复)
- [14. D14 风险与待确认（Q1–Q8 逐条映射）](#14-d14-风险与待确认q1q8-逐条映射)
- [15. D15 追踪矩阵](#15-d15-追踪矩阵)
- [附录 A. 设计决策登记（DD）](#附录-a-设计决策登记dd)
- [附录 B. 设计假设登记（DS）](#附录-b-设计假设登记ds)
- [附录 C. 页面清单与路由](#附录-c-页面清单与路由)
- [附录 D. 文档自检与变更记录](#附录-d-文档自检与变更记录)

---

## 0. 阅读约定、证据边界与设计立场

### 0.1 文档目的与读者

本文件是 `requirement.md` 的**详细设计落地文档**，读者为后端、前端、测试、运维、安全与产品评审人。目标是让研发可以直接据此拆分任务、建表、定义接口、实现状态机与流程引擎，并让测试可以把 `AC-xx-yy` 映射到可观察的系统行为。

本文件**不是**需求复述：每个 FR 都在第 15 章给出设计章节、模块、接口、表与验证点；每个状态迁移都给出事件、守卫、动作与副作用；每个配置项都给出取值、默认、冲突裁决与在途影响；每个接口都给出方法、路径、请求/响应契约、幂等与权限校验点。

### 0.2 证据边界（必须遵守）

1. **未实现、未验证**：本文件没有配套代码、构建产物、部署环境或测试报告。文中所有“系统应……”均为设计规格，不代表已实现或已通过。`requirement.md` 的 213 条 AC 仍为**未执行的测试规格**。
2. **无原始资料核对**：工作区未提供《MF3 操作手册》原文、完整 PRD 附件、原型或既有系统。本设计只能依据 `requirement.md` 转录的 28 条 FR、角色、状态与场景，不能声称与原始手册逐字一致。
3. **不虚构外部事实**：电子签厂商、邮件服务商、外部相对方数据源、Agent 模型能力、文件预览组件均以**可替换适配层**描述；不写具体厂商名、接口地址、密钥、账号、内网域名或真实个人信息。
4. **不虚构裁决**：`decisions.md` 明确当前无已生效裁决。本文对 Q1–Q8 的取值一律标注「**设计默认（未确认）**」，只用于让设计可落地；不得被下游当作产品确认或验收依据。若后续出现 `D-xx` 已生效裁决，以裁决为准并在第 14 章标注覆盖关系。
5. **不把建议当承诺**：性能、容量、可用性、保留期、文件上限等数值均来自 `requirement.md` §10 的**建议默认值（待 Q8 确认）**，本文沿用并标注，不作为合同承诺或验收结论。
6. **本轮返工范围**：已读取第 1 轮、第 2 轮 `review.md` 与 `decisions.md`（仍无已生效裁决）。上一轮 `review.md` 已判定 R1-01..R1-05 关闭；本轮**只修复第 2 轮新增阻断 R2-01（变更单审批拒绝/撤回后的重提状态迁移缺口）及其直接回归**，并同步 N-07（fast-track 幂等分支）与 N-08（FR-04 追踪行）。逐条修改位置与自检证据见 §0.6、§0.6.6 与 §15.2.2；未新增业务口径，未把 Q1–Q8 写成已确认。

### 0.3 与 `decisions.md` 的关系

| 事项 | 当前状态 | 本文处理 |
| --- | --- | --- |
| 已生效裁决 | 无 | 不引用任何“已确认”业务口径 |
| Q1 框架/订单/批量范围 | 待产品确认 | 按“核心链路 MVP、批量仅保留配置位”设计，标注 DS-01 |
| Q2 变更资格/合并/重提状态 | 待产品确认 | 按“已签署至履约中可变更、中止合同仅终止/解除快速生效、变更单独立、拒绝/撤回回评审完成”设计，标注 DS-02 |
| Q3 流程匹配/在途/触发 | 待产品确认 | 按“优先级评分、无匹配阻止、实例快照、节点完成触发”设计，标注 DS-03 |
| Q4 签署退回重提 | 待产品确认 | 按“拒绝/撤回回待签署、选节点退回本阶段继续”设计，标注 DS-04 |
| Q5 电子签/回传/验证码/智能审查 | 待产品确认 | 厂商中立适配层、验签+事件幂等+哈希校验、6 位/24h/5 次、审查仅辅助，标注 DS-05 |
| Q6 Agent 范围/复核 | 待产品确认 | 结构化字段、不静默覆盖、逐项确认、失败回退，标注 DS-06 |
| Q7 金额/履约/提醒 | 待产品确认 | 含税反算、逐行舍入、实际金额累计、确认结束、按天提醒，标注 DS-07 |
| Q8 文件/导入/删除/NFR | 待产品确认 | 100MB 白名单、部分成功、逻辑删除+引用阻止、§10 默认指标，标注 DS-08 |

> 本文**不新增、不改写、不合并** `decisions.md` 的任何内容。设计默认值登记在附录 B（DS），与裁决记录物理分离，避免混淆。

### 0.4 编号约定

| 前缀 | 含义 | 示例 |
| --- | --- | --- |
| `D1..D15` | 任务书第 8 节要求的设计维度 | `D5` 状态机 |
| `DD-xx` | 本文做出的**技术设计决策**（非业务裁决） | `DD-03` 自研声明式流程运行时 |
| `DS-xx` | 本文采用的**未确认设计假设**（对应 Q/A） | `DS-07` 含税反算 |
| `INV-xx` | 领域不变量 | `INV-06` 同一合同仅一个活动评审轮次 |
| `EVT-xx` | 领域事件 | `EVT-12` 评审完成 |
| `ERR-xxxx` | 接口错误码 | `ERR-4091` 任务已被处理 |
| `PAGE-xx` | 前端页面 | `PAGE-05` 评审工作台 |
| `JOB-xx` | 后台任务 | `JOB-03` 电子签对账 |
| `TBL` | 数据库表（正文直接写表名） | `biz_contract` |
| `AC-xx-yy` | 需求验收项（**未执行**） | `AC-08-05` |
| `FR-xx` | 功能需求 | `FR-27` |

### 0.5 术语与口径

沿用 `requirement.md` §4 术语表。本文补充以下实现口径：

| 术语 | 实现口径 |
| --- | --- |
| 阶段实例 | 一次评审/审批/签署/归档/履约处理过程；同一合同同一阶段同一时刻最多一个活动实例 |
| 轮次 | 评审阶段的第 n 次评审；轮次号在合同内单调递增，旧轮只读 |
| 节点实例 | 流程定义中一个用户任务的某一次到达（`visit_no` 区分退回后的再次到达） |
| 任务 | 分配给具体处理人的待办；同一节点实例+处理人最多一条活动任务 |
| 配置快照 | 实例启动时固化的规则版本、节点、条件、取人结果；在途实例不随配置变更 |
| 业务键 | 用于幂等的自然键，如 `contractId + stage + roundNo/nodeKey` |
| 软删除 | `deleted_at` 非空；列表默认过滤，唯一约束使用部分索引 |
| 作废 | 业务状态 `CANCELLED`，与软删除不同；作废后仍可按权限查询与审计 |
| 变更生效 | 变更单到达 `EFFECTIVE`，生成原合同新版本或改变原合同法律状态 |

### 0.6 评审返工处理索引（R1-01..R1-05、R2-01）

> 本节是返工证据索引，不替代正文。评审编号沿用 `review.md` 原编号（第 1 轮 R1-01..R1-05、第 2 轮 R2-01），不新开重复编号。所有修改均为**设计文档修改**，未执行代码、迁移、接口或线上验证。

| 评审编号 | 问题摘要 | 本轮修改位置（章节 / 行级锚点） | 自检证据 |
| --- | --- | --- | --- |
| R1-01 | 成员仅单 `org_id`，无法多组织切换与按组织授权 | §3.2（`Member` 聚合）、§3.4（INV-31/INV-32）、§4.2.1（`sys_member`/`sys_member_org`）、§4.3（新增 `sys_member_org` DDL）、§6.2.1（组织选择/切换）、§6.8（成员组织维护）、§7.1（`X-Org-Id`）、§7.4.1（`/auth/me`、`/contracts`）、§7.4.10（成员组织 API）、§7.5.1、§8.2（会话组织版本）、§8.4（`:orgIds`/`:currentOrgId` 来源）、§9.11（模板组织授权）、§13.4/§13.5（迁移顺序）、§13.7.1（切换/恢复）、§15.1（FR-01/FR-20） | §0.6.1 |
| R1-02 | 评审意见更新与 CT-06“任务 PENDING”矛盾 | §5.3（CT-06 拆分 + CT-06A）、§5.5.1（参与人状态）、§5.5.2（RR-02/RR-02A）、§6.3（更新守卫）、§7.4.4（`PUT opinions` 守卫）、§7.7（校验点）、§15.2.1（AC-06-06） | §0.6.2 |
| R1-03 | `allow_partial` 未进入履约办理守卫 | §4.2.5（字段语义）、§5.9（PF-02 守卫与公式）、§6.6（办理/配置规则）、§6.8（履约类型配置）、§7.3（`ERR-4232`）、§7.4.8（登记接口）、§9.3（金额/比例口径）、§15.1（FR-15/FR-22）、§15.2.1（AC-15-02/AC-22-05） | §0.6.3 |
| R1-04 | 变更文件缺少版本关联，历史文件谱系不可还原 | §3.2（`ChangeOrder` 聚合）、§3.4（INV-33）、§4.2.2（`biz_change_file.change_version_id`）、§4.3.1（新增 `biz_change_file` DDL/版本生命周期）、§5.10（CH-01/CH-02/CH-03）、§6.2.2（版本与文件）、§7.4.3（版本/文件接口）、§13.7.1（切换/恢复）、§15.1（FR-04）、§15.2.1（AC-04-02/AC-04-06） | §0.6.4 |
| R1-05 | 变更单签署跳过 `PENDING_SIGN` 且无拒绝/撤回迁移 | §5.10（状态图 + CH-08/CH-08A/CH-08B/CH-08C/CH-09/CH-09A/CH-10/CH-11 + 映射表）、§6.2.2（状态对齐）、§7.4.7（发起/重发接口）、§13.7.1（切换/恢复）、§15.2.1（AC-11-03/AC-11-04） | §0.6.5 |
| R2-01 | 变更单审批拒绝/撤回后回到 `REVIEW_COMPLETED`，但 CH-02/CH-03 仅接受 `DRAFT`，重提路径不可达；`POST /changes/{id}/versions` 未定义状态效果与活动实例守卫 | §5.10（状态图 + 新增 CH-02A + CH-02/CH-03/CH-07 守卫 + 版本生命周期）、§5.11（并发重提）、§6.2.2（重提版本与双版本一致性）、§7.4.3（`POST /changes/{id}/versions` 契约）、§15.1（FR-04）、§15.2.2（V-R2-01-a..e） | §0.6.6 |

#### 0.6.1 R1-01 自检要点（多组织）

1. `sys_member_org` 为**唯一权威**组织归属；`sys_member` 不再保存单个 `org_id`，消除“双写无约束”。
2. `orgIds` 来源唯一：`sys_member_org WHERE member_id=:uid AND status='ACTIVE'`；`currentOrgId` 由请求头 `X-Org-Id` 指定并必须在 `orgIds` 内，缺省取 `is_primary=true` 的行。
3. 起草页：`orgIds.size()==1` 隐藏选择器；`>1` 显示并只允许在 `orgIds` 内切换；切换后按目标 `orgId` 重算模板授权（`USER/ROLE/ORG` 并集），合同 `org_id` 取提交时的 `X-Org-Id`。
4. 数据库层可证明：同一成员多条组织关系；`uk_member_primary(member_id) WHERE is_primary AND status='ACTIVE'` 保证至多一个主组织；`status='ACTIVE'` 才参与授权与数据范围。
5. 迁移/兼容：新增表按 §13.4 第 3 步建表并回填；若预发布库存在 `sys_member.org_id`，先双写回填，N+1 版本再删除旧列（§13.5）。

#### 0.6.2 R1-02 自检要点（意见更新）

1. `SUBMIT_OPINION`（CT-06 / RR-02）仅处理**首次提交**，要求任务 `PENDING`，动作把任务置 `DONE`。
2. `UPDATE_OPINION`（CT-06A / RR-02A）为独立事件：要求轮次 `ACTIVE`（未定稿）、参与者 `SUBMITTED`、意见属于本人；**不要求任务 PENDING**，不改任务状态，只追加意见历史并递增 `version`。
3. 三个落点（CT-06A、RR-02A、`PUT /reviews/{roundId}/opinions/{opinionId}`）使用同一守卫文本；定稿后按轮次只读拒绝，`allow_edit_after_finalize` 不放宽意见更新。
4. 可观察断言：首次提交成功；二次更新成功且历史 +1；定稿后更新被拒绝；任务不重复创建/关闭。

#### 0.6.3 R1-03 自检要点（部分完成）

1. `allow_partial` 是履约类型级开关；办理守卫按 `declaredRatio` 与 `computedRatio` 判定，不依赖前端是否渲染理由字段。
2. `allow_partial=false` 且任一比例 `<1` → `ERR-4232` 拒绝；`allow_partial=true` 且比例 `<1` 且 `reason` 为空 → `ERR-4230`；`=100%` 或手动完成不受该开关影响。
3. 管理端关闭开关后，办理页不显示理由字段；服务端仍拒绝绕过前端的部分完成请求。
4. 可观察断言：关闭时 50% 被拒、100% 成功；开启时 50% 无理由被拒、有理由成功；累计与记录一致。

#### 0.6.4 R1-04 自检要点（变更文件版本）

1. `biz_change_file.change_version_id` 非空，文件行**恰好属于一个变更版本**；当前文件列表 = 当前版本视图，历史版本按 `change_version_id` 查询。
2. 创建变更单即生成 `v1(DRAFT)`；提交时 `v1` 转 `SUBMITTED`（阶段完成后按 §4.4 置 `IMMUTABLE`）；再次编辑/重提时经 CH-02A 从上一提交版本复制生成 `v2(DRAFT)`，旧版本文件集合不变。
3. 方式切换只在**当前 DRAFT 版本**内标记 `inactive_for_type`，不删除文件；切回时清除该标记。已提交版本上的标记不再变化。
4. 评审/审批/签署/归档实例的 `version_id` 必须指向已 `SUBMITTED` 的变更版本；DRAFT 版本不能启动阶段实例。
5. 可观察断言：审批拒绝后经 CH-02A 生成 v2；v1 附件 A、v2 附件 B 时，按 v1 查询仍只返回 A 且哈希/显示名不变；原合同主文件版本不变。

#### 0.6.5 R1-05 自检要点（变更签署状态）

1. 变更单状态与签署实例（`biz_type=CHANGE_ORDER`）映射唯一：变更单 `PENDING_SIGN` ↔ 签署实例 `PENDING`；`SIGNING` ↔ `SIGNING`；`SIGN_COMPLETED` ↔ `COMPLETED`；拒绝/撤回后签署实例 `REJECTED/WITHDRAWN`，变更单回 `PENDING_SIGN`。**原合同状态在变更签署期间保持不变**，只有变更生效才按 §5.10.2 改变，避免已归档合同被回退为 `PENDING_SIGN`。
2. 不存在“跳过 `PENDING_SIGN`”的迁移；不存在无活动实例却显示 `SIGNING` 的状态。
3. 拒绝/撤回必须填原因；重新发起生成新签署实例，旧实例保留；`uk_si_active(biz_type,biz_id)` 保证不会并行两个活动实例。
4. 可观察断言：变更单审批通过发起签署后，变更单为 `PENDING_SIGN`、签署实例为 `PENDING`、原合同状态不变；办理后变更单 `SIGNING`；拒绝/撤回后回 `PENDING_SIGN` 且原因可查；重发后旧实例仍可查。

#### 0.6.6 R2-01 自检要点（变更重提版本）

1. 状态机新增 CH-02A `CREATE_CHANGE_VERSION`（别名 `REEDIT_CHANGE`）：`REVIEW_COMPLETED --CREATE_CHANGE_VERSION--> DRAFT`；只允许无活动阶段实例、当前版本为最新 `SUBMITTED/IMMUTABLE`、`If-Match` 匹配时执行。
2. `POST /changes/{id}/versions` 与 CH-02A 一一对应：在同一事务内复制当前已提交版本的 `change_type`/`form_patch`/`main_file_id` 指针与文件行生成 `vN(DRAFT)`，置 `current_version_id=vN`、`biz_change_order.status=DRAFT`、`version=version+1`，写审计；旧版本文件行不修改、不删除。
3. 重提后 `vN` 为唯一可编辑版本；`PUT /changes/{id}` 只改 DRAFT 版本；`POST /changes/{id}/submit` 将 `vN` 置 `SUBMITTED` 并由新阶段实例引用；历史终态实例仍引用旧版本，但**任何活动实例引用的版本必须等于 `current_version_id`**（INV-36）。
4. 活动实例存在时调用 `POST /versions` 返回 `ERR-4092` 且不产生新版本；非 `REVIEW_COMPLETED` 返回 `ERR-4094`；版本冲突返回 `ERR-4093`；对已 `SUBMITTED/IMMUTABLE` 版本直接 `PUT` 返回 `ERR-4221`。
5. 可观察断言：审批拒绝 → 创建 v2 → 编辑 → 提交 → 新阶段实例（评审或审批，按主流程）`version_id=v2`；v1 文件集合/哈希/显示名不变；原合同主文件版本不变；活动实例存在时创建 v2 被拒绝。

> 非阻断同步（N-07/N-08）：N-07 的 fast-track 幂等分支已在 §6.2.2 生效第 4 条收敛（标准路径 `ARCHIVING` 与 fast-track 路径 `APPROVAL_COMPLETED + fast_track` 互斥条件更新）；N-08 已在 §15.1 FR-04 行补 `POST /changes/{id}/versions` 与 `GET /changes/{id}/versions/{versionId}/files`。二者均为设计内部一致性修复，不改变 Q2/Q3 的待确认状态，也不构成已实现/已验证证据。

---

## 1. D1 设计目标、范围、假设与约束

### 1.1 设计目标

| 编号 | 目标 | 可判定的设计结果 |
| --- | --- | --- |
| DG-01 | 支撑合同全生命周期 | 起草→评审→审批→签署→归档→履约的每个阶段都有状态、实例、待办、权限、审计与回退路径；可从任一详情追溯版本与意见 |
| DG-02 | 配置驱动、少发版 | 表单、字段、合同类型、履约类型、模板、条款、范本、主流程、评审/审批/签署/归档规则均可在后台配置并版本化；新配置只影响新实例 |
| DG-03 | 流程行为可判定、可解释 | 规则匹配有评分与冲突阻断；会签/或签、无人停留/跳过、条件跳过、退回/撤回均有守卫与动作；匹配结果与取人结果写入快照 |
| DG-04 | 权限默认拒绝、四层取交集 | 功能权限 ∩ 数据范围 ∩ 节点权限 ∩ 字段权限；外部分享独立隔离；服务端为最终边界 |
| DG-05 | 全过程可审计 | 关键动作写只读审计日志；业务进程、流程动作、文件下载、外部访问均可检索；审计与业务事务同事务落库 |
| DG-06 | 可演进 | 模块化单体起步，按域拆分；电子签/邮件/Agent/预览均为适配层；批量、框架合同、订单保留扩展位但不纳入 MVP |

### 1.2 设计范围与 MVP 边界

范围基线为 `requirement.md` §3.1 的 8 个域、28 条 FR。按 Q1 的**设计默认 B（未确认）**，MVP 边界如下：

| 能力 | MVP | 设计处理 | 依据 |
| --- | --- | --- | --- |
| 单合同起草/评审/审批/签署/归档/履约 | 纳入 | 全链路状态机、流程引擎、待办与审计 | FR-01–FR-15 |
| 合同变更（补充/中止/终止/解除/表单变更） | 纳入 | 独立变更单聚合 + 阶段实例复用 + 生效动作 | FR-04、DS-02 |
| 模板/条款/范本 | 纳入 | 模板版本、字段绑定、授权、发布、附件模板 | FR-16–FR-19 |
| 管理后台与动态表单 | 纳入 | 组织/成员/角色、相对方、类型、字段/表单 | FR-20–FR-23 |
| 主流程与四类阶段规则 | 纳入 | 声明式定义 + 版本 + 快照 + 运行时 | FR-24–FR-28 |
| 外部分享评审 | 纳入（可开关） | 分享令牌+验证码+外部会话+内外隔离 | FR-07、DS-05 |
| 电子签 | 纳入（适配层） | 厂商中立 SPI、提交/回调/重试/对账 | FR-11/12、DS-05 |
| Agent 辅助 | 纳入（可开关，P2） | 意图/槽位/字段提取建议，人工确认后落库 | FR-03、DS-06 |
| 智能审查与条款检索 | 纳入（可开关，P2） | 辅助建议与检索；不自动改写；人工确认后应用；不做模型训练与准确率承诺 | FR-06、Q5 |
| 框架合同、订单起草 | 不纳入 | 合同类型/字段保留扩展位；不建额度、订单、扣减模型 | Q1 |
| 批量起草/批量评审/批量审批 | 不纳入业务实现 | 主流程定义保留批量节点占位；菜单默认关闭；接口返回 `ERR-5090` | Q1、FR-24 |
| 外部系统回传（电子签除外） | 不纳入 | 不定义 ERP/财务/供应商接口 | Q1/Q5 |
| 财务付款、发票、结算 | 不纳入 | 履约类型“付款审批开关”仅触发内部审批实例，不对接财务 | FR-22、DS-07 |
| 关联任务自动完成履约 | 不纳入 | 履约完成只由负责人登记或起草人确认 | Q1 |
| 移动端原生/离线 | 不纳入 | 桌面浏览器（Chrome/Edge 最近两个大版本） | Q8 |
| SSO/组织架构自动同步 | 不纳入 | 本地账号 + 后台维护/批量导入；预留 OIDC 适配位 | Q8 |
| 历史数据迁移 | 不纳入 | 新系统；仅设计配置初始化顺序（§13.4） | 工作区无数据源 |
| 多语言 UI | 不纳入 | 字段级“国际化文本”是字段能力，不是界面语言切换 | FR-23 |

### 1.3 设计原则

1. **单一事实来源**：合同状态只由 `biz_contract.status` 承载；变更单状态在 `biz_change_order.status`；不允许两处各写一份“合同状态”。
2. **先守卫、后动作**：所有状态迁移先校验状态、实例、权限、配置、版本号，再执行写操作；失败不产生半成品。
3. **业务与流程分离**：`wf_*` 只负责节点、任务、流转；业务表保存评审轮次、审批意见、签署方、归档文件等语义数据；两者用 `biz_type + biz_id + process_instance_id` 关联。
4. **配置即数据、发布即版本**：表单、流程、模板、规则发布后不可原地修改；修改生成新版本；实例启动写快照。
5. **默认拒绝**：没有显式授权即拒绝；前端隐藏不是安全边界；每个写接口都要有服务端权限校验点。
6. **幂等优先**：所有提交类接口支持 `Idempotency-Key`；所有外部回调按事件 ID 去重；所有状态推进用条件更新。
7. **异步最终一致**：业务事务内写业务表 + Outbox + 审计；消息、邮件、电子签提交在事务提交后由 Worker 执行；失败可重试、可对账。
8. **可回退**：拒绝/退回/撤回/终止都有明确目标状态与待办关闭规则；发布切换用功能开关与版本化迁移，可回滚。
9. **最小敏感数据**：手机号、邮箱等按最小化采集、脱敏展示、授权下载；日志不写完整敏感值。
10. **文档即契约**：本文件的表、接口、状态、错误码是研发与测试的共同契约；变更需同步更新追踪矩阵。

### 1.4 约束

| 编号 | 约束 | 影响 |
| --- | --- | --- |
| CST-01 | 无既有代码与数据库 | 从零建库；所有表、接口、迁移脚本均需新建 |
| CST-02 | 无原始手册/完整 PRD | 细节以 `requirement.md` 为准；超出部分标假设，评审需人工确认 |
| CST-03 | 中国大陆企业合同场景 | 默认 `Asia/Shanghai`、人民币、自然日；金额 2 位小数 |
| CST-04 | 电子签厂商未定 | 必须适配层；不得把厂商字段写入核心领域模型 |
| CST-05 | 外部相对方数据源未定 | 适配层 + 手工兜底；不得虚构数据源字段 |
| CST-06 | Agent 能力未定 | 只做“建议 + 人工确认”；不得承诺准确率 |
| CST-07 | 文件预览组件未定 | 预览失败降级下载；不得把预览作为唯一路径 |
| CST-08 | 当前无已生效裁决 | Q1–Q8 全部按设计默认推进，评审不得把默认当确认 |

### 1.5 设计假设

本文采用 `requirement.md` §13.1 的 A-01–A-28 作为需求级假设，并新增以下**设计级假设**（均未确认，登记于附录 B）：

| 编号 | 设计假设 | 若不成立的影响 |
| --- | --- | --- |
| DS-01 | MVP 为单合同核心链路；批量/框架/订单仅保留配置位 | 范围、表结构、接口与工期需扩展 |
| DS-02 | 变更资格默认 `SIGN_COMPLETED`/`ARCHIVING`/`ARCHIVED`/`PERFORMING`；履约完成与终态默认禁止；变更单独立编号；表单变更以字段级补丁合并，法律文本作为独立变更文件关联，不替换原主文件 | 变更入口、版本合并、法务审计链需重设计 |
| DS-03 | 流程匹配采用“适用范围 + 条件数量 + 显式优先级 + 生效时间”评分；同分阻断；无匹配阻断；实例快照 | 流程冲突处理、在途行为与配置校验需调整 |
| DS-04 | 签署拒绝/撤回回到 `PENDING_SIGN` 并结束当前实例；选节点退回在同一实例内回到允许的签署节点 | 签署状态与待办需重设计 |
| DS-05 | 电子签厂商中立；验签 + 事件 ID 幂等 + 文件哈希；外部分享 6 位数字、24h、5 次失败锁定；智能审查仅辅助 | 集成契约、安全参数、合规披露需调整 |
| DS-06 | Agent 仅支持文本/数字/日期/单选/金额/相对方名称等结构化字段；默认不覆盖已有值；逐项确认 | 提取范围、复核 UI、验收样本需调整 |
| DS-07 | 计划金额为含税；税额 = ROUND(金额 × 税率 ÷ (1+税率), 2)；不含税 = 金额 − 税额；逐行舍入、尾差调至最后一行；部分完成按实际金额累计 | 金额展示、对账、履约完成判定需调整 |
| DS-08 | 单文件 ≤100MB；白名单 PDF/DOC/DOCX/XLS/XLSX/PNG/JPG；ZIP ≤500MB；批量导入部分成功；逻辑删除+引用阻止；NFR 采用 §10 默认值 | 上传、导入、删除与验收阈值需调整 |
| DS-09 | 单企业部署（非多租户 SaaS）；组织用数据范围隔离；预留 `tenant_id` 但不启用 | 若做 SaaS，所有表与权限需加租户维度 |
| DS-10 | 合同编号格式 `HT-{orgCode}-{yyyyMM}-{6位流水}`；变更单 `BG-...`；编号全局唯一、不复用 | 编号规则、迁移与对外对接需调整 |
| DS-11 | 电子签完成后默认自动归档并跳过人工审核节点；可通过归档规则 `electronic_auto_complete=false` 改为人工审核 | 电子归档时效与审核合规需调整 |
| DS-12 | 审批拒绝/撤回一律回到 `REVIEW_COMPLETED`；直接审批且从未评审的合同以 `current_round_no=0` 标注“未评审”，不新造回退状态 | 状态回退与重提路径需调整 |
| DS-13 | 履约合同级结束需确认；存在未完成计划时允许结束但需二次确认与原因；不自动结束 | 结束限制与提醒需调整 |
| DS-14 | 同一原合同默认只允许一个活动变更单；并行变更需显式配置放开 | 变更并发与合并冲突需调整 |
| DS-15 | 附件模板、模板正文编辑以 DOCX/HTML 为主；PDF 模板视为静态正文，不支持插入字段 | 模板能力与预览需调整 |

### 1.6 与 PRD/需求基线的差异（设计定稿点）

`requirement.md` §6.1 明确“具体持久化枚举、子状态与事件名由 design.md 给出”。本文做以下定稿，均属设计层，不改变业务意图：

| 编号 | 需求基线表述 | 本文设计 | 理由 |
| --- | --- | --- | --- |
| DIF-01 | §6.1 将 `CHANGE_DRAFT`、`CHANGED` 与主链路状态并列 | `CHANGE_DRAFT` 归入 `biz_change_order.status`；`CHANGED` 为合同“已变更”派生标记（`changed_version_no`），不作为合同主状态 | 变更单是独立聚合；合同在变更生效后仍可能处于履约中，不能丢失主阶段 |
| DIF-02 | `SUSPENDED`/`TERMINATED`/`RESCINDED` 为合同状态 | 保留为合同主状态；由变更生效事件进入；进入前终止活动阶段实例并关闭待办 | 与“中止/终止/解除后不得继续签署、归档、履约”一致 |
| DIF-03 | “无意见”模式允许空意见，需点击“修改合同”才进入编辑 | 用 `review_rule.no_opinion_mode` + 前端 `editUnlocked` 会话态；服务端在未解锁时拒绝正文/表单写接口 | 把页面交互变成可服务端判定的守卫 |
| DIF-04 | 审批拒绝后回到评审完成 | 拒绝/撤回一律回 `REVIEW_COMPLETED`；若合同从未评审（直接审批），以 `current_round_no=0` 派生“未评审”标识，不新造回退状态 | 遵循原文状态语义，同时让详情可解释 |
| DIF-05 | 电子签完成后自动归档 | 默认自动归档并跳过人工审核；可配置为进入归档审核 | 满足“自动归档”，同时保留合规审核配置 |
| DIF-06 | 批量节点出现在主流程默认节点 | 定义中保留 `BATCH_*` 占位节点，运行时 `enabled=false`，菜单与接口拒绝 | 不实现批量业务，但配置层可见、可演进 |
| DIF-07 | 文件/性能指标为建议值 | 设计按建议值实现为**可配置参数**，默认值可被 Q8 裁决覆盖 | 避免硬编码，便于验收调整 |
| DIF-08 | 合同状态“唯一活动阶段实例” | 用数据库部分唯一索引 + 服务层守卫双重保证；`SUSPENDED` 等终态先终止实例 | 并发下仍可判定 |

### 1.7 设计验收标准（供独立评审使用）

| 编号 | 检查项 | 通过标准 |
| --- | --- | --- |
| DAC-01 | 15 项设计维度 | D1–D15 均有实质内容，不是目录占位 |
| DAC-02 | 28 条 FR | 每条 FR 在第 15 章有章节/模块/接口/表/验证点 |
| DAC-03 | Q1–Q8 | 每条有设计默认、影响、决策人、最晚决策点、设计响应章节 |
| DAC-04 | 状态机 | 状态、事件、守卫、动作、终态、并发处理齐全；评审轮次/审批/签署/归档/履约/变更均有子状态机 |
| DAC-05 | 表结构 | 核心表有字段类型、主外键、唯一约束、索引；关键表有可执行 DDL |
| DAC-06 | 接口 | 资源清单覆盖 28 条 FR；有关键请求响应、错误码、幂等、并发、权限校验点 |
| DAC-07 | 权限 | RBAC+数据+节点+字段+外部分享五层；有角色矩阵与操作矩阵 |
| DAC-08 | 流程 | 匹配算法可计算、冲突可阻断、会签/或签/无人/条件跳过/退回/撤回可判定；有配置版本与快照 |
| DAC-09 | 外部集成 | 提交/回调/重试/对账/幂等/验签齐全；无虚构厂商 |
| DAC-10 | 非功能 | 性能容量估算、可用性、安全、兼容、可观测、备份恢复齐全 |
| DAC-11 | 分期与切换 | MVP 边界、里程碑、依赖、灰度、回滚、迁移顺序、恢复路径齐全 |
| DAC-12 | 证据边界 | 未声称实现/测试/验收通过；未泄露凭据；无绝对路径 |

---

## 2. D2 总体架构

### 2.1 系统上下文

```mermaid
flowchart LR
  subgraph 用户
    U1[起草人/经办人]
    U2[评审人/定稿人]
    U3[审批人]
    U4[签署/用印/归档/履约负责人]
    U5[管理员]
    U6[外部评审人]
  end

  SPA[Web 单页应用<br/>桌面浏览器]
  API[MF3 应用服务<br/>模块化单体]
  WK[异步 Worker<br/>Outbox/重试/对账]
  SCH[调度器<br/>提醒/超时/对账]
  DB[(PostgreSQL 16)]
  REDIS[(Redis 7)]
  MQ[(RabbitMQ)]
  OBJ[(S3 兼容对象存储)]
  PREV[文档预览/转换服务]
  ESIGN[电子签平台<br/>厂商中立适配]
  MAIL[邮件服务]
  AGENT[MeFLow Agent]
  SRC[外部相对方数据源]

  U1 --> SPA
  U2 --> SPA
  U3 --> SPA
  U4 --> SPA
  U5 --> SPA
  U6 --> SPA
  SPA --> API
  API --> DB
  API --> REDIS
  API --> MQ
  API --> OBJ
  API --> PREV
  API --> AGENT
  API --> SRC
  WK --> DB
  WK --> MQ
  WK --> OBJ
  WK --> ESIGN
  WK --> MAIL
  SCH --> DB
  SCH --> MQ
  ESIGN -->|回调| API
  MAIL -->|退信/事件| API
```

**边界说明**：

- 外部评审人不进入内部 SPA 路由；使用独立的 `/external/review/:token` 页面与 `/api/v1/public/*` 接口，服务端按分享会话隔离。
- 电子签平台只通过适配层交互；核心领域不出现厂商字段。
- Agent 只返回“意图/槽位/提取建议”，不直接写业务表；写操作由用户在业务页面确认后调用合同接口。

### 2.2 逻辑分层

```mermaid
flowchart TB
  subgraph 接入层
    A1[REST Controller<br/>鉴权/参数校验/幂等]
    A2[外部分享 Controller<br/>令牌/验证码/限流]
    A3[回调 Controller<br/>验签/事件去重]
  end
  subgraph 应用层
    B1[合同起草应用服务]
    B2[评审应用服务]
    B3[审批应用服务]
    B4[签署与归档应用服务]
    B5[履约应用服务]
    B6[模板/条款/范本应用服务]
    B7[管理后台应用服务]
    B8[流程配置与运行时服务]
  end
  subgraph 领域层
    C1[合同聚合]
    C2[评审聚合]
    C3[审批聚合]
    C4[签署聚合]
    C5[归档聚合]
    C6[履约聚合]
    C7[模板/条款/范本聚合]
    C8[表单/字段/流程定义聚合]
    C9[组织/角色/相对方/类型]
  end
  subgraph 基础设施层
    D1[Repository/MyBatis]
    D2[Outbox/消息]
    D3[文件存储/预览]
    D4[电子签/邮件/Agent/数据源适配]
    D5[审计/日志/指标/追踪]
  end
  A1 --> B1 & B2 & B3 & B4 & B5 & B6 & B7 & B8
  A2 --> B2
  A3 --> B4
  B1 --> C1
  B2 --> C2 & C8
  B3 --> C3 & C8
  B4 --> C4 & C5 & C8
  B5 --> C6
  B6 --> C7
  B7 --> C9 & C8
  B8 --> C8
  C1 & C2 & C3 & C4 & C5 & C6 & C7 & C8 & C9 --> D1
  B1 & B2 & B3 & B4 & B5 & B6 & B7 & B8 --> D2 & D3 & D4 & D5
```

**分层规则**：

1. Controller 不直接访问 Repository；只调用应用服务。
2. 应用服务负责事务边界、权限校验、幂等、事件发布；领域对象负责不变量。
3. 跨聚合只通过 ID 引用与领域事件协作；不在一个事务里修改两个聚合的“业务状态”，必要时用应用服务编排 + Outbox。
4. 基础设施适配器实现端口接口（文件、电子签、邮件、Agent、数据源），领域层不依赖具体厂商 SDK。

### 2.3 模块划分（与 8 个业务域对应）

| 模块 | 代码包建议 | 职责 | 对应域 |
| --- | --- | --- | --- |
| `contract-drafting` | `com.mf3.contract.drafting` | 合同创建、模板/上传、附件、表单、草稿、版本、比对 | 合同起草 |
| `contract-change` | `com.mf3.contract.change` | 变更单、原合同检索、变更方式、表单补丁、生效 | 合同变更 |
| `contract-review` | `com.mf3.contract.review` | 评审轮次、评审人、意见、定稿、新轮次、留言、外部分享 | 合同评审 |
| `contract-approval` | `com.mf3.contract.approval` | 审批实例、节点办理、转交/加签/退回/撤回/抄送 | 合同审批 |
| `contract-sign-archive` | `com.mf3.contract.sign`, `com.mf3.contract.archive` | 签署实例、用印登记、电子签、归档、加签 | 签署与归档 |
| `contract-performance` | `com.mf3.contract.performance` | 履约计划、完成记录、结束 | 合同履约 |
| `content-library` | `com.mf3.content` | 模板、条款、范本、分类、授权、发布 | 模板/条款/范本 |
| `admin-foundation` | `com.mf3.admin` | 成员、组织、角色、相对方、合同类型、履约类型 | 管理后台 |
| `form-engine` | `com.mf3.form` | 数据项、字段池、表单、字段类型/格式/校验 | 动态表单 |
| `workflow` | `com.mf3.workflow` | 主流程、阶段规则、匹配、运行时、任务 | 流程配置 |
| `platform` | `com.mf3.platform` | 文件、待办、消息、审计、Outbox、搜索、编号 | 通用能力 |

> 模块化单体：以上模块在同一个部署单元内，通过 Java 接口与领域事件交互；禁止跨模块直接访问对方 Mapper。未来可按 `contract-review`、`workflow`、`platform` 优先拆分为服务。

### 2.4 部署单元

```mermaid
flowchart TB
  LB[负载均衡/网关<br/>TLS/限流]
  subgraph 应用可用区
    API1[api-1]
    API2[api-2]
    API3[api-3]
    WK1[worker-1]
    WK2[worker-2]
    SCH[scheduler<br/>单活/租约]
  end
  subgraph 数据可用区
    PG[(PostgreSQL 主库)]
    PGR[(只读副本)]
    RD[(Redis 主从)]
    MQ[(RabbitMQ 镜像队列)]
    S3[(对象存储/多副本)]
  end
  PREV[preview-converter]
  SEARCH[(OpenSearch 可选)]
  LB --> API1 & API2 & API3
  API1 & API2 & API3 --> PG
  API1 & API2 & API3 --> PGR
  API1 & API2 & API3 --> RD
  API1 & API2 & API3 --> MQ
  API1 & API2 & API3 --> S3
  WK1 & WK2 --> PG
  WK1 & WK2 --> MQ
  WK1 & WK2 --> S3
  WK1 & WK2 --> SEARCH
  SCH --> PG
  SCH --> MQ
  API1 & API2 & API3 --> PREV
  PREV --> S3
```

| 部署单元 | 实例 | 职责 | 扩缩容 |
| --- | --- | --- | --- |
| `web` | 静态资源/CDN | SPA、外部评审页 | 水平 |
| `api` | ≥3 | REST、鉴权、事务、同步编排 | 无状态水平 |
| `worker` | ≥2 | Outbox 消费、电子签提交/重试、邮件、消息、导出 | 按队列积压水平 |
| `scheduler` | 1 主 + 1 备 | 超期提醒、超时任务、电子签对账、滞留实例检测 | 租约选主 |
| `preview-converter` | ≥1 | Office→PDF、PDF 渲染、缩略图 | 水平，按 CPU |
| `postgresql` | 主 + 只读副本 | 业务数据 | 垂直 + 分区/只读分流 |
| `redis` | 主从/哨兵 | 缓存、幂等短锁、限流、会话 | 主从 |
| `rabbitmq` | 镜像队列 | 异步事件 | 水平 |
| `object-storage` | S3 兼容 | 文件原文件/预览/导出 | 水平 |
| `opensearch` | 可选 | 条款/模板/合同全文检索 | MVP 可不上，用 PG trigram |

### 2.5 技术选型与取舍

| 维度 | 候选 | 选择 | 理由 | 代价/约束 |
| --- | --- | --- | --- | --- |
| 后端语言/框架 | Java 21 + Spring Boot 3.x；Node.js；Go | **Java 21 + Spring Boot 3.x** | 企业权限、事务、批处理、电子签 SDK 生态成熟；团队可维护 | 启动内存较高；需 GraalVM 可选优化 |
| 架构形态 | 微服务；模块化单体 | **模块化单体（MVP）** | 28 条 FR 跨域强一致多；单体减少分布式事务；后续可按域拆 | 需严格包边界与模块测试，避免“大泥球” |
| 数据库 | PostgreSQL 16；MySQL 8 | **PostgreSQL 16** | JSONB、部分唯一索引、生成列、`FOR UPDATE SKIP LOCKED`、表达式索引适合动态表单与任务队列 | 运维需熟悉 PG；若企业标准为 MySQL，需改 JSONB/部分索引语法（见 §4.10） |
| ORM/SQL | JPA；MyBatis；jOOQ | **MyBatis 3.5 + 手写 SQL** | 动态表单/复杂列表/批量更新需要可控 SQL；避免隐式 N+1 | 需代码规范与 SQL 评审 |
| 迁移 | Flyway；Liquibase | **Flyway** | SQL 原生、版本清晰、易审查 | 破坏性变更需 expand-contract |
| 缓存/锁 | Redis 7 | **Redis 7** | 幂等短锁、限流、编号段、会话、热点缓存 | 不用 Redis 做唯一事实；DB 唯一约束兜底 |
| 消息 | RabbitMQ；Kafka | **RabbitMQ 3.13** | 业务事件量级适中、路由灵活、延迟低 | 大规模审计流后续可上 Kafka |
| 文件 | S3 兼容对象存储 | **S3 兼容** | 预签名直传、生命周期、多副本 | 需病毒扫描与预览转换 |
| 流程引擎 | Flowable/Camunda；自研声明式 | **自研声明式运行时 + bpmn-js 画布** | 需求语义高度定制（会签/或签、无人停留/跳过、条件跳过、选节点退回、撤回策略、配置快照）；通用 BPMN 引擎需大量扩展且难保证快照 | 需自建校验、运行时、运维工具；不实现完整 BPMN 规范 |
| 前端 | React 18 + TS + Ant Design 5；Vue 3 | **React 18 + TypeScript + Ant Design 5 + TanStack Query** | 表单/流程画布/复杂列表生态成熟；bpmn-js、pdf.js 可直接集成 | 需前端规范与组件库封装 |
| 文档编辑 | 自研富文本；OnlyOffice；Office Web | **DOCX 占位符渲染 + HTML 富文本双模式** | 合同正文需保留 Word 格式与字段占位；避免引入重型在线 Office | 复杂 Word 域/宏不支持；PDF 模板静态 |
| 预览 | pdf.js；LibreOffice 转换 | **LibreOffice 转 PDF + pdf.js** | 常见 Office/PDF 可预览；失败降级下载 | 转换服务资源消耗；需隔离与限流 |
| 检索 | PG trigram；OpenSearch | **MVP 用 PG trigram + 组合索引；可选 OpenSearch** | 降低运维复杂度；条款/模板量级可接受 | 大数据量全文检索需后置 |
| 鉴权 | 本地账号 + JWT；OIDC | **本地账号 + JWT（访问 30min/刷新 8h），预留 OIDC** | 需求含账号密码与后台成员管理；SSO 未纳入 MVP | 需自建密码策略、锁定、审计 |

### 2.6 关键链路时序

#### 2.6.1 起草与草稿保存

```mermaid
sequenceDiagram
  autonumber
  actor U as 起草人
  participant W as Web SPA
  participant C as Contract API
  participant T as Template Service
  participant F as File Service
  participant D as PostgreSQL
  participant O as Outbox
  U->>W: 新建合同（类型/组织/模板或上传）
  W->>C: POST /api/v1/contracts
  C->>C: 鉴权 + 校验组织/类型/模板授权
  C->>T: 读取模板已发布版本 + 字段绑定 + 附件模板
  T-->>C: 模板快照（版本/字段/附件）
  C->>D: INSERT biz_contract / version / form_data / acl
  C->>O: ContractCreated
  C-->>W: 201 {id, contractNo, version}
  U->>W: 填写表单/上传附件
  W->>F: 预签名上传 → complete
  F->>D: sys_file_object + biz_contract_file
  W->>C: PUT /contracts/{id}/form（If-Match）
  C->>D: UPDATE form_data（version+1）
  C-->>W: 200 {version}
  U->>W: 保存草稿
  W->>C: PATCH /contracts/{id}（If-Match）
  C->>D: 条件更新 + 审计
  C-->>W: 200 或 409 VERSION_CONFLICT
```

#### 2.6.2 评审轮次（发起 → 意见 → 定稿 → 新轮次 → 完成）

```mermaid
sequenceDiagram
  autonumber
  actor I as 发起人
  actor R as 评审人
  actor F as 定稿人
  participant C as Review API
  participant WF as Workflow Runtime
  participant D as PostgreSQL
  participant O as Outbox
  I->>C: POST /contracts/{id}/reviews
  C->>C: 匹配评审规则 + 取人 + 校验
  C->>WF: start(REVIEW, snapshot)
  WF->>D: wf_process_instance / node / tasks
  C->>D: biz_review_round / participants / opinions(empty)
  C->>O: ReviewStarted / TodoAssigned
  C-->>I: 201 {roundId, roundNo=1}
  R->>C: POST /reviews/{roundId}/opinions
  C->>D: opinion upsert + history + task DONE（仅首次）
  C->>O: OpinionSubmitted
  R->>C: PUT /reviews/{roundId}/opinions/{opinionId}
  C->>D: 更新意见 + 追加历史（任务状态不变、不要求 PENDING）
  C->>O: OpinionUpdated
  F->>C: POST /reviews/{roundId}/finalize
  C->>C: 守卫：定稿权限 + 全员/任意时刻 + 附件约束
  C->>D: round=FINALIZED + 审计
  F->>C: POST /reviews/{roundId}/next-round
  C->>C: 校验文件来源互斥 + 评审人 + 新轮次路径
  C->>D: 旧轮 CLOSED；新轮 ACTIVE；新版本
  C->>WF: 新一轮节点/任务
  C->>O: RoundStarted / TodoAssigned
  F->>C: POST /reviews/{roundId}/complete
  C->>D: round=COMPLETED；contract=REVIEW_COMPLETED
  C->>O: ReviewCompleted / TodoClosed
```

#### 2.6.3 审批（匹配 → 通过/拒绝 → 回退）

```mermaid
sequenceDiagram
  autonumber
  actor I as 经办人
  actor A as 审批人
  participant C as Approval API
  participant M as Rule Matcher
  participant WF as Workflow Runtime
  participant D as PostgreSQL
  participant O as Outbox
  I->>C: POST /contracts/{id}/approvals
  C->>M: match(dataItem, contractType, facts)
  M-->>C: 唯一流程 + 版本 + 评分明细
  C->>WF: start(APPROVAL, snapshot)
  WF->>D: instance / node / tasks（首节点）
  C->>D: biz_approval_instance
  C->>O: ApprovalStarted / TodoAssigned
  A->>C: POST /approvals/{id}/tasks/{taskId}/approve
  C->>C: 校验节点处理人/任务状态/表单权限
  C->>WF: complete(task, APPROVE)
  alt 还有下一节点
    WF->>D: 下一节点 ACTIVE + tasks
    C->>O: TodoAssigned
  else 终节点
    WF->>D: instance=APPROVED
    C->>D: contract=APPROVAL_COMPLETED
    C->>O: ApprovalApproved
  end
  A->>C: POST .../reject（填写原因）
  C->>WF: complete(task, REJECT)
  WF->>D: instance=REJECTED；关闭全部任务
  C->>D: contract=REVIEW_COMPLETED（或 DRAFT 例外）
  C->>O: ApprovalRejected
```

#### 2.6.4 签署（线下/电子分支）

```mermaid
sequenceDiagram
  autonumber
  actor I as 经办人
  actor S as 用印管理员/签署负责人
  participant C as Sign API
  participant WF as Workflow Runtime
  participant E as E-sign Adapter
  participant D as PostgreSQL
  participant O as Outbox
  I->>C: POST /contracts/{id}/signs {mode}
  C->>WF: start(SIGN, snapshot)
  alt 线下签署
    WF->>D: 用印登记节点 ACTIVE + task
    C->>D: biz_sign_instance(PENDING)
    S->>C: POST /signs/{id}/seal-registration
    C->>D: biz_seal_registration + task DONE
    C->>D: instance=COMPLETED; contract=SIGN_COMPLETED
    C->>O: SignCompleted
  else 电子签署
    WF->>D: 签署信息节点 ACTIVE + task
    S->>C: POST /signs/{id}/esign-submit
    C->>D: biz_esign_order(SUBMITTING) + Outbox
    C-->>S: 202 {orderId}
    O->>E: submit（幂等键）
    E-->>C: 受理/拒绝（回调或查询）
    alt 回调成功
      C->>D: order=SIGNED; instance=COMPLETED; contract=SIGN_COMPLETED
      C->>O: SignCompleted / AutoArchive
    else 回调失败/超时
      C->>D: order=FAILED; instance=SIGNING；告警
    end
  end
```

#### 2.6.5 归档（线上/电子）

```mermaid
sequenceDiagram
  autonumber
  actor I as 发起人
  actor H as 归档处理人
  participant C as Archive API
  participant WF as Workflow Runtime
  participant D as PostgreSQL
  participant O as Outbox
  I->>C: POST /contracts/{id}/archives {mode=ONLINE, fileId}
  C->>C: 校验已签署 + 文件必填 + 归档规则
  C->>WF: start(ARCHIVE, snapshot)
  WF->>D: 归档审核节点 ACTIVE + task
  C->>D: biz_archive_instance(PROCESSING)
  C->>O: ArchiveStarted / TodoAssigned
  H->>C: POST /archives/{id}/tasks/{taskId}/approve
  C->>WF: complete(task, APPROVE)
  WF->>D: instance=COMPLETED
  C->>D: contract=ARCHIVED; archive_file
  C->>O: ArchiveCompleted
  Note over C,O: 电子签回调成功后自动创建归档实例<br/>默认 auto_complete=true，跳过人工审核
```

#### 2.6.6 履约（发起 → 登记 → 结束）

```mermaid
sequenceDiagram
  autonumber
  actor I as 起草人
  actor P as 履约负责人
  participant C as Performance API
  participant D as PostgreSQL
  participant O as Outbox
  I->>C: POST /contracts/{id}/performance/start
  C->>C: 校验 ARCHIVED + 计划非空
  C->>D: case=ACTIVE；plans 生成 tasks
  C->>O: PerformanceStarted / TodoAssigned
  P->>C: POST /performance/plans/{planId}/records
  C->>C: 校验负责人 + 部分完成理由 + 累计比例
  C->>D: record=VALID；plan 状态/累计
  C->>O: PerformanceRecorded
  I->>C: POST /performance/plans/batch-complete
  C->>D: 逐条结果 + 记录 + 审计
  I->>C: POST /contracts/{id}/performance/finish
  C->>C: 结束说明 + 未完成二次确认
  C->>D: case=COMPLETED；contract=PERFORMANCE_COMPLETED
  C->>O: PerformanceCompleted / TodoClosed
```

#### 2.6.7 变更（发起 → 阶段 → 生效）

```mermaid
sequenceDiagram
  autonumber
  actor I as 起草人
  participant C as Change API
  participant M as Main Process
  participant D as PostgreSQL
  participant O as Outbox
  I->>C: POST /changes {contractId, changeType}
  C->>C: 校验变更资格（默认 SIGN_COMPLETED+）
  C->>D: biz_change_order(DRAFT) + 关联原合同
  I->>C: PUT /changes/{id}（文件/表单/方式）
  I->>C: POST /changes/{id}/submit
  C->>M: 启动变更单的阶段实例（评审/审批/签署/归档）
  M->>D: 阶段实例 + 待办
  Note over C,D: 变更单走与合同相同的阶段引擎<br/>biz_type=CHANGE_ORDER
  M-->>C: 审批拒绝/撤回 → 变更单 REVIEW_COMPLETED
  I->>C: POST /changes/{id}/versions（CH-02A）
  C->>D: 复制 v1 文件行生成 v2(DRAFT)；current_version_id=v2；status=DRAFT
  I->>C: PUT /changes/{id} 编辑 v2
  I->>C: POST /changes/{id}/submit（v2 → SUBMITTED）
  C->>M: 新阶段实例引用 v2
  C->>D: change=EFFECTIVE；contract.changed_version_no+1
  C->>D: 表单补丁合并；补充合同文件关联；状态按类型变更
  C->>O: ChangeEffective
```

### 2.7 一致性、幂等与事务策略

| 机制 | 设计 | 适用 |
| --- | --- | --- |
| 本地事务 | 业务表 + `sys_outbox_event` + `sys_audit_log` 同一事务提交 | 所有写操作 |
| Outbox 投递 | Worker 用 `FOR UPDATE SKIP LOCKED` 拉取，按指数退避重试；消费端按 `event_id` 幂等 | 消息/邮件/电子签/搜索索引 |
| 幂等键 | `Idempotency-Key` + `sys_idempotency` 唯一键；保存请求哈希与首次响应；TTL 24h | 创建/发起/办理/提交 |
| 业务唯一键 | 合同编号、轮次号、阶段活动实例、任务活动记录、电子签事件 ID | 防重复的根本保障 |
| 乐观锁 | 聚合根 `version`；`UPDATE ... WHERE id=? AND version=?`；0 行返回 409 | 合同、表单、计划、配置 |
| 条件更新 | `UPDATE wf_task SET status='DONE' WHERE id=? AND status='PENDING'` | 任务办理 |
| 短锁 | Redis `SET NX PX` 仅用于编号段、回调去重、导出任务；不作为唯一约束替代 | 高并发入口 |
| 外部调用 | 事务提交后异步执行；本地记录 `SUBMITTING/FAILED/SUCCEEDED`；可查询、可重试、可对账 | 电子签、邮件 |
| 补偿 | 电子签提交失败→重试/人工；归档回调失败→保持待回传并告警；消息失败→重试 | 外部集成 |
| 追踪 | 所有入口生成 `trace_id`，贯穿 API、Outbox、Worker、外部调用、审计 | 全链路 |

### 2.8 组织隔离与多租户

- MVP 为**单企业部署**（DS-09）。组织（公司/部门）是数据范围维度，不是租户。
- 所有业务表带 `org_id`（合同归属组织）；数据权限按 `org_id` 树 + 参与关系 + ACL 判定。
- 成员可归属多个组织（`sys_member_org`），请求通过 `X-Org-Id` 选择当前组织；合同归属取创建时选择，不随成员组织调整自动改写。
- 预留 `tenant_id` 字段与索引前缀，但默认 `tenant_id=0`，不启用多租户逻辑；若未来 SaaS 化，需统一加租户过滤与唯一约束改造。
- 组织调整不自动改写历史合同归属；新数据权限按当前组织树计算（对应 EX-G-04）。

### 2.9 架构决策登记（摘要）

| 编号 | 决策 | 备选 | 结论与影响 |
| --- | --- | --- | --- |
| DD-01 | 模块化单体 | 微服务 | 采用；降低分布式事务与联调成本；按包边界约束 |
| DD-02 | PostgreSQL 16 | MySQL 8 | 采用；JSONB/部分唯一索引/跳过锁队列；提供 MySQL 迁移注意点 |
| DD-03 | 自研声明式流程运行时 | Flowable/Camunda | 采用；精确实现需求语义与快照；不实现完整 BPMN |
| DD-04 | 表单数据 JSONB + 类型投影 | 纯 EAV；纯宽表 | 采用；兼顾灵活与查询；投影表只用于列表/筛选 |
| DD-05 | 通用 `wf_*` 运行时 + 阶段业务表 | 每阶段独立引擎 | 采用；统一任务/节点/动作；阶段表保存语义 |
| DD-06 | 合同 ACL 投影表 | 每次动态拼权限 SQL | 采用；列表性能与权限一致性；事件驱动更新 |
| DD-07 | Outbox + Worker | 事务消息中间件 | 采用；实现简单、可观测；至少一次+消费幂等 |
| DD-08 | 文件对象与业务文件分离 | 每业务表存路径 | 采用；复用、去重、版本、审计 |
| DD-09 | 合同主状态 + 变更单独立状态 | 全部塞入合同状态 | 采用；见 DIF-01/02 |
| DD-10 | 电子签厂商中立 SPI | 绑定单一厂商 | 采用；见 §11.2 |
| DD-11 | React 18 + TS + Ant Design | Vue 3 | 采用；生态与组件复用 |
| DD-12 | 配置发布即版本 + 实例快照 | 实时读取配置 | 采用；在途可复现、可审计 |

---

## 3. D3 领域模型

### 3.1 限界上下文

| 上下文 | 核心职责 | 上游依赖 | 下游消费者 | 对应 FR |
| --- | --- | --- | --- | --- |
| 合同起草 | 合同、版本、文件、表单、附件、草稿、比对 | 模板、字段/表单、文件 | 评审、审批、签署、归档、履约 | FR-01/02/03/04 |
| 变更 | 变更单、变更资格、变更文件、表单补丁、生效 | 合同、主流程、字段/表单 | 合同（新版本/状态） | FR-04 |
| 评审 | 轮次、评审人、意见、定稿、留言、外部分享 | 合同、评审规则、文件、字段 | 审批、通知 | FR-05–FR-08 |
| 审批 | 审批实例、节点办理、转交/加签/退回/撤回/抄送 | 合同、审批流程、表单 | 签署、通知 | FR-09/10 |
| 签署 | 签署实例、签署方、用印登记、电子签单 | 合同、签署流程、电子签适配 | 归档 | FR-11 |
| 归档 | 归档实例、归档文件、审核流转、加签 | 合同、归档规则、文件 | 履约 | FR-12/13 |
| 履约 | 履约 case、计划、完成记录、结束 | 合同、履约类型、字段/表单 | 合同状态 | FR-14/15 |
| 内容库 | 模板、模板版本、字段绑定、条款、范本、分类、授权 | 字段/表单、文件 | 起草、变更 | FR-16–FR-19 |
| 管理基础 | 成员、组织、角色、权限、相对方、合同类型、履约类型 | 无 | 全系统 | FR-20–FR-22 |
| 表单引擎 | 数据项、字段、表单、分组、校验、渲染 | 无 | 起草、评审、审批、履约、模板 | FR-23 |
| 流程 | 主流程、阶段规则、匹配、运行时、任务 | 表单字段、组织/角色 | 评审、审批、签署、归档 | FR-24–FR-28 |
| 平台 | 文件、待办、消息、审计、Outbox、编号、搜索 | 无 | 全系统 | 跨 FR |

### 3.2 聚合、实体与值对象

| 聚合根 | 聚合内实体/值对象 | 关键不变量 | 事务边界 |
| --- | --- | --- | --- |
| `Contract` | `ContractVersion`、`ContractFile`、`ContractParty`、`ContractFormData`、`ContractAcl`、`ContractParticipant` | 编号唯一；版本号单调；已提交版本不可变；同一阶段仅一个活动实例；ACL 默认拒绝 | 单合同写操作一个事务 |
| `ChangeOrder` | `ChangeVersion`、`ChangeFile`、`ChangeFormPatch`、`ChangeApprovalRef` | 一个原合同默认仅一个活动变更单；每次提交形成不可变变更版本；每个变更文件恰好属于一个变更版本；生效仅一次；原合同主文件不被替换 | 单变更单写操作一个事务 |
| `ReviewRound` | `ReviewParticipant`、`ReviewOpinion`、`ReviewOpinionHistory` | 轮次号合同内唯一；同一合同仅一个 ACTIVE 轮；定稿一次；完成轮只读；意见更新追加历史且不改写首次提交记录 | 单轮写操作一个事务 |
| `ReviewShare` | `ShareAccessLog` | 令牌唯一且哈希存储；权限只读/可编辑；撤销/过期即失效；验证码失败计数 | 单分享写操作一个事务 |
| `ReviewComment` | `CommentAttachment`、`CommentMention` | 内外可见性不可越权；回复父子一致；删除软删 | 单留言一个事务 |
| `ApprovalInstance` | `ApprovalAction`、`ApprovalCc`、`ApprovalFormSnapshot` | 同一合同仅一个 RUNNING 审批；拒绝/撤回结束实例；意见不可改 | 单实例办理一个事务 |
| `SignInstance` | `SignParty`、`SealRegistration`、`EsignOrder` | 同一合同仅一个活动签署；电子签单幂等；拒绝/撤回回待签署 | 单实例办理一个事务 |
| `ArchiveInstance` | `ArchiveAction`、`ArchiveFile` | 同一合同仅一个活动归档；归档文件必填（线上）；完成才可履约 | 单实例办理一个事务 |
| `PerformanceCase` | `PerformancePlan`、`PerformanceRecord` | 同一合同仅一个 ACTIVE case；计划比例合计 ≤100%；累计完成 ≤100%；记录不可物理删除 | 单 case 写操作一个事务 |
| `Template` | `TemplateVersion`、`TemplateFieldBinding`、`TemplateAttachmentRef`、`TemplateAuth` | 发布版本不可变；字段 ID 必须属于数据项；授权主体存在；禁用不影响已创建合同 | 单模板发布一个事务 |
| `Clause` | `ClauseVersion`、`ClauseUsage` | 编辑产生版本；复制独立；被引用不可删；停用不删除已插入内容 | 单条款写操作一个事务 |
| `Sample` | `SampleFile` | 转模板不产生半成品；批量删除逐条结果 | 单范本写操作一个事务 |
| `FormDefinition` | `FormGroup`、`FormField` | 字段属于数据项；同一表单字段不重复；发布版本不可变；字段类型/ID 不可改 | 单表单发布一个事务 |
| `FieldDefinition` | `FieldDataItemRef` | 编码/ID 唯一且保存后不可改；被引用不可删 | 单字段写操作一个事务 |
| `WorkflowDefinition` | `WorkflowNode`、`WorkflowEdge`、`StagePolicy`（JSON） | 必须有开始/结束；无孤立节点；发布版本不可变；条件可解析 | 单定义发布一个事务 |
| `ProcessInstance` | `NodeInstance`、`Task`、`Variable`、`ActionLog` | 同一实例仅一个活动路径；任务唯一；终态不可再办理 | 单次流转一个事务 |
| `Org` | `OrgClosure`（路径） | 层级不成环；有子组织/成员不可删 | 单组织写操作一个事务 |
| `Member` | `MemberRole`、`MemberOrg` | 账号/邮箱/手机号唯一；至少一条 `ACTIVE` 组织归属才能起草；至多一个主组织且必须在其有效组织内；离职不删除历史；待办需转交 | 单成员写操作一个事务 |
| `Role` | `RolePermission` | 编码唯一；被引用不可删；权限变更即时生效 | 单角色写操作一个事务 |
| `Counterparty` | `Qualification`、`RiskCheck` | 一键填入需确认；风险结果不伪造；被引用不可删 | 单相对方写操作一个事务 |
| `ContractType` | `ContractTypeNode` | 父子；子级父级锁定；编码唯一 | 单类型写操作一个事务 |
| `PerformanceType` | `PerformanceTypeContractType`、`PerformanceTypeForm` | 编码唯一；可用合同类型限制；默认类型唯一 | 单类型写操作一个事务 |
| `FileObject` | `FileVersion`（物理多版本可选） | 哈希+大小校验；私有；病毒扫描；删除软删 | 单文件元数据一个事务 |

### 3.3 领域关系

```mermaid
classDiagram
  class Contract {
    +Long id
    +String contractNo
    +ContractStatus status
    +Long orgId
    +Long currentVersionId
    +Integer changedVersionNo
    +Integer version
  }
  class ContractVersion {
    +Long id
    +Integer versionNo
    +String sourceType
    +Long templateId
    +Long mainFileId
    +String formSnapshot
  }
  class ContractFile {
    +Long id
    +String fileRole
    +Long fileId
    +String source
  }
  class ContractAcl {
    +String subjectType
    +Long subjectId
    +String permission
  }
  class ChangeOrder {
    +Long id
    +String changeNo
    +String changeType
    +ChangeStatus status
    +Long contractId
  }
  class ReviewRound {
    +Long id
    +Integer roundNo
    +String status
    +Long versionId
  }
  class ReviewParticipant {
    +Long userId
    +String status
    +Boolean finalizer
  }
  class ReviewOpinion {
    +String conclusion
    +String content
    +String status
  }
  class ReviewShare {
    +String shareNo
    +String permission
    +String status
    +DateTime expiresAt
  }
  class ApprovalInstance {
    +Long id
    +String status
    +Long processInstanceId
    +Long versionId
  }
  class SignInstance {
    +Long id
    +String signMode
    +String status
    +Long processInstanceId
  }
  class ArchiveInstance {
    +Long id
    +String archiveMode
    +String status
    +Long processInstanceId
  }
  class PerformanceCase {
    +Long id
    +String status
    +Long contractId
  }
  class PerformancePlan {
    +String name
    +Decimal planAmount
    +Decimal taxRate
    +Decimal planRatio
    +String status
  }
  class PerformanceRecord {
    +Decimal actualAmount
    +Decimal completeRatio
    +String recordType
  }
  class Template {
    +Long id
    +String name
    +String status
    +Long currentVersionId
  }
  class TemplateVersion {
    +Integer versionNo
    +String bodyMode
    +Long bodyFileId
  }
  class Clause {
    +Long id
    +String name
    +String status
  }
  class FormDefinition {
    +Long id
    +String code
    +Integer version
    +String status
  }
  class FieldDefinition {
    +Long id
    +String code
    +String fieldType
    +String formatJson
  }
  class WorkflowDefinition {
    +Long id
    +String stageType
    +Integer version
    +String status
  }
  class ProcessInstance {
    +Long id
    +String status
    +String snapshotJson
  }
  class NodeInstance {
    +String nodeKey
    +Integer visitNo
    +String status
    +String multiMode
  }
  class Task {
    +Long assigneeId
    +String status
    +String action
  }

  Contract "1" --> "*" ContractVersion
  Contract "1" --> "*" ContractFile
  Contract "1" --> "*" ContractAcl
  Contract "1" --> "*" ChangeOrder
  Contract "1" --> "*" ReviewRound
  Contract "1" --> "*" ApprovalInstance
  Contract "1" --> "*" SignInstance
  Contract "1" --> "*" ArchiveInstance
  Contract "1" --> "0..1" PerformanceCase
  ReviewRound "1" --> "*" ReviewParticipant
  ReviewRound "1" --> "*" ReviewOpinion
  ReviewRound "1" --> "*" ReviewShare
  ApprovalInstance "1" --> "1" ProcessInstance
  SignInstance "1" --> "1" ProcessInstance
  ArchiveInstance "1" --> "1" ProcessInstance
  ProcessInstance "1" --> "*" NodeInstance
  NodeInstance "1" --> "*" Task
  PerformanceCase "1" --> "*" PerformancePlan
  PerformancePlan "1" --> "*" PerformanceRecord
  Template "1" --> "*" TemplateVersion
  FormDefinition "1" --> "*" FieldDefinition : uses
  WorkflowDefinition "1" --> "0..*" ProcessInstance
```

### 3.4 领域不变量

| 编号 | 不变量 | 强制层 | 违反时 |
| --- | --- | --- | --- |
| INV-01 | `biz_contract.contract_no` 全局唯一、不可修改 | DB 唯一索引 + 服务层 | `ERR-4090` 编号冲突 |
| INV-02 | 同一合同同一阶段同一时刻最多一个活动实例 | DB 部分唯一索引 + 状态守卫 | `ERR-4092` 已有活动实例 |
| INV-03 | `contract_version.version_no` 合同内唯一且单调递增 | DB 唯一 + 乐观锁 | `ERR-4093` 版本冲突 |
| INV-04 | 已提交（评审/审批/签署/归档引用）的版本不可原地修改 | 服务层 + 触发器（可选） | `ERR-4221` 版本不可变 |
| INV-05 | 同一合同 `review_round.round_no` 唯一且连续 | DB 唯一 + 生成服务 | `ERR-4093` |
| INV-06 | 同一合同同一时刻仅一个 `ACTIVE` 评审轮 | DB 部分唯一索引 | `ERR-4092` |
| INV-07 | 同一节点实例+处理人最多一条 `PENDING` 任务 | DB 部分唯一索引 | 幂等返回已有任务 |
| INV-08 | 任务处理人必须是有效成员（在职/启用），外部用户不能成为内部任务处理人 | 服务层 + 取人校验 | `ERR-4222` 处理人无效 |
| INV-09 | 会签节点所有任务通过后节点才通过 | 运行时聚合 | 节点保持 ACTIVE |
| INV-10 | 或签节点任一任务通过即节点通过，其余任务关闭 | 条件更新 + 运行时 | 只推进一次 |
| INV-11 | `contract.status` 与活动实例一致：评审中必有评审实例，审批中必有审批实例，签署中必有签署实例，归档中必有归档实例 | 服务层 + 对账任务 | 进入异常队列并告警 |
| INV-12 | 履约累计完成比例 ≤100%，实际金额累计 ≤计划金额；本期不允许超额（`allow_overpay` 待 Q7） | 服务层 + DB CHECK | `ERR-4223` 超额 |
| INV-13 | 同一合同履约计划比例合计 ≤100% | 服务层聚合校验 | `ERR-4223` |
| INV-14 | 金额 `numeric(18,2)`，税率 `numeric(7,4)`（0–1），比例 `numeric(7,4)`（0–1） | DB 类型 + CHECK | 校验失败 |
| INV-15 | 字段保存后 `field_code`、`field_id`、`field_type` 不可修改 | 服务层 + DB 触发器（可选） | `ERR-4224` 不可修改 |
| INV-16 | 模板字段绑定引用的字段必须属于模板合同类型对应的数据项 | 服务层 | `ERR-4225` 字段不适用 |
| INV-17 | 已发布的表单/模板/流程/规则版本不可原地修改，只能新版本 | 服务层 + 状态守卫 | `ERR-4221` |
| INV-18 | 实例启动必须写配置快照；在途实例不读最新配置 | 运行时 | 缺失快照拒绝启动 |
| INV-19 | 外部分享令牌只存哈希；验证码只存哈希；权限只读/可编辑 | DB 唯一 + 服务层 | 安全事件 |
| INV-20 | 审计日志只追加，业务用户不可改/删 | DB 权限 + 应用只写 | 安全事件 |
| INV-21 | 被引用或存在在途流程的业务数据不得物理删除 | 引用检查 + FK RESTRICT | `ERR-4226` 被引用 |
| INV-22 | 组织层级不得成环 | 服务层 + 路径校验 | `ERR-4227` 成环 |
| INV-23 | 角色编码、合同类型编码、履约类型编码、字段编码唯一 | DB 唯一 | `ERR-4090` |
| INV-24 | 变更单生效仅一次；生效后不可再改变更内容 | 状态守卫 + 唯一事件 | `ERR-4228` 已生效 |
| INV-25 | 电子签事件 ID 全局唯一；重复回调不重复推进 | DB 唯一 + 处理状态 | 幂等返回 |
| INV-26 | 文件哈希+大小与元数据一致；未通过病毒扫描不得进入业务 | 上传完成校验 + 扫描状态 | `ERR-4229` 文件不可用 |
| INV-27 | 无 ACL/参与关系/组织范围/分享授权时拒绝访问 | 权限服务 + SQL 谓词 | `ERR-4030` |
| INV-28 | 阶段推进必须先满足来源状态与守卫；不得跨阶段 | 状态机服务 | `ERR-4094` 非法迁移 |
| INV-29 | 幂等键在有效期内唯一；重复请求返回首次结果 | DB 唯一 | 返回首次响应 |
| INV-30 | 模板/条款/范本授权不得跨组织越权 | 服务层 | `ERR-4031` 未授权 |
| INV-31 | 成员组织归属以 `sys_member_org` 为唯一权威；`status='ACTIVE'` 的关系才参与授权与数据范围；每个成员至多一个 `is_primary=true` 的有效组织，`primary` 必须属于其有效组织集合 | DB 部分唯一索引 + 服务层 | `ERR-4231` 组织归属非法 |
| INV-32 | 起草必须携带有效 `orgId`：只能取当前用户 `ACTIVE` 组织之一；单组织用户不得切换；合同 `org_id` 与提交时所选组织一致 | 服务层 + DB `biz_contract.org_id NOT NULL` | `ERR-4231` / `ERR-4030` |
| INV-33 | 每个 `biz_change_file` 必须且只能属于一个 `biz_change_version`，且该版本必须属于同一 `change_order_id`；已 `SUBMITTED/IMMUTABLE` 的变更版本文件集合不可增删改；阶段实例只能引用已提交版本 | DB `NOT NULL` + 服务层 + 状态守卫 | `ERR-4221` 版本不可变 |
| INV-34 | 评审意见的首次提交与后续更新是两个事件：更新不要求任务 `PENDING`，但必须满足轮次 `ACTIVE`、参与者 `SUBMITTED`、意见归属本人、未触发定稿只读；更新只追加历史 | 服务层 + 状态守卫 | `ERR-4221` / `ERR-4094` |
| INV-35 | 履约完成比例 `<1` 时：`allow_partial=false` 拒绝；`allow_partial=true` 必须有理由；`=1` 与手动完成不受 `allow_partial` 限制 | 服务层 + 履约类型当前配置 | `ERR-4232` / `ERR-4230` |
| INV-36 | 变更单任意时刻至多一个 `DRAFT` 版本；活动阶段实例引用的 `version_id` 必须等于 `biz_change_order.current_version_id`；重提只能经 CH-02A 从 `REVIEW_COMPLETED` 创建新版本，不得原地修改已提交版本 | 服务层 + 条件更新 + `uk_chv(change_order_id,version_no)` + `uk_chv_draft(change_order_id) WHERE status='DRAFT'` | `ERR-4094` / `ERR-4092` / `ERR-4221` |

### 3.5 领域事件

| 编号 | 事件 | 触发 | 主要消费者 |
| --- | --- | --- | --- |
| EVT-01 | `ContractCreated` | 合同创建 | 审计、ACL、统计 |
| EVT-02 | `ContractUpdated` | 草稿保存/表单更新 | 审计、搜索索引 |
| EVT-03 | `ContractSubmitted` | 提交起草 | 审计、我的合同列表 |
| EVT-04 | `ContractCancelled` | 作废 | 关闭待办、审计 |
| EVT-05 | `ChangeOrderCreated` | 变更单创建 | 审计、原合同关联 |
| EVT-06 | `ChangeOrderEffective` | 变更生效 | 合同版本/状态、审计、通知 |
| EVT-07 | `ReviewStarted` | 评审发起 | 待办、消息、审计 |
| EVT-08 | `ReviewOpinionSubmitted` | 意见提交/更新 | 进程、消息、审计 |
| EVT-09 | `ReviewRoundFinalized` | 本轮定稿 | 进程、待办、审计 |
| EVT-10 | `ReviewRoundStarted` | 新轮次 | 待办、消息、审计 |
| EVT-11 | `ReviewShareCreated` | 分享生成 | 邮件、审计 |
| EVT-12 | `ReviewCompleted` | 完成整个评审 | 合同状态、待办关闭、审批可用 |
| EVT-13 | `ApprovalStarted` | 审批发起 | 待办、消息、审计 |
| EVT-14 | `ApprovalNodeCompleted` | 节点完成 | 下一节点、待办 |
| EVT-15 | `ApprovalApproved` | 审批通过 | 合同状态、签署可用 |
| EVT-16 | `ApprovalRejected` | 审批拒绝 | 合同回退、待办关闭、通知 |
| EVT-17 | `ApprovalWithdrawn` | 审批撤回 | 合同回退、待办关闭 |
| EVT-18 | `SignStarted` | 签署发起 | 待办、消息 |
| EVT-19 | `SignCompleted` | 签署完成 | 合同状态、归档可用/自动归档 |
| EVT-20 | `SignRejected` / `SignWithdrawn` | 拒绝/撤回 | 合同回待签署、通知 |
| EVT-21 | `ArchiveStarted` | 归档发起 | 待办、消息 |
| EVT-22 | `ArchiveCompleted` | 归档完成 | 合同状态、履约可用 |
| EVT-23 | `ArchiveWithdrawn` | 归档撤回 | 合同回签署完成、通知 |
| EVT-24 | `PerformanceStarted` | 履约发起 | 待办、消息 |
| EVT-25 | `PerformanceRecorded` | 完成登记 | 进度、审计、对账 |
| EVT-26 | `PerformanceCompleted` | 履约结束 | 合同状态、待办关闭 |
| EVT-27 | `TodoAssigned` / `TodoClosed` | 任务生成/关闭 | 待办中心、消息 |
| EVT-28 | `EsignCallbackReceived` | 电子签回调 | 签署/归档、审计、告警 |
| EVT-29 | `FileUploaded` / `FileDeleted` | 文件变更 | 病毒扫描、审计、引用检查 |
| EVT-30 | `ConfigPublished` | 配置发布 | 缓存失效、审计 |

### 3.6 领域服务

| 服务 | 职责 | 所在模块 |
| --- | --- | --- |
| `ContractNumberGenerator` | 生成合同/变更单编号，保证唯一、不复用 | platform |
| `ContractVersionService` | 版本创建、版本号分配、快照、不可变校验 | drafting |
| `FormDataValidator` | 按表单版本校验字段类型/必填/只读/可见性 | form-engine |
| `TemplateRenderer` | 用字段值渲染正文占位符、金额格式、相对方子字段 | content-library |
| `ReviewRoundService` | 轮次创建、评审人增删、定稿条件、新轮次路径 | review |
| `ApprovalFlowService` | 匹配审批流程、启动实例、办理/退回/撤回 | approval |
| `SignFlowService` | 签署分支、用印登记、电子签提交/回调 | sign |
| `ArchiveFlowService` | 线上/电子归档、审核节点、加签 | archive |
| `PerformanceCalculator` | 税额、不含税、差价、累计比例、计划状态 | performance |
| `RuleMatcher` | 按数据项/类型/条件匹配规则，输出评分与冲突 | workflow |
| `AssigneeResolver` | 按策略解析节点处理人，去重、有效性校验 | workflow |
| `PermissionService` | 五层权限判定、ACL 维护、字段权限 | platform |
| `AuditService` | 审计事件写入、查询、导出授权 | platform |
| `TodoService` | 待办生成/关闭/转交/催办 | platform |
| `ReferenceGuard` | 删除前引用检查 | platform |
| `FileService` | 预签名、完成校验、病毒扫描、预览、下载鉴权 | platform |

---

## 4. D4 数据模型

### 4.1 数据库与通用约定

| 项 | 约定 |
| --- | --- |
| 数据库 | PostgreSQL 16，UTF-8，时区 `Asia/Shanghai`（存储 `timestamptz`） |
| 主键 | `bigint`，应用侧雪花 ID（有序、无自增锁）；接口以字符串返回避免 JS 精度丢失 |
| 通用列 | `version int not null default 0`、`created_by bigint`、`created_at timestamptz`、`updated_by bigint`、`updated_at timestamptz`、`deleted_at timestamptz` |
| 金额 | `numeric(18,2)`；税率 `numeric(7,4)`（0.1300 表示 13%）；比例 `numeric(7,4)`（0.5000 表示 50%） |
| 枚举 | `varchar(32)` + `CHECK` 约束；Java 侧枚举；不使用数据库原生 ENUM（便于演进） |
| JSON | `jsonb`；需要查询的字段建表达式索引或投影列 |
| 布尔 | `boolean not null default false` |
| 命名 | 表 `snake_case` 复数无语义；业务表前缀 `biz_`，配置表 `cfg_`，流程表 `wf_`，系统表 `sys_` |
| 外键 | 核心引用使用 FK `ON DELETE RESTRICT`；高频日志表不建 FK，由应用保证 |
| 软删除 | `deleted_at`；唯一约束使用 `WHERE deleted_at IS NULL` 的部分唯一索引 |
| 审计 | 业务表保留 `created_by/updated_by`；完整审计在 `sys_audit_log` |
| 迁移 | Flyway，命名 `V{yyyyMMddHHmm}__{description}.sql`；破坏性变更按 expand-contract |

### 4.2 表清单

> 说明：`id` 均为 `bigint PK`；`version` 为乐观锁；审计列省略。关键字段只列设计与联调必需项，完整列在 Flyway 脚本中落地。
>
> 阶段表（评审/审批/签署/归档）的 `version_id` 是**通用文档版本 ID**，不建 FK：`version_type=CONTRACT_VERSION` 时指向 `biz_contract_version`，`CHANGE_VERSION` 时指向 `biz_change_version`；`biz_type/biz_id` 标识业务主体（合同或变更单），由服务层校验一致性。

#### 4.2.1 平台与系统表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `sys_org` | 公司/部门树 | `id`、`parent_id bigint`、`name varchar(200)`、`org_type varchar(16)`（COMPANY/DEPT）、`path varchar(1000)`、`leader_id bigint`、`supervisor_id bigint`、`sort int`、`status varchar(16)`（ENABLED/DISABLED）、`deleted_at` | `uk_org_path(path)`；`idx_org_parent(parent_id)`；`ck_org_type` |
| `sys_member` | 成员/账号 | `id`、`name varchar(100)`、`email varchar(200)`、`mobile varchar(32)`、`login_name varchar(100)`、`password_hash varchar(200)`、`status varchar(16)`（ACTIVE/LEFT/DISABLED）、`employee_no varchar(64)`、`org_version int`（组织归属版本，归属变更时 +1）、`last_login_at`、`deleted_at` | `uk_member_login(login_name) WHERE deleted_at IS NULL`；`uk_member_email(email) WHERE email IS NOT NULL AND deleted_at IS NULL`；`uk_member_mobile(mobile) WHERE mobile IS NOT NULL AND deleted_at IS NULL`；`idx_member_status(status)` |
| `sys_member_org` | 成员-组织归属（**唯一权威**） | `id`、`member_id bigint`、`org_id bigint`、`is_primary boolean not null default false`、`status varchar(16)`（ACTIVE/DISABLED）、`created_by bigint`、`created_at`、`updated_at` | `uk_member_org(member_id,org_id)`；`uk_member_primary(member_id) WHERE is_primary AND status='ACTIVE'`；`idx_mo_org(org_id,status)`；`ck_mo_status` |
| `sys_role` | 角色 | `id`、`code varchar(64)`、`name varchar(100)`、`description varchar(500)`、`data_scope varchar(32)`（ALL/ORG_TREE/ORG/SELF/PARTICIPANT/NONE）、`status varchar(16)`、`deleted_at` | `uk_role_code(code) WHERE deleted_at IS NULL` |
| `sys_member_role` | 成员-角色 | `member_id`、`role_id`、`created_at` | PK(`member_id`,`role_id`)；`idx_mr_role` |
| `sys_permission` | 权限点 | `id`、`code varchar(100)`、`name varchar(100)`、`perm_type varchar(16)`（MENU/API/BUTTON）、`parent_id bigint`、`sort int` | `uk_perm_code(code)` |
| `sys_role_permission` | 角色-权限 | `role_id`、`permission_id` | PK(`role_id`,`permission_id`) |
| `sys_file_object` | 文件元数据 | `id`、`bucket varchar(100)`、`storage_key varchar(500)`、`file_name varchar(300)`、`ext varchar(32)`、`mime varchar(128)`、`size bigint`、`sha256 char(64)`、`virus_status varchar(16)`（PENDING/CLEAN/INFECTED/ERROR）、`preview_status varchar(16)`、`status varchar(16)`（TEMP/ACTIVE/DELETED）、`deleted_at` | `uk_file_hash(size,sha256)`（去重可选）；`idx_file_status`；`ck_file_size` |
| `sys_outbox_event` | 事务外发 | `id`、`event_id uuid`、`aggregate_type varchar(64)`、`aggregate_id bigint`、`event_type varchar(100)`、`payload jsonb`、`status varchar(16)`（NEW/SENDING/SENT/FAILED/DEAD）、`retry_count int`、`next_retry_at timestamptz`、`last_error varchar(1000)`、`created_at`、`sent_at` | `uk_outbox_event(event_id)`；`idx_outbox_due(status,next_retry_at)` |
| `sys_idempotency` | 幂等记录 | `id`、`actor_id bigint`、`idempotency_key varchar(128)`、`api varchar(200)`、`request_hash char(64)`、`response_status int`、`response_body jsonb`、`status varchar(16)`、`expires_at timestamptz` | `uk_idem(actor_id,idempotency_key)`；`idx_idem_expire(expires_at)` |
| `sys_audit_log` | 审计日志（只追加） | `id`、`trace_id varchar(64)`、`actor_type varchar(16)`、`actor_id bigint`、`actor_name varchar(100)`、`action varchar(100)`、`object_type varchar(64)`、`object_id bigint`、`before_json jsonb`、`after_json jsonb`、`reason varchar(2000)`、`result varchar(16)`、`ip varchar(64)`、`user_agent varchar(500)`、`created_at` | PK(`id`,`created_at`) 分区；`idx_audit_object(object_type,object_id,created_at)`；`idx_audit_actor(actor_id,created_at)`；`idx_audit_action(action,created_at)` |
| `sys_todo` | 待办 | `id`、`biz_type varchar(32)`、`biz_id bigint`、`process_instance_id bigint`、`node_instance_id bigint`、`task_id bigint`、`assignee_id bigint`、`title varchar(300)`、`status varchar(16)`（PENDING/BLOCKED/DONE/CANCELLED）、`jump_url varchar(500)`、`due_at timestamptz`、`completed_at` | `uk_todo_task(task_id)`；`idx_todo_assignee(assignee_id,status,due_at)` |
| `sys_message` | 站内消息 | `id`、`receiver_id bigint`、`msg_type varchar(32)`、`title varchar(300)`、`content varchar(4000)`、`biz_type varchar(32)`、`biz_id bigint`、`jump_url varchar(500)`、`read_at timestamptz`、`created_at` | `idx_msg_receiver(receiver_id,read_at,created_at)` |
| `sys_sequence` | 编号序列 | `id`、`seq_key varchar(100)`、`period varchar(16)`、`current_value bigint` | `uk_seq(seq_key,period)` |
| `sys_config_param` | 运行参数 | `id`、`param_key varchar(100)`、`param_value jsonb`、`description varchar(500)` | `uk_param_key(param_key)` |
| `sys_login_log` | 登录审计 | `id`、`member_id bigint`、`login_name varchar(100)`、`result varchar(16)`、`ip varchar(64)`、`user_agent varchar(500)`、`created_at` | `idx_login_member(member_id,created_at)` |
| `sys_job_lock` | 调度租约 | `job_name varchar(100)`、`owner varchar(100)`、`lease_until timestamptz` | PK(`job_name`) |
| `sys_async_job` | 异步导入/导出任务 | `id`、`job_type varchar(32)`、`status varchar(16)`（PENDING/RUNNING/SUCCESS/FAILED/CANCELLED）、`progress int`、`result_file_id bigint`、`error varchar(2000)`、`created_by bigint`、`created_at`、`finished_at` | `idx_job_owner(created_by,created_at)`；`idx_job_status(status)` |
| `sys_reminder_log` | 提醒去重/记录 | `id`、`biz_type varchar(32)`、`biz_id bigint`、`target_user bigint`、`channel varchar(16)`、`reminder_key varchar(100)`、`sent_at timestamptz`、`result varchar(16)` | `uk_reminder(biz_type,biz_id,target_user,reminder_key)`；`idx_reminder_due(sent_at)` |
| `sys_audit_hold` | 审计法律保留 | `id`、`audit_id bigint`、`reason varchar(1000)`、`created_by bigint`、`created_at`、`released_at` | `idx_hold_audit(audit_id)`；`idx_hold_active(released_at)` |

#### 4.2.2 合同与变更表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `biz_contract` | 合同主表 | `id`、`contract_no varchar(64)`、`name varchar(300)`、`contract_type_id bigint`、`draft_category varchar(32)`、`org_id bigint`、`handler_id bigint`、`counterparty_id bigint`、`status varchar(32)`、`current_stage varchar(16)`、`current_round_no int`、`current_version_id bigint`、`source_type varchar(16)`、`template_id bigint`、`parent_contract_id bigint`、`changed_version_no int`、`currency char(3)`、`total_amount numeric(18,2)`、`signed_at/archived_at/performing_at/finished_at timestamptz`、`deleted_at` | `uk_contract_no`；`idx_contract_org_status(org_id,status,created_at)`；`idx_contract_handler`；`idx_contract_type`；`idx_contract_parent`；`ck_contract_status` |
| `biz_contract_version` | 合同版本 | `id`、`contract_id bigint`、`version_no int`、`source_type varchar(16)`、`template_id bigint`、`main_file_id bigint`、`form_snapshot jsonb`、`stage varchar(16)`、`round_no int`、`status varchar(16)`（DRAFT/SUBMITTED/IMMUTABLE）、`created_by bigint`、`created_at` | `uk_cv(contract_id,version_no)`；`idx_cv_contract(contract_id,created_at DESC)` |
| `biz_contract_file` | 合同文件关联 | `id`、`contract_id bigint`、`version_id bigint`、`file_id bigint`、`file_role varchar(16)`（MAIN/ATTACHMENT/ARCHIVE/SIGNED/CHANGE）、`source varchar(16)`（TEMPLATE/UPLOAD/ATTACH_TEMPLATE/ESIGN/CHANGE）、`attachment_template_id bigint`、`display_name varchar(300)`、`sort int`、`deleted_at` | `idx_cf_contract(contract_id,file_role)`；`idx_cf_version(version_id)` |
| `biz_contract_party` | 合同相对方/参与方 | `id`、`contract_id bigint`、`party_type varchar(16)`（INTERNAL/EXTERNAL）、`counterparty_id bigint`、`party_name varchar(300)`、`party_role varchar(32)`、`contact_name varchar(100)`、`contact_mobile varchar(32)` | `idx_cp_contract(contract_id)` |
| `biz_contract_form_data` | 合同表单数据 | `id`、`contract_id bigint`、`form_id bigint`、`form_version int`、`data_json jsonb`、`version int`、`updated_by bigint`、`updated_at` | `uk_cfd(contract_id,form_id)`；`gin_cfd_data(data_json jsonb_path_ops)`（可选） |
| `biz_contract_field_value` | 字段投影（查询/筛选） | `id`、`contract_id bigint`、`field_id bigint`、`field_code varchar(64)`、`value_text text`、`value_num numeric(18,4)`、`value_date date`、`value_json jsonb` | `idx_cfv_contract(contract_id,field_id)`；`idx_cfv_text(field_code,value_text)`；`idx_cfv_num(field_code,value_num)` |
| `biz_contract_acl` | 合同 ACL 投影 | `id`、`contract_id bigint`、`subject_type varchar(16)`（USER/ORG/ROLE）、`subject_id bigint`、`permission varchar(16)`（READ/WRITE/MANAGE）、`source varchar(32)`（CREATOR/PARTICIPANT/ORG/ROLE/SHARE/ADMIN）、`created_at` | `uk_acl(contract_id,subject_type,subject_id,permission)`；`idx_acl_subject(subject_type,subject_id)` |
| `biz_contract_participant` | 合同参与人 | `id`、`contract_id bigint`、`user_id bigint`、`role_type varchar(32)`（DRAFTER/REVIEWER/APPROVER/SIGNER/ARCHIVER/PERFORMER/CC）、`source varchar(32)`、`active boolean`、`created_at` | `uk_participant(contract_id,user_id,role_type) WHERE active` |
| `biz_change_order` | 变更单 | `id`、`change_no varchar(64)`、`contract_id bigint`、`change_type varchar(16)`（SUPPLEMENT/SUSPEND/TERMINATE/RESCIND/FORM）、`title varchar(300)`、`reason varchar(2000)`、`status varchar(32)`（DRAFT/REVIEWING/REVIEW_COMPLETED/APPROVING/APPROVAL_COMPLETED/PENDING_SIGN/SIGNING/SIGN_COMPLETED/ARCHIVING/EFFECTIVE/CANCELLED）、`current_stage varchar(16)`、`current_version_id bigint`、`fast_track boolean not null default false`、`form_patch jsonb`、`effective_at timestamptz`、`effective_by bigint`、`deleted_at` | `uk_change_no`；`idx_change_contract(contract_id,status)`；`uk_active_change(contract_id) WHERE status IN ('DRAFT','REVIEWING','REVIEW_COMPLETED','APPROVING','APPROVAL_COMPLETED','PENDING_SIGN','SIGNING','SIGN_COMPLETED','ARCHIVING')`（默认；可配置放开） |
| `biz_change_version` | 变更单版本 | `id`、`change_order_id bigint`、`version_no int`、`change_type varchar(16)`、`main_file_id bigint`（当前版本的 active MAIN 文件指针，可空）、`form_patch jsonb`、`status varchar(16)`（DRAFT/SUBMITTED/IMMUTABLE）、`submitted_at`、`created_by bigint`、`created_at` | `uk_chv(change_order_id,version_no)`；`uk_chv_draft(change_order_id) WHERE status='DRAFT'`；`idx_chv_order(change_order_id,created_at)`；`idx_chv_status(status)` |
| `biz_change_file` | 变更文件（**按版本**） | `id`、`change_order_id bigint`、`change_version_id bigint not null`、`file_id bigint`、`file_role varchar(16)`（MAIN/ATTACHMENT）、`display_name varchar(300)`、`sort int`、`inactive_for_type boolean not null default false`、`deleted_at` | `idx_chf_version(change_version_id,file_role)`；`idx_chf_change(change_order_id)`；`uk_chf_version_file(change_version_id,file_id) WHERE deleted_at IS NULL` |
| `biz_contract_relation` | 合同关联（原合同/补充协议/变更单） | `id`、`from_contract_id bigint`、`to_contract_id bigint`、`relation_type varchar(32)`（CHANGE/SUPPLEMENT/ORDER） | `uk_relation(from_contract_id,to_contract_id,relation_type)` |
| `biz_agent_extraction` | Agent 字段提取建议 | `id`、`actor_id bigint`、`contract_id bigint`、`form_id bigint`、`source_type varchar(16)`（TEXT/FILE）、`source_file_id bigint`、`source_hash char(64)`、`slots_json jsonb`、`status varchar(16)`（DRAFT/CONFIRMED/APPLIED/CANCELLED/EXPIRED）、`expires_at timestamptz`、`applied_by bigint`、`applied_at timestamptz`、`created_at` | `idx_ae_actor(actor_id,created_at)`；`idx_ae_contract(contract_id)`；`idx_ae_expire(status,expires_at)` |

#### 4.2.3 评审表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `biz_review_round` | 评审轮次 | `id`、`contract_id bigint`、`biz_type varchar(32)`（CONTRACT/CHANGE_ORDER）、`biz_id bigint`、`round_no int`、`version_type varchar(32)`（CONTRACT_VERSION/CHANGE_VERSION）、`version_id bigint`、`change_order_id bigint`、`process_instance_id bigint`、`rule_id bigint`、`rule_version int`、`status varchar(16)`（ACTIVE/FINALIZED/CLOSED/COMPLETED/CANCELLED）、`started_by bigint`、`started_at`、`finalized_by bigint`、`finalized_at`、`completed_at`、`remark varchar(2000)` | `uk_rr(biz_type,biz_id,round_no)`；`uk_rr_active(biz_type,biz_id) WHERE status='ACTIVE'`；`idx_rr_process` |
| `biz_review_participant` | 评审人 | `id`、`round_id bigint`、`user_id bigint`、`source varchar(16)`（DEFAULT/INVITED/ADDED）、`status varchar(16)`（PENDING/SUBMITTED/REMOVED）、`finalizer boolean`、`edit_unlocked_at timestamptz`、`removed_by bigint`、`removed_reason varchar(1000)`、`removed_at` | `uk_rp(round_id,user_id) WHERE status<>'REMOVED'`；`idx_rp_user(user_id,status)` |
| `biz_review_opinion` | 评审意见 | `id`、`round_id bigint`、`participant_id bigint`、`user_id bigint`、`conclusion varchar(16)`（PASS/COMMENT）、`content text`、`attachment_json jsonb`、`status varchar(16)`（SUBMITTED/UPDATED/WITHDRAWN）、`submitted_at`、`updated_at`、`version int` | `uk_ro(round_id,user_id)`；`idx_ro_round` |
| `biz_review_opinion_history` | 意见历史 | `id`、`opinion_id bigint`、`conclusion varchar(16)`、`content text`、`edited_by bigint`、`edited_at` | `idx_roh_opinion(opinion_id,edited_at)` |
| `biz_review_comment` | 评审留言 | `id`、`contract_id bigint`、`round_id bigint`、`visibility varchar(16)`（INTERNAL/EXTERNAL）、`author_type varchar(16)`（INTERNAL/EXTERNAL）、`author_id bigint`、`author_name varchar(100)`、`content text`、`parent_id bigint`、`root_id bigint`、`deleted_at`、`created_at` | `idx_rc_round(round_id,created_at)`；`idx_rc_root(root_id,created_at)` |
| `biz_review_comment_attachment` | 留言附件 | `comment_id bigint`、`file_id bigint` | PK(`comment_id`,`file_id`) |
| `biz_review_comment_mention` | @提醒 | `comment_id bigint`、`user_id bigint`、`read_at` | PK(`comment_id`,`user_id`)；`idx_mention_user(user_id,read_at)` |
| `biz_review_share` | 外部分享 | `id`、`contract_id bigint`、`round_id bigint`、`share_no varchar(64)`、`token_hash char(64)`、`code_hash char(64)`、`permission varchar(16)`（READ_ONLY/EDIT）、`editable_fields jsonb not null default '[]'::jsonb`（字段 ID 白名单）、`allow_opinion_on_readonly boolean not null default false`、`invitee_name varchar(100)`、`invitee_email varchar(200)`、`status varchar(16)`（ACTIVE/REVOKED/EXPIRED）、`expires_at`、`fail_count int`、`max_fail int`、`created_by bigint`、`created_at`、`revoked_at` | `uk_share_no`；`uk_share_token(token_hash)`；`idx_share_contract(contract_id,status)` |
| `biz_review_share_session` | 外部会话 | `id`、`share_id bigint`、`session_hash char(64)`、`status varchar(16)`（ACTIVE/EXPIRED/REVOKED）、`expires_at`、`last_access_at`、`ip varchar(64)` | `uk_session_hash`；`idx_session_share` |
| `biz_review_share_access_log` | 外部访问日志 | `id`、`share_id bigint`、`action varchar(32)`（OPEN/VERIFY/VIEW/OPINION/COMMENT/DOWNLOAD/DENY）、`result varchar(16)`、`ip varchar(64)`、`user_agent varchar(500)`、`created_at` | `idx_sal_share(share_id,created_at)` |
| `biz_smart_review_suggestion` | 智能审查建议 | `id`、`contract_id bigint`、`round_id bigint`、`suggestion_key varchar(64)`、`severity varchar(16)`、`clause_ref varchar(200)`、`anchor varchar(200)`、`suggestion text`、`source varchar(200)`、`confidence numeric(5,4)`、`status varchar(16)`（NEW/APPLIED/IGNORED/EXPIRED）、`applied_by bigint`、`applied_at timestamptz`、`created_at` | `idx_srs_round(round_id,status)`；`idx_srs_contract(contract_id)` |

#### 4.2.4 审批、签署、归档表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `biz_approval_instance` | 审批实例 | `id`、`contract_id bigint`、`biz_type varchar(32)`（CONTRACT/CHANGE_ORDER）、`biz_id bigint`、`version_type varchar(32)`（CONTRACT_VERSION/CHANGE_VERSION）、`version_id bigint`、`change_order_id bigint`、`flow_id bigint`、`flow_version int`、`process_instance_id bigint`、`status varchar(16)`（RUNNING/APPROVED/REJECTED/WITHDRAWN/TERMINATED）、`match_snapshot jsonb`、`started_by bigint`、`started_at`、`ended_at`、`result varchar(16)`、`withdraw_reason varchar(2000)` | `uk_ai_active(biz_type,biz_id) WHERE status='RUNNING'`；`idx_ai_contract(contract_id,started_at DESC)` |
| `biz_approval_action` | 审批动作 | `id`、`instance_id bigint`、`node_instance_id bigint`、`task_id bigint`、`user_id bigint`、`action varchar(32)`（APPROVE/REJECT/RETURN/TRANSFER/ADD_SIGN/CC/WITHDRAW/SAVE_FORM）、`comment varchar(2000)`、`attachment_json jsonb`、`target_node_key varchar(64)`、`target_users jsonb`、`created_at` | `idx_aa_instance(instance_id,created_at)` |
| `biz_approval_cc` | 抄送 | `id`、`instance_id bigint`、`node_instance_id bigint`、`user_id bigint`、`created_by bigint`、`created_at` | `uk_acc(instance_id,node_instance_id,user_id)` |
| `biz_sign_instance` | 签署实例 | `id`、`contract_id bigint`、`biz_type varchar(32)`（CONTRACT/CHANGE_ORDER）、`biz_id bigint`、`version_type varchar(32)`（CONTRACT_VERSION/CHANGE_VERSION）、`version_id bigint`、`change_order_id bigint`、`flow_id bigint`、`flow_version int`、`process_instance_id bigint`、`sign_mode varchar(16)`（OFFLINE/ELECTRONIC）、`status varchar(16)`（PENDING/SIGNING/COMPLETED/REJECTED/WITHDRAWN/FAILED）、`started_by bigint`、`started_at`、`ended_at`、`reject_reason varchar(2000)`、`withdraw_reason varchar(2000)` | `uk_si_active(biz_type,biz_id) WHERE status IN ('PENDING','SIGNING')`；`idx_si_contract` |
| `biz_sign_party` | 签署方 | `id`、`sign_instance_id bigint`、`party_type varchar(16)`（OUR/COUNTER）、`party_name varchar(300)`、`seal_type varchar(64)`、`signer_name varchar(100)`、`signer_mobile varchar(32)`、`sign_order int`、`status varchar(16)`、`external_party_id varchar(128)` | `idx_sp_instance(sign_instance_id,sign_order)` |
| `biz_stage_comment` | 审批/签署阶段留言 | `id`、`stage_type varchar(16)`（APPROVAL/SIGN/ARCHIVE）、`stage_instance_id bigint`、`contract_id bigint`、`author_id bigint`、`content varchar(4000)`、`attachment_json jsonb`、`created_at`、`deleted_at` | `idx_stc_instance(stage_type,stage_instance_id,created_at)`；`ck_stc_content` |
| `biz_seal_registration` | 用印登记 | `id`、`sign_instance_id bigint`、`seal_type varchar(64)`、`seal_name varchar(128)`、`used_by bigint`、`used_at timestamptz`、`remark varchar(1000)`、`attachment_json jsonb`、`confirmed_by bigint`、`confirmed_at` | `uk_sr(sign_instance_id)` |
| `biz_esign_order` | 电子签单 | `id`、`sign_instance_id bigint`、`provider_code varchar(64)`、`external_order_no varchar(128)`、`idempotency_key varchar(128)`、`request_json jsonb`、`status varchar(16)`（SUBMITTING/SUBMITTED/SIGNING/SIGNED/FAILED/CLOSED）、`retry_count int`、`last_error varchar(2000)`、`submitted_at`、`finished_at` | `uk_eo_idem(sign_instance_id,idempotency_key)`；`uk_eo_external(external_order_no)`；`idx_eo_status(status,submitted_at)` |
| `biz_esign_callback` | 电子签回调 | `id`、`provider_code varchar(64)`、`event_id varchar(128)`、`external_order_no varchar(128)`、`event_type varchar(64)`、`payload jsonb`、`signature_valid boolean`、`processed boolean`、`process_result varchar(32)`、`error varchar(2000)`、`received_at`、`processed_at` | `uk_ec_event(provider_code,event_id)`；`idx_ec_order(external_order_no)`；`idx_ec_unprocessed(processed,received_at)` |
| `biz_archive_instance` | 归档实例 | `id`、`contract_id bigint`、`biz_type varchar(32)`（CONTRACT/CHANGE_ORDER）、`biz_id bigint`、`version_type varchar(32)`（CONTRACT_VERSION/CHANGE_VERSION）、`version_id bigint`、`change_order_id bigint`、`sign_instance_id bigint`、`flow_id bigint`、`flow_version int`、`process_instance_id bigint`、`archive_mode varchar(16)`（ONLINE/ELECTRONIC）、`status varchar(16)`（PENDING/PROCESSING/COMPLETED/WITHDRAWN/FAILED）、`retry_count int`、`archive_file_id bigint`、`started_by bigint`、`started_at`、`ended_at`、`withdraw_reason varchar(2000)` | `uk_ari_active(biz_type,biz_id) WHERE status IN ('PENDING','PROCESSING')`；`idx_ari_contract` |
| `biz_archive_action` | 归档动作 | `id`、`archive_instance_id bigint`、`node_instance_id bigint`、`task_id bigint`、`user_id bigint`、`action varchar(32)`（APPROVE/ADD_SIGN_BEFORE/ADD_SIGN_AFTER/CC/TRANSFER/RETURN/WITHDRAW）、`add_sign_mode varchar(8)`（ALL/ANY）、`target_users jsonb`、`target_node_key varchar(64)`、`reason varchar(2000)`、`created_at` | `idx_ara_instance(archive_instance_id,created_at)` |
| `biz_archive_file` | 归档文件 | `id`、`archive_instance_id bigint`、`file_id bigint`、`file_role varchar(16)`（ARCHIVE/SIGNED/ATTACHMENT）、`display_name varchar(300)`、`sort int`、`deleted_at` | `idx_arf_instance` |

#### 4.2.5 履约表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `biz_performance_type` | 履约类型 | `id`、`name varchar(200)`、`parent_id bigint`、`code varchar(64)`、`default_flag boolean`、`payment_approval boolean`、`manual_complete boolean`、`plan_form_id bigint`、`complete_form_id bigint`、`allow_partial boolean`（仅启用完成表单时生效；false 时服务端拒绝 <100% 登记）、`list_fields jsonb`、`reminder_days jsonb`（如 `[-7,1,7]`）、`status varchar(16)`、`deleted_at` | `uk_pt_code(code) WHERE deleted_at IS NULL`；`idx_pt_parent`；`ck_pt_partial CHECK (NOT allow_partial OR complete_form_id IS NOT NULL)` |
| `biz_performance_type_contract_type` | 履约类型可用合同类型 | `performance_type_id`、`contract_type_id` | PK(`performance_type_id`,`contract_type_id`) |
| `biz_performance_case` | 履约 case | `id`、`contract_id bigint`、`performance_type_id bigint`、`status varchar(16)`（ACTIVE/COMPLETED/SUSPENDED/CLOSED）、`started_by bigint`、`started_at`、`ended_by bigint`、`ended_at`、`end_remark varchar(2000)`、`close_reason varchar(1000)` | `uk_pc_active(contract_id) WHERE status IN ('ACTIVE','SUSPENDED')`；`idx_pc_type` |
| `biz_performance_plan` | 履约计划 | `id`、`case_id bigint`、`contract_id bigint`、`performance_type_id bigint`、`name varchar(300)`、`fee_item varchar(100)`、`plan_amount numeric(18,2)`、`plan_ratio numeric(7,4)`、`tax_rate numeric(7,4)`、`tax_amount numeric(18,2)`、`net_amount numeric(18,2)`、`owner_id bigint`、`due_date date`、`remark varchar(2000)`、`status varchar(16)`（PENDING/PARTIAL/COMPLETED/CANCELLED）、`completed_ratio numeric(7,4)`、`form_data jsonb`、`deleted_at` | `idx_pp_case(case_id,status)`；`idx_pp_owner(owner_id,status)`；`ck_pp_amount`；`ck_pp_ratio` |
| `biz_performance_record` | 履约完成记录 | `id`、`plan_id bigint`、`case_id bigint`、`contract_id bigint`、`actual_amount numeric(18,2)`、`declared_ratio numeric(7,4)`、`computed_ratio numeric(7,4)`、`complete_date date`、`diff_amount numeric(18,2)`、`completer_id bigint`、`reason varchar(2000)`、`remark varchar(2000)`、`record_type varchar(16)`（NORMAL/MANUAL_COMPLETE/REVERSE）、`status varchar(16)`（PENDING_APPROVAL/VALID/REVERSED/REJECTED）、`created_by bigint`、`created_at` | `idx_pr_plan(plan_id,created_at)`；`idx_pr_contract(contract_id,created_at)`；`ck_pr_amount` |

#### 4.2.6 内容库表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `cfg_template_category` | 模板分类 | `id`、`parent_id bigint`、`name varchar(200)`、`path varchar(1000)`、`sort int`、`deleted_at` | `idx_tc_parent`；`uk_tc_path(path) WHERE deleted_at IS NULL` |
| `cfg_template` | 模板主表 | `id`、`code varchar(64)`、`name varchar(300)`、`intro varchar(1000)`、`category_id bigint`、`contract_type_id bigint`、`source varchar(16)`（BLANK/UPLOAD/ZIP）、`body_mode varchar(16)`（DOCX/HTML）、`main_file_id bigint`、`draft_eligible boolean`、`status varchar(16)`（DRAFT/PUBLISHED/DISABLED）、`current_version_id bigint`、`published_at`、`deleted_at` | `uk_template_code`；`uk_template_name(category_id,name) WHERE deleted_at IS NULL`；`idx_template_cat(category_id,status)`；`idx_template_type(contract_type_id,status)`；`idx_template_name_trgm(name gin_trgm_ops)` |
| `cfg_template_version` | 模板版本 | `id`、`template_id bigint`、`version_no int`、`body_mode varchar(16)`、`body_file_id bigint`、`body_json jsonb`、`form_schema_snapshot jsonb`、`status varchar(16)`、`created_by bigint`、`created_at` | `uk_tv(template_id,version_no)` |
| `cfg_template_auth` | 模板授权 | `id`、`template_id bigint`、`subject_type varchar(16)`（USER/ROLE/ORG）、`subject_id bigint`、`include_children boolean` | `uk_ta(template_id,subject_type,subject_id)`；`idx_ta_subject(subject_type,subject_id)` |
| `cfg_template_attachment` | 模板关联附件模板 | `id`、`template_id bigint`、`attachment_template_id bigint`、`required boolean`、`sort int` | `uk_tat(template_id,attachment_template_id)` |
| `cfg_template_field_binding` | 模板字段绑定 | `id`、`template_version_id bigint`、`field_id bigint`、`anchor_key varchar(100)`、`anchor_json jsonb`、`copy_index int`、`amount_upper boolean`、`amount_unit varchar(16)`、`amount_jiao_fen boolean`、`counterparty_subfield varchar(64)`、`display_format varchar(64)` | `idx_tfb_version(template_version_id)`；`idx_tfb_field(field_id)` |
| `cfg_clause_category` | 条款分类 | `id`、`parent_id bigint`、`name varchar(200)`、`path varchar(1000)`、`sort int`、`deleted_at` | `idx_cc_parent` |
| `cfg_clause` | 条款主表 | `id`、`code varchar(64)`、`name varchar(300)`、`category_id bigint`、`expression varchar(500)`、`content text`、`status varchar(16)`、`current_version int`、`usage_count int`、`deleted_at` | `uk_clause_code`；`uk_clause_name(category_id,name) WHERE deleted_at IS NULL`；`idx_clause_cat`；`idx_clause_name_trgm(name gin_trgm_ops)` |
| `cfg_clause_version` | 条款版本 | `id`、`clause_id bigint`、`version_no int`、`content text`、`field_bindings jsonb`、`created_by bigint`、`created_at` | `uk_clv(clause_id,version_no)` |
| `cfg_clause_usage` | 条款使用情况 | `id`、`clause_id bigint`、`ref_type varchar(16)`（TEMPLATE/CONTRACT）、`ref_id bigint`、`created_at` | `uk_cu(clause_id,ref_type,ref_id)`；`idx_cu_ref(ref_type,ref_id)` |
| `cfg_sample_category` | 范本分类 | `id`、`parent_id bigint`、`name varchar(200)`、`path varchar(1000)`、`sort int`、`deleted_at` | `idx_sc_parent` |
| `cfg_sample` | 范本 | `id`、`code varchar(64)`、`name varchar(300)`、`intro varchar(1000)`、`source varchar(16)`、`issuer varchar(200)`、`category_id bigint`、`publish_date date`、`tags jsonb`、`main_file_id bigint`、`status varchar(16)`、`deleted_at` | `uk_sample_code`；`idx_sample_cat(category_id,status)` |

#### 4.2.7 管理基础与表单表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `cfg_contract_type` | 合同类型树 | `id`、`parent_id bigint`、`name varchar(200)`、`code varchar(64)`、`path varchar(1000)`、`batch_create_enabled boolean not null default false`、`review_checklist jsonb`、`status varchar(16)`、`sort int`、`deleted_at` | `uk_ct_code`；`idx_ct_parent`；`uk_ct_path` |
| `cfg_counterparty` | 相对方 | `id`、`party_type varchar(16)`（INTERNAL/EXTERNAL）、`name varchar(300)`、`credit_code varchar(64)`、`contact_name varchar(100)`、`contact_mobile varchar(32)`、`address varchar(500)`、`source varchar(32)`、`risk_level varchar(16)`、`risk_checked_at`、`status varchar(16)`、`deleted_at` | `idx_cp_type(party_type,status)`；`idx_cp_name_trgm(name gin_trgm_ops)`；`uk_cp_credit(credit_code) WHERE credit_code IS NOT NULL AND deleted_at IS NULL` |
| `cfg_counterparty_qualification` | 相对方资质 | `id`、`counterparty_id bigint`、`file_id bigint`、`qual_type varchar(64)`、`valid_until date`、`deleted_at` | `idx_cq_counterparty` |
| `cfg_counterparty_sync_log` | 一键填入/风险检测日志 | `id`、`counterparty_id bigint`、`source varchar(64)`、`action varchar(16)`（SYNC/RISK）、`matched boolean`、`payload jsonb`、`result varchar(16)`、`error varchar(1000)`、`created_at` | `idx_csl_counterparty(counterparty_id,created_at)` |
| `cfg_data_item` | 数据项 | `id`、`code varchar(64)`、`name varchar(200)`、`status varchar(16)`、`description varchar(500)` | `uk_di_code` |
| `cfg_field` | 字段池 | `id`、`code varchar(64)`、`name varchar(200)`、`field_type varchar(32)`、`format_json jsonb`、`rounding varchar(16)`、`scale smallint`、`required_default boolean`、`status varchar(16)`、`deleted_at` | `uk_field_code`；`idx_field_type`；`ck_field_type`；`ck_field_scale` |
| `cfg_field_data_item` | 字段关联数据项 | `field_id bigint`、`data_item_id bigint` | PK(`field_id`,`data_item_id`)；`idx_fdi_item` |
| `cfg_field_option` | 单选/多选选项 | `id`、`field_id bigint`、`option_value varchar(128)`、`option_label varchar(200)`、`sort int`、`status varchar(16)` | `uk_fo(field_id,option_value)` |
| `cfg_form` | 表单 | `id`、`code varchar(64)`、`name varchar(200)`、`data_item_id bigint`、`version int`、`status varchar(16)`（DRAFT/PUBLISHED/DISABLED）、`layout_json jsonb`、`published_at`、`deleted_at` | `uk_form_code`；`idx_form_item(data_item_id,status)` |
| `cfg_form_group` | 表单分组 | `id`、`form_id bigint`、`name varchar(200)`、`sort int`、`repeatable boolean`、`group_type varchar(16)` | `idx_fg_form(form_id,sort)` |
| `cfg_form_field` | 表单字段 | `id`、`form_id bigint`、`group_id bigint`、`field_id bigint`、`required boolean`、`readonly boolean`、`default_value jsonb`、`sort int`、`width int`、`visibility_rule jsonb` | `uk_ff(form_id,field_id)`；`idx_ff_group(group_id,sort)` |
| `cfg_form_version` | 表单版本快照 | `id`、`form_id bigint`、`version_no int`、`schema_json jsonb`、`status varchar(16)`、`published_by bigint`、`published_at` | `uk_fv(form_id,version_no)` |

#### 4.2.8 流程表

| 表 | 用途 | 关键字段（类型） | 约束/索引 |
| --- | --- | --- | --- |
| `wf_definition` | 流程/规则定义 | `id`、`code varchar(64)`、`name varchar(300)`、`stage_type varchar(16)`（MAIN/REVIEW/APPROVAL/SIGN/ARCHIVE）、`data_item_id bigint`、`biz_type_id bigint`（合同类型/履约类型等）、`biz_type_scope varchar(16)`（EXACT/PARENT/ANY）、`version int`、`status varchar(16)`（DRAFT/PUBLISHED/DISABLED）、`definition_json jsonb`、`condition_json jsonb`、`priority int`、`effective_from timestamptz`、`effective_to timestamptz`、`published_by bigint`、`published_at`、`deleted_at` | `uk_wf(code,version)`；`idx_wf_match(stage_type,data_item_id,biz_type_id,status,effective_from)`；`idx_wf_priority(stage_type,priority DESC)` |
| `wf_process_instance` | 流程实例 | `id`、`definition_id bigint`、`definition_version int`、`stage_type varchar(16)`、`biz_type varchar(32)`、`biz_id bigint`、`contract_id bigint`、`status varchar(16)`（RUNNING/COMPLETED/REJECTED/WITHDRAWN/TERMINATED）、`snapshot_json jsonb`、`current_node_key varchar(64)`、`started_by bigint`、`started_at`、`ended_at`、`version int` | `uk_wfpi_active(stage_type,biz_type,biz_id) WHERE status='RUNNING'`；`idx_wfpi_biz(biz_type,biz_id)`；`idx_wfpi_contract(contract_id,stage_type)` |
| `wf_node_instance` | 节点实例 | `id`、`process_instance_id bigint`、`node_key varchar(64)`、`node_name varchar(200)`、`node_type varchar(32)`（START/USER_TASK/EXCLUSIVE_GATEWAY/END/AD_HOC）、`seq_no int`、`visit_no int`、`status varchar(16)`（WAITING/ACTIVE/COMPLETED/SKIPPED/RETURNED/CANCELLED）、`multi_mode varchar(8)`（ALL/ANY）、`form_permission varchar(16)`（READ_ONLY/EDITABLE/PREVIEW_THEN_EDIT）、`default_view varchar(16)`（EDITOR/APPROVAL_FORM）、`assignee_snapshot jsonb`、`blocked_by_node_id bigint`、`started_at`、`ended_at`、`result varchar(16)`、`source varchar(16)`（NORMAL/AD_HOC） | `uk_wfni(process_instance_id,node_key,visit_no)`；`idx_wfni_active(process_instance_id,status)` |
| `wf_task` | 任务/待办 | `id`、`process_instance_id bigint`、`node_instance_id bigint`、`assignee_id bigint`、`status varchar(16)`（PENDING/BLOCKED/DONE/CANCELLED/TRANSFERRED）、`blocked_reason varchar(200)`、`action varchar(32)`、`comment varchar(2000)`、`due_at timestamptz`、`claimed_at`、`completed_at`、`version int` | `uk_wft_pending(node_instance_id,assignee_id) WHERE status='PENDING'`；`idx_wft_assignee(assignee_id,status,due_at)`；`idx_wft_instance(process_instance_id,status)` |
| `wf_action_log` | 流程动作日志 | `id`、`process_instance_id bigint`、`node_instance_id bigint`、`task_id bigint`、`actor_id bigint`、`action varchar(32)`、`from_status varchar(32)`、`to_status varchar(32)`、`target varchar(200)`、`reason varchar(2000)`、`payload_json jsonb`、`created_at` | `idx_wfal_instance(process_instance_id,created_at)`；`idx_wfal_task(task_id)` |
| `wf_variable` | 流程变量 | `process_instance_id bigint`、`name varchar(64)`、`value_json jsonb`、`updated_at` | PK(`process_instance_id`,`name`) |
| `wf_node_field_policy` | 节点字段权限 | `id`、`definition_id bigint`、`node_key varchar(64)`、`field_id bigint`、`permission varchar(16)`（HIDDEN/READ_ONLY/EDITABLE） | `uk_nfp(definition_id,node_key,field_id)`；`idx_nfp_node(definition_id,node_key)` |

### 4.3 核心表 DDL（按依赖顺序；片段）

> 执行顺序（按依赖）：`sys_org`、`sys_member`、`sys_member_org`、`sys_role`、`sys_permission` → `cfg_data_item`、`cfg_field`、`cfg_form`、`cfg_form_group` → `cfg_contract_type`、`cfg_counterparty`、`biz_performance_type` → `sys_file_object` → `biz_contract`、`biz_contract_version`、`biz_contract_file`、`biz_contract_acl` → `biz_change_order`、`biz_change_version`、`biz_change_file` → `wf_definition`、`wf_process_instance`、`wf_node_instance`、`wf_task` → 评审/审批/签署/归档/履约表 → `sys_audit_log`。以下片段列出核心表；其余表按 §4.2 的字段/约束/索引生成 Flyway 脚本，字段类型与约束不得弱化。

```sql
-- 由 DBA 在初始迁移执行；无权限时由运维预装
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 组织与成员（成员组织归属的唯一权威是 sys_member_org）
CREATE TABLE sys_org (
  id            bigint PRIMARY KEY,
  parent_id     bigint       NULL REFERENCES sys_org(id),
  name          varchar(200) NOT NULL,
  org_type      varchar(16)  NOT NULL,
  path          varchar(1000) NOT NULL,
  leader_id     bigint       NULL,
  supervisor_id bigint       NULL,
  sort          int          NOT NULL DEFAULT 0,
  status        varchar(16)  NOT NULL DEFAULT 'ENABLED',
  created_at    timestamptz  NOT NULL DEFAULT now(),
  deleted_at    timestamptz  NULL,
  CONSTRAINT ck_org_type CHECK (org_type IN ('COMPANY','DEPT')),
  CONSTRAINT ck_org_status CHECK (status IN ('ENABLED','DISABLED'))
);
CREATE UNIQUE INDEX uk_org_path ON sys_org(path) WHERE deleted_at IS NULL;
CREATE INDEX idx_org_parent ON sys_org(parent_id);

CREATE TABLE sys_member (
  id            bigint PRIMARY KEY,
  name          varchar(100) NOT NULL,
  email         varchar(200) NULL,
  mobile        varchar(32)  NULL,
  login_name    varchar(100) NOT NULL,
  password_hash varchar(200) NOT NULL,
  status        varchar(16)  NOT NULL DEFAULT 'ACTIVE',
  employee_no   varchar(64)  NULL,
  org_version   int          NOT NULL DEFAULT 0,
  last_login_at timestamptz  NULL,
  created_at    timestamptz  NOT NULL DEFAULT now(),
  deleted_at    timestamptz  NULL,
  CONSTRAINT ck_member_status CHECK (status IN ('ACTIVE','LEFT','DISABLED'))
);
CREATE UNIQUE INDEX uk_member_login ON sys_member(login_name) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uk_member_email ON sys_member(email) WHERE email IS NOT NULL AND deleted_at IS NULL;
CREATE UNIQUE INDEX uk_member_mobile ON sys_member(mobile) WHERE mobile IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX idx_member_status ON sys_member(status);

CREATE TABLE sys_member_org (
  id          bigint PRIMARY KEY,
  member_id   bigint      NOT NULL REFERENCES sys_member(id),
  org_id      bigint      NOT NULL REFERENCES sys_org(id),
  is_primary  boolean     NOT NULL DEFAULT false,
  status      varchar(16) NOT NULL DEFAULT 'ACTIVE',
  created_by  bigint      NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uk_member_org UNIQUE (member_id, org_id),
  CONSTRAINT ck_mo_status CHECK (status IN ('ACTIVE','DISABLED'))
);
-- 每个成员至多一个有效主组织
CREATE UNIQUE INDEX uk_member_primary
  ON sys_member_org(member_id)
  WHERE is_primary AND status = 'ACTIVE';
CREATE INDEX idx_mo_org ON sys_member_org(org_id, status);

-- 合同主表
CREATE TABLE biz_contract (
  id                    bigint PRIMARY KEY,
  contract_no           varchar(64)  NOT NULL,
  name                  varchar(300) NOT NULL,
  contract_type_id      bigint       NOT NULL REFERENCES cfg_contract_type(id),
  draft_category        varchar(32)  NOT NULL DEFAULT 'NORMAL',
  org_id                bigint       NOT NULL REFERENCES sys_org(id),
  handler_id            bigint       NOT NULL REFERENCES sys_member(id),
  counterparty_id       bigint       NULL REFERENCES cfg_counterparty(id),
  status                varchar(32)  NOT NULL,
  current_stage         varchar(16)  NULL,
  current_round_no      int          NOT NULL DEFAULT 0,
  current_version_id    bigint       NULL,
  source_type           varchar(16)  NOT NULL,
  template_id           bigint       NULL,
  parent_contract_id    bigint       NULL REFERENCES biz_contract(id),
  changed_version_no    int          NOT NULL DEFAULT 0,
  currency              char(3)      NOT NULL DEFAULT 'CNY',
  total_amount          numeric(18,2) NULL,
  signed_at             timestamptz  NULL,
  archived_at           timestamptz  NULL,
  performing_at         timestamptz  NULL,
  finished_at           timestamptz  NULL,
  version               int          NOT NULL DEFAULT 0,
  created_by            bigint       NOT NULL,
  created_at            timestamptz  NOT NULL DEFAULT now(),
  updated_by            bigint       NULL,
  updated_at            timestamptz  NOT NULL DEFAULT now(),
  deleted_at            timestamptz  NULL,
  CONSTRAINT ck_contract_status CHECK (status IN (
    'DRAFT','REVIEWING','REVIEW_COMPLETED','APPROVING','APPROVAL_COMPLETED',
    'PENDING_SIGN','SIGNING','SIGN_COMPLETED','ARCHIVING','ARCHIVED',
    'PERFORMING','PERFORMANCE_COMPLETED','SUSPENDED','TERMINATED','RESCINDED','CANCELLED')),
  CONSTRAINT ck_contract_source CHECK (source_type IN ('TEMPLATE','UPLOAD')),
  CONSTRAINT ck_contract_amount CHECK (total_amount IS NULL OR total_amount >= 0)
);
CREATE UNIQUE INDEX uk_contract_no ON biz_contract(contract_no);
CREATE INDEX idx_contract_org_status ON biz_contract(org_id, status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_contract_handler ON biz_contract(handler_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_contract_type ON biz_contract(contract_type_id);
CREATE INDEX idx_contract_parent ON biz_contract(parent_contract_id) WHERE parent_contract_id IS NOT NULL;

-- 合同版本
CREATE TABLE biz_contract_version (
  id             bigint PRIMARY KEY,
  contract_id    bigint       NOT NULL REFERENCES biz_contract(id),
  version_no     int          NOT NULL,
  source_type    varchar(16)  NOT NULL,
  template_id    bigint       NULL,
  main_file_id   bigint       NULL REFERENCES sys_file_object(id),
  form_snapshot  jsonb        NOT NULL DEFAULT '{}'::jsonb,
  stage          varchar(16)  NULL,
  round_no       int          NULL,
  status         varchar(16)  NOT NULL DEFAULT 'DRAFT',
  created_by     bigint       NOT NULL,
  created_at     timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT uk_cv UNIQUE (contract_id, version_no),
  CONSTRAINT ck_cv_status CHECK (status IN ('DRAFT','SUBMITTED','IMMUTABLE'))
);
CREATE INDEX idx_cv_contract ON biz_contract_version(contract_id, created_at DESC);

-- 合同 ACL 投影
CREATE TABLE biz_contract_acl (
  id            bigint PRIMARY KEY,
  contract_id   bigint      NOT NULL REFERENCES biz_contract(id),
  subject_type  varchar(16) NOT NULL,
  subject_id    bigint      NOT NULL,
  permission    varchar(16) NOT NULL,
  source        varchar(32) NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uk_acl UNIQUE (contract_id, subject_type, subject_id, permission),
  CONSTRAINT ck_acl_subject CHECK (subject_type IN ('USER','ORG','ROLE')),
  CONSTRAINT ck_acl_perm CHECK (permission IN ('READ','WRITE','MANAGE'))
);
CREATE INDEX idx_acl_subject ON biz_contract_acl(subject_type, subject_id);

-- 流程定义
CREATE TABLE wf_definition (
  id                bigint PRIMARY KEY,
  code              varchar(64)  NOT NULL,
  name              varchar(300) NOT NULL,
  stage_type        varchar(16)  NOT NULL,
  data_item_id      bigint       NOT NULL REFERENCES cfg_data_item(id),
  biz_type_id       bigint       NULL,
  biz_type_scope    varchar(16)  NOT NULL DEFAULT 'EXACT',
  version           int          NOT NULL,
  status            varchar(16)  NOT NULL DEFAULT 'DRAFT',
  definition_json   jsonb        NOT NULL,
  condition_json    jsonb        NOT NULL DEFAULT '{}'::jsonb,
  priority          int          NOT NULL DEFAULT 0,
  effective_from    timestamptz  NOT NULL DEFAULT now(),
  effective_to      timestamptz  NULL,
  published_by      bigint       NULL,
  published_at      timestamptz  NULL,
  deleted_at        timestamptz  NULL,
  CONSTRAINT uk_wf UNIQUE (code, version),
  CONSTRAINT ck_wf_stage CHECK (stage_type IN ('MAIN','REVIEW','APPROVAL','SIGN','ARCHIVE')),
  CONSTRAINT ck_wf_status CHECK (status IN ('DRAFT','PUBLISHED','DISABLED')),
  CONSTRAINT ck_wf_scope CHECK (biz_type_scope IN ('EXACT','PARENT','ANY'))
);
CREATE INDEX idx_wf_match ON wf_definition(stage_type, data_item_id, biz_type_id, status, effective_from);
CREATE INDEX idx_wf_priority ON wf_definition(stage_type, priority DESC);

-- 流程实例
CREATE TABLE wf_process_instance (
  id                  bigint PRIMARY KEY,
  definition_id       bigint      NOT NULL REFERENCES wf_definition(id),
  definition_version  int         NOT NULL,
  stage_type          varchar(16) NOT NULL,
  biz_type            varchar(32) NOT NULL,
  biz_id              bigint      NOT NULL,
  contract_id         bigint      NULL REFERENCES biz_contract(id),
  status              varchar(16) NOT NULL,
  snapshot_json       jsonb       NOT NULL,
  current_node_key    varchar(64) NULL,
  started_by          bigint      NOT NULL,
  started_at          timestamptz NOT NULL DEFAULT now(),
  ended_at            timestamptz NULL,
  version             int         NOT NULL DEFAULT 0,
  CONSTRAINT ck_wfpi_status CHECK (status IN ('RUNNING','COMPLETED','REJECTED','WITHDRAWN','TERMINATED'))
);
CREATE UNIQUE INDEX uk_wfpi_active
  ON wf_process_instance(stage_type, biz_type, biz_id)
  WHERE status = 'RUNNING';
CREATE INDEX idx_wfpi_biz ON wf_process_instance(biz_type, biz_id);
CREATE INDEX idx_wfpi_contract ON wf_process_instance(contract_id, stage_type);

-- 节点实例
CREATE TABLE wf_node_instance (
  id                    bigint PRIMARY KEY,
  process_instance_id   bigint      NOT NULL REFERENCES wf_process_instance(id),
  node_key              varchar(64) NOT NULL,
  node_name             varchar(200) NOT NULL,
  node_type             varchar(32) NOT NULL,
  seq_no                int         NOT NULL,
  visit_no              int         NOT NULL DEFAULT 1,
  status                varchar(16) NOT NULL,
  multi_mode            varchar(8)  NULL,
  form_permission       varchar(16) NULL,
  default_view          varchar(16) NULL,
  assignee_snapshot     jsonb       NOT NULL DEFAULT '[]'::jsonb,
  blocked_by_node_id    bigint      NULL,
  started_at            timestamptz NULL,
  ended_at              timestamptz NULL,
  result                varchar(16) NULL,
  source                varchar(16) NOT NULL DEFAULT 'NORMAL',
  CONSTRAINT uk_wfni UNIQUE (process_instance_id, node_key, visit_no),
  CONSTRAINT ck_wfni_status CHECK (status IN ('WAITING','ACTIVE','COMPLETED','SKIPPED','RETURNED','CANCELLED'))
);
CREATE INDEX idx_wfni_active ON wf_node_instance(process_instance_id, status);

-- 任务
CREATE TABLE wf_task (
  id                  bigint PRIMARY KEY,
  process_instance_id bigint      NOT NULL REFERENCES wf_process_instance(id),
  node_instance_id    bigint      NOT NULL REFERENCES wf_node_instance(id),
  assignee_id         bigint      NOT NULL REFERENCES sys_member(id),
  status              varchar(16) NOT NULL DEFAULT 'PENDING',
  blocked_reason      varchar(200) NULL,
  action              varchar(32) NULL,
  comment             varchar(2000) NULL,
  due_at              timestamptz NULL,
  claimed_at          timestamptz NULL,
  completed_at        timestamptz NULL,
  version             int         NOT NULL DEFAULT 0,
  CONSTRAINT ck_wft_status CHECK (status IN ('PENDING','BLOCKED','DONE','CANCELLED','TRANSFERRED'))
);
CREATE UNIQUE INDEX uk_wft_pending ON wf_task(node_instance_id, assignee_id) WHERE status = 'PENDING';
CREATE INDEX idx_wft_assignee ON wf_task(assignee_id, status, due_at);
CREATE INDEX idx_wft_instance ON wf_task(process_instance_id, status);

-- 字段池
CREATE TABLE cfg_field (
  id               bigint PRIMARY KEY,
  code             varchar(64)  NOT NULL,
  name             varchar(200) NOT NULL,
  field_type       varchar(32)  NOT NULL,
  format_json      jsonb        NOT NULL DEFAULT '{}'::jsonb,
  rounding         varchar(16)  NULL,
  scale            smallint     NULL,
  required_default boolean      NOT NULL DEFAULT false,
  status           varchar(16)  NOT NULL DEFAULT 'ENABLED',
  created_at       timestamptz  NOT NULL DEFAULT now(),
  deleted_at       timestamptz  NULL,
  CONSTRAINT uk_field_code UNIQUE (code),
  CONSTRAINT ck_field_type CHECK (field_type IN (
    'TEXT','TEXTAREA','SELECT','MULTI_SELECT','DATE','NUMBER','MONEY','FILE','TABLE',
    'DEPT','MEMBER','PASSWORD','I18N_TEXT','I18N_TEXTAREA','GROUP',
    'COUNTERPARTY_INTERNAL','COUNTERPARTY_EXTERNAL','MEMBER_RANGE','ENHANCED_FILE')),
  CONSTRAINT ck_field_scale CHECK (scale IS NULL OR scale BETWEEN 0 AND 2)
);

-- 表单字段
CREATE TABLE cfg_form_field (
  id              bigint PRIMARY KEY,
  form_id         bigint  NOT NULL REFERENCES cfg_form(id),
  group_id        bigint  NOT NULL REFERENCES cfg_form_group(id),
  field_id        bigint  NOT NULL REFERENCES cfg_field(id),
  required        boolean NOT NULL DEFAULT false,
  readonly        boolean NOT NULL DEFAULT false,
  default_value   jsonb   NULL,
  sort            int     NOT NULL DEFAULT 0,
  width           int     NULL,
  visibility_rule jsonb   NULL,
  CONSTRAINT uk_ff UNIQUE (form_id, field_id)
);
CREATE INDEX idx_ff_group ON cfg_form_field(group_id, sort);

-- 审计日志（按创建时间月分区）
CREATE TABLE sys_audit_log (
  id           bigint       NOT NULL,
  trace_id     varchar(64)  NOT NULL,
  actor_type   varchar(16)  NOT NULL,
  actor_id     bigint       NULL,
  actor_name   varchar(100) NULL,
  action       varchar(100) NOT NULL,
  object_type  varchar(64)  NOT NULL,
  object_id    bigint       NULL,
  before_json  jsonb        NULL,
  after_json   jsonb        NULL,
  reason       varchar(2000) NULL,
  result       varchar(16)  NOT NULL,
  ip           varchar(64)  NULL,
  user_agent   varchar(500) NULL,
  created_at   timestamptz  NOT NULL DEFAULT now(),
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX idx_audit_object ON sys_audit_log(object_type, object_id, created_at);
CREATE INDEX idx_audit_actor ON sys_audit_log(actor_id, created_at);
CREATE INDEX idx_audit_action ON sys_audit_log(action, created_at);

-- 初始分区（JOB-07 每月预建下月分区）
CREATE TABLE sys_audit_log_202612 PARTITION OF sys_audit_log
  FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');
CREATE TABLE sys_audit_log_202701 PARTITION OF sys_audit_log
  FOR VALUES FROM ('2027-01-01') TO ('2027-02-01');
```

### 4.3.1 阶段核心表 DDL

```sql
-- 变更单与变更版本（阶段表复用同一套实例模型）
CREATE TABLE biz_change_order (
  id                  bigint PRIMARY KEY,
  change_no           varchar(64)  NOT NULL,
  contract_id         bigint       NOT NULL REFERENCES biz_contract(id),
  change_type         varchar(16)  NOT NULL,
  title               varchar(300) NOT NULL,
  reason              varchar(2000) NULL,
  status              varchar(32)  NOT NULL DEFAULT 'DRAFT',
  current_stage       varchar(16)  NULL,
  current_version_id  bigint       NULL,
  fast_track          boolean      NOT NULL DEFAULT false,
  form_patch          jsonb        NOT NULL DEFAULT '{}'::jsonb,
  effective_at        timestamptz  NULL,
  effective_by        bigint       NULL,
  version             int          NOT NULL DEFAULT 0,
  created_by          bigint       NOT NULL,
  created_at          timestamptz  NOT NULL DEFAULT now(),
  updated_by          bigint       NULL,
  updated_at          timestamptz  NOT NULL DEFAULT now(),
  deleted_at          timestamptz  NULL,
  CONSTRAINT uk_change_no UNIQUE (change_no),
  CONSTRAINT ck_change_type CHECK (change_type IN ('SUPPLEMENT','SUSPEND','TERMINATE','RESCIND','FORM')),
  CONSTRAINT ck_change_status CHECK (status IN (
    'DRAFT','REVIEWING','REVIEW_COMPLETED','APPROVING','APPROVAL_COMPLETED',
    'PENDING_SIGN','SIGNING','SIGN_COMPLETED','ARCHIVING','EFFECTIVE','CANCELLED'))
);
CREATE UNIQUE INDEX uk_active_change ON biz_change_order(contract_id)
  WHERE status IN ('DRAFT','REVIEWING','REVIEW_COMPLETED','APPROVING','APPROVAL_COMPLETED',
                   'PENDING_SIGN','SIGNING','SIGN_COMPLETED','ARCHIVING');
CREATE INDEX idx_change_contract ON biz_change_order(contract_id, status);

CREATE TABLE biz_change_version (
  id              bigint PRIMARY KEY,
  change_order_id bigint      NOT NULL REFERENCES biz_change_order(id),
  version_no      int         NOT NULL,
  change_type     varchar(16) NOT NULL,
  main_file_id    bigint      NULL REFERENCES sys_file_object(id),
  form_patch      jsonb       NOT NULL DEFAULT '{}'::jsonb,
  status          varchar(16) NOT NULL DEFAULT 'DRAFT',
  submitted_at    timestamptz NULL,
  created_by      bigint      NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uk_chv UNIQUE (change_order_id, version_no),
  CONSTRAINT ck_chv_status CHECK (status IN ('DRAFT','SUBMITTED','IMMUTABLE'))
);
CREATE INDEX idx_chv_order ON biz_change_version(change_order_id, created_at);
CREATE INDEX idx_chv_status ON biz_change_version(status);
-- 每个变更单至多一个 DRAFT 版本（INV-36）
CREATE UNIQUE INDEX uk_chv_draft ON biz_change_version(change_order_id) WHERE status='DRAFT';

-- 变更文件：每个文件行恰好属于一个变更版本；当前版本视图与历史版本由此表还原
CREATE TABLE biz_change_file (
  id                 bigint PRIMARY KEY,
  change_order_id    bigint      NOT NULL REFERENCES biz_change_order(id),
  change_version_id  bigint      NOT NULL REFERENCES biz_change_version(id),
  file_id            bigint      NOT NULL REFERENCES sys_file_object(id),
  file_role          varchar(16) NOT NULL,
  display_name       varchar(300) NOT NULL,
  sort               int         NOT NULL DEFAULT 0,
  inactive_for_type  boolean     NOT NULL DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz NULL,
  CONSTRAINT ck_chf_role CHECK (file_role IN ('MAIN','ATTACHMENT'))
);
CREATE UNIQUE INDEX uk_chf_version_file ON biz_change_file(change_version_id, file_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_chf_version ON biz_change_file(change_version_id, file_role);
CREATE INDEX idx_chf_change ON biz_change_file(change_order_id);

-- 版本与文件生命周期（服务层事务）：
-- 1) CH-01 创建变更单时同时插入 v1(DRAFT) 并置 current_version_id=v1；
-- 2) 仅 DRAFT 版本允许增删文件/切换方式（inactive_for_type 只作用于该 DRAFT 版本）；
-- 3) 提交时在同一事务校验文件集合，v1 置 SUBMITTED，阶段实例引用 v1.id；
-- 4) 重提（CH-02A）时复制上一已提交版本的文件行生成 vN(DRAFT)，置 current_version_id=vN、变更单 status=DRAFT；旧版本文件行不修改、不删除。

-- 评审轮次（contract 阶段：biz_type=CONTRACT,biz_id=contract_id；变更阶段：biz_type=CHANGE_ORDER,biz_id=change_order_id）
CREATE TABLE biz_review_round (
  id                  bigint PRIMARY KEY,
  contract_id         bigint      NOT NULL REFERENCES biz_contract(id),
  biz_type            varchar(32) NOT NULL DEFAULT 'CONTRACT',
  biz_id              bigint      NOT NULL,
  round_no            int         NOT NULL,
  version_type        varchar(32) NOT NULL DEFAULT 'CONTRACT_VERSION',
  version_id          bigint      NOT NULL,
  change_order_id     bigint      NULL REFERENCES biz_change_order(id),
  process_instance_id bigint      NULL REFERENCES wf_process_instance(id),
  rule_id             bigint      NULL REFERENCES wf_definition(id),
  rule_version        int         NULL,
  status              varchar(16) NOT NULL DEFAULT 'ACTIVE',
  started_by          bigint      NOT NULL,
  started_at          timestamptz NOT NULL DEFAULT now(),
  finalized_by        bigint      NULL,
  finalized_at        timestamptz NULL,
  completed_at        timestamptz NULL,
  remark              varchar(2000) NULL,
  CONSTRAINT uk_rr UNIQUE (biz_type, biz_id, round_no),
  CONSTRAINT ck_rr_biz_type CHECK (biz_type IN ('CONTRACT','CHANGE_ORDER')),
  CONSTRAINT ck_rr_version_type CHECK (version_type IN ('CONTRACT_VERSION','CHANGE_VERSION')),
  CONSTRAINT ck_rr_status CHECK (status IN ('ACTIVE','FINALIZED','CLOSED','COMPLETED','CANCELLED'))
);
CREATE UNIQUE INDEX uk_rr_active ON biz_review_round(biz_type, biz_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_rr_process ON biz_review_round(process_instance_id);

-- 评审人
CREATE TABLE biz_review_participant (
  id               bigint PRIMARY KEY,
  round_id         bigint      NOT NULL REFERENCES biz_review_round(id),
  user_id          bigint      NOT NULL REFERENCES sys_member(id),
  source           varchar(16) NOT NULL DEFAULT 'DEFAULT',
  status           varchar(16) NOT NULL DEFAULT 'PENDING',
  finalizer        boolean     NOT NULL DEFAULT false,
  edit_unlocked_at timestamptz NULL,
  removed_by       bigint      NULL,
  removed_reason   varchar(1000) NULL,
  removed_at       timestamptz NULL,
  CONSTRAINT ck_rp_status CHECK (status IN ('PENDING','SUBMITTED','REMOVED'))
);
CREATE UNIQUE INDEX uk_rp ON biz_review_participant(round_id, user_id) WHERE status <> 'REMOVED';
CREATE INDEX idx_rp_user ON biz_review_participant(user_id, status);

-- 评审意见
CREATE TABLE biz_review_opinion (
  id              bigint PRIMARY KEY,
  round_id        bigint      NOT NULL REFERENCES biz_review_round(id),
  participant_id  bigint      NOT NULL REFERENCES biz_review_participant(id),
  user_id         bigint      NOT NULL REFERENCES sys_member(id),
  conclusion      varchar(16) NOT NULL,
  content         text        NULL,
  attachment_json jsonb       NULL,
  status          varchar(16) NOT NULL DEFAULT 'SUBMITTED',
  submitted_at    timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  version         int         NOT NULL DEFAULT 0,
  CONSTRAINT uk_ro UNIQUE (round_id, user_id),
  CONSTRAINT ck_ro_conclusion CHECK (conclusion IN ('PASS','COMMENT'))
);

-- 审批实例
CREATE TABLE biz_approval_instance (
  id                  bigint PRIMARY KEY,
  contract_id         bigint      NOT NULL REFERENCES biz_contract(id),
  biz_type            varchar(32) NOT NULL DEFAULT 'CONTRACT',
  biz_id              bigint      NOT NULL,
  version_type        varchar(32) NOT NULL DEFAULT 'CONTRACT_VERSION',
  version_id          bigint      NOT NULL,
  change_order_id     bigint      NULL REFERENCES biz_change_order(id),
  flow_id             bigint      NOT NULL REFERENCES wf_definition(id),
  flow_version        int         NOT NULL,
  process_instance_id bigint      NOT NULL REFERENCES wf_process_instance(id),
  status              varchar(16) NOT NULL DEFAULT 'RUNNING',
  match_snapshot      jsonb       NOT NULL DEFAULT '{}'::jsonb,
  started_by          bigint      NOT NULL,
  started_at          timestamptz NOT NULL DEFAULT now(),
  ended_at            timestamptz NULL,
  result              varchar(16) NULL,
  withdraw_reason     varchar(2000) NULL,
  CONSTRAINT ck_ai_biz_type CHECK (biz_type IN ('CONTRACT','CHANGE_ORDER')),
  CONSTRAINT ck_ai_version_type CHECK (version_type IN ('CONTRACT_VERSION','CHANGE_VERSION')),
  CONSTRAINT ck_ai_status CHECK (status IN ('RUNNING','APPROVED','REJECTED','WITHDRAWN','TERMINATED'))
);
CREATE UNIQUE INDEX uk_ai_active ON biz_approval_instance(biz_type, biz_id) WHERE status = 'RUNNING';
CREATE INDEX idx_ai_contract ON biz_approval_instance(contract_id, started_at DESC);

-- 签署实例
CREATE TABLE biz_sign_instance (
  id                  bigint PRIMARY KEY,
  contract_id         bigint      NOT NULL REFERENCES biz_contract(id),
  biz_type            varchar(32) NOT NULL DEFAULT 'CONTRACT',
  biz_id              bigint      NOT NULL,
  version_type        varchar(32) NOT NULL DEFAULT 'CONTRACT_VERSION',
  version_id          bigint      NOT NULL,
  change_order_id     bigint      NULL REFERENCES biz_change_order(id),
  flow_id             bigint      NOT NULL REFERENCES wf_definition(id),
  flow_version        int         NOT NULL,
  process_instance_id bigint      NOT NULL REFERENCES wf_process_instance(id),
  sign_mode           varchar(16) NOT NULL,
  status              varchar(16) NOT NULL DEFAULT 'PENDING',
  started_by          bigint      NOT NULL,
  started_at          timestamptz NOT NULL DEFAULT now(),
  ended_at            timestamptz NULL,
  reject_reason       varchar(2000) NULL,
  withdraw_reason     varchar(2000) NULL,
  CONSTRAINT ck_si_biz_type CHECK (biz_type IN ('CONTRACT','CHANGE_ORDER')),
  CONSTRAINT ck_si_version_type CHECK (version_type IN ('CONTRACT_VERSION','CHANGE_VERSION')),
  CONSTRAINT ck_si_mode CHECK (sign_mode IN ('OFFLINE','ELECTRONIC')),
  CONSTRAINT ck_si_status CHECK (status IN ('PENDING','SIGNING','COMPLETED','REJECTED','WITHDRAWN','FAILED'))
);
CREATE UNIQUE INDEX uk_si_active ON biz_sign_instance(biz_type, biz_id) WHERE status IN ('PENDING','SIGNING');
CREATE INDEX idx_si_contract ON biz_sign_instance(contract_id, started_at DESC);

-- 电子签单
CREATE TABLE biz_esign_order (
  id                 bigint PRIMARY KEY,
  sign_instance_id   bigint       NOT NULL REFERENCES biz_sign_instance(id),
  provider_code      varchar(64)  NOT NULL,
  external_order_no  varchar(128) NULL,
  idempotency_key    varchar(128) NOT NULL,
  request_json       jsonb        NOT NULL DEFAULT '{}'::jsonb,
  status             varchar(16)  NOT NULL DEFAULT 'SUBMITTING',
  retry_count        int          NOT NULL DEFAULT 0,
  last_error         varchar(2000) NULL,
  submitted_at       timestamptz  NULL,
  finished_at        timestamptz  NULL,
  CONSTRAINT uk_eo_idem UNIQUE (sign_instance_id, idempotency_key),
  CONSTRAINT uk_eo_external UNIQUE (external_order_no),
  CONSTRAINT ck_eo_status CHECK (status IN ('SUBMITTING','SUBMITTED','SIGNING','SIGNED','FAILED','CLOSED'))
);
CREATE INDEX idx_eo_status ON biz_esign_order(status, submitted_at);

-- 归档实例
CREATE TABLE biz_archive_instance (
  id                  bigint PRIMARY KEY,
  contract_id         bigint      NOT NULL REFERENCES biz_contract(id),
  biz_type            varchar(32) NOT NULL DEFAULT 'CONTRACT',
  biz_id              bigint      NOT NULL,
  version_type        varchar(32) NOT NULL DEFAULT 'CONTRACT_VERSION',
  version_id          bigint      NOT NULL,
  change_order_id     bigint      NULL REFERENCES biz_change_order(id),
  sign_instance_id    bigint      NULL REFERENCES biz_sign_instance(id),
  flow_id             bigint      NOT NULL REFERENCES wf_definition(id),
  flow_version        int         NOT NULL,
  process_instance_id bigint      NOT NULL REFERENCES wf_process_instance(id),
  archive_mode        varchar(16) NOT NULL,
  status              varchar(16) NOT NULL DEFAULT 'PENDING',
  retry_count         int         NOT NULL DEFAULT 0,
  archive_file_id     bigint      NULL REFERENCES sys_file_object(id),
  started_by          bigint      NOT NULL,
  started_at          timestamptz NOT NULL DEFAULT now(),
  ended_at            timestamptz NULL,
  withdraw_reason     varchar(2000) NULL,
  CONSTRAINT ck_ari_biz_type CHECK (biz_type IN ('CONTRACT','CHANGE_ORDER')),
  CONSTRAINT ck_ari_version_type CHECK (version_type IN ('CONTRACT_VERSION','CHANGE_VERSION')),
  CONSTRAINT ck_ari_mode CHECK (archive_mode IN ('ONLINE','ELECTRONIC')),
  CONSTRAINT ck_ari_status CHECK (status IN ('PENDING','PROCESSING','COMPLETED','WITHDRAWN','FAILED'))
);
CREATE UNIQUE INDEX uk_ari_active ON biz_archive_instance(biz_type, biz_id) WHERE status IN ('PENDING','PROCESSING');
CREATE INDEX idx_ari_contract ON biz_archive_instance(contract_id, started_at DESC);

-- 履约类型
CREATE TABLE biz_performance_type (
  id              bigint PRIMARY KEY,
  name            varchar(200) NOT NULL,
  parent_id       bigint       NULL,
  code            varchar(64)  NOT NULL,
  default_flag    boolean      NOT NULL DEFAULT false,
  payment_approval boolean     NOT NULL DEFAULT false,
  manual_complete boolean      NOT NULL DEFAULT false,
  plan_form_id    bigint       NULL,
  complete_form_id bigint      NULL,
  allow_partial   boolean      NOT NULL DEFAULT false,
  list_fields     jsonb        NOT NULL DEFAULT '[]'::jsonb,
  reminder_days   jsonb        NOT NULL DEFAULT '[]'::jsonb,
  CONSTRAINT ck_pt_form CHECK (NOT allow_partial OR complete_form_id IS NOT NULL),
  status          varchar(16)  NOT NULL DEFAULT 'ENABLED',
  deleted_at      timestamptz  NULL
);
CREATE UNIQUE INDEX uk_pt_code ON biz_performance_type(code) WHERE deleted_at IS NULL;

-- 履约 case
CREATE TABLE biz_performance_case (
  id                  bigint PRIMARY KEY,
  contract_id         bigint      NOT NULL REFERENCES biz_contract(id),
  performance_type_id bigint      NOT NULL REFERENCES biz_performance_type(id),
  status              varchar(16) NOT NULL DEFAULT 'ACTIVE',
  started_by          bigint      NOT NULL,
  started_at          timestamptz NOT NULL DEFAULT now(),
  ended_by            bigint      NULL,
  ended_at            timestamptz NULL,
  end_remark          varchar(2000) NULL,
  close_reason        varchar(1000) NULL,
  CONSTRAINT ck_pc_status CHECK (status IN ('ACTIVE','COMPLETED','SUSPENDED','CLOSED'))
);
CREATE UNIQUE INDEX uk_pc_active ON biz_performance_case(contract_id) WHERE status IN ('ACTIVE','SUSPENDED');

-- 履约计划
CREATE TABLE biz_performance_plan (
  id                  bigint PRIMARY KEY,
  case_id             bigint       NOT NULL REFERENCES biz_performance_case(id),
  contract_id         bigint       NOT NULL REFERENCES biz_contract(id),
  performance_type_id bigint       NOT NULL REFERENCES biz_performance_type(id),
  name                varchar(300) NOT NULL,
  fee_item            varchar(100) NULL,
  plan_amount         numeric(18,2) NOT NULL DEFAULT 0,
  plan_ratio          numeric(7,4) NOT NULL DEFAULT 0,
  tax_rate            numeric(7,4) NOT NULL DEFAULT 0,
  tax_amount          numeric(18,2) NOT NULL DEFAULT 0,
  net_amount          numeric(18,2) NOT NULL DEFAULT 0,
  owner_id            bigint       NOT NULL REFERENCES sys_member(id),
  due_date            date         NULL,
  remark              varchar(2000) NULL,
  status              varchar(16)  NOT NULL DEFAULT 'PENDING',
  completed_ratio     numeric(7,4) NOT NULL DEFAULT 0,
  form_data           jsonb        NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz  NOT NULL DEFAULT now(),
  updated_at          timestamptz  NOT NULL DEFAULT now(),
  deleted_at          timestamptz  NULL,
  CONSTRAINT ck_pp_amount CHECK (plan_amount >= 0 AND tax_amount >= 0),
  CONSTRAINT ck_pp_ratio CHECK (plan_ratio BETWEEN 0 AND 1 AND completed_ratio BETWEEN 0 AND 1),
  CONSTRAINT ck_pp_status CHECK (status IN ('PENDING','PARTIAL','COMPLETED','CANCELLED'))
);
CREATE INDEX idx_pp_case ON biz_performance_plan(case_id, status);
CREATE INDEX idx_pp_owner ON biz_performance_plan(owner_id, status);

-- 履约完成记录
CREATE TABLE biz_performance_record (
  id              bigint PRIMARY KEY,
  plan_id         bigint       NOT NULL REFERENCES biz_performance_plan(id),
  case_id         bigint       NOT NULL REFERENCES biz_performance_case(id),
  contract_id     bigint       NOT NULL REFERENCES biz_contract(id),
  actual_amount   numeric(18,2) NOT NULL DEFAULT 0,
  declared_ratio  numeric(7,4) NOT NULL DEFAULT 0,
  computed_ratio  numeric(7,4) NOT NULL DEFAULT 0,
  complete_date   date         NOT NULL,
  diff_amount     numeric(18,2) NOT NULL DEFAULT 0,
  completer_id    bigint       NOT NULL REFERENCES sys_member(id),
  reason          varchar(2000) NULL,
  remark          varchar(2000) NULL,
  record_type     varchar(16)  NOT NULL DEFAULT 'NORMAL',
  status          varchar(16)  NOT NULL DEFAULT 'VALID',
  created_by      bigint       NOT NULL,
  created_at      timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT ck_pr_type CHECK (record_type IN ('NORMAL','MANUAL_COMPLETE','REVERSE')),
  CONSTRAINT ck_pr_status CHECK (status IN ('PENDING_APPROVAL','VALID','REVERSED','REJECTED')),
  CONSTRAINT ck_pr_ratio CHECK (declared_ratio BETWEEN 0 AND 1 AND computed_ratio BETWEEN 0 AND 1),
  CONSTRAINT ck_pr_amount CHECK (actual_amount >= 0)
);
CREATE INDEX idx_pr_plan ON biz_performance_record(plan_id, created_at);
CREATE INDEX idx_pr_contract ON biz_performance_record(contract_id, created_at);
```

> 其余表按 §4.2 的字段与约束落地；所有 `varchar` 长度与 `CHECK` 枚举在 Flyway 脚本中展开。审计分区由 `JOB-07` 每月预建下月分区并归档过期分区。

### 4.4 文件与版本模型

```mermaid
flowchart LR
  U[上传] --> TMP[sys_file_object<br/>TEMP]
  TMP --> SCAN{病毒扫描}
  SCAN -->|感染| BAD[标记 INFECTED<br/>禁止引用]
  SCAN -->|通过| OK[sys_file_object<br/>ACTIVE]
  OK --> LINK[biz_contract_file / cfg_template.main_file_id / biz_archive_file]
  LINK --> VER[biz_contract_version<br/>version_no]
  VER --> IMM[提交后 IMMUTABLE]
  OK --> PREV[预览转换<br/>preview_status]
  OK --> DEL[逻辑删除<br/>deleted_at]
```

| 规则 | 设计 |
| --- | --- |
| 上传 | 前端向 `POST /files/presign-upload` 获取预签名 URL，直传对象存储；完成后调 `POST /files/complete-upload` 校验大小/哈希/扩展名 |
| 去重 | `(size, sha256)` 可命中已有对象则复用存储键，但业务文件记录独立 |
| 病毒扫描 | 上传完成即入扫描队列；`PENDING` 不得被业务引用；`INFECTED` 永久隔离并告警 |
| 版本 | 合同版本引用主文件；附件挂在合同/版本；替换主文件生成新文件记录 + 新版本（草稿可覆盖当前版本） |
| 不可变 | 进入评审/审批/签署/归档的版本 `status=IMMUTABLE`；文件对象不可覆盖，只能新增 |
| 预览 | 转换成功写 `preview_status=READY` 与预览对象键；失败保留 `FAILED`，前端降级下载 |
| 下载 | 每次下载生成短时效签名 URL（≤5 分钟），并写审计；外部下载受分享权限限制 |
| 删除 | 逻辑删除业务关联；文件对象在无引用且超过保留期后由 `JOB-08` 清理 |

### 4.5 审计与操作日志

| 日志 | 内容 | 写入方式 | 保留 |
| --- | --- | --- | --- |
| `sys_audit_log` | 业务关键动作、前后值、原因、结果、IP/UA | 与业务事务同事务，只追加 | 默认 ≥3 年（待 Q8），合同/签署/归档建议 ≥10 年 |
| `wf_action_log` | 流程节点动作、任务、目标节点、原因 | 与流程事务同事务 | 跟随合同生命周期 |
| `sys_login_log` | 登录成功/失败 | 异步 | 1 年（建议） |
| `biz_review_share_access_log` | 外部访问/验证/下载/拒绝 | 同步写 + 异步聚合 | 3 年（建议） |
| 应用日志 | 结构化 JSON，含 `trace_id`、`span_id`、用户、接口、耗时、错误码 | 日志采集 | 30–90 天（建议） |

**审计不可变性**：

- 应用账号只有 `INSERT/SELECT` 权限，无 `UPDATE/DELETE`；管理员查询通过只读账号。
- 导出审计需 `audit:export` 权限，导出动作本身写审计。
- 审计内容脱敏：手机号中间 4 位、邮箱局部、密码/令牌永不记录。
- 审计分区可归档到冷存储；恢复需审批。

### 4.6 软删除与引用保护

| 场景 | 规则 |
| --- | --- |
| 业务数据删除 | 一律 `deleted_at`；列表默认过滤；管理员可查询已删除 |
| 唯一约束 | 使用 `WHERE deleted_at IS NULL` 的部分唯一索引，允许“删除后重建同名”但保留历史 |
| 引用检查 | `ReferenceGuard` 按引用登记表检查：合同引用模板/条款/类型/相对方/字段/表单/流程/角色/组织；存在引用则拒绝并返回引用位置 |
| 在途流程 | 合同存在 `RUNNING` 流程时禁止删除/作废；只能终止或完成 |
| 文件 | 被版本、比对、审计、归档引用时禁止物理清理；保留期内可恢复 |
| 数据库 FK | 核心引用 `ON DELETE RESTRICT`；日志表不建 FK |
| 物理清理 | 仅 `JOB-08` 按保留期清理临时文件、过期预览、已删除且无引用的对象；清理前二次校验并审计 |

### 4.7 编号规则

| 对象 | 格式 | 生成 | 唯一性 |
| --- | --- | --- | --- |
| 合同 | `HT-{orgCode}-{yyyyMM}-{6位流水}` | `sys_sequence` 按 `HT:{orgCode}:{yyyyMM}` 原子递增；Redis 段缓存可选 | 全局唯一 |
| 变更单 | `BG-{orgCode}-{yyyyMM}-{6位流水}` | 同上 | 全局唯一 |
| 评审轮次 | 合同内 `1..n` | `max(round_no)+1` + 唯一索引 | 合同内唯一 |
| 合同版本 | 合同内 `1..n` | `max(version_no)+1` + 唯一索引 | 合同内唯一 |
| 模板/条款/范本编码 | 用户可填，空则 `TPL-/CLA-/SMP-` + 8 位 Base32 | 应用生成 | 全局唯一 |
| 待办/消息 | 雪花 ID | 应用生成 | 全局唯一 |
| 电子签幂等键 | `SIGN:{signInstanceId}:{attemptNo}` | 应用生成 | 签署实例内唯一 |

> 编号生成允许跳号（事务回滚/缓存丢失），不允许重复；对外展示以数据库唯一约束为准。

### 4.8 索引、分区与查询

| 场景 | 索引/策略 |
| --- | --- |
| 我的合同列表 | `biz_contract(org_id,status,created_at DESC)` + ACL 子查询；高频筛选字段投影到 `biz_contract_field_value` |
| 任务中心 | `wf_task(assignee_id,status,due_at)` + `sys_todo(assignee_id,status,due_at)`；分页按 `due_at,id` |
| 合同详情 | 主键 + 版本/文件/ACL 按 `contract_id` 索引；避免 N+1，批量 `IN` 查询 |
| 审计检索 | 月分区 + `(object_type,object_id,created_at)`；时间范围必填，默认近 30 天 |
| Outbox | `(status,next_retry_at)` 部分索引；Worker `FOR UPDATE SKIP LOCKED` |
| 全文检索 | 模板/条款名称用 `pg_trgm` GIN；合同名称/编号用 B-tree + trigram（可选） |
| 大表分区 | `sys_audit_log` 按月；`biz_contract_version`/`biz_performance_record` 可按年（数据量达阈值后） |
| JSONB | 仅对确需筛选的字段建表达式索引；避免全表 GIN 写入放大 |

### 4.9 数据量与容量估算（设计假设）

| 对象 | 3 年估算 | 依据 |
| --- | --- | --- |
| 合同 | 100 万 | NFR-02 建议值 |
| 合同版本 | 1,000 万（平均 10 版） | 评审轮次/变更/签署各产生版本 |
| 合同文件 | 500 万对象 / 50TB | 平均 10MB，含附件/归档/签署 |
| 评审意见 | 2,000 万 | 每合同平均 20 条 |
| 审批/签署/归档任务 | 3,000 万 | 每合同平均 30 个节点任务 |
| 履约计划/记录 | 500 万 / 2,000 万 | 每合同平均 5 计划、4 记录 |
| 审计日志 | 2 亿/年 | 每合同约 100 事件 + 管理操作 |
| 数据库 | 2–4TB（含索引/TOAST） | 版本 JSONB 与审计为主 |

> 以上为设计估算，不是实测；需在 Q8 确认容量目标后复核。

### 4.10 若企业标准为 MySQL 8 的移植注意

| PostgreSQL | MySQL 8 替代 |
| --- | --- |
| `jsonb` | `json`（无 JSONB 二进制/路径索引） |
| 部分唯一索引 | 生成列 + 唯一索引（如 `active_flag`），或应用层锁 |
| `FOR UPDATE SKIP LOCKED` | 支持；语法一致 |
| `gin_trgm_ops` | 全文索引或外部搜索 |
| 分区表 | `RANGE` 分区；唯一键需含分区键 |
| `timestamptz` | `datetime(6)` + 应用统一 UTC/东八区转换 |

> 本文按 PostgreSQL 设计；若强制 MySQL，需单独评审迁移脚本与索引策略，不能直接套用 DDL。

---

## 5. D5 合同状态机

### 5.1 状态建模口径

合同状态采用**单一主状态** `biz_contract.status`，承载主链路与法律终态；变更过程放在 `biz_change_order.status`，避免两套“合同状态”互相覆盖。`CHANGED`（已变更）是派生展示：`changed_version_no > 0`，不单独占用主状态。

| 维度 | 字段 | 取值 | 说明 |
| --- | --- | --- | --- |
| 主状态 | `biz_contract.status` | 16 个枚举（见 5.2） | 同一时刻只有一个；列表、详情、按钮、服务端守卫均以此为准 |
| 变更状态 | `biz_change_order.status` | DRAFT/REVIEWING/REVIEW_COMPLETED/APPROVING/APPROVAL_COMPLETED/PENDING_SIGN/SIGNING/SIGN_COMPLETED/ARCHIVING/EFFECTIVE/CANCELLED | 变更单独立生命周期；阶段实例通过 `biz_type=CHANGE_ORDER`、`biz_id=change_order_id`、`version_id=change_version_id` 关联 |
| 已变更标记 | `changed_version_no` | 0..n | 每次生效 +1；详情展示“已变更 n 次” |
| 删除 | `deleted_at` | null/时间 | 与 `CANCELLED` 不同：作废是业务状态，删除是记录隐藏 |

与 `requirement.md` §6.1 的映射：

| 需求基线状态 | 本文落点 |
| --- | --- |
| `DRAFT` | `biz_contract.status=DRAFT` |
| `REVIEWING` | `REVIEWING` |
| `REVIEW_COMPLETED` | `REVIEW_COMPLETED` |
| `APPROVING` | `APPROVING` |
| `APPROVAL_COMPLETED` | `APPROVAL_COMPLETED` |
| `PENDING_SIGN` / `SIGNING` / `SIGN_COMPLETED` | 同名 |
| `ARCHIVING` / `ARCHIVED` | 同名 |
| `PERFORMING` / `PERFORMANCE_COMPLETED` | 同名 |
| `CHANGE_DRAFT` | `biz_change_order.status=DRAFT` |
| `CHANGED` | `changed_version_no > 0` 的派生标记 |
| `SUSPENDED` / `TERMINATED` / `RESCINDED` | 同名合同主状态，由变更生效进入 |
| `CANCELLED` | 同名合同主状态 + `deleted_at` |

### 5.2 合同状态枚举

| 状态 | 中文 | 类别 | 进入条件 | 允许的主要操作 | 终态 |
| --- | --- | --- | --- | --- | --- |
| `DRAFT` | 起草中 | 活动 | 创建合同 | 编辑表单/文件/附件/履约计划；保存；发起评审；按配置直接发起审批；作废 | 否 |
| `REVIEWING` | 评审中 | 活动 | 评审实例启动 | 评审人提交/更新意见；定稿；新轮次；完成评审；留言；催办；增删评审人；分享 | 否 |
| `REVIEW_COMPLETED` | 评审完成 | 活动 | 完成整个评审；审批拒绝/撤回回退 | 查看；修改（按权限）；发起审批；发起变更（按资格） | 否 |
| `APPROVING` | 审批中 | 活动 | 审批实例启动 | 审批人通过/拒绝；转交/加签/退回/撤回/抄送；按节点权限改表单 | 否 |
| `APPROVAL_COMPLETED` | 审批通过 | 活动 | 审批全部节点通过 | 发起签署；查看；发起变更 | 否 |
| `PENDING_SIGN` | 待签署 | 活动 | 签署任务创建；拒绝/撤回回退 | 开始办理；提交电子签；撤回；重新发起（新实例） | 否 |
| `SIGNING` | 签署中 | 活动 | 线下开始办理/电子签提交成功 | 用印登记确认；电子签回传；拒绝；退回；催办；查看 | 否 |
| `SIGN_COMPLETED` | 签署完成 | 活动 | 用印确认/电子签成功 | 线上归档；等待电子归档；发起变更 | 否 |
| `ARCHIVING` | 归档中 | 活动 | 线上归档发起/电子归档受理 | 归档审核；加签/抄送/转交/退回；按规则撤回 | 否 |
| `ARCHIVED` | 已归档 | 活动 | 归档流程完成 | 发起履约；查看/下载；发起变更 | 否 |
| `PERFORMING` | 履约中 | 活动 | 履约 case 启动 | 登记完成；编辑计划；单项/批量完成；结束履约；发起变更 | 否 |
| `PERFORMANCE_COMPLETED` | 履约完成 | 终态 | 结束履约确认 | 查看；下载；审计；发起变更（Q2 待确认） | 是 |
| `SUSPENDED` | 已中止 | 半终态 | 中止变更生效 | 查看；发起终止/解除变更（`fast_track`）；不得签署/归档/履约 | 否（恢复路径待确认） |
| `TERMINATED` | 已终止 | 终态 | 终止变更生效 | 查看；审计；下载 | 是 |
| `RESCINDED` | 已解除 | 终态 | 解除变更生效 | 查看；审计；下载 | 是 |
| `CANCELLED` | 已作废 | 终态 | 有权限作废且无在途流程 | 查看（管理员）；审计 | 是 |

### 5.3 合同状态迁移表

> 守卫简写：`P(x)`=具备权限 x；`NO_ACTIVE(stage)`=该阶段无 RUNNING 实例；`REASON`=原因必填；`VER`=版本号匹配；`CFG(x)`=配置允许。任何迁移均需 `deleted_at IS NULL` 且 `status` 匹配。

| ID | From | Event | Guard | Actions | To | Side effects |
| --- | --- | --- | --- | --- | --- | --- |
| CT-01 | — | `CREATE_CONTRACT` | P(`contract:create`)；类型启用；组织有效且 `orgId ∈ sys_member_org(ACTIVE)`；主合同来源合法；模板授权（按所选组织） | 生成编号；创建合同/版本/表单/ACL；写审计 | `DRAFT` | `ContractCreated`；我的合同出现“起草中” |
| CT-02 | `DRAFT` | `SAVE_DRAFT` | P(`contract:update`)；VER；状态=DRAFT | 更新表单/文件/附件/履约计划；version+1 | `DRAFT` | `ContractUpdated`；不产生待办 |
| CT-03 | `DRAFT` | `START_REVIEW` | P(`review:start`)；评审规则唯一匹配；≥1 评审人；主文件存在；`NO_ACTIVE(REVIEW)` | 创建轮次 1/版本快照/流程实例/任务；合同状态更新 | `REVIEWING` | `ReviewStarted`；评审人待办；经办人可查看 |
| CT-04 | `DRAFT` | `START_APPROVAL_DIRECT` | P(`approval:start`)；主流程允许跳过评审；审批规则唯一匹配；`NO_ACTIVE(APPROVAL)` | 创建审批实例/快照/首节点任务 | `APPROVING` | `ApprovalStarted`；记录“跳过评审” |
| CT-05 | 任意非终态（状态 ∈ `allowedDeleteStates`） | `CANCEL` | P(`contract:cancel`)；状态在“允许删除的状态节点”内；`NO_ACTIVE(any)`；REASON | 状态置 CANCELLED；关闭待办；不置 `deleted_at`（逻辑删除走 `DELETE`） | `CANCELLED` | `ContractCancelled`；编号不复用 |
| CT-06 | `REVIEWING` | `SUBMIT_OPINION`（**首次提交**） | P(`review:opinion`)；当前轮评审人且参与者 `PENDING`；本人任务 `PENDING`；无意见模式/编辑锁满足；轮次 `ACTIVE` | 写意见（`SUBMITTED`）/首条历史；参与者 `SUBMITTED`；任务 `DONE`；更新时间 | `REVIEWING` | `ReviewOpinionSubmitted`；进程更新 |
| CT-06A | `REVIEWING` | `UPDATE_OPINION`（**更新**） | P(`review:opinion`)；轮次 `ACTIVE`（未定稿）；参与者 `SUBMITTED`（非 `REMOVED`）；意见归属本人；**不要求任务 `PENDING`** | 意见内容/结论覆盖写（`status=UPDATED`）；追加一条历史；`version+1`；**任务状态不变** | `REVIEWING` | `ReviewOpinionUpdated`；进程显示最新内容与更新记录 |
| CT-07 | `REVIEWING` | `FINALIZE_ROUND` | P(`review:finalize`)；本轮 ACTIVE；定稿策略满足（全员/任意时刻）；附件/子项约束满足 | 轮次 FINALIZED；记录定稿人/时间；关闭未完成人待办（任意时刻策略） | `REVIEWING` | `ReviewRoundFinalized`；可发起新轮次/完成 |
| CT-08 | `REVIEWING` | `START_NEXT_ROUND` | P(`review:manage`)；文件来源二选一；评审人非空；新轮次路径允许；轮次 FINALIZED（或配置允许评审中） | 旧轮 CLOSED；新轮 ACTIVE；版本+1；生成新任务 | `REVIEWING` | `ReviewRoundStarted`；旧轮只读 |
| CT-09 | `REVIEWING` | `COMPLETE_REVIEW` | P(`review:complete`)；本轮 FINALIZED；无未完成附件/子项约束；REASON 可选 | 轮次 COMPLETED；合同状态更新；关闭评审待办；版本 IMMUTABLE | `REVIEW_COMPLETED` | `ReviewCompleted`；审批入口可见 |
| CT-10 | `REVIEW_COMPLETED` | `START_APPROVAL` | P(`approval:start`)；审批规则唯一匹配；`NO_ACTIVE(APPROVAL)`；版本可用 | 创建审批实例/快照/首节点任务 | `APPROVING` | `ApprovalStarted` |
| CT-11 | `APPROVING` | `APPROVE_NODE` | P(`approval:handle`)；当前节点处理人；任务 PENDING；表单权限允许 | 任务 DONE；会签/或签判定；推进下一节点 | `APPROVING` | `ApprovalNodeCompleted`；下一节点待办 |
| CT-12 | `APPROVING` | `APPROVE_FINAL` | 最后一个节点通过；无拒绝/退回 | 实例 APPROVED；关闭任务；合同状态更新 | `APPROVAL_COMPLETED` | `ApprovalApproved`；签署入口可见 |
| CT-13 | `APPROVING` | `REJECT` | P(`approval:handle`)；当前任务；REASON；流程允许拒绝 | 实例 REJECTED；关闭全部任务；合同回退 | `REVIEW_COMPLETED` | `ApprovalRejected`；拒绝意见/附件可查；可修改重提；若 `current_round_no=0`，详情标注“未评审（直接审批）” |
| CT-14 | `APPROVING` | `WITHDRAW` | P(`approval:withdraw`)；撤回策略允许（允许/首节点后禁）；REASON | 实例 WITHDRAWN；关闭任务；合同回退 | `REVIEW_COMPLETED` | `ApprovalWithdrawn`；重提创建新实例；若 `current_round_no=0`，标注“未评审（直接审批）” |
| CT-15 | `APPROVING` | `RETURN_NODE` | P(`approval:return`)；目标节点在允许列表；REASON | 当前节点 RETURNED；目标节点新 visit ACTIVE；目标待办 | `APPROVING` | `ApprovalNodeReturned`；原待办关闭；意见保留 |
| CT-16 | `APPROVAL_COMPLETED` | `START_SIGN` | P(`sign:start`)；签署规则唯一匹配；`NO_ACTIVE(SIGN)`；版本可用 | 创建签署实例/快照/首节点任务 | `PENDING_SIGN` | `SignStarted`；签署负责人待办 |
| CT-17 | `PENDING_SIGN` | `START_HANDLE` | P(`sign:handle`)；当前节点处理人；任务 PENDING | 记录开始办理时间；合同状态更新 | `SIGNING` | 待办保持；进程记录“开始办理” |
| CT-18 | `PENDING_SIGN` | `SUBMIT_ESIGN` | P(`sign:handle`)；签署信息必填且格式合法；厂商可用；幂等 | 创建电子签单（SUBMITTING）；合同状态更新 | `SIGNING` | `EsignSubmitted`；Outbox 提交；失败可重试 |
| CT-19 | `SIGNING` | `CONFIRM_SEAL` | P(`sign:handle`)；线下分支；用印信息完整；任务 PENDING | 用印登记确认；任务 DONE；实例 COMPLETED | `SIGN_COMPLETED` | `SignCompleted`；可归档 |
| CT-20 | `SIGNING` | `ESIGN_SUCCESS` | 电子签回调验签通过；事件未处理；订单匹配；文件哈希通过 | 订单 SIGNED；实例 COMPLETED；保存签署文件 | `SIGN_COMPLETED` | `SignCompleted`；触发自动归档 |
| CT-21 | `SIGNING`/`PENDING_SIGN` | `SIGN_REJECT` | P(`sign:handle`)；REASON；当前任务 PENDING | 实例 REJECTED；关闭任务 | `PENDING_SIGN` | `SignRejected`；原因可查；可重新发起 |
| CT-22 | `SIGNING`/`PENDING_SIGN` | `SIGN_WITHDRAW` | P(`sign:withdraw`)；撤回限制允许；REASON | 实例 WITHDRAWN；关闭任务 | `PENDING_SIGN` | `SignWithdrawn`；记录撤回人/时间 |
| CT-23 | `SIGNING` | `SIGN_RETURN` | P(`sign:return`)；目标节点在本阶段允许列表；REASON | 当前节点 RETURNED；目标节点新 visit；待办重建 | `SIGNING` | 实例继续；不新建签署单 |
| CT-24 | `SIGN_COMPLETED` | `START_ARCHIVE` | P(`archive:start`)；归档规则唯一匹配；线上归档文件必填；`NO_ACTIVE(ARCHIVE)` | 创建归档实例/快照/节点任务；保存归档文件 | `ARCHIVING` | `ArchiveStarted`；归档处理人待办 |
| CT-25 | `SIGN_COMPLETED` | `ESIGN_AUTO_ARCHIVE` | 电子签成功；电子归档开关；规则匹配；文件校验通过 | 创建归档实例；默认自动完成；保存签署文件 | `ARCHIVED` | `ArchiveCompleted`；可发起履约 |
| CT-26 | `ARCHIVING` | `ARCHIVE_NODE_APPROVE` | P(`archive:handle`)；当前节点处理人；任务 PENDING | 任务 DONE；会签/或签；推进 | `ARCHIVING` | 节点进程更新 |
| CT-27 | `ARCHIVING` | `ARCHIVE_COMPLETE` | 归档流程终节点通过 | 实例 COMPLETED；合同状态更新；文件 IMMUTABLE | `ARCHIVED` | `ArchiveCompleted`；履约入口可见 |
| CT-28 | `ARCHIVING` | `ARCHIVE_WITHDRAW` | P(`archive:withdraw`)；归档规则允许；REASON | 实例 WITHDRAWN；关闭任务 | `SIGN_COMPLETED` | `ArchiveWithdrawn`；可重新归档 |
| CT-29 | `ARCHIVED` | `START_PERFORMANCE` | P(`performance:start`)；存在履约计划；履约类型匹配；`NO_ACTIVE(PERFORMANCE)` | 创建 case；计划生成任务；合同状态更新 | `PERFORMING` | `PerformanceStarted`；负责人待办 |
| CT-30 | `PERFORMING` | `FINISH_PERFORMANCE` | P(`performance:finish`)；结束说明；未完成计划二次确认；REASON | case COMPLETED；关闭任务；合同状态更新 | `PERFORMANCE_COMPLETED` | `PerformanceCompleted`；合同只读 |
| CT-31 | `REVIEW_COMPLETED`/`APPROVAL_COMPLETED`/`PENDING_SIGN`/`SIGNING`/`SIGN_COMPLETED`/`ARCHIVING`/`ARCHIVED`/`PERFORMING` | `CHANGE_SUSPEND_EFFECTIVE` | 变更单 EFFECTIVE；类型=中止；P(`change:effective`)；原合同非终态 | 关闭活动阶段实例/待办；记录生效版本 | `SUSPENDED` | `ChangeOrderEffective`；关闭阶段实例；performance case→SUSPENDED；禁止签署/归档/履约 |
| CT-32 | `REVIEW_COMPLETED`/`APPROVAL_COMPLETED`/`PENDING_SIGN`/`SIGNING`/`SIGN_COMPLETED`/`ARCHIVING`/`ARCHIVED`/`PERFORMING` | `CHANGE_TERMINATE_EFFECTIVE` | 变更单 EFFECTIVE；类型=终止；P(`change:effective`)；原合同非终态 | 关闭活动实例/待办；记录生效版本 | `TERMINATED` | `ChangeOrderEffective`；关闭阶段实例；performance case→CLOSED；合同只读 |
| CT-33 | `REVIEW_COMPLETED`/`APPROVAL_COMPLETED`/`PENDING_SIGN`/`SIGNING`/`SIGN_COMPLETED`/`ARCHIVING`/`ARCHIVED`/`PERFORMING` | `CHANGE_RESCIND_EFFECTIVE` | 变更单 EFFECTIVE；类型=解除；P(`change:effective`)；原合同非终态 | 关闭活动实例/待办；记录生效版本 | `RESCINDED` | `ChangeOrderEffective`；关闭阶段实例；performance case→CLOSED；合同只读 |
| CT-34 | `SUSPENDED` | `CHANGE_TERMINATE_EFFECTIVE` / `CHANGE_RESCIND_EFFECTIVE` | 变更生效；权限 | 状态更新 | `TERMINATED` / `RESCINDED` | 合同只读 |
| CT-35 | `SUSPENDED` | `RESUME_EFFECTIVE`（预留） | 产品确认恢复语义后启用；P(`change:effective`) | 恢复至中止前状态（快照） | 原状态 | **未实现，待 Q2 确认** |
| CT-36 | 任意非终态 | `ADMIN_TERMINATE`（运维） | 仅平台管理员 + 二次确认 + REASON；无业务替代路径 | 终止实例；写安全审计 | `TERMINATED` | 告警；需人工复核 |
| CT-37 | `PENDING_SIGN` | `START_SIGN_REISSUE` | 旧签署实例为 `REJECTED`/`WITHDRAWN`；`NO_ACTIVE(SIGN)`；P(`sign:start`)；签署规则匹配 | 创建新签署实例/快照/首节点任务；旧实例保留 | `PENDING_SIGN` | `SignReissued`；新待办；旧记录可查 |
| CT-38 | `ARCHIVING` | `ARCHIVE_FAIL` | 归档实例 FAILED；REASON；无其他活动归档 | 实例 FAILED；关闭任务 | `SIGN_COMPLETED` | 告警；`retry_count+1`；可重新发起归档 |

> CT-31..CT-33 的 `From` 列出所有可能被变更影响的状态；实际是否允许发起变更由 §5.10.1 的资格配置决定（默认仅 `SIGN_COMPLETED` 及之后）。若资格配置未放开，签署中/待签署等状态不会出现这些迁移。

> `DELETE /contracts/{id}` 不是状态迁移：仅校验 `status ∈ allowedDeleteStates` 且 `NO_ACTIVE(any)`，置 `deleted_at`，status 不变，写审计。`CANCEL` 才进入 `CANCELLED` 终态。

**终态**：`PERFORMANCE_COMPLETED`、`TERMINATED`、`RESCINDED`、`CANCELLED`。终态不得再发起评审/审批/签署/归档/履约；只允许查看、下载、审计；变更是否允许由 Q2 决定（默认不允许）。

### 5.4 合同状态图

```mermaid
stateDiagram-v2
  [*] --> DRAFT: 创建合同
  DRAFT --> REVIEWING: 发起评审
  DRAFT --> APPROVING: 直接发起审批
  DRAFT --> CANCELLED: 作废
  REVIEWING --> REVIEW_COMPLETED: 完成整个评审
  REVIEW_COMPLETED --> APPROVING: 发起审批
  APPROVING --> APPROVAL_COMPLETED: 全部节点通过
  APPROVING --> REVIEW_COMPLETED: 拒绝或撤回
  APPROVAL_COMPLETED --> PENDING_SIGN: 发起签署
  PENDING_SIGN --> SIGNING: 开始办理或提交电子签
  SIGNING --> SIGN_COMPLETED: 用印确认或电子签成功
  SIGNING --> PENDING_SIGN: 拒绝或撤回
  SIGN_COMPLETED --> ARCHIVING: 线上归档
  SIGN_COMPLETED --> ARCHIVED: 电子自动归档
  ARCHIVING --> ARCHIVED: 归档完成
  ARCHIVING --> SIGN_COMPLETED: 撤回归档
  ARCHIVED --> PERFORMING: 发起履约
  PERFORMING --> PERFORMANCE_COMPLETED: 结束履约
  REVIEW_COMPLETED --> SUSPENDED: 中止变更生效
  REVIEW_COMPLETED --> TERMINATED: 终止变更生效
  REVIEW_COMPLETED --> RESCINDED: 解除变更生效
  APPROVAL_COMPLETED --> SUSPENDED: 中止变更生效
  APPROVAL_COMPLETED --> TERMINATED: 终止变更生效
  APPROVAL_COMPLETED --> RESCINDED: 解除变更生效
  PENDING_SIGN --> SUSPENDED: 中止变更生效
  PENDING_SIGN --> TERMINATED: 终止变更生效
  PENDING_SIGN --> RESCINDED: 解除变更生效
  SIGNING --> SUSPENDED: 中止变更生效
  SIGNING --> TERMINATED: 终止变更生效
  SIGNING --> RESCINDED: 解除变更生效
  SIGN_COMPLETED --> SUSPENDED: 中止变更生效
  SIGN_COMPLETED --> TERMINATED: 终止变更生效
  SIGN_COMPLETED --> RESCINDED: 解除变更生效
  ARCHIVING --> SUSPENDED: 中止变更生效
  ARCHIVING --> TERMINATED: 终止变更生效
  ARCHIVING --> RESCINDED: 解除变更生效
  ARCHIVED --> SUSPENDED: 中止变更生效
  ARCHIVED --> TERMINATED: 终止变更生效
  ARCHIVED --> RESCINDED: 解除变更生效
  PERFORMING --> SUSPENDED: 中止变更生效
  PERFORMING --> TERMINATED: 终止变更生效
  PERFORMING --> RESCINDED: 解除变更生效
  SUSPENDED --> TERMINATED: 终止变更生效
  SUSPENDED --> RESCINDED: 解除变更生效
  PERFORMANCE_COMPLETED --> [*]
  TERMINATED --> [*]
  RESCINDED --> [*]
  CANCELLED --> [*]
```

> 为可读性，图中将“中止/终止/解除”的多个来源合并为代表性边；实际守卫以 5.3 表为准。

### 5.5 评审轮次状态机

#### 5.5.1 轮次与参与人状态

| 对象 | 状态 | 说明 |
| --- | --- | --- |
| 轮次 `biz_review_round` | `ACTIVE` | 当前轮，可提交/更新意见、留言、催办 |
|  | `FINALIZED` | 已定稿，正文默认只读；可发起新轮次或完成整个评审 |
|  | `CLOSED` | 被新轮次替代，只读 |
|  | `COMPLETED` | 整个评审完成，只读 |
|  | `CANCELLED` | 异常终止（管理员/合同终止），只读 |
| 参与人 `biz_review_participant` | `PENDING` | 尚未首次提交；任务 `PENDING` |
|  | `SUBMITTED` | 已首次提交；任务 `DONE`；允许在轮次 `ACTIVE` 且未触发定稿只读时继续更新意见 |
|  | `REMOVED` | 被移除，任务关闭，历史意见保留 |

#### 5.5.2 轮次迁移

| ID | From | Event | Guard | To | 副作用 |
| --- | --- | --- | --- | --- | --- |
| RR-01 | — | `START_ROUND` | 合同可评审；规则匹配；≥1 评审人；无 ACTIVE 轮 | `ACTIVE` | 新建轮次/版本/参与者/任务；`ReviewStarted` |
| RR-02 | `ACTIVE` | `SUBMIT_OPINION`（首次） | 参与者 `PENDING`；本人任务 `PENDING`；无意见模式检查；轮次 `ACTIVE` | `ACTIVE` | 意见 upsert + 首条历史；参与者 `SUBMITTED`；任务 `DONE` |
| RR-02A | `ACTIVE` | `UPDATE_OPINION`（更新） | 参与者 `SUBMITTED`；意见归属本人；轮次 `ACTIVE`（未定稿）；**不要求任务 `PENDING`** | `ACTIVE` | 意见覆盖（`status=UPDATED`）+ 追加历史 + `version+1`；任务状态不变；写审计 |
| RR-03 | `ACTIVE` | `INVITE` | P(`review:manage`)；被邀请人有效；未在轮次中 | `ACTIVE` | 新参与者 PENDING；新任务；审计 |
| RR-04 | `ACTIVE` | `REMOVE` | P(`review:manage`)；REASON；不是最后一名未完成人（或已邀请替补） | `ACTIVE` | 参与者 REMOVED；任务 CANCELLED；意见保留；审计 |
| RR-05 | `ACTIVE` | `FINALIZE` | P(`review:finalize`)；策略满足；附件/子项约束满足 | `FINALIZED` | 记录定稿人/时间；按“任意时刻”关闭未完成人任务；版本 IMMUTABLE |
| RR-06 | `FINALIZED` | `START_NEXT_ROUND` | P(`review:manage`)；文件来源二选一；评审人非空；路径允许 | 旧 `CLOSED`，新 `ACTIVE` | 轮次号+1；版本+1；新任务；旧轮只读 |
| RR-07 | `ACTIVE` | `START_NEXT_ROUND`（评审中） | 配置允许“评审中发起新轮次”；其余同 RR-06 | 旧 `CLOSED`，新 `ACTIVE` | 旧轮未完成任务关闭；历史保留 |
| RR-08 | `FINALIZED` | `COMPLETE_REVIEW` | P(`review:complete`)；合同 REVIEWING | `COMPLETED` | 合同→REVIEW_COMPLETED；关闭待办；`ReviewCompleted` |
| RR-09 | `ACTIVE`/`FINALIZED` | `CANCEL` | 合同终止/管理员；REASON | `CANCELLED` | 关闭任务；审计 |
| RR-10 | `CLOSED`/`COMPLETED`/`CANCELLED` | 任意写操作 | — | 拒绝 | `ERR-4221` 轮次只读 |

#### 5.5.3 定稿条件（可判定）

设：

- `requiredReviewers` = 本轮未移除的评审人集合；
- `submittedReviewers` = 已提交意见的评审人集合；
- `attachmentFinalized` = 附件评审约束是否满足；
- `childFinalized` = 子数据项约束是否满足；
- `policy.finalizeMode` = `ALL_SUBMITTED` | `ANYTIME`；
- `policy.attachmentFirst` = `NONE` | `CHILD_FIRST` | `AUTO_FINALIZE_CHILD`。

则 `FINALIZE` 守卫：

```text
if policy.finalizeMode == ALL_SUBMITTED:
    require submittedReviewers == requiredReviewers
else:
    require true   # 任意时刻，但有定稿权限
require attachmentFinalized if policy.attachmentFirst == CHILD_FIRST
require childFinalized if policy.attachmentFirst == CHILD_FIRST
require round.status == ACTIVE
require hasPermission(actor, 'review:finalize')
```

- `ALL_SUBMITTED` 未满足时返回 `ERR-4220`，`details.pendingUsers` 列出未完成人。
- `ANYTIME` 定稿后，未提交人的任务关闭，参与人保留 `PENDING` 但任务 `CANCELLED`，并在进程记录“定稿时未提交”；**不得再首次提交**。已提交人的意见更新按 RR-02A 处理：定稿后轮次非 `ACTIVE`，一律拒绝；`allow_edit_after_finalize` 仅控制正文/表单编辑。
- `AUTO_FINALIZE_CHILD`：主项定稿时，自动对未定稿子项/附件执行定稿并写 `AUTO_FINALIZED` 记录；失败则阻止主项定稿。

#### 5.5.4 新轮次路径

| 路径 | 语义 | 运行时 |
| --- | --- | --- |
| `DISABLED` | 不允许新轮次 | 按钮不可见；接口 `ERR-4220` |
| `CURRENT_NODE` | 从当前节点发起 | 复用当前节点定义，新轮次从该节点开始 |
| `DIRECT_NODE` | 直接到指定节点 | 从 `targetNodeKey` 开始；其余节点跳过并记录 |
| `ORIGINAL_FLOW` | 按原评审流到达 | 从开始节点重新走一遍；历史节点作为参考 |
| `USER_SELECT` | 由用户选择 | 请求必须带 `startNodeKey`，服务端校验在允许集合 |

### 5.6 审批状态机

#### 5.6.1 实例/节点/任务状态

| 对象 | 状态 | 说明 |
| --- | --- | --- |
| 实例 | `RUNNING` | 可推进；同一合同仅一个 |
|  | `APPROVED` | 全部节点通过 |
|  | `REJECTED` | 任一节点拒绝且策略为终止 |
|  | `WITHDRAWN` | 发起人/经办人撤回 |
|  | `TERMINATED` | 合同终止/管理员终止 |
| 节点 | `WAITING` | 尚未到达；或被前加签阻塞 |
|  | `ACTIVE` | 当前节点，有待办 |
|  | `COMPLETED` | 会签全通过/或签一人通过 |
|  | `SKIPPED` | 条件跳过/自动通过/无人跳过 |
|  | `RETURNED` | 被退回 |
|  | `CANCELLED` | 实例结束/退回后旧节点取消 |
| 任务 | `PENDING` | 待办理 |
|  | `BLOCKED` | 等待前加签完成；不可办理，任务中心不显示为可办 |
|  | `DONE` | 已办理 |
|  | `CANCELLED` | 关闭（退回/撤回/或签他人通过） |
|  | `TRANSFERRED` | 已转交 |

#### 5.6.2 节点完成算法

```text
onTaskComplete(task, action):
  tx:
    task = SELECT ... FOR UPDATE WHERE id=? AND status='PENDING'
    if task is null: throw ERR-4091 (已被处理)
    if action == APPROVE:
       task.status = DONE; task.action=APPROVE
       if node.multiMode == ANY:
           node.status=COMPLETED; node.result=APPROVED
           cancelOtherPendingTasks(node, reason='或签已通过')
           advance(node)
       else: # ALL
           if existsPendingTask(node): node stays ACTIVE
           else: node.status=COMPLETED; node.result=APPROVED; advance(node)
    if action == REJECT:
       task.status=DONE; task.action=REJECT
       node.status=COMPLETED; node.result=REJECTED
       cancelOtherPendingTasks(node)
       instance.status=REJECTED
       business.onRejected(instance)
    if action == RETURN:
       node.status=RETURNED
       cancelOtherPendingTasks(node)
       target = resolveReturnTarget(node, request.targetNodeKey)
       createVisit(target, visit_no+1, ACTIVE)
       createTasks(target)
    if action == TRANSFER:
       task.status=TRANSFERRED
       createTask(node, targetUser)
    if action == ADD_SIGN_BEFORE:
       adhoc = createAdHocNode(before=node, users, mode)
       node.status=WAITING; node.blocked_by_node_id=adhoc.id
       markNodeTasksBlocked(node, reason='等待前加签完成')
       createTasks(adhoc)
    if action == ADD_SIGN_AFTER:
       adhoc = createAdHocNode(after=node, users, mode)
       # 当前节点通过后先走 adhoc，再进入下一节点
```

**前加签细节**：当前节点任务置 `BLOCKED`（`blocked_reason=等待前加签完成`），`node.status=WAITING` 且 `blocked_by_node_id` 指向加签节点；任务中心默认只列 `PENDING`，办理接口校验 `node.status=ACTIVE`，否则返回 `ERR-4094`“当前节点等待前加签完成”。加签节点完成后，恢复 `node.status=ACTIVE`、清空 `blocked_by_node_id`、任务恢复 `PENDING`，当前人继续办理。

**后加签细节**：当前节点通过后，若存在后加签节点，先激活加签节点，待其完成后再进入下一节点；加签节点与会签/或签规则一致。

#### 5.6.3 审批迁移

| ID | From | Event | Guard | To | 副作用 |
| --- | --- | --- | --- | --- | --- |
| AP-01 | — | `START_APPROVAL` | 规则唯一匹配；合同状态允许；无 RUNNING 实例 | `RUNNING` | 快照；首节点；任务；`ApprovalStarted` |
| AP-02 | `RUNNING` | `APPROVE` | 任务 PENDING；节点 ACTIVE；表单权限允许 | `RUNNING`（非终节点）/`APPROVED`（终节点） | 节点完成并推进；见 5.6.2；`ApprovalNodeCompleted` |
| AP-03 | `RUNNING` | `REJECT` | 任务 PENDING；REASON；流程允许拒绝 | `REJECTED` | 关闭任务；合同回退；`ApprovalRejected` |
| AP-04 | `RUNNING` | `RETURN` | 目标节点在允许列表；REASON；`returnMode`/`resubmitMode` 已配置 | `RUNNING` | 当前节点 RETURNED；目标节点新 visit；目标完成后按 `resubmitMode` 重提交；`ApprovalNodeReturned` |
| AP-05 | `RUNNING` | `TRANSFER` | 目标人有效；任务 PENDING；REASON/说明 | `RUNNING` | 原任务 TRANSFERRED；新任务；审计 |
| AP-06 | `RUNNING` | `ADD_SIGN_BEFORE` | 加签人有效、非重复；REASON；节点 ACTIVE | `RUNNING` | 前加签节点；当前节点 WAITING |
| AP-07 | `RUNNING` | `ADD_SIGN_AFTER` | 加签人有效、非重复；REASON；节点 ACTIVE；位置=AFTER | `RUNNING` | 后加签节点；当前节点通过后执行 |
| AP-08 | `RUNNING` | `CC` | 目标人有效；节点 ACTIVE | `RUNNING` | 仅消息，不生成任务 |
| AP-09 | `RUNNING` | `WITHDRAW` | 策略允许；REASON；发起人/经办人权限 | `WITHDRAWN` | 关闭任务；合同回退；`ApprovalWithdrawn` |
| AP-10 | `RUNNING` | `AUTO_PASS_NODE` | 发起人=审批人 或 相邻审批人相同；配置开启 | `RUNNING` | 节点 `SKIPPED`；记录 `AUTO_PASS`；继续下一节点 |
| AP-11 | `RUNNING` | `CONDITION_SKIP_NODE` | 节点条件命中；配置开启 | `RUNNING` | 节点 `SKIPPED`；记录条件与命中值 |
| AP-12 | `RUNNING` | `NO_ASSIGNEE_STAY` | 取人为空；配置 STAY | `RUNNING` | 节点 `ACTIVE` 无任务；告警 `NODE_NO_ASSIGNEE`；等待 `ASSIGN_NO_ASSIGNEE` |
| AP-13 | `RUNNING` | `NO_ASSIGNEE_SKIP` | 取人为空；配置 SKIP | `RUNNING` | 节点 `SKIPPED`；记录“无人跳过”；继续 |
| AP-14 | `RUNNING` | `TERMINATE` | 合同终止/管理员；REASON | `TERMINATED` | 关闭任务；`ApprovalTerminated` |
| AP-15 | `APPROVED`/`REJECTED`/`WITHDRAWN`/`TERMINATED` | 任意办理 | — | —（拒绝） | `ERR-4094` 实例已结束 |
| AP-16 | `RUNNING` | `ASSIGN_NO_ASSIGNEE` | 节点 `ACTIVE` 无任务；管理员指派；目标人有效；REASON | `RUNNING` | 创建任务/待办；节点恢复可办；审计 |

> AP-10..AP-13、AP-16 只改变节点/任务，**实例状态保持 `RUNNING`**；不要把节点状态写入实例状态列。

**拒绝策略**：`rejectPolicy = END_INSTANCE`（默认）| `RETURN_TO_PREV`。默认拒绝结束实例并回评审完成；若配置 `RETURN_TO_PREV`，则等价于一次退回并保留实例，需产品确认（Q2/Q3）。MVP 只实现 `END_INSTANCE`，其余返回 `ERR-5090`。

### 5.7 签署状态机

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> SIGNING: 开始办理 / 提交电子签
  SIGNING --> COMPLETED: 用印确认 / 电子签成功
  SIGNING --> PENDING: 拒绝 / 撤回
  SIGNING --> SIGNING: 选节点退回
  PENDING --> WITHDRAWN: 撤回
  PENDING --> REJECTED: 拒绝
  PENDING --> PENDING: 重新发起（新实例）
  COMPLETED --> [*]
  WITHDRAWN --> [*]
  REJECTED --> [*]
```

| ID | From | Event | Guard | To | 副作用 |
| --- | --- | --- | --- | --- | --- |
| SG-01 | — | `START_SIGN` | 审批完成/待签署；规则匹配；方式在允许集合 | `PENDING` | 节点/任务；业务主体（合同或变更单）置 `PENDING_SIGN` |
| SG-02 | `PENDING` | `START_HANDLE` | 当前节点处理人；任务 PENDING；线下分支 | `SIGNING` | 记录开始时间；业务主体置 `SIGNING` |
| SG-03 | `PENDING` | `SUBMIT_ESIGN` | 信息完整；厂商可用；幂等 | `SIGNING` | 电子签单；Outbox；业务主体置 `SIGNING` |
| SG-04 | `SIGNING` | `CONFIRM_SEAL` | 用印登记完整；当前任务 | `COMPLETED` | 业务主体置 `SIGN_COMPLETED`；`SignCompleted` |
| SG-05 | `SIGNING` | `ESIGN_SUCCESS` | 验签/事件/哈希/订单匹配 | `COMPLETED` | 保存签署文件；业务主体置 `SIGN_COMPLETED` |
| SG-06 | `SIGNING`/`PENDING` | `REJECT` | REASON；当前任务 | `REJECTED` | 业务主体回 `PENDING_SIGN`；可重新发起 |
| SG-07 | `SIGNING`/`PENDING` | `WITHDRAW` | 撤回策略；REASON；申请人/经办人 | `WITHDRAWN` | 业务主体回 `PENDING_SIGN` |
| SG-08 | `SIGNING` | `RETURN` | 目标节点在本阶段允许列表；REASON | `SIGNING` | 当前节点 RETURNED；目标节点新 visit |
| SG-09 | `SIGNING` | `ESIGN_FAILED` | 平台明确失败 | `SIGNING` | 订单 FAILED；告警；可重试；不误判完成 |
| SG-10 | `PENDING`/`SIGNING` | `START_SIGN_REISSUE` | 旧实例已 REJECTED/WITHDRAWN；业务主体 PENDING_SIGN；无活动签署 | 新 `PENDING` | 新实例；旧实例保留 |

> SG 表对 `biz_type` 通用：`CONTRACT` 时同步合同状态（§5.7），`CHANGE_ORDER` 时同步变更单状态（§5.10）；同一实例不得同时驱动两个业务主体，原合同状态在变更签署期间不变。

**签署方式分支**：`wf_definition` 的 `EXCLUSIVE_GATEWAY` 按 `signMode` 路由：

- `OFFLINE` → `SEAL_REGISTRATION` 节点；
- `ELECTRONIC` → `ESIGN_INFO` 节点；
- 网关必须有默认分支；条件不完整时定义校验失败（`ERR-4220`）。

### 5.8 归档状态机

| ID | From | Event | Guard | To | 副作用 |
| --- | --- | --- | --- | --- | --- |
| AR-01 | — | `START_ARCHIVE_ONLINE` | 合同 SIGN_COMPLETED；归档文件非空；规则匹配；无活动归档 | `PENDING` | 实例；节点/任务；合同 ARCHIVING |
| AR-02 | `PENDING` | `START_HANDLE` | 当前节点处理人 | `PROCESSING` | 记录开始；任务保持 |
| AR-03 | `PROCESSING` | `APPROVE` | 当前任务；会签/或签 | `PROCESSING` | 节点推进 |
| AR-04 | `PROCESSING` | `ADD_SIGN_BEFORE` / `AFTER` | 加签人有效；REASON；模式 ALL/ANY | `PROCESSING` | 插入 ad-hoc 节点；见 5.6.2 |
| AR-05 | `PROCESSING` | `CC` | 目标人有效 | `PROCESSING` | 消息，无任务 |
| AR-06 | `PROCESSING` | `TRANSFER` | 目标人有效 | `PROCESSING` | 原任务 TRANSFERRED；新任务 |
| AR-07 | `PROCESSING` | `RETURN` | 目标节点允许；REASON | `PROCESSING` | 目标节点新 visit |
| AR-08 | `PROCESSING` | `COMPLETE` | 终节点通过 | `COMPLETED` | 合同 ARCHIVED；文件 IMMUTABLE |
| AR-09 | `PROCESSING`/`PENDING` | `WITHDRAW` | 规则允许；REASON | `WITHDRAWN` | 合同 SIGN_COMPLETED |
| AR-10 | — | `ESIGN_AUTO_ARCHIVE` | 电子签成功；文件校验；规则匹配；`electronicAutoComplete=true` | `COMPLETED` | 合同 ARCHIVED；记录自动归档 |
| AR-11 | `PENDING`/`PROCESSING` | `FAIL` | 文件损坏/回调异常 | `FAILED` | 合同回 `SIGN_COMPLETED`；实例 FAILED；`retry_count+1`；告警；可重新发起 |
| AR-12 | — | `ESIGN_AUTO_ARCHIVE` | 电子签成功；文件校验；规则匹配；`electronicAutoComplete=false` | `PENDING` | 合同 ARCHIVING；生成人工审核节点/任务 |

**失败恢复**：归档实例 `FAILED` 时合同回 `SIGN_COMPLETED`，保留失败记录与 `retry_count`；用户可重新发起归档（新实例），不得停留在无活动实例的 `ARCHIVING`。

**电子归档策略**（DS-11）：

- `archive_rule.electronic_auto_complete=true`（默认）：创建实例后在同一事务内完成，节点标记 `SKIPPED/AUTO_ARCHIVED`，但保留完整进程记录。
- `false`：按规则生成人工审核节点，合同进入 `ARCHIVING`，处理人待办。
- 无论哪种，重复回调不重复创建实例；文件哈希不一致则 `FAILED` 并阻断。

### 5.9 履约状态机

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: 发起履约
  ACTIVE --> ACTIVE: 登记完成 / 编辑计划 / 批量完成
  ACTIVE --> COMPLETED: 结束履约确认
  ACTIVE --> SUSPENDED: 合同中止
  SUSPENDED --> CLOSED: 合同终止/解除
  SUSPENDED --> ACTIVE: 恢复（预留，未实现）
  COMPLETED --> [*]
  CLOSED --> [*]
```

> MVP 实现 `ACTIVE→COMPLETED`、`ACTIVE→SUSPENDED`、`SUSPENDED→CLOSED`；`SUSPENDED→ACTIVE` 仅保留状态位，未实现，待 Q2 确认恢复语义。

| ID | From | Event | Guard | To | 副作用 |
| --- | --- | --- | --- | --- | --- |
| PF-01 | — | `START_PERFORMANCE` | 合同 ARCHIVED；计划非空；类型匹配；无 ACTIVE case | case `ACTIVE` | 计划状态 PENDING；负责人任务 |
| PF-02 | `ACTIVE` | `RECORD` | 负责人；计划未完成；金额/比例合法；**按当前履约类型 `allow_partial` 判定**：若 `declaredRatio<1` 或累计 `computedRatio<1`，`allow_partial=false` → `ERR-4232`，`allow_partial=true` 且 `reason` 为空 → `ERR-4230`；`=100%` 不受该开关限制 | `ACTIVE` | 记录 VALID；计划累计；`PerformanceRecorded`；任务保持/完成按计划状态 |
| PF-03 | `ACTIVE` | `SUBMIT_RECORD_FOR_APPROVAL` | 履约类型 `payment_approval=true`；审批规则匹配 | `ACTIVE` | 记录 PENDING_APPROVAL；审批实例（`biz_type=PERFORMANCE_RECORD`） |
| PF-04 | `ACTIVE` | `APPROVE_RECORD` | 审批通过 | `ACTIVE` | 记录 VALID；计划累计 |
| PF-05 | `ACTIVE` | `REJECT_RECORD` | 审批拒绝；REASON | `ACTIVE` | 记录 REJECTED；计划不变 |
| PF-06 | `ACTIVE` | `MANUAL_COMPLETE` | 起草人/有权限；计划未完成 | `ACTIVE` | 生成 MANUAL_COMPLETE 记录；计划 COMPLETED |
| PF-07 | `ACTIVE` | `BATCH_COMPLETE` | 逐条权限/状态校验 | `ACTIVE` | 逐条结果；成功项完成；失败项返回原因 |
| PF-08 | `ACTIVE` | `FINISH` | 结束说明；未完成计划二次确认 + 原因；权限 | `COMPLETED` | 合同 PERFORMANCE_COMPLETED；关闭任务 |
| PF-09 | `ACTIVE` | `SUSPEND` | 合同中止变更生效 | `SUSPENDED` | 暂停任务；合同 SUSPENDED |
| PF-10 | `SUSPENDED` | `TERMINATE` | 合同终止/解除 | `CLOSED` | 关闭任务；合同终态；记录关闭原因 |
| PF-11 | `SUSPENDED` | `RESUME`（预留） | 产品确认恢复语义；合同恢复原状态 | `ACTIVE` | **未实现**；默认返回 `ERR-5090` |

**金额与比例公式**（DS-07，未确认）：

```text
taxAmount = ROUND(planAmount * taxRate / (1 + taxRate), 2)
netAmount = planAmount - taxAmount
diffAmount = planAmount - cumulativeActual
computedRatio = cumulativeActual / planAmount   # planAmount > 0
```

- 舍入：`HALF_UP` 到 2 位；批量汇总时逐行舍入，尾差调整至最后一行。
- `planAmount=0` 时不做除法：`computedRatio=0`，计划只能由手动完成置为 `COMPLETED`。
- 计划比例合计 ≤ 1.0000；累计实际金额 ≤ 计划金额；本期不建模超额（`allow_overpay` 待 Q7，未确认前一律拒绝超额）。
- 计划状态：无有效记录=`PENDING`；`0 < computedRatio < 1`=`PARTIAL`；`computedRatio >= 1` 或手动完成=`COMPLETED`。
- 部分完成：设本次申报比例 `declaredRatio`、包含本次后的累计比例 `computedRatio`；若 `declaredRatio < 1` 或 `computedRatio < 1`：
  - `allow_partial=false` → 拒绝，返回 `ERR-4232`（“该履约类型未开启部分完成”），**不得按 100% 截断或静默通过**；
  - `allow_partial=true` 且 `reason` 为空 → 拒绝，返回 `ERR-4230`；
  - `allow_partial=true` 且 `reason` 非空 → 允许，记录 `VALID`。
- `declaredRatio=1` 且 `computedRatio=1`（含补齐最后一笔）不受 `allow_partial` 限制，不强制理由；`MANUAL_COMPLETE` 记录同样不受限制。
- `allow_partial` 是**限制类开关**，每次登记时读取当前履约类型配置（不经实例快照冻结）；关闭后立即阻止新的低于 100% 登记，已产生的历史记录与累计不变。表单 schema、取人与金额精度仍按实例快照执行（INV-18 的例外仅限该限制位）。
- 结束：存在未完成计划时，必须二次确认并填原因；不自动结束。

### 5.10 变更状态机

> 变更单的每个阶段实例使用 `biz_type=CHANGE_ORDER`、`biz_id=change_order.id`、`version_type=CHANGE_VERSION`、`version_id=biz_change_version.id`（必须是已 `SUBMITTED/IMMUTABLE` 且等于 `current_version_id` 的版本）；**不得引用或修改原合同版本**。原合同仍保留原主文件/版本，变更文件按 `biz_change_file.change_version_id` 固化到该变更版本。

```mermaid
stateDiagram-v2
  [*] --> DRAFT: 创建变更单
  DRAFT --> REVIEWING: 发起评审（按主流程）
  DRAFT --> APPROVING: 直接审批
  REVIEWING --> REVIEW_COMPLETED: 评审完成
  REVIEW_COMPLETED --> APPROVING: 发起审批
  REVIEW_COMPLETED --> DRAFT: 创建新版本（CH-02A 重提）
  APPROVING --> APPROVAL_COMPLETED: 审批通过
  APPROVING --> REVIEW_COMPLETED: 拒绝/撤回
  APPROVAL_COMPLETED --> PENDING_SIGN: 发起签署
  APPROVAL_COMPLETED --> EFFECTIVE: 中止合同快速生效
  PENDING_SIGN --> SIGNING: 开始办理 / 提交电子签
  SIGNING --> SIGN_COMPLETED: 签署完成
  SIGNING --> PENDING_SIGN: 拒绝 / 撤回
  PENDING_SIGN --> PENDING_SIGN: 拒绝 / 撤回（旧实例保留）
  PENDING_SIGN --> PENDING_SIGN: 重新发起（新实例）
  SIGN_COMPLETED --> ARCHIVING: 归档
  ARCHIVING --> EFFECTIVE: 生效
  DRAFT --> CANCELLED: 作废
  EFFECTIVE --> [*]
  CANCELLED --> [*]
```

| ID | From | Event | Guard | To | 副作用 |
| --- | --- | --- | --- | --- | --- |
| CH-01 | — | `CREATE_CHANGE` | P(`change:create`)；原合同满足 §5.10.1 资格；`SUSPENDED` 仅允许 `TERMINATE`/`RESCIND` 且 `fast_track=true`；无活动变更单（默认）；原合同有效 | `DRAFT` | 变更单/编号/关联原合同；创建 `biz_change_version v1(DRAFT)` 并置 `current_version_id`；`fast_track` 记录；审计 |
| CH-02 | `DRAFT` | `UPDATE_CHANGE` | P(`change:update`)；VER；状态 DRAFT；**当前版本为 `DRAFT`**；文件只能挂当前版本 | `DRAFT` | 更新方式/文件/表单补丁；切换方式只标记当前 DRAFT 版本 `inactive_for_type`，不删除；写审计 |
| CH-02A | `REVIEW_COMPLETED` | `CREATE_CHANGE_VERSION`（别名 `REEDIT_CHANGE`；`POST /changes/{id}/versions`） | P(`change:update`)；`If-Match`/`version` 匹配；当前版本为最新 `SUBMITTED/IMMUTABLE`；`NO_ACTIVE(REVIEW/APPROVAL/SIGN/ARCHIVE)`；原合同未终止/解除/作废；变更单未 `EFFECTIVE/CANCELLED` | `DRAFT` | 复制当前已提交版本的 `change_type`/`form_patch`/`main_file_id` 指针与文件行生成 `vN(DRAFT)`（`version_no=max+1`，新文件行 ID，旧行不变）；`current_version_id=vN`；变更单 `status=DRAFT`、`current_stage=NULL`、`version=version+1`；写审计/`ChangeVersionCreated`；v1..vN-1 文件集合、哈希、显示名不变 |
| CH-03 | `DRAFT` | `SUBMIT_CHANGE` | 当前版本由 CH-01/CH-02A 创建且为 `DRAFT`；主文件要求按类型；表单变更不需主文件；文件集合完整；原合同仍有效 | `REVIEWING`/`APPROVING` | 版本置 `SUBMITTED`（`submitted_at`）；启动阶段实例并引用该版本（`version_id=current_version_id`）；通知 |
| CH-04 | `REVIEWING` | `COMPLETE_REVIEW` | 同评审守卫 | `REVIEW_COMPLETED` | 所引用版本置 `IMMUTABLE`；可审批 |
| CH-05 | `REVIEW_COMPLETED` | `START_APPROVAL` | 同审批守卫 | `APPROVING` | 审批实例 |
| CH-06 | `APPROVING` | `APPROVE_FINAL` | 全部通过 | `APPROVAL_COMPLETED` | 所引用版本置 `IMMUTABLE`；可签署 |
| CH-07 | `APPROVING` | `REJECT`/`WITHDRAW` | REASON；策略 | `REVIEW_COMPLETED` | 回到评审完成；所引用版本置 `IMMUTABLE`；保留原审批实例/意见；**不直接修改已提交版本，重提须先经 CH-02A 创建新版本** |
| CH-08 | `APPROVAL_COMPLETED` | `START_SIGN` | P(`sign:start`)；签署规则匹配；版本可用（`SUBMITTED/IMMUTABLE` 变更版本且等于 `current_version_id`）；无活动签署实例；**变更单状态置 `PENDING_SIGN`，签署实例 `PENDING`** | `PENDING_SIGN` | 创建签署实例/首节点任务；写审计；通知签署负责人 |
| CH-08A | `PENDING_SIGN` | `START_HANDLE` / `SUBMIT_ESIGN` | 当前节点处理人；任务 `PENDING`；线下用印信息完整或电子签信息合法、厂商可用、幂等 | `SIGNING` | 签署实例 `SIGNING`；记录开始时间/电子签单；变更单与签署实例状态同步，**原合同状态不变** |
| CH-08B | `PENDING_SIGN`/`SIGNING` | `SIGN_REJECT` | P(`sign:handle`)；REASON；当前任务 `PENDING` | `PENDING_SIGN` | 签署实例 `REJECTED`；变更单回 `PENDING_SIGN`；关闭任务；保留拒绝原因；可重发 |
| CH-08C | `PENDING_SIGN`/`SIGNING` | `SIGN_WITHDRAW` | P(`sign:withdraw`)；撤回策略允许；REASON | `PENDING_SIGN` | 签署实例 `WITHDRAWN`；变更单回 `PENDING_SIGN`；关闭任务；保留撤回人/时间/原因 |
| CH-09 | `SIGNING` | `SIGN_COMPLETED` | 用印确认/电子签回调验签成功；订单与版本匹配；文件哈希通过 | `SIGN_COMPLETED` | 签署实例 `COMPLETED`；保存签署文件；所引用版本置 `IMMUTABLE`；可归档 |
| CH-09A | `PENDING_SIGN` | `START_SIGN_REISSUE` | 旧签署实例为 `REJECTED`/`WITHDRAWN`；无活动签署；P(`sign:start`)；规则匹配 | `PENDING_SIGN` | 创建新签署实例；旧实例保留；`SignReissued` |
| CH-10 | `SIGN_COMPLETED` | `START_ARCHIVE` | 归档规则匹配；无活动归档；线上归档文件必填或电子归档开关允许 | `ARCHIVING` | 创建归档实例；归档处理人待办 |
| CH-11 | `ARCHIVING` | `ARCHIVE_COMPLETE` | 归档流程终节点通过/电子归档自动完成 | `EFFECTIVE` | **应用变更**；见 5.10.2；所引用版本置 `IMMUTABLE`；变更单只读 |
| CH-12 | `DRAFT`/`REVIEWING`/`APPROVING` | `CANCEL` | P(`change:cancel`)；REASON；非 EFFECTIVE | `CANCELLED` | 关闭任务；原合同不变 |
| CH-13 | `EFFECTIVE` | 任意修改 | — | 拒绝 | `ERR-4228` 已生效 |
| CH-14 | `APPROVAL_COMPLETED` | `FAST_TRACK_EFFECTIVE` | `fast_track=true`；变更类型 ∈ {TERMINATE,RESCIND}；原合同 `SUSPENDED`；P(`change:effective`)；审计原因 | `EFFECTIVE` | 跳过签署/归档，直接应用终止/解除；关闭合同活动实例；写审计 |

**变更版本生命周期（`biz_change_version.status`）**：

| 版本状态 | 语义 | 允许 | 禁止 / 迁移 |
| --- | --- | --- | --- |
| `DRAFT` | 当前可编辑版本；每个变更单至多一个 | CH-02 编辑方式/文件/表单补丁；CH-03 提交；CH-12 作废 | 不得被阶段实例引用；提交后转 `SUBMITTED` |
| `SUBMITTED` | CH-03 提交后的冻结版本；阶段实例可引用 | 查询、比对、下载；被阶段实例引用 | 禁止增删改文件/表单；阶段完成后转 `IMMUTABLE` |
| `IMMUTABLE` | 阶段完成/生效后的永久只读版本 | 查询、比对、下载、审计回查 | 禁止任何修改；不得回退为 `DRAFT` |

- **阶段完成即锁定**：评审完成（CH-04）、审批终态（CH-06/CH-07）、签署完成（CH-09）、归档完成（CH-11）在同一事务将所引用的变更版本置 `IMMUTABLE`；`IMMUTABLE` 不得回退。审批拒绝/撤回只把变更单置回 `REVIEW_COMPLETED`，不回退版本状态；重提只能经 CH-02A 新建版本。
- **唯一可编辑版本**：`biz_change_order.current_version_id` 指向的版本若为 `DRAFT`，则它是唯一允许编辑的版本；`PUT /changes/{id}`、`POST/DELETE /changes/{id}/files`、`PUT /changes/{id}/form` 必须先校验“版本 = `current_version_id` 且状态 = `DRAFT`”，否则 `ERR-4221`。
- **重提入口唯一**：`REVIEW_COMPLETED` 下不能直接编辑/提交已提交版本；必须先 `POST /changes/{id}/versions` 执行 CH-02A。CH-02A 成功后变更单回到 `DRAFT`，`current_version_id=vN(DRAFT)`，再从 CH-02/CH-03 继续。状态图、CH 表、§6.2.2 与 §7.4.3 使用同一事件与守卫。
- **双版本一致性**：CH-02A 的 `NO_ACTIVE(REVIEW/APPROVAL/SIGN/ARCHIVE)` 守卫保证创建 `vN` 时不存在引用 `v1` 的活动实例；历史已结束实例仍引用 `v1`（仅审计/回查）。此后任何新启动的阶段实例必须引用 `current_version_id=vN`，因此不会出现“活动实例引用 v1、当前版本 v2”的分叉（INV-36）。
- **幂等与并发**：重提接口支持 `Idempotency-Key`；同一 key 重复调用返回同一 `vN`，不生成 `vN+1`。并发调用由变更单行锁 + `If-Match` + `uk_chv(change_order_id,version_no)` 保证只有一个成功，其余 `ERR-4093`。

**变更单签署状态映射**（`biz_sign_instance.biz_type='CHANGE_ORDER'` 时唯一权威映射）：

| 变更单 `biz_change_order.status` | 签署实例 `biz_sign_instance.status` | 原合同 `biz_contract.status` | 说明 |
| --- | --- | --- | --- |
| `APPROVAL_COMPLETED` | 无活动实例 | **不变** | 可发起签署；原合同可为 `SIGN_COMPLETED`/`ARCHIVED`/`PERFORMING` 等 |
| `PENDING_SIGN` | `PENDING` | **不变** | 已创建签署，尚未办理；拒绝/撤回后旧实例 `REJECTED/WITHDRAWN`，变更单仍为 `PENDING_SIGN` 并等待重发 |
| `SIGNING` | `SIGNING` | **不变** | 线下已开始办理或电子签已提交 |
| `SIGN_COMPLETED` | `COMPLETED` | **不变** | 签署完成，可归档 |
| `ARCHIVING` | `COMPLETED` | **不变** | 归档中，签署实例保持完成 |
| `EFFECTIVE` | 最后一次完成/不适用 | 按 §5.10.2 变更 | 变更单终态；生效时才改变原合同状态 |

- **为什么原合同状态不跟着变更签署回退**：变更单是对已签署/已归档/履约中原合同的独立法律文件。若把原合同改为 `PENDING_SIGN`，已归档合同将丢失归档状态、无法继续履约，并违反 §5.10“原合同版本不变”。因此变更签署只推进 `biz_change_order` 与 `biz_sign_instance`，原合同状态保持；只有 CH-11 生效才按 §5.10.2 改变原合同。
- **与合同自身签署的区分**：`biz_type=CONTRACT` 时按 §5.7 映射合同状态与签署实例；`biz_type=CHANGE_ORDER` 时按本表映射变更单与签署实例。两套映射互斥，同一签署实例不得同时驱动两个业务主体。
- 变更单状态与签署实例必须在**同一事务**内更新并写审计，不允许只改一方；不存在“无活动实例却显示 `SIGNING`”，也不存在“实例 `COMPLETED` 而变更单仍 `SIGNING`”。
- 拒绝/撤回后若用户未重发，变更单保持 `PENDING_SIGN` 且 `NO_ACTIVE(SIGN)`，详情页展示“待重新发起”，不得显示“签署中”。
- 重发只能从 `PENDING_SIGN` 且旧实例为 `REJECTED/WITHDRAWN` 时发起；`uk_si_active(biz_type,biz_id)` 保证同一变更单最多一个活动签署实例。

#### 5.10.1 变更资格（DS-02，未确认）

| 原合同状态 | 默认允许 | 说明 |
| --- | --- | --- |
| `DRAFT` | 否 | 未签署，无变更基础 |
| `REVIEWING`/`REVIEW_COMPLETED`/`APPROVING`/`APPROVAL_COMPLETED` | 否（默认） | 可在原合同内修改；变更入口不开放 |
| `PENDING_SIGN`/`SIGNING` | 否 | 签署中变更法律风险高 |
| `SIGN_COMPLETED`/`ARCHIVING`/`ARCHIVED`/`PERFORMING` | 是 | 常用变更对象；归档中变更需产品确认 |
| `PERFORMANCE_COMPLETED` | 默认否（待确认） | 可能作为新补充协议，默认禁止；需产品显式确认 |
| `SUSPENDED` | 仅 `TERMINATE`/`RESCIND`（`fast_track=true`） | 中止后不再重新签署/归档：审批通过后直接生效终止/解除；需显式权限与审计；其他变更类型默认禁止 |
| `TERMINATED`/`RESCINDED`/`CANCELLED` | 否 | 终态；不可再次同类变更 |

#### 5.10.2 变更生效动作（按类型）

| 变更类型 | 合同主文件 | 表单 | 合同状态 | 说明 |
| --- | --- | --- | --- | --- |
| `SUPPLEMENT` 补充合同 | 不替换；新增变更文件关联 | 按 `form_patch` 合并，生成新版本 | 保持原状态 | 原合同与新补充协议并存；`changed_version_no+1` |
| `FORM` 表单变更 | 不变 | `form_patch` 合并，生成新版本 | 保持原状态 | 只改表单；不要求新文件 |
| `SUSPEND` 中止 | 不变 | 可附带说明 | `SUSPENDED` | 关闭活动阶段实例/待办；暂停履约 |
| `TERMINATE` 终止 | 不变 | 可附带说明 | `TERMINATED` | 关闭活动实例；合同只读 |
| `RESCIND` 解除 | 不变 | 可附带说明 | `RESCINDED` | 关闭活动实例；合同只读 |
| `TERMINATE`/`RESCIND`（fast-track） | 不变 | 可附带说明 | `TERMINATED`/`RESCINDED` | 仅从中止合同发起；审批通过后直接生效，不重新签署/归档；写审计 |

**表单补丁语义**：`form_patch` 为 `{fieldId: value}` 的 JSON Merge Patch；`null` 表示清空，缺省表示不变。服务端校验字段属于当前表单、类型合法、必填不为空；合并后生成新 `form_snapshot`，旧版本保留。法律文本以独立变更文件关联，原合同主文件哈希不变（满足 AC-04-06）。

### 5.11 并发、重复提交与外部回调

| 场景 | 机制 | 失败表现 |
| --- | --- | --- |
| 重复创建合同 | `Idempotency-Key` + `sys_idempotency` 唯一；同用户同 key 返回首次响应 | 200/201 首次结果，不重复编号 |
| 重复发起阶段 | 合同级 Redis 短锁 + `uk_wfpi_active` 部分唯一索引 + 合同状态守卫 | `ERR-4092` 已有活动实例 |
| 两人同时办理同一任务 | `UPDATE wf_task ... WHERE status='PENDING'`；0 行即失败 | `ERR-4091` 任务已被处理；状态只推进一次 |
| 或签多人同时通过 | 条件更新节点状态 `WHERE status='ACTIVE'`；仅一人成功 | 另一人提示节点已通过 |
| 会签最后两人同时通过 | 事务内 `SELECT ... FOR UPDATE` 锁定节点；统计剩余 PENDING | 仅一次推进 |
| 重复定稿 | 轮次状态守卫 + 条件更新 | 第二次幂等返回已定稿 |
| 重复发起新轮次 | 合同锁 + `round_no` 唯一 | 第二次 `ERR-4093`/返回已创建 |
| 重复提交电子签 | `uk_eo_idem(sign_instance_id,idempotency_key)` | 返回同一订单，不重复提交 |
| 电子签重复回调 | `uk_ec_event(provider_code,event_id)`；处理后标记 | 200 幂等，不重复推进 |
| 重复归档回调 | 合同 `NO_ACTIVE(ARCHIVE)` + 归档实例唯一 | 不重复创建/不重复状态 |
| 并发编辑草稿 | `If-Match`/`version` 条件更新 | `ERR-4093` 版本冲突，保留已保存内容 |
| 并发编辑表单 | 表单数据 `version` 条件更新 | 同上 |
| 并发创建变更重提版本 | 变更单 `SELECT ... FOR UPDATE` + `If-Match` 条件更新 + `uk_chv(change_order_id,version_no)` + `uk_chv_draft(change_order_id) WHERE status='DRAFT'` | 仅一个成功；其余 `ERR-4093`；不生成两个 `vN`/两个 DRAFT |
| 重复调用变更重提 | `Idempotency-Key` 查询先于状态守卫；同 key 命中直接返回首次 `vN`；未命中再校验状态 | 同 key 200 返回同一版本；不同 key `ERR-4094` |
| 外部分享爆破 | Redis 限流 + `fail_count` 原子递增 + 锁定 | `ERR-4290`；不泄露合同存在性 |

**任务办理幂等伪代码**：

```java
@Transactional
public TaskResult complete(long taskId, Action action, String comment, long expectedVersion) {
    Task task = taskMapper.selectForUpdate(taskId);          // SELECT ... FOR UPDATE
    if (task == null) throw new BizException(ERR_4040);
    if (task.getStatus() != PENDING) throw new BizException(ERR_4091, "任务已被处理");
    if (task.getVersion() != expectedVersion) throw new BizException(ERR_4093);
    int updated = taskMapper.markDone(taskId, action, comment, expectedVersion);
    if (updated != 1) throw new BizException(ERR_4091, "任务已被处理");
    nodeService.onTaskDone(task, action, comment);            // 会签/或签判定
    return TaskResult.ok();
}
```

### 5.12 状态一致性巡检与修复

| 检查 | 频率 | 发现 | 处理 |
| --- | --- | --- | --- |
| `REVIEWING` 无 RUNNING 评审实例 | 5 分钟 | 状态/实例不一致 | 告警；管理员选择“重建实例/回退状态”，需原因与审计 |
| `APPROVING` 无 RUNNING 审批实例 | 5 分钟 | 同上 | 同上 |
| `SIGNING` 无活动签署实例 | 5 分钟 | 同上 | 同上 |
| 变更单 `PENDING_SIGN`/`SIGNING`/`SIGN_COMPLETED` 与签署实例 `biz_type=CHANGE_ORDER` 状态不满足 §5.10 映射 | 5 分钟 | 状态不一致 | 告警；以签署实例为准修正变更单，写原因与审计；不自动改变原合同 |
| `ARCHIVING` 无活动归档实例 | 5 分钟 | 同上 | 同上 |
| `wf_node_instance=ACTIVE` 但无 PENDING 任务且非“无人停留” | 5 分钟 | 任务丢失 | 告警；按快照重建任务或标记异常 |
| `wf_task=PENDING` 但节点已完成/取消 | 5 分钟 | 悬挂任务 | 自动关闭并记录原因 |
| `biz_esign_order=SUBMITTING` 超过 10 分钟 | 1 分钟 | 提交超时 | 查询平台；失败则重试/人工 |
| Outbox `FAILED` 超过阈值 | 1 分钟 | 消息积压 | 告警；指数退避；死信人工 |
| 合同在活动状态超过 SLA | 每日 | 流程停滞 | 通知经办人/管理员；不自动推进 |

> 巡检只做**告警与建议**，不自动改写业务状态；自动修复仅限“关闭悬挂任务”这类可逆、可审计动作。

---

## 6. D6 模块设计

### 6.1 模块依赖方向

```mermaid
flowchart LR
  DRAFT[contract-drafting] --> FORM[form-engine]
  DRAFT --> CONTENT[content-library]
  DRAFT --> FILE[platform-file]
  DRAFT --> WF[workflow]
  CHANGE[contract-change] --> DRAFT
  CHANGE --> WF
  CHANGE --> FORM
  REVIEW[contract-review] --> DRAFT
  REVIEW --> WF
  REVIEW --> FILE
  REVIEW --> NOTIFY[platform-notify]
  APPROVAL[contract-approval] --> DRAFT & WF & FORM
  SIGN[contract-sign-archive] --> DRAFT & WF & FILE & INTEG[integration]
  PERF[contract-performance] --> DRAFT & FORM & WF & NOTIFY
  CONTENT --> FORM & FILE
  ADMIN[admin-foundation] --> PLATFORM[platform]
  WF --> FORM & ADMIN
  DRAFT & REVIEW & APPROVAL & SIGN & PERF --> PERM[platform-permission]
  DRAFT & REVIEW & APPROVAL & SIGN & PERF --> AUDIT[platform-audit]
```

**规则**：箭头表示“调用/依赖”，不允许反向依赖；跨模块写操作通过应用服务编排，跨模块读通过查询接口/DTO；领域事件用于解耦通知、ACL 更新、搜索索引。

### 6.2 合同起草与变更模块

#### 6.2.1 合同起草

| 项 | 设计 |
| --- | --- |
| 职责 | 创建合同、组织与类型选择、模板/上传主文件、附件、表单、草稿保存、版本、详情、比对、Agent 辅助 |
| 关键服务 | `ContractAppService`、`ContractCreationService`、`ContractVersionService`、`ContractFileService`、`ContractFormService`、`ContractCompareService`、`DraftConcurrencyService`、`AgentDraftAssistService`、`MemberOrgService` |
| 关键类 | `Contract`、`ContractVersion`、`ContractFile`、`ContractFormData`、`ContractAcl`、`ContractPolicy` |
| 事务边界 | 创建：合同+版本+表单+ACL+审计+Outbox 一个事务；保存草稿：合同/表单/版本+审计一个事务；文件上传在文件服务独立事务，业务关联在合同事务 |
| 依赖 | form-engine（字段/表单）、content-library（模板/附件模板）、platform-file、platform-permission、workflow（发起阶段） |
| 关键规则 | 组织显隐按用户 `ACTIVE` 组织归属数；`orgId` 必须在 `sys_member_org` 有效集合内；模板授权按所选组织重算；主文件来源互斥；附件模板填写；草稿乐观锁；版本不可变；合同比对源 |
| 页面 | PAGE-03、PAGE-04、PAGE-11、PAGE-12 |
| FR | FR-01、FR-02、FR-03 |

**创建流程**：

1. 校验 `contract:create`、合同类型启用、组织有效、主合同来源（模板/上传）合法。
   - `orgIds = MemberOrgService.activeOrgIds(userId)`；`orgIds` 为空 → `ERR-4231`（联系管理员配置组织）。
   - 请求 `orgId` 缺省取 `MemberOrgService.primaryOrgId(userId)`；显式传入时必须 ∈ `orgIds`，否则 `ERR-4231`；`orgIds.size()==1` 时传入其他组织同样拒绝。
2. 若模板：读取已发布模板版本、字段绑定、附件模板；校验模板授权（用户/角色/组织），其中 `ORG` 主体按**本次请求的 `orgId`** 及其子组织（`include_children`）匹配。
3. 生成合同编号；写 `biz_contract(DRAFT)`、`biz_contract_version(version_no=1)`、`biz_contract_form_data`、`biz_contract_acl`（创建人 USER READ/WRITE/MANAGE + 组织 READ）、`biz_contract_participant(DRAFTER)`。
4. 写审计 `contract.create` 与 Outbox `ContractCreated`；返回详情。
5. 提交按钮防重复：`Idempotency-Key`；重复请求返回同一合同。

**起草页交互规则**：

- 起草分类默认 `NORMAL`（普通合同）；`变更` 是独立起草类型，走 §6.2.2，不在本页创建普通合同。
- 组织选择器数据源为 `GET /auth/me` 的 `orgs[]`（均来自 `sys_member_org`，`status=ACTIVE`）：
  - `orgs.size()==1`：隐藏选择器，默认归属该组织；
  - `orgs.size()>1`：显示选择器，默认 `primaryOrgId`，仅允许在 `orgs[].id` 间切换；
  - `orgs.size()==0`：阻止进入起草并提示联系管理员配置组织（EX-01-6）。
- 组织切换不改会话、不重建 token；仅改变请求头 `X-Org-Id` 与表单上下文。切换时重新校验已选模板/附件模板在该组织下的授权：模板不再可用则清除主合同选择并提示，**保留**已上传附件；用户需重新选择主合同。提交时服务端再次校验 `orgId ∈ orgIds`，合同 `biz_contract.org_id` 取提交时的 `X-Org-Id`。
- 主合同来源只能二选一：模板或上传；切换来源时保留附件与已填表单，不静默删除。
- 默认编辑器模式：左侧合同正文、右侧合同表单；表单模式隐藏正文，可切回；切换仅改变布局，不销毁表单状态；未保存内容在会话内保留；离开页面提示未保存。
- 日期字段使用日期组件，按模板 `datePattern` 显示并实时回显正文；只读字段不可编辑，服务端拒绝写入。
- 附件被其他用户删除后保存：返回 `ERR-4040`（附件已失效），要求重新上传；不静默丢弃。
- 保存后重新进入：按 `status + 权限` 返回可用操作（评审/审批/比对/变更），无权限入口不返回。
- 删除/作废：`POST /contracts/{id}/cancel` 置 `CANCELLED`（业务作废）；`DELETE /contracts/{id}` 不改变 status，仅置 `deleted_at`（逻辑隐藏）。两者都要求状态在 `allowedDeleteStates` 内且无在途流程，分别写审计；编号不复用。

**草稿保存**：

- 请求带 `If-Match: version`；服务端 `UPDATE ... WHERE id=? AND version=?`；0 行返回 `ERR-4093` 并返回最新 `version`。
- 表单保存与合同保存分开接口，但同一 `version` 语义；前端保存时先表单后合同，失败可重试，不产生半成品版本。
- 替换主文件：新增文件关联 + 新版本；原附件保留；模板字段不兼容时返回 `affectedFields`，前端提示选择保留/清空（不静默丢失）。

**合同比对**：

- 比对源：模板版本、上传主文件版本、合同历史版本、当前版本；`GET /contracts/{id}/compare?leftType=&leftId=&rightType=&rightId=&mode=SINGLE|DOUBLE`。
- 模板起草默认 `left=原模板`、`right=当前版本`。
- 文件比对由预览转换服务生成文本/差异；失败降级为“下载后人工比对”，不返回空白成功。

**Agent 辅助**：

- `POST /agent/intents`：返回意图（DRAFT/CHANGE）、槽位、缺失项、建议页面；不落库。
- `POST /agent/extractions`：输入正文/文件 ID + 目标表单；返回字段、值、来源片段、置信度、冲突标记；建议写入 `biz_agent_extraction`（`DRAFT`，带 `expires_at`），**不写业务表单**。
- `POST /agent/extractions/{id}/apply`：用户逐项确认后写入表单；服务端校验提取记录归属/未过期/字段类型/权限；已有值默认不覆盖，覆盖需 `overwrite=true` + 逐项确认；提取记录置 `APPLIED`，写审计保留原值与来源。
- 超时/失败返回 `ERR-5030`，不创建/修改合同。

#### 6.2.2 合同变更

| 项 | 设计 |
| --- | --- |
| 职责 | 变更资格判断、原合同检索、变更方式、变更文件、表单补丁、变更阶段、生效 |
| 关键服务 | `ChangeAppService`、`ChangeEligibilityService`、`ChangeMergeService`、`ChangeVersionService`、`ChangeEffectiveService` |
| 事务边界 | 创建/更新变更单一个事务；重提版本创建（CH-02A）一个事务；生效：变更单+原合同版本/状态+ACL+审计+Outbox 一个事务 |
| 依赖 | contract-drafting（原合同/版本）、workflow（阶段）、form-engine（字段校验）、platform-file |
| 关键规则 | 原合同必选；资格可配置；方式切换保留信息；表单变更不需主文件；独立编号；默认一个活动变更；生效仅一次 |
| 页面 | PAGE-13、PAGE-14 |
| FR | FR-04 |

**变更版本与文件谱系**：

- 创建变更单（CH-01）时在同一事务创建 `biz_change_version v1(DRAFT)`，并置 `biz_change_order.current_version_id=v1.id`；文件行必须带 `change_version_id`，不允许“只挂变更单、不挂版本”的文件。
- 提交（CH-03）：校验当前版本为 `DRAFT`、版本等于 `current_version_id`、文件集合符合变更类型要求；将版本置 `SUBMITTED`（`submitted_at` 写入），阶段实例（评审/审批/签署/归档）的 `version_type=CHANGE_VERSION`、`version_id` 引用该已提交版本；`DRAFT` 版本不得启动阶段实例。
- 再次编辑/重提（CH-02A）：仅当变更单为 `REVIEW_COMPLETED`、当前版本为最新 `SUBMITTED/IMMUTABLE`、且 `NO_ACTIVE(REVIEW/APPROVAL/SIGN/ARCHIVE)` 时，`POST /changes/{id}/versions` 在同一事务复制上一已提交版本的 `change_type`/`form_patch`/`main_file_id` 指针与文件行生成 `vN(DRAFT)`（新文件行 ID，指向同一 `file_id` 或新上传文件），置 `current_version_id=vN`、`biz_change_order.status=DRAFT`、`current_stage=NULL`、`version=version+1`；旧版本文件行不修改、不删除。随后按 CH-02 编辑、按 CH-03 提交。
- 查询：当前文件列表 = `biz_change_file WHERE change_version_id = current_version_id AND deleted_at IS NULL`；历史版本文件 = `WHERE change_version_id = :versionId`，按 `sort` 排序。任何页面不得用“变更单级当前列表”替代历史版本查询。
- 重提编辑与版本一致性：审批拒绝/撤回后变更单回到 `REVIEW_COMPLETED`，此时直接 `PUT /changes/{id}` 因当前版本已 `SUBMITTED/IMMUTABLE` 返回 `ERR-4221`；必须先经 CH-02A 生成 `vN(DRAFT)`，再按 CH-02 编辑、按 CH-03 重新提交。CH-02A 的成功条件包含 `NO_ACTIVE(REVIEW/APPROVAL/SIGN/ARCHIVE)`，因此不存在“活动实例引用 v1、当前版本已是 v2”的窗口；历史终态实例继续引用 v1 仅用于审计与回查。任何活动实例的 `version_id` 必须等于 `current_version_id`（INV-36）。
- `biz_change_version.main_file_id` 是该版本 active `MAIN` 文件行的指针，由服务层在同一事务维护；同一版本内 active `MAIN` 至多一条，`ATTACHMENT` 可多条。

**变更签署状态**：审批通过（CH-08）后变更单进入 `PENDING_SIGN`、签署实例 `PENDING`；办理/提交电子签（CH-08A）后二者进入 `SIGNING`；拒绝/撤回（CH-08B/CH-08C）后变更单回 `PENDING_SIGN`、签署实例 `REJECTED/WITHDRAWN`；重发（CH-09A）创建新实例并保留旧实例；签署完成（CH-09）后进入 `SIGN_COMPLETED`。**原合同状态在变更签署期间保持不变**，不得因变更签署回退为 `PENDING_SIGN`；只有 CH-11 生效才按 §5.10.2 改变原合同。

**中止合同的终止/解除（fast-track）**：原合同 `SUSPENDED` 时，仅允许 `TERMINATE`/`RESCIND` 且 `fast_track=true`；审批通过（CH-14）后跳过签署/归档直接生效，关闭合同活动实例并写审计；不重新签署已中止合同。

**方式切换保留**：变更单的 `change_type` 可改，但当前 `DRAFT` 版本的 `biz_change_file`、`form_patch`、`reason` 不删除；前端提示“某文件在当前方式下不适用”，保留记录并在**该 DRAFT 版本**标记 `inactive_for_type=true`；切回原方式时清除因本次切换产生的标记。已提交版本上的标记与文件集合不再变化（AC-04-02 的“保留”同时覆盖当前页与历史版本）。

**变更页交互**：

- 变更起草页默认左侧显示原合同/变更主合同、右侧显示变更表单；原合同按名称/编号检索；可新开页面查看原合同详情，返回后当前录入不丢失。
- 变更方式五选一：补充合同、合同中止、合同终止、合同解除、表单变更；前四类可准备主文件/附件，表单变更只改表单、不强制主文件。
- 表单变更场景上传新文件：提示“该文件不会作为主合同”，按配置忽略或仅作为附件，不显示“已替换主合同”。
- 同一原合同已有活动变更单时：默认提示并阻止新建；配置放开时允许并行但需二次确认。
- 原合同在变更过程中被终止/解除：阻止继续提交，提示原合同状态已变化。

**生效**：`ChangeEffectiveService` 在事务内：

1. 校验变更单 `EFFECTIVE` 未处理、原合同存在且未删除、`changed_version_no` 匹配。
2. 按类型执行：表单补丁合并 → 新版本；补充合同关联文件；中止/终止/解除更新合同状态并关闭活动实例。
3. 更新 ACL/参与人；写审计；Outbox `ChangeOrderEffective`。
4. 幂等：按路径分支条件更新——标准路径 `WHERE id=:id AND status='ARCHIVING' AND version=:expectedVersion`；fast-track 路径 `WHERE id=:id AND status='APPROVAL_COMPLETED' AND fast_track=true AND version=:expectedVersion`；两分支互斥，均要求影响行数=1，并以 `ChangeOrderEffective` 事件唯一键兜底。重复调用若已 `EFFECTIVE`，同一幂等键返回当前状态，不同幂等键返回 `ERR-4228`，不得重复应用表单补丁/状态变更。

### 6.3 合同评审模块

| 项 | 设计 |
| --- | --- |
| 职责 | 发起评审、轮次、评审人、意见、定稿、新轮次、完成、留言、催办、外部分享 |
| 关键服务 | `ReviewAppService`、`ReviewRoundService`、`ReviewParticipantService`、`ReviewOpinionService`、`ReviewCommentService`、`ReviewShareService`、`ExternalReviewSessionService`、`ClauseSearchService`、`SmartReviewService` |
| 事务边界 | 发起：轮次+参与人+流程实例+任务+待办+审计+Outbox 一个事务；意见：意见+历史+任务+审计；定稿：轮次+任务+审计；新轮次：旧轮+新轮+版本+任务+Outbox |
| 依赖 | contract-drafting、workflow、platform-file、platform-notify、platform-permission |
| 关键规则 | 至少一名评审人；预设回显；重复人去重；移除留记录；无意见模式；内外留言隔离；定稿条件；新轮次文件互斥；完成前必须定稿；工作台快捷入口按配置显示；催办仅对未完成人 |
| 页面 | PAGE-05、PAGE-06、PAGE-17 |
| FR | FR-05、FR-06、FR-07、FR-08 |

**评审页权限与编辑锁**：

- `review_rule.no_opinion_mode=true` 时，进入评审页默认“无意见”视图；正文/表单编辑入口隐藏。
- 用户点击“修改合同”调用 `POST /reviews/{roundId}/unlock-edit`，服务端写 `review_participant.edit_unlocked_at`（新增字段），后续写操作校验该字段；未解锁时 `PUT /reviews/{roundId}/contract` 返回 `ERR-4032`。
- 定稿后 `review_rule.allow_edit_after_finalize=false` 时，服务端拒绝正文/表单写；即使前端缓存了编辑入口也无效。

**意见提交与更新**：

- 首次提交：`POST /reviews/{roundId}/opinions`，参与者必须为 `PENDING`，本人任务 `PENDING`；成功后参与者 `SUBMITTED`、任务 `DONE`、写首条意见与历史。
- 更新：`PUT /reviews/{roundId}/opinions/{opinionId}`，守卫为“轮次 `ACTIVE`（未定稿）+ 参与者 `SUBMITTED` + 意见属于本人”，**不要求任务 `PENDING`**；只覆盖意见内容/结论并追加历史，`version+1`，任务状态不变。
- 定稿后：轮次进入 `FINALIZED`，意见更新返回 `ERR-4221`（轮次只读），即使参与者仍是 `SUBMITTED`；`review_rule.allow_edit_after_finalize` 只控制正文/表单编辑，不放宽意见更新。
- 重复首次提交（任务已 `DONE`）：返回 `ERR-4091` 或引导走更新接口，不重复生成任务；不得因更新而重新打开任务。

**留言隔离**：

- 内部留言 `visibility=INTERNAL`；外部 `visibility=EXTERNAL`。
- 外部会话查询强制 `visibility=EXTERNAL`；内部查询可按权限看全部，但对外部作者显示“外部评审人”标识。
- @提醒：外部只能 @ 同一分享下的外部参与者；内部可 @ 内部成员；跨范围返回 `ERR-4033`。
- “仅看与我相关”：`onlyRelated=true` 时过滤为“我发布的 / @我的 / 回复我的 / 我参与的根留言”；排序按 `created_at` 升序，回复按根聚合。

**条款检索与智能审查**：

- 条款检索：`GET /reviews/{roundId}/clause-search?keyword=&categoryId=` 返回条款名称、分类、版本、内容片段、使用次数；只读；不自动插入。用户可复制到正文或留言；插入正文按 §9.12 记录使用。
- 智能审查：`POST /reviews/{roundId}/smart-review` 返回建议列表 `{suggestionId, clauseRef, anchor, severity, suggestion, source, confidence}`，并写入 `biz_smart_review_suggestion`（`NEW`）；必须展示“AI 辅助，不构成法律意见”与来源；不自动改写合同。
- 应用建议：`POST /reviews/{roundId}/smart-review/{suggestionId}/apply` 需用户逐条确认；以“修订/批注”形式写入，保留原值/操作人/时间；建议置 `APPLIED`，不采纳置 `IGNORED`（可记录原因）。
- 失败/超时：`ERR-5030`；页面保留原文；可转手工；不产生半成品修改。
- 数据边界：不把合同内容用于模型训练，除非产品/法务另行授权；结果保留期限与披露口径待 Q5。

**外部分享**：

- 创建：校验管理员开关 `external_share_enabled`、合同处于评审中、发起人权限；生成 `share_no` + 256-bit token + 6 位数字 code；DB 只存哈希；返回明文仅一次。
- 访问：`POST /public/review-shares/{token}/verify`，校验状态/有效期/失败次数/code；成功创建 `biz_review_share_session`（2h），返回会话 token；后续请求用会话 token。
- 只读：`permission=READ_ONLY` 时，所有写接口拒绝；若 `allow_opinion_on_readonly=true`，仅允许提交/更新本人意见，不允许改正文/表单。
- 可编辑：`permission=EDIT` 时，允许 `PUT /public/review-shares/session/{sessionToken}/contract` 与 `/form`；请求必须带当前 `version`，服务端校验字段在 `editable_fields` 白名单内、非内部字段/内部留言；写入生成新的版本记录并写审计；冲突返回 `ERR-4093`。
- 外部编辑仅限当前评审轮次与分享有效期内；合同结束评审/分享撤销后立即拒绝；外部不能修改流程、参与人、内部字段。
- 撤销/过期：DB 状态更新；会话缓存失效；后续请求 `ERR-4100`，不泄露合同存在性。
- 审计：创建/撤销/验证成功/失败/下载/意见提交均写 `biz_review_share_access_log`。

### 6.4 合同审批模块

| 项 | 设计 |
| --- | --- |
| 职责 | 审批发起、流程匹配、节点办理、通过/拒绝、转交/加签/退回/撤回/抄送、表单权限、进程 |
| 关键服务 | `ApprovalAppService`、`ApprovalMatchService`、`ApprovalActionService`、`ApprovalFormGuard`、`ApprovalProcessQueryService` |
| 事务边界 | 发起：实例+流程实例+首节点任务+待办+审计；办理：任务+节点+实例+业务状态+审计 一个事务；外部通知 Outbox |
| 依赖 | contract-drafting、workflow、form-engine、platform-file、platform-notify |
| 关键规则 | 唯一匹配；无匹配阻止；非当前处理人拒绝；拒绝原因；撤回策略；退回节点允许；只读节点拒绝写入；或签/会签 |
| 页面 | PAGE-07、PAGE-06（进程） |
| FR | FR-09、FR-10 |

**发起**：

- 入口：起草页、我的合同、工作台、任务中心；从评审完成合同发起，或按主流程配置从起草直接发起。

1. 校验合同状态（`REVIEW_COMPLETED` 或 `DRAFT` 直接审批）、版本可用、无活动审批。
2. `RuleMatcher.match(APPROVAL, dataItem=CONTRACT, contractTypeId, facts)`；返回唯一规则/版本/评分；无匹配 `ERR-4220`；冲突 `ERR-4223`。
3. 创建 `biz_approval_instance(RUNNING)` + `wf_process_instance` 快照；首节点取人；任务/待办。
4. 记录匹配快照（候选、分数、条件命中、取人来源），供详情解释。

- 发起时可附说明与附件；附件走文件服务，上传失败则阻止提交（附件为可选项时允许不带）。
- 详情展示进程、催办、留言、基本信息、历史版本；留言支持文本 + 附件，按时间排序，参与人可见，写审计。

**办理**：

- 请求：`action`（APPROVE/REJECT/RETURN/TRANSFER/ADD_SIGN/CC/SAVE_FORM）、`comment`、`attachments`、`targetNodeKey`、`targetUsers`、`version`。
- 服务端校验：任务属于当前用户、PENDING、节点 ACTIVE、实例 RUNNING、表单权限、原因必填、目标节点允许。
- 拒绝：结束实例；合同回退；关闭所有任务；通知发起人。
- 退回：目标节点必须在运行时计算的允许集合内；目标节点新 `visit_no`；原节点 `RETURNED`；意见保留。
- 撤回：仅发起人/经办人 + 策略允许；结束实例；合同回退；通知已办理人。
- 转交/加签：目标人有效且非重复；加签说明必填；加签节点按 ALL/ANY。
- 表单：节点 `form_permission=READ_ONLY` 时 `PUT /approvals/{id}/form` 拒绝；`PREVIEW_THEN_EDIT` 首次只能预览，用户点“编辑”后写 `form_edit_unlocked`（流程变量）再允许保存。

### 6.5 签署与归档模块

| 项 | 设计 |
| --- | --- |
| 职责 | 签署发起、线下用印、电子签提交/回调、签署拒绝/退回/撤回、线上/电子归档、归档加签/抄送/转交/退回 |
| 关键服务 | `SignAppService`、`SealRegistrationService`、`EsignSubmissionService`、`EsignCallbackService`、`ArchiveAppService`、`ArchiveActionService`、`AutoArchiveService` |
| 事务边界 | 签署发起：实例+流程+任务+审计；用印确认：登记+任务+实例+合同状态+审计；电子签提交：订单+Outbox；回调：回调记录+订单+实例+合同+文件+审计 一个事务；归档完成：实例+合同+文件+审计 |
| 依赖 | contract-drafting、workflow、platform-file、integration-esign、platform-notify |
| 关键规则 | 线下/电子分支；电子签幂等；验签+事件去重+哈希；拒绝/撤回原因；退回节点；归档文件必填；电子自动归档 |
| 页面 | PAGE-08、PAGE-09 |
| FR | FR-11、FR-12、FR-13 |

**发起与办理入口**：

- 发起：我的合同、审批完成详情；用印管理员/签署负责人从任务中心或消息进入办理。
- 线下签署进入用印登记节点；电子签署进入签署信息节点；具体分支由签署规则排他网关决定。

**签署详情与评论**：

- 详情展示进程、历史版本、合同比对、评论；评论为站内可见（参与人/有权限者），支持文本 + 附件，按时间排序；删除为软删并留审计。
- 催办仅对当前未完成节点处理人生效，记录催办人/时间/对象；已完成不发送。
- 评论不改变流程状态；附件走文件服务，失败则评论不发送（避免“有评论无附件”）。

**电子签提交**：

- 事务内创建 `biz_esign_order(SUBMITTING)` + Outbox；接口返回 202。
- Worker 调适配器；成功 `SUBMITTED`；明确失败 `FAILED` + 错误；超时保持 `SUBMITTING`，由 `JOB-03` 查询/重试。
- 幂等键 `SIGN:{signInstanceId}:{attemptNo}`；同一签署实例重复提交返回已有订单。

**回调**：

1. 适配器验签；失败写 `signature_valid=false` + 安全审计，返回 401/403。
2. `INSERT biz_esign_callback ... ON CONFLICT (provider_code,event_id) DO NOTHING`；重复直接 200。
3. 校验订单、金额/文件哈希、状态迁移合法；成功则更新订单/实例/合同/文件；触发自动归档。
4. 处理失败标记 `processed=false` + error；`JOB-03` 重试；超过阈值告警。

**归档发起与详情**：

- 线上归档：有权限的发起人从我的合同/合同详情进入，上传归档文件后发起；归档任务从任务中心/消息进入。
- 电子归档：电子签成功后平台回传签署文件，系统自动受理；默认自动完成并归档。
- 详情展示基本信息、流程进度、历史版本、归档文件；支持 `POST /archives/{id}/remind` 催办当前处理人，记录催办人/时间/对象；支持跳转合同比对。
- 归档文件下载鉴权 + 审计；外部不可见。

**归档加签**：

- 前加签：当前节点 `WAITING` + `blocked_by_node_id`；加签节点 ALL/ANY；完成后恢复当前节点。
- 后加签：当前节点通过后先执行加签节点，再进入下一节点。
- 抄送：仅 `sys_message`，不建 `wf_task`。
- 转交：原任务 `TRANSFERRED`；新任务；进程记录。
- 退回：目标节点允许集合；原因必填；目标节点新 visit。

### 6.6 合同履约模块

| 项 | 设计 |
| --- | --- |
| 职责 | 履约计划、税额计算、发起履约、完成登记、部分完成、单项/批量完成、结束、提醒 |
| 关键服务 | `PerformanceAppService`、`PerformancePlanService`、`PerformanceRecordService`、`PerformanceCalculator`、`PerformanceFinishService`、`PerformanceReminderJob` |
| 事务边界 | 登记：记录+计划累计+任务+审计 一个事务；批量完成逐条独立事务（避免整批回滚），汇总结果；结束：case+合同+任务+审计 |
| 依赖 | contract-drafting、form-engine、workflow（付款审批）、platform-notify |
| 关键规则 | 含税反算；比例合计 ≤100%；`allow_partial` 决定是否允许低于 100%；部分完成理由；累计 ≤100%；记录不可删；结束需确认；不自动结束 |
| 页面 | PAGE-10 |
| FR | FR-14、FR-15 |

**计划编辑**：

- 可在起草/评审/审批/签署/归档阶段按表单权限编辑；进入 `ARCHIVED` 后默认只读（Q7 待确认）。
- 未配置履约类型或未绑定当前合同类型时，“添加履约计划”入口不可用；服务端返回 `ERR-5090`。
- 计划金额/税率变化时服务端重算税额/不含税；前端即时联动；保存时以服务端计算为准。
- 计划比例合计校验在保存时聚合；超过返回 `ERR-4223` 并列出当前合计。

**部分完成守卫**：

- 办理页渲染与接口校验共用同一判定：`declaredRatio < 1 || computedRatio < 1`。
- `allow_partial=false`：不显示理由输入；接口直接拒绝低于 100% 的登记，返回 `ERR-4232`，`details` 含 `allowPartial=false` 与当前累计比例；不得把申报值截断为 100%。
- `allow_partial=true`：显示理由字段；`reason` 为空返回 `ERR-4230` 并定位字段；填写后记录 `VALID`。
- `declaredRatio=1 && computedRatio=1` 或 `recordType=MANUAL_COMPLETE`：跳过上述限制与理由要求。
- 配置读取：每次登记读取当前履约类型 `allow_partial`（限制类开关实时生效）；表单 schema 仍用 case 启动快照。管理端关闭后，新请求立即被拒绝，历史记录与累计不回滚。
- 前端绕过：服务端必须独立校验，不能仅依赖“页面是否显示理由字段”；批量完成同样逐条应用该守卫。

**付款审批**：

- 履约类型 `payment_approval=true` 且存在匹配的 `APPROVAL` 规则（`data_item=PERFORMANCE_RECORD`，`biz_type=履约类型`）时，完成登记先创建审批实例，记录状态 `PENDING_APPROVAL`；通过后 `VALID` 并累计，拒绝后 `REJECTED` 且计划不变。
- 未配置规则时，按 `payment_approval=false` 处理（直接登记），并在配置页提示“开关已开但无匹配审批规则”。

**批量完成**：

- 请求带 `planIds`、`reason`；逐条校验权限/状态/金额/`allow_partial`；每条独立事务；返回 `{success:[], failed:[{planId,code,message}]}`；不因单条失败回滚全部。
- 已完成计划返回 `ERR-4220` 并标记 `skipped`；不重复生成记录。
- 完成记录不可物理删除；更正通过 `POST /performance/records/{recordId}/reverse` 生成负数/冲正记录，原记录保留。

**结束**：

- 结束说明必填；存在未完成计划时返回 `WARN_UNFINISHED_PLANS` + `confirmToken`；用户二次确认后带 token 再提交；服务端校验 token 与未完成列表一致。
- 结束后关闭所有履约任务；合同 `PERFORMANCE_COMPLETED`；不可再登记。

### 6.7 模板、条款与范本模块

| 项 | 设计 |
| --- | --- |
| 职责 | 模板分类/创建/版本/字段绑定/授权/发布/禁用/批量下载；条款分类/版本/使用/导入导出；范本分类/文件/转模板/批量操作 |
| 关键服务 | `TemplateAppService`、`TemplatePublishService`、`TemplateRenderService`、`TemplateAuthService`、`ClauseAppService`、`ClauseImportExportService`、`SampleAppService` |
| 事务边界 | 发布：模板+版本+绑定+授权+审计 一个事务；条款编辑：条款+版本+审计；导入：逐条独立事务 + 批次结果 |
| 依赖 | form-engine、platform-file、platform-permission |
| 关键规则 | 发布需主文件或正文；名称分类内唯一；字段 ID 绑定；金额格式；条款版本；被引用不可删；范本转模板 |
| 页面 | PAGE-27、PAGE-28、PAGE-29 |
| FR | FR-16、FR-17、FR-18、FR-19 |

**模板正文渲染**：

- DOCX 使用占位符 `{{f:<fieldId>}}`、`{{f:<fieldId>.name}}`（相对方子字段）、`{{a:<fieldId>|upper|unit|jiao}}`（金额格式）；HTML 使用同语义 `data-field-id` 节点。
- 渲染服务按字段值替换；同一字段多处引用使用同一值；未填显示空白/占位提示，不写入“null”。
- 预览接口返回渲染后的 PDF/HTML + 缺失字段列表；发布前必须预览成功或显式确认。
- 条款插入：复制条款当前版本内容到模板正文，记录 `cfg_clause_usage`；后续条款新版本不自动回写（A-20）。

**授权**：

- `subject_type` USER/ROLE/ORG；起草时取并集；组织授权包含子组织（可配置 `include_children`）。
- 未授权模板不出现在列表；直接请求返回 `ERR-4031`（不泄露是否存在）。

**导入导出**：

- ZIP 批量：逐文件解析，返回 `{success, failed:[{file,reason}]}`；重名按“名称+分类”冲突处理，默认跳过并提示。
- 条款/范本导入：支持压缩包 + 列表文件（CSV/XLSX）；必填列校验；重复按编码/名称提示；部分成功。
- 导出：选中/全部；字段可选；异步任务生成下载文件；下载鉴权 + 审计。

### 6.8 管理后台与基础数据模块

| 项 | 设计 |
| --- | --- |
| 职责 | 成员/组织/角色/权限、相对方、合同类型、履约类型、数据项/字段/表单、流程配置入口 |
| 关键服务 | `MemberAppService`、`MemberOrgService`、`OrgAppService`、`RoleAppService`、`CounterpartyAppService`、`ContractTypeAppService`、`PerformanceTypeAppService`、`FormAdminService`、`FieldAdminService`、`WorkflowAdminService` |
| 事务边界 | 单实体写操作一个事务；批量导入逐条事务；发布表单/流程一个事务 |
| 依赖 | platform、form-engine、workflow |
| 关键规则 | 唯一性；组织不成环；引用不可删；字段类型/ID 锁定；类型父子锁定；角色权限即时生效 |
| 页面 | PAGE-18–PAGE-26、PAGE-30、PAGE-31、PAGE-32、PAGE-33 |
| FR | FR-20、FR-21、FR-22、FR-23、FR-24–FR-28 |

**成员组织归属**：

- 创建/编辑成员时接受 `orgIds[]` 与 `primaryOrgId`：`orgIds` 去重且每个组织有效；`primaryOrgId` 必须 ∈ `orgIds`；仅一个组织时自动设为主组织；允许暂不分配组织（仅管理类账号），但此类账号不能起草合同（`ERR-4231`）。
- 组织归属变更在同一事务写 `sys_member_org`、递增 `sys_member.org_version`、写审计；`org_version` 变化使旧会话的组织缓存失效（§8.2）。
- 批量导入列：`login_name`、`name`、`org_codes`（逗号分隔）、`primary_org_code`、`role_codes`、`email`、`mobile`；组织编码不存在或主组织不在列表中 → 该行失败并返回原因，不整批静默成功。
- `GET /admin/members/{id}/orgs` 返回全部归属（含停用）；`PUT` 全量替换有效归属；删除某组织归属前检查该成员是否仍有其他有效组织，若会导致 0 个则拒绝（`ERR-4231`），除非显式停用账号。
- 组织停用不自动删除成员归属；停用组织的归属不参与 `orgIds`，成员需重新指定有效组织后才能起草。

**成员离职**：

1. 校验未完成待办数量；返回 `pendingTodoCount`。
2. 离职操作可带 `transferTo`；未带则标记“待转交”，合同不静默推进。
3. 账号 `status=LEFT`；ACL 中 USER 权限保留（历史可查），但登录拒绝；待办由管理员转交。
4. 恢复：`status=ACTIVE`；待办不自动恢复，需重新指派。

**组织停用**：

- 停用后新业务不可选；历史合同仍可查；子组织可选择是否级联停用（默认不级联，提示）。
- 删除：有子组织/成员/合同引用 → 拒绝并返回引用位置；只能停用。

**相对方一键填入**：

- 调用数据源适配器；仅填充空字段；覆盖需逐字段确认；记录来源、时间、匹配键。
- 无匹配/超时：`matched=false`，不写入空值；风险检测失败保留原结果并标记 `FAILED`，不伪造“无风险”。

**后台字段与操作补充**：

- 范本字段：名称、简介、来源、发布机构、分类、发布时间、标签、主文件；支持空白/上传创建、替换主文件、转模板、批量导入/下载/删除，逐条结果。
- 合同类型：名称、父级、编码、批量创建开关（默认关闭）、审查清单（选填）；快捷新建子级时父级自动带入且不可改；支持复制/启停/删除。
- 履约类型：父级、编码、可用合同类型、默认类型、付款审批开关、手动完成、计划表单、完成表单、列表字段、超期提醒周期、是否允许部分完成；编码唯一，默认类型在可用范围内唯一。`allow_partial` 仅在启用完成表单时生效；关闭时办理页不显示理由字段且服务端拒绝低于 100% 的登记（`ERR-4232`），开启时低于 100% 必须有理由（`ERR-4230`）。
- 角色：名称、编码、描述、权限、状态；支持按权限、编码、创建日期筛选；被引用不可删。
- 表单：支持“保存”“保存并返回”“启用”“编辑”“删除”；保存并返回保留列表筛选与滚动位置（前端状态）；删除受引用约束。
- 流程规则复制：必须先修改名称/编码/适用数据项/类型，保存后为独立规则；未修改返回 `ERR-4001`。

### 6.9 流程配置模块（运行时见 D10）

| 项 | 设计 |
| --- | --- |
| 职责 | 主流程、评审/审批/签署/归档规则、节点/连接/条件/取人/会签/或签/无人/退回/撤回、校验、发布、版本、复制 |
| 关键服务 | `WorkflowDefinitionService`、`WorkflowValidator`、`MainProcessService`、`StageRuleService`、`RuleMatcher`、`AssigneeResolver`、`WorkflowRuntime`、`SnapshotService` |
| 事务边界 | 发布：定义+版本+审计 一个事务；启动：实例+快照+首节点+任务+审计 一个事务；办理：见 5.6 |
| 依赖 | form-engine（字段/条件）、admin（组织/角色/成员）、contract 各阶段 |
| 关键规则 | 图校验；唯一匹配/冲突阻断；会签/或签；无人停留/跳过；条件跳过；退回/撤回策略；快照 |
| 页面 | PAGE-30、PAGE-31 |
| FR | FR-24、FR-25、FR-26、FR-27、FR-28 |

### 6.10 平台通用模块

| 子模块 | 职责 | 关键服务 |
| --- | --- | --- |
| 文件 | 预签名、完成校验、病毒扫描、预览、下载鉴权、生命周期 | `FileService`、`VirusScanService`、`PreviewService` |
| 待办 | 生成/关闭/转交/催办/滞留查询 | `TodoService`、`ReminderService` |
| 消息 | 站内消息、已读、跳转、模板 | `MessageService` |
| 审计 | 写入、查询、导出、保留 | `AuditService` |
| Outbox | 事件写入、投递、重试、死信 | `OutboxService`、`OutboxWorker` |
| 编号 | 合同/变更单编号 | `NumberService` |
| 权限 | 五层权限、ACL、字段权限 | `PermissionService`、`AclProjectionService` |
| 引用保护 | 删除前引用检查 | `ReferenceGuard` |
| 搜索 | 合同/模板/条款检索 | `SearchService`（MVP DB，后续 OpenSearch） |

### 6.11 事务边界与异步清单

| 操作 | 同步事务 | 异步（Outbox/Worker） | 失败处理 |
| --- | --- | --- | --- |
| 创建合同 | 合同/版本/表单/ACL/审计 | 搜索索引 | 失败重试；不影响创建 |
| 保存草稿 | 合同/表单/版本/审计 | 搜索索引 | 同上 |
| 发起评审 | 轮次/参与人/流程/任务/待办/审计 | 消息、邮件（外部分享） | 消息失败可重试 |
| 提交意见 | 意见/历史/任务/审计 | 进程通知、@提醒 | 通知失败不阻断 |
| 定稿 | 轮次/任务/审计 | 通知 | 同上 |
| 新轮次 | 旧轮/新轮/版本/任务/审计 | 通知 | 同上 |
| 完成评审 | 轮次/合同/任务/审计 | 通知、审批入口 | 同上 |
| 发起审批 | 实例/流程/任务/待办/审计 | 通知 | 同上 |
| 审批办理 | 任务/节点/实例/合同/审计 | 通知 | 同上 |
| 发起签署 | 实例/流程/任务/待办/审计 | 通知 | 同上 |
| 电子签提交 | 订单/Outbox | 平台调用 | 重试/查询/人工 |
| 电子签回调 | 回调/订单/实例/合同/文件/审计 | 自动归档、通知 | 失败重试/告警 |
| 发起归档 | 实例/流程/任务/文件/审计 | 通知 | 同上 |
| 归档完成 | 实例/合同/文件/审计 | 通知、履约入口 | 同上 |
| 发起履约 | case/计划/任务/审计 | 通知 | 同上 |
| 登记完成 | 记录/计划/任务/审计 | 通知、统计 | 同上 |
| 结束履约 | case/合同/任务/审计 | 通知 | 同上 |
| 变更生效 | 变更单/合同版本/状态/ACL/审计 | 通知 | 失败回滚；幂等 |
| 配置发布 | 定义/版本/审计 | 缓存失效 | 失败回滚 |

### 6.12 页面清单与路由

| 页面 | 路由 | 用途 | 主要角色 | 关键状态 |
| --- | --- | --- | --- | --- |
| PAGE-01 | `/workbench` | 工作台：待办、快捷入口、我的合同概览 | 全部内部 | 加载/空/错误 |
| PAGE-02 | `/contracts` | 我的合同（按阶段筛选） | 内部 | 列表/空/无权限 |
| PAGE-03 | `/contracts/new` | 新建合同（类型/组织/主合同/附件） | 起草人 | 表单/校验/上传中 |
| PAGE-04 | `/contracts/:id/draft` | 起草详情（编辑器/表单模式） | 起草人/有权限者 | 可编辑/只读/冲突/已提交 |
| PAGE-05 | `/contracts/:id/review` | 评审页（正文/表单/意见/进程/留言） | 评审人/定稿人/经办人 | 无意见/编辑/定稿/只读 |
| PAGE-06 | `/contracts/:id/process/:stage` | 阶段进程与历史版本 | 参与人/有权限者 | 正常/空/错误 |
| PAGE-07 | `/contracts/:id/approval` | 审批详情（审批单/编辑器/进程/操作） | 审批人/经办人 | 只读/可编辑/预览后编辑 |
| PAGE-08 | `/contracts/:id/sign` | 签署详情（用印/电子签/进程） | 签署负责人/用印管理员 | 待办理/签署中/完成/失败 |
| PAGE-09 | `/contracts/:id/archive` | 归档详情（文件/审核/加签/进程） | 归档处理人/发起人 | 待审核/处理中/完成/撤回 |
| PAGE-10 | `/contracts/:id/performance` | 履约详情（计划/进度/记录/结束） | 起草人/负责人 | 进行中/部分完成/完成/只读 |
| PAGE-11 | `/contracts/:id/compare` | 合同比对（单屏/双屏） | 参与人 | 加载/差异/失败降级 |
| PAGE-12 | `/contracts/:id/timeline` | 时间线与版本 | 参与人 | 正常/空 |
| PAGE-13 | `/changes/new` | 发起变更（选原合同/方式/文件） | 起草人 | 可选/不可选/校验 |
| PAGE-14 | `/changes/:id/draft` | 变更起草详情 | 起草人 | 可编辑/只读/冲突 |
| PAGE-15 | `/tasks` | 任务中心 | 全部内部 | 待办/已完成/筛选 |
| PAGE-16 | `/messages` | 消息中心 | 全部内部 | 未读/已读/跳转失败 |
| PAGE-17 | `/external/review/:token` | 外部评审（验证码/只读/可编辑） | 外部评审人 | 验证/只读/编辑/过期/锁定 |
| PAGE-18 | `/admin/members` | 成员管理 | 管理员 | 列表/离职/恢复/导入 |
| PAGE-19 | `/admin/orgs` | 组织管理 | 管理员 | 树/启停/编辑 |
| PAGE-20 | `/admin/roles` | 角色与权限 | 管理员 | 列表/权限树/筛选 |
| PAGE-21 | `/admin/counterparties` | 相对方 | 管理员 | 列表/资质/风险/一键填入 |
| PAGE-22 | `/admin/contract-types` | 合同类型 | 管理员 | 树/子级/启停 |
| PAGE-23 | `/admin/performance-types` | 履约类型 | 管理员 | 表单/可用类型/部分完成 |
| PAGE-24 | `/admin/data-items` | 数据项 | 管理员 | 列表/编辑 |
| PAGE-25 | `/admin/fields` | 字段池 | 管理员 | 类型/格式/关联数据项 |
| PAGE-26 | `/admin/forms` | 表单设计器 | 管理员 | 拖拽/分组/排序/发布 |
| PAGE-27 | `/admin/templates` | 模板库 | 模板管理员 | 分类/编辑/授权/发布/历史 |
| PAGE-28 | `/admin/clauses` | 条款库 | 条款管理员 | 分类/版本/使用/导入导出 |
| PAGE-29 | `/admin/samples` | 范本库 | 范本管理员 | 分类/文件/转模板/批量 |
| PAGE-30 | `/admin/workflows` | 流程/规则列表 | 流程管理员 | 启停/版本/复制 |
| PAGE-31 | `/admin/workflows/:id/editor` | 流程编辑器 | 流程管理员 | 画布/节点/条件/校验 |
| PAGE-32 | `/admin/audit` | 审计查询 | 审计授权人 | 筛选/详情/导出 |
| PAGE-33 | `/admin/stuck-todos` | 滞留待办 | 管理员 | 查询/转交 |
| PAGE-34 | `/login` | 登录 | 全部 | 登录/锁定/失败 |

### 6.13 页面状态与权限驱动

| 合同状态 | 详情默认页 | 可编辑对象 | 主要按钮（按权限） | 禁止行为 |
| --- | --- | --- | --- | --- |
| `DRAFT` | 起草详情 | 表单/文件/附件/履约计划 | 保存、发起评审、直接审批（按配置）、作废、比对 | 审批/签署/归档/履约 |
| `REVIEWING` | 评审页 | 评审人按规则 | 提交/更新意见、定稿、新轮次、完成、催办、邀请/移除、分享、比对 | 审批/签署；非评审人编辑 |
| `REVIEW_COMPLETED` | 合同详情 | 按修改权限 | 发起审批、发起变更、比对、历史 | 重复评审（除非配置） |
| `APPROVING` | 审批页 | 当前节点按表单权限 | 通过/拒绝/转交/加签/退回/撤回/抄送、比对 | 非当前节点办理；只读节点写入 |
| `APPROVAL_COMPLETED` | 合同详情 | 按修改权限 | 发起签署、变更、比对 | 归档/履约 |
| `PENDING_SIGN` | 签署页 | 当前节点 | 开始办理/提交电子签/撤回、催办 | 归档/履约；重复签署 |
| `SIGNING` | 签署页 | 当前节点 | 用印确认/电子签查询、拒绝/退回/撤回/催办 | 归档/履约；重复电子签单 |
| `SIGN_COMPLETED` | 合同详情 | 只读 | 线上归档、变更、比对、下载 | 重复签署；履约 |
| `ARCHIVING` | 归档页 | 当前节点 | 通过/加签/抄送/转交/退回/撤回、催办 | 履约；重复归档 |
| `ARCHIVED` | 履约页/详情 | 只读（计划按 Q7） | 发起履约、变更、下载 | 重复归档；终态操作 |
| `PERFORMING` | 履约页 | 负责人/起草人按权限 | 登记/编辑计划/单项/批量完成/结束、催办 | 再次发起履约 |
| `PERFORMANCE_COMPLETED` | 详情 | 只读 | 查看/下载/审计 | 任何业务推进 |
| `SUSPENDED`/`TERMINATED`/`RESCINDED` | 详情 | 只读 | 查看/下载/审计；`SUSPENDED` 在显式配置下可发起终止/解除变更 | 签署/归档/履约 |
| `CANCELLED` | 详情（管理员） | 只读 | 查看/审计 | 任何业务推进 |

**通用页面状态**：

- `loading`：骨架屏；超过 3s 显示“加载较慢”。
- `empty`：空态说明 + 主操作（有权限时）。
- `error`：错误码 + traceId + 重试；不显示堆栈。
- `forbidden`：无权限提示 + 返回；不显示资源详情。
- `conflict`：版本冲突弹窗，展示“重新加载/保留我的修改（仅草稿）”。
- `locked`：任务已被处理/合同已进入下一阶段；刷新入口。
- `readonly`：隐藏保存按钮；字段只读；服务端仍校验。
- `uploading`：进度/取消/重试；失败保留已填表单。
- `offline`：网络断开提示；禁止提交；恢复后重试。

### 6.14 用户旅程与验收落点

| 场景 | 页面路径 | 关键服务端动作 | 可观察结果 | 验收锚点 |
| --- | --- | --- | --- | --- |
| SC-01 模板合同全链路 | PAGE-03→04→05→07→08→09→10 | 创建/评审两轮/审批/电子签/自动归档/履约 | 状态、待办、轮次、版本、回传归档、履约记录 | AC-01/02/05–12/14/15 |
| SC-02 上传+线下+线上归档 | PAGE-03→04→07→08→09→10 | 上传/用印/线上归档/部分完成 | 用印确认→签署完成；归档文件；<100% 理由拦截 | AC-01/02/11–15 |
| SC-03 审批拒绝重提 | PAGE-07→04→07 | 拒绝→回评审完成→修改→新审批实例 | 状态回退、旧实例保留、新待办 | AC-09-04/05 |
| SC-04 外部评审 | PAGE-05→17 | 生成分享/验证码/外部意见/进程 | 只读/编辑差异；内部留言不可见；意见更新 | AC-06/07 |
| SC-05 合同变更 | PAGE-13→14→07→14→阶段页 | 选原合同/切换方式/表单补丁/审批拒绝→CH-02A 重提/生效 | 原合同关联；信息保留；主文件版本不变；v2 重提与旧版本回查 | AC-04；V-R2-01 |
| SC-06 归档加签 | PAGE-09 | 前/后加签/会签/或签/抄送/转交/退回 | 待办位置/通过条件/消息 | AC-13 |
| SC-07 管理员配置 | PAGE-18–31 | 组织/角色/类型/字段/表单/流程/模板 | 配置生效；子级父级锁定；表单顺序；授权模板 | AC-16–28 |
| SC-08 Agent 辅助 | PAGE-01→03/13→04 | 意图/槽位/提取/确认/落库 | 进入正确页面；提取来源；不覆盖；超时回退 | AC-03 |

### 6.15 前端实现要点

| 主题 | 设计 |
| --- | --- |
| 路由与权限 | 路由 meta 声明所需权限；登录后拉取 `me.permissions` 与数据范围；无权限路由重定向；服务端仍校验 |
| 表单渲染 | 由表单 schema 驱动；字段组件注册表；字段权限 `hidden/readonly/editable`；隐藏字段不下发 |
| 编辑器/表单模式 | 切换仅改变布局，不销毁表单状态；离开未保存提示；版本冲突弹窗 |
| 评审无意见 | 默认只读；点击“修改合同”调用 unlock-edit；未解锁不显示保存 |
| 文件 | 预签名直传；进度/重试/取消；上传完成后再关联业务；预览失败降级下载 |
| 流程画布 | bpmn-js 只做可视化/编辑；保存为平台 JSON；节点属性面板按 stageType 渲染不同配置 |
| 长列表 | 服务端分页；筛选条件写入 URL；避免前端全量过滤 |
| 错误处理 | 统一拦截 `code/message/traceId`；409 冲突、403 无权限、410 分享失效分别处理 |
| 外部页面 | 独立入口/独立布局；不加载内部菜单；CSP 限制；不返回内部人员/留言/流程数据 |
| 可访问性 | 键盘可完成主要表单；焦点管理；错误提示与字段关联；对比度符合 WCAG AA（建议） |

---

## 7. D7 接口设计

### 7.1 通用约定

| 项 | 约定 |
| --- | --- |
| Base URL | `/api/v1`；外部分享 `/api/v1/public`；回调 `/api/v1/integrations` |
| 协议 | HTTPS + JSON（`application/json; charset=utf-8`）；文件上传用预签名直传，不走网关大文件流 |
| 认证 | 内部：`Authorization: Bearer <access_token>`；外部：`X-Share-Session: <session_token>` |
| 组织上下文 | 内部请求可传 `X-Org-Id: <orgId>`；缺省取成员主组织。服务端校验 `orgId ∈ sys_member_org(ACTIVE)`，否则 `ERR-4231`；`orgIds` 由服务端解析，不接受客户端传入的组织列表 |
| 请求追踪 | 客户端可传 `X-Request-Id`；服务端生成/透传 `traceId`，响应头 `X-Trace-Id` |
| 幂等 | 写接口支持 `Idempotency-Key`（≤128 字符）；同用户同 key 24h 内返回首次结果 |
| 并发 | 聚合更新必须带 `If-Match: <version>` 或 body `version`；缺失返回 `428` |
| 分页 | `page`（1 起）、`size`（默认 20，最大 100）；响应 `page/size/total/items` |
| 排序 | `sort=createdAt,desc`；仅允许白名单字段 |
| 过滤 | 查询参数；日期 `YYYY-MM-DD`；时间 `ISO-8601` 带偏移；枚举大写 |
| ID | 统一字符串（避免 JS 精度）；外部接口使用分享内不透明引用 |
| 金额 | 字符串十进制，如 `"1234.56"`；比例/税率字符串小数，如 `"0.1300"` |
| 时间 | 业务日期 `date`；时间戳 `2026-12-08T10:00:00+08:00` |
| 空值 | JSON `null`；不返回 `undefined`；列表空数组 |
| 字符集 | UTF-8；文件名 RFC 5987 编码 |

### 7.2 响应与错误信封

**成功**：

```json
{
  "code": "OK",
  "message": "",
  "data": { },
  "traceId": "b7f3c2..."
}
```

**分页**：

```json
{
  "code": "OK",
  "data": {
    "items": [],
    "page": 1,
    "size": 20,
    "total": 0
  },
  "traceId": "b7f3c2..."
}
```

**失败**：

```json
{
  "code": "ERR-4093",
  "message": "合同已被他人更新，请刷新后重试",
  "details": [
    { "field": "version", "reason": "expected 7, actual 8" }
  ],
  "traceId": "b7f3c2...",
  "timestamp": "2026-12-08T10:00:00+08:00"
}
```

HTTP 状态与业务码并用：`400/401/403/404/409/410/413/415/422/428/429/500/502/503`。业务码稳定，前端按 `code` 分支；`message` 可本地化。

### 7.3 错误码

| 错误码 | HTTP | 含义 | 前端处理 |
| --- | --- | --- | --- |
| `ERR-4001` | 400 | 参数校验失败 | 定位字段 |
| `ERR-4010` | 401 | 未登录/令牌过期 | 跳登录 |
| `ERR-4030` | 403 | 无功能权限 | 提示无权限 |
| `ERR-4031` | 403 | 无数据权限/模板未授权 | 提示并返回 |
| `ERR-4032` | 403 | 编辑未解锁（无意见模式/预览后编辑） | 提示先点击“修改合同/编辑” |
| `ERR-4033` | 403 | @/邀请超出范围 | 提示可选范围 |
| `ERR-4040` | 404 | 资源不存在 | 空态/返回 |
| `ERR-4090` | 409 | 唯一键冲突（编号/编码/名称） | 提示冲突字段 |
| `ERR-4091` | 409 | 任务已被处理/节点已流转 | 刷新当前页 |
| `ERR-4092` | 409 | 已存在活动实例 | 跳转当前实例 |
| `ERR-4093` | 409 | 版本冲突 | 弹出冲突对话框 |
| `ERR-4094` | 409 | 非法状态迁移 | 提示当前状态与允许操作 |
| `ERR-4100` | 410 | 分享链接失效/撤销/过期 | 提示联系发起人 |
| `ERR-4130` | 413 | 文件超过大小限制 | 提示上限 |
| `ERR-4150` | 415 | 文件类型不支持 | 提示白名单 |
| `ERR-4220` | 422 | 业务规则不满足（无匹配流程/定稿条件/未选评审人等） | 展示 `details` |
| `ERR-4221` | 422 | 版本/轮次不可变 | 提示只读 |
| `ERR-4222` | 422 | 处理人无效（离职/停用/重复） | 重新选择 |
| `ERR-4223` | 422 | 金额/比例/流程冲突 | 展示冲突明细 |
| `ERR-4224` | 422 | 字段 ID/类型不可修改 | 提示不可改 |
| `ERR-4225` | 422 | 字段不属于数据项/模板 | 提示重新选择 |
| `ERR-4226` | 422 | 被引用，禁止删除 | 展示引用位置 |
| `ERR-4227` | 422 | 组织层级成环 | 提示父级非法 |
| `ERR-4228` | 422 | 变更已生效/不可重复生效 | 只读 |
| `ERR-4229` | 422 | 文件未通过扫描/哈希不一致 | 重新上传 |
| `ERR-4230` | 422 | 部分完成未填理由 | 定位理由字段 |
| `ERR-4231` | 422 | 组织归属非法（无有效组织/组织不在归属内/主组织非法） | 提示配置组织或重新选择 |
| `ERR-4232` | 422 | 履约类型未开启部分完成，不允许低于 100% | 提示改为全部完成或联系管理员 |
| `ERR-4280` | 428 | 缺少版本号（需要 If-Match） | 补版本后重试 |
| `ERR-4290` | 429 | 限流/验证码锁定 | 提示稍后重试 |
| `ERR-5000` | 500 | 内部错误 | 展示 traceId |
| `ERR-5020` | 502 | 电子签平台失败 | 可重试/联系管理员 |
| `ERR-5030` | 503 | Agent 超时/不可用 | 转手工 |
| `ERR-5040` | 502 | 邮件发送失败 | 分享可重发 |
| `ERR-5050` | 502 | 预览失败 | 降级下载 |
| `ERR-5090` | 403 | 功能未启用（批量/框架/订单等） | 提示暂不支持 |

### 7.4 REST 资源清单

#### 7.4.1 认证、工作台与合同

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| POST | `/auth/login` | 登录 | 公开 | 跨 |
| POST | `/auth/logout` | 退出 | 登录 | 跨 |
| GET | `/auth/me` | 当前用户/权限/数据范围/组织归属 | 登录 | 跨 |
| POST | `/auth/password/change` | 修改密码 | 登录 | FR-20 |
| GET | `/workbench/summary` | 工作台汇总 | `contract:read` | 跨 |
| GET | `/contracts` | 我的合同/筛选 | `contract:read` | FR-01/02 |
| POST | `/contracts` | 创建合同（`X-Org-Id` 可缺省取主组织，须在归属内） | `contract:create` | FR-01 |
| GET | `/contracts/{id}` | 合同详情 | `contract:read` + 数据权限 | FR-02 |
| PATCH | `/contracts/{id}` | 保存草稿/基本信息 | `contract:update` + 数据/字段权限 | FR-02 |
| DELETE | `/contracts/{id}` | 逻辑删除 | `contract:delete` + 允许删除状态 | FR-24 |
| POST | `/contracts/{id}/cancel` | 作废 | `contract:cancel` | FR-24 |
| GET | `/contracts/{id}/permissions` | 当前用户可用操作 | `contract:read` | 跨 |
| GET | `/contracts/{id}/versions` | 版本列表 | `contract:read` | FR-02/08 |
| GET | `/contracts/{id}/versions/{versionNo}` | 版本详情/快照 | `contract:read` | FR-02 |
| GET | `/contracts/{id}/timeline` | 时间线/进程 | `contract:read` | 跨 |
| GET | `/contracts/{id}/compare` | 合同比对 | `contract:compare` | FR-10 |
| POST | `/contracts/{id}/files` | 关联/替换主文件或附件 | `contract:update` | FR-01/02 |
| POST | `/contracts/{id}/files/from-template` | 用模板替换主文件 | `contract:update` | FR-02 |
| DELETE | `/contracts/{id}/files/{fileId}` | 删除文件关联 | `contract:update` | FR-01/02 |
| GET | `/contracts/{id}/form` | 表单 schema + 数据 + 字段权限 | `contract:read` | FR-02/23 |
| PUT | `/contracts/{id}/form` | 保存表单 | `contract:update` + 字段权限 | FR-02 |
| POST | `/contracts/{id}/attachments/{fileId}/fill` | 附件模板填写保存 | `contract:update` | FR-01 |
| GET | `/contracts/{id}/participants` | 参与人 | `contract:read` | 跨 |
| POST | `/contracts/{id}/acl` | 追加 ACL（管理员） | `contract:manage` | FR-20 |

#### 7.4.2 Agent 辅助

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| POST | `/agent/sessions` | 创建 Agent 会话 | `agent:use` | FR-03 |
| POST | `/agent/intents` | 识别起草/变更意图与槽位 | `agent:use` | FR-03 |
| POST | `/agent/extractions` | 从正文提取字段建议 | `agent:use` + 合同读权限 | FR-03 |
| GET | `/agent/extractions/{id}` | 查看提取结果/来源 | `agent:use` | FR-03 |
| POST | `/agent/extractions/{id}/apply` | 用户确认后写入表单 | `contract:update` + 字段权限 | FR-03 |

#### 7.4.3 合同变更

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| GET | `/contracts/{id}/change-eligibility` | 变更资格与原因 | `change:create` | FR-04 |
| GET | `/changes` | 变更单列表 | `change:read` | FR-04 |
| POST | `/changes` | 创建变更单（可带 `fastTrack`，仅 SUSPENDED 的终止/解除） | `change:create` | FR-04 |
| GET | `/changes/{id}` | 变更单详情（含当前版本与文件） | `change:read` | FR-04 |
| GET | `/changes/{id}/versions` | 变更版本列表（含状态/提交时间） | `change:read` | FR-04 |
| GET | `/changes/{id}/versions/{versionId}/files` | 指定版本的文件集合（历史回查） | `change:read` | FR-04 |
| POST | `/changes/{id}/versions` | 创建重提草稿版本（CH-02A：`REVIEW_COMPLETED → DRAFT`；复制上一提交版本） | `change:update` + 版本 | FR-04 |
| PUT | `/changes/{id}` | 更新方式/文件/表单/说明 | `change:update` + 版本 | FR-04 |
| POST | `/changes/{id}/submit` | 提交进入阶段 | `change:submit` | FR-04 |
| POST | `/changes/{id}/cancel` | 作废变更单 | `change:cancel` | FR-04 |
| POST | `/changes/{id}/files` | 变更主文件/附件 | `change:update` | FR-04 |
| DELETE | `/changes/{id}/files/{fileId}` | 删除变更文件 | `change:update` | FR-04 |
| PUT | `/changes/{id}/form` | 保存表单补丁 | `change:update` + 字段权限 | FR-04 |

**`POST /changes/{id}/versions`（CH-02A，变更重提草稿版本）**

| 项 | 契约 |
| --- | --- |
| 用途 | 审批拒绝/撤回（或评审完成后未发起下一阶段）时，将当前已提交版本复制为新的可编辑草稿版本，使“修改后重提”路径可达；与 CH-02A 一一对应 |
| 权限 | `change:update` + 变更单数据范围；原合同读权限；服务端拒绝越权，前端隐藏不作为安全边界 |
| 请求头 | `If-Match: <biz_change_order.version>`（或 body `expectedVersion`，二者必须一致；缺失返回 `ERR-4280`）；`Idempotency-Key: <uuid>`（重提写操作必填，24h 内同一用户同 key 返回首次结果） |
| 请求体 | `{"expectedVersion":7,"baseVersionId":1001,"note":"可选，写入审计"}`；`baseVersionId` 省略时取 `current_version_id`，提供时必须等于当前版本 |
| 成功响应 | `200 {"code":"OK","data":{"changeId":2001,"changeStatus":"DRAFT","currentVersionId":1002,"versionNo":2,"versionStatus":"DRAFT","rowVersion":8,"files":[{"id":3001,"fileId":9001,"fileRole":"MAIN","displayName":"补充协议.docx","sort":0}],"createdAt":"2026-12-08T10:00:00+08:00"},"traceId":"..."}` |
| 状态效果 | 仅执行 CH-02A：`REVIEW_COMPLETED → DRAFT`；从当前版本复制 `change_type`/`form_patch`/`main_file_id` 指针与文件行，创建 `biz_change_version vN(DRAFT)`；`current_version_id=vN`；`biz_change_order.status=DRAFT`、`current_stage=NULL`、`version+1`；写审计与 `ChangeVersionCreated`。**不启动任何阶段实例，不修改原合同/原合同版本，不修改 v1..vN-1 的文件行** |
| 幂等 | 幂等查询**先于**状态/`If-Match` 守卫：同一 `Idempotency-Key` + 同一变更单命中首次成功记录时，直接返回首次创建的 `vN`（200），不再生成 `vN+1`，也不因当前已是 `DRAFT` 而报错；未命中才执行 CH-02A 守卫；不同 key 在已存在 `DRAFT` 时返回 `ERR-4094`。幂等键由请求头携带，不写入业务表字段 |
| 并发 | `SELECT ... FOR UPDATE` 锁变更单 + `If-Match` 条件更新；两个并发请求只有一个成功，另一个 `ERR-4093`；`uk_chv(change_order_id,version_no)` 保证不重号，`uk_chv_draft(change_order_id) WHERE status='DRAFT'` 保证至多一个草稿版本 |
| 错误 | `ERR-4040` 变更单不存在；`ERR-4030/ERR-4031` 无权限/越权；`ERR-4094` 状态非 `REVIEW_COMPLETED` 或已存在 `DRAFT`；`ERR-4092` 存在活动阶段实例；`ERR-4093` 版本冲突；`ERR-4280` 缺 `If-Match`；`ERR-4221` 当前版本不是可复制的 `SUBMITTED/IMMUTABLE`；`ERR-4220` 原合同已终止/解除/作废或版本谱系不一致（`details.reason` 说明） |

**`GET /changes/{id}/versions/{versionId}/files`（历史版本文件）**

响应：`200 {"code":"OK","data":{"changeId":2001,"versionId":1001,"versionNo":1,"versionStatus":"IMMUTABLE","files":[{"id":3001,"fileId":9001,"fileRole":"MAIN","displayName":"补充协议.docx","sort":0,"sha256":"..."}]},"traceId":"..."}`；仅返回该 `change_version_id` 下未删除文件行，按 `sort,id` 排序；不得回退为“变更单当前文件列表”。无权限返回 `ERR-4031`，版本不属于该变更单返回 `ERR-4040`。

**变更单写接口的版本前置条件**：`PUT /changes/{id}`、`POST/DELETE /changes/{id}/files`、`PUT /changes/{id}/form` 只允许作用于 `current_version_id` 且该版本为 `DRAFT`；对 `SUBMITTED/IMMUTABLE` 版本返回 `ERR-4221`，并提示“请先创建新版本（CH-02A）”。所有写接口均要求 `If-Match`/`version`（`ERR-4280`/`ERR-4093`）。

#### 7.4.4 评审

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| GET | `/contracts/{id}/reviews` | 轮次列表 | `review:read` | FR-05/08 |
| GET | `/contracts/{id}/reviews/current` | 当前轮 | `review:read` | FR-05 |
| POST | `/contracts/{id}/reviews` | 发起评审（变更单在 body 带 `bizType=CHANGE_ORDER`、`changeOrderId`，`{id}` 为原合同） | `review:start` | FR-05 |
| GET | `/reviews/{roundId}` | 评审详情 | `review:read` | FR-06 |
| GET | `/reviews/{roundId}/process` | 进程/评审人/意见/催办 | `review:read` | FR-06 |
| POST | `/reviews/{roundId}/unlock-edit` | 无意见模式解锁编辑 | `review:opinion` | FR-06 |
| PUT | `/reviews/{roundId}/contract` | 保存正文/表单 | `review:opinion` + 解锁 + 字段权限 | FR-06 |
| POST | `/reviews/{roundId}/opinions` | 首次提交意见/无意见（参与者 PENDING + 本人任务 PENDING） | `review:opinion` | FR-06 |
| PUT | `/reviews/{roundId}/opinions/{opinionId}` | 更新本人意见（轮次 ACTIVE + 参与者 SUBMITTED；不要求任务 PENDING；保留历史） | `review:opinion` | FR-06 |
| GET | `/reviews/{roundId}/opinions` | 意见列表 | `review:read` | FR-06 |
| POST | `/reviews/{roundId}/finalize` | 本轮定稿 | `review:finalize` | FR-08 |
| POST | `/reviews/{roundId}/next-round` | 发起新轮次 | `review:manage` | FR-08 |
| POST | `/reviews/{roundId}/complete` | 完成整个评审 | `review:complete` | FR-08 |
| POST | `/reviews/{roundId}/participants` | 邀请评审人 | `review:manage` | FR-06 |
| DELETE | `/reviews/{roundId}/participants/{userId}` | 移除评审人（原因） | `review:manage` | FR-06 |
| POST | `/reviews/{roundId}/remind` | 催办未完成人 | `review:remind` | FR-06 |
| GET | `/reviews/{roundId}/comments` | 留言列表（内外过滤） | `review:read` | FR-06 |
| POST | `/reviews/{roundId}/comments` | 发表留言/@/附件 | `review:comment` | FR-06 |
| POST | `/reviews/{roundId}/comments/{id}/reply` | 回复 | `review:comment` | FR-06 |
| DELETE | `/reviews/{roundId}/comments/{id}` | 删除本人留言 | `review:comment` | FR-06 |
| GET | `/reviews/{roundId}/clause-search` | 条款检索（只读） | `review:read` | FR-06 |
| POST | `/reviews/{roundId}/smart-review` | 智能审查建议（不自动改写） | `review:opinion` | FR-06 |
| GET | `/reviews/{roundId}/smart-review` | 审查建议列表/状态 | `review:read` | FR-06 |
| POST | `/reviews/{roundId}/smart-review/{suggestionId}/apply` | 用户确认应用建议 | `review:opinion` | FR-06 |
| GET | `/contracts/{id}/review-shares` | 分享列表 | `review:share` | FR-07 |
| POST | `/contracts/{id}/review-shares` | 生成分享 | `review:share` | FR-07 |
| GET | `/review-shares/{id}` | 分享详情 | `review:share` | FR-07 |
| POST | `/review-shares/{id}/revoke` | 撤销分享 | `review:share` | FR-07 |
| POST | `/review-shares/{id}/resend` | 重发邀请邮件 | `review:share` | FR-07 |

#### 7.4.5 外部分享（公开接口）

| 方法 | 路径 | 用途 | 认证 | FR |
| --- | --- | --- | --- | --- |
| POST | `/public/review-shares/{token}/verify` | 验证码换取会话 | 公开 + 限流 | FR-07 |
| GET | `/public/review-shares/session/{sessionToken}` | 会话信息/权限 | 分享会话 | FR-07 |
| GET | `/public/review-shares/session/{sessionToken}/contract` | 只读合同视图 | 分享会话 | FR-07 |
| PUT | `/public/review-shares/session/{sessionToken}/contract` | 外部编辑正文（需 EDIT + 版本号 + 字段范围） | 分享会话 + EDIT | FR-07 |
| PUT | `/public/review-shares/session/{sessionToken}/form` | 外部编辑表单（需 EDIT + 版本号 + 字段白名单） | 分享会话 + EDIT | FR-07 |
| GET | `/public/review-shares/session/{sessionToken}/opinions` | 外部意见列表 | 分享会话 | FR-07 |
| POST | `/public/review-shares/session/{sessionToken}/opinions` | 提交/更新本人意见 | 分享会话 + 可编辑 | FR-07 |
| GET | `/public/review-shares/session/{sessionToken}/comments` | 外部留言 | 分享会话 | FR-07 |
| POST | `/public/review-shares/session/{sessionToken}/comments` | 外部留言/附件 | 分享会话 + 可编辑 | FR-07 |
| POST | `/public/review-shares/session/{sessionToken}/files` | 外部附件上传 | 分享会话 + 可编辑 | FR-07 |
| POST | `/public/review-shares/session/{sessionToken}/logout` | 退出会话 | 分享会话 | FR-07 |

#### 7.4.6 审批

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| GET | `/contracts/{id}/approvals` | 审批实例列表 | `approval:read` | FR-09 |
| GET | `/contracts/{id}/approvals/current` | 当前审批 | `approval:read` | FR-09 |
| POST | `/contracts/{id}/approvals` | 发起审批（变更单在 body 带 `bizType=CHANGE_ORDER`、`changeOrderId`） | `approval:start` | FR-09 |
| POST | `/approvals/preview-match` | 预览匹配流程/处理人 | `approval:start` | FR-09 |
| GET | `/approvals/{id}` | 审批详情 | `approval:read` | FR-09/10 |
| GET | `/approvals/{id}/process` | 进程/历史版本 | `approval:read` | FR-10 |
| GET | `/approvals/{id}/match-result` | 匹配解释 | `approval:read` | FR-09 |
| POST | `/approvals/{id}/tasks/{taskId}/approve` | 通过 | `approval:handle` + 节点 | FR-09 |
| POST | `/approvals/{id}/tasks/{taskId}/reject` | 拒绝（原因） | `approval:handle` + 节点 | FR-09 |
| POST | `/approvals/{id}/tasks/{taskId}/return` | 退回（目标节点/原因） | `approval:return` + 节点 | FR-10 |
| POST | `/approvals/{id}/tasks/{taskId}/transfer` | 转交 | `approval:transfer` + 节点 | FR-10 |
| POST | `/approvals/{id}/tasks/{taskId}/add-sign` | 加签（前/后/ALL/ANY） | `approval:add-sign` + 节点 | FR-10 |
| POST | `/approvals/{id}/tasks/{taskId}/cc` | 抄送 | `approval:cc` + 节点 | FR-10 |
| POST | `/approvals/{id}/withdraw` | 撤回并结束 | `approval:withdraw` + 策略 | FR-10 |
| PUT | `/approvals/{id}/form` | 保存表单（节点允许） | `approval:handle` + 表单权限 | FR-10 |
| POST | `/approvals/{id}/remind` | 催办 | `approval:remind` | FR-10 |
| GET | `/approvals/{id}/comments` | 审批留言列表 | `approval:read` | FR-10 |
| POST | `/approvals/{id}/comments` | 发表留言/附件 | `approval:comment` | FR-10 |

#### 7.4.7 签署与归档

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| GET | `/contracts/{id}/signs` | 签署实例列表 | `sign:read` | FR-11 |
| GET | `/contracts/{id}/signs/current` | 当前签署 | `sign:read` | FR-11 |
| POST | `/contracts/{id}/signs` | 发起签署（线下/电子；PENDING_SIGN 重新发起复用，旧实例须已拒绝/撤回） | `sign:start` | FR-11 |
| GET/POST | `/changes/{id}/signs` | 变更单签署实例列表/发起签署或重发（`biz_type=CHANGE_ORDER`） | `sign:read` / `sign:start` | FR-04/11 |
| GET | `/signs/{id}` | 签署详情 | `sign:read` | FR-11 |
| GET | `/signs/{id}/process` | 进程/历史/比对 | `sign:read` | FR-11 |
| POST | `/signs/{id}/start` | 开始办理（线下） | `sign:handle` + 节点 | FR-11 |
| POST | `/signs/{id}/seal-registration` | 用印登记确认 | `sign:handle` + 节点 | FR-11 |
| POST | `/signs/{id}/esign-submit` | 提交电子签 | `sign:handle` + 节点 | FR-11 |
| GET | `/signs/{id}/esign-order` | 电子签单状态 | `sign:read` | FR-11 |
| POST | `/signs/{id}/tasks/{taskId}/reject` | 拒绝签署 | `sign:handle` + 节点 | FR-11 |
| POST | `/signs/{id}/tasks/{taskId}/return` | 选节点退回 | `sign:return` + 节点 | FR-11 |
| POST | `/signs/{id}/withdraw` | 撤回签署 | `sign:withdraw` | FR-11 |
| POST | `/signs/{id}/remind` | 催办 | `sign:remind` | FR-11 |
| GET | `/signs/{id}/comments` | 签署评论列表 | `sign:read` | FR-11 |
| POST | `/signs/{id}/comments` | 发表评论/附件 | `sign:comment` | FR-11 |
| DELETE | `/signs/{id}/comments/{commentId}` | 删除本人评论 | `sign:comment` | FR-11 |
| GET | `/contracts/{id}/archives` | 归档列表 | `archive:read` | FR-12 |
| GET | `/contracts/{id}/archives/current` | 当前归档 | `archive:read` | FR-12 |
| POST | `/contracts/{id}/archives` | 发起线上归档 | `archive:start` | FR-12 |
| GET/POST | `/changes/{id}/archives` | 变更单归档列表/发起归档（`biz_type=CHANGE_ORDER`） | `archive:read` / `archive:start` | FR-04/12 |
| GET | `/archives/{id}` | 归档详情 | `archive:read` | FR-12/13 |
| GET | `/archives/{id}/process` | 进程 | `archive:read` | FR-13 |
| GET | `/archives/{id}/files` | 归档文件 | `archive:read` | FR-12 |
| POST | `/archives/{id}/tasks/{taskId}/approve` | 归档通过 | `archive:handle` + 节点 | FR-13 |
| POST | `/archives/{id}/tasks/{taskId}/add-sign` | 前/后加签 | `archive:add-sign` + 节点 | FR-13 |
| POST | `/archives/{id}/tasks/{taskId}/cc` | 抄送 | `archive:cc` | FR-13 |
| POST | `/archives/{id}/tasks/{taskId}/transfer` | 转交 | `archive:transfer` | FR-13 |
| POST | `/archives/{id}/tasks/{taskId}/return` | 选节点退回 | `archive:return` | FR-13 |
| POST | `/archives/{id}/withdraw` | 撤回归档 | `archive:withdraw` + 规则 | FR-28 |
| POST | `/archives/{id}/retry` | 归档失败后重试（新实例） | `archive:start` | FR-12 |
| POST | `/archives/{id}/remind` | 催办当前归档处理人 | `archive:remind` | FR-12 |

#> 变更单的阶段实例统一以 `biz_type=CHANGE_ORDER`、`biz_id=changeOrderId`、`version_type=CHANGE_VERSION`、`version_id=changeVersionId` 创建；评审/审批沿用合同路径并以 body 区分，签署/归档使用 `/changes/{id}/...`。所有办理动作（任务通过/拒绝/退回/转交/加签/撤回/催办）复用 `/signs/{id}`、`/archives/{id}`、`/approvals/{id}` 的实例级端点，不复制两套状态机。变更单拒绝/撤回后回到 `PENDING_SIGN`，由 `POST /changes/{id}/signs` 重发。

### 7.4.8 履约

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| GET | `/performance/types` | 可用履约类型 | `performance:read` | FR-14/22 |
| POST | `/contracts/{id}/performance/start` | 发起履约 | `performance:start` | FR-14 |
| GET | `/contracts/{id}/performance` | 履约详情/进度 | `performance:read` | FR-15 |
| POST | `/contracts/{id}/performance/plans` | 新增计划 | `performance:plan:edit` | FR-14 |
| PUT | `/performance/plans/{planId}` | 编辑计划 | `performance:plan:edit` | FR-15 |
| DELETE | `/performance/plans/{planId}` | 删除计划 | `performance:plan:edit` | FR-14 |
| POST | `/performance/plans/{planId}/records` | 登记完成（比例 <100% 时按 `allow_partial` 校验：关闭→`ERR-4232`，开启且无理由→`ERR-4230`） | `performance:handle` + 负责人 | FR-15 |
| GET | `/performance/plans/{planId}/records` | 完成记录 | `performance:read` | FR-15 |
| POST | `/performance/plans/{planId}/complete` | 单项完成（起草人） | `performance:complete` | FR-15 |
| POST | `/performance/plans/batch-complete` | 批量完成 | `performance:complete` | FR-15 |
| POST | `/performance/records/{recordId}/reverse` | 冲正记录 | `performance:record:reverse` | FR-15 |
| POST | `/contracts/{id}/performance/finish` | 结束履约（含二次确认 token） | `performance:finish` | FR-15 |
| POST | `/performance/plans/{planId}/remind` | 履约催办 | `performance:remind` | FR-15 |

#### 7.4.9 模板、条款、范本

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| GET/POST | `/template-categories` | 分类查询/新建 | `template:read` / `template:manage` | FR-16 |
| PUT/DELETE | `/template-categories/{id}` | 编辑/删除分类 | `template:manage` | FR-16 |
| GET | `/templates` | 模板检索（起草/管理） | `template:read` | FR-16 |
| POST | `/templates` | 新建模板（空白/上传/ZIP） | `template:manage` | FR-16 |
| GET/PUT/DELETE | `/templates/{id}` | 查看/编辑/删除 | `template:read/manage` | FR-16 |
| POST | `/templates/{id}/publish` | 发布 | `template:publish` | FR-16 |
| POST | `/templates/{id}/enable` / `disable` | 启停 | `template:publish` | FR-16 |
| GET | `/templates/{id}/history` | 历史版本 | `template:read` | FR-16 |
| GET | `/templates/{id}/preview` | 预览/渲染（已保存配置） | `template:read` | FR-16/17 |
| POST | `/templates/{id}/preview` | 带当前表单值实时预览 | `template:read` | FR-17 |
| POST/GET | `/templates/{id}/auth` | 设置/查询授权 | `template:manage` | FR-16 |
| POST | `/templates/{id}/attachments` | 关联附件模板 | `template:manage` | FR-16 |
| PUT | `/templates/{id}/versions` | 保存新版本/字段绑定 | `template:manage` | FR-17 |
| POST | `/templates/{id}/field-bindings` | 插入字段/条款/金额格式 | `template:manage` | FR-17 |
| POST | `/templates/import` | ZIP 批量导入 | `template:manage` | FR-16 |
| POST | `/templates/batch-download` | 批量下载 | `template:read` | FR-16 |
| GET/POST | `/clause-categories` | 条款分类 | `clause:read/manage` | FR-18 |
| GET/POST | `/clauses` | 条款检索/新建 | `clause:read/manage` | FR-18 |
| GET/PUT/DELETE | `/clauses/{id}` | 查看/编辑/删除 | `clause:read/manage` | FR-18 |
| POST | `/clauses/{id}/copy` | 复制 | `clause:manage` | FR-18 |
| POST | `/clauses/batch-status` | 批量启停 | `clause:manage` | FR-18 |
| GET | `/clauses/{id}/usage` | 使用情况 | `clause:read` | FR-18 |
| GET | `/clauses/{id}/versions` | 历史版本 | `clause:read` | FR-18 |
| POST | `/clauses/import` / `export` | 导入/导出 | `clause:manage` | FR-18 |
| GET/POST | `/sample-categories` | 范本分类 | `sample:read/manage` | FR-19 |
| GET/POST | `/samples` | 范本检索/新建 | `sample:read/manage` | FR-19 |
| GET/PUT/DELETE | `/samples/{id}` | 查看/编辑/删除 | `sample:read/manage` | FR-19 |
| POST | `/samples/{id}/main-file` | 替换主文件 | `sample:manage` | FR-19 |
| POST | `/samples/{id}/to-template` | 转入模板创建 | `sample:manage` + `template:manage` | FR-19 |
| POST | `/samples/import` / `batch-download` / `batch-delete` | 批量 | `sample:manage` | FR-19 |

#### 7.4.10 管理后台

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| GET/POST | `/admin/members` | 成员列表/创建 | `admin:member:read/manage` | FR-20 |
| GET/PUT/DELETE | `/admin/members/{id}` | 查看/编辑/删除 | `admin:member:*` | FR-20 |
| GET/PUT | `/admin/members/{id}/orgs` | 成员组织归属与主组织（全量替换有效归属） | `admin:member:manage` | FR-20 |
| POST | `/admin/members/{id}/leave` / `restore` | 离职/恢复 | `admin:member:manage` | FR-20 |
| POST | `/admin/members/import` / `export` / `batch-leave` | 批量 | `admin:member:manage` | FR-20 |
| GET/POST | `/admin/orgs` | 组织列表/创建 | `admin:org:read/manage` | FR-20 |
| GET | `/admin/orgs/tree` | 组织树 | `admin:org:read` | FR-20 |
| POST | `/admin/orgs/import` | 组织批量导入 | `admin:org:manage` | FR-20 |
| POST | `/admin/orgs/export` | 组织批量导出 | `admin:org:read` | FR-20 |
| PUT/DELETE | `/admin/orgs/{id}` | 编辑/删除 | `admin:org:manage` | FR-20 |
| GET/POST | `/admin/roles` | 角色列表/创建 | `admin:role:read/manage` | FR-20 |
| PUT/DELETE | `/admin/roles/{id}` | 编辑/删除 | `admin:role:manage` | FR-20 |
| GET/PUT | `/admin/roles/{id}/permissions` | 查询/设置权限 | `admin:role:manage` | FR-20 |
| GET | `/admin/permissions` | 权限树 | `admin:role:read` | FR-20 |
| GET/POST | `/admin/counterparties` | 相对方列表/创建 | `admin:counterparty:*` | FR-21 |
| GET/PUT/DELETE | `/admin/counterparties/{id}` | 查看/编辑/删除 | `admin:counterparty:*` | FR-21 |
| POST/DELETE | `/admin/counterparties/{id}/qualifications` | 资质文件 | `admin:counterparty:manage` | FR-21 |
| POST | `/admin/counterparties/{id}/sync` | 一键填入 | `admin:counterparty:manage` | FR-21 |
| POST | `/admin/counterparties/{id}/risk-check` / `batch-risk-check` | 风险检测 | `admin:counterparty:manage` | FR-21 |
| POST | `/admin/counterparties/import` / `export` | 批量 | `admin:counterparty:manage` | FR-21 |
| GET/POST | `/admin/contract-types` | 合同类型 | `admin:type:*` | FR-22 |
| PUT/DELETE | `/admin/contract-types/{id}` | 编辑/删除 | `admin:type:manage` | FR-22 |
| POST | `/admin/contract-types/{id}/copy` / `enable` / `disable` | 复制/启停 | `admin:type:manage` | FR-22 |
| GET/POST | `/admin/performance-types` | 履约类型 | `admin:type:*` | FR-22 |
| PUT/DELETE | `/admin/performance-types/{id}` | 编辑/删除 | `admin:type:manage` | FR-22 |
| POST | `/admin/performance-types/{id}/contract-types` | 可用合同类型 | `admin:type:manage` | FR-22 |
| POST | `/admin/performance-types/import` / `export` | 批量 | `admin:type:manage` | FR-22 |
| GET | `/admin/data-items` | 数据项 | `admin:form:read` | FR-23 |
| GET/POST | `/admin/fields` | 字段池 | `admin:form:*` | FR-23 |
| GET/PUT/DELETE | `/admin/fields/{id}` | 字段详情/编辑/删除 | `admin:form:*` | FR-23 |
| POST | `/admin/fields/export` | 导出字段 | `admin:form:read` | FR-23 |
| GET/POST | `/admin/forms` | 表单列表/创建 | `admin:form:*` | FR-23 |
| GET/PUT/DELETE | `/admin/forms/{id}` | 表单详情/保存/删除 | `admin:form:*` | FR-23 |
| POST | `/admin/forms/{id}/publish` / `disable` / `copy` | 发布/停用/复制 | `admin:form:manage` | FR-23 |
| GET | `/admin/forms/{id}/schema` | 表单 schema | `admin:form:read` | FR-23 |
| GET/POST | `/admin/workflows` | 流程/规则列表/创建 | `admin:workflow:*` | FR-24–28 |
| GET/PUT/DELETE | `/admin/workflows/{id}` | 详情/保存/删除 | `admin:workflow:*` | FR-24–28 |
| POST | `/admin/workflows/{id}/publish` / `disable` / `copy` / `validate` | 发布/停用/复制/校验 | `admin:workflow:manage` | FR-24–28 |
| GET | `/admin/workflows/{id}/versions` | 版本 | `admin:workflow:read` | FR-24–28 |
| POST | `/admin/workflows/{id}/rollback` | 回滚到版本（新版本） | `admin:workflow:manage` | FR-24–28 |
| POST | `/admin/workflows/preview-match` | 匹配预览 | `admin:workflow:read` | FR-24–28 |
| GET/PUT | `/admin/main-processes/{id}` | 主流程 | `admin:workflow:*` | FR-24 |
| GET | `/admin/audit-logs` | 审计查询 | `audit:read` | 跨 |
| POST | `/admin/audit-logs/export` | 审计导出 | `audit:export` | 跨 |
| GET | `/admin/stuck-todos` | 滞留待办 | `admin:todo:read` | 跨 |
| POST | `/admin/todos/{id}/transfer` | 转交待办 | `admin:todo:manage` | 跨 |
| POST | `/admin/workflow/nodes/{nodeInstanceId}/assign` | 为无人停留节点指派处理人 | `admin:workflow:operate` | FR-26/28 |
| GET | `/admin/reference-check` | 引用检查 | `admin:reference:read` | 跨 |

#### 7.4.11 文件、待办、消息、集成与健康

| 方法 | 路径 | 用途 | 权限 | FR |
| --- | --- | --- | --- | --- |
| POST | `/files/presign-upload` | 获取上传 URL | 登录 | 跨 |
| POST | `/files/complete-upload` | 完成上传/校验/扫描 | 登录 | 跨 |
| GET | `/files/{id}/preview-url` | 预览地址 | 文件读权限 | 跨 |
| GET | `/files/{id}/download` | 下载（签名 URL） | 文件读权限 + 审计 | 跨 |
| DELETE | `/files/{id}` | 删除临时/未引用文件 | 上传者/管理员 | 跨 |
| GET | `/todos` | 我的待办 | 登录 | 跨 |
| GET | `/todos/{id}` | 待办详情/跳转 | 处理人 | 跨 |
| GET | `/messages` | 消息列表 | 登录 | 跨 |
| POST | `/messages/{id}/read` | 已读 | 接收人 | 跨 |
| POST | `/messages/read-all` | 全部已读 | 登录 | 跨 |
| GET | `/jobs/{id}` | 导入/导出/批量任务状态与下载 | 任务所有者/管理员 | 跨 |
| POST | `/workflow/tasks/{taskId}/unlock-form` | 预览后编辑解锁（写流程变量） | 节点处理人 + `approval:handle`/`archive:handle` | FR-26/28 |
| POST | `/integrations/esign/callback/{provider}` | 电子签回调 | 验签（非用户会话） | FR-11/12 |
| GET | `/integrations/esign/orders/{id}` | 电子签单查询 | `sign:read` | FR-11 |
| POST | `/integrations/esign/orders/{id}/retry` | 人工重试 | `sign:manage` | FR-11 |
| POST | `/integrations/esign/reconcile` | 对账触发 | `admin:integration:manage` | FR-11 |
| GET | `/healthz` / `/readyz` | 健康检查 | 内网 | 跨 |
| GET | `/metrics` | 指标 | 内网 | 跨 |

### 7.5 关键请求/响应示例

#### 7.5.1 创建合同

```http
POST /api/v1/contracts
Authorization: Bearer <token>
X-Org-Id: 1800000000000101
Idempotency-Key: 8f7c2a1e-...
Content-Type: application/json
```

```json
{
  "name": "2026年度办公用品采购合同",
  "contractTypeId": "1800000000000001",
  "draftCategory": "NORMAL",
  "orgId": "1800000000000101",
  "handlerId": "1800000000000201",
  "counterpartyId": "1800000000000301",
  "sourceType": "TEMPLATE",
  "templateId": "1800000000000401",
  "formData": {
    "1800000000000501": "2026年度办公用品采购合同",
    "1800000000000502": "2026-01-01",
    "1800000000000503": "500000.00"
  },
  "attachmentFileIds": ["1800000000000601"]
}
```

```json
{
  "code": "OK",
  "data": {
    "id": "1800000000000701",
    "contractNo": "HT-HQ-202612-000001",
    "status": "DRAFT",
    "version": 0,
    "currentVersionId": "1800000000000702",
    "permissions": ["contract:update", "review:start", "approval:start"],
    "warnings": []
  },
  "traceId": "b7f3c2..."
}
```

#### 7.5.2 保存草稿（乐观锁）

```http
PATCH /api/v1/contracts/1800000000000701
If-Match: 3
Content-Type: application/json
```

```json
{
  "name": "2026年度办公用品采购合同（修订）",
  "totalAmount": "520000.00",
  "formData": { "1800000000000503": "520000.00" }
}
```

```json
{
  "code": "OK",
  "data": { "id": "1800000000000701", "version": 4 },
  "traceId": "b7f3c2..."
}
```

冲突：

```json
{
  "code": "ERR-4093",
  "message": "合同已被他人更新，请刷新后重试",
  "details": [{ "field": "version", "reason": "expected 3, actual 4" }],
  "traceId": "b7f3c2..."
}
```

#### 7.5.3 本轮定稿

```http
POST /api/v1/reviews/1800000000000801/finalize
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "comment": "本轮评审完成，同意定稿",
  "version": 2
}
```

```json
{
  "code": "OK",
  "data": {
    "roundId": "1800000000000801",
    "status": "FINALIZED",
    "finalizedBy": "1800000000000202",
    "finalizedAt": "2026-12-08T10:00:00+08:00",
    "nextActions": ["START_NEXT_ROUND", "COMPLETE_REVIEW"]
  },
  "traceId": "b7f3c2..."
}
```

不满足全员完成：

```json
{
  "code": "ERR-4220",
  "message": "仍有评审人未提交意见，无法定稿",
  "details": {
    "pendingUsers": [
      { "userId": "1800000000000203", "name": "张三" }
    ]
  },
  "traceId": "b7f3c2..."
}
```

#### 7.5.4 审批通过

```http
POST /api/v1/approvals/1800000000000901/tasks/1800000000000902/approve
Authorization: Bearer <token>
Idempotency-Key: 2b1f...
Content-Type: application/json
```

```json
{
  "comment": "同意，请按合同执行",
  "attachments": ["1800000000000602"],
  "version": 1
}
```

```json
{
  "code": "OK",
  "data": {
    "instanceId": "1800000000000901",
    "taskId": "1800000000000902",
    "nodeStatus": "COMPLETED",
    "instanceStatus": "RUNNING",
    "nextNode": {
      "key": "legal_review",
      "name": "法务审批",
      "assignees": [{ "userId": "1800000000000204", "name": "李四" }]
    }
  },
  "traceId": "b7f3c2..."
}
```

#### 7.5.5 外部验证码换取会话

```http
POST /api/v1/public/review-shares/7f3c9a.../verify
Content-Type: application/json
```

```json
{ "code": "123456", "name": "王五" }
```

```json
{
  "code": "OK",
  "data": {
    "sessionToken": "opaque-session-token",
    "permission": "EDIT",
    "expiresAt": "2026-12-08T12:00:00+08:00",
    "contract": {
      "title": "2026年度办公用品采购合同",
      "contractNo": "HT-HQ-202612-000001"
    }
  },
  "traceId": "b7f3c2..."
}
```

> 外部响应不返回内部组织 ID、成员 ID、内部留言、内部流程、内部附件；合同使用分享内不透明引用。

#### 7.5.6 电子签回调

```http
POST /api/v1/integrations/esign/callback/{provider}
X-Esign-Signature: <provider-signature>
Content-Type: application/json
```

```json
{
  "eventId": "evt_20261208_0001",
  "orderNo": "ESIGN-20261208-0001",
  "status": "SIGNED",
  "signedAt": "2026-12-08T11:00:00+08:00",
  "file": {
    "name": "signed.pdf",
    "sha256": "…",
    "size": 102400,
    "downloadUrl": "<provider-short-lived-url>"
  }
}
```

```json
{
  "code": "OK",
  "data": { "eventId": "evt_20261208_0001", "processed": true },
  "traceId": "b7f3c2..."
}
```

重复回调返回 `200 processed=true`，不重复推进；验签失败返回 `401` 并写安全审计。

#### 7.5.7 合同比对

```http
GET /api/v1/contracts/1800000000000701/compare?leftType=TEMPLATE&leftId=1800000000000401&rightType=VERSION&rightId=1800000000000702&mode=DOUBLE
```

```json
{
  "code": "OK",
  "data": {
    "left": { "type": "TEMPLATE", "id": "1800000000000401", "version": 3 },
    "right": { "type": "VERSION", "id": "1800000000000702", "versionNo": 2 },
    "differences": [
      { "type": "REPLACE", "anchor": "party_name", "left": "________", "right": "某某公司" }
    ],
    "previewUrl": "/files/preview/…",
    "fallbackDownload": true
  },
  "traceId": "b7f3c2..."
}
```

### 7.6 幂等、并发与批量

| 主题 | 规则 |
| --- | --- |
| 幂等键 | 写接口支持 `Idempotency-Key`；服务端存 `(actorId,key)`、请求哈希、响应；同 key 不同请求体返回 `ERR-4090`；TTL 24h |
| 天然幂等 | 任务办理、回调、定稿、阶段发起均以业务唯一键兜底，不依赖前端不重复点击 |
| 乐观锁 | 合同/表单/计划/流程定义更新必须带版本；缺失 `428`；冲突 `409` + `currentVersion` |
| 批量 | 单次最多 100 条；逐条独立事务；返回 `success/failed/skipped`；不因单条失败整体回滚 |
| 长任务 | 导入/导出/批量下载返回 `jobId`；`GET /jobs/{id}` 查询；结果文件短时效下载 |
| 重试 | 客户端对 `5xx/429` 可指数退避重试；对 `4xx` 不自动重试（除 409 刷新后） |

### 7.7 权限校验点

| 接口组 | 功能权限 | 数据权限 | 节点权限 | 字段权限 | 额外校验 |
| --- | --- | --- | --- | --- | --- |
| 合同创建/编辑 | `contract:create/update` | `orgId ∈ sys_member_org(ACTIVE)`；编辑按 ACL | — | 模板字段只读/可编辑 | 类型启用、模板授权（按所选组织） |
| 合同查看 | `contract:read` | ACL/参与/组织/分享；`:orgIds` 来自成员有效组织 | — | 隐藏字段不下发 | 软删除过滤 |
| 评审发起 | `review:start` | 合同可读 + 经办/起草 | — | — | 规则匹配、评审人有效 |
| 评审意见（首次） | `review:opinion` | 本轮评审人 | 本人任务 `PENDING` | 编辑锁/字段权限 | 无意见模式、轮次 `ACTIVE` |
| 评审意见（更新） | `review:opinion` | 本轮评审人且参与者 `SUBMITTED` | **不要求任务 `PENDING`** | 编辑锁/字段权限 | 意见归属本人、轮次 `ACTIVE`（未定稿） |
| 定稿/完成 | `review:finalize/complete` | 合同参与 | 轮次 ACTIVE/FINALIZED | — | 全员/任意时刻、附件约束 |
| 审批办理 | `approval:handle` | 合同可读 | 当前节点处理人 | 节点表单权限 | 任务 PENDING、实例 RUNNING |
| 转交/加签/退回/撤回 | 对应权限 | 合同可读 | 当前节点 | — | 目标有效、策略允许、原因 |
| 签署办理 | `sign:handle` | 合同可读 | 当前节点处理人 | — | 分支、必填、幂等 |
| 归档办理 | `archive:handle` | 合同可读 | 当前节点处理人 | 节点表单权限 | 文件、加签模式 |
| 履约登记 | `performance:handle` | 负责人 | 计划任务 | 完成表单权限 | 比例 <100% 时按 `allow_partial` 判定（关闭 `ERR-4232`，开启无理由 `ERR-4230`）、累计比例 |
| 模板选用 | `template:read` | 授权 USER/ROLE/ORG | — | — | 已发布、未禁用 |
| 管理后台 | `admin:*` | 组织范围（如适用） | — | — | 引用、唯一、成环 |
| 外部分享 | `review:share` | 合同可读 | — | 只读/可编辑 | 管理员开关、验证码、有效期 |
| 审计 | `audit:read/export` | 授权范围 | — | 脱敏 | 导出二次确认 |

### 7.8 版本化与兼容

- URL 主版本 `/v1`；新增字段/枚举值视为兼容；删除/改语义需 `/v2` 或弃用期。
- 客户端必须忽略未知字段；服务端对未知枚举返回 `ERR-4001` 并列出允许值。
- 弃用：响应头 `Deprecation` + `Sunset`；至少保留 6 个月（建议）。
- 外部回调契约按适配器版本管理；厂商字段只出现在适配器 DTO，不进入核心 API。
- 文件下载 URL 短时效；不把对象存储永久地址返回给前端。

### 7.9 文件接口细节

| 步骤 | 接口 | 说明 |
| --- | --- | --- |
| 1 | `POST /files/presign-upload` | 入参：文件名、大小、MIME、sha256；返回 `fileId`、`uploadUrl`、`headers`、`expiresAt`；校验白名单/上限 |
| 2 | 直传对象存储 | 前端 PUT；不经过 API |
| 3 | `POST /files/complete-upload` | 入参：`fileId`；服务端 HEAD 校验大小/哈希；入扫描队列；返回 `status=PENDING/CLEAN` |
| 4 | 业务关联 | 合同/模板/归档接口引用 `fileId`；服务端校验 `virus_status=CLEAN` |
| 5 | 预览/下载 | `GET /files/{id}/preview-url` / `download`；服务端鉴权 + 短签名 URL + 审计 |

> 未完成扫描的文件不能进入业务；扫描失败可重试；感染文件隔离并通知安全管理员。

### 7.10 外部接口安全

| 控制 | 设计 |
| --- | --- |
| 令牌 | 256-bit 随机，URL 中只出现一次；DB 存 SHA-256；不写日志 |
| 验证码 | 6 位数字，哈希存储；24h 有效；5 次失败锁定；可撤销 |
| 会话 | 验证成功后发不透明 session token；2h；绑定分享与 IP 段（可配置） |
| 限流 | 按 IP + share_no：验证 10 次/分钟；业务 60 次/分钟；超限 429 |
| 枚举防护 | 无效 token 与过期 token 返回同一 `ERR-4100`；不返回合同是否存在 |
| 数据最小化 | 外部响应不含内部 ID、内部人员、内部留言、内部流程、内部附件 |
| 写权限 | 只读分享所有写接口 `ERR-4030`；服务端校验，不依赖前端隐藏 |
| 审计 | 验证成功/失败、查看、下载、意见、留言、退出均记录 |
| CSP/Headers | 外部页面独立部署；`no-store`；禁止被内部页面 iframe 嵌入 |

---

## 8. D8 权限与审计

### 8.1 权限模型总览

```mermaid
flowchart TB
  A[身份认证] --> B{主体类型}
  B -->|内部成员| C[功能权限 RBAC]
  B -->|外部评审人| D[分享会话]
  C --> E[数据权限<br/>组织/参与/ACL]
  E --> F[流程节点权限<br/>当前任务处理人]
  F --> G[字段权限<br/>隐藏/只读/可编辑]
  D --> H[分享范围<br/>只读/可编辑]
  H --> I[外部可见字段/留言]
  G --> J{允许?}
  I --> J
  J -->|否| K[403 默认拒绝]
  J -->|是| L[执行 + 审计]
```

**五层取交集**：

```text
allow = functionalPermission
     && dataScope
     && nodePermission
     && fieldPermission
     && externalScope
```

任一层不满足即拒绝；管理员代办需显式权限 + 原因 + 审计。

### 8.2 主体与认证

| 主体 | 认证 | 会话 | 说明 |
| --- | --- | --- | --- |
| 内部成员 | 账号密码 + JWT | Access 30min / Refresh 8h | 登录失败 5 次锁定 15 分钟（建议）；密码 Argon2id/bcrypt |
| 外部评审人 | 分享 token + 验证码 | 不透明 session 2h | 无内部账号；只能访问分享范围 |
| 系统/任务 | 内网签名/服务账号 | 短期令牌 | Outbox/Worker/调度；不暴露公网 |
| 电子签平台 | 回调签名 | 请求级 | 验签 + 时间戳 + 事件 ID |

**组织上下文解析**：

- JWT 只携带 `mid`（成员 ID）与 `org_version`（签发时的组织归属版本），不携带组织列表，避免组织调整后旧 token 越权。
- 认证过滤器比较 `token.org_version` 与 `sys_member.org_version`：不一致时重新加载 `sys_member_org(ACTIVE)` 并回写请求上下文；成员已离职/停用则拒绝。
- `GET /auth/me` 返回 `orgs:[{id,name,orgType,isPrimary}]`、`primaryOrgId`；前端只据此渲染组织选择器，不自行推断。
- 请求头 `X-Org-Id` 缺省取 `primaryOrgId`；服务端校验其 ∈ `orgIds`，否则 `ERR-4231`；`orgIds` 永不由客户端传入。

### 8.3 权限点命名

| 域 | 权限点示例 |
| --- | --- |
| 合同 | `contract:create`、`contract:read`、`contract:update`、`contract:delete`、`contract:cancel`、`contract:manage`、`contract:compare` |
| 变更 | `change:create`、`change:read`、`change:update`、`change:submit`、`change:cancel`、`change:effective` |
| 评审 | `review:start`、`review:read`、`review:opinion`、`review:finalize`、`review:complete`、`review:manage`、`review:remind`、`review:comment`、`review:share` |
| 审批 | `approval:start`、`approval:read`、`approval:handle`、`approval:transfer`、`approval:add-sign`、`approval:return`、`approval:withdraw`、`approval:cc`、`approval:remind`、`approval:comment` |
| 签署 | `sign:start`、`sign:read`、`sign:handle`、`sign:return`、`sign:withdraw`、`sign:remind`、`sign:comment`、`sign:manage` |
| 归档 | `archive:start`、`archive:read`、`archive:handle`、`archive:add-sign`、`archive:cc`、`archive:transfer`、`archive:return`、`archive:withdraw`、`archive:remind` |
| 履约 | `performance:start`、`performance:read`、`performance:handle`、`performance:plan:edit`、`performance:complete`、`performance:record:reverse`、`performance:finish`、`performance:remind` |
| 内容库 | `template:read/manage/publish`、`clause:read/manage`、`sample:read/manage` |
| 管理 | `admin:member:*`、`admin:org:*`、`admin:role:*`、`admin:counterparty:*`、`admin:type:*`、`admin:form:*`、`admin:workflow:*`、`admin:todo:*`、`admin:contract:operate`、`admin:reference:read` |
| 审计/集成 | `audit:read`、`audit:export`、`admin:integration:manage` |
| Agent | `agent:use` |

### 8.4 数据范围

| 范围 | 语义 | SQL 谓词（示意） |
| --- | --- | --- |
| `ALL` | 全部（仅少数管理员/审计） | `1=1` |
| `ORG_TREE` | 当前组织及子组织 | `c.org_id IN (:orgTreeIds)`；`:orgTreeIds` = `currentOrgId` 及其后代（由 `sys_org.path` 前缀解析） |
| `ORG` | 仅当前组织 | `c.org_id = :currentOrgId` |
| `SELF` | 本人创建/经办 | `(c.created_by=:uid OR c.handler_id=:uid)` |
| `PARTICIPANT` | 参与人 | `EXISTS (SELECT 1 FROM biz_contract_participant p WHERE p.contract_id=c.id AND p.user_id=:uid AND p.active)` |
| `SHARE` | 外部分享 | 仅外部会话；按 `share.contract_id` |
| `NONE` | 拒绝 | `1=0` |

**`:orgIds`、`:currentOrgId`、`:orgTreeIds` 的唯一来源**：

- `:orgIds` = `SELECT org_id FROM sys_member_org WHERE member_id=:uid AND status='ACTIVE'`；用于 ACL `ORG` 主体匹配与“我的合同”可见范围。
- `:currentOrgId` = 请求头 `X-Org-Id`，必须 ∈ `:orgIds`；缺省取 `is_primary=true` 的 `org_id`；用于 `ORG` 数据范围与起草归属。
- `:orgTreeIds` = 以 `:currentOrgId` 为根的 `sys_org.path` 前缀集合；用于 `ORG_TREE`。
- 三者均由 `MemberOrgService` 解析并缓存（TTL 60s，`org_version` 变更立即失效）；SQL 中不得出现前端传入的组织列表。`:orgIds` 为空时按 `NONE` 处理（不返回任何合同），不得生成 `IN ()` 非法 SQL。

**合同列表统一谓词**（ACL 投影，避免每次拼多表）：

```sql
SELECT c.*
FROM biz_contract c
WHERE c.deleted_at IS NULL
  AND (
    EXISTS (
      SELECT 1 FROM biz_contract_acl a
      WHERE a.contract_id = c.id
        AND a.permission IN ('READ','WRITE','MANAGE')
        AND (
          (a.subject_type='USER' AND a.subject_id = #{uid})
          OR (a.subject_type='ORG'  AND a.subject_id IN (#{orgIds}))
          OR (a.subject_type='ROLE' AND a.subject_id IN (#{roleIds}))
        )
    )
  )
  AND (#{status} IS NULL OR c.status = #{status})
  AND (#{keyword} IS NULL OR c.name LIKE '%'||#{keyword}||'%' OR c.contract_no LIKE '%'||#{keyword}||'%')
ORDER BY c.updated_at DESC, c.id DESC
LIMIT #{size} OFFSET #{offset};
```

- ACL 由 `AclProjectionService` 在创建、参与人变更、组织变更、分享、管理员授权时更新；事件最终一致，关键操作同步更新。
- 列表与详情使用同一谓词，避免“列表可见、详情 403”或反向漏洞。
- 管理员默认不具备业务合同内容访问权（A-07）；`ALL` 仅授予审计/合规角色，且查看写审计。

### 8.5 流程节点权限

| 判定 | 规则 |
| --- | --- |
| 可办理 | `task.assignee_id = currentUser` 且 `task.status=PENDING` 且 `node.status=ACTIVE` 且 `instance.status=RUNNING` |
| 会签 | 每个处理人只能办理自己的任务；不能代他人通过 |
| 或签 | 任一处理人通过后节点完成；其他人任务 CANCELLED |
| 前加签 | 当前节点 `WAITING` 且任务 `BLOCKED` 时，原处理人不可办理，返回 `ERR-4094`“等待前加签完成”；任务不进入待办可办列表 |
| 转交 | 原任务 `TRANSFERRED`；新处理人获得任务；原处理人不再可办理 |
| 退回 | 仅当前节点处理人/有 `*:return` 权限；目标节点必须在运行时允许集合 |
| 管理员代办 | `admin:contract:operate` + 原因 + 二次确认；只用于滞留/故障；写安全审计；不改变节点处理人记录 |
| 离职/停用 | 任务保持 PENDING，但办理时校验成员状态失败 `ERR-4222`；管理员必须转交 |

**运行时允许退回节点计算**：

```text
allowed = []
for each node N in definition.nodes:
  if N.seq_no < current.seq_no
     and N.type == USER_TASK
     and pathExists(N, current)
     and N.isReturnable == true:
     allowed.add(N.key)
if policy.returnMode == PREV_ONLY: allowed = [prevUserTask]
if policy.returnMode == SELECTABLE: allowed = allowed ∩ policy.returnTargets
if policy.returnMode == FIXED: allowed = [policy.returnTargets[0]]
if policy.returnMode == DISABLED: allowed = []
```

**退回后的重提交（resubmitMode）**：

| 模式 | 目标节点完成后 | 处理人 | 失败处理 |
| --- | --- | --- | --- |
| `ORIGINAL_NODE` | 重新激活被退回的原节点（新 `visit_no`） | 原节点处理人快照 | 原处理人无效→保留待办并告警，管理员转交 |
| `RETURNER` | 重新激活被退回的原节点（新 `visit_no`） | 发起退回的人 | 退回人离职/停用→回退到 `ORIGINAL_NODE` 并告警 |

> 退回只允许在同一阶段实例内、当前节点之前、可达且标记可退回的节点；跨阶段退回需产品显式授权（默认不支持）。`FIXED` 必须且只能配置一个目标；`SELECTABLE` 必须至少一个目标；发布校验强制。

### 8.6 字段权限

| 来源 | 取值 | 优先级 |
| --- | --- | --- |
| 节点字段策略 `wf_node_field_policy` | HIDDEN / READ_ONLY / EDITABLE | 最高 |
| 表单字段 `cfg_form_field.readonly` | true/false | 次之 |
| 模板字段配置 | 可编辑/只读 | 次之 |
| 角色字段权限（可选） | 按数据项/字段 | 最低 |

**规则**：

- `HIDDEN` 字段不下发到前端（响应中移除），写请求包含该字段返回 `ERR-4031`。
- `READ_ONLY` 字段返回值 + `readonly=true`；写请求拒绝。
- `EDITABLE` 字段才接受写入；服务端按 schema 做类型/必填/长度/选项校验。
- 表单快照保存字段权限版本；在途实例按快照，不因表单配置变更而改变。
- 外部分享的字段范围独立：只读分享全部只读；可编辑分享按 `share.editable_fields`（默认合同表单中非敏感字段）。

### 8.7 角色权限矩阵

> ✓=默认具备；△=按授权/节点/数据范围；○=仅本人参与；—=默认不具备。实际以角色配置为准，矩阵是**建议默认**（未确认）。

| 能力 | 起草人 | 评审人 | 定稿人 | 审批人 | 签署负责人 | 用印管理员 | 归档处理人 | 履约负责人 | 内容管理员 | 系统管理员 | 审计员 | 外部评审人 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 合同创建 | ✓ | — | — | — | — | — | — | — | — | △ | — | — |
| 合同查看 | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | — | △ | △ | 分享范围 |
| 合同编辑 | ✓ | △ | — | — | — | — | — | — | — | — | — | 可编辑分享 |
| 发起评审 | ✓ | — | — | — | — | — | — | — | — | — | — | — |
| 提交意见 | — | ✓ | — | — | — | — | — | — | — | — | — | ✓（可编辑） |
| 定稿 | — | — | ✓ | — | — | — | — | — | — | — | — | — |
| 完成评审 | — | — | ✓ | — | — | — | — | — | — | — | — | — |
| 发起审批 | ✓ | — | — | — | — | — | — | — | — | — | — | — |
| 审批办理 | — | — | — | ✓ | — | — | — | — | — | — | — | — |
| 转交/加签/退回 | — | — | — | △ | — | — | △ | — | — | — | — | — |
| 发起签署 | ✓ | — | — | — | — | — | — | — | — | — | — | — |
| 签署办理 | — | — | — | — | ✓ | ✓ | — | — | — | — | — | — |
| 发起归档 | ✓ | — | — | — | — | — | — | — | — | — | — | — |
| 归档办理 | — | — | — | — | — | — | ✓ | — | — | — | — | — |
| 发起履约 | ✓ | — | — | — | — | — | — | — | — | — | — | — |
| 履约登记 | — | — | — | — | — | — | — | ✓ | — | — | — | — |
| 结束履约 | ✓ | — | — | — | — | — | — | — | — | — | — | — |
| 模板/条款/范本 | — | — | — | — | — | — | — | — | ✓ | △ | — | — |
| 基础数据 | — | — | — | — | — | — | — | — | — | ✓ | — | — |
| 流程配置 | — | — | — | — | — | — | — | — | — | ✓ | — | — |
| 审计查询 | — | — | — | — | — | — | — | — | — | △ | ✓ | — |

### 8.8 操作级权限（关键动作）

| 动作 | 必需权限 | 额外条件 | 审计 |
| --- | --- | --- | --- |
| 合同作废 | `contract:cancel` | 状态在允许删除节点；无活动实例；原因 | 是 |
| 合同逻辑删除 | `contract:delete` | 状态在 `allowedDeleteStates`；无活动实例；原因 | 是 |
| 评审邀请/移除 | `review:manage` | 合同评审中；移除原因；不能移除最后一名未完成人（除非有替补） | 是 |
| 评审催办 | `review:remind` | 仅未完成人；频率限制 | 是 |
| 审批拒绝 | `approval:handle` | 当前任务；原因 | 是 |
| 审批退回 | `approval:return` | 当前节点；目标允许；原因 | 是 |
| 审批撤回 | `approval:withdraw` | 发起人/经办人；策略允许；原因 | 是 |
| 审批转交/加签 | `approval:transfer/add-sign` | 目标有效；说明；节点 ACTIVE | 是 |
| 签署拒绝/撤回 | `sign:handle/withdraw` | 当前任务/申请人；原因；撤回限制 | 是 |
| 签署退回 | `sign:return` | 当前节点；目标允许；原因 | 是 |
| 归档加签/转交/退回 | `archive:add-sign/transfer/return` | 当前节点；参与人有效；说明/原因 | 是 |
| 归档撤回 | `archive:withdraw` | 规则允许；原因 | 是 |
| 履约冲正 | `performance:record:reverse` | 原记录有效；原因；不删除原记录 | 是 |
| 外部分享创建/撤销 | `review:share` | 管理员开关；合同评审中；原因（撤销） | 是 |
| 审计导出 | `audit:export` | 二次确认；范围；水印/脱敏 | 是 |
| 管理员代办 | `admin:contract:operate` | 滞留/故障；原因；二次确认 | 是（安全审计） |

### 8.9 外部分享权限

| 能力 | READ_ONLY | EDIT |
| --- | --- | --- |
| 查看合同正文/表单 | ✓ | ✓ |
| 查看外部留言 | ✓ | ✓ |
| 查看内部留言/内部附件/内部流程 | — | — |
| 下载合同文件 | 按分享配置（默认允许预览，不允许下载） | 按分享配置 |
| 修改正文/表单 | — | ✓（字段范围内） |
| 提交/更新本人意见 | —（或仅查看，按配置） | ✓ |
| 发表外部留言 | — | ✓ |
| 上传附件 | — | ✓（白名单/大小限制） |
| 访问任务中心/我的合同/管理后台 | — | — |
| 查看其他合同 | — | — |

> “只读分享是否可提交意见”需求原文为“只读分享仅可查看，不可编辑正文/表单、不可提交意见（或仅可查看意见，按配置）”；本文默认**不可提交意见**，如需“只读但可提交意见”需配置 `allow_opinion_on_readonly=true`（待 Q5 确认）。

### 8.10 审计事件清单

| 事件码 | 触发 | 对象 | 必记字段 | 保留 |
| --- | --- | --- | --- | --- |
| `contract.create` | 创建合同 | 合同 | 编号、类型、组织、来源、操作人 | ≥10 年 |
| `contract.update` | 保存草稿/表单 | 合同 | 变更字段、前后值、版本 | ≥10 年 |
| `contract.cancel` | 作废 | 合同 | 原因、状态 | ≥10 年 |
| `contract.delete` | 删除 | 合同 | 原因、引用检查结果 | ≥10 年 |
| `contract.download` | 下载文件 | 合同/文件 | 文件、版本、IP | ≥10 年 |
| `contract.compare` | 比对 | 合同 | 比对源、结果摘要 | ≥3 年 |
| `change.create/update/submit/cancel/effective` | 变更 | 变更单/合同 | 类型、方式、补丁摘要、生效版本 | ≥10 年 |
| `change.version.create` | 创建变更版本 | 变更单/版本 | 版本号、来源版本、文件数量与哈希 | ≥10 年 |
| `review.start` | 发起评审 | 轮次 | 评审人、规则版本、说明 | ≥10 年 |
| `review.opinion.submit/update` | 意见 | 轮次/意见 | 结论、内容摘要、附件 | ≥10 年 |
| `review.finalize` | 定稿 | 轮次 | 定稿人、时间、未完成人 | ≥10 年 |
| `review.next_round` | 新轮次 | 轮次 | 轮次号、文件来源、评审人 | ≥10 年 |
| `review.complete` | 完成评审 | 轮次/合同 | 说明、状态 | ≥10 年 |
| `review.participant.add/remove` | 增删评审人 | 轮次 | 目标人、原因、操作人 | ≥10 年 |
| `review.remind` | 催办 | 轮次 | 对象、次数 | ≥3 年 |
| `review.share.create/revoke/access` | 外部分享 | 分享 | 权限、有效期、IP、结果 | ≥3 年 |
| `review.comment.create/delete` | 留言 | 留言 | 可见性、@对象 | ≥3 年 |
| `approval.start` | 发起审批 | 实例 | 流程/版本、匹配快照 | ≥10 年 |
| `approval.approve/reject` | 审批决策 | 实例/任务 | 意见、附件、结果 | ≥10 年 |
| `approval.return/withdraw/transfer/add_sign/cc` | 流转 | 实例/任务 | 目标、原因、说明 | ≥10 年 |
| `approval.form.update` | 审批改表单 | 实例 | 前后值、节点 | ≥10 年 |
| `approval.comment` | 审批留言 | 实例 | 可见性、附件 | ≥3 年 |
| `sign.comment` | 签署评论 | 实例 | 内容摘要、附件 | ≥3 年 |
| `sign.start` | 发起签署 | 实例 | 方式、签署方 | ≥10 年 |
| `sign.seal.confirm` | 用印确认 | 实例 | 印章、用印人、时间 | ≥10 年 |
| `sign.esign.submit` | 电子签提交 | 订单 | 厂商、幂等键、请求摘要 | ≥10 年 |
| `sign.esign.callback` | 回调 | 订单/实例 | 事件 ID、验签、结果 | ≥10 年 |
| `sign.reject/withdraw/return` | 签署回退 | 实例 | 原因、目标节点 | ≥10 年 |
| `sign.reissue` | 重新发起签署 | 实例 | 旧实例、新实例、原因/操作人 | ≥10 年 |
| `archive.start/complete/withdraw` | 归档 | 实例 | 文件、节点、原因 | ≥10 年 |
| `archive.add_sign/cc/transfer/return` | 归档流转 | 实例 | 目标、模式、原因 | ≥10 年 |
| `performance.start/record/complete/finish` | 履约 | case/计划/记录 | 金额、比例、理由、结束说明 | ≥10 年 |
| `performance.record.reverse` | 冲正 | 记录 | 原因、原值 | ≥10 年 |
| `agent.extraction.apply` | Agent 提取应用 | 合同/表单 | 建议 ID、字段、来源、原值 | ≥10 年 |
| `smart_review.suggest/apply` | 智能审查 | 轮次/合同 | 建议 ID、条款、结果 | ≥3 年 |
| `template.create/update/publish/disable/auth` | 模板 | 模板 | 版本、授权、字段绑定 | ≥3 年 |
| `clause.create/update/copy/import/export` | 条款 | 条款 | 版本、使用、导入结果 | ≥3 年 |
| `sample.create/update/delete/to_template` | 范本 | 范本 | 文件、分类、结果 | ≥3 年 |
| `admin.member.*` / `admin.org.*` / `admin.role.*` | 成员/组织/角色 | 对应对象 | 前后值、影响 | ≥3 年 |
| `admin.counterparty.*` | 相对方/风险 | 相对方 | 来源、结果、时间 | ≥3 年 |
| `admin.type.*` | 合同/履约类型 | 类型 | 前后值、引用 | ≥3 年 |
| `admin.form.*` / `admin.field.*` | 表单/字段 | 表单/字段 | 版本、锁定 | ≥3 年 |
| `admin.workflow.*` | 流程/规则 | 定义 | 版本、发布、回滚 | ≥10 年 |
| `audit.export` | 审计导出 | 审计 | 范围、操作人、水印 | ≥10 年 |
| `security.*` | 越权/验签失败/验证码锁定/枚举 | 安全 | IP、UA、对象、结果 | ≥3 年 |

### 8.11 审计保留、查询与导出

| 项 | 设计 |
| --- | --- |
| 默认保留 | 合同/签署/归档/审批/流程审计 ≥10 年；一般配置 ≥3 年；登录 1 年（建议，Q8 待确认） |
| 分区 | `sys_audit_log` 按月分区；到期分区转冷存储，不直接删除 |
| 查询 | 时间范围必填（默认近 30 天）；支持对象、操作人、动作、结果、traceId；分页 |
| 导出 | 需 `audit:export` + 二次确认；CSV/XLSX；脱敏；水印含操作人/时间；导出动作审计 |
| 不可变 | 应用账号无 UPDATE/DELETE；DB 权限最小化；WORM/对象锁可选 |
| 法律保留 | 支持 `legal_hold` 标记，保留期内禁止清理（表 `sys_audit_hold` 可选） |
| 隐私 | 手机号/邮箱脱敏；不记录密码、令牌、完整身份证、银行卡 |

### 8.12 安全控制清单

| 类别 | 控制 |
| --- | --- |
| 认证 | 密码策略、失败锁定、会话超时、刷新令牌轮换、登出失效 |
| 授权 | 服务端五层校验；水平/垂直越权测试；默认拒绝；管理员代办审计 |
| CSRF | 内部使用 Bearer Token（非 Cookie）降低 CSRF；如用 Cookie 则 SameSite+CSRF Token |
| XSS | 输出编码；富文本白名单；CSP；外部页面独立 |
| SQL 注入 | 参数化查询；MyBatis `#{}`；禁止拼接 |
| SSRF | 电子签/预览/数据源只允许白名单域名；禁止用户可控 URL 直连 |
| 文件 | 白名单、大小、哈希、病毒扫描、私有桶、短签名 URL、`Content-Disposition` |
| 分享 | 高熵 token、验证码哈希、失败锁定、限流、撤销、内外隔离 |
| 传输/存储 | TLS 1.2+；数据库/对象存储加密；密钥托管在密钥管理服务 |
| 日志 | 不记录敏感值；traceId；安全事件单独告警 |
| 依赖 | SCA 扫描；镜像扫描；最小基础镜像 |
| 渗透 | 上线前越权/分享/文件/回调专项测试 |

### 8.13 权限变更与在途影响

- 角色/组织/分享变更后，下一次请求按新权限校验（BR-G-06）。
- 已生成待办不自动完成；若处理人失去权限，任务保持 PENDING，管理员需转交或重新指派。
- 组织调整不自动改写历史合同 `org_id`；ACL 中 ORG 主体按当前组织树解析。
- 外部分享撤销后，已有会话立即失效（缓存删除 + DB 状态校验）。
- 配置发布不改变已启动实例的节点/字段权限快照。

---

## 9. D9 动态表单、字段池与模板

### 9.1 数据项

数据项是字段、表单、流程规则依附的业务对象。MVP 预置：

| 数据项 | 编码 | 用途 | 关联表 |
| --- | --- | --- | --- |
| 合同 | `CONTRACT` | 合同表单、评审/审批/签署/归档规则 | `biz_contract` |
| 变更单 | `CHANGE_ORDER` | 变更表单/流程 | `biz_change_order` |
| 履约计划 | `PERFORMANCE_PLAN` | 计划表单 | `biz_performance_plan` |
| 履约完成 | `PERFORMANCE_RECORD` | 完成表单 | `biz_performance_record` |
| 评审 | `REVIEW` | 评审规则条件 | `biz_review_round` |
| 审批 | `APPROVAL` | 审批规则条件 | `biz_approval_instance` |
| 签署 | `SIGN` | 签署规则条件 | `biz_sign_instance` |
| 归档 | `ARCHIVE` | 归档规则条件 | `biz_archive_instance` |
| 相对方 | `COUNTERPARTY` | 相对方表单 | `cfg_counterparty` |

- 数据项由平台预置，管理员不可删除；可维护名称/描述。
- 字段通过 `cfg_field_data_item` 关联多个数据项；表单只能选当前数据项关联的字段。
- 流程规则的 `data_item_id` 决定适用对象；条件字段必须属于该数据项。

### 9.2 字段类型注册表

| 类型码 | 中文 | 存储 | 主要校验 | 前端组件 | 可检索 |
| --- | --- | --- | --- | --- | --- |
| `TEXT` | 单行文本 | `value_text` | 长度、正则、必填 | Input | 是（trgm） |
| `TEXTAREA` | 多行文本 | `value_text` | 长度、必填 | TextArea | 可全文 |
| `SELECT` | 单选 | `value_text` | 选项存在、必填 | Select | 是 |
| `MULTI_SELECT` | 多选 | `value_json`（数组） | 选项存在、数量 | MultiSelect | 是（GIN 可选） |
| `DATE` | 日期 | `value_date` | 格式、范围、必填 | DatePicker | 是 |
| `NUMBER` | 数字 | `value_num` | 精度、范围、格式 | InputNumber | 是 |
| `MONEY` | 金额 | `value_num` | 2 位小数、≥0、上限 | MoneyInput | 是 |
| `FILE` | 文件 | `value_json`（文件 ID 数组） | 数量、类型、大小、扫描 | Upload | 否 |
| `TABLE` | 表格 | `value_json`（行数组） | 列定义、行数、单元格校验 | EditableTable | 否 |
| `DEPT` | 部门选择 | `value_text`（orgId） | 组织存在、启用 | OrgPicker | 是 |
| `MEMBER` | 人员选择 | `value_text`（memberId） | 成员在职、范围 | MemberPicker | 是 |
| `PASSWORD` | 密码 | `data_json.enc`（AES-GCM） | 复杂度、不返回明文 | PasswordInput | 否 |
| `I18N_TEXT` | 单行文本国际化 | `value_json`（locale→text） | 每语言长度 | I18nInput | 按语言 |
| `I18N_TEXTAREA` | 多行文本国际化 | `value_json` | 每语言长度 | I18nTextArea | 按语言 |
| `GROUP` | 组字段 | `value_json`（对象） | 子字段 schema | GroupField | 否 |
| `COUNTERPARTY_INTERNAL` | 内部相对方 | `value_text`（id） | 类型=INTERNAL、启用 | CounterpartyPicker | 是 |
| `COUNTERPARTY_EXTERNAL` | 外部相对方 | `value_text`（id） | 类型=EXTERNAL、启用 | CounterpartyPicker | 是 |
| `MEMBER_RANGE` | 人员范围选择 | `value_json`（部门/人员/角色） | 范围合法 | MemberRangePicker | 否 |
| `ENHANCED_FILE` | 增强文件 | `value_json`（文件+元数据） | 数量、类型、大小、扫描、OCR 可选 | EnhancedUpload | 否 |

**通用字段属性**：`required`、`readonly`、`defaultValue`、`placeholder`、`helpText`、`maxLength`、`regex`、`min/max`、`options`、`visibilityRule`、`width`、`encrypted`。

### 9.3 数字/金额格式与舍入

| 属性 | 取值 | 说明 |
| --- | --- | --- |
| `format` | `NUMBER` / `PERCENT` / `PERMILLE` | 百分比：存储 0.1300 显示 13.00%；千分比：存储 0.0130 显示 13.00‰ |
| `rounding` | `HALF_UP` / `UP` / `DOWN` | 默认 `HALF_UP`；`UP` 远离零；`DOWN` 向零 |
| `scale` | 0 / 1 / 2 | 整数/一位/两位小数 |
| `min` / `max` | 十进制 | 超出拦截 |
| `unit` | 字符串 | 金额单位（元/万元），仅展示，不改变存储 |
| `amountUpperCase` | boolean | 金额大写展示 |
| `showJiaoFen` | boolean | 角分展示 |

**校验矩阵**：

| 组合 | 允许 | 说明 |
| --- | --- | --- |
| `format=NUMBER`, `scale=0/1/2` | 是 | 普通数字 |
| `format=PERCENT`, `scale=2` | 是 | 0–1 存储，展示 0–100% |
| `format=PERMILLE`, `scale=2` | 是 | 0–1 存储，展示 0–1000‰ |
| `scale=0` + `showJiaoFen=true` | 否 | 整数无角分 |
| `amountUpperCase=true` + 非 `MONEY` | 否 | 仅金额 |
| `MONEY` + `scale≠2` | 否 | 金额固定 2 位 |

**计算**：服务端使用 `BigDecimal`，`setScale(scale, roundingMode)`；禁止 `double`；金额入库前统一 2 位；比例/税率保留 4 位。履约 `declaredRatio`/`computedRatio` 以 4 位小数比较 `compareTo(ONE) < 0`，不得先按展示精度四舍五入再判断，避免 `0.9999` 显示为 `100%` 被误判为全部完成。

### 9.4 字段编码、ID 与类型锁定

| 规则 | 设计 |
| --- | --- |
| `field_id` | 创建时生成雪花 ID；全局唯一；不可修改；接口字符串 |
| `field_code` | 用户可填；空则生成 `F` + 8 位 Base32；正则 `^[A-Z][A-Z0-9_]{1,63}$`；全局唯一；保存后不可改 |
| `field_type` | 创建后不可改；确需改类型只能新建字段并迁移（需数据迁移工具，MVP 不提供） |
| 字段名称 | 可改；历史表单快照保留旧名称 |
| 选项 | 可增删；已被引用的选项停用而非删除；历史数据保留原值 |
| 关联数据项 | 可增删；删除前检查表单/流程引用 |
| 删除 | 被表单/模板/流程/合同数据引用时禁止；只能停用 |
| 密码字段 | `encrypted=true`；`data_json` 存 AES-GCM 密文；不进入投影表；导出脱敏 |

**自动生成示例**：

```json
{
  "fieldId": "1800000000000501",
  "fieldCode": "F7K2M9Q4",
  "name": "合同金额",
  "fieldType": "MONEY",
  "format": { "format": "NUMBER", "scale": 2, "rounding": "HALF_UP", "unit": "元" },
  "dataItemIds": ["CONTRACT", "CHANGE_ORDER"],
  "status": "ENABLED"
}
```

### 9.5 表单模型

```mermaid
flowchart TB
  DI[数据项] --> F[表单 cfg_form]
  F --> G1[分组 1]
  F --> G2[分组 2]
  G1 --> FF1[表单字段 A]
  G1 --> FF2[表单字段 B]
  G2 --> FF3[表单字段 C]
  FIELD[字段池 cfg_field] --> FF1
  FIELD --> FF2
  FIELD --> FF3
  F --> V[表单版本 schema_json]
```

| 对象 | 规则 |
| --- | --- |
| 表单 | 名称、编码、数据项、状态（DRAFT/PUBLISHED/DISABLED）、版本 |
| 分组 | 名称、排序、是否可重复、组类型（普通/折叠/表格） |
| 表单字段 | 引用字段池；必填/只读/默认值/排序/宽度/可见性规则；同一表单字段不重复 |
| 布局 | `layout_json` 保存分组顺序与字段顺序；拖拽保存后以最后一次为准 |
| 发布 | 生成 `cfg_form_version.schema_json` 快照；已发布不可原地改；新版本 |
| 停用 | 新业务不可用；历史数据仍按旧快照渲染 |
| 删除 | 被合同/模板/流程引用时禁止；仅停用 |

**表单 schema 快照**（发布时生成）：

```json
{
  "formId": "1800000000000600",
  "version": 3,
  "dataItem": "CONTRACT",
  "groups": [
    {
      "key": "base",
      "name": "基本信息",
      "sort": 1,
      "repeatable": false,
      "fields": [
        {
          "fieldId": "1800000000000501",
          "code": "contract_amount",
          "type": "MONEY",
          "required": true,
          "readonly": false,
          "format": { "scale": 2, "rounding": "HALF_UP" },
          "visibility": null
        }
      ]
    }
  ]
}
```

### 9.6 表单数据存储与校验

| 项 | 设计 |
| --- | --- |
| 主存储 | `biz_contract_form_data.data_json`，key 为 `fieldId` 字符串；值为标量/数组/对象 |
| 投影 | 需筛选/排序的字段写入 `biz_contract_field_value`（text/num/date/json） |
| 版本 | `form_id + form_version` 固定；在途实例读快照，不读最新 schema |
| 校验顺序 | 权限（hidden/readonly）→ 类型 → 必填 → 长度/范围/选项 → 业务规则（金额/比例/日期） |
| 未知字段 | 拒绝 `ERR-4001`，列出字段 |
| 部分保存 | 草稿允许部分字段；提交阶段按 schema 校验必填 |
| 密码 | 加密存储；接口只返回 `hasValue=true`；修改需重新输入 |
| 国际化 | `value_json={"zh-CN":"...","en-US":"..."}`；按 locale 返回 + 全量（有权限时） |
| 文件 | 存文件 ID；返回时附文件名/大小/预览状态；不返回存储键 |
| 表格/组 | 存 JSON；服务端按子 schema 递归校验；限制行数/深度（默认 200 行/5 层） |

**校验错误示例**：

```json
{
  "code": "ERR-4001",
  "message": "表单校验失败",
  "details": [
    { "fieldId": "1800000000000503", "code": "contract_amount", "reason": "金额必须为 2 位小数且不小于 0" },
    { "fieldId": "1800000000000504", "code": "end_date", "reason": "结束日期不得早于开始日期" }
  ],
  "traceId": "b7f3c2..."
}
```

### 9.7 模板正文模型与字段回显

| 项 | 设计 |
| --- | --- |
| 正文方式 | `DOCX`（上传 Word，占位符）；`HTML`（富文本，字段节点）；`PDF` 仅静态（不支持插入字段，DS-15） |
| DOCX 占位符 | `{{f:<fieldId>}}`；相对方子字段 `{{f:<fieldId>.name}}`；金额占位符 `{{a:<fieldId>...}}`，格式指令见下方代码块 |
| HTML 节点 | `<span data-field-id="<id>" data-format="money" data-upper="true"></span>` |
| 同字段多处 | 所有绑定共享同一 `fieldId`，渲染时取同一值；不按文本匹配 |
| 实时回显 | 表单值变更 → 前端本地渲染 + 防抖调用 `POST /templates/{id}/preview`（或 WebSocket，MVP 用防抖 HTTP） |
| 缺失值 | 渲染为空白/占位提示；预览返回 `missingFields`；不写入 `"null"` |
| 金额格式 | 大写、单位、角分；服务端格式化，前端只展示 |
| 相对方子字段 | 选择相对方后按 `name/creditCode/address` 等子字段取值；不存在则空 |
| 预览 | 返回 PDF/HTML + 缺失字段 + 渲染警告；失败可保存草稿但不发布 |
| 条款 | 插入条款当前版本内容；记录使用；后续条款版本不自动回写 |

**金额占位符语法**（`|` 为指令分隔符）：

```text
{{a:<fieldId>|upper|unit|jiao}}
```

- `upper`：人民币大写；`unit`：附带单位；`jiao`：角分展示；可按需组合。
- 渲染时按字段值与指令格式化；未知指令视为配置错误，发布校验拦截。

**字段绑定示例**：

```json
{
  "templateVersionId": "1800000000000700",
  "fieldId": "1800000000000501",
  "anchorKey": "contract_amount_1",
  "anchorJson": { "type": "DOCX_BOOKMARK", "bookmark": "contract_amount" },
  "copyIndex": 1,
  "amountUpper": true,
  "amountUnit": "元",
  "amountJiaoFen": true,
  "counterpartySubfield": null,
  "displayFormat": "MONEY"
}
```

**渲染流程**：

```text
1. 读取模板版本 + 绑定 + 表单值快照
2. 校验字段属于模板合同类型的数据项（INV-16）
3. 按 fieldId 聚合值；同字段多绑定复用
4. 格式化：金额/日期/选项/相对方子字段/国际化
5. 替换 DOCX 占位符或 HTML 节点
6. 生成预览文件（PDF/HTML），返回缺失字段与警告
7. 发布/生成合同文件时写入新文件对象，旧版本保留
```

### 9.8 字段联动

| 场景 | 设计 |
| --- | --- |
| 同一字段多处 | 绑定同一 `field_id`；一处填写，其他位置渲染同值；不依赖文本 |
| 就地创建字段 | 模板编辑器内创建字段（名称/类型/格式）→ 写 `cfg_field` + `cfg_field_data_item` → 立即绑定；需 `template:manage`；失败保留模板草稿；字段可在字段池检索 |
| 相对方子字段 | 绑定 `field_id + counterparty_subfield`；选择相对方后取值；相对方变更触发重渲染 |
| 金额格式 | 字段级格式 + 绑定级覆盖（大写/单位/角分）；冲突时绑定级优先，保存前校验 |
| 日期格式 | 字段 `format_json.datePattern`；正文按模板格式渲染 |
| 选项 | 存选项值，渲染选项标签；选项停用后历史值仍显示原标签（快照） |
| 联动规则 | `visibilityRule` 仅控制显示/必填，不自动改值；计算字段（如税额）由服务端计算，不允许前端写入 |
| 字段删除 | 被模板绑定/表单/流程引用时阻止；返回引用位置 |

### 9.9 金额格式化

| 格式 | 示例 | 规则 |
| --- | --- | --- |
| 普通 | `1234.56` | 2 位小数，千分位可配置 |
| 大写 | `壹仟贰佰叁拾肆元伍角陆分` | 人民币大写；0 元显示“零元整” |
| 单位 | `1234.56 万元` | 仅展示单位，不换算存储 |
| 角分 | `1234.56` / `1234.5` / `1234` | 按配置显示；计算仍 2 位 |
| 空值 | 空白 | 不显示 `0.00`，除非字段默认值为 0 |

### 9.10 附件模板

| 项 | 设计 |
| --- | --- |
| 定义 | 模板可关联一个或多个“附件模板”（本身也是模板，`file_role=ATTACHMENT_TEMPLATE`） |
| 选用 | 起草选用主模板时，按 `cfg_template_attachment` 自动带入附件模板列表 |
| 填写 | 附件模板含字段绑定时，用户在附件填写页填值；保存生成新文件版本 |
| 列表 | 附件列表显示名称、来源、大小、填写状态；支持编辑/预览/下载/删除 |
| 必填 | `cfg_template_attachment.required=true` 时，提交前必须完成填写 |
| 版本 | 附件模板发布新版本不自动改变已创建合同；合同引用当时的模板版本 |
| 禁用 | 附件模板禁用后，已创建合同仍可打开；新起草不可选用；发布时提示重新选择 |

### 9.11 模板授权、发布与历史

| 项 | 设计 |
| --- | --- |
| 授权主体 | USER / ROLE / ORG；`include_children` 控制组织是否含子组织（默认 true）；`ORG` 匹配使用**起草时所选 `orgId`**（∈ 用户有效组织），不使用成员主组织硬编码 |
| 起草可选 | 模板 `PUBLISHED` + 授权命中（USER/ROLE 并按所选 `orgId` 匹配 ORG）+ 合同类型匹配 + `draft_eligible=true` |
| 发布校验 | 名称分类内唯一；主文件或正文存在；字段绑定至少一个（如选择模板起草）；附件模板有效；授权主体存在 |
| 版本 | 每次保存正文/绑定/授权产生新版本或新草稿版本；发布版本不可变 |
| 历史 | 记录版本、发布人、时间、变更摘要；可查看/对比/回滚（回滚生成新版本） |
| 禁用 | 新起草不可选；已创建合同不受影响；历史可查 |
| 批量下载 | 选中/全部；异步打包；权限校验；审计 |
| ZIP 导入 | 逐文件解析；失败逐条原因；重名按“分类+名称”提示；不整体静默成功 |

### 9.12 条款绑定

| 项 | 设计 |
| --- | --- |
| 条款内容 | 富文本/纯文本；可包含文字字段占位符 `{{fieldCode}}`；名称在分类内唯一 |
| 字段绑定 | `cfg_clause_version.field_bindings` 保存字段 ID/编码/默认值 |
| 插入模板 | 复制条款当前版本内容到模板正文；写 `cfg_clause_usage`；不保留动态链接 |
| 条款升级 | 已插入内容不自动更新；需用户重新插入 |
| 使用情况 | 查询被哪些模板/合同引用；删除前检查 |
| 版本 | 编辑产生新版本；历史可查；复制独立 |
| 导入导出 | 压缩包 + 列表文件；字段可选；逐条结果 |

### 9.13 版本与快照

| 对象 | 版本策略 | 快照 |
| --- | --- | --- |
| 字段 | 保存后 ID/类型锁定；名称/选项可改（选项停用不删除） | 表单版本引用字段定义快照 |
| 表单 | 发布生成 `schema_json`；新版本 | 合同创建时固化 `form_version` |
| 模板 | 每次发布生成版本；绑定随版本 | 合同创建时引用模板版本 |
| 流程 | 每次发布生成版本 | 实例启动写 `snapshot_json` |
| 条款 | 编辑生成版本 | 插入时记录条款版本 |
| 类型 | 修改即生效（谨慎）；关键字段变更需版本（建议） | 合同引用类型 ID + 名称快照 |

### 9.14 性能与缓存

- 表单 schema 按 `(formId, version)` 缓存（Caffeine 本地 + Redis 可选）；发布时失效。
- 模板绑定按 `(templateVersionId)` 缓存；发布/禁用失效。
- 字段元数据按 `fieldId` 缓存；修改失效。
- 列表查询避免逐行取表单：列表只取投影字段/摘要，详情按需加载。
- 大表格/组字段限制深度与行数；预览转换异步化，避免阻塞请求。

---

## 10. D10 流程配置引擎

### 10.1 模型分层

| 层 | 对象 | 说明 |
| --- | --- | --- |
| 主流程 | `wf_definition(stage_type=MAIN)` | 定义合同从起草到履约的阶段顺序、退回方式、允许删除状态、默认节点；启停在数据项上操作 |
| 阶段规则 | `wf_definition(stage_type=REVIEW/APPROVAL/SIGN/ARCHIVE)` | 定义该阶段的节点、连接、取人、会签/或签、无人处理、表单权限、退回/撤回策略、阶段特有配置 |
| 定义版本 | `wf_definition.version` | 发布后不可变；同 code 多版本；新实例取适用版本 |
| 运行时 | `wf_process_instance` / `wf_node_instance` / `wf_task` | 与业务阶段表通过 `biz_type+biz_id` 关联；实例持有快照 |
| 业务阶段 | `biz_review_round` / `biz_approval_instance` / `biz_sign_instance` / `biz_archive_instance` | 保存阶段语义数据（轮次、意见、签署方、归档文件） |

### 10.2 主流程模型

```json
{
  "schemaVersion": "1.0",
  "code": "MAIN_CONTRACT_DEFAULT",
  "name": "合同主流程",
  "stageType": "MAIN",
  "stages": [
    { "key": "DRAFT", "name": "起草及变更", "order": 1, "skippable": false },
    { "key": "REVIEW", "name": "评审", "order": 2, "skippable": true, "skipCondition": { "field": "reviewRequired", "op": "eq", "value": false } },
    { "key": "APPROVAL", "name": "审批", "order": 3, "skippable": false },
    { "key": "SIGN", "name": "签署", "order": 4, "skippable": false },
    { "key": "ARCHIVE", "name": "归档", "order": 5, "skippable": false },
    { "key": "PERFORMANCE", "name": "履约", "order": 6, "skippable": false }
  ],
  "batchNodes": [
    { "key": "BATCH_DRAFT", "name": "批量起草", "enabled": false },
    { "key": "BATCH_REVIEW", "name": "批量评审", "enabled": false },
    { "key": "BATCH_APPROVAL", "name": "批量审批", "enabled": false }
  ],
  "policies": {
    "allowSkipReview": false,
    "returnMode": "SELECTABLE",
    "allowedDeleteStates": ["DRAFT"],
    "defaultNodeEditable": true
  }
}
```

| 规则 | 判定 |
| --- | --- |
| 阶段顺序 | 按 `order` 升序；不得重复；必须包含 DRAFT/APPROVAL/SIGN/ARCHIVE/PERFORMANCE |
| 跳过评审 | `allowSkipReview=true` 时，`DRAFT` 可直接发起审批；否则必须先评审完成 |
| 默认节点 | 缺失时使用系统内置默认；修改后保存为新版本 |
| 启停 | 在数据项上操作；停用后新发起 `ERR-4220`；在途实例按快照 |
| 允许删除状态 | 只影响有删除权限的用户；存在活动实例时仍禁止删除 |
| 批量节点 | `enabled=false`；菜单/接口返回 `ERR-5090`；不生成批量实例 |
| 直接审批 | `allowSkipReview=false` 为出厂默认；开启后支持“起草→审批”，满足 FR-09 的起草入口；关闭时草稿页不显示审批按钮，服务端拒绝 `ERR-4220` |

> 变更单复用同一主流程的阶段顺序与阶段规则集，但 `data_item=CHANGE_ORDER`、`biz_type=变更单`；归档完成后的“生效”是变更单特有终态，不进入合同履约阶段。

### 10.3 阶段规则通用模型

每个阶段规则由以下部分组成：

| 部分 | 字段 | 说明 |
| --- | --- | --- |
| 适用性 | `data_item_id`、`biz_type_id`、`biz_type_scope`、`condition_json`、`priority`、`effective_from/to` | 匹配键；见 10.5 |
| 节点 | `nodes[]` | START/END/USER_TASK/EXCLUSIVE_GATEWAY/AD_HOC |
| 连接 | `edges[]` | from/to/condition/default |
| 取人 | `assignee` | 策略、来源、范围、回退 |
| 多人 | `multiMode` | ALL（会签）/ANY（或签） |
| 无人 | `emptyHandler` | STAY（停留+告警）/SKIP（跳过+记录）/BLOCK（阻止发起） |
| 表单 | `formPermission`、`defaultView`、`fieldPolicies` | 只读/可编辑/预览后编辑；默认编辑器/审批单 |
| 操作 | `allowOperations[]` | APPROVE/REJECT/RETURN/TRANSFER/ADD_SIGN/CC/WITHDRAW 等 |
| 退回 | `returnMode`、`returnTargets[]` | 禁止/上一节点/自选/指定 |
| 撤回 | `withdrawMode` | ALLOW/DENY/DENY_AFTER_FIRST |
| 自动 | `autoPass`、`skipCondition`、`dueHours` | 同人自动通过、条件跳过、超时 |
| 阶段特有 | `review`、`sign`、`archive` | 见 10.3.1–10.3.3 |

#### 10.3.1 评审规则

```json
{
  "review": {
    "finalizeMode": "ALL_SUBMITTED",
    "allowEditAfterFinalize": false,
    "noOpinionMode": true,
    "autoComplete": false,
    "initiatorJoin": false,
    "defaultReviewerDeletable": true,
    "workbenchQuickStart": false,
    "inviteScope": { "roles": [], "orgs": [], "includeChildren": true },
    "newRoundMode": "ORIGINAL_FLOW",
    "newRoundTargetNode": null,
    "attachmentFirst": "CHILD_FIRST",
    "childAutoFinalize": false,
    "allowOpinionOnReadonlyShare": false
  }
}
```

| 配置 | 取值 | 默认 | 影响 |
| --- | --- | --- | --- |
| `finalizeMode` | `ALL_SUBMITTED`/`ANYTIME` | `ALL_SUBMITTED` | 定稿守卫 |
| `allowEditAfterFinalize` | true/false | false | 定稿后正文/表单写 |
| `noOpinionMode` | true/false | true | 无意见快速提交 + 编辑锁 |
| `autoComplete` | true/false | false | 全员提交后自动完成评审（仍记录定稿？需产品确认；默认不自动） |
| `initiatorJoin` | true/false | false | 经办人是否为默认评审人 |
| `defaultReviewerDeletable` | true/false | true | 发起页能否删除预设 |
| `workbenchQuickStart` | true/false | false | 工作台是否显示快捷发起评审入口 |
| `inviteScope` | 角色/组织/人员范围 | 全组织 | 邀请/移除可选范围 |
| `newRoundMode` | `DISABLED`/`CURRENT_NODE`/`DIRECT_NODE`/`ORIGINAL_FLOW`/`USER_SELECT` | `ORIGINAL_FLOW` | 新轮次路径 |
| `attachmentFirst` | `NONE`/`CHILD_FIRST`/`AUTO_FINALIZE_CHILD` | `NONE` | 附件/子项定稿约束 |
| `childAutoFinalize` | true/false | false | 主项定稿自动定稿子项 |
| `allowOpinionOnReadonlyShare` | true/false | false | 只读分享能否提交意见（Q5） |

#### 10.3.2 审批规则

```json
{
  "approval": {
    "returnMode": "SELECTABLE",
    "returnTargets": ["dept_approve", "legal_review"],
    "resubmitMode": "ORIGINAL_NODE",
    "withdrawMode": "DENY_AFTER_FIRST",
    "rejectMode": "END_INSTANCE",
    "autoPass": { "sameAsInitiator": true, "adjacentSame": true },
    "allowFormEdit": true
  }
}
```

| 配置 | 取值 | 默认 | 影响 |
| --- | --- | --- | --- |
| `returnMode` | `DISABLED`/`PREV_ONLY`/`SELECTABLE`/`FIXED` | `SELECTABLE` | 退回目标；`FIXED` 取 `returnTargets[0]` |
| `returnTargets` | 节点 key 列表 | 空 | 自选/固定范围 |
| `resubmitMode` | `ORIGINAL_NODE`/`RETURNER` | `ORIGINAL_NODE` | 退回目标完成后重提交给原节点处理人，或给发起退回的人 |
| `withdrawMode` | `ALLOW`/`DENY`/`DENY_AFTER_FIRST` | `DENY_AFTER_FIRST` | 撤回 |
| `rejectMode` | `END_INSTANCE`/`RETURN_TO_PREV` | `END_INSTANCE` | 拒绝 |
| `autoPass.sameAsInitiator` | true/false | true | 发起人=审批人自动通过 |
| `autoPass.adjacentSame` | true/false | true | 相邻审批人相同自动通过 |
| `allowFormEdit` | true/false | 按节点 | 全局开关；节点可再收紧 |

#### 10.3.3 签署规则

```json
{
  "sign": {
    "allowedModes": ["OFFLINE", "ELECTRONIC"],
    "gatewayField": "signMode",
    "branches": { "OFFLINE": "seal_node", "ELECTRONIC": "esign_node" },
    "esign": {
      "providerTrigger": "AUTO",
      "providerCode": null,
      "positionMode": "FIXED",
      "keyword": null,
      "sealAcrossPage": true,
      "sealType": null,
      "signOrder": "SEQUENTIAL",
      "signAction": "MANUAL",
      "retryMax": 3
    },
    "returnMode": "SELECTABLE",
    "returnTargets": ["seal_node", "esign_node"]
  }
}
```

| 配置 | 取值 | 默认 | 影响 |
| --- | --- | --- | --- |
| `allowedModes` | OFFLINE/ELECTRONIC | 两者 | 发起页可选 |
| `gatewayField` | 固定 `signMode` | `signMode` | 排他网关 |
| `branches` | 节点 key | 必填 | 线下/电子分支 |
| `providerTrigger` | `AUTO`/`MANUAL` | `MANUAL` | 自动触发/手动选厂商 |
| `providerCode` | 适配器编码 | null | AUTO 时必填 |
| `positionMode` | `FIXED`/`KEYWORD` | `FIXED` | 印章定位 |
| `keyword` | 字符串 | null | KEYWORD 时必填 |
| `sealAcrossPage` | true/false | true | 骑缝章 |
| `sealType` | 字符串 | null | 印章类型 |
| `signOrder` | `OUR_FIRST`/`COUNTER_FIRST`/`SEQUENTIAL` | `SEQUENTIAL` | 签署顺序 |
| `signAction` | `SILENT`/`MANUAL` | `MANUAL` | 静默/手动签署 |
| `returnMode` | `DISABLED`/`PREV_ONLY`/`SELECTABLE` | `SELECTABLE` | 退回（Q4） |
| `returnTargets` | 本阶段节点 | 空 | 允许退回节点 |

#### 10.3.4 归档规则

```json
{
  "archive": {
    "withdrawMode": "ALLOW",
    "withdrawTarget": "SIGN_COMPLETED",
    "returnMode": "SELECTABLE",
    "returnTargets": ["archive_review"],
    "electronicAutoComplete": true,
    "autoPass": { "condition": null }
  }
}
```

| 配置 | 取值 | 默认 | 影响 |
| --- | --- | --- | --- |
| `withdrawMode` | `ALLOW`/`DENY` | `ALLOW` | 归档撤回 |
| `withdrawTarget` | `SIGN_COMPLETED`（固定） | `SIGN_COMPLETED` | 撤回后状态 |
| `returnMode` | `DISABLED`/`PREV_ONLY`/`SELECTABLE` | `SELECTABLE` | 退回 |
| `electronicAutoComplete` | true/false | true | 电子归档自动完成/人工审核 |
| `autoPass.condition` | 条件表达式 | null | 归档节点条件自动通过 |

### 10.4 定义 JSON 校验

| 校验 | 规则 | 错误 |
| --- | --- | --- |
| 图结构 | 恰好 1 个 START；至少 1 个 END；所有节点从 START 可达；所有节点可达某个 END；无环 | `ERR-4220` + 节点定位 |
| 节点 | USER_TASK 必须有 `assignee`；multiMode ∈ ALL/ANY；emptyHandler ∈ STAY/SKIP/BLOCK；formPermission 合法 | `ERR-4220` |
| 连接 | 非 END 节点至少 1 条出边；EXCLUSIVE_GATEWAY ≥2 出边且有 default；条件表达式可解析 | `ERR-4220` |
| 条件 | 字段存在且属于数据项；操作符与类型匹配；值类型合法；嵌套 ≤5 层 | `ERR-4220` |
| 取人 | 策略合法；固定人员/角色/组织存在；表单字段存在且类型可解析为人员 | `ERR-4222` |
| 类型范围 | `EXACT` 必须有 `biz_type_id`；`PARENT` 必须是当前类型的祖先；`ANY` 必须 `biz_type_id IS NULL`，否则拒绝保存 | `ERR-4220` |
| 退回 | `returnTargets` 必须是可达的前序 USER_TASK；`FIXED` 必须恰好 1 个；`SELECTABLE` 至少 1 个；`resubmitMode ∈ {ORIGINAL_NODE,RETURNER}`；`RETURNER` 不能与 `DISABLED` 同时使用 | `ERR-4220` |
| 签署 | `allowedModes` 与 branches 一致；`providerTrigger=AUTO` 时 `providerCode` 必填；`positionMode=KEYWORD` 时 `keyword` 非空；`signOrder` 不与固定顺序冲突 | `ERR-4220` |
| 评审 | `newRoundMode=DIRECT_NODE` 时 target 必填；`CHILD_FIRST` 时附件规则存在 | `ERR-4220` |
| 归档 | 必须 START/审核/END；electronicAutoComplete 与节点不矛盾 | `ERR-4220` |

**保存 vs 发布**：保存可存 DRAFT（允许暂时不完整）；发布必须通过全部校验；发布生成新版本，旧版本不可改。

### 10.5 匹配算法

#### 10.5.1 候选集

```sql
SELECT d.*
FROM wf_definition d
WHERE d.stage_type = :stageType
  AND d.status = 'PUBLISHED'
  AND d.deleted_at IS NULL
  AND d.data_item_id = :dataItemId
  AND d.effective_from <= now()
  AND (d.effective_to IS NULL OR d.effective_to > now())
  AND (
    (d.biz_type_scope = 'ANY'   AND d.biz_type_id IS NULL)
    OR (d.biz_type_scope = 'EXACT' AND d.biz_type_id = :bizTypeId)
    OR (d.biz_type_scope = 'PARENT' AND EXISTS (
          SELECT 1
          FROM cfg_contract_type cur
          JOIN cfg_contract_type rule ON rule.id = d.biz_type_id
          WHERE cur.id = :bizTypeId
            AND cur.path LIKE rule.path || '/%'
        ))
  )
  AND d.version = (
    SELECT max(d2.version)
    FROM wf_definition d2
    WHERE d2.code = d.code
      AND d2.status = 'PUBLISHED'
      AND d2.deleted_at IS NULL
  );
```

> 合同类型树用 `path` 判断祖先；履约类型同理（替换为 `biz_performance_type`）。`biz_type_scope=ANY` 必须 `biz_type_id IS NULL`（发布校验强制）。**同一 `code` 只取最高 PUBLISHED 版本**；旧版本仅用于在途实例快照，不进入候选集，因此不会因 v1/v2 同分产生伪冲突。

#### 10.5.2 条件评估

条件 DSL：

```json
{
  "all": [
    { "field": "totalAmount", "op": "gte", "value": "100000.00" },
    { "field": "contractType.code", "op": "in", "value": ["PURCHASE", "SERVICE"] }
  ],
  "any": [
    { "field": "org.code", "op": "eq", "value": "HQ" }
  ],
  "not": { "field": "counterparty.riskLevel", "op": "eq", "value": "HIGH" }
}
```

| 操作符 | 适用类型 | 说明 |
| --- | --- | --- |
| `eq/ne` | 全部 | 字符串/数字/日期/布尔 |
| `in/notIn` | 字符串/数字/枚举 | 值数组 |
| `gt/gte/lt/lte` | 数字/金额/日期 | 类型一致 |
| `between` | 数字/金额/日期 | `[min,max]` |
| `contains` | 字符串/多选 | 子串/包含 |
| `exists/empty` | 全部 | 空值判断 |

- 事实来源：合同快照（类型、组织、金额、相对方、表单字段）；缺失字段视为 `false` 并记录 `warning`，不默认 `true`。
- 条件组递归：`all`/`any`/`not`；空组视为 `true`（但发布校验建议禁止空组）。
- 评估结果写 `match_trace`：每个条件的字段、值、结果。

#### 10.5.3 评分与冲突

```text
typeScore =
  30000  if biz_type_scope = 'EXACT' and biz_type_id = contractTypeId
  20000  if biz_type_scope = 'PARENT' and rule.biz_type_id is ancestor
  10000  if biz_type_scope = 'ANY'
conditionScore = min(leafConditionCount, 50) * 100
priorityScore = clamp(priority, 0, 999)
score = typeScore + conditionScore + priorityScore
```

| 情况 | 处理 |
| --- | --- |
| 1 个最高分 | 命中；记录候选/分数/条件命中 |
| ≥2 个同分最高 | **冲突**：`ERR-4223`，列出候选；不自动选最新 |
| 0 个候选 | **无匹配**：`ERR-4220`，提示补充配置；不生成空实例 |
| 条件评估异常 | 该候选记为不匹配 + warning；若全部异常则无匹配 |
| 规则停用/过期 | 不进入候选 |
| 同 code 多版本 | 只取当前 `PUBLISHED` 最高版本；旧版本仅供在途快照 |

**示例**：

| 规则 | 类型 | 条件数 | 优先级 | 分数 | 结果 |
| --- | --- | --- | --- | --- | --- |
| R1 采购合同-大额 | EXACT | 3 | 10 | 30000+300+10=30310 | 命中 |
| R2 采购合同-通用 | EXACT | 1 | 100 | 30000+100+100=30200 | 落选 |
| R3 所有合同 | ANY | 0 | 999 | 10000+0+999=10999 | 落选 |
| R4 采购合同-大额（重复） | EXACT | 3 | 10 | 30310 | **冲突**（与 R1） |

**匹配预览**（配置页/发起页均可调用）：

```json
POST /api/v1/admin/workflows/preview-match
{
  "stageType": "APPROVAL",
  "dataItem": "CONTRACT",
  "bizTypeId": "1800000000000001",
  "facts": {
    "totalAmount": "500000.00",
    "orgId": "1800000000000101",
    "contractTypeCode": "PURCHASE"
  }
}
```

```json
{
  "code": "OK",
  "data": {
    "matched": {
      "definitionId": "1800000000001001",
      "code": "AP_PURCHASE_V3",
      "version": 3,
      "score": 30310,
      "firstNode": { "key": "dept_approve", "name": "部门审批", "assignees": [] }
    },
    "candidates": [
      { "code": "AP_PURCHASE_V3", "score": 30310, "matched": true },
      { "code": "AP_PURCHASE_GENERAL", "score": 30200, "matched": true }
    ],
    "conflict": false
  }
}
```

### 10.6 取人策略

| 策略 | 参数 | 解析 | 空结果 |
| --- | --- | --- | --- |
| `FIXED_USER` | `userIds[]` | 直接取；去重；过滤离职/停用 | 按 `emptyHandler` |
| `FIXED_ROLE` | `roleCodes[]`、`orgScope` | 角色成员 ∩ 组织范围 | 同上 |
| `PERMISSION_MATRIX` | `permissionCode`、`orgScope` | 具备权限且数据范围覆盖的成员 | 同上 |
| `INITIATOR` | — | 合同发起人/经办人 | 同上 |
| `ORG_LEADER` | `orgSource`（DRAFT_ORG/COUNTERPARTY_ORG/FIXED_ORG） | 组织负责人 | 同上 |
| `ORG_SUPERVISOR` | 同上 | 分管领导 | 同上 |
| `FORM_FIELD` | `fieldId`、`valueType`（MEMBER/DEPT/ROLE/MEMBER_RANGE） | 表单值解析为人员；支持多值 | 同上 |
| `PREV_NODE_HANDLER` | `nodeKey` | 上一节点处理人 | 同上 |
| `DEPT_LEADER` | `deptFieldId` | 部门负责人 | 同上 |
| `MEMBER_RANGE` | `rangeFieldId` | 人员范围（部门/人员/角色）展开 | 同上 |

**解析步骤**：

1. 取原始主体（用户/角色/组织/范围）。
2. 展开为成员 ID；去重。
3. 过滤：在职/启用、组织范围、排除发起人（若配置）、排除重复加签人。
4. 若为空：`BLOCK`→拒绝发起/推进；`STAY`→节点 ACTIVE 无任务 + 告警；`SKIP`→节点 SKIPPED + 记录。
5. 若超过 `maxAssignees`（默认 50）：拒绝并提示缩小范围（防止误配全员）。
6. 写 `assignee_snapshot`：`[{userId, source, resolvedFrom}]`。

**默认**：

- 评审/审批取人为空 → `BLOCK`（A-27）；审批节点可配置 STAY/SKIP。
- 归档/签署取人为空 → 按节点配置；默认 STAY（不静默跳过）。
- 条件跳过/自动通过不受 `emptyHandler` 影响。

### 10.7 运行时语义

#### 10.7.1 启动

```text
start(command):
  tx:
    validate stage/contract state/permission
    matched = RuleMatcher.match(...)         # 10.5
    snapshot = compile(matched.definition)   # 节点/边/策略/条件/取人配置
    instance = insert wf_process_instance(RUNNING, snapshot)
    activate(first node)
    business.onStarted(instance)
    audit + outbox
```

- `compile` 将定义展开为运行时结构，保留原始 JSON 与版本。
- 若首节点取人为空且 `BLOCK`，整个启动回滚并返回 `ERR-4222`。
- 合同状态更新与实例创建同事务；`uk_wfpi_active` 防重复。

#### 10.7.2 节点激活

```text
activate(nodeKey, visitNo):
  node = create wf_node_instance(WAITING)
  if skipCondition == true:
     node.status=SKIPPED; log; advance(node); return
  if autoPass == true (same initiator / adjacent same):
     node.status=SKIPPED; result=AUTO_PASS; log; advance(node); return
  assignees = AssigneeResolver.resolve(...)
  if assignees empty:
     if emptyHandler=SKIP: node.status=SKIPPED; log; advance
     if emptyHandler=STAY: node.status=ACTIVE; emit NO_ASSIGNEE_STAY; alert; return  # 等待 ASSIGN_NO_ASSIGNEE
     if emptyHandler=BLOCK: throw ERR-4222 (start/advance rollback)
  node.status=ACTIVE; assignee_snapshot=assignees
  for each assignee: create task PENDING + sys_todo + message
  audit
```

- `WAITING` 用于前加签阻塞/尚未到达。
- `ACTIVE` 节点必须有任务（除非 STAY 无人）；STAY 节点由管理员通过 `POST /admin/workflow/nodes/{nodeInstanceId}/assign` 指派处理人，指派后创建任务并写审计。
- 节点 `visit_no` 每次退回/重新到达 +1；历史保留。

#### 10.7.3 完成与推进

见 5.6.2。补充：

- **会签**：全部任务 `DONE` 且无 `REJECTED` → 节点 `COMPLETED`；任一 `REJECT` → 实例 `REJECTED`（默认）。
- **或签**：首个 `APPROVE` → 节点 `COMPLETED`，其余任务 `CANCELLED`；`REJECT` 是否立即失败取决于 `rejectMode`，默认立即失败。
- **条件边**：节点完成后按 `seq_no` 找第一条 `condition=true` 的出边；多条命中视为配置错误 `ERR-4220`；无命中且无 default → 实例停留并告警。
- **下一节点**：创建新 `wf_node_instance`；同一 `node_key` 的 `visit_no` 递增。
- **结束**：到达 END → 实例 `COMPLETED`；回调业务阶段完成。

#### 10.7.4 退回

```text
returnTo(command):
  tx:
    task must be PENDING and node ACTIVE
    allowed = computeReturnTargets(node, policy)   # 8.5
    require command.targetNodeKey in allowed
    task.status=DONE (action=RETURN); node.status=RETURNED
    cancel other PENDING tasks of node
    target = getNode(command.targetNodeKey)
    activate(target, visitNo+1)
    recordResubmitPlan(target, policy.resubmitMode, actorId)  # ORIGINAL_NODE / RETURNER
    audit + outbox
```

- 退回不结束实例；实例保持 `RUNNING`。
- 目标节点重新取人；原处理人意见保留。
- 跨阶段退回默认禁止；如产品要求，需在定义中显式配置跨阶段边并由审核人确认。

#### 10.7.5 撤回

```text
withdraw(command):
  require actor is initiator/handler and permission
  require policy allows (ALLOW / DENY_AFTER_FIRST)
  if DENY_AFTER_FIRST and any node completed: reject
  close all PENDING tasks (CANCELLED)
  instance.status=WITHDRAWN
  business.onWithdrawn(instance)
  audit + outbox
```

#### 10.7.6 转交

```text
transfer(command):
  task must be PENDING; target valid; not same user
  task.status=TRANSFERRED
  create new task for target (same node)
  update todo assignee
  audit
```

- 转交不改变节点状态；会签/或签继续。
- 目标人必须有效且有节点权限（若策略要求）。

#### 10.7.7 加签（前/后）

```text
addSign(command):
  require node ACTIVE; users non-empty; mode ALL/ANY; reason
  adhoc = create node_instance(type=AD_HOC, seq between)
  if position == BEFORE:
     current.status=WAITING; current.blocked_by_node_id=adhoc.id
     current.tasks.status=BLOCKED; blocked_reason='等待前加签完成'
     create tasks for adhoc
  if position == AFTER:
     current.addAfter(adhoc);  # current completes -> adhoc -> next
     create tasks for adhoc
  audit
```

- 前加签完成后：`current.status=ACTIVE`，清空 `blocked_by_node_id`，原任务 `BLOCKED→PENDING`、`sys_todo.status` 同步恢复 `PENDING`，原处理人可继续办理。
- 后加签：当前节点通过后，先激活 ad-hoc；完成后再走原下一节点。
- 加签人重复：去重；若全部重复则 `ERR-4222`。
- 加签节点也支持会签/或签；不支持无限嵌套（默认最多 3 层）。

#### 10.7.8 抄送

- 只创建 `sys_message`（类型 `CC`），不创建 `wf_task`/`sys_todo`。
- 抄送对象可为用户/角色/组织；展开去重；无效主体跳过并记录。
- 抄送不改变流程状态。

#### 10.7.9 终止

- 合同终止/管理员终止：关闭所有 PENDING 任务、节点、实例；写审计。
- 终止后不可恢复；如需恢复，创建新实例（需产品确认）。

### 10.8 表单权限与默认视图

| 配置 | 行为 |
| --- | --- |
| `READ_ONLY` | 节点详情只读；`PUT` 表单返回 `ERR-4030`；字段全部 readonly |
| `EDITABLE` | 按字段权限可写；保存写版本/审计 |
| `PREVIEW_THEN_EDIT` | 首次打开仅预览；用户点击“编辑”调用 `POST /workflow/tasks/{taskId}/unlock-form`，写流程变量 `formEditUnlocked=true`；之后可保存 |
| `defaultView=EDITOR` | 默认显示合同编辑器 |
| `defaultView=APPROVAL_FORM` | 默认显示审批单（字段摘要） |

- 字段权限来自 `wf_node_field_policy` > 表单默认 > 模板配置。
- 隐藏字段不下发；只读字段服务端拒绝写入。
- 表单修改写 `biz_approval_action(SAVE_FORM)` 或 `wf_action_log`，保留前后值。

### 10.9 配置版本与在途快照

| 时点 | 行为 |
| --- | --- |
| 保存草稿 | 写 `wf_definition(DRAFT)`；不影响运行 |
| 发布 | 校验通过；`status=PUBLISHED`；同 code 旧版本保留；新实例取最高适用版本 |
| 启动实例 | 写 `snapshot_json`：定义版本、节点、边、条件、策略、取人配置、字段权限 |
| 在途办理 | 只读快照；不读最新定义；取人已在节点激活时固化 |
| 停用 | 新实例不匹配；在途继续 |
| 回滚 | 将旧版本复制为新版本并发布；不修改历史版本；在途不受影响 |
| 紧急修正 | 仅通过“终止实例 + 新实例”实现；不提供直接改在途快照的 API（管理员工具也不提供） |

**快照结构**：

```json
{
  "definitionId": "1800000000001001",
  "definitionCode": "AP_PURCHASE_V3",
  "definitionVersion": 3,
  "stageType": "APPROVAL",
  "matchedAt": "2026-12-08T10:00:00+08:00",
  "matchScore": 30310,
  "nodes": [ ... ],
  "edges": [ ... ],
  "policies": { ... },
  "fieldPolicies": [ ... ]
}
```

### 10.10 引擎接口与事件

```java
public interface WorkflowRuntime {
    ProcessInstance start(StartCommand cmd);
    void complete(CompleteCommand cmd);
    void returnTo(ReturnCommand cmd);
    void withdraw(WithdrawCommand cmd);
    void transfer(TransferCommand cmd);
    void addSign(AddSignCommand cmd);
    void cc(CcCommand cmd);
    void terminate(TerminateCommand cmd);
    ProcessView query(long processInstanceId);
}
```

| 事件 | 时机 | 消费者 |
| --- | --- | --- |
| `ProcessStarted` | 实例创建 | 业务阶段表、审计 |
| `NodeActivated` | 节点激活 | 待办、消息 |
| `TaskCreated` | 任务创建 | 待办、消息 |
| `TaskCompleted` | 任务完成 | 节点判定、审计 |
| `NoAssigneeAssigned` | 无人停留节点被指派 | 待办、消息、审计 |
| `NodeSkipped` | 条件/自动/无人跳过 | 进程、审计 |
| `NodeReturned` | 退回 | 目标节点、通知 |
| `ProcessCompleted` | 到达 END | 业务阶段完成 |
| `ProcessRejected` | 拒绝 | 业务回退 |
| `ProcessWithdrawn` | 撤回 | 业务回退 |
| `ProcessTerminated` | 终止 | 关闭任务 |

> 事件通过 Outbox 投递；业务阶段完成在**同一事务**内同步调用，通知/搜索异步。

### 10.11 失败处理与运维

| 失败 | 处理 |
| --- | --- |
| 定义不合法 | 保存草稿允许；发布拒绝；返回节点/条件定位 |
| 启动时无匹配/冲突 | 阻止；不生成实例；返回候选 |
| 启动时取人空 BLOCK | 回滚；提示补充人员/规则 |
| 节点完成后无出边 | 实例停留；告警 `FLOW_NO_OUTGOING`；管理员修复配置或终止 |
| 条件多命中 | 实例停留；告警 `FLOW_MULTI_CONDITION`；不自动选第一条 |
| 任务并发 | 条件更新；失败方 409；状态只推进一次 |
| 实例卡住 | `JOB-09` 巡检；管理员可终止/重建；写审计 |
| 快照缺失 | 拒绝启动/办理；告警；不读最新配置兜底 |
| 定义被删除 | 只允许停用；历史实例仍可读快照 |

### 10.12 配置生命周期

```mermaid
stateDiagram-v2
  [*] --> DRAFT: 新建/复制
  DRAFT --> PUBLISHED: 发布（校验通过）
  PUBLISHED --> DISABLED: 停用
  DISABLED --> PUBLISHED: 重新发布（新版本）
  PUBLISHED --> PUBLISHED: 编辑生成新版本
  DRAFT --> [*]: 删除
```

- 已发布版本不可编辑；编辑 = 复制为新 DRAFT 版本。
- 删除仅允许 DRAFT 且未被引用；已发布只能停用。
- 复制：必须修改名称/编码/适用数据项/类型，避免与原规则冲突。

---

## 11. D11 外部集成

### 11.1 集成原则

1. **适配层隔离**：核心领域只依赖端口接口；厂商 DTO/错误码在适配器内转换。
2. **本地事务 + Outbox**：外部调用不在业务事务内；先落本地意图，再异步执行。
3. **至少一次 + 幂等**：外部请求带幂等键；回调按事件 ID 去重；重复不产生副作用。
4. **可观测**：每次调用记录 `trace_id`、请求摘要、响应、耗时、重试次数、错误码。
5. **可对账**：定时查询/对账，修复“本地成功、外部失败”或“外部成功、本地未收到”的偏差。
6. **不伪造**：厂商未定/未配置时，功能返回 `ERR-5090` 或 `ERR-5020`，不返回假成功。

### 11.2 电子签适配层

#### 11.2.1 SPI

```java
public interface EsignProvider {
    String code();                                   // 适配器编码，如 "provider_a"
    EsignSubmitResult submit(EsignSubmitRequest request);
    EsignQueryResult query(String externalOrderNo);
    boolean verifyCallback(EsignCallbackRequest request);
    EsignFile download(String fileUrl);
}
```

**提交请求 DTO**：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `idempotencyKey` | string | 是 | `SIGN:{signInstanceId}:{attemptNo}` |
| `contractNo` | string | 是 | 合同编号 |
| `contractName` | string | 是 | 合同名称 |
| `file` | object | 是 | `{name, sha256, size, downloadUrl}`；短时效 |
| `parties` | array | 是 | `{partyType, name, sealType, signerName, signerMobile, signOrder}` |
| `options` | object | 是 | 定位方式、关键字、骑缝章、印章类型、签署顺序、静默/手动 |
| `callbackUrl` | string | 是 | 回调地址（不含凭据） |
| `operator` | object | 是 | `{id, name}`（内部） |

**提交响应**：`{externalOrderNo, status, acceptedAt, errorCode, errorMessage}`。

**查询响应**：`{externalOrderNo, status, signedAt, file:{...}, errorCode, errorMessage}`。

**回调请求**：`{eventId, eventType, externalOrderNo, status, signedAt, file:{...}, signature, timestamp, raw}`。

#### 11.2.2 状态映射

| 平台状态 | 内部 `biz_esign_order.status` | 合同状态影响 |
| --- | --- | --- |
| 已受理/待签署 | `SUBMITTED` | 保持 `SIGNING` |
| 签署中 | `SIGNING` | 保持 `SIGNING` |
| 全部签署完成 | `SIGNED` | `SIGN_COMPLETED`；触发自动归档 |
| 失败/拒绝 | `FAILED` | 保持 `SIGNING`；告警；可重试/人工 |
| 已关闭/撤销 | `CLOSED` | 保持 `SIGNING`；需人工处理 |

> 厂商状态码由适配器映射；未识别状态记为 `UNKNOWN`，不推进合同状态，进入告警/对账。

#### 11.2.3 提交流程

```mermaid
sequenceDiagram
  autonumber
  participant S as SignService
  participant DB as PostgreSQL
  participant O as Outbox
  participant W as Worker
  participant P as EsignProvider
  S->>DB: insert biz_esign_order(SUBMITTING)
  S->>O: EsignSubmitRequested
  S-->>S: return 202
  O->>W: dispatch
  W->>P: submit(idempotencyKey)
  alt accepted
    P-->>W: externalOrderNo
    W->>DB: order=SUBMITTED; instance=SIGNING
  else rejected
    P-->>W: error
    W->>DB: order=FAILED; retry_count+1
    W->>O: alert
  else timeout
    W->>DB: order stays SUBMITTING; next_retry_at
  end
```

**幂等**：

- 同一 `sign_instance_id + idempotency_key` 只允许一条订单；重复提交返回已有订单。
- Worker 重试使用同一幂等键；厂商应按幂等键去重。
- 回调与查询可能重复；内部按 `event_id`/订单状态条件更新。

#### 11.2.4 回调校验

| 校验 | 失败处理 |
| --- | --- |
| 签名/证书 | 拒绝 401；写安全审计；告警 |
| 时间戳偏差 >5 分钟 | 拒绝；记录 |
| 事件 ID 重复 | 200 幂等；不重复处理 |
| 订单不存在/不匹配 | 拒绝 422；记录；告警 |
| 文件哈希/大小不一致 | 拒绝；订单 FAILED；告警 |
| 合同状态不允许（已终止等） | 拒绝；记录；人工处理 |
| 状态回退（SIGNED→SIGNING） | 拒绝；告警；以已完成为准 |

#### 11.2.5 重试与对账

| 机制 | 设计 |
| --- | --- |
| 自动重试 | 指数退避 1m/5m/15m，最多 3 次；仅对超时/5xx/限流 |
| 人工重试 | `POST /integrations/esign/orders/{id}/retry`；需 `sign:manage`；记录操作人 |
| 对账 | `JOB-03` 每 10 分钟查询 `SUBMITTING/SUBMITTED/SIGNING` 超过 10 分钟的订单；每天全量对账一次 |
| 差异处理 | 本地无、外部有 → 补建订单并关联；本地有、外部无 → 标记 FAILED；状态不一致 → 以外部为准并审计 |
| 死信 | 超过 5 次失败进入死信；告警；人工处理 |
| 超时 | 不误判成功；合同保持 `SIGNING`；可查询/重试 |

#### 11.2.6 电子签选项传递

| 配置 | 传递 |
| --- | --- |
| 自动/手动厂商 | `providerTrigger`；AUTO 用 `providerCode`，MANUAL 由发起人选择可用厂商 |
| 固定位置/关键字 | `positionMode` + `position`/`keyword`；关键字不存在时提交前校验失败 |
| 骑缝章 | `sealAcrossPage` |
| 印章类型 | `sealType` |
| 签署顺序 | `OUR_FIRST`/`COUNTER_FIRST`/`SEQUENTIAL` + 每方 `signOrder` |
| 静默/手动 | `signAction`：SILENT 由平台自动签，MANUAL 等待人工 |

> 厂商能力差异由适配器声明 `capabilities`；不支持的选项在配置时提示，不静默忽略。

### 11.3 邮件分享

| 项 | 设计 |
| --- | --- |
| 触发 | 创建外部分享且填写邮箱；或手动重发 |
| 内容 | 合同名称/编号、分享链接、有效期、邀请人；不含内部信息 |
| 模板 | 可配置；变量白名单；HTML 转义 |
| 发送 | Outbox → 邮件适配器；失败重试 3 次；退信记录 |
| 失败 | 不回滚分享；返回 `emailStatus=FAILED`；支持重发 |
| 限流 | 按分享/收件人/发件域；防滥用 |
| 安全 | 链接短时效/可撤销；不把验证码放在同一邮件（验证码由发起人线下告知或单独渠道，默认） |
| 审计 | 发送/失败/重发记录 |

### 11.4 消息与待办中心

| 事件 | 待办 | 消息 | 关闭 |
| --- | --- | --- | --- |
| 阶段发起/节点到达 | 创建 | 创建 | 任务完成/退回/撤回/转交/终止 |
| 催办 | — | 创建 | 已读 |
| 退回 | 目标节点新待办 | 创建 | 目标完成 |
| 转交 | 新待办 | 创建 | 新任务完成 |
| 加签 | 加签待办 | 创建 | 加签完成 |
| 抄送 | — | 创建 | 已读 |
| 审批拒绝/签署拒绝/归档退回 | 关闭相关 | 创建 | — |
| 外部分享邀请 | — | 邮件 | — |
| 外部意见更新 | — | 内部消息 | 已读 |

- 待办与 `wf_task` 一一对应（`sys_todo.task_id` 唯一）；关闭原因记录。
- 消息跳转 `jump_url` 指向合同/阶段详情；无权限时提示，不 404。
- 站内消息失败不回滚业务；Outbox 重试；死信告警。
- 提醒：`JOB-02` 按 `due_at`/履约 `reminder_days` 扫描；同一对象同一周期只提醒一次（`sys_reminder_log`）。

### 11.5 Agent 集成

| 能力 | 接口 | 说明 |
| --- | --- | --- |
| 意图识别 | `POST /agent/intents` | 返回 DRAFT/CHANGE、槽位、缺失项、建议页面；不写业务 |
| 槽位追问 | 多轮会话 | 缺合同类型/组织/模板/原合同时追问；用户可取消 |
| 字段提取 | `POST /agent/extractions` | 输入正文/文件 + 目标表单；返回字段、值、来源、置信度、冲突；建议写入 `biz_agent_extraction`（默认 24h 过期） |
| 确认写入 | `POST /agent/extractions/{id}/apply` | 逐项确认；服务端校验；默认不覆盖；写审计 |
| 失败回退 | — | 超时/不可用返回 `ERR-5030`；不创建/修改合同；可转手工 |

**约束**：

- Agent 不得自动提交、不得绕过校验、不得自动发起评审/审批（BR-03-4）。
- 提取结果必须展示来源片段；置信度低/歧义时要求用户选择。
- 已有值默认保留；覆盖需逐项确认并记录原值。
- 提取建议持久化到 `biz_agent_extraction`，`apply` 校验归属/过期/幂等；过期由 `JOB-12` 清理；多节点部署不依赖本地缓存。
- 测试样本/准确率不在本文承诺；按 Q6 由产品与算法确认。

### 11.6 文件存储与预览

| 项 | 设计 |
| --- | --- |
| 存储 | S3 兼容；私有桶；服务端加密；生命周期 |
| 上传 | 预签名 PUT；限制大小/MIME/扩展名；完成后 HEAD 校验 |
| 扫描 | ClamAV/商业引擎；`PENDING/CLEAN/INFECTED/ERROR`；感染隔离 |
| 预览 | LibreOffice → PDF；pdf.js 渲染；图片直读；失败降级下载 |
| 预览 URL | 短时效（≤5 分钟）+ 鉴权；不暴露存储键 |
| 下载 | 鉴权 + 审计；外部受分享权限；`Content-Disposition` |
| 转换隔离 | 独立容器/低权限/资源限制；禁止宏/外链 |
| 容量 | 单文件 ≤100MB；ZIP ≤500MB；单合同附件 ≤100（建议，Q8） |

### 11.7 相对方数据源与风险检测

| 项 | 设计 |
| --- | --- |
| 数据源适配 | `CounterpartySourceProvider`：按名称/信用代码查询；返回匹配项、来源、时间 |
| 一键填入 | 仅填空字段；覆盖逐字段确认；记录来源/时间；无匹配不写空值 |
| 风险检测 | `RiskCheckProvider`：单条/批量；返回等级、摘要、时间、来源；失败保留原结果并标记 FAILED |
| 批量 | 逐条结果；无权限/无匹配逐条原因；不整批静默失败 |
| 审计 | 每次同步/风险检测写 `cfg_counterparty_sync_log` + 审计 |
| 未配置 | 入口隐藏/返回 `ERR-5090`；不伪造数据 |

### 11.8 集成失败矩阵

| 场景 | 系统行为 | 用户可见 | 恢复 |
| --- | --- | --- | --- |
| 电子签提交超时 | 订单保持 SUBMITTING；重试/查询 | “提交处理中，可稍后查看” | 自动/人工重试 |
| 电子签明确失败 | 订单 FAILED；合同保持 SIGNING | 失败原因 + 重试 | 重试/改手动 |
| 回调重复 | 幂等 200 | 无重复状态 | — |
| 回调伪造 | 401 + 安全审计 | 无 | 告警/排查 |
| 回调延迟 | 合同保持 SIGNING；可查询 | “等待签署回传” | 对账/人工 |
| 文件哈希不一致 | 拒绝；订单 FAILED | 失败提示 | 重新回传/人工 |
| 邮件失败 | 分享保留；`emailStatus=FAILED` | 失败提示 + 重发 | 重发 |
| Agent 超时 | 不写业务 | 失败提示 + 手工 | 转手工 |
| 预览失败 | 降级下载 | “预览不可用，请下载” | 重试转换 |
| 数据源无匹配 | 不写空值 | “未匹配” | 手工填写 |
| 风险检测失败 | 保留原结果 | “检测失败” | 重试 |

### 11.9 配置与密钥

- 厂商/邮件/数据源配置存 `sys_config_param`（非密钥）与密钥管理服务（密钥）。
- 密钥不写入代码、日志、数据库明文、文档；通过环境变量/密钥管理注入。
- 轮换：支持双密钥过渡；回调验签使用当前+上一把公钥。
- 超时/重试/限流参数可配置；默认值见各节。
- 集成开关：`esign_enabled`、`email_enabled`、`agent_enabled`、`external_share_enabled`、`counterparty_sync_enabled`、`smart_review_enabled`；关闭时入口隐藏/接口 `ERR-5090`。

### 11.10 智能审查集成

| 项 | 设计 |
| --- | --- |
| 适配 | `SmartReviewProvider`：输入合同版本/正文/条款库范围，输出建议列表；厂商/模型未定，走适配层 |
| 输出 | `{suggestionId, severity, clauseRef, anchor, suggestion, source, confidence}`；不返回“必须修改”的强制结论 |
| 披露 | 页面固定提示“AI 辅助结果，不构成法律意见”；展示来源/条款/置信度；用户可忽略 |
| 应用 | 仅用户逐条确认后写入修订/批注；保留原值、操作人、时间；不自动改写、不自动提交 |
| 失败 | 超时/不可用 `ERR-5030`；不阻断评审手工操作；不产生半成品 |
| 审计 | 请求/结果摘要/应用/忽略写审计；不记录完整敏感正文到日志 |
| 数据 | 不用于模型训练，除非产品/法务授权；保留期限与披露口径待 Q5 |
| 开关 | `smart_review_enabled` 默认关闭；关闭时评审页不显示入口 |

---

## 12. D12 非功能设计

> 本章数值沿用 `requirement.md` §10 的**建议默认值（待 Q8 确认）**，用于设计与压测基线，不构成承诺；未执行任何压测/安全测试。

### 12.1 性能目标与设计

| 场景 | 目标（建议） | 设计措施 |
| --- | --- | --- |
| 我的合同列表 | P95 ≤ 2s | ACL 投影 + 组合索引 + 分页；只查摘要；避免 N+1 |
| 合同详情/评审页 | P95 ≤ 3s | 主键查询 + 批量加载版本/文件/参与人；schema 缓存；按需加载大表格 |
| 提交类操作 | P95 ≤ 3s | 单事务短小；外部调用异步；乐观锁；避免大文件同步处理 |
| 文件上传 ≤100MB | 成功率 ≥99%（网络正常） | 预签名直传；分片可选；断点/重试；完成后异步扫描 |
| 任务中心 | P95 ≤ 2s | `wf_task(assignee,status,due)` + `sys_todo` 索引；keyset 分页 |
| 流程启动 | P95 ≤ 1s | 定义快照缓存；取人批量查询；任务批量插入 |
| 审计查询 | P95 ≤ 3s（近 30 天） | 月分区 + 对象/时间索引；限制范围；异步导出 |
| 电子签回调 | P95 ≤ 500ms | 验签 + 幂等插入 + 条件更新；重活异步 |

**查询约束**：

- 列表页默认 20 条，最大 100；禁止无索引的模糊查询；关键字检索使用 trigram 或前缀。
- 大表分页使用 `(sort_key,id)` keyset；页码分页仅用于前 1000 页。
- `COUNT(*)` 在千万级表上使用估算或异步统计；列表总数可显示“约”。
- 详情聚合查询并行化（CompletableFuture/批量 IN），但同一请求内控制并发数 ≤8。

### 12.2 容量估算

| 维度 | 假设（3 年） | 推导 | 设计余量 |
| --- | --- | --- | --- |
| 合同 | 100 万 | NFR-02 | 2× |
| 版本 | 1,000 万 | 平均 10 版/合同 | 2× |
| 文件对象 | 500 万 / 50TB | 平均 10MB | 2× |
| 评审意见 | 2,000 万 | 20 条/合同 | 2× |
| 流程任务 | 3,000 万 | 30 个/合同 | 2× |
| 履约记录 | 2,000 万 | 20 条/合同 | 2× |
| 审计 | 2 亿/年 | 100 事件/合同 + 管理操作 | 分区/冷存 |
| 峰值读 | 50 TPS | 200 并发 × 0.25 | 3 副本 |
| 峰值写 | 10 TPS | 提交/办理 | 3 副本 + 队列 |
| 预览转换 | 5,000/日 | 5M 文件/3 年 | 2–4 Worker |
| 邮件 | 1 万/日 | 外部分享 | 队列 |

**数据库容量**：

- 合同主表 ~1GB；版本表 ~1–2TB（JSONB + TOAST）；审计 ~1–2TB/年；索引 ~30–40%。
- 建议主库 8–16 vCPU / 64–128GB 内存 / NVMe；只读副本 1–2 个；按实际压测调整。
- 对象存储 50TB + 30% 余量；生命周期转低频/归档。

### 12.3 可用性与容灾

| 项 | 目标（建议） | 设计 |
| --- | --- | --- |
| 核心链路可用性 | ≥99.9%/月 | API ≥3 副本、DB 主备、MQ 镜像、对象多副本；滚动发布 |
| RPO | ≤15 分钟 | PG WAL 归档/流复制；对象存储版本化；Outbox 持久化 |
| RTO | ≤4 小时 | 备份恢复演练；基础设施即代码；DNS/网关切换 |
| 故障隔离 | 单可用区故障可服务 | 多 AZ 部署；预览/邮件/Agent 故障不阻断核心链路 |
| 降级 | 外部依赖不可用时核心可继续 | 电子签失败保留可重试；预览失败下载；邮件失败重发；Agent 回退手工 |
| 发布 | 无停机/滚动 | 蓝绿/滚动；数据库 expand-contract；功能开关 |

**单点**：

- 调度器单活（租约），故障切换 ≤1 分钟；任务幂等，重复执行安全。
- Redis 故障：降级为 DB 限流/短锁；不阻断核心事务（幂等/唯一约束仍在 DB）。
- MQ 故障：Outbox 积压；恢复后重投；核心同步事务不受影响。

### 12.4 安全

> 详细控制见 D8、D11；本节给出非功能级要求。

| 类别 | 要求 |
| --- | --- |
| 认证 | 密码 Argon2id/bcrypt；失败锁定；会话超时；刷新令牌轮换；外部会话 2h |
| 授权 | 服务端五层；水平/垂直越权测试；默认拒绝；管理员代办审计 |
| 传输 | TLS 1.2+；HSTS；内部服务 mTLS（可选） |
| 存储 | DB/对象加密；密钥管理；备份加密 |
| 注入/XSS/CSRF | 参数化 SQL；输出编码；CSP；Bearer Token；富文本白名单 |
| 文件 | 白名单、大小、哈希、病毒扫描、私有桶、短签名 URL |
| 分享 | 高熵 token、验证码哈希、失败锁定、限流、撤销、内外隔离 |
| 隐私 | 最小化采集；手机号/邮箱脱敏；日志不记录敏感值；导出授权 |
| 供应链 | SCA/镜像扫描；依赖锁定；高危漏洞阻断发布 |
| 渗透 | 上线前越权/分享/文件/回调专项；高危修复后复测 |

### 12.5 兼容性

| 项 | 要求 |
| --- | --- |
| 浏览器 | Chrome/Edge 最近两个大版本；不支持 IE |
| 分辨率 | 最小 1366×768；主流程在 1440×900 可用 |
| 文件 | PDF、DOC、DOCX、XLS、XLSX、PNG、JPG；Office 预览失败可下载 |
| 字符 | UTF-8；中文/英文；文件名特殊字符编码 |
| 时区 | 默认 `Asia/Shanghai`；跨时区显示浏览器时区 + 原时区标注 |
| 无障碍 | 键盘可完成主要表单；焦点可见；对比度 AA（建议） |
| API | 向前兼容；未知字段忽略；枚举新增不破坏旧客户端 |

### 12.6 可观测性

| 类型 | 内容 |
| --- | --- |
| 日志 | JSON 结构化；`trace_id/span_id/user_id/tenant/org/api/action/result/elapsed/error_code`；敏感字段脱敏 |
| 指标 | HTTP QPS/延迟/错误率；DB 连接/慢查询；MQ 积压；Outbox 失败；任务积压；电子签提交/回调失败；邮件失败；预览失败；登录失败 |
| 追踪 | OpenTelemetry；API → DB → Outbox → Worker → 外部调用全链路；采样率可配 |
| 仪表盘 | 核心链路成功率、P95、待办积压、流程停留、回调对账、异常队列 |
| 告警 | 5xx >1%；P95 超阈值 5 分钟；Outbox 死信 >0；回调验签失败；任务积压 >1000；合同状态/实例不一致；磁盘/连接池 |
| 审计 | 安全事件单独索引；保留/导出见 D8 |

### 12.7 扩展性

- API 无状态，水平扩展；会话存 Redis/JWT，不依赖本地内存。
- Worker 按队列分区扩展；电子签/邮件/预览独立队列，避免互相阻塞。
- 数据库读多写少：只读副本承载列表/审计查询；写走主库。
- 大表按时间分区；历史数据冷归档；搜索后续可接 OpenSearch。
- 模块化单体按域拆分：优先 `workflow`、`platform-file`、`contract-review`。

### 12.8 备份与恢复

| 项 | 设计 |
| --- | --- |
| 数据库 | 每日全量 + WAL 连续归档；保留 30 天；每月归档保留 1 年（建议） |
| 对象存储 | 版本化 + 跨区复制；删除保留 30 天；生命周期 |
| 配置 | 流程/表单/模板定义可导出 JSON；随数据库备份 |
| 审计 | 分区归档到冷存储；WORM/对象锁可选 |
| 恢复演练 | 每半年一次；验证 RPO/RTO；记录报告 |
| 恢复顺序 | 基础设施 → DB → Redis → MQ → 对象存储 → API/Worker → 外部集成 → 补偿 Outbox |
| 恢复后补偿 | 对账电子签/邮件/Outbox；巡检状态一致性；不自动重放已成功业务 |

### 12.9 NFR 映射与验证方法（未执行）

| NFR | 目标（建议） | 设计章节 | 验证方法（待执行） |
| --- | --- | --- | --- |
| NFR-01 性能 | 列表 P95 ≤2s；详情/提交 ≤3s；上传成功率 ≥99% | §12.1 | 压测脚本 + APM；200 并发；记录 P95/错误率 |
| NFR-02 容量 | 100 万合同/500 万文件/50TB | §12.2 | 容量评估 + 数据构造 + 压测 |
| NFR-03 可用性 | 99.9%；RPO 15m；RTO 4h | §12.3 | 故障演练 + 备份恢复演练 |
| NFR-04 安全-认证授权 | 服务端鉴权；越权拒绝 | D8 | 越权/枚举/重放测试 |
| NFR-05 安全-文件 | 白名单/扫描/鉴权/短 URL | D11 | 恶意文件/未授权下载测试 |
| NFR-06 安全-分享 | 高熵/验证码/限流/隔离 | D8/D11 | 爆破/枚举/越权测试 |
| NFR-07 审计 | 关键事件 100%；只读；≥3 年 | D8 | 抽查事件链；篡改测试 |
| NFR-08 兼容性 | Chrome/Edge 近两版；1366×768 | §12.5 | 兼容矩阵 |
| NFR-09 可观测 | traceId；指标/告警 | §12.6 | 故障定位演练 |
| NFR-10 国际化 | 字段国际化；locale 展示 | D9 | 多语言字段/locale 测试 |
| NFR-11 可配置 | 表单/流程/模板后台配置 | D9/D10 | 配置生效/版本/快照测试 |
| NFR-12 备份恢复 | 每日全量+增量；半年演练 | §12.8 | 恢复演练报告 |
| NFR-13 数据保留 | 合同/审计长期；文件删除保留 ≥30 天 | D4/D8 | 删除/恢复/审计测试 |
| NFR-14 易用性 | 明确反馈；破坏性二次确认；键盘可用 | D6 | 可用性走查 |

### 12.10 压测计划（建议，未执行）

| 场景 | 数据 | 并发 | 指标 |
| --- | --- | --- | --- |
| 合同列表 | 100 万合同/用户 1000 合同 | 200 | P95、错误率、DB CPU |
| 合同详情 | 10 版本/20 文件 | 200 | P95、慢查询 |
| 评审页 | 10 评审人/50 留言 | 100 | P95、渲染 |
| 审批办理 | 1000 待办 | 100 | TPS、冲突率、锁等待 |
| 文件上传 | 100MB | 20 | 成功率、耗时 |
| 电子签回调 | 1000 事件/分钟 | — | 处理延迟、重复率 |
| 审计查询 | 1 亿行/30 天 | 50 | P95、分区裁剪 |

> 压测需在独立环境执行，使用合成数据；本文不声称已执行。

### 12.11 后台任务清单

| 编号 | 任务 | 频率/触发 | 幂等/去重 | 失败处理 |
| --- | --- | --- | --- | --- |
| JOB-01 | Outbox 投递 | 持续（1s 轮询/通知） | `event_id` 唯一；消费幂等 | 退避重试；死信告警 |
| JOB-02 | 待办/履约提醒 | 每 10 分钟 | `sys_reminder_log(reminder_key)` | 记录失败；下次重试 |
| JOB-03 | 电子签对账 | 每 10 分钟 + 每日全量 | 订单号/事件 ID | 差异告警；人工处理 |
| JOB-04 | 邮件重试 | 每 5 分钟 | 邮件 ID | 退避；退信记录 |
| JOB-05 | 预览转换 | 队列触发 | 文件哈希/版本 | 重试；降级下载 |
| JOB-06 | 导入/导出任务 | 队列触发 | `jobId` | 失败可重试；结果短时效 |
| JOB-07 | 审计分区/归档 | 每月 | 分区名 | 告警；不删除未归档分区 |
| JOB-08 | 文件清理 | 每日 | 文件 ID/保留期 | 跳过被引用；审计 |
| JOB-09 | 状态一致性巡检 | 每 5 分钟 | 对象 ID | 告警；不自动改写业务状态 |
| JOB-10 | 滞留待办/SLA 扫描 | 每小时 | 任务 ID | 通知管理员；不自动转交 |
| JOB-12 | Agent 提取/审查建议过期清理 | 每小时 | 记录 ID/状态 | 置 EXPIRED；不删除审计关联 |

---

## 13. D13 分期实施、迁移、发布切换与恢复

### 13.1 MVP 边界

按 DS-01（Q1 未确认）MVP 为：

- 单合同：起草 → 评审（多轮/定稿/新轮次）→ 审批 → 签署（线下/电子）→ 归档（线上/电子）→ 履约（计划/完成/结束）。
- 变更：补充/中止/终止/解除/表单变更；独立变更单 + 阶段复用 + 生效。
- 模板/条款/范本：创建、版本、字段绑定、授权、发布、禁用、导入导出。
- 管理后台：组织/成员/角色、相对方、合同类型/履约类型、字段/表单。
- 流程：主流程 + 评审/审批/签署/归档规则；匹配、会签/或签、无人停留/跳过、条件跳过、退回/撤回、快照。
- 外部分享（可开关）、电子签适配（厂商未定）、Agent（可开关）。

**不纳入**：框架合同、订单、批量、外部 ERP/财务、移动端、SSO、历史数据迁移、多语言 UI。批量节点仅配置占位。

### 13.2 里程碑（相对工期建议，不构成承诺）

| 里程碑 | 相对工期 | 交付 | 退出标准 |
| --- | --- | --- | --- |
| M0 基础 | 2 周 | 工程骨架、DB 迁移、认证、组织/角色/成员、文件、审计、Outbox | 登录/权限/文件/审计可用；单元测试通过 |
| M1 起草与评审 | 4 周 | 合同创建/模板/上传/表单/草稿/版本/比对；评审轮次/意见/定稿/新轮次/完成；留言 | 单合同可完成起草→评审完成；关键 AC 可演示 |
| M2 审批/签署/归档/履约 | 4 周 | 审批办理/退回/撤回/加签/转交/抄送；线下/电子签署；线上/电子归档；履约计划/记录/结束 | 全链路可走通（电子签用沙箱/Mock） |
| M3 内容库与后台 | 4 周 | 模板/条款/范本；字段/表单；合同类型/履约类型；相对方 | 管理员可配置；模板授权/字段联动可演示 |
| M4 流程引擎与外部分享 | 4 周 | 主流程/四类规则/匹配/取人/会签/或签/条件/退回/撤回/快照；外部分享；Agent | 规则可配置生效；外部隔离通过安全测试 |
| M5 加固与 UAT | 3 周 | 性能/安全/兼容/可观测；缺陷修复；UAT | 阻断缺陷=0；P0/P1 AC 通过；压测达标（按 Q8） |
| M6 灰度与上线 | 2 周 | 试点组织、监控、回滚演练、文档 | 灰度指标正常；回滚演练通过 |

> 工期为设计建议，依赖团队规模与外部厂商；需在项目计划中确认。

### 13.3 依赖与分工

| 依赖 | 需要 | 影响 | 责任 |
| --- | --- | --- | --- |
| 电子签厂商/沙箱 | 协议、证书、回调、测试账号 | 电子签分支无法端到端 | 采购/集成 |
| 邮件服务 | 发件域、模板、退信 | 外部分享邀请 | 运维 |
| 文件预览 | LibreOffice/OCR | 预览 AC 降级下载 | 技术/运维 |
| Agent | 接口、模型、样本 | FR-03 无法验收 | 算法/技术 |
| 相对方数据源 | 接口、字段、匹配 | 一键填入/风险 | 数据/业务 |
| 安全/法务 | 分享/审计/隐私评审 | 上线阻塞 | 安全/法务 |
| 产品 | Q1–Q8 裁决 | 范围/状态/金额/阈值 | 产品负责人 |

### 13.4 初始化与迁移顺序

**当前为新系统，无历史业务数据迁移**。初始化按以下顺序，任一步失败则停止并修复，不跳步：

| 步骤 | 内容 | 校验 | 回滚 |
| --- | --- | --- | --- |
| 1 | 组织树（公司/部门） | 无环、路径正确、负责人有效 | 删除/停用新增组织 |
| 2 | 角色/权限 | 编码唯一、权限点存在 | 删除新增角色 |
| 3 | 成员/账号/组织归属 | 登录名/邮箱/手机号唯一；组织有效；`sys_member_org` 至少一条 `ACTIVE` 才可起草；至多一个主组织 | 删除/停用成员；回滚组织归属 |
| 4 | 数据项/字段/表单 | 字段类型合法、ID/编码唯一、表单发布 | 停用/删除草稿 |
| 5 | 合同类型/履约类型 | 父子、编码唯一、可用类型 | 停用/删除 |
| 6 | 模板/条款/范本 | 分类、授权、发布、字段绑定 | 停用/删除草稿 |
| 7 | 主流程/阶段规则 | 图校验、匹配预览、发布 | 停用/回滚版本 |
| 8 | 系统参数/功能开关 | 值合法、默认关闭 | 恢复默认 |
| 9 | 试点数据 | 合成数据、权限 | 清理/标记 |

**若未来迁移历史合同**（本期不承诺）：

1. 字段映射表 + 样本校验；
2. 合同主数据/版本/文件分批导入；
3. 参与人/ACL 重建；
4. 历史流程只读快照（不重建运行实例）；
5. 对账（数量、金额、文件哈希）；
6. 灰度只读 → 可写；
7. 保留旧系统只读期。

### 13.5 兼容与数据库变更

| 变更类型 | 策略 |
| --- | --- |
| 新增字段 | 先加 nullable/默认值；代码兼容旧值；不回填可空 |
| 新增表（`sys_member_org`、`biz_change_file`） | 建表 → 回填 → 校验 → 切读 → 观察一个版本后清理旧路径；新表必须带唯一/部分唯一索引 |
| 成员组织从单列迁移 | 若预发布库存在 `sys_member.org_id`：①建 `sys_member_org`；②按 `org_id` 回填 `is_primary=true,status='ACTIVE'`；③代码双写一个版本（写成员时同步关联表）；④校验每成员至多一个主组织；⑤切读关联表；⑥N+1 版本删除 `sys_member.org_id`（本期新系统无此列，直接按 ①③⑤ 执行） |
| 变更文件版本迁移 | 若预发布库已有 `biz_change_file` 无 `change_version_id`：①按变更单各建 `v1`；②回填全部文件到 `v1`；③置 `NOT NULL`；④历史已提交变更单标记版本 `SUBMITTED`；⑤校验文件行数与版本归属 |
| 变更版本草稿唯一索引 | 若预发布库同一变更单存在多个 `DRAFT`：①按 `version_no/created_at` 保留最新一个为 `DRAFT`；②其余置 `IMMUTABLE` 并写迁移审计（不删除文件）；③`CREATE UNIQUE INDEX CONCURRENTLY uk_chv_draft ON biz_change_version(change_order_id) WHERE status='DRAFT'`；④校验每个变更单 `DRAFT` ≤1。回滚：`DROP INDEX CONCURRENTLY uk_chv_draft`，但已修正状态不回退，需人工审计 |
| 重命名字段 | 新增列 + 双写 + 回填 + 切换读 + 删除旧列（跨版本） |
| 删除字段 | 先停用/停止写入；保留 ≥1 个版本；确认无读后删除 |
| 枚举新增 | 旧客户端忽略；服务端兼容 |
| 枚举删除 | 禁止；只停用 |
| 索引 | `CREATE INDEX CONCURRENTLY`；避免锁表 |
| 大表变更 | 分区/在线工具；避开高峰 |
| 配置 | 版本化；发布新版本；回滚生成新版本 |

- 迁移脚本向前兼容一个版本（N 与 N-1 可共存），支持滚动发布。
- 破坏性变更必须单独发布，不与功能发布同批。
- 数据修复脚本需可重入、可审计、有 dry-run。

### 13.6 发布切换

#### 13.6.1 功能开关

| 开关 | 默认 | 说明 |
| --- | --- | --- |
| `feature.batch` | off | 批量起草/评审/审批；关闭时菜单隐藏/`ERR-5090` |
| `feature.framework_contract` | off | 框架合同（未实现） |
| `feature.order_draft` | off | 订单起草（未实现） |
| `feature.external_share` | off | 外部分享；需安全评审后开启 |
| `feature.esign` | off | 电子签；厂商配置后开启 |
| `feature.agent` | off | Agent 辅助 |
| `feature.smart_review` | off | 智能审查（如后续接入） |
| `feature.counterparty_sync` | off | 相对方一键填入/风险 |
| `feature.preview` | on | 预览；失败降级下载 |

> `feature.*` 是部署级总开关；`sys_config_param` 中的 `*_enabled`（如 `external_share_enabled`、`esign_enabled`）是组织级业务开关。两者取与：任一关闭则入口隐藏/接口 `ERR-5090`。

#### 13.6.2 灰度顺序

```mermaid
flowchart LR
  A[内部测试组织] --> B[试点组织 1]
  B --> C[试点组织 2-3]
  C --> D[全量]
  A -->|指标异常| R[回滚]
  B -->|指标异常| R
  C -->|指标异常| R
  D -->|指标异常| R
```

- 每阶段观察 ≥3 个工作日（建议）：错误率、P95、待办积压、电子签失败、审计缺口、用户反馈。
- 进入下一阶段条件：无 P0/P1 缺陷；核心指标达标；回滚演练通过。
- 外部评审/电子签先在试点组织开启，验证隔离与回传。

#### 13.6.3 发布顺序

1. 数据库迁移（兼容）。
2. 配置发布（表单/流程/模板）。
3. 后端 API（滚动/蓝绿）。
4. Worker/Scheduler（与 API 兼容）。
5. 前端静态资源（CDN 刷新）。
6. 功能开关按组织开启。
7. 监控/告警确认。

### 13.7 回滚与恢复路径

| 层 | 回滚 | 恢复路径 | 注意 |
| --- | --- | --- | --- |
| 功能开关 | 关闭开关 | 重新开启需重新验证 | 不删除数据 |
| 前端 | 回滚静态版本 | CDN 切回 | 兼容旧 API |
| API | 蓝绿切回上一版本 | 保留新版本实例 | 数据库需兼容 |
| Worker | 回滚镜像 | 停止消费 → 切回 → 恢复 | Outbox 不丢 |
| 配置 | 回滚到上一发布版本（新版本） | 管理员重新发布 | 在途实例不受影响 |
| 数据库 | 优先修复/补偿，不轻易恢复 | PITR/备份恢复 | 恢复会丢失恢复点后数据；需业务确认 |
| 文件 | 对象版本化回滚 | 恢复旧版本 | 引用/哈希校验 |
| 电子签 | 关闭开关；订单保留 | 对账/人工重试 | 不伪造完成 |

**回滚触发条件（建议）**：

- 5xx >2% 持续 5 分钟；
- 核心接口 P95 > 基线 2 倍持续 10 分钟；
- 合同状态/实例不一致 >0 且无法自动修复；
- 电子签回调验签失败/重复归档；
- 数据越权/分享泄露；
- 审计缺失关键事件。

**恢复顺序**：

1. 停止流量/关闭开关；
2. 保护现场（日志/快照/审计）；
3. 判断是代码、配置、数据还是外部依赖；
4. 代码/配置回滚优先；数据修复需备份 + dry-run；
5. 恢复后跑一致性巡检、对账、补偿 Outbox；
6. 记录事故报告与改进项。

#### 13.7.1 本轮模型变更的切换顺序与恢复路径

| 变更 | 上线顺序 | 回滚/恢复 | 数据影响 |
| --- | --- | --- | --- |
| R1-01 `sys_member_org` | ①建表/索引 → ②回填（预发布库从 `sys_member.org_id`）→ ③发布 `MemberOrgService` 双读校验 → ④切读关联表 → ⑤发布组织选择器与 `X-Org-Id` → ⑥观察一个版本后停写旧列 | 关闭组织切换前端 → API 回退上一版本（仍读关联表）→ 保留表与数据；不删表、不回滚已创建合同的 `org_id` | 新增归属/主组织；历史合同归属不变 |
| R1-04 `biz_change_file.change_version_id` | ①加 nullable 列 → ②按变更单建 `v1` 并回填 → ③置 `NOT NULL` → ④发布版本查询接口 → ⑤切换详情页读当前版本 | API 回退上一版本（忽略新列）；列保留；不删除已回填版本 | 历史文件归入 v1；不重写文件哈希 |
| R1-05 变更签署状态 | 先发布后端状态机（CH-08..CH-09A）→ 再发布前端状态展示 → 最后开放变更签署入口 | 关闭变更签署入口；已存在实例按新状态机继续，不回退状态；必要时人工按审计修正 | 仅状态与实例，无文件重写 |
| R1-02 意见更新 | 后端先支持 `UPDATE_OPINION` → 前端再显示“更新意见” | 关闭更新入口；已更新意见保留历史，不回滚 | 仅意见/历史 |
| R1-03 `allow_partial` 守卫 | 先发布服务端守卫 → 再发布办理页字段显隐 → 最后开放配置开关 | 关闭配置开关即拒绝部分完成；已产生记录保留 | 不改历史记录/累计 |
| R2-01 变更重提 CH-02A / `uk_chv_draft` | ①发布 CH-02A 服务与 `POST /changes/{id}/versions`（入口默认关闭）→ ②按 §13.5 清理同一变更单多个 `DRAFT` → ③`CREATE UNIQUE INDEX CONCURRENTLY uk_chv_draft` → ④发布前端重提入口 → ⑤观察一个版本 | 关闭重提入口；`DROP INDEX CONCURRENTLY uk_chv_draft`；已创建的 vN 保留为历史，不回退状态；误建需人工按审计修正 | 新增 DRAFT 版本；v1..vN-1 文件行与哈希不变；不回写原合同 |

> 以上均为**设计建议**；未执行迁移、发布或回滚演练。R1-01/R1-04/R2-01 的 DDL 必须可重入（`IF NOT EXISTS`/存在性检查），失败时停止后续步骤并按 §13.7 恢复。

### 13.8 上线检查清单

| 类别 | 检查 |
| --- | --- |
| 数据 | 迁移完成；索引/分区；备份可用；恢复演练 |
| 配置 | 组织/角色/成员；字段/表单；类型；模板；流程；开关 |
| 权限 | 角色矩阵；数据范围；外部分享关闭；管理员最小权限 |
| 集成 | 电子签沙箱/生产证书；邮件；预览；Agent；数据源 |
| 监控 | 仪表盘；告警；trace；审计 |
| 安全 | 越权/分享/文件/回调测试；渗透高危修复 |
| 性能 | 压测达标；容量余量；慢查询 |
| 回滚 | 开关/镜像/配置/DB 方案；演练 |
| 文档 | 操作手册、运维手册、应急联系人 |
| 验收 | P0/P1 AC 执行记录；人工验收签字 |

### 13.9 归档与 PR 边界

- 本节点只交付工作区根目录 `design.md`，不推送仓库、不创建 PR、不合并 `main`。
- `requirement.md`、`design.md`、`review.md`、`delivery.md` 由交付节点归档到 `docs/requirement-1/`，并按主分支合并队列规则创建/复用工作分支 PR。
- 归档前需完成独立评审与人工验收；PR 候选 SHA、检查结果、合并提交由交付/合并节点记录。
- 当前仓库 `test` 为空基线；本设计不写业务代码，不声称已构建或已部署。

---

## 14. D14 风险与待确认（Q1–Q8 逐条映射）

### 14.1 Q1–Q8 设计与决策映射

> “设计默认”均为**未确认假设**，只用于让设计可落地；不是产品确认，也不是验收依据。状态一律为“待产品确认”。

#### Q1 框架合同、订单、批量能力

| 项 | 内容 |
| --- | --- |
| 原文 | “框架合同、订单起草、批量起草与批量评审、批量审批的用户操作和验收范围。” |
| 设计默认（未确认） | 核心链路 MVP；框架/订单/批量不纳入本期验收；主流程保留批量节点占位且 `enabled=false`；接口返回 `ERR-5090` |
| 设计响应 | §1.2、§6.1、§10.2、§13.1、§15 |
| 若改变的影响 | 需新增框架协议/订单/额度实体、批量选择与逐条结果、批量权限与性能；状态机/接口/表扩展 |
| 决策人 | 产品负责人 + 业务负责人 |
| 最晚决策点 | design 评审前 |
| 状态 | 待产品确认（DEC-01） |

#### Q2 变更资格、文本/表单合并、重提状态

| 项 | 内容 |
| --- | --- |
| 原文 | “哪些合同有资格发起变更，变更完成后如何合并法律文本和表单字段，审批后拒绝或重提的精确状态枚举。” |
| 设计默认（未确认） | 变更资格默认 `SIGN_COMPLETED`/`ARCHIVING`/`ARCHIVED`/`PERFORMING`；`SUSPENDED` 仅允许 `TERMINATE`/`RESCIND` 的 `fast_track`；`PERFORMANCE_COMPLETED` 与终态默认禁止（待确认）；变更单独立编号/状态；法律文本作为独立变更文件关联，不替换原主文件；表单按字段级补丁合并；审批拒绝/撤回一律回 `REVIEW_COMPLETED`；重提须经 CH-02A 创建新版本、不原地修改已提交版本（设计内部一致性，不改业务口径）；直接审批且从未评审时以 `current_round_no=0` 标注“未评审” |
| 设计响应 | §5.1、§5.3（CT-13/14）、§5.10（CH-02A）、§4.2.2、§6.2.2、§7.4.3 |
| 若改变的影响 | 变更入口、版本合并、法务审计链、状态枚举与重提路径需重设计 |
| 决策人 | 产品负责人 + 法务/合规负责人 |
| 最晚决策点 | 状态机设计前（已在本稿给出默认，评审时确认） |
| 状态 | 待产品确认（DEC-02） |

#### Q3 流程匹配、在途影响、自动流转

| 项 | 内容 |
| --- | --- |
| 原文 | “多个流程同时命中或完全不匹配时的处理方式，流程或表单变更对在途合同的影响，以及节点自动/手动流转的实际触发点。” |
| 设计默认（未确认） | 规则匹配按“类型精确度 + 条件数量 + 显式优先级”评分；同分阻断；无匹配阻断；实例启动写快照，在途不随配置变更；节点完成时同步判定下一节点/条件，异步通知 |
| 设计响应 | §10.5、§10.7、§10.9、§6.9 |
| 若改变的影响 | 匹配算法、冲突处理、在途行为、配置校验与审计解释需调整 |
| 决策人 | 产品负责人 + 技术负责人 |
| 最晚决策点 | 流程引擎设计前（已在本稿给出默认，评审时确认） |
| 状态 | 待产品确认（DEC-03） |

#### Q4 签署退回与重提

| 项 | 内容 |
| --- | --- |
| 原文 | “签署章节的退回配置沿用了审批示例文案，需确认签署退回与重提的实际节点、角色和状态。” |
| 设计默认（未确认） | 拒绝/申请人撤回 → `PENDING_SIGN`，当前签署实例结束；选节点退回 → 同一实例内回到允许的签署节点（用印登记/签署信息），由目标节点重办；允许节点默认仅本阶段 |
| 设计响应 | §5.7（SG-06/07/08）、§6.5、§10.3.3 |
| 若改变的影响 | 签署状态机、待办、重提是否新建实例、允许节点清单需调整 |
| 决策人 | 产品负责人 + 签署业务负责人 |
| 最晚决策点 | 签署状态机设计前（已在本稿给出默认，评审时确认） |
| 状态 | 待产品确认（DEC-04） |

#### Q5 电子签、回传校验、验证码、智能审查

| 项 | 内容 |
| --- | --- |
| 原文 | “电子签平台厂商及异常重试、签署回传校验、外部分享验证码生成与有效期、智能审查披露与结果使用规则。” |
| 设计默认（未确认） | 厂商中立适配层；验签 + 事件 ID 幂等 + 文件哈希；重试 3 次 + 人工 + 对账；验证码 6 位数字/24h/5 次失败锁定；智能审查仅辅助、需用户确认、不自动改写 |
| 设计响应 | §11.2、§8.9、§10.3.3、§12.4 |
| 若改变的影响 | 集成契约、安全参数、合规披露、验收用例需调整 |
| 决策人 | 产品 + 技术 + 安全/法务 + 采购 |
| 最晚决策点 | 外部集成设计前（厂商可后置，契约需先定） |
| 状态 | 待产品确认（DEC-05） |

#### Q6 Agent 字段提取

| 项 | 内容 |
| --- | --- |
| 原文 | “Agent 字段提取的支持范围、准确率与测试样本，缺值、歧义或失败时如何提示，是否允许自动覆盖已有值，以及提交前的人工复核方式。” |
| 设计默认（未确认） | 仅结构化字段（文本/数字/日期/单选/金额/相对方名称）；逐项展示来源与置信度；默认不覆盖；必须人工确认；失败回退手工；不以单一准确率作为唯一门槛 |
| 设计响应 | §6.2.1、§11.5、§9.6 |
| 若改变的影响 | 提取范围、复核 UI、验收样本、模型接入需调整 |
| 决策人 | 产品负责人 + Agent/算法负责人 |
| 最晚决策点 | Agent 集成设计前 |
| 状态 | 待产品确认（DEC-06） |

#### Q7 税额、履约累计、结束限制、付款审批、提醒

| 项 | 内容 |
| --- | --- |
| 原文 | “税额计算公式和舍入规则、履约部分完成累计规则、完成与结束限制、付款审批条件和超期提醒频次单位。” |
| 设计默认（未确认） | 计划金额含税；税额 = ROUND(金额×税率÷(1+税率),2)；不含税=金额−税额；逐行舍入、尾差调最后一行；实际金额累计；累计≤100%；结束需确认，未完成需二次确认+原因；付款审批开关+规则触发；提醒按天 |
| 设计响应 | §5.9、§6.6、§9.3、§4.2.5 |
| 若改变的影响 | 金额展示、对账、履约完成判定、流程长度、提醒频率需调整 |
| 决策人 | 财务负责人 + 产品负责人 |
| 最晚决策点 | 履约/金额设计前（已在本稿给出默认，评审时确认） |
| 状态 | 待产品确认（DEC-07） |

#### Q8 文件、批量导入、删除影响、NFR

| 项 | 内容 |
| --- | --- |
| 原文 | “文件容量及格式限制、批量导入错误及重复处理口径、各类删除对关联数据的影响，以及性能、兼容性、安全和可用性验收指标。” |
| 设计默认（未确认） | 单文件 ≤100MB；PDF/DOC/DOCX/XLS/XLSX/PNG/JPG；ZIP ≤500MB；批量部分成功逐条返回；逻辑删除+引用阻止+保留期；NFR 采用 §10 默认值 |
| 设计响应 | §4.4、§4.6、§7.9、§12 |
| 若改变的影响 | 上传/导入/删除逻辑、容量规划、验收阈值需调整 |
| 决策人 | 产品 + 技术 + 安全/运维 |
| 最晚决策点 | 非功能设计前（已在本稿给出默认，评审时确认） |
| 状态 | 待产品确认（DEC-08） |

### 14.2 设计假设登记

| 编号 | 假设 | 关联 Q/A | 影响章节 | 若推翻的影响 |
| --- | --- | --- | --- | --- |
| DS-01 | 核心链路 MVP；批量/框架/订单仅占位 | Q1/A-01 | §1.2、§10.2、§13.1 | 范围/表/接口/工期扩展 |
| DS-02 | 已签署可变更；变更单独立；表单补丁；法律文本独立 | Q2/A-11 | §5.10、§6.2.2 | 变更模型/合并/审计链 |
| DS-03 | 评分匹配/同分阻断/无匹配阻断/快照 | Q3/A-12 | §10.5、§10.9 | 流程引擎行为 |
| DS-04 | 拒绝/撤回回待签署；选节点退回本阶段 | Q4 | §5.7 | 签署状态/待办 |
| DS-05 | 厂商中立/验签+幂等+哈希/6 位 24h 5 次/审查辅助 | Q5/A-14 | §11.2、§8.9 | 集成/安全参数 |
| DS-06 | Agent 结构化字段/不覆盖/逐项确认 | Q6/A-10 | §11.5 | 提取范围/复核 UI |
| DS-07 | 含税反算/逐行舍入/实际金额累计/确认结束/按天提醒 | Q7/A-17 | §5.9、§6.6 | 金额/履约/提醒 |
| DS-08 | 100MB 白名单/部分成功/逻辑删除+引用阻止/§10 指标 | Q8/A-05 | §4.4、§4.6、§12 | 文件/导入/删除/NFR |
| DS-09 | 单企业部署，非多租户 | Q8 | §2.8 | SaaS 化改造 |
| DS-10 | 编号 `HT-{orgCode}-{yyyyMM}-{6位}` | A-03 | §4.7 | 编号/迁移 |
| DS-11 | 电子签默认自动归档并跳过人工审核 | Q5 | §5.8、§6.5 | 电子归档合规 |
| DS-12 | 拒绝/撤回回评审完成；直接审批以 `current_round_no=0` 标注未评审 | Q2 | §5.3 | 回退/重提 |
| DS-13 | 履约结束需确认；未完成可结束但二次确认 | Q7 | §5.9 | 结束限制 |
| DS-14 | 同一原合同默认一个活动变更单 | Q2/A-11 | §4.2.2、§5.10 | 变更并发/合并 |
| DS-15 | 模板正文 DOCX/HTML；PDF 静态 | Q8 | §9.7 | 模板能力 |

### 14.3 风险登记

| 编号 | 风险 | 影响 | 缓解 | 责任 | 触发信号 |
| --- | --- | --- | --- | --- | --- |
| R-01 | 范围蔓延（框架/订单/批量） | 工期/质量 | 以 Q1 锁定 MVP；开关隔离；批量独立迭代 | 产品 | 需求新增未走变更 |
| R-02 | 流程规则组合爆炸/冲突 | 在途行为不一致 | 评分+同分阻断+发布校验+快照+匹配预览 | 产品/技术 | 冲突告警增加 |
| R-03 | 动态表单/模板联动复杂 | 渲染/校验/版本问题 | 字段 ID 驱动、类型锁定、schema 快照、回归用例 | 技术 | 字段绑定缺陷 |
| R-04 | 电子签厂商未定 | 集成返工 | 适配层+契约测试+沙箱+能力声明 | 技术/采购 | 厂商变更 |
| R-05 | 外部分享泄露 | 合规/信任 | 内外隔离、验证码、限流、审计、渗透 | 安全 | 异常访问/越权 |
| R-06 | 金额/税额口径不一致 | 对账争议 | 页面标注口径、统一舍入、样例对账、配置化 | 财务/产品 | 金额差异 |
| R-07 | 权限过粗/过细 | 越权/不可用 | 五层矩阵、默认拒绝、越权测试、管理员代办审计 | 产品/技术 | 403 异常/越权 |
| R-08 | 缺少原始手册/历史数据 | 需求遗漏 | 人工确认、原型走查、裁决优先 | 产品 | 需求歧义 |
| R-09 | NFR 未定 | 无法验收 | Q8 前给基线；压测/安全测试 | 技术/运维 | 指标缺失 |
| R-10 | 角色兼任导致待办混乱 | 漏办/重复办 | 按节点实例+处理人生成；权限矩阵；转交 | 产品/技术 | 待办重复/积压 |
| R-11 | 自研流程引擎复杂 | 缺陷/延期 | 明确语义、状态机测试、快照、校验、运维工具 | 技术 | 流程卡住/冲突 |
| R-12 | 数据迁移/兼容 | 上线失败 | 新系统不迁移；expand-contract；回滚演练 | 技术 | 迁移失败 |
| R-13 | 并发/重复提交 | 重复实例/待办 | 唯一索引+乐观锁+幂等+条件更新 | 技术 | 409/重复记录 |
| R-14 | 审计缺失/被篡改 | 合规风险 | 同事务写入、只追加权限、分区、导出审计 | 安全/技术 | 审计缺口 |
| R-15 | 用户采纳/操作复杂 | 效率低/绕过 | 任务中心直达、默认值、批量、可用性走查 | 产品 | 活跃度/投诉 |

### 14.4 待定的技术设计问题（DQ）

| 编号 | 问题 | 当前处理 | 需要谁决策 | 最晚 |
| --- | --- | --- | --- | --- |
| DQ-01 | 电子签厂商/协议/证书 | 适配层，厂商未定 | 采购+技术+安全 | 集成开发前 |
| DQ-02 | Office 预览组件/转换资源 | LibreOffice 方案，未压测 | 技术+运维 | M2 前 |
| DQ-03 | 全文检索是否上 OpenSearch | MVP 用 PG trigram | 技术 | 数据量达阈值前 |
| DQ-04 | 是否多租户 SaaS | 单企业，预留 tenant_id | 产品+架构 | 上线前 |
| DQ-05 | ORM/SQL 框架 | MyBatis | 技术 | M0 |
| DQ-06 | Redis 集群/哨兵 | 主从/哨兵 | 运维 | M0 |
| DQ-07 | 在线文档编辑（Word/OnlyOffice） | DOCX 占位符 + HTML | 产品+技术 | M3 前 |
| DQ-08 | 批量能力是否后续实现 | 占位 | 产品 | Q1 确认后 |

### 14.5 与 `decisions.md` 的对齐

| 裁决编号 | 当前状态 | 本文落地 | 复核结论 |
| --- | --- | --- | --- |
| D-（无） | 当前无已生效裁决 | 不引用任何“已确认”业务口径 | 不适用 |

- 若后续出现 `D-01..D-nn`，本文按“裁决优先”更新：先改受影响章节（状态机/流程/金额/权限/范围），再更新 §15 追踪矩阵，并在本节逐条记录“裁决编号 → 影响章节 → 落地状态”。
- 不得删除历史裁决，不得把未确认推断写成“已确认”。
- 评审如发现本文与已生效裁决冲突，应按裁决复核；如本文与需求原文冲突但已有裁决，以裁决为准，只在 `review.md` 记“裁决风险提示”。

### 14.6 评审关注点（供独立评审）

1. 是否每个 FR 都有可执行落点，而非“支持”。
2. 状态机是否有未定义迁移/终态/并发漏洞。
3. 流程匹配、会签/或签、无人处理、退回/撤回是否可判定。
4. 权限五层是否覆盖列表/详情/字段/外部。
5. 电子签/邮件/Agent 失败是否可观测、可重试、不伪造。
6. 金额/税额/履约累计是否口径明确、舍入一致。
7. 表/接口是否足以联调；是否有未定义字段/错误码。
8. 是否把 Q1–Q8 默认误写成确认；是否泄露凭据/绝对路径。

---

## 15. D15 追踪矩阵

### 15.1 FR → 设计章节 / 模块 / 接口 / 表 / 验证点

| FR | 设计章节 | 模块/服务 | 主要接口 | 主要表 | 验证点（对应 AC 范围） |
| --- | --- | --- | --- | --- | --- |
| FR-01 新合同发起与文件准备 | §2.6.1、§3.2、§4.2.1、§4.2.2、§6.2.1、§7.4.1、§8.4、§9.1–9.6 | contract-drafting / `ContractCreationService`、`MemberOrgService`、`TemplateAuthService`、`FileService` | `GET /auth/me`、`POST /contracts`、`GET /templates`、`POST /files/presign-upload`、`POST /contracts/{id}/files` | `sys_member_org`、`biz_contract`、`biz_contract_version`、`biz_contract_file`、`cfg_template`、`sys_file_object` | 组织显隐/切换（`orgIds`/`X-Org-Id`）、模板检索/预览、上传、附件缺省、提交防重（AC-01-01..08） |
| FR-02 起草详情/表单/草稿 | §2.6.1、§4.2.2、§5.3（CT-02）、§6.2.1、§7.5.2、§9.5–9.6 | contract-drafting / `ContractFormService`、`DraftConcurrencyService`、`TemplateRenderer` | `GET/PATCH /contracts/{id}`、`GET/PUT /contracts/{id}/form`、`POST /contracts/{id}/files/from-template` | `biz_contract`、`biz_contract_form_data`、`biz_contract_version`、`biz_contract_file` | 编辑器/表单切换、字段回显、替换主文件、草稿重开、版本冲突（AC-02-01..08） |
| FR-03 Agent 辅助 | §6.2.1、§7.4.2、§11.5 | contract-drafting / `AgentDraftAssistService`、Agent 适配 | `POST /agent/intents`、`POST /agent/extractions`、`POST /agent/extractions/{id}/apply` | `biz_contract`、`biz_contract_form_data`、`biz_agent_extraction`、`sys_audit_log` | 意图识别、变更意图、模板指定、提取确认、不覆盖、超时回退（AC-03-01..07） |
| FR-04 合同变更 | §3.2、§4.2.2、§4.3.1、§5.10、§6.2.2、§7.4.3 | contract-change / `ChangeAppService`、`ChangeMergeService`、`ChangeVersionService` | `GET /contracts/{id}/change-eligibility`、`POST /changes`、`PUT /changes/{id}`、`GET /changes/{id}/versions`、`GET /changes/{id}/versions/{versionId}/files`、`POST /changes/{id}/versions`、`POST /changes/{id}/submit` | `biz_change_order`、`biz_change_version`、`biz_change_file`、`biz_contract`、`biz_contract_version` | 名称/编号检索、方式切换保留、表单变更无文件、变更文件按版本回查、原合同主文件不变、审批拒绝后 CH-02A 重提（AC-04-01..07；重提路径无独立 AC，见 V-R2-01） |
| FR-05 评审发起/待办 | §2.6.2、§3.2、§5.5、§6.3、§7.4.4、§10.3.1 | contract-review / `ReviewAppService`、`ReviewRoundService`、`WorkflowRuntime` | `POST /contracts/{id}/reviews`、`GET /reviews/{roundId}` | `biz_review_round`、`biz_review_participant`、`wf_task`、`sys_todo` | 入口、预设回显、待办、无评审人拦截、重复发起（AC-05-01..07） |
| FR-06 评审协作/意见/进程 | §3.2、§5.5、§6.3、§7.4.4、§8.6、§9、§11.10 | contract-review / `ReviewOpinionService`、`ReviewCommentService`、`ClauseSearchService`、`SmartReviewService` | `POST /reviews/{roundId}/unlock-edit`、`POST/PUT opinions`、`POST/GET comments`、`GET /clause-search`、`POST /smart-review`、`POST /remind` | `biz_review_opinion`、`biz_review_opinion_history`、`biz_review_comment`、`biz_smart_review_suggestion` | 无意见、解锁编辑、催办、增删评审人、留言/@/仅看相关、条款检索、审查建议（AC-06-01..08） |
| FR-07 外部分享 | §4.2.3、§6.3、§7.4.5、§8.9、§11.3 | contract-review / `ReviewShareService`、`ExternalReviewSessionService` | `POST /contracts/{id}/review-shares`、`POST /public/review-shares/{token}/verify`、`PUT public contract/form`、`GET/POST public opinions/comments` | `biz_review_share`、`biz_review_share_session`、`biz_review_share_access_log` | 只读/编辑、验证码、内外隔离、意见更新、邮件失败（AC-07-01..08） |
| FR-08 定稿/新轮次/完成 | §3.2、§5.5、§6.3、§7.5.3、§10.3.1 | contract-review / `ReviewRoundService` | `POST /reviews/{roundId}/finalize`、`/next-round`、`/complete` | `biz_review_round`、`biz_contract_version`、`wf_task` | 全员/任意时刻、文件来源互斥、轮次+1、完成状态（AC-08-01..08） |
| FR-09 审批发起/决策 | §2.6.3、§3.2、§5.6、§6.4、§7.4.6、§10.3.2 | contract-approval / `ApprovalAppService`、`ApprovalMatchService` | `POST /contracts/{id}/approvals`、`POST /approvals/{id}/tasks/{taskId}/approve`、`POST /approvals/{id}/tasks/{taskId}/reject` | `biz_approval_instance`、`wf_task`、`wf_action_log` | 匹配、待办、通过/拒绝、拒绝回退、重提（AC-09-01..07） |
| FR-10 审批流转/查看 | §3.2、§5.6、§6.4、§7.4.6、§8.5、§8.8 | contract-approval / `ApprovalActionService`、`ApprovalFormGuard` | `return/transfer/add-sign/cc/withdraw`、`PUT /approvals/{id}/form`、`GET/POST /approvals/{id}/comments`、`GET /compare` | `biz_approval_action`、`biz_approval_cc`、`biz_stage_comment`、`wf_node_instance` | 转交/加签/退回/撤回、表单权限、比对、并发（AC-10-01..09） |
| FR-11 签署发起/办理 | §2.6.4、§3.2、§5.7、§5.10、§6.2.2、§6.5、§7.4.7、§10.3.3、§11.2 | contract-sign-archive / `SignAppService`、`SealRegistrationService`、`EsignSubmissionService` | `POST /contracts/{id}/signs`、`GET/POST /changes/{id}/signs`、`POST /signs/{id}/seal-registration`、`POST /signs/{id}/esign-submit`、`GET/POST /signs/{id}/comments` | `biz_sign_instance`、`biz_sign_party`、`biz_seal_registration`、`biz_stage_comment`、`biz_esign_order` | 线下用印、电子签、拒绝/撤回/退回、变更单待签署回退与重发、重复提交（AC-11-01..07） |
| FR-12 线上/电子归档 | §2.6.5、§3.2、§5.8、§6.5、§7.4.7、§11.2 | contract-sign-archive / `ArchiveAppService`、`AutoArchiveService`、`EsignCallbackService` | `POST /contracts/{id}/archives`、`GET /archives/{id}`、`POST /archives/{id}/remind`、`POST /archives/{id}/retry`、`POST /integrations/esign/callback/{provider}` | `biz_archive_instance`、`biz_archive_file`、`biz_esign_callback` | 归档文件必填、待办、自动归档、重复回调、未签署拦截（AC-12-01..07） |
| FR-13 归档审核流转 | §3.2、§5.8、§6.5、§7.4.7、§8.5、§10.7.7 | contract-sign-archive / `ArchiveActionService` | `approve/add-sign/cc/transfer/return`、`GET /archives/{id}/process` | `biz_archive_action`、`wf_node_instance`、`sys_message` | 前/后加签、会签/或签、抄送无待办、转交、退回（AC-13-01..08） |
| FR-14 履约计划/发起 | §3.2、§5.9、§6.6、§7.4.8、§9.3 | contract-performance / `PerformancePlanService`、`PerformanceCalculator` | `POST /contracts/{id}/performance/plans`、`POST /contracts/{id}/performance/start` | `biz_performance_plan`、`biz_performance_type`、`biz_performance_case` | 税额联动、比例合计、归档后可发起、重复发起（AC-14-01..07） |
| FR-15 履约办理/结束 | §3.2、§5.9、§6.6、§6.8、§7.4.8、§9.3 | contract-performance / `PerformanceRecordService`、`PerformanceFinishService` | `POST records`、`POST complete`、`POST batch-complete`、`POST finish` | `biz_performance_record`、`biz_performance_plan`、`biz_performance_case`、`biz_performance_type` | 部分完成开关/理由、累计、单项/批量、结束（AC-15-01..07） |
| FR-16 模板库 | §3.2、§4.2.6、§6.7、§7.4.9、§9.11 | content-library / `TemplateAppService`、`TemplatePublishService`、`TemplateAuthService` | `POST /templates`、`publish/disable`、`auth/attachments`、`import` | `cfg_template`、`cfg_template_version`、`cfg_template_auth`、`cfg_template_attachment` | 三种新增、授权、附件、禁用、历史、批量下载（AC-16-01..07） |
| FR-17 模板正文/字段联动 | §3.2、§6.7、§7.4.9、§9.7–9.9 | content-library / `TemplateRenderService` | `POST /templates/{id}/field-bindings`、`GET /templates/{id}/preview` | `cfg_template_field_binding`、`cfg_clause_usage`、`cfg_field` | 同字段联动、就地创建、相对方子字段、金额格式、预览（AC-17-01..07） |
| FR-18 条款库 | §3.2、§4.2.6、§6.7、§7.4.9、§9.12 | content-library / `ClauseAppService`、`ClauseImportExportService` | `GET/POST/PUT/DELETE /clauses`、`copy/batch-status/usage/import/export` | `cfg_clause`、`cfg_clause_version`、`cfg_clause_usage` | 字段绑定、使用/版本、复制、批量启停、导入导出、引用删除（AC-18-01..08） |
| FR-19 范本库/转模板 | §3.2、§4.2.6、§6.7、§7.4.9 | content-library / `SampleAppService` | `POST /samples`、`to-template`、`batch-download/delete` | `cfg_sample`、`cfg_sample_category`、`cfg_template` | 分类/创建、替换文件、转模板、下载范围、批量删除（AC-19-01..07） |
| FR-20 成员/组织/角色 | §3.2、§4.2.1、§4.3、§6.8、§7.4.10、§8.2、§8.4 | admin-foundation / `MemberAppService`、`MemberOrgService`、`OrgAppService`、`RoleAppService` | `/admin/members`、`/admin/members/{id}/orgs`、`/admin/orgs`、`/admin/roles` | `sys_member`、`sys_member_org`、`sys_org`、`sys_role`、`sys_member_role` | 公司/部门/角色、成员多组织与主组织、成员激活、离职恢复、组织启停、角色筛选、引用（AC-20-01..08） |
| FR-21 内外部相对方 | §3.2、§4.2.7、§6.8、§7.4.10、§11.7 | admin-foundation / `CounterpartyAppService` | `/admin/counterparties`、`sync`、`risk-check`、`qualifications` | `cfg_counterparty`、`cfg_counterparty_qualification`、`cfg_counterparty_sync_log` | 资质文件、一键填入、风险单条/批量、无匹配（AC-21-01..06） |
| FR-22 合同类型/履约类型 | §3.2、§4.2.7、§5.9、§6.6、§6.8、§7.4.10、§9.3 | admin-foundation / `ContractTypeAppService`、`PerformanceTypeAppService` | `/admin/contract-types`、`/admin/performance-types` | `cfg_contract_type`、`biz_performance_type`、`biz_performance_type_contract_type` | 子级父级锁定、批量默认、部分完成开关与理由、可用类型、删除引用（AC-22-01..08） |
| FR-23 表单/字段池 | §4.2.7、§6.8、§7.4.10、§9.2–9.6 | form-engine / `FormAdminService`、`FieldAdminService`、`FormDataValidator` | `/admin/data-items`、`/admin/fields`、`/admin/forms` | `cfg_data_item`、`cfg_field`、`cfg_form`、`cfg_form_group`、`cfg_form_field` | 数字格式、ID/类型锁定、字段范围、拖拽排序、多数据项（AC-23-01..08） |
| FR-24 主流程/编辑器 | §6.9、§7.4.10、§10.2、§10.4 | workflow / `MainProcessService`、`WorkflowValidator` | `/admin/main-processes/{id}`、`/admin/workflows` | `wf_definition` | 节点保存、允许删除状态、启停、默认节点、图校验（AC-24-01..06） |
| FR-25 评审规则/节点 | §6.9、§7.4.10、§10.3.1、§10.5、§10.6 | workflow / `StageRuleService`、`RuleMatcher`、`AssigneeResolver` | `/admin/workflows`、`preview-match` | `wf_definition`、`biz_review_round`、`biz_review_participant` | 会签/或签、指定/表单取人、邀请范围、附件定稿、新轮次、定稿后编辑、复制（AC-25-01..08） |
| FR-26 审批流程/表单权限 | §6.9、§7.4.10、§10.3.2、§10.5–10.8 | workflow / `WorkflowRuntime`、`ApprovalFormGuard` | `/admin/workflows`、`preview-match`、审批办理 | `wf_definition`、`wf_node_field_policy`、`biz_approval_instance` | 条件命中/不命中、自动跳过、空处理人停留/指派、撤回、只读、默认视图、自动通过、退回目标与重提交（AC-26-01..09） |
| FR-27 签署流程/电子签 | §6.9、§7.4.10、§10.3.3、§11.2 | workflow + sign / `SignFlowService`、`EsignProvider` | `/admin/workflows`、`POST /signs`、`esign-submit` | `wf_definition`、`biz_sign_instance`、`biz_esign_order` | 两类分支、处理人、无人、厂商触发、定位、顺序、静默、启停、网关校验（AC-27-01..09） |
| FR-28 归档流程/审核节点 | §6.9、§7.4.10、§10.3.4、§10.4 | workflow + archive / `ArchiveFlowService` | `/admin/workflows`、`POST /archives` | `wf_definition`、`biz_archive_instance`、`biz_archive_action` | 匹配、开始→审核→结束、处理人、会签/或签、无人、表单、撤回/退回、条件自动通过、删除（AC-28-01..09） |

### 15.2 AC 父项 → 验证层与设计锚点

> `AC-01..AC-28` 是 `requirement.md` 的父级验收项，分别由 `AC-xx-yy` 子项全集覆盖；下表给出**验证层**（UI/API/Job）与设计锚点。所有 AC **均未执行**。

| AC | 关键可观察 | 验证层 | 设计锚点 | 依赖 |
| --- | --- | --- | --- | --- |
| AC-01 | 组织显隐/切换、模板/上传、附件、提交 | UI + API | §6.2.1、§7.5.1、§9.11 | Q1/Q8 |
| AC-02 | 编辑器/表单、字段回显、替换、草稿、冲突 | UI + API | §6.2.1、§7.5.2、§9.6 | Q8 |
| AC-03 | 意图、变更、模板、提取、确认、超时 | UI + API | §6.2.1、§11.5 | Q6 |
| AC-04 | 原合同检索、方式切换、表单变更、主文件不变 | UI + API | §5.10、§6.2.2 | Q2 |
| AC-05 | 入口、预设、待办、重复发起 | UI + API | §5.5、§6.3、§10.3.1 | Q3 |
| AC-06 | 无意见、解锁、催办、增删评审人、留言 | UI + API | §5.5、§6.3、§8.6 | Q3/Q5 |
| AC-07 | 只读/编辑、验证码、隔离、邮件 | UI + API + 安全 | §6.3、§8.9、§11.3 | Q5/Q8 |
| AC-08 | 全员/任意时刻、文件互斥、轮次+1、完成 | UI + API | §5.5、§6.3、§10.3.1 | Q2/Q3 |
| AC-09 | 匹配、待办、通过/拒绝、重提 | UI + API | §5.6、§6.4、§10.5 | Q2/Q3 |
| AC-10 | 转交/加签/退回/撤回、表单、比对、并发 | UI + API | §5.6、§6.4、§8.5 | Q2/Q3 |
| AC-11 | 线下/电子、拒绝/撤回/退回、重复提交 | UI + API | §5.7、§6.5、§11.2 | Q4/Q5 |
| AC-12 | 线上文件、待办、自动归档、重复回调 | UI + API + Job | §5.8、§6.5、§11.2 | Q5/Q8 |
| AC-13 | 前/后加签、会签/或签、抄送、转交、退回 | UI + API | §5.8、§6.5、§10.7.7 | Q3 |
| AC-14 | 税额联动、比例、归档后发起、重复 | UI + API | §5.9、§6.6、§9.3 | Q7 |
| AC-15 | 部分完成理由、累计、单项/批量、结束 | UI + API | §5.9、§6.6 | Q7 |
| AC-16 | 三种新增、授权、附件、禁用、历史、下载 | UI + API | §6.7、§9.11 | Q1/Q8 |
| AC-17 | 字段联动、相对方、金额、预览 | UI + API | §6.7、§9.7–9.9 | Q6/Q8 |
| AC-18 | 绑定、使用/版本、复制、批量、导入导出 | UI + API | §6.7、§9.12 | Q8 |
| AC-19 | 创建、替换、转模板、下载、批量删除 | UI + API | §6.7 | Q8 |
| AC-20 | 组织/角色/成员、离职恢复、筛选 | UI + API | §6.8、§8.4 | Q8 |
| AC-21 | 资质、一键填入、风险、批量 | UI + API | §6.8、§11.7 | Q5/Q8 |
| AC-22 | 父级锁定、批量默认、部分完成、可用类型 | UI + API | §6.8、§9.3 | Q1/Q7 |
| AC-23 | 数字格式、ID/类型锁定、字段范围、排序 | UI + API | §6.8、§9.2–9.6 | Q8 |
| AC-24 | 节点保存、允许删除、启停、默认节点、图校验 | UI + API | §10.2、§10.4 | Q1/Q3 |
| AC-25 | 会签/或签、取人、邀请、附件定稿、新轮次、复制 | UI + API | §10.3.1、§10.5–10.6 | Q3 |
| AC-26 | 匹配、跳过、空处理人、撤回、只读、视图、自动通过、退回 | UI + API | §10.3.2、§10.5–10.8 | Q3 |
| AC-27 | 分支、处理人、无人、厂商、定位、顺序、静默、启停 | UI + API | §10.3.3、§11.2 | Q4/Q5 |
| AC-28 | 匹配、开始→审核→结束、处理人、会签/或签、无人、表单、撤回/退回、自动通过 | UI + API | §10.3.4、§10.4 | Q3 |

### 15.2.1 子 AC 索引（213 条）

> 下表逐条列出 `requirement.md` 的 213 个 `AC-xx-yy`，给出所属 FR、设计锚点、验证层与状态。子 AC 的具体前置/操作/预期以 `requirement.md` §7 为准；设计锚点为该 FR 的核心设计章节，子项共享；**所有 AC 均未执行**。

| AC | 所属 FR | 设计锚点 | 验证层 | 状态 |
| --- | --- | --- | --- | --- |
| AC-01-01 | FR-01 | §6.2.1/§7.4.1/§9.11 | UI+API | 未执行（测试规格） |
| AC-01-02 | FR-01 | §4.2.1/§6.2.1/§7.4.1/§8.4/§9.11 | UI+API | 未执行（测试规格） |
| AC-01-03 | FR-01 | §6.2.1/§7.4.1/§9.11 | UI+API | 未执行（测试规格） |
| AC-01-04 | FR-01 | §6.2.1/§7.4.1/§9.11 | UI+API | 未执行（测试规格） |
| AC-01-05 | FR-01 | §6.2.1/§7.4.1/§9.11 | UI+API | 未执行（测试规格） |
| AC-01-06 | FR-01 | §6.2.1/§7.4.1/§9.11 | UI+API | 未执行（测试规格） |
| AC-01-07 | FR-01 | §6.2.1/§7.4.1/§9.11 | UI+API | 未执行（测试规格） |
| AC-01-08 | FR-01 | §6.2.1/§7.4.1/§9.11 | UI+API | 未执行（测试规格） |
| AC-02-01 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-02-02 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-02-03 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-02-04 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-02-05 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-02-06 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-02-07 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-02-08 | FR-02 | §6.2.1/§7.5.2/§9.6 | UI+API | 未执行（测试规格） |
| AC-03-01 | FR-03 | §6.2.1/§11.5 | UI+API | 未执行（测试规格） |
| AC-03-02 | FR-03 | §6.2.1/§11.5 | UI+API | 未执行（测试规格） |
| AC-03-03 | FR-03 | §6.2.1/§11.5 | UI+API | 未执行（测试规格） |
| AC-03-04 | FR-03 | §6.2.1/§11.5 | UI+API | 未执行（测试规格） |
| AC-03-05 | FR-03 | §6.2.1/§11.5 | UI+API | 未执行（测试规格） |
| AC-03-06 | FR-03 | §6.2.1/§11.5 | UI+API | 未执行（测试规格） |
| AC-03-07 | FR-03 | §6.2.1/§11.5 | UI+API | 未执行（测试规格） |
| AC-04-01 | FR-04 | §5.10/§6.2.2 | UI+API | 未执行（测试规格） |
| AC-04-02 | FR-04 | §4.2.2/§4.3.1/§5.10/§6.2.2/§7.4.3 | UI+API | 未执行（测试规格） |
| AC-04-03 | FR-04 | §5.10/§6.2.2 | UI+API | 未执行（测试规格） |
| AC-04-04 | FR-04 | §5.10/§6.2.2 | UI+API | 未执行（测试规格） |
| AC-04-05 | FR-04 | §5.10/§6.2.2 | UI+API | 未执行（测试规格） |
| AC-04-06 | FR-04 | §4.2.2/§4.3.1/§5.10/§6.2.2/§7.4.3 | UI+API | 未执行（测试规格） |
| AC-04-07 | FR-04 | §5.10/§6.2.2 | UI+API | 未执行（测试规格） |
| AC-05-01 | FR-05 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-05-02 | FR-05 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-05-03 | FR-05 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-05-04 | FR-05 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-05-05 | FR-05 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-05-06 | FR-05 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-05-07 | FR-05 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-06-01 | FR-06 | §5.5/§6.3/§11.10 | UI+API | 未执行（测试规格） |
| AC-06-02 | FR-06 | §5.5/§6.3/§11.10 | UI+API | 未执行（测试规格） |
| AC-06-03 | FR-06 | §5.5/§6.3/§11.10 | UI+API | 未执行（测试规格） |
| AC-06-04 | FR-06 | §5.5/§6.3/§11.10 | UI+API | 未执行（测试规格） |
| AC-06-05 | FR-06 | §5.5/§6.3/§11.10 | UI+API | 未执行（测试规格） |
| AC-06-06 | FR-06 | §5.5/§6.3/§7.4.4/§7.7 | UI+API | 未执行（测试规格） |
| AC-06-07 | FR-06 | §5.5/§6.3/§11.10 | UI+API | 未执行（测试规格） |
| AC-06-08 | FR-06 | §5.5/§6.3/§11.10 | UI+API | 未执行（测试规格） |
| AC-07-01 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-07-02 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-07-03 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-07-04 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-07-05 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-07-06 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-07-07 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-07-08 | FR-07 | §6.3/§8.9/§11.3 | UI+API+安全 | 未执行（测试规格） |
| AC-08-01 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-08-02 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-08-03 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-08-04 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-08-05 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-08-06 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-08-07 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-08-08 | FR-08 | §5.5/§6.3 | UI+API | 未执行（测试规格） |
| AC-09-01 | FR-09 | §5.6/§6.4 | UI+API | 未执行（测试规格） |
| AC-09-02 | FR-09 | §5.6/§6.4 | UI+API | 未执行（测试规格） |
| AC-09-03 | FR-09 | §5.6/§6.4 | UI+API | 未执行（测试规格） |
| AC-09-04 | FR-09 | §5.6/§6.4 | UI+API | 未执行（测试规格） |
| AC-09-05 | FR-09 | §5.6/§6.4 | UI+API | 未执行（测试规格） |
| AC-09-06 | FR-09 | §5.6/§6.4 | UI+API | 未执行（测试规格） |
| AC-09-07 | FR-09 | §5.6/§6.4 | UI+API | 未执行（测试规格） |
| AC-10-01 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-02 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-03 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-04 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-05 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-06 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-07 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-08 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-10-09 | FR-10 | §5.6/§6.4/§8.5 | UI+API | 未执行（测试规格） |
| AC-11-01 | FR-11 | §5.7/§6.5/§11.2 | UI+API | 未执行（测试规格） |
| AC-11-02 | FR-11 | §5.7/§6.5/§11.2 | UI+API | 未执行（测试规格） |
| AC-11-03 | FR-11 | §5.7/§5.10/§6.2.2/§6.5/§7.4.7/§11.2 | UI+API | 未执行（测试规格） |
| AC-11-04 | FR-11 | §5.7/§5.10/§6.2.2/§6.5/§7.4.7/§11.2 | UI+API | 未执行（测试规格） |
| AC-11-05 | FR-11 | §5.7/§6.5/§11.2 | UI+API | 未执行（测试规格） |
| AC-11-06 | FR-11 | §5.7/§6.5/§11.2 | UI+API | 未执行（测试规格） |
| AC-11-07 | FR-11 | §5.7/§6.5/§11.2 | UI+API | 未执行（测试规格） |
| AC-12-01 | FR-12 | §5.8/§6.5/§11.2 | UI+API+Job | 未执行（测试规格） |
| AC-12-02 | FR-12 | §5.8/§6.5/§11.2 | UI+API+Job | 未执行（测试规格） |
| AC-12-03 | FR-12 | §5.8/§6.5/§11.2 | UI+API+Job | 未执行（测试规格） |
| AC-12-04 | FR-12 | §5.8/§6.5/§11.2 | UI+API+Job | 未执行（测试规格） |
| AC-12-05 | FR-12 | §5.8/§6.5/§11.2 | UI+API+Job | 未执行（测试规格） |
| AC-12-06 | FR-12 | §5.8/§6.5/§11.2 | UI+API+Job | 未执行（测试规格） |
| AC-12-07 | FR-12 | §5.8/§6.5/§11.2 | UI+API+Job | 未执行（测试规格） |
| AC-13-01 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-13-02 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-13-03 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-13-04 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-13-05 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-13-06 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-13-07 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-13-08 | FR-13 | §5.8/§6.5/§10.7.7 | UI+API | 未执行（测试规格） |
| AC-14-01 | FR-14 | §5.9/§6.6/§9.3 | UI+API | 未执行（测试规格） |
| AC-14-02 | FR-14 | §5.9/§6.6/§9.3 | UI+API | 未执行（测试规格） |
| AC-14-03 | FR-14 | §5.9/§6.6/§9.3 | UI+API | 未执行（测试规格） |
| AC-14-04 | FR-14 | §5.9/§6.6/§9.3 | UI+API | 未执行（测试规格） |
| AC-14-05 | FR-14 | §5.9/§6.6/§9.3 | UI+API | 未执行（测试规格） |
| AC-14-06 | FR-14 | §5.9/§6.6/§9.3 | UI+API | 未执行（测试规格） |
| AC-14-07 | FR-14 | §5.9/§6.6/§9.3 | UI+API | 未执行（测试规格） |
| AC-15-01 | FR-15 | §5.9/§6.6 | UI+API | 未执行（测试规格） |
| AC-15-02 | FR-15 | §5.9/§6.6/§6.8/§7.4.8 | UI+API | 未执行（测试规格） |
| AC-15-03 | FR-15 | §5.9/§6.6 | UI+API | 未执行（测试规格） |
| AC-15-04 | FR-15 | §5.9/§6.6 | UI+API | 未执行（测试规格） |
| AC-15-05 | FR-15 | §5.9/§6.6 | UI+API | 未执行（测试规格） |
| AC-15-06 | FR-15 | §5.9/§6.6 | UI+API | 未执行（测试规格） |
| AC-15-07 | FR-15 | §5.9/§6.6 | UI+API | 未执行（测试规格） |
| AC-16-01 | FR-16 | §6.7/§9.11 | UI+API | 未执行（测试规格） |
| AC-16-02 | FR-16 | §6.7/§9.11 | UI+API | 未执行（测试规格） |
| AC-16-03 | FR-16 | §6.7/§9.11 | UI+API | 未执行（测试规格） |
| AC-16-04 | FR-16 | §6.7/§9.11 | UI+API | 未执行（测试规格） |
| AC-16-05 | FR-16 | §6.7/§9.11 | UI+API | 未执行（测试规格） |
| AC-16-06 | FR-16 | §6.7/§9.11 | UI+API | 未执行（测试规格） |
| AC-16-07 | FR-16 | §6.7/§9.11 | UI+API | 未执行（测试规格） |
| AC-17-01 | FR-17 | §6.7/§9.7–9.9 | UI+API | 未执行（测试规格） |
| AC-17-02 | FR-17 | §6.7/§9.7–9.9 | UI+API | 未执行（测试规格） |
| AC-17-03 | FR-17 | §6.7/§9.7–9.9 | UI+API | 未执行（测试规格） |
| AC-17-04 | FR-17 | §6.7/§9.7–9.9 | UI+API | 未执行（测试规格） |
| AC-17-05 | FR-17 | §6.7/§9.7–9.9 | UI+API | 未执行（测试规格） |
| AC-17-06 | FR-17 | §6.7/§9.7–9.9 | UI+API | 未执行（测试规格） |
| AC-17-07 | FR-17 | §6.7/§9.7–9.9 | UI+API | 未执行（测试规格） |
| AC-18-01 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-18-02 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-18-03 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-18-04 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-18-05 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-18-06 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-18-07 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-18-08 | FR-18 | §6.7/§9.12 | UI+API | 未执行（测试规格） |
| AC-19-01 | FR-19 | §6.7 | UI+API | 未执行（测试规格） |
| AC-19-02 | FR-19 | §6.7 | UI+API | 未执行（测试规格） |
| AC-19-03 | FR-19 | §6.7 | UI+API | 未执行（测试规格） |
| AC-19-04 | FR-19 | §6.7 | UI+API | 未执行（测试规格） |
| AC-19-05 | FR-19 | §6.7 | UI+API | 未执行（测试规格） |
| AC-19-06 | FR-19 | §6.7 | UI+API | 未执行（测试规格） |
| AC-19-07 | FR-19 | §6.7 | UI+API | 未执行（测试规格） |
| AC-20-01 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-20-02 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-20-03 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-20-04 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-20-05 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-20-06 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-20-07 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-20-08 | FR-20 | §6.8/§8.4 | UI+API | 未执行（测试规格） |
| AC-21-01 | FR-21 | §6.8/§11.7 | UI+API | 未执行（测试规格） |
| AC-21-02 | FR-21 | §6.8/§11.7 | UI+API | 未执行（测试规格） |
| AC-21-03 | FR-21 | §6.8/§11.7 | UI+API | 未执行（测试规格） |
| AC-21-04 | FR-21 | §6.8/§11.7 | UI+API | 未执行（测试规格） |
| AC-21-05 | FR-21 | §6.8/§11.7 | UI+API | 未执行（测试规格） |
| AC-21-06 | FR-21 | §6.8/§11.7 | UI+API | 未执行（测试规格） |
| AC-22-01 | FR-22 | §6.8/§9.3 | UI+API | 未执行（测试规格） |
| AC-22-02 | FR-22 | §6.8/§9.3 | UI+API | 未执行（测试规格） |
| AC-22-03 | FR-22 | §6.8/§9.3 | UI+API | 未执行（测试规格） |
| AC-22-04 | FR-22 | §6.8/§9.3 | UI+API | 未执行（测试规格） |
| AC-22-05 | FR-22 | §5.9/§6.6/§6.8 | UI+API | 未执行（测试规格） |
| AC-22-06 | FR-22 | §6.8/§9.3 | UI+API | 未执行（测试规格） |
| AC-22-07 | FR-22 | §6.8/§9.3 | UI+API | 未执行（测试规格） |
| AC-22-08 | FR-22 | §6.8/§9.3 | UI+API | 未执行（测试规格） |
| AC-23-01 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-23-02 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-23-03 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-23-04 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-23-05 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-23-06 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-23-07 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-23-08 | FR-23 | §6.8/§9.2–9.6 | UI+API | 未执行（测试规格） |
| AC-24-01 | FR-24 | §10.2/§10.4 | UI+API | 未执行（测试规格） |
| AC-24-02 | FR-24 | §10.2/§10.4 | UI+API | 未执行（测试规格） |
| AC-24-03 | FR-24 | §10.2/§10.4 | UI+API | 未执行（测试规格） |
| AC-24-04 | FR-24 | §10.2/§10.4 | UI+API | 未执行（测试规格） |
| AC-24-05 | FR-24 | §10.2/§10.4 | UI+API | 未执行（测试规格） |
| AC-24-06 | FR-24 | §10.2/§10.4 | UI+API | 未执行（测试规格） |
| AC-25-01 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-25-02 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-25-03 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-25-04 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-25-05 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-25-06 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-25-07 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-25-08 | FR-25 | §10.3.1/§10.5–10.6 | UI+API | 未执行（测试规格） |
| AC-26-01 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-02 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-03 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-04 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-05 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-06 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-07 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-08 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-26-09 | FR-26 | §10.3.2/§10.5–10.8 | UI+API | 未执行（测试规格） |
| AC-27-01 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-02 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-03 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-04 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-05 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-06 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-07 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-08 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-27-09 | FR-27 | §10.3.3/§11.2 | UI+API | 未执行（测试规格） |
| AC-28-01 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-02 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-03 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-04 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-05 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-06 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-07 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-08 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |
| AC-28-09 | FR-28 | §10.3.4/§10.4 | UI+API | 未执行（测试规格） |

### 15.2.2 返工补充验证点（R1-01..R1-05、R2-01）

> 以下为设计修改对应的**补充测试规格**，用于复评定位；尚未执行，不构成测试或验收证据。不新增 `AC-xx-yy` 编号，避免与需求基线冲突。

| 编号 | 关联 AC | 前置 | 操作 | 预期（可观察） | 设计锚点 |
| --- | --- | --- | --- | --- | --- |
| V-R1-01-a | AC-01-02 / AC-20-02 | 同一成员归属组织 A、B，A 为主组织 | 登录后打开起草页 | 返回 `orgs=[A,B]`、`primaryOrgId=A`，显示组织选择器 | §6.2.1、§8.2、§8.4 |
| V-R1-01-b | AC-01-02 | 同上；模板 T 仅授权 B | 切换到 B 选用 T；再切回 A | B 下 T 可选；A 下 T 不可选并提示重选，已上传附件保留 | §6.2.1、§9.11 |
| V-R1-01-c | AC-01-02 | 同上 | 在 B 下提交合同 | `biz_contract.org_id=B`；ACL 含 `ORG:B READ` | §4.3、§6.2.1、§8.4 |
| V-R1-01-d | AC-20-02 | 同上 | 查询数据库并尝试设置第二个主组织 | 成员有多条 `sys_member_org`；第二个主组织被 `uk_member_primary` 拒绝 | §4.3 |
| V-R1-02-a | AC-06-06 | 评审人首次提交意见 | 再次 `PUT` 更新同一意见 | 200；进程显示最新内容；历史 +1；任务仍 `DONE` 且未重复创建 | §5.5.2、§6.3、§7.4.4 |
| V-R1-02-b | AC-06-06 / AC-08 | 本轮已定稿（无论正文编辑开关） | 再次 `PUT` 更新意见 | 拒绝（`ERR-4221`/`ERR-4094`），意见不变 | §5.3、§5.5.2 |
| V-R1-03-a | AC-15-02 / AC-22-05 | 履约类型 `allow_partial=false` | 提交 50% 登记；再提交 100% | 50% 被拒（`ERR-4232`）；100% 成功；办理页无理由字段 | §5.9、§6.6、§6.8 |
| V-R1-03-b | AC-15-02 | `allow_partial=true` | 提交 50% 无理由；再填理由提交 | 第一次拒绝（`ERR-4230`）；第二次成功且累计/记录一致 | §5.9、§6.6 |
| V-R1-04-a | AC-04-02 / AC-04-06 | 变更单 v1 含附件 A 并提交，审批拒绝后为 `REVIEW_COMPLETED` | 经 CH-02A 创建 v2，删除 A、新增 B 并提交；分别查询 v1/v2 | v1 仍返回 A（哈希/显示名不变）；v2 返回 B；原合同主文件版本不变 | §4.2.2、§4.3.1、§5.10 CH-02A、§6.2.2 |
| V-R1-04-b | AC-04-02 | v1 为 DRAFT，含 A | 切换变更方式再切回 | A 仍在；`inactive_for_type` 在切回后为 false；无删除 | §5.10、§6.2.2 |
| V-R1-05-a | AC-11-03 / AC-11-04 | 变更单审批通过 | 发起签署 | 变更单 `PENDING_SIGN`，签署实例 `PENDING`；原合同状态不变 | §5.10 |
| V-R1-05-b | AC-11-03 | 同上，已开始办理 | 拒绝并填原因；另建一例办理后撤回 | 变更单回 `PENDING_SIGN`，签署实例 `REJECTED/WITHDRAWN`，原因可查 | §5.10、§5.7 |
| V-R1-05-c | AC-11-04 | 拒绝/撤回后 | 重新发起签署 | 新签署实例 `PENDING`；旧实例保留；同一变更单无两个活动实例 | §5.10、§7.4.7 |
| V-R2-01-a | AC-04-06（重提路径） | 变更单 v1 含附件 A，审批中 | 审批拒绝/撤回 | 变更单 `REVIEW_COMPLETED`；原审批实例 `REJECTED/WITHDRAWN` 保留；当前版本仍为 v1；直接 `PUT /changes/{id}` 返回 `ERR-4221` | §5.10 CH-07、§6.2.2 |
| V-R2-01-b | AC-04-02/06（重提路径） | 同上 | `POST /changes/{id}/versions` 带 `If-Match` | 200；`changeStatus=DRAFT`、`currentVersionId=v2`、`versionNo=2`、`versionStatus=DRAFT`；v1 文件集合/哈希/显示名不变；原合同主文件版本不变 | §5.10 CH-02A、§7.4.3 |
| V-R2-01-c | AC-04-06（重提路径） | v2 已创建 | 删除 A、新增 B，`POST /changes/{id}/submit` | v2 置 `SUBMITTED`；新阶段实例（评审或审批，按主流程）`version_id=v2`；`GET .../versions/v1/files` 仍返回 A；无“活动实例引用 v1、当前版本 v2” | §5.10 CH-03、§6.2.2、§7.4.3 |
| V-R2-01-d | 跨阶段规则（重提路径） | 变更单处于 `APPROVING`/`SIGNING`/`ARCHIVING` 且存在活动实例 | 调用 `POST /changes/{id}/versions` | 拒绝 `ERR-4092`；不创建 vN、不改变 `current_version_id`/状态；活动实例仍引用原版本 | §5.10 CH-02A、§5.11、§7.4.3 |
| V-R2-01-e | 重提路径 | 同一 `Idempotency-Key` 并发调用两次；再用不同 key 调用一次 | 两次同 key 请求只生成一个 v2；不同 key 返回 `ERR-4094`；无 v3 | 幂等/并发契约成立 | §5.11、§7.4.3 |
| V-N07-a | AC-04-05（fast-track） | 中止合同 `fast_track=true` 的终止/解除审批通过 | 连续调用生效两次（同 key 与不同 key） | 第一次 `EFFECTIVE`；同 key 返回当前状态；不同 key `ERR-4228`；表单补丁/原合同状态只应用一次 | §5.10 CH-14、§6.2.2 |

### 15.3 跨功能异常覆盖

| 异常 | 设计落点 | 可观察行为 |
| --- | --- | --- |
| EX-G-01 并发办理 | §5.11、§7.6 | 仅一人成功；另一人 `ERR-4091`；状态只推进一次 |
| EX-G-02 重复提交 | §5.11、§7.6 | 幂等返回首次结果；不重复实例/待办 |
| EX-G-03 处理人离职/停用/移除 | §8.5、§6.8 | 任务保持 PENDING 但办理失败；管理员转交；不静默推进 |
| EX-G-04 组织调整 | §2.8、§8.4 | 新请求按新组织；历史合同归属不变 |
| EX-G-05 文件失败/超限 | §4.4、§7.9、§11.6 | 明确提示；保留表单；不生成半成品 |
| EX-G-06 外链过期/撤销/验证码错 | §6.3、§8.9、§7.10 | 统一 `ERR-4100`；不泄露存在性；限流 |
| EX-G-07 电子签延迟/重复/伪造 | §11.2、§11.8 | 保持待回传；事件去重；验签失败拒绝并审计 |
| EX-G-08 流程无匹配/冲突 | §10.5 | 阻止发起；无空实例；候选/分数可解释 |
| EX-G-09 配置在途变更/停用 | §10.9 | 在途按快照；新发起按新配置 |
| EX-G-10 权限回收 | §8.13 | 下一次请求拒绝；待办需重新指派 |
| EX-G-11 被引用删除 | §4.6、§8.8 | 阻止并返回引用位置；或仅停用 |
| EX-G-12 金额/比例精度 | §5.9、§9.3 | 统一精度/舍入；超范围拦截；不出现负税额/比例>100% |
| EX-G-13 事务/外部超时 | §2.7、§11.8 | 业务回滚；外发记录保留；明确失败 |
| EX-G-14 附件被删/失效 | §4.4、§6.2.1 | 提示失效；预览/比对降级下载；不返回空白成功 |
| EX-G-15 删除在途合同 | §4.6、§5.3 | 阻止；提示先完成/终止；终止需原因/权限 |
| EX-G-16 邮件/消息失败 | §11.3、§11.4 | 业务不回滚；记录失败可重试；用户可见 |
| EX-G-17 外部用户越权 | §8.9、§7.10 | 服务端拒绝；不泄露存在性；安全审计 |
| EX-G-18 重复发起阶段 | §5.11、§10.7 | 有活动实例时阻止；已完成阶段不可重复 |

### 15.4 NFR / Q / 假设覆盖

| 项 | 覆盖 |
| --- | --- |
| NFR-01–14 | §12.1–12.9 逐项映射；数值为建议，未压测 |
| Q1–Q8 | §14.1 逐条：原文、默认、响应章节、影响、决策人、最晚决策点、状态 |
| A-01–A-28 | §1.5 引用；§14.2 DS 映射；未确认处标注 |
| R-01–R-15 | §14.3 风险与缓解 |
| 外部依赖 | §11 全部适配层；未定厂商不虚构 |
| 证据边界 | §0.2、§1.7、§13.9；未声称实现/测试/验收 |

### 15.5 覆盖自检

| 检查项 | 结果 | 证据 |
| --- | --- | --- |
| D1 目标/范围/假设/约束/与 PRD 差异 | 是 | §1.1–1.7 |
| D2 架构/分层/部署/选型/7 条时序 | 是 | §2.1–2.9 |
| D3 聚合/实体/值对象/关系/不变量 | 是 | §3.1–3.6 |
| D4 表清单/字段/主外键/唯一/索引/文件/审计/软删 | 是 | §4.1–4.10 |
| D5 状态/事件/守卫/动作/终态/子状态机/并发 | 是 | §5.1–5.12 |
| D6 8 域模块/职责/服务/事务/依赖/页面/旅程 | 是 | §6.1–6.15 |
| D7 REST 清单/请求响应/分页/错误/幂等/并发/权限 | 是 | §7.1–7.10 |
| D8 RBAC+数据+节点+字段+分享/矩阵/审计 | 是 | §8.1–8.13 |
| D9 数据项/字段/表单/类型/编码/锁定/模板/附件 | 是 | §9.1–9.14 |
| D10 主流程/四类规则/匹配/取人/会签/或签/无人/条件/退回/撤回/快照 | 是 | §10.1–10.12 |
| D11 电子签/邮件/消息/Agent/文件/数据源/失败矩阵 | 是 | §11.1–11.10 |
| D12 性能/容量/可用性/安全/兼容/可观测/备份 | 是 | §12.1–12.11 |
| D13 MVP/里程碑/依赖/迁移/切换/回滚/恢复 | 是 | §13.1–13.9 |
| D14 Q1–Q8 逐条映射/风险/假设/裁决对齐 | 是 | §14.1–14.6 |
| D15 FR/AC/异常/覆盖率追踪 | 是 | §15.1–15.6（含 213 条子 AC 索引 + §15.2.2 返工验证点） |

### 15.6 未覆盖与待补充（明确声明）

| 项 | 原因 | 后续 |
| --- | --- | --- |
| 原始操作手册逐条核对 | 工作区未提供 | 产品补充后核对 |
| 电子签厂商接口/错误码 | 厂商未定 | 采购/技术选型后补适配器契约 |
| Agent 准确率/样本 | 未提供 | Q6 决策后补 |
| 外部相对方数据源字段 | 未提供 | 数据源接入时补 |
| 压测/安全测试结果 | 未执行 | 测试节点执行并记录 |
| 线上验收 | 未进行 | 人工验收节点 |
| 历史数据迁移 | 不纳入本期 | 若有旧系统，另立迁移设计 |
| 批量/框架/订单 | 不纳入 MVP | Q1 决策后扩展 |

---

## 附录 A. 设计决策登记（DD）

| 编号 | 决策 | 理由 | 影响 | 状态 |
| --- | --- | --- | --- | --- |
| DD-01 | 模块化单体 | 降低分布式事务/联调成本；域边界清晰可拆 | 需包边界与模块测试 | 设计采用 |
| DD-02 | PostgreSQL 16 | JSONB/部分唯一索引/跳过锁队列 | 运维/移植成本 | 设计采用 |
| DD-03 | 自研声明式流程运行时 | 精确匹配需求语义与快照；避免 BPMN 扩展 | 需自建校验/运维 | 设计采用 |
| DD-04 | 表单 JSONB + 投影 | 灵活 + 可查询 | 需投影一致性 | 设计采用 |
| DD-05 | 通用 `wf_*` + 阶段表 | 统一任务/节点；阶段语义独立 | 关联复杂度 | 设计采用 |
| DD-06 | ACL 投影表 | 列表性能/权限一致 | 事件驱动更新 | 设计采用 |
| DD-07 | Outbox + Worker | 简单可观测；至少一次+幂等 | 需重试/死信 | 设计采用 |
| DD-08 | 文件对象与业务文件分离 | 复用/版本/审计 | 关联表增多 | 设计采用 |
| DD-09 | 合同主状态 + 变更单独立 | 避免状态覆盖；保留主阶段 | 需派生“已变更” | 设计采用 |
| DD-10 | 电子签厂商中立 SPI | 可替换；不锁定厂商 | 适配器开发 | 设计采用 |
| DD-11 | React 18 + TS + Ant Design | 生态/组件/画布 | 前端规范 | 设计采用 |
| DD-12 | 配置发布即版本 + 实例快照 | 在途可复现/可审计 | 存储/迁移 | 设计采用 |
| DD-13 | 金额 BigDecimal/字符串传输 | 避免浮点误差 | 前后端约定 | 设计采用 |
| DD-14 | 外部分享独立会话 | 内外隔离/可撤销 | 额外会话表 | 设计采用 |
| DD-15 | 审计与业务同事务 | 不漏记 | 事务稍长 | 设计采用 |

## 附录 B. 设计假设登记（DS）

见 §14.2。摘要：DS-01 范围、DS-02 变更、DS-03 匹配、DS-04 签署退回、DS-05 电子签/分享、DS-06 Agent、DS-07 金额/履约、DS-08 文件/NFR、DS-09 单企业、DS-10 编号、DS-11 电子归档、DS-12 回退、DS-13 履约结束、DS-14 变更并发、DS-15 模板正文。

> 所有 DS 均为**未确认设计假设**，不构成裁决；若与 `decisions.md` 的已生效裁决冲突，以裁决为准。

## 附录 C. 页面清单与路由

见 §6.12（PAGE-01–PAGE-34）。路由为设计建议，最终以前端实现为准；页面权限由路由 meta + 服务端双重校验。

## 附录 D. 文档自检与变更记录

### D.1 与任务书第 8 节 15 项要求对照

| 要求 | 本文位置 | 自检 |
| --- | --- | --- |
| 1 设计目标/范围/假设/约束/与 PRD 差异 | §1 | 通过 |
| 2 总体架构/分层/部署/选型/关键时序 | §2 | 通过（7 条时序） |
| 3 领域模型/聚合/实体/值对象/关系/不变量 | §3 | 通过（30 条不变量） |
| 4 数据模型/表/字段/主外键/唯一/索引/文件/审计/软删 | §4 | 通过（92 张表 + 核心 DDL；含 `sys_member_org`/`biz_change_file`） |
| 5 状态机/枚举/事件/守卫/动作/终态/子状态机/并发 | §5 | 通过（合同 39 条迁移；评审含 CT-06A/RR-02A；签署/变更含拒绝/撤回/重发；变更重提 CH-02A；6 个子状态机） |
| 6 模块设计/8 域/职责/服务/事务/依赖 | §6 | 通过（含页面/旅程/前端） |
| 7 接口设计/REST/请求响应/分页/错误/幂等/并发/权限 | §7 | 通过（200+ 端点，含同一路径多方法） |
| 8 权限与审计/RBAC+数据+节点+字段+分享/矩阵/事件 | §8 | 通过 |
| 9 动态表单/字段池/模板/类型/编码/锁定/回显/附件 | §9 | 通过（19 种字段） |
| 10 流程配置/匹配/会签/或签/无人/条件/退回/撤回/快照 | §10 | 通过 |
| 11 外部集成/电子签/邮件/消息/Agent/文件/数据源 | §11 | 通过 |
| 12 非功能/性能/容量/可用/安全/兼容/可观测/备份 | §12 | 通过（未压测） |
| 13 分期/里程碑/依赖/迁移/灰度/回滚 | §13 | 通过 |
| 14 风险与待确认/Q1–Q8 逐条 | §14 | 通过 |
| 15 追踪矩阵/FR/AC/验证点 | §15 | 通过（28 FR + 28 AC 父项 + 213 子 AC + 18 异常） |

### D.2 质量自检

| 检查 | 结果 |
| --- | --- |
| 每个 FR 都有设计落点，不止“支持” | 是（§15.1） |
| 状态/权限/流程可判定 | 是（守卫/评分/矩阵/优先级） |
| 表结构可直接建表 | 核心表按 §4.3 依赖顺序可建；`biz_contract` 等跨组引用的 `cfg_*`/`sys_file_object` 需先按 §4.2 建表；执行前需 `CREATE EXTENSION pg_trgm`；其余表由 §4.2 生成 Flyway |
| 接口可直接联调 | 核心链路的方法/路径/请求响应/错误码/幂等/权限齐全；管理与批量接口以 §7.4 资源清单为准 |
| 未臆造厂商/字段/接口 | 是；未定处标假设/适配层 |
| 图表 Mermaid | 是（上下文/分层/部署/时序/状态/ER/流程/权限/灰度） |
| 术语与 PRD 一致 | 是；差异在 §1.6 标注 |
| UTF-8 Markdown | 是 |
| 只引用工作区文件 | 是（`requirement.md`、`decisions.md`、`docs/requirement-1/`） |
| 无绝对路径/凭据 | 是 |
| 未声称实现/测试/验收 | 是（§0.2、§12、§13.9） |
| 首轮评审 R1-01..R1-05 闭环 | 是（§0.6 索引、§15.2.2 验证点；仅设计修改，未执行验证） |
| 第 2 轮评审 R2-01 闭环 | 是（§0.6.6、§15.2.2 V-R2-01-a..e；状态图/CH 表/模块规则/API/追踪交叉一致；仅设计修改，未执行验证） |

### D.3 变更记录

| 版本 | 日期 | 变更 | 作者/来源 |
| --- | --- | --- | --- |
| v0.1 | 2026-12-08 | 依据 `requirement.md` v0.1 完成 D1–D15 详细设计；覆盖 28 FR、28 个 AC 父项与 213 条子 AC 索引、Q1–Q8 默认与决策请求；声明无已生效裁决、未实现/未验证 | 产品-方案设计节点 |
| v0.2 | 2026-12-08 | 按第 1 轮 `review.md` 修复 R1-01..R1-05：新增 `sys_member_org` 多组织权威模型与 `orgIds`/`X-Org-Id` 解析；拆分评审意见首次提交/更新（CT-06A/RR-02A）；`allow_partial` 进入履约办理守卫（`ERR-4232`/`ERR-4230`）；`biz_change_file` 增加 `change_version_id` 与版本生命周期；变更单签署补齐 `PENDING_SIGN`/拒绝/撤回/重发迁移与变更单-签署实例状态映射；同步章节、接口、错误码、迁移与追踪矩阵 | 产品-方案设计节点（返工） |
| v0.3 | 2026-12-08 | 按第 2 轮 `review.md` 修复 R2-01：新增 CH-02A `CREATE_CHANGE_VERSION`（别名 `REEDIT_CHANGE`，`REVIEW_COMPLETED → DRAFT`）及版本生命周期；明确 `POST /changes/{id}/versions` 请求/响应、状态效果、幂等/并发与错误码；补 `GET /changes/{id}/versions/{versionId}/files` 响应；新增 INV-36 与 §5.11 并发行；明确活动实例 `version_id=current_version_id` 与 v1/v2 一致性；同步 §6.2.2、§6.14 SC-05、§7.4.3、§15.1 FR-04、§15.2.2 V-R2-01/V-N07；收敛 N-07 fast-track 幂等分支；未新增业务口径，Q1–Q8 仍待产品确认 | 产品-方案设计节点（第 2 轮返工） |
