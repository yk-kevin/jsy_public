# TCP ERP 当前计划

状态：V30 Done / Next Ready
最后更新：2026-05-24

本文件只服务下一次决策。已完成版本、demo 过程、旧截图说明书和历史研究记录不再作为当前计划维护。

## Now

- 最近完成业务计划：`plan.v30-production-sku-delete-button.md`，状态 Done。
- 上一个完成计划：`plan.v28-label-template-master.md`，状态 Done。
- 同日完成修正：`plan.v29-production-contact-admin-actions.md`，状态 Done，修正 admin 在 `生産中` 自社工厂案件上无法点击 `発送済み` / `工場取消`。
- 当前权威产品事实见 [product.md](product.md)。
- 当前 AI 上下文入口见 [docs/context-index.md](docs/context-index.md)。
- 2026-05-24 已执行上下文清洗：历史 compass、已完成 `plan.v1` 到 `plan.v16`、demo/meeting/旧操作说明书/截图/样例附件从当前工作树删除，历史交给 Git。

## Next

新的业务功能、流程、状态、页面、接口、迁移、模板、部署行为或客户反馈进入实现前，先创建一个新的活跃 ExecPlan：

```text
plan.v<next>-<slug>.md
```

活跃 ExecPlan 只保留当前正在执行的版本。完成后，把仍有长期价值的结论写回 `product.md`、`plan.md`、`docs/context-index.md` 或相关模块文档；过程记录不继续堆在当前上下文里。

## Later

以下主题只有在用户重新打开时才进入计划：

- 客户门户。
- 独立工厂门户。
- アラジン API 自动同步。
- 复杂自动核价引擎。
- 完整客户在线确认体系。
- 复杂库存、签收或物流追踪。

## Discarded From Current Context

以下内容不再作为默认上下文读取：

- demo 前 `docs/compass` 规格和计划。
- 已完成的 `plan.v1` 到 `plan.v16`。
- 旧操作说明书、截图素材、demo 过程文档、meeting 摘要和样例附件。
- 被当前产品基线覆盖的客户反馈拆解流水账。

如确需考古，先用 Git 定位历史文件，再把仍有效的结论复制进当前 ExecPlan 或当前模块文档。
