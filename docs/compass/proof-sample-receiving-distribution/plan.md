# 打样样品接收・分发・客户反馈 Plan

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | IN_PROGRESS |
| Spec Link | ./spec.md |
| Start Trigger | 用户要求把当前不确定项和下一阶段打样接收/分拣迭代 spec 化，并后续按 spec + plan 工作。 |
| End Condition | plan 中所有 slice 完成，Verification Log 通过，用户验收接收/分拣闭环。 |
| Last Updated | 2026-05-05 |

## Summary

下一阶段把 `/proofs/:proofNo/receiving` 从当前横向混乱的表单改为营业视角的流程工作台。它不再承担工厂生产编辑的主入口，而是围绕“查看工厂发货 -> 登记营业收到有效样品数量 -> 分发/寄送客户 -> 按样式反馈 OK/重做”展开。

本轮实现必须遵守 [spec.md](spec.md)。

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 处理状态 |
| --- | --- | --- | --- |
| 2026-05-02 | 后续迭代必须使用 spec + plan，并把不确定项和下一阶段打样接收/分拣 spec 化。 | `spec.md` / `plan.md` | 已写入 |
| 2026-05-02 | spec 不能像 plan 草稿，必须先讲业务闭环和页面骨架，再落到表、接口、脚本。 | `spec.md` | 已重写 |
| 2026-05-02 | 明确营业收货不做严格仓库模型，改为营业收到有效样品数量；客户签收不属于本系统范围；Receiving 页面按流程分区。 | `spec.md` / `docs/risk-and-decision-log.md` | 已写入 |
| 2026-05-02 | plan 方向正确但不够工程可执行；要求统一 movement_type 枚举、增加当前实现反向梳理、后端业务规则测试、错误码、状态矩阵，并把 Regression 分成快速验证和最终验证。 | `plan.md` | 已写入 |
| 2026-05-02 | 人工确认 spec/plan 后进入 Long Task Execution Mode；后续调研/gap/测试计划不再逐个请求确认，Slice 结果自动影响后续 Slice，只有 Human Decision Gate 触发时暂停。 | `plan.md` | 已写入 |
| 2026-05-04 | 打样请求菜单只保留列表入口；打样请求书、工厂向け打样資料、样品管理不作为二级菜单；列表点击按阶段进入对应详情页，详情内再手动切换其他页面。 | `spec.md` / 本 plan Frontend / Verification Log | 本轮处理 |
| 2026-05-04 | 再版/第二轮打样请求共享给工厂时，默认选择第一轮同一工厂，用户想改再改。 | `spec.md` / Backend / Tests | 本轮处理 |
| 2026-05-05 | 样品接收/分拣页的“工厂发货记录”独立展示是冗余数据，直接去掉。 | `spec.md` / Frontend | 本轮处理 |
| 2026-05-05 | 样品分发/寄送也要按当前全部样式一起登记，每个样式同数量。 | `spec.md` / Backend / Frontend | 本轮处理 |
| 2026-05-05 | 客户反馈全部 OK 时，点击登记结果后自动跳转到该案件下版/生产联络详情页。 | `spec.md` / Frontend | 本轮处理 |

## Scope

### In

- 重构样品接收/分拣页的信息架构。
- 清晰展示工厂生产结果和发货记录。
- 支持营业登记收到有效样品数量、内部部门分发、营业留样、客户寄送。
- 按样式计算营业有效样品数量、已分发/留样/寄送数量、可分配余量。
- 支持按样式登记 `OK` / `REMAKE`。
- 重做时只复制 `REMAKE` 样式进入下一轮。
- 更新回归脚本断言，确保接收/分发后 warning 消失。

### Out

- 不做客户门户。
- 不做独立工厂门户。
- 不做客户在线签收。
- 不做复杂仓库库存模块。
- 不做部分数量 OK、部分数量重做。

## Implementation Slices

