# Customer Master Detail Edit Plan

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-05 用户提出客户主数据编辑改成进入详情页 |
| End Condition | 列表页新建/编辑进入详情页，详情页可维护客户基础信息和现有子数据 |
| Last Updated | 2026-05-05 |

## Summary

本轮将客户主数据从“列表页抽屉编辑”调整为“列表页索引 + 详情页编辑”。不扩展未确认的新字段，先给后续 meeting 内容留出稳定页面骨架。

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 处理状态 |
| --- | --- | --- | --- |
| 2026-05-05 | 客户主数据 meeting 内容很多，编辑直接进入详情页编辑 | spec 1/2/5/8 | 已纳入 |
| 2026-05-05 | 客户主数据详情页混乱且重复字段多 | spec 5/8 | 本轮继续调整 |

## Scope

### In

- 新增客户详情/新建路由。
- 新增客户详情页，承接基础信息、客户担当、纳品先、交货注意。
- 列表页移除编辑抽屉，行操作改为进入详情。
- 后端新增客户详情 GET 与客户 PATCH 更新接口。
- API client 增加 `getCustomer` / `updateCustomer`。
- 详情页改为 Tab 分区。
- 基础信息字段重新分组和命名，避免中文界面字段重复。
- 后端 PATCH 需要保留未提交字段，避免详情页隐藏重复字段后误清空历史值。

### Out

- 新增 meeting 字段。
- 客户主数据删除、审批、履历、导入导出。
- 历史数据迁移。

## Implementation Slices

| Slice | 内容 | 主要文件/模块 | 验收 |
| --- | --- | --- | --- |
| 1 | 后端客户详情与更新接口 | `services/tcp-platform-api` | Maven package 通过 |
| 2 | API client 方法 | `packages/api-client` | 前端编译引用通过 |
| 3 | 顧客マスタ列表瘦身与详情页 | `apps/tcp-erp-admin/src/pages/masters` | 列表、新建、详情路由可渲染 |
| 4 | 路由与测试 mock | `apps/tcp-erp-admin/src/routes`, `App.test.tsx` | route 回归通过 |
| 5 | 详情页信息架构整理 | `CustomerDetailPage.tsx`, `theme.css` | 字段分区清晰，重复字段从基础信息移出 |
| 6 | PATCH 保留未提交字段 | `PlatformMasterController.java` | 隐藏字段不会被更新接口误置空 |

## Data / Migration

- 不新增表和迁移。
- 仅复用 `platform_customers` 等现有主数据表。

## Frontend

- `/masters/customers`：列表页。
- `/masters/customers/new`：新建详情页。
- `/masters/customers/:customerId`：编辑详情页。

## Backend

- `GET /api/platform/v1/masters/customers/{customerId}`。
- `PATCH /api/platform/v1/masters/customers/{customerId}`。

## Regression

- 前端 route smoke test。
- 前端 lint。
- `tcp-platform-api` Maven package。

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin run lint` | 通过 | 使用 bundled Node runtime |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx` | 通过 | 61 tests passed |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "renders route"` | 通过 | 详情路由与菜单选中逻辑调整后复测通过 |
| 2026-05-05 | 详情页 Tab 分区后再次执行 `npm --workspace apps/tcp-erp-admin run lint` | 通过 | 类型检查通过 |
| 2026-05-05 | 详情页 Tab 分区后再次执行 `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "renders route"` | 通过 | 路由标题已更新为中文 |
| 2026-05-05 | 详情页 Tab 分区后再次执行 `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx` | 通过 | 61 tests passed |
| 2026-05-05 | 详情页 Tab 分区后再次执行 `mvn -pl services/tcp-platform-api -am -DskipTests package` | 通过 | PATCH 保留未提交字段后后端 package 通过 |
| 2026-05-05 | `mvn -pl services/tcp-platform-api -am -DskipTests package` | 通过 | 后端 platform API 编译打包通过 |
| 2026-05-05 | `jar tf services/tcp-platform-api/target/tcp-platform-api-0.1.0-SNAPSHOT.jar` | 通过 | jar 可读 |
| 2026-05-05 | 本地 Docker platform API 重启并检查 `http://localhost:8085/actuator/health` | 通过 | status `UP` |
| 2026-05-05 | in-app browser 验证 `/masters/customers`, `/masters/customers/new`, `/masters/customers/:customerId` | 通过 | 列表、新建详情、已有客户详情均可进入 |
| 2026-05-05 | in-app browser 验证客户详情页信息架构 | 通过 | 首屏为基础信息 Tab，子数据进入联系人/交货地址/交货注意 Tab，基础信息按客户识别、销售/财务默认值、公司地址/备注分组 |

## Risks

| 风险 | 处理 |
| --- | --- |
| 新字段尚未确认导致过度设计 | 本轮只搬迁编辑形态，不新增业务字段 |
| 详情页子数据较多导致一次加载失败 | 各子数据独立加载并用现有接口维护 |

## Done Definition

- 代码实现完成。
- 前端测试、lint 和后端 package 通过。
- Verification Log 更新为实际结果。
