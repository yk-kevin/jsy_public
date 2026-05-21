# ExecPlan：V14 打样确认パタン缺口收束

状态：Done
负责人：Codex
创建日期：2026-05-21
最后更新：2026-05-21

## 目标

收束 V7 之后暴露的打样确认缺口：打样パタン流程继续作为全品类通用流程；再校正新轮次全量保留上一轮方案并锁定；客户反馈的 `部分OK / NG` 改为必填自由文本说明；校了方案自动带入下版・生産連絡的 `色味 / 印刷指定`，并保留人工修改权限。

## 非目标

- 不新增前端路由、客户门户或独立工厂门户。
- 不新增数据库表。
- 不引入品类限制；アクリル、バッジ、シール和其他品类均沿用同一打样パタン流程。
- 不新增 mock/fallback 业务数据。
- 不绕过状态机，不做“缓存成功并跳过业务写入”的幂等逻辑。

## 触发来源

用户在 2026-05-21 提供“打样确认阶段资料、分类和结果处理”的规则整理，并要求先查现有实现、识别缺口，再按本计划实施。

## 调研记录

- 已读取 `product.md`、`plan.md`、`PLANS.md`，确认 post-demo 工作必须通过 version ExecPlan 推进。
- 已读取 V7 历史结论：校正阶段已切换为 `パタン` 粒度，支持 `OK / NG / 部分OK`、`サンプル提出不要` 和下版・生産連絡承接。
- 已检查当前后端 `ProductionWorkflowController`：再校正目前只复制非 OK 方案，且新轮次复制方案仍会参与当前轮工厂/反馈流程。
- 已检查当前后端 `ProductionDeliveryPackageController`：生产资料包会按校正代表パタン生成 SKU，但 `color_print_instruction` 尚未从校正 OK 方案自动聚合。
- 已检查当前前端 `ProofDetailPage`、`ProofFactoryPage`、`ProofReceivingPage` 和 `ProductionInstructionPage`：接收页仍以原因 checkbox 表达非 OK 原因，工厂页尚未区分上一轮锁定方案。

## 已确认决策

- 打样パタン流程不做品类限制。
- 再校正新轮次必须全量保留上一轮方案并锁定，只允许通过新增本轮方案表达变更。
- 本轮新增方案可选择 `サンプル提出あり` 或 `サンプル提出不要`。
- `OK / 部分OK / NG` 保留；`部分OK / NG` 只用文本说明，不再做原因项目分类。
- 下版・生産連絡的 `色味 / 印刷指定` 在空值时自动带入校正 OK 方案摘要；人工填写后绝不自动覆盖。

## 需要用户确认的关键取舍

已由本轮 `PLEASE IMPLEMENT THIS PLAN` 确认执行；无阻塞取舍。

## 未决问题

- 无阻塞问题。
- 后续若要把 `色味 / 印刷指定` 摘要改成客户指定模板格式，可在新版本单独处理。

## 范围

### 范围内

- 后端 proof sample item 状态、再校正复制、锁定方案行为、反馈校验和状态推进。
- 后端 production delivery package 首次聚合时的 `color_print_instruction` 自动生成。
- 前端校正详情、工厂校正资料、校正品受入・仕分け、下版・生産連絡相关显示和保存。
- 后端和前端既有测试补齐。

### 范围外

- 客户门户、工厂门户、外部 token 页面。
- 新品类判断、品类白名单或工厂路由差异。
- 旧字段双写、旧理由 checkbox 兼容 UI、历史数据迁移清洗。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 和 master plan 更新 | 文件 diff review | Done |
| M2 | 后端校正パタン锁定、反馈、下版自动带入 | `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` | Done |
| M3 | 前端三页和下版页面表现 | `npm --workspace apps/tcp-erp-admin test -- --run App.test.tsx`、浏览器验收 | Done |
| M4 | 构建、diff check 和验收记录 | `npm --workspace apps/tcp-erp-admin run build`、`git diff --check` | Done |

## 进度记录

- 2026-05-21：创建 ExecPlan。按用户计划先记录为 `Awaiting Confirmation`；同一轮用户已明确 `PLEASE IMPLEMENT THIS PLAN`，因此推进为 `In Progress` 并开始实施。
- 2026-05-21：完成后端、前端、迁移和测试补齐；V14 进入 `Done`。
- 2026-05-21：按用户要求使用 Browser skill 在固定 `http://localhost:5173` 复测。复测发现本地 8083 仍是旧 jar、V93 在 MySQL 上 `VARCHAR(4000)` 失败、以及再校正详情页在表单资料缺失/未就绪时会导致パタン列表不显示；已重启当前代码、将 `color_print_instruction` 迁移改为 `TEXT`，并修正详情页让校正依頼書 empty 不阻断パタン显示。
- 2026-05-21：用户从截图指出第三版理由显示 `????` 且 demo 数据缺第一版。确认 `????` 来自本地验收写入编码，第一版缺失来自旧 seed 在 V9 将 `PR-2025-00128` 直接设为第二轮但未补历史轮次。新增 V94 demo backfill 补 `PR-2025-00128-R1`，并将轮次状态显示映射为业务日文。

## 验证记录

- Passed：`mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test`
- Passed：`npm --workspace apps/tcp-erp-admin test -- --run App.test.tsx`
- Passed：`npm --workspace apps/tcp-erp-admin run build`
- Passed：`git diff --check`
- Passed：固定 `http://localhost:5173` 浏览器验收校正详情、工厂校正资料、校正品受入・仕分け和下版・生産連絡。
- Passed：Browser skill 复测 `PR-2025-00128-R3` 再校正详情、工厂校正资料、校正品受入・仕分け，确认 `前回パタン（ロック済み）` 显示；复测原轮次受入页，确认 `通過図案 / 未通過理由 / 変更点` 文本反馈显示；复测下版・生産連絡，确认 `色味 / 印刷指定` タブ和可编辑输入区显示。
- Passed：Browser skill 复测 `PR-2025-00128-R3` 轮次区，确认第一版、第二版、第三版均显示，理由不再出现 `????`，状态显示为 `校了 / 再校正 / 校正依頼準備中`。

## Diff Review 清单

- 范围符合 V14 已确认里程碑。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock/fallback 业务数据。
- 没有未批准的兼容路径。
- 没有绕过状态机。
- 测试、构建、API 和浏览器检查已完成并记录。

## 结果

V14 已完成。再校正新轮次会全量带入上一轮パタン并锁定；当前轮必须新增本轮パタン才能送出校正依頼；锁定パタン不会参与工厂生产、発送、営業库存移动或当前轮反馈。`部分OK / NG` 改为必填自由文本说明。下版・生産連絡首次创建或聚合生产资料包时，会在 `色味 / 印刷指定` 为空的情况下自动带入校正 OK パタン摘要，且不会覆盖人工修改。Browser skill 复测期间发现的 MySQL 迁移和详情页加载缺口也已并入本计划收束。
