# AGENTS.md — TCP ERP Monorepo 协作规范

本仓库是 TCP ERP 的单仓库多服务结构。所有前端、后端、共享包、文档和部署脚本都在一个仓库内维护。

## 1. 总体工作原则

1. 不要直接跳过需求分析写代码。
2. 每次开发前先阅读相关文档：
   - `docs/requirements/`
   - `docs/architecture/`
   - `docs/flows/`
   - `docs/api/`
   - `docs/db/`
3. 所有实现必须围绕一期边界：
   - 5 个领域后端服务：`tcp-core-api`、`tcp-quote-api`、`tcp-production-api`、`tcp-delivery-finance-api`、`tcp-platform-api`
   - 内部 ERP 管理端 `apps/tcp-erp-admin`
   - 一期只做一个前端。客户沟通继续由营业通过邮件/FAX/线下方式进行，系统内只记录发送、受领、确认和反馈结果
   - 工厂用户也进入同一个前端，根据角色看到工厂相关菜单；不要新做独立工厂门户
4. 新增功能时，先判断属于哪个领域模块：
   - `core`
   - `quote`
   - `production`
   - `delivery_finance`
   - `platform`
5. 不要把所有业务逻辑堆到 controller/router 里。业务逻辑必须进入对应领域模块。
6. 不要把 Excel 模板只当附件处理。以下单据必须按结构化业务对象设计：
   - 原価計算書
   - 御見積書
   - 仕様書
   - 校正依頼書
   - CT ラベル
   - 仮納品書
7. 前端页面禁止写死生产业务数据。接口、后端或数据库不可用时，应显示 loading、empty、error、permission denied 等真实状态；不要用 mock/fallback 伪造业务数据来填充页面。确需演示数据时必须隔离在明确的开发/测试 fixture 中，不能进入生产页面路径。
8. 禁止擅自做兼容修改。所有需求改动默认按新规则强制推进，不保留旧逻辑、旧字段、旧路由、旧模板、fallback、双分支、双写、兼容转换或“新旧都支持”的代码路径。确实需要兼容时，必须先向用户说明会保留/跳过/转换哪些状态与数据，并获得明确同意。
9. 当用户或客户已明确判定某个业务逻辑“不要、不对、删除、按新逻辑走”时，必须把旧逻辑视为错误代码全链路删除，不允许只改名、隐藏、挪到别的页面或继续作为存量能力保留。实现时必须搜索并清理相关前端入口、文案、API client、后端 endpoint/DTO/service、状态门槛、数据库迁移字段/表、测试 fixture 和计划文档；验证时必须用 `rg` 确认旧关键词、旧字段和旧接口不再出现在业务代码路径中。
10. 本地前端开发和验收固定只使用 `http://localhost:5173`。不要因为端口占用擅自启动 `5174` 或其它端口；如果 `5173` 被占用，先处理占用进程或向用户说明阻塞，保证用户永远只看同一份代码、同一个本地入口。
11. 2026-05-16 客户 demo 后，后续推进改为 `ProductPlanGate`：根目录 `product.md` 记录产品基线，根目录 `plan.md` 记录 master plan，每个客户需求版本使用 `plan.v<version>-<slug>.md` 作为 ExecPlan，再由独立线程按 ExecPlan 执行。具体规则见 `1.2 ProductPlanGate 后 demo 推进模式`。

## 1.1 部署拓扑记忆

1. 应用服务器只部署 TCP ERP 应用容器，不在应用服务器上启动 MySQL。
2. 远端部署时，应用服务器通过网络连接中间件服务器 `160.16.56.58` 上的 MySQL。
3. `docker/docker-compose.remote.yml` 不应包含 MySQL service，也不应创建 MySQL volume。
4. 远端默认数据库地址为 `160.16.56.58:3306`，可通过 `TCP_ERP_MYSQL_HOST` 和 `TCP_ERP_MYSQL_PORT` 覆盖。
5. 本地开发环境可以继续使用 `docker/docker-compose.local.yml` 启动本机 MySQL。
6. 本地所见必须与线上所见保持一致。凡是本地验证为正确的页面、模板、Excel/Grid 结构、sheet 名、字段标签、默认值和种子主数据，上线时必须使用同一份代码和同一套结构化种子/迁移数据部署；禁止在生产环境长期保留只在线上手工改出的模板或业务默认数据。
7. 修复线上/本地不一致时，优先同步代码和迁移/种子来源，再处理已生成的历史实例数据；不要只靠临时 SQL 让某一条数据看起来正确。

