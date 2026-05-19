# ExecPlan：V6 案件入口・注文状態・完整再版

状态：Done
负责人：Codex
创建日期：2026-05-19
最后更新：2026-05-19

## 目标

实现 2026-05-19 客户反馈中的 CF-20260519-01、CF-20260519-02、CF-20260519-03：

- `見積案件一覧` 的状态表記从报价语义修正为案件阶段语义。
- `顧客注文書番号` 允许后补，并用四项 `注文書受領状況` 支撑売上 / 請求前检查。
- 从已进入后段完成状态的历史案件创建完整再版案件，复制前回生产资料包，生成 `<前回案件番号>-R<n>`，并直接进入下版・生産連絡。

## 非目标

- 不重构校正阶段 `パタン` 模型；该范围保留给 V7。
- 不处理支給資材从見積明细到仕様書的来源统一；该范围保留给 V8。
- 不处理 BOX、价格标签贴纸、第三方出力隐藏细则；该范围保留给 V9。
- 不处理納品書 / ラベル / 分納结构扩展；该范围保留给 V10。
- 不处理原価計算灵活化或仕様テンプレート；该范围保留给 V11。
- 不清理或覆盖 V3-V5 说明书和需求书产物。

## 触发来源

用户在 2026-05-19 要求启动 V6，并确认：

- V6 做“完整再版”，不是只做骨架。
- 再版来源按“完成案件”范围开放，不做品类限定。
- `注文書受領状況` 初版采用 `未受領 / 受領済 / 後日提出予定 / 不要`。

## 调研记录

- `docs/requirements/salesone-customer-feedback-20260519.md`：V6 对应 CF-20260519-01 / 02 / 03。
- `plan.md`：V6 当前为 Proposed，待创建实施计划。
- `packages/shared/src/index.ts`：`CASE_QUOTE_STATUSES.QUOTE_CONFIRMED` 当前显示为 `見積確定済み`。
- `apps/tcp-erp-admin/src/pages/estimates/EstimateListPage.tsx`：列表列名和筛选标签当前使用 `見積状態`，行操作已有普通 `複製`。
- `services/tcp-core-api`：已有普通案件复制 `/api/core/v1/cases/{caseId}/copy`，但它生成 `-COPY-` 案件并保持普通新规案件语义。
- `delivery_customer_orders`：已有 `order_no` 和 `received_status`，当前代码使用 `未受領` / `受領済み`，并把顧客発注書文件作为 receive 操作必填条件。
- `ProductionDeliveryPackageController`：下版・生産連絡已有 `release_type`、`customerOrderNo`、仕様書、SKU、路线、納品地址/计划、支給資材正式数量、検品设定、納品書/ラベル确认等结构化资料包。

## 已确认决策

- `QUOTE_CONFIRMED` 的数据库枚举不改，只改客户可见标签为 `入稿`。
- `注文書受領状況` 使用四项日语标签：`未受領`、`受領済`、`後日提出予定`、`不要`。
- 既有 `受領済み` 通过一次性 migration 改为 `受領済`；后续代码不保留旧值兼容路径。
- 再版来源允许状态：`PRODUCTION_COMPLETED`、`SHIPPED`、`RECEIVED`、`WAITING_FINAL_ESTIMATE`、`FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK`、`CUSTOMER_ORDER_NOT_RECEIVED`、`SALES_DATA_NOT_IMPORTED`、`WAITING_PURCHASE_POSTING`、`POSTED`、`COMPLETED`。
- 再版新案件状态为 `WAITING_PLATE_RELEASE`，类型为 `REPRINT`，生产资料包 `releaseType=REPRINT`。
- 普通 `複製` 保留普通案件复制语义，不承担再版语义。

## 需要用户确认的关键取舍

- 无。V6 关键取舍已在启动前由用户确认。

## 未决问题

- 再版后是否允许重新报价：本版本默认不进入报价流程，直接进入下版・生産連絡；若后续需要重新报价，另开版本或更新 V6。
- 再版复制的校正パタン如何在 V7 模型中表达：本版本只复制当前生产资料包中稳定字段，不新增校正パタン模型。

## 范围

### 范围内

- 更新 V5、master plan 和新增本 V6 ExecPlan。
- 新增 DB migration：案件再版元数据、订单状态归一化。
- 后端新增完整再版创建接口和复制逻辑。
- 后端更新 `注文書受領状況` 保存、売上/完结检查逻辑。
- 前端更新案件列表状态表記和再版行操作。
- 前端更新下版・生産連絡的顧客注文書番号和注文書受領状況输入。
- 更新 API client 类型和方法。
- 补充后端和前端回归测试。

### 范围外

- 不部署远端。
- 不修改客户说明书。
- 不改校正パタン、支給資材来源、分納和テンプレート等 V7+ 范围。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 和 master plan 状态落地 | diff review | Done |
| M2 | DB migration、core/production/delivery-finance 后端实现 | Maven tests | Done |
| M3 | API client 与前端实现 | frontend tests/build | Done |
| M4 | 验证、记录结果和 Diff Review | 命令记录 + diff review | Done |

## 进度记录

- 2026-05-19 19:43：创建 V6 ExecPlan，按用户确认的完整再版、完成案件范围、四项注文状态进入实施。
- 2026-05-19 20:09：完成 V6 实施。状态表記、注文状态、完整再版 API、生产资料包复制、前端入口和下版・生産連絡保存均已落地。
- 2026-05-19 20:09：补充生产端专项回归，覆盖 eligible 完成案件连续创建 `-R1/-R2`、新案件元数据、生产资料包复制、订单不复制、非 eligible 状态拒绝。

## 验证记录

- 2026-05-19：`mvn -pl services/tcp-core-api -am test` 通过。
- 2026-05-19：`mvn -pl services/tcp-production-api -am test` 通过。
- 2026-05-19：`mvn -pl services/tcp-delivery-finance-api -am test` 通过。
- 2026-05-19：`PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm --filter tcp-erp-admin test` 未执行，当前环境无 `pnpm`。
- 2026-05-19：`PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin test` 通过，61 个测试通过。
- 2026-05-19：`PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run build` 通过。
- 2026-05-19：`git diff --check` 对 V6 相关文件通过。

## Diff Review 清单

- 范围符合 V6：CF-20260519-01 / 02 / 03。
- 没有修改 V7+ 范围业务逻辑。
- 没有在生产页面路径引入 mock/fallback 业务数据。
- 没有保留未批准的旧订单状态兼容分支。
- 再版复制不携带订单、売上、计上和完成确认记录。
- 测试、构建和剩余风险已记录。

## 结果

V6 已完成。完整再版、注文状态四项化、案件状态表記修正和下版・生産連絡后补保存均已实现并通过验证。
