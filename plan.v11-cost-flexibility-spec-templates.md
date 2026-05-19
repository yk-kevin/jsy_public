# ExecPlan：V11 原価計算灵活化与客户+商品仕様テンプレート

状态：Done
负责人：Codex
创建日期：2026-05-20
最后更新：2026-05-20

## 目标

完成客户反馈后最后一个 version：关闭 CF-20260519-07 / 12，让原価計算支持部材下拉、明细行追加、手动覆盖和正式公式维护，并建立按客户+商品精确匹配的 `仕様テンプレート`，首个试点为 `アクリル_MOVIC`。

## 非目标

- 不新增客户门户或独立工厂门户。
- 不重新设计公式语言；复用现有 `GridFormulaEvaluator` 和 `formula_text`。
- 不做模糊匹配或旧规则 fallback；客户+商品模板只自动命中精确 `customerId + productId`。
- 不改变 V6-V10 已完成的状态机和资料包价格隐藏规则。

## 触发来源

- 用户要求读取 V11 并开始最后一个 version，把剩余未完成事项全部完成。
- `docs/requirements/salesone-customer-feedback-20260519.md` 中 CF-20260519-07 / 12。

## 调研记录

- `product.md`：V11 是当前剩余候选版本，目标是原価計算灵活化和商品 / 客户别仕様テンプレート。
- `plan.md`：V10 已 Done，V11 待创建，主要领域为 `quote / platform / production`。
- `PLANS.md`：本轮涉及页面、API、迁移、Grid 模板和跨模块行为，必须使用 version ExecPlan。
- `docs/flows/quote-to-proof-spec.md`：V8 后支給資材以 `cost_quantity` grid 明细勾选为正式来源。
- `docs/db/core-entities.md`：案件、原価計算和仕様書仍是结构化数据源。
- 当前代码：`quote_cost_grid_*` 已有 `formula_text`、公式计算和模板发布能力，但 workbook 明细行追加只允许 `style_detail_template`。
- 当前代码：案件创建页选择商品但没有持久化 `productId`，生产资料包可承接规格、梱包、ラベル和納品書字段。

## 已确认决策

- V11 是 post-demo 最后一个功能收尾版本。
- 公式维护要新增正式 UI，不只是保留隐藏字段。
- `仕様テンプレート` 自动匹配只按客户+商品精确命中。
- `アクリル_MOVIC` 是首个模板试点。
- 一期继续只使用 `apps/tcp-erp-admin`。

## 需要用户确认的关键取舍

- 无。实现所需关键取舍已在启动前确认。

## 未决问题

- 后续若需要跨客户、跨商品大类或客户组模板，应新开版本；V11 不做隐式 fallback。
- 后续若需要完全 Excel 级公式函数覆盖，应独立扩展公式引擎；V11 只给现有公式能力做 UI 和校验。

## 范围

### 范围内

- 新增 V11 migration：案件 `product_id / spec_template_id`、`platform_spec_templates`、生产资料包模板来源字段和 `アクリル_MOVIC` 种子。
- 更新 core / quote / platform / production API、API client 和 `apps/tcp-erp-admin`。
- 原価計算 workbook 支持 `cost_quantity` 明细行追加、删除、部材下拉预填、手动覆盖和公式 UI。
- 案件创建 / 编辑支持模板匹配和手动选择；首次 grid workbook 可使用模板绑定的原価計算テンプレート。
- 生产资料包进入时从模板预填空白仕様、梱包、ラベル、納品書和生产注意事项字段。
- 更新架构 / DB / flow 文档和验证记录。

### 范围外

- 不部署远端。
- 不新增生产页面 mock / fallback 业务数据。
- 不改客户操作说明书 DOCX。
- 不自动覆盖已有生产资料包字段。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 和 master plan 状态落地 | diff review | Done |
| M2 | DB migration、core / platform API、API client | backend tests | Done |
| M3 | 原価計算 cost_quantity 明细行和公式 UI | quote tests + admin lint/test | Done |
| M4 | 案件模板选择和生产资料包预填 | production tests + 浏览器验收 | Done |
| M5 | 文档、验证记录和 Diff Review | 命令记录 + diff review | Done |

## 进度记录

- 2026-05-20：创建 V11 ExecPlan，进入 `In Progress`。
- 2026-05-20：完成 `core_cases.product_id / spec_template_id`、`platform_spec_templates`、生产资料包模板来源字段和 `アクリル_MOVIC` 种子迁移。
- 2026-05-20：完成案件创建 / 编辑的客户+商品精确模板匹配、手动选择和 API client 贯通。
- 2026-05-20：完成 `cost_quantity` workbook 明细行追加 / 删除、部材选择预填、当前案件公式编辑 UI 和模板绑定原価計算テンプレート优先选择。
- 2026-05-20：完成生产资料包空白字段模板预填和模板来源记录；已有人工填写字段不自动覆盖。
- 2026-05-20：完成验证和 diff review，V11 进入 `Done`。

## 验证记录

- `mvn -pl services/tcp-core-api,services/tcp-platform-api,services/tcp-quote-api,services/tcp-production-api -am test`：通过。覆盖 core / quote / production / platform 相关 Spring 测试和 Flyway V91。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run lint`：通过。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run test`：通过，64 tests。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run build`：通过；Vite 仍提示既有 chunk size warning。
- `curl -fsS http://localhost:5173/masters/spec-templates`：通过，固定本地入口返回 Vite 应用。
- `curl -fsS http://localhost:5173/estimates/QF-2025-00568/calculation`：通过，固定本地入口返回 Vite 应用。
- Codex in-app browser 打开 `http://localhost:5173/masters/spec-templates` 与 `http://localhost:5173/estimates/QF-2025-00568/calculation`：通过，页面标题为 `販売管理システム`，固定入口可渲染。
- Codex in-app browser 自测 `http://localhost:5173/masters/spec-templates`：通过，确认 `仕様テンプレート`、`新規作成`、`マスタ管理`、`テンプレートコード / 顧客 / 商品` 表头渲染。
- Codex in-app browser 自测 `http://localhost:5173/estimates/QF-2025-00568/calculation`：通过，确认 `数量別原価計算・概算見積ワークベンチ`、`原価計算`、`使用テンプレート`、`下書き保存` 渲染；过滤既有 AntD message warning 后无新增 console error。
- `jq . docs/architecture/current-frontend.json >/dev/null`：通过。
- `git diff --check`：通过。

## Diff Review 清单

- 范围符合 CF-20260519-07 / 12。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock / fallback 业务数据。
- 没有未批准的兼容路径。
- 没有绕过状态机。
- 测试、构建、迁移、API 或浏览器检查已记录。

## 结果

- V11 计划内实现和验证已完成。客户反馈剩余事项 CF-20260519-07 / 12 已收口；post-demo V6-V11 功能路线图进入全部 Done 状态。