## 1.2 ProductPlanGate 后 demo 推进模式

本节是 2026-05-16 客户 demo 后的最高优先级推进规范。项目已 demo 给客户看过；demo 前 `docs/compass/` 中的暂存资料和目标，后续规划时可以认为已经完成。未来开发重点取决于客户反馈和用户确认的新需求。

### 1.2.1 固定规划入口

后续推进参考 AegisFlow 的组织方式：

```text
product.md
  -> plan.md
       -> plan.v<version>-<slug>.md
            -> 独立线程执行 ExecPlan
```

- `product.md`：产品基线，记录 Phase 1 边界、核心业务主线、不可绕过原则和 post-demo 状态。
- `plan.md`：master plan，记录当前状态、活跃 ExecPlan、版本路线图和高层决策。
- `PLANS.md`：ExecPlan 标准，定义何时必须建计划、计划格式、验证和 diff review 要求。
- `plan.v<version>-<slug>.md`：每个客户需求版本或大型内部跟进的详细执行计划。
- `docs/compass/`：demo 前业务研究与暂存 spec/plan 归档。可作为历史参考，不再默认代表活跃 backlog 或代码实现授权。

### 1.2.2 何时必须创建 version ExecPlan

凡涉及业务功能、流程、状态、页面、菜单、接口、数据表、迁移、Excel/PDF/Grid 模板、生产验证或部署行为的变更，必须先创建或更新 `plan.v<version>-<slug>.md`。

只有纯问答、纯排查、纯格式修复、无业务含义的小型 bugfix 可以不新建 ExecPlan，但仍应读取相关文档，并在最终回答说明这是小修，不影响现有 product/master plan。

### 1.2.3 ExecPlan 生命周期

每个 version ExecPlan 必须显式包含状态：

```text
Draft -> Awaiting Confirmation -> In Progress -> Validating -> Diff Review -> Done
                                      \-> Blocked
```

- `Draft`：正在调研和整理客户/用户 prompt，不允许开始业务代码实现。
- `Awaiting Confirmation`：关键取舍或第一 milestone 等待用户确认。
- `In Progress`：已确认 scope，正在按 milestone 实现。
- `Validating`：代码完成，正在跑测试、回归和浏览器验收。
- `Diff Review`：验证完成，正在审查 diff 是否越界。
- `Done`：计划内实现和验证完成。
- `Blocked`：被客户反馈缺失、Open Question、环境、数据或权限阻塞。

### 1.2.4 Codex 工作顺序

处理后续客户需求或大型内部跟进时，Codex 必须按以下顺序工作：

1. 读取根目录 `product.md`、`plan.md`、`PLANS.md`。
2. 查找是否已有活跃 `plan.v<version>-<slug>.md`。
3. 阅读相关文档：`docs/requirements/`、`docs/architecture/`、`docs/flows/`、`docs/api/`、`docs/db/`，以及相关历史 `docs/compass/` 文件。
4. 如果没有活跃 ExecPlan，先创建或更新 version ExecPlan，只做调研和计划，不改业务代码。
5. 如果用户的新 prompt 改变业务规则、页面骨架、状态流、数据对象或验收标准，先更新 ExecPlan 的 Trigger、Research、Confirmed Decisions、Open Questions、Scope 和 Milestones。
6. 只有当 ExecPlan 进入 `In Progress`，才允许修改业务代码。
7. 实现过程中发现计划不成立时，停止继续扩写代码，先把发现写回 ExecPlan，再继续。
8. 完成实现后，按 ExecPlan 的 Validation Log 跑验证，并把结果写回 ExecPlan。
9. 每个确认后的 version ExecPlan 尽量由独立线程执行，避免跨版本上下文互相污染。

### 1.2.5 没有 ExecPlan 时的行为

