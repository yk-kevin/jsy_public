# Plan: 下版・生産連絡交货地址 List

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | `docs/compass/production-delivery-address-list/spec.md` |
| Start Trigger | 2026-05-04 用户确认交货地址 list 理解正确并要求开始执行。 |
| End Condition | 代码实现、验证完成，并把验证结果写回本 plan。 |
| Last Updated | 2026-05-04 |

## Prompt Intake

| 日期 | Prompt 摘要 | 处理 |
| --- | --- | --- |
| 2026-05-04 | 修改下版/生产联络 tab「交货地址」为灵活 list，第一条量产客户地址，后续来自打样样品发送组织，备注可命名上传。 | 已写入 spec，本 plan 拆分实现。 |
| 2026-05-04 | 用户确认对象、日期默认、客户唯一地址、样本数量来源、备注新增上传规则。 | 已写入 spec Data Rules 和 Acceptance Criteria。 |

## Scope In

- 后端聚合初始化量产客户地址和样品送付地址。
- 前端交货地址 tab 改为 list UI。
- 交货地址保存同时保存地址、日期区间和数量计划。
- 每条地址上传多个可命名备注附件。
- 相关类型更新和测试/构建验证。

## Scope Out

- 不做客户签收。
- 不新增配送财务完整模型。
- 不做旧 UI 并行兼容路径。

## Implementation Slices

| Slice | Status | Modules | 内容 | 验收方式 |
| --- | --- | --- | --- | --- |
| S0 Spec/Plan Gate | DONE | docs | 新建本 spec/plan，spec 为 ACTIVE，plan 为 IN_PROGRESS。 | 文档存在且用户 prompt 已归档。 |
| S1 Backend Data Projection | DONE | `tcp-production-api` | 从打样样品流水初始化样本交货地址；地址 list 保存交货开始日、结束日和数量。 | 后端测试通过。 |
| S2 API Types | DONE | `@tcp/api-client` | 地址类型补充交货开始日、结束日、数量、来源样品流水字段。 | 前端 TypeScript 通过。 |
| S3 Frontend List UI | DONE | `tcp-erp-admin` | 重做交货地址 tab 为 list；移除旧汇总主 UI；支持新增条目。 | 前端 TypeScript 通过。 |
| S4 Address Notes | DONE | `tcp-erp-admin`, platform files | 每条地址备注附件按地址归属上传和折叠展示。 | 前端 TypeScript 通过。 |
| S5 Verification | DONE | tests/docs | 跑相关前后端验证，把结果写回 Verification Log。 | 命令记录完成。 |

## Verification Log

| 时间 | 命令/验收 | 结果 |
| --- | --- | --- |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过；交货地址 list UI、地址备注附件、API type 字段类型检查通过。 |
| 2026-05-04 | `mvn -q -pl services/tcp-production-api -am -DskipTests package` | 通过；production API 和共享模块编译通过。 |
| 2026-05-04 | `mvn -q -pl services/tcp-production-api -am test` | 通过；测试已更新并覆盖客户地址 + 样本送付地址自动聚合。 |

## Risks

- 样本送付流水当前没有地址和手机字段，所以这些字段按 spec 保持空。
- 当前 production API 的地址保存是增量更新，若需要删除地址需谨慎处理已绑定的备注附件。
