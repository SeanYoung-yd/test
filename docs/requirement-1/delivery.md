# MF3 合同管理系统 · 交付归档说明

| 项目 | 内容 |
| --- | --- |
| 平台工作项 | issue-1796701391409822454 |
| 需求 | MF3 合同管理系统 — 需求规格与详细设计（v0.2 决策落地修订） |
| 本节点 | 产品-交付归档（deliver） |
| 交付日期 | 2026-12-08 |
| 仓库 | `github:SeanYoung-yd/test`（本地 `./test`） |
| 工作分支 | `feature/requirement-1-20261208-0558` |
| 目标分支 | `main` |
| 基线 | `005eb23b0d4b8db2f6203432d6e22496e3bf720d`（`origin/main`，v0.1 文档归档合并提交） |
| 归档路径 | `test/docs/requirement-1/` |
| 归档内容提交 | `2a55a71257412145e599c74a6fd3fcd603f522db` |
| PR / MR | **已创建并合并**：PR #2，https://github.com/SeanYoung-yd/test/pull/2；合并提交 `fa384fdfb69a9499dcd31bff8f2903d9be31d8b5` |
| 合并到 `main` | **已合并**：PR #2 合并提交 `fa384fdfb69a9499dcd31bff8f2903d9be31d8b5` 已进入 `origin/main`；已核验提交祖先关系与归档文件哈希 |
| 上线 / 部署 | **不适用 / 未上线**（纯文档交付，无部署单元） |
| 验证等级 | 文档静态核对 + 独立评审门禁 **pass** + 人工门禁批准；**未实现、未构建、未执行数据库迁移/接口/浏览器/测试/压测/安全/UAT，未上线** |

> 本文件（工作区根目录）为**合并后终稿**。仓库内 `docs/requirement-1/delivery.md` 是合并前快照（提交 `68dd04e3c912a6b1189046c21803dd92bec973ac`），其中“截至本归档副本提交时未合并”为当时状态；合并证据以本终稿 §8.2 为准。

## 1. 交付结论

1. 本运行已完成 `requirement.md` v0.2、`design.md` v0.4、`review.md`（第 5 轮）、`decisions.md`（D-001..D-010）与 `delivery.md`（本文件）。四份被交付文档已按核对后的原文复制到 `test/docs/requirement-1/`，形成归档提交 `2a55a71`。
2. 独立评审结论为 **pass（无阻断）**：R4-01（合同 `REVIEW_COMPLETED` 首次审批与拒绝/撤回后重提的守卫拆分）与 R4-03（`CANCELLED` 默认不可见）均已按设计文本关闭；D-001..D-010 无未落地项；28 FR、213 条 FR AC、26 条 AC-D 在需求与设计两侧集合一致，二期 12 条标注一致。
3. 人工门禁已批准继续（`.agentflow/inputs/accept/decision.md`，原文“Approved by a human gate. 人工批准继续”）。该批准允许进入交付归档，**不**等于业务 UAT、实现验收或上线批准。
4. 工作分支已推送远端；PR #2 已创建并合并，合并提交 `fa384fdf…` 已进入 `origin/main`。归档副本中的全部 AC 仍是**未执行的测试规格**；本文件不把设计文本闭环写成“已实现/已测试/已验收”。
5. 本任务为**文档交付**，没有代码工程、`mr-body.md`、构建产物或可部署单元；因此不存在可引用的工程 PR/MR。PR #2 是文档归档 PR，不是代码合并请求。

## 2. 完成范围

### 2.1 已完成

