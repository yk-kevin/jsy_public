# ExecPlan：V8 見積明細・支給資材・仕様書来源统一

状态：Done
负责人：Codex
创建日期：2026-05-19
最后更新：2026-05-19

## 目标

实现 CF-20260519-06：在当前原価計算 grid 数量表中显式标记哪些見積明细行属于 `支給資材`，并把去掉 `単価` / `金額` / 原価利润信息后的支給資材带入下版・生産連絡和仕様書。営業只在見積明细侧决定来源，下版・生産連絡只保存该资料包自己的備考。

## 非目标

- 不做 V9 的下版后柄別资料上传、BOX / 価格标签贴纸确认或第三方出力隐藏细则。
- 不做 V10 的納品書、ラベル、分納和納品先主数据扩展。
- 不做 V11 的原価計算灵活化、公式维护或商品 / 客户别仕様テンプレート。
- 不新增 `納期` 字段；V8 只保留基础字段。
- 不把 proof factory 阶段的支給資材作为正式生产资料包来源。

## 触发来源

用户在 2026-05-19 要求执行 V8 计划，并确认：

- 支給資材来源采用原価計算 / 見積明细行的显式勾选。
- V8 去掉单价和金额后保留基础字段：品目、材料 / 规格、数量、発注先 / 加工方、備考，不新增納期。

## 调研记录

- `product.md`：客户反馈后的产品原则要求見積、支給資材、仕様書、ラベル、納品書共享结构化来源，避免重复录入。
- `plan.md`：V8 对应 CF-20260519-06，领域为 `quote / production`。
- `PLANS.md`：本轮涉及页面、API、数据结构和模板，必须使用 version ExecPlan。
- `docs/requirements/salesone-customer-feedback-20260519.md`：确认客户要求支給資材接到見積概算明细，补充 `発注先 / 加工方`，并对外隐藏单价和金额。
- `docs/compass/proof-supplied-materials-from-cost-workbook/spec.md`：旧逻辑只服务 proof factory 页面，且曾把金额等细节写入 detail；V8 不能继续作为正式生产资料包来源。
- `docs/compass/formal-production-current-state/spec.md`：正式生产资料包是下版后结构化来源汇合点，V8 应接入该资料包。
- 当前代码：原価計算主 UI 使用 `GridQuantityWorkbookPanel` / `BusinessGridTable` 和 `quote_cost_grid_*` 表，不应只改旧 `quote_cost_sheet_rows` 路径。
- 当前代码：下版・生産連絡已有 `ProductionSuppliedMaterial` 页签和保存接口，但来源仍聚合 `production_proof_supplied_materials`。

## 已确认决策

- V8 使用显式 `支給資材` checkbox，未勾选行不得进入仕様書或正式生产支給資材。
- 正式生产资料包的支給資材来源为当前 quote version 的 `cost_quantity` grid sheet。
- `発注先 / 加工方` 使用 grid 中 `processor` / 加工方列。
- 对外和工厂可见的支給資材不返回 `unitCost`、`amount`、原価、利润或 proof round 消费数量。
- proof factory 页面既有支給資材逻辑保留，不作为正式生产资料包 fallback。
- V8 不新增納期。

## 需要用户确认的关键取舍

- 无。V8 实施所需关键取舍已由用户确认。

## 未决问题

- 后续若客户要求支給資材带出納期，应进入 V9 / V10 或独立版本。
- 若多个数量表同时存在，本版默认优先匹配案件实数，其次预期数量，否则使用最小数量表作为正式生产支給資材来源。

## 范围

### 范围内

- 新增 DB migration，为 quote grid 数量表补 `支給資材` flag 列，并为正式生产资料包保存 quote-derived 備考。
- 更新 quote API / 前端，让数量表可勾选支給資材。
- 更新 production API，从 quote grid 勾选行派生正式支給資材和仕様書支給資材文本。
- 更新 API client 类型、下版・生産連絡支給資材页签和相关测试。
- 更新 V8 相关文档和验证记录。

### 范围外

- 不部署远端。
- 不修改客户说明书 DOCX。
- 不新增生产 mock / fallback 业务数据。
- 不改 proof factory 页面的支給資材来源。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 和 master plan 状态落地 | diff review | Done |
| M2 | DB migration 和 quote grid 勾选实现 | quote API test | Done |
| M3 | production quote-derived 支給資材和仕様書来源 | production API test | Done |
| M4 | API client、前端和文档同步 | frontend test/build | Done |
| M5 | 验证记录和 Diff Review | 命令记录 + diff review | Done |

## 进度记录

- 2026-05-19：创建 V8 ExecPlan，进入 In Progress。
- 2026-05-19：完成 V8 本地实施和验证；原価計算数量表新增 `支給資材` checkbox，正式下版・生産連絡和仕様書改为 quote-derived 来源，并移除 proof-derived formal fallback。

## 验证记录

- `mvn -pl services/tcp-quote-api -am test`：通过，9 tests。
- `mvn -pl services/tcp-production-api -am test`：通过，14 tests。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace apps/tcp-erp-admin test`：通过，61 tests。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace apps/tcp-erp-admin run build`：通过。
- `git diff --check`：通过。

## Diff Review 清单

- 范围符合 CF-20260519-06。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock/fallback 业务数据。
- 没有继续用 proof-derived 支給資材作为 formal package fallback。
- 没有返回单价、金额、原価或利润字段。
- 测试、构建、迁移、API 或浏览器检查已记录。

## 结果

Done。V8 计划内实现和验证完成，后续若要加入納期或下版后柄別资料上传，应进入 V9 / V10 或独立 ExecPlan。
