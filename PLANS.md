# TCP ERP ExecPlan 标准

本文件定义客户 demo 后 Codex 处理 TCP ERP 后续工作的方式。

大型任务或业务相关任务必须遵循以下流程：

```text
读取 product.md / plan.md / PLANS.md
  -> 调研相关历史 compass 和业务文档
  -> 创建或更新 version ExecPlan
  -> 用户确认关键取舍和第一 milestone
  -> 独立线程按 milestone 实现
  -> 实现过程中持续更新 ExecPlan
  -> 执行验证
  -> 进行 diff review
```

## 何时必须使用 ExecPlan

凡是会改变以下内容的任务，都必须使用版本 ExecPlan：

- 业务流程、状态、审批或状态机。
- 菜单、页面、用户可见流程或 UI 文案。
- API 契约或后端领域逻辑。
- 数据库表结构、迁移、种子数据或结构化单据。
- Excel/PDF/Grid 模板。
- 部署拓扑或生产行为。
- 跨模块行为。

小型、明确、非业务修复可以直接处理，前提是不改变产品行为。最终回答中需要说明这是小修，没有打开新的 ExecPlan。

## 计划文件位置

根规划文件：

```text
product.md
plan.md
PLANS.md
```

版本专用 ExecPlan 位于仓库根目录：

```text
plan.v<version>-<slug>.md
```

示例：

```text
plan.v1-customer-feedback-triage.md
plan.v2-final-quote-customer-change.md
plan.v3-production-delivery-adjustments.md
```

除非用户明确要求新结构，否则不要新增并行的顶层 `specs/` 或 `plans/` 目录。

## 文档语言规则

- 根规划文档、版本 ExecPlan、验证记录和演示操作说明书默认使用中文叙述。
- 文件名、命令、路径、代码标识、状态枚举和必要的英文技术名词可以保留原文。
- 客户 demo 可见的前端 UI 文案必须使用业务日语。
- 如果操作说明书是内部演示人员使用，可以使用中文说明并保留日语 UI 标签；如果要直接给日本客户，应输出全文日语版。

## 必需的 ExecPlan 结构

```md
# ExecPlan：<版本名称>

状态：Draft | Awaiting Confirmation | In Progress | Validating | Diff Review | Done | Blocked
负责人：Codex
创建日期：YYYY-MM-DD
最后更新：YYYY-MM-DD

## 目标

描述本版本要达成的客户或产品结果。

## 非目标

列出本版本不会修改的内容。

## 触发来源

记录启动本版本的客户反馈、用户 prompt 或内部事件。

## 调研记录

列出已读取的文件，以及从这些文件中确认的决策。

## 已确认决策

记录由用户、产品基线、现有代码或历史文档确定的决策。

## 需要用户确认的关键取舍

列出实现前必须确认的决策。

## 未决问题

列出未解决问题，并标记是否阻塞。

## 范围

### 范围内

- ...

### 范围外

- ...

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | <最小可交付增量> | <命令/检查> | Pending |

## 进度记录

- YYYY-MM-DD HH:mm：<变更或调研结论>

## 验证记录

- YYYY-MM-DD HH:mm：`<command>` -> pass/fail/not available，附简短说明。

## Diff Review 清单

- 范围符合已确认里程碑。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock/fallback 业务数据。
- 没有未批准的兼容路径。
- 没有绕过状态机。
- 测试、构建、迁移、API 或浏览器检查已记录。

## 结果

总结最终行为、验证结果和剩余风险。
```

## 与 `docs/compass/` 的关系

`docs/compass/` 保留为历史资料。它记录 demo 前形成客户 demo 基线时的业务研究、临时 spec 和执行记录。

2026-05-16 之后，不要默认把旧 compass 文件当成新的实现授权。若客户请求重新打开旧业务范围，新的版本 ExecPlan 应在调研记录中引用相关 compass 文件，并明确哪些旧结论仍有效、哪些已被新客户反馈覆盖。

## 独立线程规则

每个已确认的版本 ExecPlan 应由独立实现线程执行。执行线程应：

- 先读取 `product.md`、`plan.md`、`PLANS.md` 和本版本 ExecPlan。
- 只读取相关历史 `docs/compass/` 文件和必要业务文档。
- 将实现限制在已确认里程碑内。
- 在决策、验证和风险变化时及时更新 ExecPlan。
- 完成时报告验证结果和剩余风险。
