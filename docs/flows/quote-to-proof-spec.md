# 概算报价到打样请求闭环规格

## 目的

创建案件到打样请求不是页面功能堆叠，而是一条由结构化单据和状态机驱动的业务链路。任何迭代必须先对照本规格确认状态、单据、角色和锁定点，再改页面或接口。

本规格覆盖一期主链路中的这一段：

```text
案件创建
  -> 原価计算
  -> 概算报价书
  -> 营业登记客户反馈：样品确认
  -> 打样请求草稿
  -> 营业填写校正依頼書和客户柄/颜色/数量需求
  -> 送制版
  -> 制版登记阶段级设计资料
  -> 共享工厂
  -> 工厂生产和发货
  -> 营业收货、分发、客户寄送
  -> 营业按柄判定 OK / NG，并选择最终採用色
```

## 权威数据对象

| 环节 | 权威对象 | 说明 |
| --- | --- | --- |
| 案件 | `core_cases` | 案件状态只存统一枚举码。 |
| 仕様テンプレート | `platform_spec_templates` | V11 起按 `customer_id + product_id` 精确匹配，为案件、原価計算 workbook 和生产资料包提供预填来源。 |
| 报价版本 | `quote_versions` | 每一轮报价必须有版本。 |
| 原価計算数量明细 | `quote_cost_grid_workbook_*` | `cost_quantity` 明细行的 `suppliedMaterialFlag` 是正式支給資材的唯一勾选来源。 |
| 概算报价书 | `quote_documents` | 给客户的报价书由结构化数据生成。 |
| 客户反馈 | `quote_customer_feedback` | 营业登记客户线下反馈。 |
| 打样请求 | `production_proof_requests` | 每一轮打样一条记录。 |
| 打样流转 | `production_proof_handoffs` | 送制版、共享工厂的流转记录。 |
| 校正柄 | `production_proof_sample_items` | 校正阶段粒度固定为下版前的柄；每个柄可登记多个颜色候选和样品数量。 |
| 校正颜色候选 | `production_proof_sample_item_colors` | 保存每个校正柄的颜色名、样品数量和最终採用色。 |
| 生产结果 | `production_proof_sample_production_results` | 工厂按样式登记生产数和废弃数。 |
| 工厂发货 | `production_proof_sample_shipments` | 工厂发给营业或客户。 |
| 营业库存流水 | `production_proof_sample_stock_movements` | 营业收货、内部分发、客户寄送。 |
| 柄反馈 | `production_proof_sample_feedback_items` | 营业按柄判定 OK / NG；OK 必须选择最终採用色。 |
| 站内信 | `platform_notifications` | 制版依赖和工厂制作依赖通过站内信投递到对应角色。 |
| 正式支給資材备注 | `production_package_quote_supplied_materials` | 只保存下版资料包层面的 `備考`，品目、材料、数量、加工方从 quote grid 派生。 |

## 状态规格

| 操作 | 前置状态 | 后置状态 | 必须生成/更新 |
| --- | --- | --- | --- |
| 客户反馈选择样品确认 | `ESTIMATE_PENDING_CUSTOMER_CONFIRMATION` | `PROOF_REQUEST_CREATED` | 打样请求、初始 handoff、校正柄明细 |
| 营业送制版 | `PROOF_REQUEST_CREATED` | `PLATEMAKING_IN_PROGRESS` | handoff.prepress_status = `制版依頼済み`; 生成制版角色组站内信并跳转制版处理页 |
| 营业退回请求书重做 | `PLATEMAKING_IN_PROGRESS` | `PROOF_REQUEST_CREATED` | handoff.prepress_status = `営業差戻し`; 制版角色不可见 |
| 制版共享工厂 | `PLATEMAKING_IN_PROGRESS` | `PROOF_SAMPLE_IN_PROGRESS` | handoff.factory_share_status = `工場共有済み` |
| 工厂发货给营业 | `PROOF_SAMPLE_IN_PROGRESS` | 仍为 `PROOF_SAMPLE_IN_PROGRESS` | 工厂发货记录 |
| 营业登记收货/分发 | `PROOF_SAMPLE_IN_PROGRESS` | 仍为 `PROOF_SAMPLE_IN_PROGRESS` | 库存流水 |
| 营业判定全部 OK | `PROOF_SAMPLE_RECEIVING` | `WAITING_PLATE_RELEASE` | 打样请求状态为 `PROOF_APPROVED` |
| 营业判定存在 NG | `PROOF_SAMPLE_RECEIVING` | `REPROOF_REQUIRED` | 当前轮只读，下一轮只复制非 OK 柄 |

