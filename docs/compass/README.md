# 迭代罗盘归档：Spec + Plan

本目录保存 TCP ERP 客户 demo 前形成的业务罗盘资料。它仍然是重要的业务依据和历史记录，但从 2026-05-16 起不再作为未来默认活跃 backlog。

项目 demo 已经给客户看过；本目录内暂存资料和目标在后续规划中可以认为已经完成。未来推进模式参考 AegisFlow：

```text
product.md
  -> plan.md
       -> plan.v<version>-<slug>.md
            -> 独立线程执行 ExecPlan
```

新的客户需求、客户反馈或用户确认的内部跟进，优先进入根目录 [product.md](../../product.md)、[plan.md](../../plan.md) 和 [PLANS.md](../../PLANS.md) 所定义的版本 ExecPlan 流程。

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

demo 前产品级规格、业务规格和执行计划统一放在 `docs/compass/`。2026-05-16 之后，新的客户需求使用根目录 `plan.v<version>-<slug>.md` 作为 version ExecPlan；不要再新增顶层 `specs/` 或 `plans/` 目录。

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

## 后续使用规则

1. 旧 compass 文件可作为业务事实、页面骨架、状态机、字段来源和验收记录的参考。
2. 旧 compass 文件默认不再授权新的代码实现。
3. 如果客户反馈重新打开某个旧范围，新建或更新 `plan.v<version>-<slug>.md`，并在 Research 中链接相关 compass 文件。
4. 新 ExecPlan 必须说明旧 compass 中哪些事实仍有效、哪些已被客户反馈改写、哪些需要重新确认。
5. 页面上不新增“自检类业务功能”来代替计划或验收。闭环检查属于回归脚本或验收步骤。

## 当前活跃状态

当前没有活跃 compass。当前活跃计划入口以根目录 [plan.md](../../plan.md) 为准。

历史上较重要的 demo 前资料包括：

- [00-product/spec.md](00-product/spec.md)
- [00-product/plan.md](00-product/plan.md)
- [0504meeting-spec/spec.md](0504meeting-spec/spec.md)
- [0504meeting-spec/plan.md](0504meeting-spec/plan.md)
- [proof-sample-receiving-distribution/spec.md](proof-sample-receiving-distribution/spec.md)
- [proof-sample-receiving-distribution/plan.md](proof-sample-receiving-distribution/plan.md)
- [formal-production-current-state/spec.md](formal-production-current-state/spec.md)
- [formal-production-current-state/plan.md](formal-production-current-state/plan.md)
