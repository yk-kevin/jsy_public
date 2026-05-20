# Master Plan：TCP ERP 客户反馈后路线图

状态：客户反馈后 V6-V11 功能收尾完成
负责人：Codex
创建日期：2026-05-16
最后更新：2026-05-20

## 目的

本文件是 TCP ERP 在客户 demo 后的仓库级 master plan。V1-V4 已完成，当前 master plan 重新以客户 2026-05-19 两份 DOCX 反馈为输入，规划后续产品修正版本和待实现功能路线图。

具体实现细节不写在这里。每个客户需求版本或大型内部跟进，都必须创建独立的版本计划文件：

```text
plan.v<version>-<slug>.md
```

版本 ExecPlan 在范围、取舍和第一阶段里程碑明确后，再由独立执行线程按计划推进。

## 当前状态

- 客户 demo：已完成。
- 当前产品基线：[product.md](product.md)。
- ExecPlan 标准：[PLANS.md](PLANS.md)。
- 2026-05-19 客户反馈输入：
  - `SalesOne内容確認_20260519.docx`
  - `SalesOne内容確認_20260519補足.docx`
- 客户需求书：[docs/requirements/salesone-customer-feedback-20260519.md](docs/requirements/salesone-customer-feedback-20260519.md)。
- 活跃实现版本：无。
- 当前待确认版本：无。
- 已完成版本：
  - `plan.v1-demo-frontend-japanese-ui.md`
  - `plan.v2-demo-operation-manual.md`
  - `plan.v3-proof-request-screenshot-manual.md`
  - `plan.v4-full-flow-new-data-screenshot-manual.md`
  - `plan.v5-customer-feedback-20260519.md`
  - `plan.v6-case-entry-order-reprint.md`
  - `plan.v7-correction-pattern-handoff.md`
  - `plan.v8-quote-supplied-material-spec-source.md`
  - `plan.v9-plate-release-production-files-price-visibility.md`
  - `plan.v10-delivery-notes-labels-split-shipments.md`
  - `plan.v11-cost-flexibility-spec-templates.md`

## 客户反馈摘要

两份 DOCX 内容高度一致，补足版额外补充了校正依頼書的实际邮件 / 网盘链接 / 製版 / 工厂交接流程，并附带一张アクリル校正依頼書截图样例。

本次反馈不只是说明书问题，而是重新打开了以下产品范围：

1. `見積案件一覧` 状态表記修正：`見積状態` 改为 `案件状態`，`見積確定済み` 改为 `入稿`。
2. 再版案件：历史完成案件检索、前回资料复制、案件番号 `-R<n>`、隐藏或锁定校正字段、跳过校正进入下版 / 生产联络。
3. `顧客注文書番号` 不在案件登记阶段必填，新增 `注文書受領状況`，检查后移到売上计上或請求处理阶段。
4. 校正阶段按 `パタン` 而不是 `柄別` 管理，支持 OK / NG / 部分OK、历史パタン锁定、无 sample 再校正，以及结果带入下版・生産連絡。
5. 校正实际交接：营业收到客户入稿邮件和网盘链接后，制作校正依頼書并发送给製版；製版确认资料后发给工厂制作校正サンプル。
6. `支給資材` 来源应接到見積概算明细和仕様書，新增 `発注先 / 加工方`，避免多处重复填写，并按出力对象隐藏价格信息。
7. 原価計算需要更灵活的部材选择、行追加、手动编辑和后续公式维护。
8. 仕様書、納品書、ラベル需要覆盖量産、客サンプル、版元サンプル，并区分サンプル分ラベル和量産納品分ラベル。
9. 下版后由製版上传柄別生产资料；BOX、价格标签贴纸等本体以外印刷品也需要客户下版确认。
10. 分納需要支持客户别納品先主数据、多地点、多納期、多数量。
11. 商品别或客户别的仕様テンプレート需要进入后续规划，例如 `アクリル_MOVIC`。

## 活跃 ExecPlan

当前没有进行中的 version ExecPlan。V11 已完成，V6-V11 客户反馈后功能收尾路线图全部 Done。

待确认计划：无。

## 路线图

