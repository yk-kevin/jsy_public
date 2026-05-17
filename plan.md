# Master Plan：TCP ERP Demo 后路线图

状态：等待客户反馈和用户确认的新版本计划
负责人：Codex
创建日期：2026-05-16
最后更新：2026-05-17

## 目的

本文件是 TCP ERP 在客户 demo 后的仓库级 master plan。它记录当前产品基线、版本路线图、活跃 ExecPlan 指针和高层决策。

具体实现细节不写在这里。每个客户需求版本或大型内部跟进，都必须创建独立的版本计划文件：

```text
plan.v<version>-<slug>.md
```

版本 ExecPlan 在范围和第一阶段里程碑明确后，再由独立执行线程按计划推进。

## 当前状态

- 客户 demo：已完成。
- Demo 前临时 compass 目标：默认视为已完成。
- 当前产品基线：[product.md](product.md)。
- ExecPlan 标准：[PLANS.md](PLANS.md)。
- 活跃实现版本：无。
- 已完成版本：
  - `plan.v1-demo-frontend-japanese-ui.md`：客户 demo 前全量日语化 QA Gate，覆盖前端、后端错误、shared、migration/seed、远端 DB 和部署验证。
- 当前待确认版本：无。

## 活跃 ExecPlan

当前没有进入 `In Progress` 的实现版本。

待确认计划：无。

V1 已完成，并在 2026-05-17 根据后续源码反馈追加完成语言补扫。V2 已完成，已基于补扫后的最新日语 UI 标签更新演示操作说明书。

## 路线图

| 版本 | 名称 | 状态 | 详细计划 |
| --- | --- | --- | --- |
| V0 | 客户 demo 基线 | Done | 历史资料在 `docs/compass/` |
| V1 | Demo 前全量日语化 QA Gate | Done | `plan.v1-demo-frontend-japanese-ui.md` |
| V2 | 最新演示操作说明书 | Done | `plan.v2-demo-operation-manual.md` |
| V3+ | 后续客户需求版本 | Future | 每个确认后的客户需求单独创建 ExecPlan |

## 已确认决策

- 后续工作遵循 `product.md -> plan.md -> version ExecPlan -> 独立执行线程`。
- `docs/compass/` 保留为历史和业务参考，不再默认代表活跃 backlog。
- Demo 前临时资料和目标默认视为已完成。
- 新工作必须基于客户反馈、客户变更请求或用户确认的内部跟进。
- 涉及客户可见功能、流程、菜单、页面、UI 文案、数据结构或部署行为的需求，必须先整理成版本 ExecPlan，再进入实现。
- 小型非业务 bugfix 可以直接处理，但最终回答需要说明它没有打开新的 ExecPlan。
- 根规划文档和版本 ExecPlan 默认使用中文叙述；客户可见前端 UI 文案统一使用业务日语。

## 版本边界规则

每个未来版本都需要定义：

- 目标。
- 非目标。
- 客户反馈、用户 prompt 或业务触发来源。
- 影响模块。
- 状态机影响。
- 数据和迁移影响。
- API 和前端影响。
- 验证计划。
- 交付物和剩余风险。

Master plan 保持简洁。若某个主题需要实现切片、文件清单、测试命令或浏览器验收记录，应写入对应版本 ExecPlan。

## 进度记录

- 2026-05-16：采用 demo 后 ProductPlanGate 推进模式，新增根产品基线、master plan、ExecPlan 标准和 compass 归档规则。
- 2026-05-17：将根规划文档统一改为中文叙述，并初步登记 demo 后日语 UI 与演示说明书计划。
- 2026-05-17：按用户要求将原合并 V1 拆成两个计划：V1 `plan.v1-demo-frontend-japanese-ui.md` 只处理前端全量日语化；V2 `plan.v2-demo-operation-manual.md` 只处理最新版演示操作说明书。
- 2026-05-17：V1 范围升级为全链路语言 QA Gate 并完成实施；随后按远端 host Nginx 入口要求将 admin 容器端口从 `3010` 调整为 `3000`，补充日语化修正后最终远端部署标签为 `local-upload-20260517150139-8d065d9e`。
- 2026-05-17：根据本地源码反馈追加 V1 语言补扫，清理 `职位`、`制造`、`送付先谁`、`交貨先`、`スタイル别生産結果`、`标题`、`修订履歴`、`公开范围` 等同类中日混写表記，并同步 V2 操作说明书。
- 2026-05-17：按用户要求跳过 mobile，仅对远端 admin 做浏览器 skill 回归；发现并修正远端 DB 中 `无` / `无差异` 残留，新增 `V85__demo_language_simplified_none_cleanup.sql` 并更新 DB backfill/audit，最终远端 admin 可见回归和 DB audit 均通过。
