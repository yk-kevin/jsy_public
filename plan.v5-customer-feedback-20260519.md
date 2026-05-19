# ExecPlan：V5 2026-05-19 客户需求书与版本拆分

状态：Done
负责人：Codex
创建日期：2026-05-19
最后更新：2026-05-19

## 目标

读取客户提供的两份 `SalesOne内容確認_20260519` DOCX，确认 V1-V4 均已完成后的新产品输入，先形成内部中文客户需求书，再把待实现功能同步进根目录 `plan.md` 的 V6+ master plan 路线图。

## 非目标

- 不修改业务代码。
- 不修改前端 UI、路由、权限、API、数据库迁移或种子数据。
- 不直接实现客户反馈中的任何功能。
- 不覆盖 V1-V4 已完成计划和说明书产物。
- 不生成客户可直接确认的日文版需求书。
- 不在 V5 中定义实施级字段、API wire shape、迁移编号或组件结构。

## 触发来源

用户在 2026-05-19 指出：现有计划都标记为完成状态，要求读取两份客户反馈 DOCX，并重新制定 `product.md` 和 `plan.md`。随后用户确认 V5 应先做客户需求书，再做总控拆分，并把要实现的功能同步进 master plan。

输入文档：

- `SalesOne内容確認_20260519.docx`
- `SalesOne内容確認_20260519補足.docx`

## 调研记录

- `SalesOne内容確認_20260519.docx`：无表格，无批注，无修订，包含 10 组客户反馈。
- `SalesOne内容確認_20260519補足.docx`：无表格，无批注，无修订；内容与主文档基本一致，额外补充校正依頼書的邮件 / 网盘链接 / 製版 / 工厂交接流程，并内嵌 1 张アクリル校正依頼書截图样例。
- `product.md`：原状态为客户 demo 后基线已接受，已不覆盖 2026-05-19 客户反馈后的产品重制定。
- `plan.md`：原状态显示 V1-V4 已完成，活跃实现版本为无，适合新增 V5+ 路线图。
- `docs/requirements/salesone-customer-feedback-20260519.md`：本轮新增的内部中文客户需求书，按 CF 编号整理客户反馈、业务规则、影响范围、待确认点和建议版本归属。
- `PLANS.md`：确认涉及业务流程、状态、页面、数据结构、模板和部署行为的后续工作必须先使用 version ExecPlan。
- `docs/requirements/module-scope.md`：确认校正依頼書、仕様書、納品先、CT ラベル、仮納品書、仕入 / 売上导出均属于一期覆盖范围。
- `docs/flows/main-business-flow.md`、`docs/flows/state-machine.md`、`docs/flows/quote-to-proof-spec.md`：确认客户反馈会影响案件状态、校正、再校正、下版、顧客注文書受领和売上计上等多个状态节点。
- `docs/architecture/frontend-menus.md`、`docs/architecture/current-frontend.json`：确认一期仍是单一 `apps/tcp-erp-admin` 前端；当前已有見積案件、校正、生产、売上、マスタ等入口。
- `docs/api/contracts.md`、`docs/db/core-entities.md`：确认当前已有 ProofRequest、BusinessFile、DeliveryPlan、SalesExportHistory 等对象，但客户反馈要求新增或调整再版、注文書受領状況、パタン、支給資材、納品書、ラベル、分納和テンプレート等模型。
- 旧 `docs/compass/` 资料：校正、支給資材、下版・生産連絡、分納、売上计上等范围已有历史实现记录；后续需要在具体 V6+ ExecPlan 中逐项判断继续有效或被客户反馈覆盖。

## 已确认决策

- 根规划文档、版本 ExecPlan 和验证记录继续使用中文叙述。
- 客户可见前端 UI 文案继续使用业务日语。
- 一期继续保持单一内部 ERP 前端，不引入客户门户或独立工厂门户。
- V1-V4 作为已完成文档和演示准备基线保留，不回滚、不复写。
- 2026-05-19 两份 DOCX 是新产品规划输入，不是简单操作说明书补丁。
- V5 的交付物是客户需求书、`product.md` 基线同步、`plan.md` 功能路线图和 V6+ 拆分；不进入业务代码实现。
- 客户需求书面向内部产品和开发，中文叙述，保留日语业务字段。
- Master plan 记录“要实现什么”和版本顺序，不展开到实施级技术细节。

## 需要用户确认的关键取舍

- 已确认：接受 `plan.md` 中 V6-V11 的版本拆分和执行顺序，先启动 V6。
- 已确认：V6 再版按“完整再版”执行，来源按完成案件范围开放，不做品类限定。
- 校正阶段是否统一以 `パタン` 命名，`柄` 仅在下版后作为生产资料和ラベル对象。
- `注文書受領状況` 是否采用 `未受領 / 受領済 / 後日提出予定 / 不要`。
- V6 第一阶段是否先处理低风险的状态表記和顧客注文書番号后补，再处理再版完整流程。
- 客サンプル、版元サンプル、量産納品書、ラベル和分納是否需要排在原価計算灵活化之前。
- `アクリル_MOVIC` 是否作为商品 / 客户别仕様テンプレート的第一个试点。

## 未决问题