| Slice | 内容 | 主要文件/模块 | 验收 |
| --- | --- | --- | --- |
| 1 | 当前实现反向梳理 | 文档产出，不改业务代码 | 产出 `docs/current-implementation.md`、`docs/data-flow.md`、`docs/api-gap-analysis.md`，并明确当前实现与本 spec 的差距。 |
| 2 | 后端数据语义与枚举收敛 | `services/tcp-production-api`、migration、DTO/type | `movement_type` 统一为 `SALES_EFFECTIVE_RECEIVE`、`INTERNAL_DISTRIBUTION`、`SALES_KEEP`、`CUSTOMER_SEND`，不再使用旧枚举。 |
| 3 | 后端业务规则测试 | `services/tcp-production-api` tests | 新增业务规则测试覆盖数量、余量、历史轮次、REMAKE、下一轮创建等硬规则。 |
| 4 | 后端接口与错误码实现 | `sample-stock-movements`、`sample-feedback`、`reproof` 接口 | 接口按 spec 6.5 的错误码约定返回可识别错误，后端负责最终余量计算和写入限制。 |
| 5 | 样品接收/分拣页重构 | `apps/tcp-erp-admin/src/pages/proofs/ProofReceivingPage.tsx` | 页面按流程纵向切分，不再出现横向溢出的输入表单。 |
| 6 | 登记营业有效样品 | `sample-stock-movements` 接口与前端表单 | 能参考工厂发给营业的 shipment 追加 `SALES_EFFECTIVE_RECEIVE` 营业有效样品流水。 |
| 7 | 分发/留样/寄客户 | 前端表单、库存汇总展示 | 支持 `INTERNAL_DISTRIBUTION`、`SALES_KEEP`、`CUSTOMER_SEND`，并以前端提示 + 后端校验阻止超过余额。 |
| 8 | 按样式反馈与下一轮 | `PUT /proofs/{proofNo}/sample-feedback`、reproof UI | 可登记每个样式 OK/REMAKE；REMAKE 必填原因；下一轮只复制 REMAKE 样式且不能重复创建。 |
| 9 | 历史轮次只读 | 详情/接收页权限判断、后端写入校验 | 第一轮/已结束轮次后端拒绝写入，前端只能查看。 |
| 10 | 回归脚本与最终验证 | `scripts/check-quote-proof-flow.sh`、后端测试 | 快速验证和最终验证均通过，且脚本不再把业务闭环自检做成页面功能。 |

### Slice 1: 当前实现反向梳理

本 Slice 只允许读代码、读数据库结构、读接口返回和写文档，不允许修改业务代码、迁移、接口或页面。

产出路径均相对本罗盘目录 `docs/compass/proof-sample-receiving-distribution/`：

- `docs/current-implementation.md`
- `docs/data-flow.md`
- `docs/api-gap-analysis.md`

必须在文档中明确回答：

- 当前 `GET /proofs/{proofNo}` 实际返回哪些字段，尤其是样式、文件、生产结果、发货、营业样品流水、客户反馈、轮次历史。
- 当前 `sample-stock-movements` 支持哪些 `movement_type`。
- 当前可分配余量是前端计算、后端计算，还是两边各算一份。
- 当前历史轮次是否由后端限制只读，还是只有前端禁用按钮。
- 当前 `reproof` 是否只复制 `REMAKE` 样式。
- 当前 `REMAKE` 是否强制填写原因。
- 当前是否阻止同一轮重复创建下一轮。

Slice 1 完成后，若发现本 plan 与当前实现差距过大，先更新 `spec.md` / `plan.md`，不能直接进入 Slice 2。

### Long Task Execution Mode

从 2026-05-02 人工确认 `spec.md` / `plan.md` 后，本任务进入 Long Task Execution Mode：

- 人工 review 预算只用于 `spec.md` 和 `plan.md`。
- Slice 1 产出的 `docs/current-implementation.md`、`docs/data-flow.md`、`docs/api-gap-analysis.md` 自动影响后续 Slice，不再逐个请求人工确认。
- 普通技术实现问题按本 plan、api gap 和当前实现梳理自主推进。
- 每个 Slice 完成后必须更新 `Execution Notes`。
- 未触发 Human Decision Gate 时自动进入下一 Slice。

