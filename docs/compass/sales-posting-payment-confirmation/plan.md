# 売上計上・入金確認 Plan

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-05 用户确认入金不是必须、多行売上，其余按 Codex 建议开始执行 |
| End Condition | 新表、API、前端财务页和导出链路完成并通过聚焦验证 |
| Last Updated | 2026-05-05 |

## Summary

本轮把当前 `付款确认・订单书发行` 财务页改为 `売上計上・入金確認`，新增结构化売上計上头表和多行明细表，让 Excel 取込模板字段从页面和 API 中保存，而不是临时拼接或写入备注。

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 处理状态 |
| --- | --- | --- | --- |
| 2026-05-05 | Excel 是业务模板，不是导入目标；页面要 SaaS 化 Excel 功能 | spec 1/2/4/5 | 已写入 |
| 2026-05-05 | 页面按 Codex 建议重命名，可新增财务字段，倾向新表 | spec 2/5/6 | 已写入 |
| 2026-05-05 | 入金确认不是必须，一个案件直接支持多行売上，其余按建议执行 | spec 2/4/6/8 | 已写入 |
| 2026-05-05 | 销售计上页面出现 Not Found；删除 `最終見積` 和 `受注・売上` 一级菜单，其下无关代码/表/页面删除 | spec 5/6 | 已处理 |
| 2026-05-05 | 删除页面上的 `客户订购书` 卡片、收到状态/接收日、`销售计上状态` 卡片；明确 `注文NO` 不是交货单号 | spec 5 | 已处理 |
| 2026-05-05 | 用户指出 `売上計上ヘッダー` 藏在右侧且布局奇怪，要求说明模块意义 | spec 5 | 已处理 |
| 2026-05-05 | 用户指出前端下拉不应展示 `1`、`2`、`01` 等后端代码，只展示文字含义 | spec 5 | 已处理 |
| 2026-05-05 | 用户明确客户代码从客户信息带出，客户主数据需要可录入；负责人代码从系统带出，并询问负责人含义 | spec 5 | 已处理 |
| 2026-05-05 | 用户确认负责人代码先用本系统用户 + 角色体系 | spec 5 | 已处理 |
| 2026-05-05 | 页面主要展示名称；客户支持多个交货地址并自动带出地址；明确 `相手先NO` 来源；销售明细从系统带出商品字段 | spec 5/6 | 已实现；本地 Docker runtime 验证阻塞 |
| 2026-05-05 | 用户要求去掉顶部阶段条，因为 Excel 里没有体现且页面首屏负担重 | spec 5 | 已处理 |
| 2026-05-05 | 用户确认 `交貨先` 直接取系统 `納品先` 名称；`出荷日付` 取下版/生产联络中量产交货单确认无误时间；追问负责人代码来源 | spec 5 | 已写入；待实现出荷日付来源调整 |
| 2026-05-05 | 用户指出客户代码不应为空；売上計上页要同时展示客户代码和客户名称；交货地址代码要展示 case 默认納品先代码和地址信息；未来新 case 在前序页面下拉选择客户納品先 | spec 5 | 已写入；本轮处理默认值和页面展示 |
| 2026-05-05 | 用户要求补充交货单确认时间；交货单确认页面显示量产确认时间、各样本确认时间；销售计上出货日期取量产交货单确认无误时间；负责人代码旁显示负责人姓名 | spec 5/6 | 已写入；本轮实现 |
| 2026-05-05 | 用户确认 `相手先NO` 应在下版/生产联络阶段录入订购书编号，前端必填，补填当前数据库并在销售计上展示 | spec 5/6 | 已写入；本轮实现 |

## Scope

### In

- 新增 `delivery_sales_postings` / `delivery_sales_posting_lines` 迁移。
- 新增 delivery-finance sales posting API。
- 改造 sales import export 读取结构化 posting 数据。
- 改造 admin 财务菜单、路由、页面和 API client。
- 更新聚焦测试。
- 修复 sales posting 关联对象 404 导致整页失败。
- 删除 `最終見積` 和 `受注・売上` 一级菜单和旧正式页面路由。
- 删除 finance sales posting 详情页中非 Excel 本体的客户订购书/销售计上状态汇总卡片。
- 将 `売上計上ヘッダー` 改为全宽的 Excel 表头字段录入区。
- 将 `現金区分`、`取引区分コード` 等下拉的用户可见 label 改为纯文字，内部 value 保持代码值。
- 追加客户主数据/用户主数据到売上計上字段的自动带出规则。
- 客户主数据新增多个交货地址维护，并作为売上計上納品先来源。
- 売上計上页展示名称/地址为主、代码为辅；商品明细字段从商品主数据/最终报价源头带出。

### Out

