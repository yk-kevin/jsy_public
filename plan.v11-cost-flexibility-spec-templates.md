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
- 2026-05-20 人工验收反馈：数量候选 `1000,2000` 被解析为 `10,002,000`，`アクリルスタンド + MOVIC` 的模板 / 原価計算テンプレート命名与绑定不清晰，MOVIC 主数据不完整，需确认模板数量与案件数量优先级，原価計算明细行追加位置、删除报错和跨数量自动同步行为需要修正。
- 2026-05-20 人工验收反馈：原価計算页面显示 `要確認` 含义不清，且 `合計金額 / 数量単価` 为 0；确认原因是旧公式文本残留中文 `订购数量`，现有公式引擎无法解析。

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
- 验收修正中，案件创建输入的数量候选应作为案件级数量；模板可以提供仕様和原価計算テンプレート默认值，但不应把模板内既有数量覆盖到案件数量候选。
- 原価計算明细行新增默认只作用于当前数量 sheet；跨数量级同步必须由用户显式点击同步并确认同步内容。

## 需要用户确认的关键取舍

- 无。验收反馈已明确需要修正为显式同步；数量来源规则按客户反馈原文和系统职责判断为“案件输入优先，模板不覆盖案件数量”。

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
| M6 | 人工验收反馈修正：数量解析、MOVIC/ACRYLIC 模板绑定、明细行追加删除和显式同步 | backend/frontend tests + 浏览器复验 | Done |
| M7 | 人工验收反馈修正：`要確認` 改为公式错误语义，修复既有 workbook 金额公式并进入页面时自动重算 | quote tests + 浏览器复验 | Done |
| M8 | 人工验收反馈修正：公式编辑默认展示业务表达式，不直接暴露 Excel cell ref | frontend tests + 浏览器复验 | Done |

## 进度记录