| 范围 | 结果 | 产物 / 证据 |
| --- | --- | --- |
| 需求规格 v0.2 | 保留 v0.1 的 28 条 FR 与 213 条 FR AC，新增 26 条 `AC-D-*`；D-001..D-010 落入范围、状态机、FR/AC、NFR 与覆盖矩阵；一期/二期逐条标注 | `requirement.md` v0.2，2332 行 / 240,002 字节，SHA-256 `662bb776…` |
| 详细设计 v0.4 | D1–D15 共 15 章；按 D-001..D-010 更新架构、数据模型、状态机、接口、权限、错误码、NFR、迁移与 FR/AC 追踪矩阵；关闭 R4-01/R4-03 | `design.md` v0.4，6700 行 / 543,049 字节，SHA-256 `28fcf9dd…` |
| 独立评审 | 第 5 轮复评 **pass**；复核 D-001..D-010、28 FR/213 FR AC/26 AC-D/12 二期 AC、R1-01..R1-04、R2-01、R3-01、R4-01/R4-03 与 N-11..N-16 | `review.md`，217 行 / 37,332 字节，SHA-256 `b00e5466…` |
| 裁决台账 | D-001..D-010 原文照录、状态均为“已生效”；U-01..U-11 保留为未覆盖子项 | `decisions.md`，178 行 / 8,012 字节，SHA-256 `5ad65cd5…` |
| 人工门禁 | 批准继续进入交付归档 | `.agentflow/inputs/accept/decision.md`；原文见 §5.2 |
| 仓库归档 | `docs/requirement-1/requirement.md`、`design.md`、`review.md`、`decisions.md` 已提交；`delivery.md` 随本文件提交 | 归档提交 `2a55a71`；PR #2 |
| 分支与 PR | 工作分支已推送；PR #2 已创建，目标 `main` | `origin/feature/requirement-1-20261208-0558`；https://github.com/SeanYoung-yd/test/pull/2 |

### 2.2 明确未做

- 未编写或修改任何业务代码；工作区无业务工程、无依赖安装、无构建。
- 未创建数据库、未执行 DDL/Flyway 迁移、未准备测试数据。
- 未启动服务、未调用 REST 接口、未做浏览器端到端或外部分享验证。
- 未执行单元、集成、接口、UI、性能、安全、兼容性、可用性或备份恢复测试。
- 未执行产品业务验收、UAT、灰度或线上验收；未部署任何环境。
- 未修改 `main` 的既有历史提交；未直接向 `main` 推送。合并仅通过 GitHub PR 进行。

## 3. 交付物清单

### 3.1 工作区根目录（权威副本）

| 文件 | 版本 / 说明 | SHA-256 | 行数 | 字节 |
| --- | --- | --- | --- | --- |
| `requirement.md` | v0.2，REQ-MF3-001，D-001..D-010 决策落地修订稿 | `662bb7761957c25ec99aad8ef5ef5792ae83472551ad8dc08fc86b0480d18dd8` | 2332 | 240,002 |
| `design.md` | v0.4，DES-MF3-001，含 R4-01/R4-03 修复 | `28fcf9dd69d7e831feb324d9d1b3fc1d8390e7e753170920fdd3bee3c3e62ff2` | 6700 | 543,049 |
| `review.md` | 第 5 轮独立复评，结论 pass | `b00e54664f8f6153645790fac2d91a90eaedf7f4157d1fb54cca155582d9abba` | 217 | 37,332 |
| `decisions.md` | D-001..D-010 已生效；U-01..U-11 未覆盖子项 | `5ad65cd5244988c07d89c92879b85c3df9535d6c0bbeabd2dd78f8009a9658f2` | 178 | 8,012 |
| `delivery.md` | 本文件；交付归档说明 | 不固化自身 SHA（内容随本文件生成） | — | — |

> 上述哈希与上游输入 `.agentflow/inputs/design/design.md`、`.agentflow/inputs/clarify/clarify.md`、`.agentflow/inputs/review/review.md` 的声明哈希一致；`review.md` 评审对象即 `design.md` v0.4 `28fcf9dd…` 与 `requirement.md` v0.2 `662bb776…`。设计节点 gate 记录中曾出现的 `55d1ccda…` 是旧候选，本文件以实际文件 `28fcf9dd…` 登记（对应评审 N-19）。

### 3.2 仓库归档副本

| 路径 | 状态 | 说明 |
| --- | --- | --- |
| `test/docs/requirement-1/requirement.md` | 已提交（`2a55a71`） | 与根目录副本 SHA 一致 |
| `test/docs/requirement-1/design.md` | 已提交（`2a55a71`） | 与根目录副本 SHA 一致 |
| `test/docs/requirement-1/review.md` | 已提交（`2a55a71`） | 与根目录副本 SHA 一致 |
| `test/docs/requirement-1/decisions.md` | 已提交（`2a55a71`） | 与根目录副本 SHA 一致；本轮新增归档 |
| `test/docs/requirement-1/delivery.md` | 随本文件提交 | 合并前快照；合并核验写入工作区根目录终稿 |