- 用户要求“实现一个业务功能”但没有活跃 ExecPlan：Codex 只能先调研并创建/更新 ExecPlan，不能直接改业务代码。
- 用户要求“继续上一轮版本”：Codex 必须先找到上一轮 `plan.v<version>-<slug>.md`，读取状态，再继续。
- 用户临时口述长需求：Codex 必须整理进对应 ExecPlan；暂时无法确定的内容写入 `Open Questions`。
- 用户明确要求快速修一个非业务小 bug：可以不新建 ExecPlan，但最终回答要说明它不影响现有 product/master plan。

### 1.2.6 AGENTS.md 自身维护

AGENTS.md 是项目级规则，不记录单次业务细节。单次业务细节进入对应 `plan.v<version>-<slug>.md`。如果某次对话暴露出 Codex 行为规则缺陷，才更新 AGENTS.md。

## 1.3 Legacy SpecPlanGate 归档规则

以下规则描述 demo 前 `docs/compass/<iteration-key>/spec.md` + `plan.md` 的历史组织方式，仅用于解读和维护旧资料。2026-05-16 后，旧 compass 默认归档，不再作为未来客户需求的默认活跃计划。若新 ExecPlan 重新打开某个旧业务范围，应在 Research 中引用相关 compass 文件，并明确哪些旧结论仍有效、哪些被新客户反馈覆盖。

### 1.3.1 罗盘文件

demo 前每个业务迭代使用唯一 `<iteration-key>`，并维护两个文件：

```text
docs/compass/<iteration-key>/spec.md
docs/compass/<iteration-key>/plan.md
```

- demo 前业务规格、产品级规格和执行计划归档在 `docs/compass/` 下。
- 2026-05-16 后不要再新增顶层 `specs/`、`plans/` 等并行目录；version ExecPlan 按新规则使用根目录 `plan.v<version>-<slug>.md`。
- `spec.md` 是 demo 前业务事实罗盘，先讲清楚背景、目标、角色、业务闭环、页面骨架、状态边界、不确定项和验收标准，再落到表、接口、脚本。
- `plan.md` 是 demo 前执行罗盘，只能实现 `spec.md` 已确定的内容，记录切分、影响文件、迁移、测试、风险和进度。
- 旧 `spec.md` 与 `plan.md` 作为历史资料保留；新需求应写入 version ExecPlan，而不是继续直接扩写旧 compass。

### 1.3.2 Spec 生命周期

每个 `spec.md` 必须显式包含 `Spec Lifecycle`，并用以下状态之一标记：

```text
DRAFT -> REVIEWED -> ACTIVE -> IMPLEMENTED -> ACCEPTED
                         \-> SUPERSEDED
```

- `DRAFT`：正在调研或整理用户 prompt，不允许开始业务代码实现。
- `REVIEWED`：用户或当前上下文已经确认方向，但仍可能有 Open Questions；只允许做无争议的准备工作。
- `ACTIVE`：本轮开发的权威业务规格。只有 ACTIVE spec 才能进入业务实现。
- `IMPLEMENTED`：代码已按 spec 实现，等待验收。
- `ACCEPTED`：用户验收完成，作为历史依据保留。
- `SUPERSEDED`：被新的 spec 替代，不能继续作为实现依据。

Spec 必须明确：

- `Start Trigger`：这份 spec 从哪个用户请求或业务事件开始。
- `End Condition`：什么条件下这份 spec 算完成。
- `Owner Prompt Log`：用户关键 prompt 的摘要和日期，尤其是改变业务规则的 prompt。
- `Open Questions`：仍不确定的事项。Open Questions 不能被代码里的 fallback、兼容分支或自由发挥绕过。

### 1.3.3 Plan 生命周期

每个 `plan.md` 必须显式包含 `Plan Lifecycle`，并用以下状态之一标记：

```text
PLANNED -> IN_PROGRESS -> VERIFYING -> DONE
                       \-> BLOCKED
                       \-> SUPERSEDED
```

- `PLANNED`：已根据 ACTIVE spec 拆分实现步骤。
- `IN_PROGRESS`：正在实现。
- `VERIFYING`：代码完成，正在跑测试、回归和浏览器验收。
- `DONE`：计划内实现与验证完成。
- `BLOCKED`：被 Open Question、环境、数据或权限阻塞。
- `SUPERSEDED`：被新 plan 替代。

Plan 必须明确：

