# ExecPlan：V13 再版対象柄与営業担当选择

状态：Done
负责人：Codex
创建日期：2026-05-21
最后更新：2026-05-21

## 目标

把再版创建从“点按钮后直接复制全量并进入下版・生産連絡”调整为明确的再版创建决策：

- 创建前选择 `完全再版` 或 `部分再版`。
- `完全再版` 复制上一版全部已确认柄作为本次生产对象。
- `部分再版` 在创建前从上一版柄列表中勾选本次再版対象。
- 创建前选择或确认本次 `営業担当`。管理员可从社内 user list 选择，普通営業默认当前登录用户。
- 创建后进入 `下版・生産連絡`，只维护本次数量、納期、納品住所、下版资料和生产联络信息；既有确认済み柄的图案本体不允许在再版路径中自由修改。

## 非目标

- 不支持“再版 + 新增柄”。
- 不支持“再版 + 修改既有柄图案本体”。
- 不重新打开校正流程；客户已回复本轮只考虑纯再版和部分再版。
- 不新增客户门户或工厂独立门户。
- 不做复杂权限矩阵；本版本只保证 admin 可指定営業担当，普通用户默认自己。
- 不删除上一版柄资料；未选中的柄以対象外状态保留追溯。

## 触发来源

- 2026-05-21 用户确认：客户回复只有 `纯再版` 和 `部分再版` 两类。
- 用户业务判断：部分再版应在点击 `再版作成` 后当场选择要再版哪些柄，而不是进入 `下版・生産連絡` 后靠删除或改数量表达。
- 用户追加要求：admin 登录时应可从社内 user list 选择本次案件的 `営業担当`；社内 user 需要和案件存在绑定关系，admin 可以看到所有案件。
- 2026-05-21 用户明确要求按本 ExecPlan 开始实现。

## 调研记录

- `product.md`：再版是独立路径，应复用前回完成资料并跳过不必要校正。
- `plan.md`：V6 已实现完整再版骨架，V7 已实现校正パタン化，V9/V10 已将下版・生産連絡作为生产资料汇合点。
- `PLANS.md`：再版流程、页面、API、数据结构改变必须进入版本 ExecPlan。
- `docs/requirements/salesone-customer-feedback-20260519.md`：CF-20260519-02 要求再版复制前回确认资料，本次差异字段仍允许编辑。
- `docs/flows/quote-to-proof-spec.md`：校正阶段权威粒度是 `パタン`，下版后才进入正式 `柄別`；再校正只复制非 OK パタン。
- `docs/api/contracts.md`：现有 production API 已包含 `POST /production-delivery-packages/reprints/from-case/{sourceCaseId}`，但当前无请求体，无法传再版模式、選択柄、営業担当。
- `docs/db/core-entities.md`：`production_sku_items.excluded_from_production` 已是正式下版柄別资料的一部分，适合表达“本次再版対象外”。
- `apps/tcp-erp-admin/src/pages/estimates/EstimateListPage.tsx`：当前 `再版作成` 直接调用 API 并跳到 `/production/{caseNo}/instruction`。
- `apps/tcp-erp-admin/src/pages/finalEstimates/ProductionInstructionPage.tsx`：当前 `柄別内訳` 会带出上一版柄列表，可编辑 `スタイル名 / 柄名`，可 `スタイル追加`，但没有 `再版対象` 勾选。
- `services/tcp-production-api/.../ProductionDeliveryPackageController.java`：当前再版创建把 `core_cases.sales_user_id` 设为当前登录用户，并复制全量生产资料包。
- `packages/api-client/src/index.ts`：已有 `listPlatformUsers()` 和 `ProductionSkuItem.excludedFromProduction`，前端具备用户列表和対象外字段基础。

## 已确认决策

- 再版类型只做两类：`完全再版` 和 `部分再版`。
- `部分再版` 的选择发生在创建再版案件前。
- 不做删除按钮；上一版柄资料保留追溯，未选中的柄标记为本次再版対象外。
- 再版路径不允许新增柄，也不允许直接修改既有确认済み柄的图案本体。
- `営業担当` 是案件归属字段，写入 `core_cases.sales_user_id`。
- admin 创建再版时必须能从社内用户列表选择 `営業担当`；非 admin 默认当前登录用户。
- 实际操作人和业务担当要分开：操作履历应记录当前登录用户，案件归属记录选定的 `営業担当`。

## 需要用户确认的关键取舍

