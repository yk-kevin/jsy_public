# Plan: TCP ERP Phase 1 Product Compass

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | PLANNED |
| Spec Link | ./spec.md |
| Start Trigger | 用户要求所有 specs 和 plans 统一放到同一个罗盘目录体系，并按 AGENTS.md 的 SpecPlanGate 管理。 |
| End Condition | 产品级 spec 只作为一期边界与活跃罗盘索引；具体业务迭代均在各自 `docs/compass/<iteration-key>/` 下维护 spec + plan。 |
| Last Updated | 2026-05-02 |

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 状态 |
| --- | --- | --- | --- |
| 2026-05-02 | 后续迭代必须使用 spec + plan。 | `AGENTS.md` / `docs/compass/README.md` | 已写入 |
| 2026-05-02 | spec 不能只像 plan 草稿，要先讲业务闭环和页面骨架。 | `docs/compass/templates/spec.md` / 业务 spec | 已写入 |
| 2026-05-02 | specs 和 plans 都放在同一个地方处理，并查看 AGENTS.md 定义。 | `AGENTS.md` / `docs/compass/README.md` / 本目录 | 已写入 |

## Scope In

- 维护一期产品级边界、全局约束和活跃罗盘索引。
- 确保产品级 spec 和 plan 也遵循 `docs/compass/<iteration-key>/spec.md` + `plan.md` 结构。
- 将具体业务实现交给对应业务罗盘，不在产品级 plan 内直接拆业务代码任务。

## Scope Out

- 不在本 plan 内实现业务代码。
- 不在本 plan 内替代具体业务迭代的 plan。
- 不维护顶层 `specs/` 或 `plans/` 目录。

## Execution Rules

1. 新业务迭代先创建或更新 `docs/compass/<iteration-key>/spec.md`。
2. 对应 plan 必须在同一目录下：`docs/compass/<iteration-key>/plan.md`。
3. 产品级 spec 只链接当前活跃业务罗盘，并记录全局不可绕过的边界。
4. 若用户 prompt 改变全局开发规则，更新 `AGENTS.md`；若只改变业务细节，写入对应业务 spec/plan。

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-02 | 文档路径整理：产品级 spec 移入 `docs/compass/00-product/spec.md`，并新增同目录 plan。 | 通过 | 已确认当前罗盘目录下 spec/plan 成对存在，旧 `specs/00-product-spec.md` 链接无残留。 |

## Done Definition

- 产品级 spec 和 plan 位于 `docs/compass/00-product/`。
- `docs/compass/README.md` 明确所有 spec/plan 都统一放在 `docs/compass/`。
- `AGENTS.md` 明确禁止新增顶层 `specs/`、`plans/` 并行目录。
- 当前业务罗盘仍位于 `docs/compass/proof-sample-receiving-distribution/`。
