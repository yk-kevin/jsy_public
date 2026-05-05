# Spec: 見積案件正式生产资料包与下版后流程重构

> 来源：2026-05-03 会议听写记录整理。
> 目标：将当前系统从“报价 + 样品 + 若干按钮”的初版实现，重构为可追溯、可执行、可验收的正式业务链路。

---

## Spec Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | ACTIVE |
| Start Trigger | 2026-05-03 会议听写记录整理。 |
| End Condition | 正式生产链路页面、状态、接口、数据对象和验收标准完成并通过人工验收。 |
| Last Updated | 2026-05-05 |

## Owner Prompt Log

| 日期 | Prompt 摘要 | 处理 |
| --- | --- | --- |
| 2026-05-04 | 人工 review 反馈：校正依赖书页面需要样式列表新增/修改/删除；每个样式维护得意先原始需求、样式 PNG、样式级制版材料、样品计划数量；案件级组装方法也要在本页体现；推送给工厂前必须弹窗选择工厂类型和工厂，样本生产与正式生产原则上同一工厂。 | 已写入校正依赖书、生产路径前置、页面改造、状态推进和验收标准。 |
| 2026-05-04 | 人工 review 反馈：样式附件默认不展开，每个样式用“展示附件”按钮展开；展开后集中放上传本样式附件、新增、预览、下载、删除；案件级组装方法改为文本输入框加上传材料；去掉整案附件；打样请求书由营业通过按钮进入填写，内容是 key/value，制版可查看或修改。 | 已写入校正依赖书页面规则、字段、操作和验收标准。 |
| 2026-05-04 | 人工 review 反馈：样品结果管理页必须关联当前打样轮次；营业填写前要有工厂样本制作和样本交付；营业线下收到工厂样本后，按样式填写收货数量、公司内部分配部门和数量、客户送样数量、客户 OK/打回；部门来自管理员维护的部门主数据；打回样式进入下一轮，上一轮只读，已 OK 样式带到下一轮只读不可改。 | 已写入样品管理业务规则、页面区域、字段、操作、状态推进和验收标准。 |
| 2026-05-04 | 人工 review 反馈：正式生产资料包页面内容是否明确全部由营业填写。 | 已明确写入：正式生产资料包所有订单级业务内容由营业填写/确认；主管审核/代改，管理员维护 Master，工厂只读确认。 |
| 2026-05-04 | 人工 review 反馈：正式生产资料包的交货地址由营业录入文字并上传得意先给的材料；交货地址下新增子 Tab `交货明细`，顶部有纵览 key，展示样本和正式下单货发给自社哪个部门、地址、数量和用途。 | 已写入正式生产资料包交货地址/交货明细规则、字段和验收标准。 |
| 2026-05-04 | 人工 review 反馈：正式生产资料包的客户交货注意 Tab 要按注意点展示，每个注意点包含文字说明和可上传材料。 | 已写入客户交货注意订单级展示规则和验收标准。 |
| 2026-05-04 | 人工 review 反馈：不能只做隐藏原型或半成品，必须把计划中的页面真实挂到菜单、子菜单和正式页面入口，前后端全部跑完。 | 已写入正式菜单归属、页面入口、执行完成定义和验证要求。 |
| 2026-05-04 | 用户强调：`plan` 和 `spec` 必须彻底完成，不能停在半迭代状态。 | 已将本 spec 明确为 ACTIVE 权威规格；plan 必须记录所有真实菜单、页面、API、DB、测试和剩余边界。 |
| 2026-05-04 | 用户拒收当前执行结果，指出这一版 spec 和 plan 的执行结果实在太差。 | 已写入 plan 的 Recovery Audit；spec 保持 ACTIVE，但当前实现不得标记为完成或验收通过。 |
| 2026-05-04 | 用户要求创建案件页面去掉“客户原始资料”和“备注”，因为目前看起来与后续流程没有关联。 | 已明确：案件作成页面只保留创建案件和进入概算报价所需字段；客户原始资料改由后续校正依赖/样式资料等实际流程节点维护，创建时不上传整案原始资料，也不填写通用备注。 |
| 2026-05-04 | 用户要求删除マスタ管理中的“客户交货注意 Master”子菜单和独立页面，认为意义不明。 | 已明确：不再保留独立客户交货注意 Master 菜单/正式页面；客户级交货注意仅放在顧客マスタ行内入口维护，正式生产资料包仍可使用结构化注意点。 |
| 2026-05-04 | 用户要求创建案件页面删除“初始数量”，创建时只需要录入候选数量。 | 已明确：案件作成页面不再显示或提交独立初始数量；创建案件时必须有数量候选，系统以候选数量列表作为概算报价的起点，当前必要的案件预估数量口径由第一个候选数量派生。 |
| 2026-05-04 | 用户指出“下版/生产/采购”菜单不应拆成下版确认、生产、出货、采购、采购订单确认等动作菜单；应只有一个列表入口，列表点击进入详情，详情内再做各操作和页面跳转。 | 已明确：`下版・生産・仕入` 只保留一个正式列表菜单；下版确认、生産、出荷、入荷/到着、発注書内容最終確認都是案件详情内的阶段/操作，不作为左侧菜单或独立列表入口。 |
| 2026-05-04 | 用户指出“已出报价案件”一级菜单下不需要“报价履历”二级菜单；报价履历应从案件详情进入，再查看某个案件某一轮历史报价。 | 已明确：报价履历不是全局菜单/列表入口；它是案件上下文内的版本详情能力，从案件详情或概算报价页点击具体报价轮次进入。 |
| 2026-05-04 | 用户明确下版/生产联络整体方向：暂时不改代码，只记录需求；页面维持当前 SaaS 风格，不复刻 Excel/纸面单据；顶部用普通卡片/字段区展示关键生产联络信息，主体用多个 Tab；关键数据从打样请求、打样生产、样品分发、客户确认和原价计算带入，`柄別内訳` 汇总最终生产总数量并同步顶部数量与原价计算。 | 已写入正式生产资料包/下版生产联络页面规则、顶部区域、7 个 Tab、数量口径、包装/支給資材/柄別内訳/交货地址数据流和验收标准；本次仅记录需求，不修改代码。 |
| 2026-05-04 | 用户澄清“我的意思是开始执行 下版/生产联络整体方向的修改”。 | 下版 / 生产联络不再停留在需求记录，进入正式页面实现；仍保持 SaaS 风格和真实数据状态，不做 Excel/纸面复刻。 |
| 2026-05-04 | 用户指出 `支給資材` 应该有数据，来源是打样请求下的 `工厂生产・发货` 页面里的 `支給資材`；并指出色味/印刷指定、备注栏、梱包规格保存像假保存，后端业务逻辑没通。 | 必须把下版 / 生产联络的 `支給資材` 接到 `production_proof_supplied_materials`，并让色味/印刷指定、备注栏、梱包规格保存后真实回读。 |
| 2026-05-04 | 用户指出下版/生产联络的关键生产联络信息中，制造应从打样那边获得工厂信息；交货地址应从客户信息带出；所有年月日默认今天；希望当前模块数据和其他模块打通。 | 必须把制造默认值接到打样工厂选择 / 工厂生产链路；交货地址初始化接到客户 Master；所有空日期字段进入页面时默认今天，但不覆盖用户已保存日期。 |
| 2026-05-04 | 用户指出案件 `QF-2026-0504-TOKYO-BEIJING-121334` 的再版打样里 `A式样` 被改名，但再版式样不允许改名；下版 / 生产联络需要按同一个式样累计所有打样轮次的样品数和消耗。 | 必须把再版 / 再校正式样作为原始式样链的一部分处理：再版行继承原始式样名且不可改名；`柄別内訳` 按原始式样链累计打样生产、公司内部分发、客户送样和打样轮次数。 |
| 2026-05-04 | 用户指出 `支給資材` 也有同类 bug：下版 / 生产联络必须把打样请求那边已经消耗的所有轮次、所有 `支給資材` 相加，才是这里的结果。 | Tab 4 `支給資材` 的打样阶段已消耗数量必须按案件全部打样轮次累计，同名资材合并为一行；正式生产所需数量在下版 / 生产联络补录一次。 |
| 2026-05-04 | 用户指出案件 `QF-2026-0504-TOKYO-BEIJING-121334` 的 `款式明细` 仍然只带了 A 样式；但第一轮共有 5 个样式，只有 A 需要重做，其他第一轮已通过样式也必须计算到下版。 | `柄別内訳` 必须按 case 的所有原始式样链生成行；重做链取最新 OK 轮次，第一轮已 OK 且未重做的样式保留第一轮 OK 行，不允许因为最新 proof 只包含重做样式而丢失。 |
| 2026-05-04 | 用户指出 `支給資材` 的 `■支給資材` 详细也是区别实际耗材的重要变量，不能只按对象合并；例如 `印西工厂` 下不同详细不应合成一行。 | Tab 4 `支給資材` 聚合 key 必须包含 `品类 / 资材对象` 与 `详细文本`；只有同对象且同详细的多轮记录才可累计。 |
| 2026-05-04 | 用户指出 `款式明细` 还有两个问题：`查看设计资料` 不能查看该样式设计资料；输入客户确认正式生产数量后，关键生产联络信息模块里的交货数量没有同步更新。 | `柄別内訳` 行的 `查看设计资料` 必须打开该样式从打样 / 制版阶段继承的真实附件预览；顶部交货数量必须实时使用所有款式累计生产总量，不能保留旧交货计划数量。 |
| 2026-05-04 | 用户要求 `种类明细` 不再显示 SKU 表格，只做一个文字描述 + 可以上传多个图片。 | Tab 6 `种类明细` 改为结构化文字说明和多图片附件区；文字说明真实保存，图片走业务文件上传、预览和下载。 |
| 2026-05-04 | 用户指出页面下方 `工厂推进 / 输出` 截图里的所有内容都没用了，前后端都可以删掉。 | 下版 / 生产联络页面删除该区块；对应规格书/订购書上传、生产状态推进、入荷确认入口、仮交货書、CT ラベル、状态履历和后端资料包完整性/文档生成/生产状态接口不再作为本页面能力。 |
| 2026-05-05 | 用户指出下版/生产联络页面状态迭代过多且脏，当前只需要从案件状态统一归一化展示：从打样过来一个下版/生产联络状态，点击工厂生产为生产中，交货准备全部交货单确认后为生産完了，最终报价发给客户后为最终报价，客户付款后点击发行/取込后为入账；页面按钮必须能进入其他页面查看，后续阶段只读而不是入口置灰。 | 下版/生产联络状态显示必须以案件状态为准，不再直接展示资料包残留状态；旧的出荷、入荷、仕入计上等中间状态在本页归并到生产完成或后续业务状态；原价计算、工厂生产、交货准备等查看/跳转入口不得因只读而整体置灰，编辑保存能力按状态锁定。 |
| 2026-05-05 | 用户指出“给客户的报价书”里点击“客户线下付款确认，发行订单书”不应进入采购（入库/到货）页；截图中的采购入荷页要从这条链路删除；应进入新的页面，归属到新的一级菜单“财务”，先渲染一版财务页面供后续一起完善。 | 最终报价客户付款确认 / 订单书发行归属财务一级菜单；旧 `/purchases/:caseNo/receiving` 页面不再作为正式入口；报价书按钮跳转财务详情页；财务页先读取真实最终报价、客户订单和売上取込状态，不用采购入荷页承载。 |
| 2026-05-05 | 用户指出“给客户的报价书”页中的说明型 tip 会让系统像 demo / 玩具，不像交付产品；要求删除截图中的蓝色说明。 | 报价书页面不展示解释设计意图或操作说明的 info tip；只保留错误、未生成、权限等真实状态提示。 |