Human Decision Gate 只在以下情况触发：

- 需要改变 `spec.md` 的业务边界。
- 需要实现 Out Scope 中明确不做的内容。
- 需要做不可逆数据迁移。
- 发现当前 spec 与真实代码/业务严重冲突。
- 有两个以上业务方案会影响营业或老板使用方式。
- 最终验证无法通过且需要改变验收标准。

Slice 1 对后续 Slice 的自动影响：

- `api-gap-analysis.md` 发现 `movement_type` 不一致，因此 Slice 2 必须收敛旧枚举。
- `current-implementation.md` 发现可分配余量只在前端计算，因此 Slice 4 必须实现后端余量计算和超量拒绝。
- `data-flow.md` 发现旧 `receiving` / `sorting` / `feedback` 与新样式流水并存，因此 Slice 5 之后的前端重构不得继续把旧模型作为主流程。
- `api-gap-analysis.md` 发现后端缺少最新轮次、REMAKE 原因、重复下一轮等硬规则，因此 Slice 3 必须先覆盖这些规则测试，Slice 4 再实现。

## Data / Migration

先审计现有表是否足够：

- `production_proof_sample_shipments`
- `production_proof_sample_stock_movements`
- `production_proof_sample_feedback_items`

如果缺少字段，新增迁移必须服务于 spec 中的权威数据对象，不做兼容双写。

可能需要确认的字段：

- `production_proof_sample_stock_movements.source_shipment_id` 仅作参考关联，不做 shipment 未收数量校验
- `movement_type` 枚举值：
  - `SALES_EFFECTIVE_RECEIVE`：营业收到有效样品数量
  - `INTERNAL_DISTRIBUTION`：内部分发
  - `SALES_KEEP`
  - `CUSTOMER_SEND`：营业寄送客户
- `destination_name`
- `operator_name`
- `moved_date`

## Backend

- 保持 production 领域为主，不把接收/分发逻辑放到 quote 或 platform。
- 检查 `POST /proofs/{proofNo}/sample-stock-movements`：
  - 必填：样式、数量、日期、去向。
  - 数量必须为正整数。
  - `SALES_EFFECTIVE_RECEIVE` 表示营业收到有效样品数量，不是严格仓库收货。
  - 分发/留样/寄送客户数量不得超过当前样式可分配余量。
  - 不要求 `SALES_EFFECTIVE_RECEIVE` 数量不得超过工厂发给营业数量。
  - 工厂直发客户不进入营业有效样品数量，不参与营业可分配余量。
- 检查 `PUT /proofs/{proofNo}/sample-feedback`：
  - 只允许当前最新轮次操作。
  - `REMAKE` 必须填写原因。
  - 全 OK 时 proof 变 `PROOF_APPROVED`，case 变 `WAITING_PLATE_RELEASE`。
  - 有 `REMAKE` 时 proof/case 变 `REPROOF_REQUIRED`。
- 若新建下一轮，只复制 `REMAKE` 样式；没有 `REMAKE` 或已经创建过下一轮时必须拒绝。
- 若新建下一轮，新轮次 handoff 继承上一轮样本工厂、正式生产工厂、是否同一工厂和工厂选择备注；共享状态仍为 `未共有`，前端共享弹窗可继续修改。

### 后端错误码约定

后端错误码以 `spec.md` 的 `6.5 后端错误码` 为权威来源。plan 只负责落地这些错误码，不新增 spec 未定义的错误码。