> 归档提交只替换/新增 `docs/requirement-1/` 下的上述文件，不触碰其他路径，不改写 `005eb23`（v0.1 归档合并提交）。

### 3.3 PR / MR 引用

| 项 | 值 |
| --- | --- |
| PR 编号 / URL | #2，https://github.com/SeanYoung-yd/test/pull/2 |
| 标题 | `docs: update requirement-1 to v0.2/v0.4 with D-001..D-010` |
| 源分支 | `feature/requirement-1-20261208-0558` |
| 目标分支 | `main` |
| 归档内容候选 SHA | `2a55a71257412145e599c74a6fd3fcd603f522db` |
| 交付说明提交 | `68dd04e3c912a6b1189046c21803dd92bec973ac`（PR #2 head，含本文件） |
| 合并候选 | PR #2 head `68dd04e3c912a6b1189046c21803dd92bec973ac` |
| 合并提交 / 状态 | `fa384fdfb69a9499dcd31bff8f2903d9be31d8b5`；**已合并** |
| `mr-body.md` | 不适用：本任务无代码工程交付，未生成 `mr-body.md` |

## 4. 需求与设计覆盖核对

| 核对项 | 结果 | 说明 |
| --- | --- | --- |
| FR 覆盖 | 28 / 28 | `requirement.md` 与 `design.md` 的唯一 `FR-01..FR-28` 集合完全一致 |
| 功能验收项 | 213 / 213 | 两侧唯一 `AC-xx-yy` 集合完全一致；无缺失、无多余 |
| 决策验收项 | 26 / 26 | 两侧唯一 `AC-D-xxx-yy` 集合完全一致 |
| 一期 / 二期 | 201 / 12 | `design.md` §15.2.1 共 213 行 AC 阶段标注：一期 201、二期 12；二期为 AC-03-04..07、AC-11-02/07、AC-12-03/05、AC-27-04..07 |
| 二期 AC 一致性 | 一致 | `requirement.md` §12.4/§12.6 与 `design.md` §1.2/§15.2.1 对同一 12 条标注“二期，不在一期验收” |
| 裁决覆盖 | 10 / 10 | D-001..D-010 均有范围/阶段、数据、状态、接口、权限、错误码、验证点落点；汇总见 `design.md` §0.7、§14.5、§15.2.3，需求侧见 §12.5/§12.6 |
| 设计章节 | 15 章 | D1–D15，含追踪矩阵与迁移/恢复 |
| 文档结构 | 完整 | `design.md` 含 29 条 `CREATE TABLE` 片段、60 条索引、22 处 Mermaid；均为设计契约，不是已执行迁移 |

### 4.1 一期 / 二期边界摘要

- **一期**：单合同核心链路（起草、评审、审批、线下签署与用印登记、线上归档、履约与金额、模板/条款/范本/基础数据、流程配置）及 D-001..D-010 中明确的一期约束。
- **二期（保留编号与扩展点，不在一期验收）**：框架合同、订单起草、批量起草/评审/审批（D-001）；电子签厂商/回调/重试/对账与电子归档（D-007）；Agent 字段提取/覆盖策略/人工复核（D-008）；付款审批流（D-009）。上述二期能力一期不提供操作入口、不生成业务实例；直接请求返回 `ERR-5090`，不静默成功。
- **未由 D 覆盖、仍待确认**：U-01..U-11（见 §6.3），不得当作已确认口径。

## 5. 评审与人工验收

### 5.1 独立评审（第 5 轮）

| 项 | 内容 |
| --- | --- |
| 评审对象 | `design.md` v0.4，SHA-256 `28fcf9dd69d7e831feb324d9d1b3fc1d8390e7e753170920fdd3bee3c3e62ff2`，6700 行 |
| 需求基线 | `requirement.md` v0.2，SHA-256 `662bb7761957c25ec99aad8ef5ef5792ae83472551ad8dc08fc86b0480d18dd8`，2332 行 |
| 裁决基线 | `decisions.md`，SHA-256 `5ad65cd5244988c07d89c92879b85c3df9535d6c0bbeabd2dd78f8009a9658f2`；D-001..D-010 全部“已生效” |
| 结论 | **pass（无阻断）** |
| 已关闭阻断 | R4-01（正常评审完成 / 审批拒绝撤回后重提的守卫拆分）、R4-03（`CANCELLED` 默认列表/详情不可见） |
| 回归抽查 | R1-01..R1-04、R2-01、R3-01、N-01、N-09、N-10 未发现直接回归；N-11..N-16 已修复 |
| 非阻断遗留 | N-03、N-06、N-14、N-17、N-18、N-20、N-21（详见 `review.md` §5 与本文件 §9） |
| 证据边界 | 仅文档静态复评；未构建、未迁移、未调接口、未测试、未线上验收 |