---

## 1. 背景

当前系统已经实现了見積案件、概算报价、校正依赖、样品分拣、正式生产资料包、入荷确认、最终报价、売上导出等初步页面与按钮。

但 2026-05-03 会议确认：当前实现与真实业务流程存在偏差，主要问题包括：

1. 真实数量确认后删除候选报价，导致报价履历丢失。
2. 校正依赖书共享给工厂后，缺少重新修改、重新共享、版本追溯机制。
3. 工厂端只能查看资料，缺少附件下载能力，无法满足打印和生产使用。
4. 生产路径选择放得太晚，当前放在正式生产阶段，但实际应在校正/打样阶段确定。
5. 样品全部 OK 后，应先有“下版确认”，再进入正式生产资料包/试样书。
6. 正式生产资料包中不能只维护总数量，必须支持每个样式的正式生产数量。
7. 当前对“入荷”的理解不清，需要区分工厂侧耗材入荷与总公司/客户侧成品入荷。
8. 工厂内部生产过程当前阶段不应过度建模，只需要管理关键状态。
9. 试样书不应只依赖 Excel 上传，应将核心字段结构化到页面，并支持后续导出。
10. 客户交货注意、送货路径、标签贴法、封箱要求等应按客户 Master 管理，并在正式生产资料包中自动带出。

---

## 2. 目标

本轮开发目标是完成“下版后正式生产链路”的业务重构，使系统支持如下闭环：

```mermaid
flowchart TD
    A[创建見積案件] --> B[概算原价计算 / 概算报价]
    B --> C[客户确认概算报价]
    C --> D[校正依赖书 / 打样资料准备]
    D --> E[确定生产路径 / 工厂]
    E --> F[共享校正资料给工厂]
    F --> G[工厂制作样品]
    G --> H[样品发送 / 样品分拣]
    H --> I{客户是否全部OK}
    I -->|NG / 再打样| D
    I -->|全部OK| J[下版确认]
    J --> K[正式生产资料包 / 试样书]
    K --> L[共享给工厂量产]
    L --> M[工厂生产 / 出货]
    M --> N[入荷 / 直送确认]
    N --> O[发注书内容最终确认]
    O --> P[最终报价书生成]
    P --> Q[売上数据导出 / 外部系统取込]
```

