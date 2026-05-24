# TCP ERP 当前上下文索引

最后更新：2026-05-24

本文件告诉人和 AI 当前应该读什么。它不是历史索引。

## 默认必读

```text
AGENTS.md
product.md
plan.md
PLANS.md
docs/context-index.md
```

读完以上文件后，先判断任务领域，再读取必要模块文档。

## 按需读取

- 产品边界和模块范围：`docs/requirements/module-scope.md`
- 架构：`docs/architecture/system-overview.md`
- 前端菜单：`docs/architecture/frontend-menus.md`
- 当前前端结构快照：`docs/architecture/current-frontend.json`
- 主流程和状态机：`docs/flows/main-business-flow.md`、`docs/flows/state-machine.md`
- API 契约：`docs/api/contracts.md`
- DB 核心实体：`docs/db/core-entities.md`
- 本地和发布验证：`docs/operations/development-verification.md`
- 关键风险和决策：`docs/risk-and-decision-log.md`

## 不再默认读取

以下内容已从当前工作树删除，不再作为当前上下文：

- `docs/compass`
- `plan.v1` 到 `plan.v16`
- `docs/demo`
- `docs/meeting`
- 旧操作说明书、截图素材和 DOCX 交付物
- 早期样例 Excel / PDF 附件
- 已被 `product.md` 汇总或覆盖的客户反馈流水账

需要考古时使用 Git 历史，而不是把旧资料重新加入默认上下文。

## 恢复旧资料

示例：

```bash
git log -- docs/compass
git show <commit>:docs/compass/<topic>/spec.md
git show <commit>:plan.v10-delivery-notes-labels-split-shipments.md
```

如果旧资料中仍有结论有效，应把结论摘录到当前 ExecPlan 或当前模块文档，不要恢复整份历史文档。