| 版本 | 名称 | 状态 | 详细计划 | 主要领域 |
| --- | --- | --- | --- | --- |
| V0 | 客户 demo 基线 | Done | 历史资料在 `docs/compass/` | 全局 |
| V1 | Demo 前全量日语化 QA Gate | Done | `plan.v1-demo-frontend-japanese-ui.md` | 前端 / API / seed / 部署 |
| V2 | 最新演示操作说明书 | Done | `plan.v2-demo-operation-manual.md` | 操作说明书 |
| V3 | 校正依頼書前端真实操作截图版说明书 | Done | `plan.v3-proof-request-screenshot-manual.md` | 操作说明书 |
| V4 | 新数据全流程真实前端截图操作说明书 | Done | `plan.v4-full-flow-new-data-screenshot-manual.md` | 操作说明书 |
| V5 | 客户需求书与版本拆分 | Done | `plan.v5-customer-feedback-20260519.md` | 需求书 / 产品规划 |
| V6 | 案件入口、注文状态、完整再版 | Done | `plan.v6-case-entry-order-reprint.md` | core / production / delivery_finance |
| V7 | 校正パタン化和校正依頼書实际交接流程 | Done | `plan.v7-correction-pattern-handoff.md` | production / platform |
| V8 | 見積明细、支給資材、仕様書来源统一 | Done | `plan.v8-quote-supplied-material-spec-source.md` | quote / production |
| V9 | 下版・生産連絡、柄別上传、BOX/价格标签贴纸确认和价格隐藏 | Done | `plan.v9-plate-release-production-files-price-visibility.md` | production / platform |
| V10 | 納品書、ラベル、分納和客户别納品先主数据 | Done | `plan.v10-delivery-notes-labels-split-shipments.md` | delivery_finance / platform |
| V11 | 原価計算灵活化和商品/客户别仕様テンプレート | Done | `plan.v11-cost-flexibility-spec-templates.md` | quote / platform / production |

## 待实现功能路线图

本章节记录 master plan 层面的“要实现什么”。字段、API、迁移、组件、验收脚本和浏览器验证细节，必须写入对应 V6+ ExecPlan。

| 版本 | 待实现功能 | 对应需求 |
| --- | --- | --- |
| V6 | `見積案件一覧` 的 `見積状態` 改为 `案件状態`，`見積確定済み` 改为 `入稿`；`顧客注文書番号` 从案件登记必填改为后补；新增 `注文書受領状況`；从完成案件创建完整再版，复制前回生产资料包，生成 `-R<n>` 案件番号并直接进入下版・生産連絡。 | CF-20260519-01 / 02 / 03 |
| V7 | 将校正阶段从最终 `柄別` 调整为校正用 `パタン`；支持 OK / NG / 部分OK、部分 OK 文本说明、历史パタン锁定、无 sample 再校正；把校正完成的パタン带入下版・生産連絡；记录営業接收入稿邮件 / 网盘链接、製版确认资料、工厂制作校正サンプル的交接流程。 | CF-20260519-04 / 05 |
| V8 | 在見積概算明细中标记支給資材；把去掉单价和金额后的支給資材带入仕様書；补充 `発注先 / 加工方`；统一見積、支給資材、仕様書的数据来源，避免重复录入。 | CF-20260519-06 |
| V9 | 在下版・生産連絡中支持下版后的柄別生产资料上传；允许下版阶段维护独立 `ラベルタイトル`、柄名称和价格标签编码；记录 BOX、价格标签贴纸等非本体印刷品的客户下版确认和邮件 / FAX 下单；对自社工厂单价按工厂可见、第三方出力隐藏处理。 | CF-20260519-09 / 10 |
| V10 | 扩展納品書为客サンプル、版元サンプル、量産納品；扩展ラベル为サンプル分和量産納品分；建立客户别納品先主数据；支持多场地、多納期、多数量的分納管理。 | CF-20260519-08 / 11 |
| V11 | 原価計算支持部材下拉、行追加、手动编辑部材内容，并预留公式维护范围；建立商品别 / 客户别仕様テンプレート，例如 `アクリル_MOVIC`，用于预填材质、厚度、印刷方式、梱包仕様、支給資材、ラベル、納品書设定和生产注意事项。 | CF-20260519-07 / 12 |

## 建议执行顺序