- `部分再版` 创建后，`下版・生産連絡 > 柄別内訳` 是否展示対象外柄：
  - 推荐：默认只展示再版対象柄，提供 `対象外も表示` 开关用于追溯。
- admin 是否允许把 `営業担当` 设为空：
  - 推荐：不允许为空；如果用户列表加载失败，则阻止创建并提示。

## 未决问题

- 部分再版中未选中的柄是否仍需在资料包输出中以“対象外”形式出现在内部资料中。本版本推荐不进入生产资料包输出，只在系统追溯视图可见。

## 范围

### 范围内

- 更新再版创建 API：支持请求体传入 `reprintType`、`selectedSkuItemIds`、`salesUserId`。
- 后端校验再版来源状态、営業担当用户存在性、部分再版至少选择一个柄、选中柄属于来源案件当前资料包。
- 后端复制生产资料包时保留上一版柄关系；对未选中柄写入 `excluded_from_production = true` 和対象外理由。
- 后端将新案件 `core_cases.sales_user_id` 写为选定営業担当，将操作履历 actor 写为当前登录用户。
- 前端 `見積案件一覧` 的 `再版作成` 改为弹窗流程：选择再版类型、部分再版対象柄、営業担当。
- 前端 `下版・生産連絡` 对再版案件锁定既有确认済み柄名称/资料，隐藏或禁用 `スタイル追加`。
- 前端 `下版・生産連絡` 显示案件真实営業担当，而不是当前登录用户。
- 补充 API client 类型和前后端测试。

### 范围外

- 不改报价重算路径。
- 不新增校正流程节点。
- 不新增细粒度数据权限。
- 不删除历史柄、历史资料或历史生产资料包。
- 不调整 delivery_finance 的売上/仕入逻辑。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | API 请求体、后端校验、部分再版対象外复制 | production API tests | Done |
| M2 | 再版创建弹窗、営業担当选择、部分再版柄选择 | admin tests / browser | Done |
| M3 | 下版・生産連絡再版锁定与真实営業显示 | admin tests / browser | Done |
| M4 | 文档、回归和 diff review | typecheck / targeted tests / browser | Done |

## 进度记录

- 2026-05-21：创建 V13 ExecPlan。根据客户回复将范围收窄为完全再版 / 部分再版，并加入 admin 选择営業担当规则。
- 2026-05-21：用户要求开始执行，状态切换为 `In Progress`。
- 2026-05-21：完成后端、API client、前端入口、下版・生産連絡约束和目标测试；状态切换为 `Done`。
- 2026-05-21：追加浏览器 skill 验收。用 admin 创建 `MVFULL-20260521092237-R4` 部分再版，选择 `V13営業テスト` 为営業担当，只选 A 柄；确认下版・生産連絡页営業、図案数、数量、柄別内訳、ラベル、納品書均按対象柄过滤。

## 验证记录

- `mvn -pl services/tcp-production-api test -Dtest=TcpProductionApiApplicationTests`：通过，19 tests。
- `npm --workspace tcp-erp-admin run lint`：通过。
- `npm --workspace tcp-erp-admin test`：通过，67 tests。
- `npm --workspace @tcp/api-client run lint`：通过。
- `http://localhost:5173`：已有监听进程，HTTP 200，可返回 Vite 根页面。
- 浏览器 skill 验收：通过。admin 在 `http://localhost:5173` 创建部分再版 `MVFULL-20260521092237-R4`，选择営業担当 `V13営業テスト`，只勾选 A 柄；创建后页面显示営業 `V13営業テスト`、図案数 `1`、数量 `405 pcs`，柄別内訳默认只显示 A 柄，`対象外も表示` 可追溯 B/C 且锁定，ラベル和納品書只包含 A 柄。

## Diff Review 清单

- 再版只包含完全再版 / 部分再版，不引入新增柄或修改图案本体路径。
- 不加入未批准的兼容路径、fallback 或 mock 业务数据。
- `core_cases.sales_user_id` 与操作履历 actor 不混用。
- 部分再版対象外柄不进入数量合计、ラベル、納品書和生产资料包输出。
- `下版・生産連絡` 不再把当前登录用户误显示为案件営業担当。
- 测试、类型检查和浏览器验证结果写回本计划。

## 结果

已完成。V13 将再版创建改为创建前选择 `完全再版 / 部分再版`、対象柄和営業担当；部分再版対象外柄保留追溯但不进入本次输出；再版下版・生産連絡默认隐藏対象外柄并锁定既有柄名/新增入口。