| 错误码 | 触发条件 | 适用接口 |
| --- | --- | --- |
| `INVALID_QUANTITY` | `quantity <= 0`、非整数或缺失必填数量 | `sample-stock-movements`、生产结果、工厂发货 |
| `SAMPLE_STOCK_NOT_ENOUGH` | `INTERNAL_DISTRIBUTION`、`SALES_KEEP`、`CUSTOMER_SEND` 超过后端计算的可分配余量 | `sample-stock-movements` |
| `PROOF_ROUND_READONLY` | 尝试写入历史轮次、已完结轮次或非最新轮次 | 接收/分发/反馈/下一轮创建 |
| `REMAKE_REASON_REQUIRED` | 样式反馈为 `REMAKE` 但原因为空 | `sample-feedback` |
| `NO_REMAKE_SAMPLE_ITEMS` | 当前轮没有 `REMAKE` 样式却请求创建下一轮 | `reproof` |
| `REPROOF_ALREADY_EXISTS` | 当前轮已经创建过下一轮，重复请求创建 | `reproof` |
| `INVALID_PROOF_STATUS` | 当前 proof 状态不允许执行该操作 | 生产、发货、接收、反馈、下一轮创建 |

### 状态矩阵

状态矩阵以 `spec.md` 的 `4.3 操作状态矩阵` 为权威来源。Slice 1 必须先反向确认现有状态码；如果现有代码与 spec 状态码不一致，先更新 spec/plan 再实现。

| 操作 | 允许角色 | 允许状态 | 成功后状态 | 后端硬规则 |
| --- | --- | --- | --- | --- |
| 登记生产结果 | 工厂、管理员 | `PROOF_SAMPLE_IN_PROGRESS` | 不变 | 只能最新轮次；数量必须为正；历史轮次拒绝。 |
| 登记工厂发货 | 工厂、管理员 | `PROOF_SAMPLE_IN_PROGRESS` | 不变 | 只能最新轮次；数量必须为正；目的地只能是营业或客户。 |
| 工厂完成本轮生产并发货 | 工厂、管理员 | `PROOF_SAMPLE_IN_PROGRESS` | `PROOF_SAMPLE_RECEIVING` | 只能最新轮次；所有样式必须有生产结果且生产数为正；所有样式必须已有发货记录。 |
| 登记营业有效样品 | 营业、管理员 | `PROOF_SAMPLE_RECEIVING` | 不变 | 使用 `SALES_EFFECTIVE_RECEIVE`；允许超过工厂发给营业数量；工厂直发客户不进入余量。 |
| 分发 / 留样 / 寄客户 | 营业、管理员 | `PROOF_SAMPLE_RECEIVING` | 不变 | `INTERNAL_DISTRIBUTION` / `SALES_KEEP` / `CUSTOMER_SEND` 不得超过后端可分配余量。 |
| 登记客户反馈 | 营业、管理员 | `PROOF_SAMPLE_RECEIVING` | 全 OK：`PROOF_APPROVED`；有重做：`REPROOF_REQUIRED` | 只能最新轮次；`REMAKE` 必填原因；按样式整体判定。 |
| 创建下一轮 | 营业、管理员 | `REPROOF_REQUIRED` | 新轮次 `PROOF_REQUEST_CREATED` | 必须存在 `REMAKE` 样式；只复制 `REMAKE` 样式；同一轮重复创建拒绝。 |

## Frontend

打样请求菜单调整：

1. 左侧 `校正依頼` 下只保留 `校正依頼一覧`。
2. 删除正式菜单中的 `校正依頼書`、`工場向け校正資料`、`样品管理` 二级入口。
3. `/proofs` 列表点击统一按状态跳转：
   - `PROOF_REQUEST_CREATED`、`PLATEMAKING_IN_PROGRESS` -> `/proofs/:proofNo`
   - `PROOF_SAMPLE_IN_PROGRESS` -> `/proofs/:proofNo/factory`
   - `PROOF_SAMPLE_RECEIVING`、`REPROOF_REQUIRED`、`PROOF_APPROVED`、`WAITING_PLATE_RELEASE` -> `/proofs/:proofNo/receiving`
   - 未识别状态 -> `/proofs/:proofNo`
4. 工厂角色保留 `/proofs` 菜单权限，通过同一列表进入工厂阶段页面，不再依赖 `工場向け校正資料` 子菜单。

`ProofReceivingPage` 建议布局：

1. 顶部轻量状态条：
   - 案件号、打样请求号、轮次、状态。
   - 返回打样请求书、工厂生产・发货入口。