1. V5：先完成客户需求书，确认功能拆分、优先级、哪些内容直接进入一期，哪些作为后续增强。
2. V6：先修正案件入口和关键阻塞字段，尤其是 `顧客注文書番号` 后补和再版业务骨架；这会影响后续状态机和页面入口。
3. V7：重整校正流程，因为客户明确指出当前校正阶段的业务粒度应从 `柄別` 改成 `パタン`。
4. V8：统一見積、支給資材和仕様書来源，避免后续下版资料继续重复录入。
5. V9：处理下版后的柄別上传、第三方出力隐藏和非本体印刷品下版确认。
6. V10：补齐納品書、ラベル、分納和納品先主数据。
7. V11：在主流程稳定后做原価計算灵活化和仕様テンプレート，提高录入效率。

## 已确认决策

- 后续工作继续遵循 `product.md -> plan.md -> version ExecPlan -> 独立执行线程`。
- `docs/compass/` 保留为历史和业务参考，不再默认代表活跃 backlog。
- 新工作必须基于客户反馈、客户变更请求或用户确认的内部跟进。
- 涉及客户可见功能、流程、菜单、页面、UI 文案、数据结构或部署行为的需求，必须先整理成版本 ExecPlan，再进入实现。
- 小型非业务 bugfix 可以直接处理，但最终回答需要说明它没有打开新的 ExecPlan。
- 根规划文档和版本 ExecPlan 默认使用中文叙述；客户可见前端 UI 文案统一使用业务日语。
- 一期继续保持单一内部 ERP 前端，不引入客户门户或独立工厂门户。

## 需要用户确认的关键取舍

- 是否接受 V6-V11 的版本拆分和执行顺序。
- 再版是否所有品类都跳过校正，还是仅对已明确品类或客户规则生效。
- 校正阶段的 UI 术语是统一使用 `パタン`，还是保留 `柄` 作为下版后的业务对象名称。
- `注文書受領状況` 的枚举是否采用 `未受領 / 受領済 / 後日提出予定 / 不要`。
- 客サンプル、版元サンプル、量産納品書和ラベル的优先级是否高于原価計算灵活化。
- 自社工厂单价对工厂角色可见、对第三方出力隐藏的规则是否还有客户别或商品别例外。
- 商品/客户别仕様テンプレート是否先做 `アクリル_MOVIC` 一个模板试点。

## 版本边界规则

每个未来版本都需要定义：

- 目标。
- 非目标。
- 客户反馈、用户 prompt 或业务触发来源。
- 影响模块。
- 状态机影响。
- 数据和迁移影响。
- API 和前端影响。
- 验证计划。
- 交付物和剩余风险。

Master plan 保持简洁。若某个主题需要实现切片、文件清单、测试命令、浏览器验收记录或远端部署记录，应写入对应版本 ExecPlan。

## 进度记录