**R4-01 复核要点（设计文本层面）**：`biz_contract.reapproval_required` / `reapproval_source_instance_id` 区分“正常完成评审（false）”与“审批拒绝/撤回（true）”；CT-09 置 false 且不建版本；CT-13/CT-14 置 true 并记录来源实例；CT-39 仅在 true 时创建 `vN+1(DRAFT)`，正常评审完成调用返回 `ERR-4235` 且不落库；CT-10 分支 A 绑定当前 `IMMUTABLE` 版本、不增版本，分支 B 才生成 `vN+1(REEDIT)`；CT-04 重提校验并清除标记。验证点 V-D-004-c/d/e/f 覆盖正向与两条负向。

**R4-03 复核要点（设计文本层面）**：`CANCELLED` 保留为业务终态、不写 `deleted_at`；默认列表/详情同时过滤 `deleted_at IS NULL` 与 `status <> 'CANCELLED'`；管理员/审计以 `includeCancelled=true` + `contract:read:cancelled` 显式查询；`CANCEL` 与 `DELETE` 仍为两个动作、两种审计事件。

### 5.2 人工门禁

`.agentflow/inputs/accept/decision.md` 原文：

> # Approval
>
> Approved by a human gate.
>
> 人工批准继续

该批准仅表示人工门禁允许本运行继续进入交付归档；**不**表示：

- D-001..D-010 未覆盖的 U-01..U-11 已给出业务结论；
- 评审中的非阻断项已全部修复；
- 系统已实现、已构建、已测试、已通过 UAT 或已上线。

本次归档依据的**已验收文档**为：`requirement.md` v0.2（REQ-MF3-001）、`design.md` v0.4（DES-MF3-001）、`review.md`（第 5 轮，pass）；三份文档与 `decisions.md` 已按 §3.1 的哈希归档。人工门禁批准的仅是“继续进入交付归档”，不是对上述文档的业务 UAT 或实现验收。

### 5.3 文档头状态说明

`requirement.md` 与 `design.md` 的文档头仍保留“待独立评审/待人工验收”的自述。为避免改动被评审产物的 SHA、导致评审基线失效，本次**未回写**文档头状态；评审通过、人工批准与本轮交付状态以 `review.md`、`accept/decision.md` 和本文件为准。如后续回写文档头，应视为候选内容变化，重新计算 SHA 并按流程复评。

## 6. 裁决登记与落地状态

### 6.1 已生效裁决 D-001..D-010

> 裁决原文见 `decisions.md`（归档副本 `docs/requirement-1/decisions.md`）；下表为**摘要**，用于交付追溯，不改写原文。落地状态均指**设计/需求文本层面**，不代表实现或验收。