---

## 3. 非目标

本轮不做以下内容：

1. 不做完整工厂内部生产管理。
2. 不做工厂库存管理。
3. 不做工厂内部耗材入荷管理。
4. 不做复杂外协供应商采购流。
5. 不做高级可配置 Excel 模板引擎。
6. 不做完整图库式组装方法 Master；第一版只支持文本说明和单张图片上传。
7. 不做自动识别发注书内容与系统内容差异；第一版只做人工确认状态。
8. 不做客户门户，客户确认仍然走线下邮件/沟通。

---

## 4. 角色

### 4.1 营业

营业负责：

* 创建案件。
* 创建和维护概算报价。
* 维护校正依赖书。
* 上传设计稿、制版资料、客户样本资料。
* 样品分拣与样品结果登记。
* 下版确认。
* 正式生产资料包全部订单级业务内容录入和最终确认。
* 发注书内容最终确认。
* 最终报价书生成。
* 売上数据导出。

### 4.2 工厂

工厂负责：

* 查看营业共享的校正依赖资料。
* 下载设计稿、制版资料、客户样本资料、校正依赖书等附件。
* 根据资料制作样品。
* 查看正式生产资料包/试样书。
* 根据正式生产资料包进行量产。
* 标记生产状态。
* 标记出货状态。

### 4.3 管理员

管理员负责：

* 客户 Master 维护。
* 客户 Master 内交货注意维护。
* 工厂 Master 维护。
* 系统基础数据维护。

---

## 5. 核心业务规则

## 5.1 报价履历不可删除

### 当前问题

当前系统在确认真实数量时，会删除原有候选数量和候选报价，仅保留一个真实数量。

### 新规则

1. 每一轮报价都必须保留。
2. 每一轮报价中的数量候选都必须保留。
3. 最终选中的真实数量只允许打标记，不允许物理删除历史数据。
4. 历史报价单 PDF/Excel 必须继续可查看、可下载。
5. 页面需要提供报价履历入口。

### 状态建议

```text
quote_version.status:
- draft
- sent
- selected
- obsolete
```

```text
quote_version_quantity.is_selected:
- true
- false
```

---

## 5.2 校正依赖书需要版本化

### 当前问题

校正依赖书共享给工厂后，系统缺少再次修改、再次共享、版本追溯机制。

### 新规则

1. 校正依赖书支持版本。
2. 每次共享给工厂时，冻结当前版本。
3. 共享后允许营业继续修改。
4. 修改后重新共享时生成新版本。
5. 工厂端默认看到最新共享版本。
6. 历史共享版本可追溯。
7. 校正依赖书最终由营业/制版在 `校正依頼 > 校正依頼書詳細` 中填写，从案件详情或校正依赖列表进入。
8. 校正依赖书必须支持样式列表新增、修改、删除。
9. 每个样式必须能维护得意先原始需求、样式 PNG/图片、样式级设计稿、样式级客户样本资料、样式级制版完了材料和样品计划数量。
10. 制版结束后补充的材料必须能归属到具体样式下，不能只作为整案附件堆放。
11. 每个样式默认不展开附件列表，只提供 `展示附件` 按钮；展开后才显示该样式附件和上传/新增/预览/下载/删除操作。
12. 即使整案所有样式使用相同组装方法，校正依赖书页面也必须展示案件级组装方法；第一版为文本输入框加材料上传。
13. 不再保留整案附件模块。打样请求书是营业填写的结构化 key/value 文本材料，不作为普通附件堆放。
14. 打样请求书通过按钮进入填写；营业可填写，制版可查看或修改。

### 状态建议

```text
correction_request.status:
- draft
- shared_to_factory
- revised
- completed
```

```text
correction_request_version.status:
- draft
- shared
- superseded
```

---

## 5.3 工厂端附件必须支持下载

### 业务原因

工厂不是只在线查看资料。工厂需要下载资料，用于打印、排版、制版、生产参考。

### 新规则

工厂端所有共享附件都必须支持：

* 文件名展示。
* 文件类型展示。
* 上传来源展示。
* 上传时间展示。
* 在线预览。
* 下载。

### 附件范围

至少包括：

* 设计稿。
* 制版资料。
* 客户样本资料。
* 校正依赖书。
* 规格书。
* 试样书。
* 组装方法图片。
* 标签/贴纸文件。
* 客户交货注意图片。
* 生产要求图片。

---

## 5.4 生产路径必须前置

### 当前问题

当前系统在正式生产资料包阶段才选择生产路径。

### 新规则

1. 生产路径应在校正/打样阶段确定。
2. 样品制作工厂原则上应与量产工厂一致。
3. 如果样品制作工厂与量产工厂不一致，系统必须提示风险。
4. 风险提示需要由营业确认后才允许继续。
5. 点击“共享给工厂 / 推送给工厂”时不得直接推进状态，必须先打开工厂选择弹窗。
6. 工厂选择弹窗必须选择工厂类型和具体工厂；样本生产与正式生产默认使用同一工厂。

### 风险提示文案

```text
当前量产工厂与样品制作工厂不一致，可能导致颜色、材质、工艺、品质存在差异。请确认是否继续。
```

---

## 5.5 样品全部 OK 后才允许下版

### 新规则

1. 每个样式都需要登记样品结果。
2. 只有全部样式结果为 OK，才允许进入下版确认。
3. 如果任一样式为 NG / 再打样，则回到校正依赖/打样流程。
4. 下版确认后，才允许创建正式生产资料包。
5. 样品结果必须关联当前打样轮次。
6. 工厂样本制作和工厂样本交付在营业填写样品结果之前。
7. 营业线下收到工厂样本后，按样式登记工厂交付数量、营业收到数量、公司内部分配部门和数量、客户送样数量。
8. 部门必须来自管理员维护的部门主数据，下拉选择。
9. 客户线下反馈后，每个样式登记 OK 或打回。
10. 客户打回的样式进入下一轮打样；上一轮数据进入只读状态。
11. 已客户确认 OK 的样式带入下一轮时只读展示，不允许修改。

### 状态建议

```text
sample_style_result.status:
- pending
- ok
- remake_required
- rejected
```

```text
case.downplate_status:
- not_ready
- ready
- confirmed
```

---

## 5.6 正式生产资料包必须支持样式级数量

### 当前问题

当前系统更偏向维护一个总数量，但正式生产阶段必须明确每个样式分别生产多少。

### 新规则

1. 概算报价阶段可以只使用总数量和均价。
2. 正式生产阶段必须维护每个样式的生产数量。
3. 每个样式的数量可以不同。
4. 系统需要区分以下数量口径：

   * 客户交付数量。
   * 样品数量。
   * 内部留样数量。
   * 量产数量。
   * 总需求数量。
   * 耗材需求数量。
