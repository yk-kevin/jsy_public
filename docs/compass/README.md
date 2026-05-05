# 迭代罗盘：Spec + Plan

本目录是 TCP ERP 后续迭代的固定罗盘。任何业务迭代先写清楚 `spec.md` 和 `plan.md`，再进入代码实现。

## 目录约定

```text
docs/compass/
  README.md
  templates/
    spec.md
    plan.md
  00-product/
    spec.md
    plan.md
  <iteration-key>/
    spec.md
    plan.md
```

所有产品级规格、业务规格和执行计划都统一放在 `docs/compass/`。不要再新增顶层 `specs/` 或 `plans/` 目录，避免同一轮迭代的 spec 与 plan 分散。

`<iteration-key>` 使用稳定英文短名，例如：

```text
00-product
proof-sample-receiving-distribution
quote-round-recalculation
final-estimate-order-confirmation
```

## Spec 与 Plan 的分工

`spec.md` 回答“业务到底是什么”：

- 业务目的和上下文
- 权威数据对象
- 状态机与角色权限
- 页面/接口边界
- 当前不确定项
- 不做什么
- 验收断言

`plan.md` 回答“本轮怎么落地”：

- 本轮范围
- 后端、前端、迁移、脚本的切分
- 文件影响面
- 测试计划
- 风险和处理顺序
- 不确定项的处理策略

## 执行规则

1. 需求进入实现前，先新增或更新对应 `spec.md`。
2. 对 spec 中仍未确定的内容，必须标记为 `Open Question`，不能在代码里悄悄做双逻辑或 fallback。
3. spec 稳定后再写 `plan.md`，plan 只能实现 spec 已确定的部分。
4. 开发完成后，验收必须回到 spec 的断言和 plan 的测试清单。
5. 页面上不新增“自检类业务功能”来代替 spec。闭环检查属于回归脚本或验收步骤。

## 当前活跃罗盘

- [00-product/spec.md](00-product/spec.md)
- [00-product/plan.md](00-product/plan.md)
- [proof-sample-receiving-distribution/spec.md](proof-sample-receiving-distribution/spec.md)
- [proof-sample-receiving-distribution/plan.md](proof-sample-receiving-distribution/plan.md)
- [formal-production-current-state/spec.md](formal-production-current-state/spec.md)
- [formal-production-current-state/plan.md](formal-production-current-state/plan.md)
