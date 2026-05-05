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
  -> 营业填写校正依頼书和客户样式需求
  -> 送制版
  -> 制版补充按样式设计资料
  -> 共享工厂
  -> 工厂生产和发货
  -> 营业收货、分发、客户寄送
  -> 营业按样式判定 OK / 重做
```

## 权威数据对象

| 环节 | 权威对象 | 说明 |
| --- | --- | --- |
| 案件 | `core_cases` | 案件状态只存统一枚举码。 |
| 报价版本 | `quote_versions` | 每一轮报价必须有版本。 |
| 概算报价书 | `quote_documents` | 给客户的报价书由结构化数据生成。 |
| 客户反馈 | `quote_customer_feedback` | 营业登记客户线下反馈。 |
| 打样请求 | `production_proof_requests` | 每一轮打样一条记录。 |
| 打样流转 | `production_proof_handoffs` | 送制版、共享工厂的流转记录。 |
| 样式计划 | `production_proof_sample_items` | 打样粒度固定为样式/设计。 |
| 生产结果 | `production_proof_sample_production_results` | 工厂按样式登记生产数和废弃数。 |
| 工厂发货 | `production_proof_sample_shipments` | 工厂发给营业或客户。 |
| 营业库存流水 | `production_proof_sample_stock_movements` | 营业收货、内部分发、客户寄送。 |
| 样式反馈 | `production_proof_sample_feedback_items` | 营业按样式判定 OK / 重做。 |

## 状态规格

| 操作 | 前置状态 | 后置状态 | 必须生成/更新 |
| --- | --- | --- | --- |
| 客户反馈选择样品确认 | `ESTIMATE_PENDING_CUSTOMER_CONFIRMATION` | `PROOF_REQUEST_CREATED` | 打样请求、初始 handoff、样式明细 |
| 营业送制版 | `PROOF_REQUEST_CREATED` | `PLATEMAKING_IN_PROGRESS` | handoff.prepress_status = `制版依頼済み` |
| 营业退回请求书重做 | `PLATEMAKING_IN_PROGRESS` | `PROOF_REQUEST_CREATED` | handoff.prepress_status = `営業差戻し`; 制版角色不可见 |
| 制版共享工厂 | `PLATEMAKING_IN_PROGRESS` | `PROOF_SAMPLE_IN_PROGRESS` | handoff.factory_share_status = `工場共有済み` |
| 工厂发货给营业 | `PROOF_SAMPLE_IN_PROGRESS` | 仍为 `PROOF_SAMPLE_IN_PROGRESS` | 工厂发货记录 |
| 营业登记收货/分发 | `PROOF_SAMPLE_IN_PROGRESS` | 仍为 `PROOF_SAMPLE_IN_PROGRESS` | 库存流水 |
| 营业判定全部 OK | `PROOF_SAMPLE_IN_PROGRESS` | `WAITING_PLATE_RELEASE` | 打样请求状态为 `PROOF_APPROVED` |
| 营业判定存在重做 | `PROOF_SAMPLE_IN_PROGRESS` | `REPROOF_REQUIRED` | 当前轮只读，下一轮只复制重做样式 |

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
- 有 `REMAKE` 反馈的轮次必须在下一轮只复制重做样式。
- `platform_dropdown_options` 不允许出现疑似乱码字符。

## 页面边界

- 主数据页面只管理主数据，不承载业务闭环自检。
- 闭环检查属于 spec 驱动的开发/验收回归，不作为管理员日常功能展示。
- 页面可以提示与当前页面直接相关的数据质量问题，例如下拉主数据疑似乱码；跨模块业务链路必须回到本规格和脚本检查。
