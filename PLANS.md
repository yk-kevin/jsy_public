# TCP ERP ExecPlan 规则

本文件定义什么时候需要计划，以及计划如何不再变成长期负担。

## 默认读取顺序

任何非纯问答任务先读：

```text
AGENTS.md
product.md
plan.md
PLANS.md
docs/context-index.md
```

然后只按任务关键词读取必要模块文档。不要默认全量读取 `docs/`。

## 什么时候需要 ExecPlan

凡是会改变以下内容的任务，都需要一个活跃 `plan.v<version>-<slug>.md`：

- 业务流程、状态、审批或状态机。
- 菜单、页面、用户可见流程或 UI 文案。
- API 契约或后端领域逻辑。
- 数据库表结构、迁移、种子数据或结构化单据。
- Excel、PDF、Grid 或导出模板。
- 部署拓扑或生产行为。
- 跨模块行为。

小型、明确、非业务修复可以直接处理，但最终回答需要说明没有打开新的 ExecPlan。

## 计划生命周期

```text
Draft -> Awaiting Confirmation -> In Progress -> Validating -> Diff Review -> Done
                                      -> Blocked
```

只有 `In Progress` 之后才允许进入业务代码实现。发现计划不成立时，先更新 ExecPlan，再继续。

## 计划写法

活跃 ExecPlan 应保持短而可执行，包含：

- 目标。
- 非目标。
- 触发来源。
- 已确认决策。
- 未决问题。
- 范围内 / 范围外。
- 里程碑。
- 验证记录。
- Diff Review。
- 结果。

不要把聊天流水、截图过程、历史版本叙事塞进 ExecPlan。它是执行边界，不是档案馆。

## 完成后的处理

完成后只把仍有长期价值的结论同步到当前文档：

- 产品事实 -> `product.md`
- 下一步和当前状态 -> `plan.md`
- AI 读取规则 -> `docs/context-index.md` 或 `AGENTS.md`
- 模块契约 -> `docs/api`、`docs/db`、`docs/architecture`、`docs/flows`、`docs/requirements`

已完成 ExecPlan 不作为默认上下文长期保留。历史由 Git 保存。
