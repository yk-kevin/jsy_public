# ExecPlan：V10 納品書、ラベル、分納和客户别納品先主数据

状态：Done
负责人：Codex
创建日期：2026-05-19
最后更新：2026-05-19

## 目标

实现 CF-20260519-08 / 11：将納品書按 `客サンプル / 版元サンプル / 量産納品` 区分，将ラベル按 `サンプル分 / 量産納品分` 区分，并让下版・生産連絡可从客户别納品先主数据复用地址，支持多场地、多納期、多数量的分納。

## 非目标

- 不做 V11 的原価計算灵活化、公式维护或商品 / 客户别仕様テンプレート。
- 不改变 V9 的第三方资料包价格隐藏规则。
- 不把分納自动拆成売上計上行；売上計上联动留给后续财务版本。
- 不新增客户门户或独立工厂门户。
- 不新建平行的納品先 / 分納系统；V10 复用并补强现有 production / platform 数据对象。

## 触发来源

用户要求实施 V10 ExecPlan。V10 来自 2026-05-19 客户反馈：

- CF-20260519-08：納品書需要覆盖客サンプル、版元サンプル、量産；ラベル需要区分サンプル分和量産納品分；納品書和ラベル内容从仕様書和納品先主数据带出，不能只做自由文本。
- CF-20260519-11：客户要求分时间、分地点納品；需要按客户维护納品先マスタ，并在案件中支持多納期、多数量。

## 调研记录

- `product.md`：客户反馈后主线要求下版・生産連絡承接仕様書 / ラベル / 納品書 / 分納信息。
- `plan.md`：V10 范围为納品書、ラベル、分納和客户别納品先主数据，领域为 `delivery_finance / platform`。
- `PLANS.md`：本轮涉及页面、API、数据结构和结构化单据，必须使用 version ExecPlan。
- `docs/requirements/salesone-customer-feedback-20260519.md`：确认 V10 对应 CF-20260519-08 / 11。
- `docs/api/contracts.md`、`docs/db/core-entities.md`：V8 / V9 已把支給資材、ラベルタイトル、価格タグコード和资料包出力纳入正式生产资料包。
- 当前代码：`platform_customer_addresses` 已作为客户别地址主数据，但缺少一地址一联系人字段。
- 当前代码：`production_delivery_addresses`、`production_delivery_plans`、`production_delivery_plan_items` 已存在，适合承接分納，不需要新建平行表。
- 当前代码：`production_delivery_document_confirmations` 已记录納品書确认，可扩展 document kind 为 `CUSTOMER_SAMPLE / LICENSOR_SAMPLE / MASS_PRODUCTION`。

## 已确认决策

- 客サンプル、版元サンプル、量産納品書共用同一納品書模板，通过 document purpose 区分。
- サンプル分ラベル和量産納品分ラベル共用同一ラベル结构，通过 label purpose 区分。
- 客户别納品先采用“一地址一联系人”；同地址多联系人用多条納品先记录表达。
- V10 不直接改变売上計上明细拆分。
- V9 已完成本地实施和固定 `http://localhost:5173` 浏览器验收，V10 可以进入实现。

## 需要用户确认的关键取舍

- 无。实施所需关键取舍已在启动前确认。

## 未决问题

- 后续若要求分納自动驱动売上計上行、請求拆分或アラジン行拆分，应创建独立 delivery_finance 版本。
- 后续若客户要求完全不同的样品納品書版式或ラベル版式，应在单据模板版本中扩展。

## 范围

### 范围内

- 新增 DB migration：客户納品先联系人字段、正式生产納品地址的客户主数据来源字段。
- 更新 platform API / API client：客户納品先支持收件部门、收件人、电话。
- 更新 production API / API client：正式生产納品地址支持 `customerAddressId`，納品書确认支持三种 document purpose。
- 更新 `下版・生産連絡` 前端：納品住所按用途维护，多地址、多納期、多数量；納品書按客サンプル / 版元サンプル / 量産切换出力；ラベル按サンプル分 / 量産納品分切换。
- 更新测试、API / DB 文档和 V10 进度记录。

### 范围外

- 不部署远端。
- 不修改客户说明书 DOCX。
- 不新增生产 mock / fallback 业务数据。
- 不自动拆分売上計上行。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 和 master plan 状态落地 | diff review | Done |
| M2 | DB migration、platform / production API、API client | backend tests | Done |
| M3 | 下版前端納品住所、納品書、ラベル | admin type/lint/test + 浏览器验证 | Done |
| M4 | 文档、验证记录和 Diff Review | 命令记录 + diff review | Done |

## 进度记录

- 2026-05-19：创建 V10 ExecPlan，进入 `In Progress`。
- 2026-05-19：完成 V10 DB migration、platform / production API、API client、下版・生産連絡前端、顧客マスタ納品先入口和 API / DB 文档更新。
- 2026-05-19：完成本地测试、迁移应用、Docker 服务重启和固定 `http://localhost:5173` 浏览器验收，进入 `Done`。

## 验证记录

- 2026-05-19：`mvn -pl services/tcp-production-api -am test` 通过，15 tests。
- 2026-05-19：`mvn -pl services/tcp-platform-api -am test` 通过，5 tests。
- 2026-05-19：`mvn -pl services/tcp-delivery-finance-api -am test` 通过，1 test。
- 2026-05-19：`PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin run lint` 通过。
- 2026-05-19：`PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace tcp-erp-admin test` 通过，62 tests。执行中曾误带 Jest 参数 `--runInBand`，Vitest 报 unknown option；去掉参数后通过。
- 2026-05-19：`mvn -pl services/tcp-production-api,services/tcp-platform-api,services/tcp-delivery-finance-api -am package -DskipTests` 通过，用于刷新本地 Docker 运行 jar。
- 2026-05-19：本地 Docker 重新创建 `tcp-production-api`、`tcp-platform-api`、`tcp-delivery-finance-api`，`/actuator/health` 均返回 `UP`。
- 2026-05-19：MySQL `flyway_schema_history` 确认 version `90 - delivery notes labels split shipments` 成功；确认 `platform_customer_addresses.recipient_name` 和 `production_delivery_addresses.customer_address_id` 已存在。
- 2026-05-19：浏览器固定 `http://localhost:5173`，使用 `admin/admin` 登录，验证 `顧客マスタ詳細 > 納品先` 显示納品先名、受取部門、受取担当、住所、電話、既定和附件；验证 `下版・生産連絡 > 納品住所` 支持顧客納品先マスタ、多用途、納品開始日 / 納品終了日、納品数量、受取担当、電話；验证 `納品書出力` 的用途下拉包含 `客サンプル / 版元サンプル / 量産納品`；验证 `ラベル` 显示 `サンプル分ラベル / 量産納品分ラベル`、柄名、商品名、価格タグコード。截图 capture 曾超时，DOM 验收通过。

## Diff Review 清单

- 范围符合 CF-20260519-08 / 11。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock / fallback 业务数据。
- 没有自动拆分売上計上行。
- 没有新增客户门户或独立工厂门户。
- 没有绕过状态机。
- 测试、构建、迁移、API 或浏览器检查已记录。

## 结果

V10 实施完成。納品書、ラベル、分納和客户别納品先主数据已按范围接入现有 production / platform 对象；V10 不改变売上計上明细拆分，不新增客户门户或独立工厂门户。