| 编号 | 裁决摘要 | 落地状态 | 主要落点 / 证据 |
| --- | --- | --- | --- |
| D-001 | 框架合同、订单起草、批量起草/评审/审批不在一期；保留配置占位，不提供入口与验收 | **已落地** | `design.md` §1.2/§0.7/§14.5；`BATCH_* enabled=false`、二期请求 `ERR-5090`；`requirement.md` §3.2/§3.4/§12.6；AC-D-001、AC-24-04 |
| D-002 | 审批完成后的合同即可发起变更，不论是否已签署；原合同状态与已签文件不变；变更单独立流转 | **已落地（核心场景）** | `design.md` §5.10.1/§5.10.2；`APPROVAL_COMPLETED` 及之后可发起，`REVIEW_COMPLETED`/`APPROVING` 等返回 `ERR-4220`；AC-D-002、AC-04-05。`PERFORMANCE_COMPLETED` 仅允许补充/表单变更仍为设计默认 A-38/N-14，待产品确认 |
| D-003 | 新版本 + 字段级合并；版本号 +1；文件替换/追加；未变更字段保留；旧版本不可变；双向关联 | **已落地** | `design.md` §5.10.3；`biz_contract_version`、`biz_change_file.file_action`、`source_change_order_id`/`effective_contract_version_id`；AC-D-003、AC-04-06 |
| D-004 | 变更单 7 枚举；拒绝/撤回经 vN+1 回 `DRAFT`；合同审批拒绝/撤回回 `REVIEW_COMPLETED`，重提生成合同 vN+1、新实例绑定 vN+1、旧版本不可变 | **已落地（R4-01 已关闭）** | `design.md` §5.10、§5.3 CT-09/CT-10/CT-13/CT-14/CT-39/CT-04、§6.2.1、§7.4.1；`reapproval_required`/`reapproval_source_instance_id`；AC-D-004、AC-09-05、AC-10-05、V-D-004-c/d/e/f。`APPROVED→EFFECTIVE` 触发、`CANCELLED` 语义、中止/终止/解除映射、并行变更、变更单是否还需评审/签署/归档仍为 U-06..U-09/U-11 |
| D-005 | 发起时流程/规则快照；配置变更不影响在途；多命中/无匹配发起时拦截并明确报错 | **已落地** | `design.md` §10.5.3 唯一命中、§10.9 `snapshot_json`；`ERR-4220/ERR-4223`；AC-D-005、V-D-005-a/b；未发现“评分最高者胜出”或默认放行 |
| D-006 | 一期保留拒绝签署、申请人撤回、节点退回；退回仅签署阶段内前序节点；拒绝/撤回回待签署；重提新实例；代撤权限；原因必填 | **已落地** | `design.md` §5.7 SG-06/07/08/10、§6.5、§7.4.7；`biz_sign_instance.round_no/previous_instance_id/withdraw_*`；`sign:withdraw:proxy`；AC-D-006、V-D-006-a |
| D-007 | 一期仅线下签署与用印登记；电子签厂商/回调/重试/对账二期；保留枚举与扩展点，一期不验收电子签 | **已落地** | `design.md` §1.2/§5.7/§5.8/§11.2；`sign_mode=ELECTRONIC` 一期返回 `ERR-5090`；`biz_esign_order`/`biz_esign_callback` 标注二期且不进一期 Flyway 清单；AC-D-007、V-D-007-a |
| D-008 | 一期不做 Agent 字段提取；保留自然语言意图识别与页面跳转；提取/覆盖/复核二期；相关 AC 标记二期 | **已落地** | `design.md` §6.2.1/§11.5；一期仅 `POST /agent/intents`，`POST /agent/extractions*` 返回 `ERR-5090` 且不写提取记录；AC-03-04..07 标注二期；AC-D-008 |
| D-009 | 含税计划金额；不含税=四舍五入到分（计划金额÷(1+税率)）；税额=计划金额−不含税；累计完成≤计划；部分完成理由；累计 100% 自动完成；结束说明且未完成阻断；付款审批二期；每日扫描、默认每 3 天、单位天 | **已落地（付款审批流本身二期）** | `design.md` §5.9、§9.3、§6.6、§12.11 JOB-02；`net_amount=ROUND_HALF_UP(plan_amount/(1+tax_rate),2)`；`ERR-4230/4232/4233`；`reminder_interval_days` 默认 3；AC-D-009、V-D-009-a |
| D-010 | 文件仅 Word（.doc/.docx）与 PDF；软删除只改状态、默认过滤、历史审计可追溯；NFR 作为设计假设（500 并发、P95<2s、10MB<5s、Chrome/Edge 最近两个大版本、99.5%、每日备份） | **已落地（设计假设，未实测）** | `design.md` §4.4/§4.6/§12；`ck_file_contract_ext`、`ERR-4150`、`deleted_at/deleted_by`；NFR 明确“设计假设未实测”；AC-D-010、V-D-010-a。管理端 ZIP/Excel 导入容器与白名单关系仍为 U-05/A-29 |

### 6.2 人工验收记录

| 项 | 内容 | 落地状态 |
| --- | --- | --- |
| 人工门禁批准 | `Approved by a human gate. 人工批准继续`（`.agentflow/inputs/accept/decision.md`） | **已落地**：本节点据此执行归档与 PR；不构成实现/测试/UAT/上线证据 |

> 人工门禁批准不是一条 D 编号裁决，不改变 D-001..D-010 的原文、状态或覆盖范围；`decisions.md` 未改写、未删除、未合并历史裁决。