- 2026-05-20：创建 V11 ExecPlan，进入 `In Progress`。
- 2026-05-20：完成 `core_cases.product_id / spec_template_id`、`platform_spec_templates`、生产资料包模板来源字段和 `アクリル_MOVIC` 种子迁移。
- 2026-05-20：完成案件创建 / 编辑的客户+商品精确模板匹配、手动选择和 API client 贯通。
- 2026-05-20：完成 `cost_quantity` workbook 明细行追加 / 删除、部材选择预填、当前案件公式编辑 UI 和模板绑定原価計算テンプレート优先选择。
- 2026-05-20：完成生产资料包空白字段模板预填和模板来源记录；已有人工填写字段不自动覆盖。
- 2026-05-20：完成验证和 diff review，V11 进入 `Done`。
- 2026-05-20：根据人工验收反馈重新进入 `In Progress（验收修正）`，修正数量候选解析、MOVIC/アクリルテンプレート命名与绑定、原価計算明细行追加删除和显式同步。
- 2026-05-20：完成验收修正复测，V11 重新进入 `Done`；`MOVIC + アクリルスタンド` 新案件能自动匹配 `アクリル_MOVIC` 并自动创建 `ID:5 ACRYLIC_MOVIC 原価計算テンプレート` workbook。
- 2026-05-20：根据人工验收反馈修复 `要確認` 和金额为 0 的问题；新增 V101 迁移清理 `订购数量` 旧公式，既有 workbook 金额列改为 `AC*AF` 公式，进入原価計算页面时自动重算，并将错误标签改为 `計算エラー n件`。
- 2026-05-20：根据人工验收反馈修正公式编辑 UI；默认显示 `本体 の 発注数量 × 本体 の 単価` 这类业务表达式，折叠编辑项也使用业务式，保存时再转换为系统内部计算引用。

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
- `mvn -pl services/tcp-core-api,services/tcp-platform-api,services/tcp-quote-api,services/tcp-production-api -am test`：验收修正后复跑通过，Flyway 在 H2 测试中成功应用到 V100。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run lint`：验收修正后复跑通过。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run test`：验收修正后复跑通过，65 tests。
- Codex in-app browser 自测 `http://localhost:5173/estimates/new` -> `http://localhost:5173/estimates/V11-FIX-81614112/calculation`：通过。确认 `数量候補` 显示必填，输入 `1000,2000` 后生成 `数量：1,000 / 数量：2,000`，未出现 `10,002,000`。
- Codex in-app browser 自测 `MOVIC + アクリルスタンド`：通过。确认自动命中 `アクリル_MOVIC / MOVIC / アクリルスタンド`，MOVIC 主数据预填邮编、联系人、部门、电话、邮件和地址。
- Codex in-app browser 自测原価計算 workbook：通过。确认页面等待后自动变为 `作成済み`，当前模板为 `ID:5 ACRYLIC_MOVIC 原価計算テンプレート（テンプレート版 11-movic / 公開中）`，无需点击 `テンプレートを適用して計算`。
- Codex in-app browser 自测原価計算明细：通过。确认 `数量/単価` 与 `成本单价` 列出现可编辑 textbox；点击 `明細行を追加` 后新行追加到当前数量 sheet 末尾，删除新行无报错；`他数量へ同期` 先显示确认弹窗并明确同步目标为 `数量 2,000`。
- `mvn -pl services/tcp-quote-api -am test`：通过。新增回归覆盖 `MOVIC + アクリルスタンド` 使用 `v11-movic` 模板首次创建 workbook 时 `AC13 / AF13 / AH13 / AH43` 正确计算，且 1000 / 2000 sheet 无公式错误。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run lint`：通过。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run test -- --testTimeout=10000 -t "quantity calculations|applied template summary|flexible cost quantity"`：通过，相关 3 tests。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run test -- --testTimeout=10000 -t "allows admin users to finalize sales posting"`：通过；完整 Vitest 长跑中该既有 finance 用例曾出现一次异步 flaky，单独复跑通过。
- `docker compose -f docker/docker-compose.local.yml run --rm --no-deps tcp-quote-api mvn -pl services/tcp-core-api,services/tcp-platform-api,services/tcp-quote-api,services/tcp-production-api,services/tcp-delivery-finance-api -am -DskipTests clean package`：通过。用于修复本地 Docker 挂载看到半截 jar 的启动问题。
- 本地后端 `tcp-core-api / tcp-quote-api / tcp-production-api / tcp-delivery-finance-api / tcp-platform-api` 健康检查：全部 `UP`。
- 本地 MySQL Flyway：V101 已应用，`quote_cost_grid_workbook_cells` 中残留 `订购数量` 公式 / 错误数量为 0。
- Codex in-app browser 复验 `http://localhost:5173/estimates/V11-FIX-81614112/calculation`：通过。页面显示 `計算済み`，不再显示 `要確認`；`数量：1,000` 的 `合計金額` 为 `￥254,500`、`数量単価` 为 `￥255`，`数量：2,000` 的 `合計金額` 为 `￥496,500`、`数量単価` 为 `￥248`。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run lint`：公式业务表记修正后复跑通过。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run test -- --testTimeout=10000 -t "formula edit controls"`：通过。覆盖公式编辑弹窗显示 `本体 の 発注数量 × 本体 の 単価`，不再把 raw cell ref 作为默认验收点。
- Codex in-app browser 复验 `http://localhost:5173/estimates/V11-FIX-81614112/calculation`：通过。点击 `AH13` 公式编辑后，弹窗默认显示 `対象：本体 の 金額` 和 `計算内容：本体 の 発注数量 × 本体 の 単価`；折叠编辑项显示同样的业务式，不把 Excel cell ref 作为默认编辑内容。

## Diff Review 清单

- 范围符合 CF-20260519-07 / 12。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock / fallback 业务数据。
- 没有未批准的兼容路径。
- 没有绕过状态机。
- 测试、构建、迁移、API 或浏览器检查已记录。

## 结果

- V11 计划内实现、人工验收修正和复验已完成。客户反馈剩余事项 CF-20260519-07 / 12 已收口；post-demo V6-V11 功能路线图进入全部 Done 状态。