- 自社工場でのシール生産是否与アクリル、缶バッチ使用同一校正パタン规则。阻塞 V7 细化，不阻塞 V5 规划。
- BOX、价格标签贴纸等非本体印刷品目前邮件或 FAX 下单的记录粒度。阻塞 V9 细化，不阻塞 V5 规划。
- 第三方出力时隐藏自社工厂制造单价的具体对象和文件格式。阻塞 V9 细化，不阻塞 V5 规划。
- 原価計算公式维护范围和权限。阻塞 V11 细化，不阻塞 V5 规划。

## 范围

### 范围内

- 解析两份客户 DOCX。
- 对比当前 `product.md`、`plan.md`、`PLANS.md` 和相关业务文档。
- 新增内部中文客户需求书 `docs/requirements/salesone-customer-feedback-20260519.md`。
- 重写 `product.md`，形成 2026-05-19 客户反馈后的产品基线。
- 更新 `plan.md`，形成 V5+ 路线图和待实现功能路线图。
- 更新本 V5 ExecPlan，记录本轮规划输入、范围、验证和待确认取舍。

### 范围外

- 不实现 V6-V11。
- 不改页面、接口、数据库或部署。
- 不生成新的客户说明书。
- 不替客户确认业务优先级。
- 不生成客户可直接确认的日文需求书。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | 解析两份 DOCX，确认正文、图片、批注和修订 | `python-docx`、`unzip -l`、图片目检 | Done |
| M2 | 读取根规划和相关业务文档 | `sed`、`rg` | Done |
| M3 | 编写客户需求书 | `rg` 覆盖检查、人工 review | Done |
| M4 | 更新 `product.md`、`plan.md` 和 V5 ExecPlan | diff review | Done |
| M5 | 用户确认 V6+ 拆分和第一执行顺序 | 用户回复 | Done |

## 进度记录

- 2026-05-19 19:02：确认当前 `plan.md` 中 V1-V4 已 Done，当前无 `In Progress` 实现版本。
- 2026-05-19 19:02：完成两份 DOCX 的段落、表格、批注、修订检查；补足版额外包含校正流程补充和 1 张アクリル校正依頼書截图。
- 2026-05-19 19:02：读取 `product.md`、`plan.md`、`PLANS.md`、`docs/requirements/`、`docs/architecture/`、`docs/flows/`、`docs/api/`、`docs/db/` 和相关 `docs/compass/` 线索。
- 2026-05-19 19:02：重新制定 `product.md` 与 `plan.md`，并新增 V5 客户反馈总览 ExecPlan。
- 2026-05-19：用户确认 V5 应先做客户需求书，再做总控拆分，并将待实现功能同步进 master plan。
- 2026-05-19：新增 `docs/requirements/salesone-customer-feedback-20260519.md`，按 CF 编号整理两份 DOCX 的客户反馈、业务规则、影响范围、待确认点和建议版本归属。
- 2026-05-19：更新 `plan.md` 的“待实现功能路线图”，将 V6-V11 的功能内容明确写入 master plan。
- 2026-05-19：收紧 `product.md`，只保留产品基线、主线和原则，逐条功能清单转入客户需求书和 master plan。
- 2026-05-19 19:43：用户确认启动 V6；V5 作为客户需求书和版本拆分入口收口为 Done。

## 验证记录

- 2026-05-19：`python-docx` 解析 `SalesOne内容確認_20260519.docx` -> pass，25 个 paragraphs，0 个 tables。
- 2026-05-19：`python-docx` 解析 `SalesOne内容確認_20260519補足.docx` -> pass，26 个 paragraphs，0 个 tables。
- 2026-05-19：`unzip -l` 检查两份 DOCX -> pass，主文档无 comments/footnotes/endnotes/media，补足版包含 `word/media/image1.png` 和空 footnotes/endnotes。
- 2026-05-19：OOXML 检查 tracked changes -> pass，两份文档均无 `w:delText` 和 `w:ins`。
- 2026-05-19：补足版图片目检 -> pass，确认是アクリル校正依頼書截图样例，包含客户对依頼書字段和备注说明的红字标注。
- 2026-05-19：`rg -n "CF-20260519-(01|02|03|04|05|06|07|08|09|10|11|12)|補足|网盘|アクリル校正依頼書" docs/requirements/salesone-customer-feedback-20260519.md` -> pass，需求书覆盖 12 个 CF 编号、補足版流程和アクリル校正依頼書截图说明。
- 2026-05-19：`rg -n "^## 待实现功能路线图|^\\| V[6-9]|^\\| V10|^\\| V11|CF-20260519" plan.md` -> pass，master plan 中 V6-V11 均有待实现功能和 CF 编号归属。
- 2026-05-19：`git diff --check -- product.md plan.md plan.v5-customer-feedback-20260519.md docs/requirements/salesone-customer-feedback-20260519.md` -> pass，无空白错误。

## Diff Review 清单

- 范围符合用户要求：读取两份 DOCX，先形成客户需求书，再同步 `product.md` 和 `plan.md`。
- 没有修改业务代码。
- 没有修改 API、数据库、路由、权限、部署脚本或生产数据。
- 没有把 V1-V4 已完成产物回滚。
- V5 仅作为 ProductPlanGate 入口，后续实现仍需用户确认。
- 客户反馈按 CF 编号写入需求书，并在 master plan 中按 V6+ 映射。
- `product.md` 不承载完整功能清单，逐条需求归入客户需求书和 master plan。

## 结果

V5 已完成。客户需求书、`product.md` 和 `plan.md` 已同步，用户已确认启动 V6。