5. 总需求数量可以大于客户交付数量。
6. 耗材需求数量通常应大于或等于总需求数量。

---

## 5.7 入荷边界

### 定义

入荷有两层含义：

#### 工厂侧入荷

供应商将耗材、纸板、塑料袋、标签等送到工厂。

```text
供应商 -> 工厂
```

#### 总公司/客户侧入荷

工厂将生产完成的成品交给总公司，或直接发给得意先/客户。

```text
工厂 -> 总公司
工厂 -> 得意先
工厂 -> 客户指定地址
```

### 本轮边界

本轮只管理总公司/客户侧入荷，不管理工厂侧耗材入荷。

---

## 5.8 工厂生产状态简化

本轮不做工厂内部工序，只做关键状态。

### 状态建议

```text
production_status:
- not_shared
- shared_to_factory
- factory_confirmed
- in_production
- shipped
- shipment_confirmed
```

---

## 5.9 客户交货注意应按客户 Master 管理

### 业务规则

客户交货注意、送货路径、封箱带要求、标签贴法、收货时间限制等，大部分是客户级固定要求，不应每个订单重复录入。

### 新规则

1. 管理员可在客户 Master 内维护客户交货注意。
2. 正式生产资料包根据客户自动带出交货注意。
3. 订单级允许追加特殊备注。
4. 客户 Master 中的图片和说明必须能展示给工厂。
5. 工厂端必须能下载相关图片。

---

## 5.10 CT 标签 / 贴纸按样式生成

### 业务规则

CT 标签 / 贴纸与样式绑定，并且打印尺寸必须符合模板要求。

### 新规则

1. 每个样式可以生成对应标签。
2. 标签支持预览。
3. 标签支持导出 PDF 或图片。
4. 导出尺寸必须符合原始模板打印尺寸。
5. 不允许只作为普通附件随意上传而丢失尺寸约束。

---

## 6. 页面改造

## 6.0 正式菜单与页面归属

本轮不能只保留 `/prototype/formal-production/**` 原型入口。人工 review 结束后，所有进入真实实现的页面必须能从正式 ERP 左侧菜单进入，并且菜单、子菜单、列表页、详情页跳转关系要明确。

正式菜单归属如下：

| 一级菜单 | 子菜单 / 页面 | 正式入口 | 详情跳转 |
| --- | --- | --- | --- |
| 見積案件 | 見積案件一覧 | `/estimates` | `/estimates/:caseNo/edit`、`/estimates/:caseNo/calculation` |
| 見積案件 | 案件作成 | `/estimates/new` | 创建后进入案件详情/编辑；只保留案件、客户、数量候选和纳期等启动报价所需字段，不显示初始数量、客户原始资料上传和通用备注 |
| 校正依頼 | 校正依頼一覧 | `/proofs` | 按当前阶段自动进入 `/proofs/:proofNo`、`/proofs/:proofNo/factory` 或 `/proofs/:proofNo/receiving` |
| 最終見積 | 最終見積・受注 | `/final-estimates` | `/final-estimates/:caseNo` |
| 下版・生産・仕入 | 下版・生産・仕入一覧 | `/production/instructions` | `/production/:caseNo/instruction` |
| 财务 | 付款确认・订单书发行 | `/finance/order-issues` | `/finance/:caseNo/order-issue` |
| 受注・売上 | 顧客発注書受領 | `/sales/customer-orders` | `/sales/:caseNo/customer-order` |
| 受注・売上 | 売上データ取込 | `/sales/imports` | `/sales/:caseNo/import` |
| マスタ管理 | 顧客マスタ | `/masters/customers` | 顧客行内 `交货注意` Drawer |
| マスタ管理 | 下拉主数据 | `/masters/dropdown-options` | 管理 `sample.department` 等下拉选项 |

规则：

1. prototype 路由继续保留给演示和对照，但不能替代正式业务入口。
2. 正式菜单必须展示页面归属，不允许只靠手输 URL 进入。
3. 列表页负责承接菜单入口，详情页负责承接真实业务操作。
4. 动态详情页的选中菜单必须回显到对应子菜单，避免用户不知道当前页面属于哪里。
5. 工厂角色进入同一 ERP 前端，通过权限只看到工厂相关菜单，不做独立工厂门户。
6. 报价履历不作为 `見積案件` 下的二级菜单，也不提供全局报价履历列表；用户必须先进入某个案件，再从案件详情/概算报价页查看具体报价轮次的历史详情。

## 6.1 見積案件详情页

### 需要调整

1. 增加报价履历入口。
2. 增加生产路径展示。
3. 增加下版状态展示。
4. 调整流程节点顺序。

### 推荐节点顺序

```text
案件基本信息
概算报价
校正依赖
样品管理
下版确认
正式生产资料包
工厂生产/出货
入荷/直送确认
发注书内容最终确认
最终报价
売上数据导出
```

---

## 6.2 报价履历页面

### 字段

```text
报价轮次
报价类型
报价状态
报价数量候选
是否最终选中
单价
总价
报价单文件
创建时间
创建人
```

### 操作

```text
查看详情
下载报价单
标记为最终选中
取消最终选中
```

---

## 6.3 校正依赖书页面

### 页面区域

```text
基本信息
生产路径
打样请求书入口
推送工厂选择摘要
样式列表
样式级设计稿附件
样式级制版资料附件
样式级客户样本资料附件
样式级制版完了材料
案件级组装方法
备注
共享历史
```

### 字段

```text
案件编号
校正依赖编号
当前版本
状态
生产路径
工厂类型
样本 / 正式生产工厂
打样请求书 key/value
样式编号
样式名称
得意先原始需求
样式 PNG / 图片
样式样品计划数量
样式级附件材料
案件级组装方法文本
案件级组装方法材料
```

### 操作

```text
保存草稿
填写 / 查看 / 修改打样请求书
新增样式
修改样式
删除样式
展示附件
上传本样式附件
新增附件
预览附件
下载附件
删除附件
共享给工厂
修改后重新共享
查看历史版本
```

样式附件默认不展开，只有点击样式上的 `展示附件` 后才显示该样式附件列表与附件操作。

案件级组装方法第一版使用文本输入框和材料上传，不做复杂组装方法 Master。

“共享给工厂”必须先打开工厂选择弹窗，选择工厂类型和具体工厂后才允许确认共享。

---

## 6.4 工厂端校正资料页面

### 页面区域

```text
案件信息
校正依赖书版本
样式列表
附件列表
备注
```

### 操作

```text
预览附件
下载附件
确认已查看
```

---

## 6.5 样品管理页面

### 页面区域