### 6.3 D 未覆盖的待确认子项（U-01..U-11）

| 编号 | 待确认事项 | 当前状态 | 交付影响 |
| --- | --- | --- | --- |
| U-01 | Q3 节点自动/手动流转实际触发点 | 待确认（A-32） | 不作为一期通过条件；只验“有记录、不静默跳过” |
| U-02 | Q5 外部分享验证码参数 | 待确认（A-14） | 参数不作为一期判定；只验错误/过期/撤销被拒 |
| U-03 | Q5 智能审查披露与结果使用规则 | 待确认（A-30） | 不作为一期必过项 |
| U-04 | Q8 单文件大小上限、容量目标、批量导入策略 | 待确认（A-33） | AC 只验超限/非法/失败提示，不把阈值作为通过条件 |
| U-05 | 管理端 ZIP/Excel 导入容器与 Word/PDF 白名单关系 | 待确认（A-29） | 一期不放宽合同文件白名单；导入容器边界待产品明确 |
| U-06 | 变更单 `APPROVED→EFFECTIVE` 触发方式 | 待确认（A-36） | 一期只验状态序列与版本合并结果 |
| U-07 | 变更单 `CANCELLED` 语义 | 待确认（A-37） | 一期只验“作废不生成合同新版本、记录保留” |
| U-08 | 中止/终止/解除生效后的合同状态映射 | 待确认（A-34） | 沿用 v0.1 设计默认并标注 |
| U-09 | 同一原合同在途变更是否允许并行 | 待确认（A-11） | 一期按“提示已有在途变更并要求确认”设计 |
| U-10 | 可用性 99.5% 的统计窗口、RPO/RTO、备份保留 | 待确认（A-41） | 一期只记录实测值，不声称达标 |
| U-11 | 变更单是否还需评审/签署/归档 | 待确认（A-43/U-11） | 一期只实现 D-004 审批状态机 |

## 7. 验证证据

### 7.1 已执行的静态核对

| 检查 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 产物哈希 | `sha256sum requirement.md design.md review.md decisions.md` | 与 §3.1 表一致；归档副本与根目录副本逐字节一致 |
| 上游哈希一致性 | 对照 `.agentflow/inputs/*` 的 sha256 | `design.md` `28fcf9dd…`、`requirement.md` `662bb776…`、`review.md` `b00e5466…`、`decisions.md` `5ad65cd5…` 均一致 |
| FR 覆盖 | Python 正则统计唯一 `FR-\d{2}` | `requirement.md` 28 个；`design.md` 28 个；集合一致 |
| FR AC 覆盖 | Python 正则统计唯一 `AC-\d{2}-\d{2}` | 两侧均 213 个；集合一致 |
| AC-D 覆盖 | Python 正则统计唯一 `AC-D-\d{3}-\d{2}` | 两侧均 26 个；集合一致 |
| 阶段标注 | 解析 `design.md` §15.2.1 的 213 行 AC 表 | 一期 201、二期 12；二期集合与 `requirement.md` 的 12 条一致 |
| 裁决落点 | 逐条核对 `design.md` §0.7/§14.5/§15.2.3 与 `requirement.md` §12.5/§12.6 | D-001..D-010 均有范围/数据/状态/接口/权限/错误码/验证点落点 |
| 评审结论 | 读取 `review.md` 与 `.agentflow/gate-results/review/attempt-2.json` | 第 5 轮 `pass（无阻断）`；R4-01/R4-03 关闭 |
| 人工门禁 | 读取 `.agentflow/inputs/accept/decision.md` | 已批准继续 |
| 仓库差异 | `git status --short`、`git diff --stat`、`git diff --numstat` | 仅 `docs/requirement-1/` 下 4 个文件变更/新增；无其他路径改动 |
| 空白检查 | `git diff --check` | 仅 `requirement.md:2331` 报“new blank line at EOF”；为保留被评审文件 SHA 未改动，属无害提示 |
| 敏感信息 | 扫描常见 Token/密码模式与主机绝对路径 | 未发现明文凭据或主机绝对路径；文档中的 `password_hash`、`Bearer <token>` 为字段名/占位符 |
| 不实表述 | 扫描“已实现/已上线/测试通过/验收通过”等 | 命中项均为否定/边界声明（如“未实现”“不得写成已实现”），未发现把设计写成已实现/已验收的表述 |

