# Archived Product Spec: TCP ERP Phase 1

## Spec Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | ACCEPTED |
| Start Trigger | 建立产品级 spec 入口，用于汇总一期主流程中已明确的业务边界和关键决策。 |
| End Condition | 客户 demo 已完成，demo 前暂存目标在后续规划中可视为完成；未来需求进入 root `product.md` / `plan.md` / version ExecPlan。 |
| Owner Prompt Log | 2026-05-02：用户要求后续迭代必须遵循 spec + plan；2026-05-02：用户要求基于产品 spec 和当前代码更新打样样品接收・分发・客户反馈闭环风险决策；2026-05-02：用户要求 spec 和 plan 统一放到同一个罗盘目录体系；2026-05-16：用户说明项目已 demo 给客户，后续推进参考 AegisFlow 的 product.md + master plan + version ExecPlan，当前暂存资料目标均可认为完成。 |
| Last Updated | 2026-05-16 |

## 0. Archive Notice / 归档说明

本文件是 demo 前的产品级 compass 记录。2026-05-16 之后，当前产品基线以根目录 [product.md](../../../product.md) 为准，仓库主计划以 [plan.md](../../../plan.md) 为准。

本文件继续作为历史业务事实参考，但不再代表活跃实现计划。

## 1. Product Boundary / 产品边界

TCP ERP 一期只做内部 ERP 前端，不做客户门户，不做独立工厂门户。客户报价确认、样品反馈、最终确认继续由营业通过邮件、FAX、线下沟通取得，然后在系统内登记结构化结果。

核心业务主线参考：

- [主业务流](../../flows/main-business-flow.md)
- [状态机](../../flows/state-machine.md)
- [一期模块范围](../../requirements/module-scope.md)

## 2. Archived Compass Pointer / 归档指针

当前没有活跃 compass。未来客户反馈以根目录 master plan 和 version ExecPlan 为准。

## 3. Global Risk and Decision Log / 全局风险决策

全局风险决策记录在：

- [docs/risk-and-decision-log.md](../../risk-and-decision-log.md)

## 4. Proof Sample Receiving Decisions / 打样样品接收决策摘要

### 4.1 营业收样语义

- 营业收货不做严格仓库收货模型。
- 统一使用“营业收到有效样品数量”。
- 该数量表示营业实际收到、且可用于后续分发、留样、寄客户的有效样品。
- 工厂发给营业记录可以作为参考，但不强制做 shipment 未收数量校验。
- 不要求营业收到有效样品数量不得超过工厂发给营业数量。

### 4.2 客户收样边界

- 客户是否已收到不属于本系统范围。
- 工厂直发客户只记录“工厂已发出”事实。
- 营业寄送客户只记录“营业已寄出”事实。
- 不做客户签收、客户已收到、客户在线确认。
- 客户反馈由营业通过线下邮件/沟通取得后，在系统中登记 `OK` / `REMAKE`。

### 4.3 工厂直发客户

- 工厂直发客户不进入营业收到有效样品数量。
- 工厂直发客户不参与营业可分配余量计算。
- 工厂直发客户只在工厂发货记录中展示。

### 4.4 营业可分配余量

营业可分配余量以后端计算为准：

```text
营业可分配余量
  = 营业收到有效样品数量
  - 内部分发数量
  - 营业留样数量
  - 营业寄送客户数量
```

### 4.5 Receiving 页面骨架

Receiving 页面必须按流程分区：

1. 工厂发货记录：分为工厂发给营业、工厂直发客户。
2. 营业有效样品总览。
3. 登记营业有效样品。
4. 样品分发 / 留样 / 寄送。
5. 营业样品流水。
6. 客户反馈。

## 5. Non-Negotiable Rules / 不可绕过规则

- 后端阻止 `quantity <= 0`。
- 后端阻止营业分发/留样/寄送客户超过可分配余量。
- 只有最新轮次可编辑。
- 历史轮次只读。
- `REMAKE` 必须填写原因。
- 下一轮只复制 `REMAKE` 样式。
- 重复创建下一轮必须拒绝。
- Open Questions 不允许自行实现。

## 6. Acceptance Anchor / 验收锚点

本产品级 spec 只记录全局边界和关键决策。具体页面、接口、脚本验收以当前活跃 compass spec 为准：

- [打样样品接收・分发・客户反馈 Spec](../proof-sample-receiving-distribution/spec.md)