- 真实 Aladdin API。
- 应收账款核销。
- 客户门户或工厂门户。
- 复杂自动拆分多 SKU/多纳品规则。

## Implementation Slices

| Slice | 状态 | 内容 | 主要文件/模块 | 验收 |
| --- | --- | --- | --- | --- |
| 1 | DONE | 罗盘文件 | `docs/compass/sales-posting-payment-confirmation` | spec IMPLEMENTED, plan DONE |
| 2 | DONE | 数据迁移 | `tcp-common-spring` migrations | 新增 V70 表结构 |
| 3 | DONE | 后端 API | `tcp-delivery-finance-api` | 创建/保存/确认/finalize |
| 4 | DONE | 导出链路 | `SalesImportExportController` | 导出读取 posting |
| 5 | DONE | 前端和 API client | `packages/api-client`, `apps/tcp-erp-admin` | 菜单和页面重命名，支持多行 |
| 6 | DONE | 测试和验证 | Maven/Vitest focused | 聚焦通过；全量 Maven 被既有 V59 H2 兼容问题阻塞 |
| 7 | DONE | Not Found 修复与菜单收敛 | `tcp-erp-admin` | sales posting 以主对象加载；旧一级菜单/路由删除 |
| 8 | DONE | Finance 页面信息块精简 | `FinanceOrderIssuePage` | 不展示客户订购书卡片和销售计上状态卡片 |
| 9 | DONE | 売上計上基本信息布局调整 | `FinanceOrderIssuePage` | Excel 表头字段不再挤在右侧窄栏 |
| 10 | DONE | 下拉展示文案去代码化 | `FinanceOrderIssuePage` | 前端显示纯文字，提交仍为代码值 |
| 11 | DONE | 客户代码与担当者代码来源整理 | customer master, user master, sales posting API/UI | 客户代码从客户主数据带出；担当者代码从案件营业负责人/用户主数据带出 |
| 12 | DONE | 名称优先展示、客户多交货地址、商品明细自动带出 | customer delivery addresses, product master, sales posting API/UI | 财务页自动展示交货地址正文；客户可维护多地址；明细商品字段不再无来源空白 |
| 13 | DONE | 移除顶部阶段条 | `FinanceOrderIssuePage` | 页面不再显示明細作成/入金確認/数据确定等步骤条 |
| 14 | DONE | 交貨先与出荷日付来源调整 | `SalesPostingService`, `FinanceOrderIssuePage` | 交貨先默认显示納品先名称；出荷日付不再取预计交期/泛出荷状态，改为量产交货单确认无误时间或留空 |
| 15 | DONE | 客户/納品先代码默认值与展示 | `SalesPostingService`, migration, `FinanceOrderIssuePage` | 得意先コード fallback 到系统客户编号；默认納品先代码/名称补齐；页面同时展示客户名称、客户代码、交货先、交货地址代码和地址 |
| 16 | DONE | 交货单确认时间与负责人姓名展示 | production/delivery-finance/admin | 结构化保存量产/样本交货单确认时间；销售计上出荷日付取量产确认时间；销售计上显示负责人姓名 |
| 17 | DONE | 下版/生产联络录入客户订单号 | production/admin/delivery-finance DB | 下版页 `客户订单号` 必填，保存到 `delivery_customer_orders.order_no`；销售计上 `相手先NO` 自动展示 |

## Data / Migration

- 新增 `V70__sales_postings.sql`。
- `delivery_sales_postings` 以 `case_id` 唯一保存当前有效売上計上头信息。
- `delivery_sales_posting_lines` 通过 `sales_posting_id` 保存多行明细。
- 不修改历史表语义；`delivery_sales_imports` 保持取込状态。

## Frontend

- 左侧菜单 `财务 -> 売上計上・入金確認`。
- 列表路由 `/finance/sales-postings`。
- 详情路由 `/finance/:caseNo/sales-posting`。
- 页面展示入金/掛け确认表单、头信息表单、多行明细表和导出/取込入口。

## Backend

- 新增 `SalesPostingController`。
- `GET` 自动确保 posting 草稿存在。
- `PUT` 保存可编辑字段和多行明细。
- `confirm-payment` 支持 `PAID` 与 `CREDIT`，入金不强制。
- `finalize` 校验基础必填与金额后锁定为 `FINALIZED`。
- `SalesImportExportController` preview/export 优先读取新表。

## Regression