```text
当前打样轮次
工厂样本制作状态
工厂样本交付状态
营业样本收货
样式列表
每个样式的工厂交付数量
每个样式的营业收到数量
公司内部分配部门和数量
营业发给客户的样品数量
客户 OK / 打回结果
上一轮只读履历
下一轮继承说明
备注
```

### 操作

```text
登记营业收货
添加内部分配部门
登记客户送样数量
登记客户 OK
登记客户打回和打回原因
发起下一轮打样
全部OK后进入下版确认
```

样品管理页不作为 `校正依頼` 的独立二级菜单；从 `/proofs` 打样请求列表按当前阶段进入，或从打样详情页内手动切换。

真实 URL 使用 `/proofs/:proofNo/receiving`，因为页面必须关联当前校正依赖和打样轮次。

---

## 6.6 下版确认页面

### 页面目标

样品全部 OK 后，营业登记得意先/客户已经给出下版指示。

### 字段

```text
下版确认状态
下版确认日期
确认来源
确认备注
附件，可选
```

### 操作

```text
登记下版确认
撤销下版确认
进入正式生产资料包
```

---

## 6.7 下版 / 生产联络页面

### 页面方向

下版 / 生产联络页面维持当前 ERP SaaS 风格，不复刻 Excel 或纸面单据。页面由顶部关键生产联络信息区和主体 Tab 工作区组成：

1. 顶部用普通卡片和字段区展示关键生产联络信息。
2. 主体用多个 Tab 输入或展示一类业务内容。
3. 打样请求、打样生产、样品分发、客户确认和原价计算是本页面的前序数据来源。
4. `柄別内訳` 汇总最终生产总数量，并同步回顶部 `图案数 / 数量` 和原价计算。
5. 2026-05-04 起进入正式页面实现，不再停留在文档记录。

### 页面责任

下版 / 生产联络页面是营业填写和最终确认页面。

规则：

1. 所有订单级业务字段由营业填写或最终确认。
2. 系统可以从案件、打样请求、打样生产、样品分发、客户确认、原价计算和客户 Master 自动带出默认值，但营业必须确认后才能共享给工厂。
3. 主管可以审核或按权限代改，但不改变内容 owner。
4. 管理员只维护 Master 数据，不填写订单级下版 / 生产联络内容。
5. 工厂端只查看、下载和确认已查看，不允许填写或修改下版 / 生产联络核心字段。

### 6.7.1 顶部区域

顶部区域包含以下分组。

案件基础信息来自系统：

```text
管理编号
客户名
商品名
```

图案数 / 数量：

```text
新版 / 再版：下拉选择，默认 新版
图案数：来自打样请求的样式数量
数量：最终要生产的总数量
原价计算快捷跳转
```

数量口径：

1. `数量` 来自 `柄別内訳` 所有样式累计生产总量之和。
2. 每个样式累计生产总量 = 自社部门分发数量合计 + 发给客户数量 + 客户确认正式生产数量。
3. 所有样式累计生产总量相加后，回填顶部 `图案数 / 数量` 里的 `数量`。
4. 原价计算也必须使用这个总数量，按均价计算最终报价。

交货日期明细：

```text
普通日期 key-value 字段
交货地址从客户 Master 自动带出，用户仍可修改和手输入
```

担当者：

```text
订单单号No. = 案件 No.
营业自动带出
制造从打样阶段选择的生产工厂 / 工厂生产・发货链路自动带出
填写日期默认今天，可修改
```

日期默认规则：

1. 所有页面上的年月日字段，如果前序流程或用户保存值为空，默认显示今天。
2. 已由前序流程带入或用户保存过的日期不得被默认今天覆盖。
3. 默认今天只是初始填写值，保存后以结构化后端字段为准。

### 6.7.2 Tab 结构

```text
1. 色味 / 印刷指定
2. 備考欄
3. 梱包仕様
4. 支給資材
5. 柄別内訳
6. 种类明细
7. 交货地址
```

### 6.7.3 Tab 1：色味 / 印刷指定

大文本框，用于输入色味和印刷指定。

保存规则：

1. 必须保存到下版 / 生产联络的结构化后端字段。
2. 保存后页面必须使用后端返回值刷新，不能只做前端本地假保存。

### 6.7.4 Tab 2：備考欄

大文本框，用于输入生产联络备注。

保存规则：

1. 必须保存到下版 / 生产联络的结构化后端字段。
2. 保存后页面必须使用后端返回值刷新，不能只做前端本地假保存。

### 6.7.5 Tab 3：梱包仕様

普通 SaaS 表单卡片，不做纸面单据复刻。

字段和规则：

```text
結束数：数值输入，单位 pcs
カートン入り数：数值输入
自动计算：結束数 × カートン入り数 = pcs
納品書：仮納品書 / 指定納品書
指定カートンラベル：有 / 無
包装说明文本框
包装示意图 / 附件区
```

包装说明文本框默认可带：

```text
カートンラベルは短側面2カ所にお願いいたします。
```

包装示意图 / 附件区：

1. 可以显示默认包装示意。
2. 可以上传或替换包装示意图。
3. 上传的包装示意图大概率是 `png` / `jpg` / `jpeg` 图片，必须在页面内直接显示缩略图，并支持点击预览查看。
4. 梱包仕様字段必须保存到下版 / 生产联络的结构化后端字段，保存后用后端返回值刷新页面。

### 6.7.6 Tab 4：支給資材

数据来自 `校正依頼 / 打样请求` 下的 `工厂生产・发货` 页面里的 `支給資材`。如果案件经历多轮打样 / 再校正，本 Tab 必须累计所有轮次的资材消耗。

结构化来源：

```text
production_proof_supplied_materials
```

自动带入：

```text
品类 / 资材对象
打样阶段已消耗数量，按案件所有打样轮次累计
打样轮次数 / 来源轮次
计划期间
打样阶段登记说明 / 详细文本
```

聚合规则：

- `品类 / 资材对象` 相同但 `打样阶段登记说明 / 详细文本` 不同，必须拆成多行。
- 只有 `品类 / 资材对象` 与 `详细文本` 同时相同的多轮记录，才允许累计为一行。
- 正式生产所需数量也必须录在拆分后的具体资材明细行上，不能录在资材对象的合并总行上。

聚合规则：

1. 同名资材跨轮次合并为一行。
2. `打样阶段已消耗数量` 来自该案件所有 proof round 的 `quantity` 合计。
3. `打样轮次数 / 来源轮次` 来自该资材出现过的 proof request 数量。
4. `计划期间` 使用所有轮次中最早 `planned_from_date` 到最晚 `planned_to_date`。
5. `打样阶段登记说明` 可展示所有轮次说明的汇总摘要。

营业输入：

```text
正式生产所需数量
备注
```

总数量计算：

```text
总数量 = 打样已消耗数量 + 营业补录正式生产所需数量
```

保存规则：

1. 正式生产所需数量和备注属于下版 / 生产联络的订单级补录数据。
2. 不允许把 `支給資材` 简化成规格说明文本框保存。
3. 保存后必须重新聚合打样来源数据和本页补录数据，并把后端返回结果刷新到页面。

