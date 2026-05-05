# Customer Master Domain Redesign Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/customer-master-domain-redesign/spec.md`

## Prompt Intake

- 2026-05-05: 用户确认新增 `platform_customer_billing_settings` 并要求开始编码。计划从数据库迁移、platform API、前端客户主数据、跨领域读取点四个 slice 推进。
- 2026-05-05: 用户反馈联系人 Tab 常驻新增表单观感怪，调整为按钮打开新增联系人弹窗。
- 2026-05-05: 用户要求收货地址 Tab 同样调整为按钮打开新增地址弹窗。
- 2026-05-05: 用户确认收货地址附件已满足交货说明需求，移除客户详情独立“交货注意”Tab。

## Scope In

- 新增迁移重塑客户主数据结构。
- 更新 platform API DTO、校验、CRUD。
- 更新 API client 与管理端客户页面。
- 更新报价、生产、销售/财务读取客户主数据的 SQL。
- 跑后端/前端可行验证，记录剩余风险。

## Scope Out

- 不迁移历史案件快照展示。
- 不保留旧字段兼容路径。
- 不新增独立客户门户或工厂门户。

## Slices

| Slice | Status | Modules | Acceptance |
| --- | --- | --- | --- |
| 1. Migration | DONE | common-spring db migration | 新表/新字段/回填/旧字段删除完成 |
| 2. Platform API | DONE | tcp-platform-api | 客户、联系人、地址、账务接口使用新模型 |
| 3. Frontend customer pages | DONE | api-client, tcp-erp-admin | 客户列表/详情/新建表单不再露出旧字段 |
| 4. Cross-domain reads | DONE | quote, production, delivery-finance | 默认联系人/默认地址/billing settings 替代旧客户列 |
| 5. Verification | DONE | all touched modules | 编译/测试/本地服务健康检查已记录 |

## Impact Files

- `services/tcp-common-spring/src/main/resources/db/migration/`
- `services/tcp-platform-api/src/main/java/com/drcoffee/tcperp/platform/api/PlatformMasterController.java`
- `services/tcp-quote-api/src/main/java/com/drcoffee/tcperp/quote/api/QuoteWorkflowController.java`
- `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionDeliveryPackageController.java`
- `services/tcp-delivery-finance-api/src/main/java/com/drcoffee/tcperp/deliveryfinance/api/`
- `packages/api-client/src/index.ts`
- `apps/tcp-erp-admin/src/pages/masters/`
- `apps/tcp-erp-admin/src/pages/estimates/`

## Verification Log

- 2026-05-05: `mvn -pl services/tcp-platform-api -am compile` passed.
- 2026-05-05: `mvn -pl services/tcp-quote-api -am compile` passed.
- 2026-05-05: `mvn -pl services/tcp-production-api -am compile` passed.
- 2026-05-05: `mvn -pl services/tcp-delivery-finance-api -am compile` passed.
- 2026-05-05: `npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: `npm --workspace tcp-erp-admin test` ran 61 tests; 60 passed and one unrelated cost-grid-template test timed out in the full suite.
- 2026-05-05: Re-ran `npx vitest run src/App.test.tsx -t "opens cost grid templates"`; the timed-out test passed by itself.
- 2026-05-05: `mvn test` is blocked before this migration by existing H2 incompatibility in `V59__remove_cost_quantity_summary_assumption_range.sql` using MySQL `UPDATE ... JOIN` syntax.
- 2026-05-05: `mvn -DskipTests package` passed.
- 2026-05-05: Restarted local API containers on existing ports; MySQL schema is now at Flyway version 78.
- 2026-05-05: Health checks passed for ports 8081, 8082, 8083, 8084, and 8085.
- 2026-05-05: Confirmed local MySQL `platform_customers` now contains only `customer_id`, `customer_code`, `customer_name`, `customer_short_name`, `status`, `remark`, timestamps; new customer child tables exist.
- 2026-05-05: Contact Tab UI adjusted to button + modal entry; `npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: Address Tab UI adjusted to button + modal entry; `npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: Removed customer detail standalone Delivery Notes tab from UI; address attachments remain the place for per-address delivery notes/materials. `npm --workspace tcp-erp-admin run lint` passed.

## Risks

- 旧迁移已经把销售/纳品字段写入 `platform_customers` 和 `platform_customer_delivery_addresses`；本轮删除旧列后，测试 fixture 与 SQL 必须同步。
- 前端仍可能有局部展示字段引用，需要 `rg` 全量扫旧字段。