2. `营业有效样品总览`：
   - 保留按样式汇总的工厂发给营业/客户数量。
   - 不再单独展示“工厂发货记录”明细卡片。
3. `登记营业有效样品`：
   - 按样式选择，可参考 shipment，填写营业收到有效样品数量、日期、经办人、备注。
4. `样品分发/客户寄送`：
   - 展示每个样式的营业收到有效样品数量、已分发、可分配余量。
   - 支持内部部门、营业留样、客户寄送三类流水。
   - 不选择单一样式；一次登记对当前全部样式写入相同数量。
5. `客户样品反馈`：
   - 每个样式一行：OK / 重做、原因、备注。
   - 提交后按 spec 推进状态。
   - 全部 OK 保存成功后跳转 `/production/:caseNo/instruction`。
6. `历史轮次`：
   - 仅入口或折叠只读区，不与当前轮编辑混在一起。

## Regression

### 快速验证

每个后端或前端 slice 完成后至少运行快速验证。快速验证允许使用 `-DskipTests`，用于确认编译和基础静态检查没有断。

```bash
npm --workspace tcp-erp-admin run lint
npm --workspace @tcp/api-client run lint
mvn -pl services/tcp-production-api -am -DskipTests package
```

### 最终验证

进入 `VERIFYING` 前必须运行后端测试，或者至少运行本 plan 新增的后端业务规则测试；不能只用 `package -DskipTests` 作为最终验收。

```bash
mvn -pl services/tcp-production-api -am test
npm run check:quote-proof-flow -- QF-TEST-20260501-75245
```

新增后端业务规则测试必须覆盖：

- `quantity <= 0` 被拒绝，返回 `INVALID_QUANTITY`。
- `SALES_EFFECTIVE_RECEIVE` 可以超过工厂发给营业数量。
- 工厂直发客户不进入营业可分配余量。
- `INTERNAL_DISTRIBUTION` / `SALES_KEEP` / `CUSTOMER_SEND` 超过可分配余量被拒绝，返回 `SAMPLE_STOCK_NOT_ENOUGH`。
- 历史轮次写入被拒绝，返回 `PROOF_ROUND_READONLY`。
- `REMAKE` 未填写原因被拒绝，返回 `REMAKE_REASON_REQUIRED`。
- 没有 `REMAKE` 不能创建下一轮，返回 `NO_REMAKE_SAMPLE_ITEMS`。
- 同一轮重复创建下一轮被拒绝，返回 `REPROOF_ALREADY_EXISTS`。
- 下一轮只复制 `REMAKE` 样式。
- 下一轮 handoff 默认继承上一轮工厂选择，但不自动变成已共享。

浏览器验收：

