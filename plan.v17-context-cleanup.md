# ExecPlan：当前上下文清洗

状态：Done
负责人：Codex
创建日期：2026-05-24
最后更新：2026-05-24

## 目标

降低 TCP ERP 仓库对人和 AI 的认知负担，让当前工作树只保留下一次决策需要的产品事实、计划入口和模块参考。

## 非目标

- 不修改业务代码。
- 不修改数据库迁移或种子数据。
- 不改变前端 UI 或后端行为。
- 不删除 Git 历史。

## 触发来源

用户判断项目交付后大量旧设计资料和计划已经变成负担，并明确要求执行清洗。

## 已确认决策

- 当前文档应该服务下一次决策，不负责证明过去发生过什么。
- 旧资料可以删除出当前工作树；历史由 Git 保存。
- `product.md` 只写当前产品事实。
- `plan.md` 只写 Now / Next / Later / Discarded。
- 已完成计划和旧 compass 不再默认读取。

## 范围

### 范围内

- 重写 `product.md`、`plan.md`、`PLANS.md`。
- 新增 `docs/context-index.md` 和 `docs/archive-index.md`。
- 删除历史 plan、compass、demo、meeting、旧操作说明书、截图素材、样例附件和旧输入 JSON。
- 更新 `AGENTS.md` 的默认读取规则。

### 范围外

- 业务功能实现。
- 生产部署。
- 测试数据修复。
- 已存在代码改动的整理。

## 验证记录

- 2026-05-24：`rg` 检查旧默认路径引用，确认剩余引用只出现在归档说明或 Git 考古说明中。
- 2026-05-24：`git status --short` 检查清洗范围，确认未触碰当前已有代码改动。

## 结果

Done。当前上下文入口收敛为 `AGENTS.md`、`product.md`、`plan.md`、`PLANS.md` 和 `docs/context-index.md`。