- 本轮 `Scope In / Scope Out`。
- 对应的 `Spec Link`。
- 每个 slice 的状态、影响模块、验收方式。
- `Prompt Intake`：本轮实现期间用户新增 prompt 如何更新了 plan 或 spec。
- `Verification Log`：跑过哪些命令、浏览器验证了哪些路径、剩余风险是什么。

### 1.3.4 Codex 工作顺序

回看或维护 demo 前业务迭代资料时，Codex 按以下顺序理解其历史记录：

1. 定位或创建对应 `docs/compass/<iteration-key>/spec.md` 和 `plan.md`。
2. 阅读相关文档：`docs/requirements/`、`docs/architecture/`、`docs/flows/`、`docs/api/`、`docs/db/`，以及当前迭代罗盘。
3. 如果用户的新 prompt 改变业务规则、页面骨架、状态流、数据对象或验收标准，先更新 spec 的 `Owner Prompt Log`、对应章节和 Open Questions。
4. 如果用户的新 prompt 改变实现顺序、范围、文件或验证方式，先更新 plan 的 `Prompt Intake`、slice 和 Verification Log。
5. demo 前只有当 spec 状态为 `ACTIVE`，plan 状态为 `PLANNED` 或 `IN_PROGRESS`，才允许修改业务代码；新需求改按 `ProductPlanGate`。
6. 实现过程中发现 spec 不成立时，停止继续扩写代码，先把发现写回 spec/plan，再继续。
7. 完成实现后，按 plan 的 Verification Log 跑验证，并把结果写回 plan。

### 1.3.5 没有罗盘时的历史行为

- 这是 demo 前规则。2026-05-16 后，若没有 active version ExecPlan，应按 `ProductPlanGate` 创建或更新 `plan.v<version>-<slug>.md`。
- 用户要求“继续上一轮业务迭代”时，优先查找 root `plan.md` 中的 Active ExecPlan；只有明确指向旧 compass 时，才按旧 `<iteration-key>` 回看。
- 用户临时口述长需求：Codex 必须整理进对应 version ExecPlan；暂时无法确定的内容写入 `Open Questions`。
- 用户明确要求快速修一个非业务小 bug：可以不新建 ExecPlan，但最终回答要说明这是小修，不影响现有 product/master plan。

### 1.3.6 AGENTS.md 自身维护

AGENTS.md 是项目级规则，不记录单次业务细节。2026-05-16 后，单次业务细节进入对应 `plan.v<version>-<slug>.md`；旧业务细节保留在 `docs/compass/<iteration-key>/spec.md` 和 `plan.md`。如果某次对话暴露出 Codex 行为规则缺陷，才更新 AGENTS.md。

## 2. 业务核心认知

TCP ERP 的核心主线是：

```text
客户询价
  → 案件创建
  → 見積指示表
  → 原価計算・数量别试算
  → 御見積書（概算）生成
  → 营业发送客户确认并登记客户反馈
  → 入稿/样品条件登记
  → 校正依頼書作成
  → 制版补充文件并共享工厂
  → 工厂制作校正品
  → 营业受入・仕分け
  → 营业登记客户样品反馈
  → 校了
  → 下版
  → 仕様書/BOM/生产资料包锁定
  → 生产指示・発注
  → 生产・検品
  → 出荷・入荷
  → 最終見積・客户発注書受领
  → アラジン仕入/売上数据取込
  → 案件完结
```

核心对象：

```text
案件 Case
原価計算 CostCalculation
御見積書 QuoteDocument
仕様書 Spec
款式/SKU Variant
入稿データ ArtworkData
校正依頼 ProofRequest
BOM
下版指示 PlateRelease
生产指示 ProductionOrder
納品计划 DeliveryPlan
CTラベル CartonLabel
仮納品書 DeliveryNote
検品计划 InspectionPlan
仕入数据 PurchaseData
アラジン计上 AladdinPosting
```

## 3. 后端模块边界

后端一期在 `services/tcp-erp-api` 内实现，按内部包划分领域。

### core

负责：

- 案件管理
- 案件状态机
- 受注确认
- 审批触发
- 工作台待办
- 流程履历
- 失注/取消

不要在 core 中实现报价计算细节、校正字段细节、纳品账务细节。

### quote