- 打开 `/proofs/PR-QF-TEST-20260501-75245-01-R2/receiving`。
- 页面没有横向溢出的大表单。
- 不再出现独立“工厂发货记录”卡片；工厂发给营业/客户数量仍在总览中可见。
- 登记营业收到有效样品数量后，回归脚本 warning 消失。
- 登记内部分发、营业留样、客户寄送后，余额计算正确。
- 标记部分样式重做后，新一轮只出现重做样式。

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-02 | 当前只完成 spec/plan 罗盘整理，未进入业务代码实现。 | 未运行代码验证 | 下一步实现后补充 |
| 2026-05-02 | Slice 1 当前实现反向梳理。 | 已完成 | 已产出 `docs/current-implementation.md`、`docs/data-flow.md`、`docs/api-gap-analysis.md`；本 Slice 未改业务代码。 |
| 2026-05-02 | Slice 2/3 后端验证。 | 通过 | `mvn -pl services/tcp-production-api -am test`，8 tests passed；覆盖新增样品流水/反馈/下一轮业务规则。 |
| 2026-05-02 | Slice 2/5 前端类型检查。 | 通过 | 使用 bundled Node 绕开本机 `/usr/local/bin/node` 缺失 `icu4c` 问题：`node ./node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json`、`node ./node_modules/typescript/bin/tsc --noEmit -p packages/api-client/tsconfig.json`。 |
| 2026-05-02 | Slice 4 快速后端编译。 | 通过 | `mvn -pl services/tcp-production-api -am -DskipTests package`。 |
| 2026-05-02 | Slice 10 链路回归脚本。 | 通过，仍有 warning | `bash scripts/check-quote-proof-flow.sh QF-TEST-20260501-75245`：errors=0，warnings=1；warning 为 R2 工厂发给营业后尚未登记营业有效样品流水，属于本页下一步操作数据，不是代码阻塞。 |
| 2026-05-03 | 工厂完成生产・发货收口补丁。 | 通过 | `mvn -pl services/tcp-production-api -am test`，9 tests passed；admin/api-client TypeScript 检查通过；`mvn -pl services/tcp-production-api -am -DskipTests package` 通过。 |
| 2026-05-04 | 打样请求菜单阶段入口调整。 | 通过 | `node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` 通过；`node ../../node_modules/vitest/vitest.mjs run` in `apps/tcp-erp-admin` 通过，67 tests passed。浏览器验收需确认左侧只剩 `校正依頼一覧`，列表点击按阶段进入详情页。 |
| 2026-05-04 | 再版默认沿用上一轮工厂选择。 | 通过 | `mvn -pl services/tcp-production-api -am test` 通过，9 tests；Docker 内 `mvn -pl services/tcp-production-api -am -DskipTests package` 通过；production API 重启后 Flyway 应用 v63；当前案件 R2 接口返回 `sampleFactoryId=1`、`productionFactoryId=1`、`factoryShareStatus=未共有`；`bash scripts/check-quote-proof-flow.sh QF-2026-0504-TOKYO-BEIJING-121334` 通过，errors=0 warnings=0。 |
| 2026-05-05 | 接收/分拣页去掉冗余“工厂发货记录”卡片。 | 通过 | `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` 通过；浏览器验证 `/proofs/PR-DEMO-20260505-002-01/receiving` 不再出现独立“工厂发货记录”卡片，`工厂发给营业/工厂直发客户` 汇总仍存在，`登记营业有效样品` 仍可参考工厂发给营业记录。 |
| 2026-05-05 | 样品分发/寄送改为当前全部样式同数量批量登记。 | 通过 | `mvn -pl services/tcp-production-api -am -DskipTests compile` 通过；`PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` 通过；`mvn -pl services/tcp-production-api -am -DskipTests package` 通过并重启 `tcp-production-api`，health 为 `UP`；浏览器验证 `/proofs/PR-DEMO-20260505-002-01/receiving` 的“样品分发 / 寄送”不再有样式选择，只保留 `每个样式数量`，未点击保存。 |
| 2026-05-05 | 全部 OK 登记后跳转下版/生产联络详情。 | 通过 | `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` 通过；代码路径为 `saveProofSampleFeedback` 成功返回后使用 `updated.main.caseNo` 跳转 `/production/:caseNo/instruction`。为避免重复推进 demo 数据，未点击登记结果。 |

## Execution Notes