### 6.7.7 Tab 5：柄別内訳

数据来自打样流程，每个原始样式一行。再版 / 再校正式样通过 `source_sample_item_id` 归入同一条原始式样链。

再版 / 再校正规则：

1. 式样身份来自第一轮原始样式。
2. 再版 / 再校正式样继承原始式样名，不允许改名。
3. 如果历史数据中后续轮次已经被改名，下版 / 生产联络必须仍以原始式样名展示和汇总。
4. 该式样链所有轮次的打样生产、样品分发、客户送样都要累计。
5. 最新 proof round 只包含需要重做的样式时，第一轮已经 OK 的其他样式仍然属于最终下版范围，必须保留在 `柄別内訳`。
6. 每条原始式样链选择一个下版代表行：如果链上有 OK / 通过反馈，选最新 OK 行；否则优先选当前 proof round 中的行。

带入字段：

```text
样式名 / 柄名
该式样链所有轮次打样生产出来的样品数量累计
该式样链打样轮次数
发往自社哪些部门
每个部门几个
发给客户几个
```

结构化来源：

```text
production_proof_sample_items
production_proof_sample_production_results
production_proof_sample_stock_movements
production_proof_sample_feedback_items
```

来源映射：

1. `样式名 / 柄名` 来自该式样链的原始样式 `production_proof_sample_items.item_name`。
2. `打样阶段生产出来的样品数量` 来自该式样链所有 `production_proof_sample_production_results.produced_quantity` 累计。
3. `打样轮次数` 来自该式样链中实际产生打样样品记录的轮次数。
4. `自社部门分发数量合计` 来自该式样链样品分发流水中 `movement_type = INTERNAL_DISTRIBUTION` 的合计数量。
5. `发给客户几个` 来自该式样链样品分发流水中 `movement_type = CUSTOMER_SEND` 的合计数量。
6. `设计资料` 优先使用当前批准轮次样式上带过来的客户/设计文件 ID，没有则使用原始样式文件；点击 `查看设计资料` 必须打开该样式关联的真实附件预览 / 下载，不允许只提示 fileId。
7. 已存在的下版款式行要持续按打样来源回填这些来源字段；营业手输的正式生产数量不被覆盖。

营业输入 / 确认：

```text
每个样式客户确认下来正式要生产几个
```

每个样式累计生产总量：

```text
自社部门分发数量合计 + 发给客户数量 + 客户确认正式生产数量
```

汇总规则：

1. 所有样式累计生产总量相加后，作为最终要生产的总数量。
2. 该总数量回填顶部 `图案数 / 数量` 里的 `数量`。
3. 该总数量回填关键生产联络信息里的 `交货数量`。
4. 该总数量同步给原价计算使用。
5. 原价计算按这个总数量计算均价和最终报价。

每行最右侧提供：

```text
查看设计资料
```

点击后查看该样式从打样 / 制版阶段带过来的设计资料。

### 6.7.8 Tab 6：种类明细

第一版不展示 SKU 表格。

页面结构：

- 文字描述大文本框。
- 可上传多个图片的附件区。
- 已上传图片可在页面内缩略图预览并下载。

保存规则：

- 文字描述结构化保存到正式生产资料包。
- 图片作为 `production_delivery_package` 业务文件保存，文件类型为 `type_detail_image`。

### 6.7.9 Tab 7：交货地址

本 Tab 汇总所有发货过、以及即将发货的地址。

从打样阶段带入：

```text
打样时发给自社部门的发货地址
系统里有地址时自动带出
系统里没有地址时让用户输入
```

正式生产阶段带入：

```text
量产客户指定发货地址
系统里有地址时自动带出
无论是否自动带出，营业都可以修改和输入
```

### 6.7.10 核心数据流

```text
打样请求 / 打样生产 / 样品分发 / 客户确认
  → 汇总到 下版 / 生产联络
  → 柄別内訳 汇总最终生产总数量
  → 同步到顶部数量与 原价计算
```

---

## 6.8 工厂端正式生产资料包页面

### 页面区域

```text
案件基本信息
正式生产工厂
样式数量明细
组装方法
包装规则
交货地址
客户交货注意
生产资料附件
```

### 操作

```text
确认已查看
下载附件
标记生产中
标记已出货
填写出货备注
```

---

## 6.9 入荷 / 直送确认页面

### 字段

```text
案件编号
工厂
出货日期
出货数量
交货对象
是否直送
入荷确认状态
确认人
确认时间
备注
```

### 操作

```text
确认入荷
确认直送
登记异常
```

---

## 6.10 发注书内容最终确认页面

### 页面目标

人工确认得意先发注书内容与系统正式生产/出货数据一致。

### 字段

```text
发注书文件
确认状态
确认人
确认时间
确认备注
```

### 操作

```text
上传发注书
确认内容一致
标记存在差异
```

---

## 6.11 最终报价页面

### 页面目标

使用正式确认后的数据生成最终报价书。

### 规则

1. 复用概算报价书结构。
2. 数据来源改为正式生产资料包、正式数量、发注书确认结果。
3. 支持最终编辑。
4. 支持导出 PDF/Excel。

---

## 6.12 売上数据导出页面

### 规则

1. 新系统导出的文件必须符合旧系统取込模板。
2. 对旧系统来说是“导入模板”。
3. 对新系统来说是“导出模板”。
4. 如果格式不符合旧系统要求，后续取込会失败。

---

## 7. 数据模型建议

> 具体表名可结合现有项目命名调整。

## 7.1 quote_versions

```sql
quote_versions
- id
- case_id
- version_no
- quote_type              -- estimate / final
- status                  -- draft / sent / selected / obsolete
- total_quantity
- file_id
- created_by
- created_at
- updated_at
```

## 7.2 quote_version_quantities

```sql
quote_version_quantities
- id
- quote_version_id
- quantity
- unit_price
- total_price
- is_selected
- created_at
- updated_at
```

## 7.3 correction_requests

```sql
correction_requests
- id
- case_id
- factory_id
- production_path_id
- status
- current_version_no
- created_by
- created_at
- updated_at
```

## 7.4 correction_request_versions

```sql
correction_request_versions
- id
- correction_request_id
- version_no
- status                -- draft / shared / superseded
- shared_at
- shared_by
- note
- created_at
- updated_at
```

## 7.5 correction_request_files

```sql
correction_request_files
- id
- correction_request_version_id
- style_id
- file_type             -- design / plate / customer_sample / other
- file_id
- file_name
- uploaded_by
- created_at
```

## 7.6 case_styles

```sql
case_styles
- id
- case_id
- style_code            -- A / B / C ...
- style_name
- design_file_id
- plate_file_id
- color_note
- note
- created_at
- updated_at
```

## 7.7 sample_style_results