- 保持既有顧客発注書受領和売上取込状态 API。
- 保持 `business_files` 和 `sales_export_history` 输出履历。

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-05 | `mvn -q -pl services/tcp-delivery-finance-api -am test` | 通过 | delivery-finance 聚焦测试通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | `tsc --noEmit` 通过；系统 Homebrew Node 因 ICU 动态库缺失不可用，使用 bundled Node |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx` | 通过 | 70 tests passed |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting\|final quote confirmation"` | 通过 | 3 focused tests passed after final UI warning cleanup |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx` | 通过 | Not Found 修复、finance sales posting、旧 sales import 路由移除回归；55 tests passed |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" node -e "JSON.parse(...)"` | 通过 | `docs/architecture/current-frontend.json` JSON 格式有效 |
| 2026-05-05 | `rg` 扫描旧正式路由/页面名 | 通过 | 正式路由、菜单和页面文件已无旧入口；测试中仅保留移除验证，文档中仅保留收敛说明 |
| 2026-05-05 | 本地 8084 runtime 修复：重打包 `tcp-delivery-finance-api` 并重启 Docker 服务 | 通过 | 截图中的 404 来自旧 jar 未包含 `SalesPostingController`；删除损坏 target jar 后 `mvn -pl services/tcp-delivery-finance-api -am -DskipTests package` 成功，Flyway 应用 V70，`/api/delivery-finance/v1/sales-postings/1012` 返回 200 |
| 2026-05-05 | `curl` 检查 8081-8085 health 与 finance 页面关键接口 | 通过 | 8081-8085 均 UP；case/customer-order/sales-import/sales-posting 均可用。`final-estimates/1012` 仍为业务空状态 404，前端按 optional 处理，不再阻断页面 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | 删除客户订购书/销售计上状态卡片后 TypeScript 通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting\|removed sales import"` | 通过 | 7 focused tests passed；覆盖 finance 页面不展示客户发注书/销售计上状态卡片 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | `売上計上ヘッダー` 改为全宽 `売上計上基本情報` 后 TypeScript 通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting\|removed sales import"` | 通过 | 7 focused tests passed；覆盖新标题和财务页关键流 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | 下拉 label 去代码化后 TypeScript 通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting\|removed sales import"` | 通过 | 7 focused tests passed；覆盖前端不展示 `2 掛け` / `01 通常売上` |
| 2026-05-05 | `mvn -pl services/tcp-platform-api,services/tcp-delivery-finance-api -am -DskipTests package` | 通过 | Java 编译通过；新增 `sales_staff_code` 后 platform/delivery-finance 均可打包 |
| 2026-05-05 | `mvn -q -pl services/tcp-platform-api -am test` | 通过 | platform 用户 API 聚焦测试通过，覆盖 `salesStaffCode` 创建/返回 |
| 2026-05-05 | `mvn -q -pl services/tcp-delivery-finance-api -am test` | 通过 | delivery-finance 聚焦测试通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting\|masters/customers\|settings/users"` | 通过 | 8 focused tests passed；覆盖财务页、客户主数据入口、用户权限入口 |
| 2026-05-05 | Docker 挂载内重打包并重启 `tcp-platform-api` / `tcp-delivery-finance-api` | 通过 | 宿主机 jar 与 Docker 挂载曾出现截断不一致；在容器视角重打包后服务 UP，Flyway 已应用 V71 |
| 2026-05-05 | `curl` 验证本地 runtime | 通过 | 8084/8085 health UP；`flyway_schema_history` 已到 V71；`/api/platform/v1/users` 返回 `salesStaffCode`；sales posting 草稿返回 `staffCode` |
| 2026-05-05 | 解析客户 Excel `項目定義` | 通过 | `相手先NO` 定义为 `相手先側の管理番号`，备注为 `顧客注文番号など`，本系统按客户发注书 `order_no` 带出 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | 名称优先展示、客户多交货地址、商品マスタ入口后 TypeScript 通过 |
| 2026-05-05 | `mvn -pl services/tcp-platform-api,services/tcp-delivery-finance-api -am -DskipTests package` | 通过 | V72、新地址接口、sales posting DTO/SQL 编译通过 |
| 2026-05-05 | `mvn -q -pl services/tcp-platform-api -am test` | 通过 | platform 聚焦测试通过 |
| 2026-05-05 | `mvn -q -pl services/tcp-delivery-finance-api -am test` | 通过 | delivery-finance 聚焦测试通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting\|masters/customers\|settings/users"` | 通过 | 8 focused tests passed |
| 2026-05-05 | Docker runtime 重打包/重启 | 阻塞 | Docker CLI 卡在 `context inspect`，`5173` Docker proxy 占用端口但无响应；已停止挂住的 `docker compose run`，未切换到其它端口 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | 移除顶部阶段条后 TypeScript 通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting"` | 通过 | 6 focused tests passed；保留操作区轻量 `取込済み` 标签，不恢复阶段条 |
| 2026-05-05 | `mvn -q test` | 阻塞 | 在既有 `V59__remove_cost_quantity_summary_assumption_range.sql` 失败，H2 不支持该迁移的 `UPDATE ... JOIN ... SET`；本轮新增 V70/V71 尚未被执行到 |
| 2026-05-05 | `curl -I http://localhost:5173/` | 通过 | 5173 已有本地前端服务响应 HTTP 200 |
| 2026-05-05 | Docker Desktop 重启后检查本地数据库和 API runtime | 通过 | MySQL `tcp-erp-mysql` 为 healthy；8081-8085 均 UP；5173 HTTP 200 |
| 2026-05-05 | 修复 `tcp-delivery-finance-api` runtime 空数据/404 | 通过 | 该服务容器曾退出，原因是 target jar 只有 74KB 且缺少 Spring Boot manifest；重新执行 `mvn -pl services/tcp-delivery-finance-api -am -DskipTests package` 后 jar 为 38MB，重启服务成功 |
| 2026-05-05 | 通过 5173 代理验证业务接口 | 通过 | `/api/platform/v1/auth/login`、`/api/platform/v1/masters/customers`、`/api/core/v1/cases`、`/api/delivery-finance/v1/sales-postings/1012` 均返回数据 |
| 2026-05-05 | `mvn -pl services/tcp-delivery-finance-api -am -DskipTests package` | 通过 | V73 和 customer/delivery fallback SQL 编译打包通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | 客户名称/客户代码/交货先/交货地址代码展示调整后 TypeScript 通过 |
| 2026-05-05 | `mvn -q -pl services/tcp-delivery-finance-api -am test` | 通过 | delivery-finance 聚焦测试通过；V73 在 H2 测试库可执行 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting"` | 通过 | 6 focused tests passed |
| 2026-05-05 | Docker runtime 重打包并重启 `tcp-delivery-finance-api` | 通过 | Docker 文件视图一度仍看到 75KB 瘦 jar；在容器视角重新执行 Maven 打包后 jar 为 38MB，服务启动成功 |
| 2026-05-05 | 5173 代理验证案件 `QF-2026-0504-TOKYO-BEIJING-121334` sales posting | 通过 | `customerCode=C0015`，`deliveryCode=C0015-D001`，`deliveryNameShort=東京運動会北京実行委員会-121334`，`deliveryAddressText` 正常返回 |
| 2026-05-05 | `mvn -q -pl services/tcp-production-api,services/tcp-delivery-finance-api -am test` | 通过 | production / delivery-finance 聚焦测试通过；补齐 H2 测试 schema 中的交货单确认时间表 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | 交货单确认时间、负责人姓名展示后 TypeScript 通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "sales posting\|delivery preparation"` | 通过 | 6 focused tests passed；覆盖 sales posting 回归 |
| 2026-05-05 | Docker runtime 重打包并重启 `tcp-production-api` / `tcp-delivery-finance-api` | 通过 | 容器视角 jar 分别为 39MB / 38MB；8083、8084 health 均 UP；Flyway 已应用 V74 |
| 2026-05-05 | 5173 代理验证当前案件交货单确认时间和 sales posting | 通过 | `production_delivery_document_confirmations` 已记录 package 2 的量产交货单确认；`/sales-postings/1012` 返回 `shipDate=2026-05-05`、`staffCode=U0001`、`staffName=管理者` |
| 2026-05-05 | `mvn -q -pl services/tcp-production-api,services/tcp-delivery-finance-api -am test` | 通过 | 下版/生产联络 DTO 追加 `customerOrderNo`、sales posting 刷新 `partnerNo/orderNo` 后后端聚焦通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin lint` | 通过 | 下版页 `客户订单号` 必填字段和 API 类型更新后 TypeScript 通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "production contact\|sales posting"` | 通过 | 12 focused tests passed；覆盖生产联络与销售计上回归 |
| 2026-05-05 | Docker runtime 重打包并重启 `tcp-production-api` / `tcp-delivery-finance-api` | 通过 | 容器视角 jar 为 39MB / 38MB；8083、8084 health 均 UP |
| 2026-05-05 | 补填当前案件客户订单号并通过 5173 代理验证 | 通过 | `delivery_customer_orders.order_no` 已补为当前案件号；下版 API 返回 `customerOrderNo`，sales posting 返回 `partnerNo` 和明细 `orderNo` |

## Risks

| 风险 | 处理 |
| --- | --- |
| 当前 preview 只自动生成一行，与未来多 SKU/多出货不同 | 表结构直接支持多行；本轮默认一行，用户可增行 |
| 入金不强制可能与“付款确认”旧文案冲突 | 页面命名改为 `売上計上・入金確認`，确认类型支持掛け |
| 导出读取新表后旧案件没有 posting | GET/preview 自动 ensure 草稿 |

## Done Definition

- 迁移、API、前端、测试完成。
- plan Verification Log 写入实际命令和结果。
- 页面不再显示旧 `付款确认・订单书发行` 作为菜单/标题。