| Slice | 日期 | 已完成 | 发现 | 对后续 Slice 的影响 | Human Decision Gate |
| --- | --- | --- | --- | --- | --- |
| Slice 1 | 2026-05-02 | 产出当前实现、数据流、API gap 三份文档。 | 后端缺 movement_type 枚举校验、后端余量计算、统一只读校验、REMAKE 原因校验和重复下一轮限制；旧 receiving/sorting/feedback 与新样式流水并存。 | Slice 2 收敛 movement_type；Slice 3 增加后端规则测试；Slice 4 实现后端硬规则；Slice 5 不再以旧 receiving/sorting/feedback 作为主流程。 | 未触发 |
| Slice 2 | 2026-05-02 | 新增最小 `api-contract.md`；后端统一接受 `SALES_EFFECTIVE_RECEIVE`、`INTERNAL_DISTRIBUTION`、`SALES_KEEP`、`CUSTOMER_SEND`；新增迁移归一化旧 movement_type；前端 receiving 页改用新枚举。 | 当前数据库历史值存在 `RECEIVED`、`INTERNAL_DEPARTMENT`、`CUSTOMER_SHIP` / `CUSTOMER_SENT` 风险，已通过迁移一次性收敛，不保留双分支。 | Slice 5/6/7 页面只能以新枚举作为主流程；后续接口和测试统一按 `api-contract.md` 校验。 | 未触发 |
| Slice 3 | 2026-05-02 | 新增后端业务规则测试，覆盖无效数量、有效收样可超过工厂发给营业、工厂直发客户不进余量、超量分发拒绝、历史轮次拒绝、REMAKE 原因必填、无 REMAKE/重复下一轮拒绝、下一轮只复制 REMAKE 样式。 | 为了让测试稳定表达真实接口契约，测试最小 schema 需要显式关闭 Flyway，并补齐 repository 读取字段；这是测试隔离，不改变业务边界。 | Slice 4 的后端硬规则已被测试锁定；后续前端只做用户提示，最终约束以后端错误码为准。 | 未触发 |
| Slice 4 | 2026-05-02 | 在后端接口实现 `INVALID_QUANTITY`、`SAMPLE_STOCK_NOT_ENOUGH`、`PROOF_ROUND_READONLY`、`REMAKE_REASON_REQUIRED`、`NO_REMAKE_SAMPLE_ITEMS`、`REPROOF_ALREADY_EXISTS`、`INVALID_PROOF_STATUS`；后端计算营业可分配余量并限制写入。 | `REPROOF_ALREADY_EXISTS` 需要优先于历史轮次只读判断，否则重复创建下一轮会被误报为只读；已按 API contract 修正。 | Slice 6/7/8 可以直接使用后端错误码做页面错误提示；不需要再在前端复制最终业务规则。 | 未触发 |
| Slice 5 | 2026-05-02 | 将 `/proofs/:proofNo/receiving` 改为纵向流程分区：营业有效样品总览、工厂发货记录、登记营业有效样品、样品分发/留样/寄送、营业样品流水、客户反馈。 | 旧页面已部分使用样式流水，但把收货、分发、流水、反馈挤在两栏；登记有效样品和分发共用一个表单，业务语义不够清楚。 | Slice 6/7 以拆分后的两个表单继续完善交互提示；后端仍是最终余量权威。 | 未触发 |
| Slice 6 | 2026-05-02 | 新增独立“登记营业有效样品”表单，固定写入 `SALES_EFFECTIVE_RECEIVE`，可参考工厂发给营业的 shipment，但不做未收数量校验。 | 工厂直发客户 shipment 被单独展示，只读记录发出事实，不进入有效样品登记选项。 | Slice 7 的可分配余量只依赖后端/前端按新流水公式计算，不再参考工厂直发客户。 | 未触发 |
| Slice 7 | 2026-05-02 | 新增独立“样品分发 / 留样 / 寄送”表单，只允许 `INTERNAL_DISTRIBUTION`、`SALES_KEEP`、`CUSTOMER_SEND`。 | 前端可显示当前可分配余量，但超量拒绝由 Slice 4 后端规则保证。 | 后续若需要更细的错误提示，可直接映射 `SAMPLE_STOCK_NOT_ENOUGH` 等后端错误码。 | 未触发 |
| Slice 8 | 2026-05-02 | 客户反馈区域保留按样式 OK/REMAKE 和创建下一轮入口；文案明确客户签收不在系统范围。 | REMAKE 原因必填由后端测试和接口保证；当前前端仍允许提交后由后端返回错误。 | 若后续要提升体验，可在不改变业务边界的前提下给 REMAKE 原因加前端动态必填提示。 | 未触发 |
| Slice 9 | 2026-05-02 | 保留前端历史轮次只读判断，并由后端统一 `PROOF_ROUND_READONLY` 兜底。 | 历史只读不再只是按钮禁用，后端测试已覆盖历史轮次写入拒绝。 | 后续页面只需要保持只读展示，不需要实现历史补录。 | 未触发 |
| Slice 10 | 2026-05-02 | 运行后端测试、前端类型检查、快速后端 package 和 quote-proof-flow 回归脚本。 | 本机默认 Node 损坏，前端验证需使用 bundled Node；回归脚本对测试案件仍提示“工厂发给营业但营业未登记有效样品流水”。 | 接下来需要在浏览器对 `/proofs/PR-QF-TEST-20260501-75245-01-R2/receiving` 登记营业有效样品数量，warning 应消失。 | 未触发 |
| 收口补丁 | 2026-05-03 | 新增工厂“生产・发货完成”动作，状态从 `PROOF_SAMPLE_IN_PROGRESS` 推进到 `PROOF_SAMPLE_RECEIVING`；营业接收/分发/反馈改为只允许在 `PROOF_SAMPLE_RECEIVING` 写入；工厂完成后不可继续编辑生产/发货。 | 当前业务需要工厂明确交棒给营业，否则打样请求会一直停留在“大样品制作中”。 | 正式生产 spec 的入口应从 `PROOF_APPROVED` / `WAITING_PLATE_RELEASE` 后开始，不再把工厂样品制作状态当作营业反馈阶段。 | 未触发 |
| 再版工厂默认补丁 | 2026-05-04 | 创建下一轮打样时，新轮次 handoff 应复制上一轮工厂选择字段，但保持未共享。 | 这是共享弹窗默认值，不是状态推进；不能把第二轮自动标记为工厂共享済み。 | 后端生成新轮次时写入默认值，前端继续使用 handoff 字段作为共享弹窗初始值。 | 未触发 |
| 接收页冗余发货明细移除 | 2026-05-05 | 去掉 `/proofs/:proofNo/receiving` 的独立“工厂发货记录”卡片。 | 发货明细在接收页重复展示会让页面变重；营业接收只需要总览汇总和有效样品登记时的参考发货下拉。 | 保留 `sampleShipments` 数据读取，继续用于总览、默认有效样品数量和参考 shipment；不改后端数据结构。 | 未触发 |
| 分发/寄送批量登记 | 2026-05-05 | 新增 `POST /proofs/{proofNo}/sample-stock-movements/batch`，前端“样品分发 / 寄送”去掉单一样式选择，使用一个共享数量对当前全部样式写入流水。 | 单样式分发表单不符合实际业务；批量接口先校验所有样式余量，避免部分样式写入成功后另一部分失败。 | 分发/寄送的后续默认行为以“当前轮次全部样式同数量”为准；营业有效样品登记仍按样式确认有效样品数量。 | 未触发 |
| 全 OK 后跳转下版详情 | 2026-05-05 | 客户反馈登记结果如果没有 `REMAKE`，保存 OK 反馈后自动跳转 `/production/:caseNo/instruction`。 | 后端保存全部 OK 时已推进 `PROOF_APPROVED` / `WAITING_PLATE_RELEASE` 并确保生产资料包存在；前端应直接把营业带到下一业务环节。 | 再打样分支保持创建下一轮，不跳转下版。 | 未触发 |

## Risks

| 风险 | 处理 |
| --- | --- |
| 当前页面已有很多历史 UI，直接改容易继续堆叠 | 先按 spec 重排信息架构，旧三方流转块不进入接收页主体。 |
| 工厂直发客户与营业样品流水语义不同 | 直发客户只作为总览汇总事实，不自动生成营业有效样品流水，不参与可分配余量。 |
| 历史轮次补录需求不明确 | 默认历史只读；若要补录，先更新 spec。 |
| 余量计算可能被后端/前端重复实现 | 后端负责最终校验；前端只做即时提示。公式为：营业收到有效样品数量 - 内部分发 - 营业留样 - 营业寄送客户。 |
| 状态码和显示 label 混用 | 数据库存枚举码，页面通过统一 StatusTag 显示。 |

## Done Definition

- `spec.md` 中所有确定项已实现。
- `Open Question` 未被代码隐式绕过。
- 页面主流程能让营业一眼看出下一步该登记有效样品、分发/留样/寄送还是客户反馈。
- 回归脚本无 error。
- 本地仍只使用 `http://localhost:5173` 验收。