负责：

- 見積指示表
- 原価計算書
- 成本明细
- 数量别見積シミュレーション
- 御見積書
- 見積版本
- 毛利率计算
- 低毛利审批数据

### production

负责：

- 仕様書
- 款式/SKU/柄別内訳
- 入稿データ
- 校正依頼書
- 校正 PDF
- 校正品制作与确认
- 下版
- BOM 锁定
- 生产指示
- 発注書
- 検品计划
- 不良处理

### delivery_finance

负责：

- 納品先
- 納品计划
- 分納管理
- サンプル納品
- 量産納品
- CT ラベル
- 仮納品書
- 出荷登记
- 入荷确认
- 仕入数据
- アラジン导出/计上
- 财务对账基础数据

### platform

负责：

- 用户、角色、权限
- 客户、供应商、工厂主数据
- 材料、工艺、成本模板、规格模板
- 文件存储
- PDF/Excel 导出
- 通知
- 系统配置
- 操作日志

## 4. 前端边界

### apps/tcp-erp-admin

内部 ERP 管理端，一期唯一前端。面向营业、营业主管、制版、工厂、仓库、财务、管理员等角色，使用角色权限控制菜单和操作按钮。建议一级菜单：

```text
1. ダッシュボード
2. 見積案件
3. 校正依頼
4. 最終見積
5. 受注・売上
6. マスタ管理
7. 設定
```

### apps/tcp-external-portal

客户轻门户不再作为一期主交付。不要在一期新功能中依赖客户门户路由、token 页面或客户登录流程。客户报价确认、样品反馈、最终报价确认由营业通过邮件等方式联系客户后，在内部 ERP 中登记结果。目录可以保留，但不作为当前实现目标。

### apps/tcp-factory-portal

工厂门户不作为一期主交付。自社工厂、外包工厂、海外工厂相关用户统一使用 `apps/tcp-erp-admin`，通过工場担当等角色进入校正品制作、生产、出荷等页面。

## 5. 状态机原则

ERP 的难点是状态推进，不是页面堆叠。实现任何操作前必须明确：

- 当前状态
- 操作人角色
- 操作按钮
- 操作后状态
- 是否生成单据
- 是否触发审批
- 是否通知或登记客户/制版/工厂/生产/财务动作
- 是否允许回退
- 是否锁定数据

建议主状态：

```text
询价草稿
待规格录入
待概算核价
概算报价待审批
概算报价待営業确认客户反馈
待入稿
入稿已登记
待创建校正依頼
校正依頼已提交
制版处理中
校正PDF完成
校正品制作中
校正品受入・客户反馈待登记
再校正
规格变更待重算
校了
待下版
已下版/BOM已锁定
待生产下达
生产中
已出荷
已入荷
待仕入计上
已计上
已完结
失注/取消
```

## 6. 文件和单据原则

Excel/PDF 不是唯一真实数据源。系统应以结构化数据为准，Excel/PDF 是输出结果。

- 上传的客户资料、入稿数据、历史 Excel 可以作为附件。
- 新系统内的核心单据应结构化保存。
- 导出的 Excel/PDF 应可从结构化数据重新生成。

## 7. 开发前检查清单

开始任何开发任务前，回答以下问题：

```text
1. 这个需求属于哪个业务环节？
2. 影响哪个领域模块？
3. 是否新增状态？
4. 是否新增菜单或页面？
5. 是否新增单据？
6. 是否需要审批？
7. 是否需要文件/PDF/Excel 输出？
8. 是否会影响一期范围？
```

## 8. 代码组织建议

后端建议：

```text
services/tcp-erp-api/
  cmd/api/
  internal/
    api/
    config/
    db/
    core/
    quote/
    production/
    delivery_finance/
    platform/
  migrations/
```

前端建议每个应用内部保留：

```text
src/
  pages/
  components/
  features/
  services/
  routes/
  stores/
  types/
```

## 9. 禁止事项

- 禁止绕过状态机直接改最终状态。
- 禁止把内部成本字段暴露给客户门户。
- 禁止把低毛利报价直接导出为正式报价单。
- 禁止下版后直接修改 BOM/仕様書/校正确认数据。
- 禁止把核心单据只做成文件上传，不做结构化数据。