```sql
sample_style_results
- id
- case_id
- style_id
- status                -- pending / ok / remake_required / rejected
- sent_department
- sent_to
- customer_result
- result_note
- created_at
- updated_at
```

## 7.8 downplate_confirmations

```sql
downplate_confirmations
- id
- case_id
- status                -- not_ready / confirmed / cancelled
- confirmed_at
- confirmed_by
- source
- note
- attachment_file_id
- created_at
- updated_at
```

## 7.9 production_delivery_packages

```sql
production_delivery_packages
- id
- case_id
- package_no
- status
- factory_id
- production_path_id
- delivery_due_date
- note
- created_by
- created_at
- updated_at
```

## 7.10 production_package_style_quantities

```sql
production_package_style_quantities
- id
- package_id
- style_id
- customer_delivery_qty
- sample_qty
- internal_keep_qty
- mass_production_qty
- total_required_qty
- material_required_qty
- note
- created_at
- updated_at
```

## 7.11 production_package_materials

```sql
production_package_materials
- id
- package_id
- required_flag
- planned_date
- supplier_name
- quantity
- detail
- note
- created_at
- updated_at
```

## 7.12 production_package_assembly_methods

```sql
production_package_assembly_methods
- id
- package_id
- description
- image_file_id
- created_at
- updated_at
```

## 7.13 customer_delivery_requirements

```sql
customer_delivery_requirements
- id
- customer_id
- requirement_type       -- delivery_route / packing / label / time_window / other
- title
- description
- image_file_id
- effective_from
- effective_to
- created_at
- updated_at
```

## 7.14 production_package_delivery_addresses

```sql
production_package_delivery_addresses
- id
- package_id
- delivery_target_type   -- headquarters / tokuisaki / customer / other
- delivery_target_name
- address
- contact_name
- contact_phone
- time_window
- direct_ship_flag
- note
- created_at
- updated_at
```

## 7.15 style_labels

```sql
style_labels
- id
- package_id
- style_id
- label_type
- preview_file_id
- export_file_id
- print_width_mm
- print_height_mm
- created_at
- updated_at
```

## 7.16 production_shipments

```sql
production_shipments
- id
- package_id
- factory_id
- shipped_at
- shipped_quantity
- delivery_target_type
- direct_ship_flag
- status                -- shipped / received / exception
- note
- created_at
- updated_at
```

## 7.17 purchase_order_confirmations

```sql
purchase_order_confirmations
- id
- case_id
- file_id
- status                -- pending / confirmed / mismatch
- confirmed_by
- confirmed_at
- note
- created_at
- updated_at
```

---

## 8. API 建议

> 具体路径可结合现有 Controller 命名调整。

## 8.1 报价履历

```http
GET /api/cases/{caseId}/quote-versions
POST /api/cases/{caseId}/quote-versions/{versionId}/select
GET /api/quote-versions/{versionId}
```

## 8.2 校正依赖书

```http
GET /api/cases/{caseId}/correction-request
POST /api/cases/{caseId}/correction-request
POST /api/correction-requests/{requestId}/versions
POST /api/correction-requests/{requestId}/share-to-factory
GET /api/correction-requests/{requestId}/versions
GET /api/factory/correction-requests/{requestId}
```

`share-to-factory` 请求必须包含工厂类型、工厂 ID、样本/正式生产是否同一工厂；如不同，必须包含风险确认原因。

`correction-request` 数据必须包含样式级原始需求、样式 PNG、样式级附件材料、样品计划数量和案件级组装方法。

## 8.3 附件下载

```http
GET /api/files/{fileId}/preview
GET /api/files/{fileId}/download
```

## 8.4 样品管理

```http
GET /api/cases/{caseId}/sample-results
POST /api/cases/{caseId}/sample-results
POST /api/cases/{caseId}/sample-results/{styleId}/mark-ok
POST /api/cases/{caseId}/sample-results/{styleId}/remake
```

## 8.5 下版确认

```http
GET /api/cases/{caseId}/downplate-confirmation
POST /api/cases/{caseId}/downplate-confirmation
POST /api/cases/{caseId}/downplate-confirmation/cancel
```

## 8.6 正式生产资料包

```http
GET /api/cases/{caseId}/production-delivery-package
POST /api/cases/{caseId}/production-delivery-package
PUT /api/production-delivery-packages/{packageId}
POST /api/production-delivery-packages/{packageId}/share-to-factory
GET /api/factory/production-delivery-packages/{packageId}
```

## 8.7 样式数量

```http
GET /api/production-delivery-packages/{packageId}/style-quantities
PUT /api/production-delivery-packages/{packageId}/style-quantities
```

## 8.8 客户交货注意

```http
GET /api/customers/{customerId}/delivery-requirements
POST /api/customers/{customerId}/delivery-requirements
PUT /api/customer-delivery-requirements/{requirementId}
DELETE /api/customer-delivery-requirements/{requirementId}
```

## 8.9 标签/贴纸

```http
GET /api/production-delivery-packages/{packageId}/style-labels
POST /api/production-delivery-packages/{packageId}/style-labels/generate
GET /api/style-labels/{labelId}/export
```

## 8.10 工厂生产与出货

```http
POST /api/factory/production-delivery-packages/{packageId}/confirm
POST /api/factory/production-delivery-packages/{packageId}/start-production
POST /api/factory/production-delivery-packages/{packageId}/ship
```

## 8.11 入荷 / 直送确认

```http
GET /api/production-delivery-packages/{packageId}/shipments
POST /api/shipments/{shipmentId}/receive
POST /api/shipments/{shipmentId}/confirm-direct-ship
POST /api/shipments/{shipmentId}/exception
```

## 8.12 发注书内容最终确认

```http
GET /api/cases/{caseId}/purchase-order-confirmation
POST /api/cases/{caseId}/purchase-order-confirmation
POST /api/cases/{caseId}/purchase-order-confirmation/confirm
POST /api/cases/{caseId}/purchase-order-confirmation/mismatch
```

## 8.13 最终报价

```http
GET /api/cases/{caseId}/final-estimate
POST /api/cases/{caseId}/final-estimate/generate
PUT /api/final-estimates/{finalEstimateId}
GET /api/final-estimates/{finalEstimateId}/export
```

## 8.14 売上数据导出

```http
POST /api/cases/{caseId}/sales-export/generate
GET /api/sales-exports/{exportId}/download
```

---

## 9. 状态流

## 9.1 案件主流程状态

```text
created
estimate_in_progress
estimate_sent
correction_in_progress
sample_in_progress
sample_all_ok
downplate_confirmed
production_package_in_progress
shared_to_factory
in_production
shipped
received
purchase_order_confirmed
final_estimate_generated
sales_exported
closed
```

## 9.2 状态推进规则