- 2026-05-16：采用 demo 后 ProductPlanGate 推进模式，新增根产品基线、master plan、ExecPlan 标准和 compass 归档规则。
- 2026-05-17：将根规划文档统一改为中文叙述，并初步登记 demo 后日语 UI 与演示说明书计划。
- 2026-05-17：按用户要求将原合并 V1 拆成两个计划：V1 `plan.v1-demo-frontend-japanese-ui.md` 只处理前端全量日语化；V2 `plan.v2-demo-operation-manual.md` 只处理最新版演示操作说明书。
- 2026-05-17：V1 范围升级为全链路语言 QA Gate 并完成实施；随后按远端 host Nginx 入口要求将 admin 容器端口从 `3010` 调整为 `3000`，补充日语化修正后最终远端部署标签为 `local-upload-20260517150139-8d065d9e`。
- 2026-05-17：根据本地源码反馈追加 V1 语言补扫，清理 `职位`、`制造`、`送付先谁`、`交貨先`、`スタイル别生産結果`、`标题`、`修订履歴`、`公开范围` 等同类中日混写表記，并同步 V2 操作说明书。
- 2026-05-17：按用户要求跳过 mobile，仅对远端 admin 做浏览器 skill 回归；发现并修正远端 DB 中 `无` / `无差异` 残留，新增 `V85__demo_language_simplified_none_cleanup.sql` 并更新 DB backfill/audit，最终远端 admin 可见回归和 DB audit 均通过。
- 2026-05-18：根据客户反馈完成 V3，补强 `校正依頼書` 使用卡点的前端真实操作截图版说明书，并输出 `docs/operations/salesone-user-manual-v1.1.docx` 与 `docs/operations/salesone-user-manual-v1.1-zh-cn.docx`。
- 2026-05-18：启动 V4，按用户要求从新建案件开始使用新演示数据，逐步截取全流程真实前端页面并生成新版 DOCX 操作说明书。
- 2026-05-18：完成 V4，使用新建演示案件 `DOC-SHOT-20260518114817` 获取 21 张远端真实前端截图，并输出 `docs/operations/salesone-user-manual-v1.2-full-flow-screenshots.docx` 与 `docs/operations/salesone-user-manual-v1.2-full-flow-screenshots-zh-cn.docx`。
- 2026-05-19：读取客户两份 `SalesOne内容確認_20260519` DOCX，确认 V1-V4 均已完成后，重新制定 `product.md` 和 `plan.md`，并新增 V5 客户反馈总览 ExecPlan。
- 2026-05-19：按用户确认将 V5 调整为“客户需求书 + master plan 功能路线图”，新增 `docs/requirements/salesone-customer-feedback-20260519.md`，并把 V6-V11 待实现功能写入本 master plan。
- 2026-05-19 19:43：用户确认启动 V6，并确认完整再版、完成案件范围和四项注文状态；新增 `plan.v6-case-entry-order-reprint.md`，V5 收口为 Done，V6 进入 In Progress。
- 2026-05-19 20:09：完成 V6 实施与验证；`見積案件一覧` 表記、`QUOTE_CONFIRMED` 可见标签、四项 `注文書受領状況`、完整再版 API、前端 `再版作成`、下版・生産連絡后补保存均已落地。
- 2026-05-19：用户要求接管执行到一半丢失的 V7 线程；新增 `plan.v7-correction-pattern-handoff.md`，V7 进入 In Progress。
- 2026-05-19：完成 V7 本地实施与验证；校正页面改为 `パタン` 语义，客户反馈支持 `OK / NG / 部分OK`，非 OK パタン进入下一轮再校正，`サンプル提出不要` パタン跳过工厂生産・発送校验，校正依頼書模板补充入稿邮件 / 顧客原稿リンク / 制版確認字段。
- 2026-05-19：启动 V8，新增 `plan.v8-quote-supplied-material-spec-source.md`；支給資材来源锁定为原価計算 / 見積明细显式勾选，V8 不新增納期。
- 2026-05-19：完成 V8 本地实施与验证；`cost_quantity` grid 新增 `支給資材` checkbox，正式下版・生産連絡和仕様書改为 quote-derived 支給資材来源，停止 proof-derived formal fallback。
- 2026-05-19：启动 V9，新增 `plan.v9-plate-release-production-files-price-visibility.md`；范围锁定为下版资料包 `ラベルタイトル`、下版后柄別资料上传、非本体印刷品确认和资料输出目标价格隐藏。
- 2026-05-19：V9 完成本地实施和验证；V88 / V89 已应用到本地 dev MySQL，固定 `http://localhost:5173` 浏览器验收通过。
- 2026-05-19：启动 V10，新增 `plan.v10-delivery-notes-labels-split-shipments.md`；范围锁定为三种納品書、两种ラベル、客户别納品先联系人字段和多场地 / 多納期 / 多数量分納。
- 2026-05-19：完成 V10 本地实施与验证；V90 已应用到本地 dev MySQL，顧客マスタ `納品先`、下版・生産連絡 `納品住所`、三用途納品書和两用途ラベル在固定 `http://localhost:5173` 浏览器验收通过。
- 2026-05-20：启动 V11，新增 `plan.v11-cost-flexibility-spec-templates.md`；范围锁定为原価計算 `cost_quantity` 明细灵活化、正式公式 UI 和客户+商品精确匹配 `仕様テンプレート`，首个模板为 `アクリル_MOVIC`。
- 2026-05-20：完成 V11 实现和验证；V6-V11 客户反馈后功能路线图全部进入 Done。