### 7.2 未执行的验证（不得表述为已通过）

- 未运行任何构建命令（工作区无代码工程）。
- 未执行数据库 DDL、迁移、回滚或数据校验。
- 未启动服务、未调用接口、未执行鉴权/越权/幂等/并发验证。
- 未执行浏览器端到端、外部分享验证码、邮件通知或电子签回调验证。
- 未执行单元/集成/接口/UI/性能/安全/兼容性/可用性/备份恢复测试。
- 未执行业务 UAT、线上验收或灰度发布。
- 未以本文件替代任何测试报告、验收报告或上线审批。

## 8. 归档、PR 与上线状态

| 项目 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 工作区根交付物 | 已完成 | `requirement.md`、`design.md`、`review.md`、`decisions.md`、`delivery.md` |
| 仓库文档归档 | **已提交** | `test/docs/requirement-1/`；归档提交 `2a55a71` |
| 工作分支 | **已推送** | `origin/feature/requirement-1-20261208-0558`；基于 `005eb23` |
| PR / MR | **已创建并合并** | PR #2：https://github.com/SeanYoung-yd/test/pull/2；head `68dd04e3…`；base `main` `005eb23` |
| 候选 SHA | **已登记** | 归档内容 `2a55a71`；交付说明提交 `68dd04e3`；合并候选为 PR #2 head |
| 合并 `main` | **已合并并核验** | 合并提交 `fa384fdfb69a9499dcd31bff8f2903d9be31d8b5`；`origin/main` 已包含该提交及 `68dd04e3`、`2a55a71` |
| 上线 / 部署 | **不适用 / 未上线** | 纯文档交付，无部署单元 |
| 回滚 | 不适用（文档） | 如合并后需回退，由仓库维护者通过新 PR 回退；不得改写历史提交 |

### 8.1 合并过程与检查

1. 仅推送工作分支 `feature/requirement-1-20261208-0558`；未直接推送 `main`，`main` 由 GitHub PR #2 合并更新。
2. 合并前检查：PR base=`main` `005eb23`、head=`68dd04e3`；`mergeable=true`、`mergeable_state=clean`；变更文件仅 `docs/requirement-1/` 下 5 个文档；commit status 为空、check-runs 为 0；未发现冲突、权限错误或必需检查失败。
3. 以 `merge` 方式合并，生成合并提交 `fa384fdf…`；PR 状态 closed/merged。
4. 合并后核验远端 `origin/main` 的提交祖先关系与归档文件哈希，见 §8.2。
5. 本节点未暴露独立的 LoopForge 合入锁 MCP 工具；本次仓库内仅此一个在途文档 PR，合并按串行单 PR 执行，未绕过 GitHub PR 直接写 `main`。GitHub 分支保护读取接口返回 403（token 无该 scope），未观察到必需检查；如仓库后续启用必需检查/评审，应按其结果重新验证。

### 8.2 合并与远端核验证据

| 检查 | 命令 / 方法 | 实际结果 |
| --- | --- | --- |
| 拉取远端 `main` | `git fetch origin main` | `005eb23..fa384fd  main -> origin/main` |
| 远端 `main` 历史 | `git log --oneline --decorate origin/main -5` | `fa384fd … (#2)` → `68dd04e` → `2a55a71` → `005eb23` → `7e73c78` |
| 合并提交进入 `main` | `git merge-base --is-ancestor fa384fdf… origin/main` | 退出码 0（是祖先） |
| PR head 进入 `main` | `git merge-base --is-ancestor 68dd04e3… origin/main` | 退出码 0（是祖先） |
| 归档内容提交进入 `main` | `git merge-base --is-ancestor 2a55a71… origin/main` | 退出码 0（是祖先） |
| 归档文件哈希 | `git show origin/main:docs/requirement-1/<file> \| sha256sum` | `requirement.md` `662bb776…`；`design.md` `28fcf9dd…`；`review.md` `b00e5466…`；`decisions.md` `5ad65cd5…`；`delivery.md` `d08e2295…`（合并前快照） |
| PR 状态 | `GET /repos/SeanYoung-yd/test/pulls/2` | `state=closed`、`merged=true`、`merge_commit_sha=fa384fdf…`、`head=68dd04e3…`、`base=main` |
| 上线 | 不适用 | 无部署步骤、无环境变更 |