1. 没有报价版本时，不能进入校正。
2. 没有生产路径时，不能共享校正依赖书给工厂。
3. 没有样式、样式样品计划数量缺失、未选择工厂类型或具体工厂时，不能共享校正依赖书给工厂。
4. 样本生产工厂与正式生产工厂不一致时，必须先完成风险确认。
5. 样品未全部 OK 时，不能下版确认。
6. 未下版确认时，不能创建正式生产资料包。
7. 正式生产资料包未填完整时，不能共享给工厂。
8. 工厂未确认资料时，不能标记生产中。
9. 工厂未出货时，不能入荷/直送确认。
10. 未完成入荷/直送确认时，不能发注书内容最终确认。
11. 未完成发注书内容最终确认时，不能生成最终报价。
12. 未生成最终报价时，不能生成売上数据导出。

---

## 10. 权限规则

### 营业可操作

```text
报价版本
校正依赖书
样品结果
下版确认
正式生产资料包
入荷/直送确认
发注书确认
最终报价
売上导出
```

### 工厂可操作

```text
查看共享资料
下载共享附件
确认已查看
标记生产中
标记已出货
填写出货备注
```

### 工厂不可操作

```text
修改报价
修改校正依赖书
修改正式生产资料包核心字段
修改客户 Master
修改最终报价
修改売上导出
```

---

## 11. 验收标准

## 11.1 报价履历

* 创建多轮报价后，所有报价版本均可查看。
* 选择真实数量后，历史候选数量不被删除。
* 历史报价单文件仍可下载。
* 页面能区分当前选中报价和历史报价。

## 11.2 校正依赖书

* 校正依赖书可以保存草稿。
* 校正依赖书可以新增、修改、删除样式。
* 每个样式可以维护得意先原始需求、样式 PNG/图片、样式级附件材料和样品计划数量。
* 每个样式默认不展示附件列表，点击 `展示附件` 后才展示该样式附件列表。
* 展开后的样式附件区包含上传本样式附件、新增、预览、下载、删除附件操作。
* 案件级组装方法可以在校正依赖书页面以文本输入框和材料上传方式维护。
* 整案附件模块不展示；打样请求书作为结构化 key/value 表单填写。
* 营业可通过按钮进入填写打样请求书，制版可进入查看或修改。
* 可以共享给工厂。
* 共享给工厂前必须先选择工厂类型和具体工厂。
* 共享后可以修改。
* 修改后重新共享会生成新版本。
* 工厂端看到最新共享版本。
* 历史版本可以查看。

## 11.3 工厂附件下载

* 工厂端可以预览附件。
* 工厂端可以下载附件。
* 所有共享给工厂的文件均具备下载入口。

## 11.4 生产路径前置

* 校正/打样阶段可以选择生产路径。
* 未选择生产路径时，不能共享给工厂。
* 未选择工厂类型或具体工厂时，不能共享给工厂。
* 点击共享给工厂时先弹出工厂选择弹窗，而不是直接进入工厂步骤。
* 样品工厂与量产工厂不一致时，系统提示风险。

## 11.5 样品与下版

* 每个样式都能登记样品结果。
* 任一样式不是 OK 时，不能下版确认。
* 全部样式 OK 后，可以登记下版确认。
* 下版确认后，才能创建正式生产资料包。

## 11.6 正式生产资料包

* 正式生产资料包包含基本信息、样式信息、数量明细、资材、组装方法、包装规则、交货地址、客户交货注意、标签、文件。
* 每个样式可以维护不同数量。
* 总数量不是唯一数量口径。
* 交货地址由营业录入文字并上传得意先材料。
* 交货地址 Tab 包含 `交货明细` 子 Tab。
* 交货明细展示样本和正式下单货分别发给自社哪个部门、发往哪个地址、数量和用途。
* 客户交货注意按注意点展示，每个注意点包含文字说明和材料附件。
* 客户交货注意可以从客户 Master 自动带出。
* 订单级可以追加备注。

## 11.7 CT 标签 / 贴纸

* 每个样式可以生成标签。
* 标签可以预览。
* 标签可以导出。
* 导出尺寸符合模板打印尺寸。

## 11.8 工厂生产与出货

* 工厂可以确认已查看资料。
* 工厂可以标记生产中。
* 工厂可以标记已出货。
* 营业可以确认入荷或直送。

## 11.9 发注书与最终报价

* 发注书可以上传。
* 可以人工确认发注书内容一致。
* 未确认发注书前不能生成最终报价。
* 最终报价可以生成 PDF/Excel。

## 11.10 売上数据导出

* 可以按旧系统取込模板生成导出文件。
* 导出文件可以下载。
* 导出记录可追溯。

---

## 12. 推荐执行顺序

### Phase 1：先修业务主干

1. 修复报价履历不可删除。
2. 调整流程状态和菜单顺序。
3. 增加下版确认。
4. 生产路径前置。
5. 工厂端附件下载。

### Phase 2：重构正式生产资料包

1. 增加样式级数量明细。
2. 增加资材/耗材/外协部件。
3. 增加组装方法。
4. 增加包装规则。
5. 增加交货地址。
6. 增加客户交货注意自动带出。

### Phase 3：补文档生成与出货闭环

1. 生成 CT 标签/贴纸。
2. 生成试样书/规格书相关文件。
3. 工厂生产状态。
4. 工厂出货。
5. 入荷/直送确认。
6. 发注书内容最终确认。
7. 最终报价生成。
8. 売上数据导出。

---

## 13. Codex 执行要求

1. 开始前先阅读现有 specs、plans、docs、AGENTS.md。
2. 不要删除已有业务数据结构，必须通过迁移兼容旧数据。
3. 所有新增状态必须有后端校验，不只做前端禁用按钮。
4. 所有关键状态变化必须记录操作人和操作时间。
5. 所有文件下载必须走已有文件服务或统一文件 API，不要散落实现。
6. 若现有表结构已有类似字段，优先复用，不要重复造概念。
7. 若当前实现与本 spec 冲突，以本 spec 为准。
8. 每完成一个 Phase，需要更新对应 plan.md 的状态和验证记录。
9. 每个 Phase 至少补充后端 API 测试。
10. 前端至少覆盖关键按钮状态、主流程页面 smoke、异常状态提示。

---

## 14. 最终交付物

本轮完成后，仓库中应至少包含：

```text
docs/compass/0504meeting-spec/spec.md
docs/compass/0504meeting-spec/plan.md
docs/compass/0504meeting-spec/frontend-final-ux-definition.md
```

代码层面应包含：

```text
数据库迁移
后端 Controller / DTO / 状态校验
前端菜单、子菜单、列表页、详情页和状态流调整
真实 API client 类型与方法
工厂端资料查看与下载
正式生产资料包结构化页面
测试用例
```

---

## 15. 一句话原则

本轮不是补几个按钮，而是要把系统改成：

```text
报价可追溯
校正可版本化
样品可闭环
下版可确认
试样书可结构化
生产资料可共享
工厂资料可下载
入荷/直送可确认
发注书可人工确认
最终报价和売上导出可追溯
```