页面显示可以本地化，但数据库状态必须使用枚举码。禁止再次写入 `営業作成中`、`制版处理中` 等自由文本状态。

## 回归断言

每次改动报价、打样、工厂生产、样品接收相关逻辑后，必须跑本地回归脚本：

```bash
bash scripts/check-quote-proof-flow.sh QF-TEST-20260501-75245
```

必须保持：

- 已经进入报价后的案件必须存在 `quote_versions`。
- 存在 `quote_customer_feedback.decision = 'sample'` 的案件必须存在打样请求。
- 打样请求状态必须是统一状态枚举。
- 最新打样轮次状态必须与案件状态一致；`PROOF_APPROVED` 对应案件 `WAITING_PLATE_RELEASE`。
- `PROOF_SAMPLE_IN_PROGRESS` 的打样请求必须已经共享工厂。
- 工厂发给营业的样品如果还没有营业库存流水，只能作为 warning，不能静默通过验收。
- 有 `NG` 反馈的轮次必须在下一轮只复制非 OK 柄。
- 第一轮校正柄明细按新規案件的 `core_cases.style_count` 自动生成，默认命名 `柄1...柄N`；该字段在新規案件创建时必填。若首轮校正依頼单头已存在但明细为空，读取详情时也按该值补齐。
- `SAMPLE_NOT_REQUIRED` 的柄不要求工厂登记生产和発送，但仍可登记客户反馈并进入下一轮。
- `platform_dropdown_options` 不允许出现疑似乱码字符。

## V8 支給資材来源边界

- 正式下版・生産連絡的 `支給資材` tab 和 `仕様書` 的支給資材段落必须读取同一批 quote-derived rows：当前 quote version 的 `cost_quantity` grid 中 `suppliedMaterialFlag = true` 的明细行。
- `production_proof_supplied_materials` 只服务校正工厂阶段，不再作为正式生产资料包来源，也不得作为无 quote source 时的 fallback。
- 正式支給資材输出只保留 `品目`、`材料/规格`、`数量`、`発注先 / 加工方`、`備考`。不得输出 `単価`、`金額`、原価、利润或 proof round / 校正消費数量 / 予定期間。
- 下版页只能保存 quote-derived 行的 package-level `備考`；品目、材料、数量和加工方必须回到原価計算 grid 修改。

## V11 原価計算和仕様テンプレート边界

- `cost_quantity` workbook 明细行可以按当前案件、当前数量 sheet 新增、删除和手动覆盖；跨数量 sheet 同步必须由用户显式点击同步并确认，同步时移动 summary 行与公式引用并重新计算。
- 部材选择只负责从部材/材料主数据预填当前行的部材名、材料、规格、印刷、加工、加工方和単価；预填后仍允许在当前案件内手动覆盖。
- 公式维护复用 `GridFormulaEvaluator` 与 `formula_text`，不引入另一套公式语言。模板管理页面维护模板公式，案件原価計算页面维护当前 workbook 公式覆盖。
- `仕様テンプレート` 自动匹配只接受 `customer_id + product_id` 精确命中。无精确命中时不自动套用，营业可手动选择。
- 如果模板绑定 `cost_grid_template_version_id`，首次创建原価計算 workbook 时优先使用该模板版本。
- 进入下版・生産連絡资料包时，模板只填充空白的仕様、梱包、ラベル、納品書和生产注意事项字段；已有人工填写内容不被自动覆盖。

## 页面边界

- 主数据页面只管理主数据，不承载业务闭环自检。
- 闭环检查属于 spec 驱动的开发/验收回归，不作为管理员日常功能展示。
- 页面可以提示与当前页面直接相关的数据质量问题，例如下拉主数据疑似乱码；跨模块业务链路必须回到本规格和脚本检查。