## 9. 待接手事项

> 已完成的合并动作：PR #2 合并、`origin/main` 核验（证据见 §8.2）。以下为仍需接手的事项。

| 优先级 | 事项 | 负责人 / 角色 | 完成判据 |
| --- | --- | --- | --- |
| P0 | 产品确认 U-01..U-11 | 产品负责人（U-02/U-03 联安全/法务；U-04/U-10 联运维；U-06..U-09/U-11 联业务/技术） | 每项形成 D-xx 已生效裁决，或明确不适用；不得把设计默认当已确认 |
| P0 | N-14：已履约完成合同是否允许终止/解除变更 | 产品负责人 + 业务/技术负责人 | 明确放开或限制变更类型；如需限制，补裁决与 AC，不能只靠 A-38 设计默认 |
| P1 | 按 239 条 AC（213 FR AC + 26 AC-D）执行测试与 UAT | 测试 / 业务验收人 | 按 AC 逐条留证；二期 12 条不在一期验收；不得以本文件替代测试报告 |
| P1 | 实现、构建、迁移、联调、性能/安全/兼容性验证 | 研发 / 测试 / 运维 | 按 D1–D15 拆分开发；真实执行并留证；NFR 数值未实测前不得声称达标 |
| P2 | N-03：外部只读分享“可提交意见”文本不一致 | 设计 / 架构 | 统一为“EDIT，或 READ_ONLY 且 `allow_opinion_on_readonly=true`”，补权限测试 |
| P2 | N-06：“合同查看=仅参与人”与创建时写组织 READ ACL 的差异 | 设计 / 架构 | 明确组织 READ 可见范围；收窄 ACL 或补列表/详情一致性测试 |
| P2 | N-17：合同重提标记迁移回填口径与 `ck_cv_reedit_source` 执行顺序 | 设计 / 运维 | 统一为“最近一次合同审批以 REJECTED/WITHDRAWN 结束且未启动新实例”；迁移先回填/核对再建约束；补 dry-run 断言 |
| P2 | N-18：`contract:read:cancelled` 未进入角色权限矩阵/种子 | 设计 / 权限管理员 | 明确管理员/审计员默认授予；补权限矩阵与种子检查 |
| P3 | N-20：`REVIEW_COMPLETED` 允许操作仍写“发起变更（按资格）” | 设计 / 文档维护人 | 改为“审批完成（`APPROVAL_COMPLETED` 及之后）可发起变更”或删除歧义措辞；改动后重新评审 |
| P3 | N-21：AP 表未限定 `biz_type=CONTRACT` | 设计 / 架构 | 在 AP 表注明仅适用合同审批；变更单按 CH-05/CH-06 与 `biz_type=CHANGE_ORDER` 分流 |
| P3 | N-19 追溯 | 交付 / 评审 | 本文件已按实际哈希 `28fcf9dd…` 登记，覆盖旧 gate 记录 `55d1ccda…`；后续证据均以此为准 |

### 9.1 评审非阻断项现状

`review.md` §5 登记的 N-03、N-06、N-14、N-17、N-18、N-20、N-21 均为**非阻断**，不改变第 5 轮 pass 结论；本轮交付未修改 `design.md`（修改会改变被评审 SHA，需重新评审），因此上述文本层面建议仍在，按 §9 交接。N-19 已通过本文件按实际哈希登记处理；N-15/N-16 等已在 v0.4 修复，见 `review.md` §2。

## 10. 声明

1. 本文件只记录本运行实际完成的工作与可核对证据；未把“设计文本闭环”写成“已实现/已测试/已验收/已上线”。
2. 未泄露任何凭据、令牌、内网地址或个人敏感信息；文档使用相对路径，未写入主机绝对路径。
3. 人工门禁批准不等同于业务 UAT；D-001..D-010 是平台裁决，U-01..U-11 仍是待确认事项，二者不得混同。
4. 本次交付为**文档交付**：PR #2 已创建并合并（合并提交 `fa384fdf…`），`origin/main` 已核验；上线不适用。
5. 归档副本与根目录副本在合并前内容一致；合并后根目录终稿会增加合并提交 SHA 与远端核验结果，归档副本保留合并前快照，阅读时以根目录终稿为最终交付记录。
