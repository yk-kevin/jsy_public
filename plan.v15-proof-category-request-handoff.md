# ExecPlan：V15 校正依頼書品类分类与制版资料确认

状态：Done
负责人：Codex
创建日期：2026-05-21
最后更新：2026-05-21

## 目标

落地用户补充的打样申请流程：销售收到客户正式稿件邮件和网盘链接后制作校正依頼書；校正依頼書从流程开始按案件商品タイプ自动分类；制版确认网盘资料无误后，才能共享给工厂制作打样样品。

## 非目标

- 不修改 V14 的パタン轮次、部分OK/NG文本、校了方案带入下版逻辑。
- 不新增客户门户或独立工厂门户。
- 不引入 mock/fallback 业务数据。
- 不改变下版・生産連絡的数据来源规则。

## 触发来源

用户在 2026-05-21 补充打样确认流程：营业收到客户正式稿件邮件后制作打样申请书，并将申请书和邮件中的网盘链接发送给制版；制版确认网盘资料无误后发给工厂；不同产品类别的打样申请书内容不同，因此建议从流程开始按产品类别分类管理。

## 调研记录

- 已读取 `product.md`、`plan.md`、`PLANS.md`，确认本次属于 ProductPlanGate 下的新 version ExecPlan。
- 已读取 `docs/flows/quote-to-proof-spec.md`，确认校正流程当前状态链路为营业送制版、制版共享工厂、工厂制作样品。
- 已检查 `ProductionWorkflowController`：当前模板没有商品タイプ绑定，`share-factory` 没有制版资料确认门槛。
- 已检查 `ProofDetailPage`、`ProofFactoryPage` 和 `ProofRequestTemplateMasterPage`：当前模板下拉是全量手动选择，工厂页未显示模板品类和制版资料确认状态。

## 已确认决策

- 商品タイプ来源使用案件 `core_cases.product_category`。
- 模板匹配规则：自动绑定可改，只能在同品类模板和通用模板内改选。
- 制版资料确认规则：强制确认，但不强制填写确认备注。
- 既有アクリル模板归类为 `アクリル` 默认模板；新增 `バッジ`、`シール` 模板种子。

## 需要用户确认的关键取舍

已由用户通过 `PLEASE IMPLEMENT THIS PLAN` 确认执行；无阻塞取舍。

## 未决问题

- 无阻塞问题。

## 范围

### 范围内

- 校正依頼書模板 schema、种子数据和模板主数据维护。
- 按案件商品タイプ自动选择/过滤校正依頼書模板。
- 送制版前校验正式稿件邮件/网盘链接关键字段。
- 制版资料确认 API、状态记录和共享工厂门槛。
- 校正详情页、工厂页和前端测试补齐。

### 范围外

- 客户门户、工厂门户、外部 token 页面。
- 下版后正式生产资料包字段重构。
- 客户别模板精确匹配或商品主数据粒度模板匹配。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 与 master plan 更新 | 文件 diff review | Done |
| M2 | 后端 schema/API/状态门槛 | `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` | Done |
| M3 | 前端校正页、工厂页、模板主数据页 | `npm --workspace apps/tcp-erp-admin test -- --run App.test.tsx` | Done |
| M4 | 构建、diff check、浏览器验收 | build、`git diff --check`、Browser skill | Done |

## 进度记录

- 2026-05-21：创建 V15 ExecPlan，并按用户确认进入 `In Progress`。
- 2026-05-21：完成 V15 实施：模板按商品タイプ分类、正式入稿邮件 / 网盘链接字段送制版前校验、制版资料确认门槛和工厂页显示已落地。

## 验证记录

- `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test`：PASS，25 tests。
- `npm --workspace apps/tcp-erp-admin test -- --run App.test.tsx`：PASS，67 tests。
- `npm --workspace apps/tcp-erp-admin run build`：PASS。
- `git diff --check`：PASS，仅 Git line-ending warning，无 whitespace error。
- Browser skill / `http://localhost:5173`：PASS。验收了校正详情页的商品タイプ和模板分类、正式稿件链接字段、未确认资料时工厂共享禁用、确认后解锁共享、工厂页显示 `商品タイプ / 依頼書分類 / 制版資料確認`。

## Diff Review 清单

- 范围符合 V15 里程碑。
- 没有无关重构。
- 没有生产页面 mock/fallback 业务数据。
- 没有未批准的兼容双分支。
- 没有绕过状态机。
- 测试、构建、迁移、API 和浏览器检查已记录。

## 结果

Done。V15 已按用户确认范围落地，未新增客户门户或工厂门户，未引入 mock/fallback 业务数据，未绕过状态机。
