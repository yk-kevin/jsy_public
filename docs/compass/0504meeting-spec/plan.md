# Plan: 0504 正式生产链路页面蓝图优先计划

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | IN_PROGRESS |
| Spec Link | ./spec.md |
| Target File | docs/compass/0504meeting-spec/plan.md |
| Start Trigger | 2026-05-04 用户要求先读取 `docs/compass/0504meeting-spec/spec.md`，再为该 spec 制定同目录 `plan.md`。 |
| End Condition | 页面蓝图、前端蓝图原型、人工确认、后端/API/DB/状态机、真实前端集成和 E2E 验证按阶段完成；用户人工验收通过；Verification Log 记录真实完成项和未完成项。 |
| Last Updated | 2026-05-05 |
| Current Phase | 财务菜单与订单书发行页面初版 |

## Summary

本轮目标从“直接全栈实现正式生产链路”调整为“先把最终页面产物定义清楚，再用前端蓝图原型做业务确认和老板 demo，人工确认后才进入后端/API/DB/状态机实现”。

2026-05-04 用户已确认人工 review 完成，后续不再停留在 review 阶段。但 2026-05-04 用户明确反馈本版 spec/plan 执行结果很差，因此本 plan 不再标记为 DONE。当前进入 Recovery Audit：先诚实区分已实现、部分实现、未实现和误标完成的内容，再继续补齐真实业务闭环。

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 处理状态 |
| --- | --- | --- | --- |
| 2026-05-04 | 用户指出 `docs/compass/0504meeting-spec` 下已有 spec，要求读取后制定同目录 `plan.md`。 | 本 plan | 已完成计划落地。 |
| 2026-05-04 | 用户要求根据本 plan 生成前端最终页面产物定义 Markdown，用于后续让 GPT 渲染 UX。 | `frontend-final-ux-definition.md` | 已生成 UX 产物定义。 |
| 2026-05-04 | 用户要求把计划调整为 AI-native / Codex 推荐的分阶段方式：先页面产物定义，再前端蓝图原型，再人工确认，再进入后端/API/状态机实现。 | 本 plan | 已调整执行策略、Phase 1A/1B、人工门禁、禁止事项、验证和 Backlog。 |
| 2026-05-04 | 人工 review 反馈：校正依赖书页面需要样式列表新增/修改/删除；每个样式维护得意先原始需求、样式 PNG、样式级制版材料、样品计划数量；案件级组装方法也要在本页体现；推送给工厂前必须弹窗选择工厂类型和工厂，样本生产与正式生产原则上同一工厂。 | `Expected Page Outcomes` 的校正依赖书页面、Phase 1B prototype correction 页、Phase 2 API 需求、Verification Log | 已完成 Phase 1B refinement；仍不触碰真实业务页面、后端、迁移或数据库。 |
| 2026-05-04 | 人工 review 反馈：样式附件默认不展开，每个样式只放“展示附件”按钮，展开后集中放上传本样式附件、新增、预览、下载、删除；案件级组装方法改为文本输入框加上传材料；去掉整案附件模块；打样请求书作为营业填写的 key/value 文本材料，通过按钮进入填写，制版可进入查看或修改。 | `Expected Page Outcomes` 的校正依赖书页面、Phase 1B prototype correction 页、Phase 2 API 需求、Verification Log | 已完成 Phase 1B refinement；仍不触碰真实业务页面、后端、迁移或数据库。 |
| 2026-05-04 | 人工 review 反馈：样品结果管理页必须关联当前打样轮次；营业填写前要有工厂样本制作和样本交付流程；营业收到工厂样本后，按样式填写工厂交付/收货数量、公司内部分配部门和数量、客户送样数量、客户 OK/打回；部门来自管理员维护的部门主数据下拉；打回样式进入下一轮，上一轮只读，已 OK 样式带到下一轮只读不可改。 | `Expected Page Outcomes` 的样品管理页、Phase 1B prototype samples 页、Phase 2 API 需求、Verification Log | 进入本次 Phase 1B refinement；仍不触碰真实业务页面、后端、迁移或数据库。 |
| 2026-05-04 | 人工 review 反馈：正式生产资料包页面内容是否明确全部由营业填写。 | `Expected Page Outcomes` 的正式生产资料包页面、spec 角色/页面规则、Verification Log | 已明确：正式生产资料包所有业务字段和 Tab 内容由营业填写/确认；主管审核，管理员维护主数据，工厂只读确认。 |
| 2026-05-04 | 人工 review 反馈：正式生产资料包的交货地址由营业录入文字并上传得意先给的材料；交货地址 Tab 下需要子 Tab `交货明细`；交货明细最上方要有纵览 key；展示样本和正式下单的货分别发给自社哪个部门、发往哪个地址、数量和用途。 | `Expected Page Outcomes` 的正式生产资料包页面、Phase 1B prototype production-package 页、Phase 2 API 需求、Verification Log | 进入本次 Phase 1B refinement；仍不触碰真实业务页面、后端、迁移或数据库。 |
| 2026-05-04 | 人工 review 反馈：正式生产资料包的 `客户交货注意` Tab 要按“每个注意点是什么”来展示，每个注意点包含文字说明和可上传材料。 | `Expected Page Outcomes` 的正式生产资料包页面、Phase 1B prototype production-package 页、Phase 2 API 需求、Verification Log | 进入本次 Phase 1B refinement；仍不触碰真实业务页面、后端、迁移或数据库。 |
| 2026-05-04 | 用户确认人工 review 已完成，要求不再停留在 review 阶段，继续把 plan 后续阶段全部执行完。 | Plan Lifecycle、Phase Plan、Verification Log | 已解除 Human Review Gate；进入真实实现执行。 |
| 2026-05-04 | 用户反馈没有看到菜单、子菜单和页面上的真实改动，要求不要停在半成品。 | `Current Scope In`、`Formal Menu / Route Completion`、Verification Log | 已将正式菜单/子菜单/列表页/详情跳转纳入本轮必须完成范围。 |
| 2026-05-04 | 用户再次强调：`plan` 和 `spec` 必须彻底完成，前后端全部跑完。 | `spec.md` Owner Prompt Log、Plan Lifecycle、Verification Log、Done Definition | 已同步更新 spec/plan，继续执行真实菜单、真实 API、真实前端集成和全量验证。 |
| 2026-05-04 | 用户拒收当前执行结果，指出这一版 spec 和 plan 的执行结果实在太差。 | Recovery Audit、Plan Lifecycle、Verification Log | 已撤销 DONE 判断，进入恢复审计；不得再把局部入口、prototype 或测试通过误写成完整业务完成。 |
| 2026-05-04 | 用户要求创建案件页面去掉“客户原始资料”和“备注”，因为这些入口和后续流程没有明确关联。 | 案件作成页面规则、Phase 3 前端真实页面、Verification Log | 本次按小范围页面清理处理：移除创建页上传和通用备注 UI，不再在创建案件时上传 `customer_original` 或把备注写入 quote instruction。 |
| 2026-05-04 | 用户要求删除マスタ管理中的“客户交货注意 Master”子菜单和独立页面，认为意义不明。 | Formal Menu / Route Completion、Recovery Audit、Verification Log | 本次删除正式独立菜单、路由和页面文件；客户交货注意保留在顧客マスタ行内 Drawer，供正式生产资料包继续使用。 |
| 2026-05-04 | 用户要求创建案件页面删除“初始数量”，一开始只保留候选数量。 | 案件作成页面规则、Phase 3 前端真实页面、Verification Log | 本次按创建页小范围业务调整处理：移除 `初期数量` 表单项和兜底逻辑；数量候补改为必填，案件预估数量由第一个候选数量派生。 |
| 2026-05-04 | 用户指出“下版/生产/采购”菜单不应拆成多个动作菜单，应该只有一个 list，点击进入详情后再操作。 | Formal Menu / Route Completion、Phase 3 前端真实页面、Verification Log | 本次按正式菜单结构修正处理：左侧 `下版・生産・仕入` 只保留 `/production/instructions` 一个列表入口；下版确认、生産、出荷、入荷、発注書内容最終確認均作为详情内操作，不再作为菜单或独立列表路由。 |
| 2026-05-04 | 用户指出“报价履历”不应放在已出报价案件/見積案件菜单下，应先进入案件详情，再查看某个案件具体某一轮历史报价。 | Formal Menu / Route Completion、Phase 3 前端真实页面、Verification Log | 本次按正式菜单结构修正处理：删除左侧 `报价履历` 二级菜单、删除 `/estimates/quote-history` 全局列表路由和销售权限白名单；保留案件内报价版本详情入口。 |
| 2026-05-04 | 用户明确下版/生产联络整体方向：暂时不改代码，只记录需求；页面维持当前 SaaS 风格，不做 Excel/纸面复刻；顶部为关键生产联络信息，主体为 7 个 Tab；打样请求、打样生产、样品分发、客户确认、原价计算的数据汇总到本页；`柄別内訳` 汇总最终生产总数量并同步顶部数量和原价计算。 | `Expected Page Outcomes` 的下版/生产联络页面、Spec 6.7、Verification Log | 本次只更新 spec/plan，记录为后续实现切片；不修改 `apps/**`、`services/**`、`migrations/**` 或 API。 |
| 2026-05-04 | 用户澄清“我的意思是开始执行 下版/生产联络整体方向的修改”。 | `Expected Page Outcomes` 的下版/生产联络页面、Phase 3 前端真实页面、Verification Log | 进入真实页面实现；优先改 `apps/tcp-erp-admin` 的正式下版/生产联络详情页，复用现有真实数据和 loading/empty/error 状态，不新增后端字段时不伪造业务数据。 |
| 2026-05-04 | 用户指出 `支給資材` 应该从打样请求里的 `工厂生产・发货` 页面带过来；色味/印刷指定、备注栏、梱包规格保存像假保存。 | Phase 2/3 后端聚合、前端真实回读、Verification Log | 修正后端业务连接：`ProductionDeliveryPackage` 聚合 `production_proof_supplied_materials`；前端 `支給資材` 展示来源行并登记正式生产所需数量；保存后以 API 返回值刷新 UI。 |
| 2026-05-04 | 用户指出关键生产联络信息里的制造应从打样工厂信息获得；交货地址应从客户信息带出；所有年月日默认今天；希望该模块和其他模块打通。 | Spec 6.7 顶部区域、Phase 2/3 后端初始化、前端默认值、Verification Log | 本轮继续打通：后端从 `production_proof_handoffs` 与 `platform_factories` 初始化制造/工厂；从 `core_cases.customer_id` 与 `platform_customers` 初始化交货地址；前端所有空日期字段默认今天。 |
| 2026-05-04 | 用户指出再版式样不允许改名；下版 / 生产联络需要按同一个原始式样累计所有打样轮次的样品数和消耗。 | Spec 6.7 `柄別内訳`、Phase 2 后端聚合、Phase 3 前端显示、Verification Log | 本轮新增式样链聚合：打样保存锁定再版式样名；下版款式按 `source_sample_item_id` 原始链汇总打样轮次数、打样生产数、内部分发和客户送样。 |
| 2026-05-04 | 用户指出 `支給資材` 也要把打样请求那边已经消耗的所有轮次、所有 `支給資材` 相加。 | Spec 6.7 `支給資材`、Phase 2 后端聚合、Phase 3 前端显示、Verification Log | 本轮修正 `支給資材` 聚合：按案件全部 proof round 汇总，同名资材合并为一行，正式生产所需数量只补录一次。 |
| 2026-05-04 | 用户指出 `款式明细` 只带 A 样式，漏掉第一轮已 OK 的其他 4 个样式。 | Spec 6.7 `柄別内訳`、Phase 2 后端初始化、Verification Log | 本轮修正款式初始化：按 case 全部原始式样链生成下版行；重做链取最新 OK 行，未重做但已 OK 的第一轮样式也进入下版。 |
| 2026-05-04 | 用户指出 `支給資材` 的详细文本也是区别实际耗材的重要变量，不能只按对象合并；`印西工厂` 下不同详细被合成一行是 bug。 | Spec 6.7 `支給資材`、Phase 2 后端聚合、Phase 3 前端显示、Verification Log | 本轮修正聚合 key：按 `品类 / 资材对象 + 详细文本` 汇总；页面显示详细文本列。 |
| 2026-05-04 | 用户指出 `款式明细` 的 `查看设计资料` 不能查看真实设计资料；输入客户确认正式生产数量后，关键生产联络信息里的交货数量没有同步更新。 | Spec 6.7 `柄別内訳`、Phase 3 前端真实页面、Verification Log | 本轮修正前端：设计资料按钮打开该样式 proof-sample-item 附件预览；顶部交货数量实时使用款式累计总量。 |
| 2026-05-04 | 用户要求 `种类明细` 做成一个文字描述 + 可上传多个图片。 | Spec 6.7 `种类明细`、Phase 2/3 后端字段与前端页面、Verification Log | 本轮新增 `typeDetailText` 真实保存字段；图片使用 `type_detail_image` 业务文件，可多图上传、预览和下载。 |
| 2026-05-04 | 用户指出截图里的 `工厂推进 / 输出` 全部没用了，前后端都可以删掉。 | Spec 6.7 下版 / 生产联络页面、Phase 2/3 删除无效能力、Verification Log | 本轮删除该区块和对应后端文档生成/生产状态推进/资料包完整性字段，不再在下版 / 生产联络承载这些操作。 |
| 2026-05-04 | 用户要求去掉页面中残留的黄色完整性 tips。 | Verification Log | 确认正式页面源码已无该 Alert；重启 5173 前端并重新 build，避免旧运行态或旧 dist bundle 继续显示。 |
| 2026-05-04 | 用户要求删除 `支給資材` Tab 顶部蓝色来源说明 tips。 | Phase 3 前端真实页面、Verification Log | 删除该 Tab 顶部信息提示；保留支給資材表格、来源聚合、正式生产所需数量输入和保存逻辑。 |
| 2026-05-04 | 用户要求删除 `款式明细` Tab 顶部蓝色累计生产总量说明 tips。 | Phase 3 前端真实页面、Verification Log | 删除该 Tab 顶部信息提示；保留款式表格、累计总量计算、顶部数量联动和原价计算数量口径。 |
| 2026-05-05 | 用户指出下版/生产联络状态脏且与案件状态不一致；本页只需要下版/生产联络、生产中、生産完了、最终报价、入账这几个业务状态；原价计算、工厂生产、交货准备按钮可以进入查看，后续阶段不可编辑但不能入口置灰。 | Phase 3 前端真实页面、Phase 2 状态推进、Verification Log | 本次修正：顶部状态从案件状态归一化显示；交货准备全部交货单确认后推进案件/资料包到 `PRODUCTION_COMPLETED`；导航按钮脱离禁用 Form 上下文，查看入口保持可点。 |
| 2026-05-05 | 用户指出给客户的报价书中“客户线下付款确认，发行订单书”不应进入采购入荷页；截图旧页要删掉；应进入财务一级菜单下的新页面，先自行渲染一版。 | Formal Menu / Route Completion、Phase 3 前端真实页面、Verification Log | 本次新增一级菜单 `财务` 和财务订单书发行详情/列表入口；报价书按钮改跳 `/finance/:caseNo/order-issue`；删除正式 `/purchases/:caseNo/receiving` 路由和旧页面。 |
| 2026-05-05 | 用户指出给客户的报价书页说明型 tips 显得像 demo，要求删除截图中的蓝色 tip。 | Phase 3 前端真实页面、Verification Log | 删除报价书页“最终报价确认 / 订单书发行”卡片内的说明型 info Alert，并同步清理同页客户反馈登记里的说明型 info Alert；真实错误/未生成状态提示保留。 |

## Documents Read

| 类型 | 文件 |
| --- | --- |
| Iteration Spec | `docs/compass/0504meeting-spec/spec.md` |
| Page Definition | `docs/compass/0504meeting-spec/frontend-final-ux-definition.md` |
| Requirements | `docs/requirements/module-scope.md`, `docs/requirements/cost-grid-template-gap-list.md` |
| Architecture | `docs/architecture/system-overview.md`, `docs/architecture/frontend-menus.md`, `docs/architecture/current-frontend.json` |
| Flows | `docs/flows/main-business-flow.md`, `docs/flows/state-machine.md`, `docs/flows/quote-to-proof-spec.md`, `docs/flows/flow0426-update.md`, `docs/flows/flow0426up.png` |
| API | `docs/api/contracts.md` |
| DB | `docs/db/core-entities.md` |
| Existing Compass References | `docs/compass/formal-production-current-state/plan.md`, `docs/compass/formal-production-missing-guidance/plan.md`, `docs/compass/proof-sample-receiving-distribution/plan.md`, `docs/compass/templates/plan.md` |

## Execution Strategy

本计划按以下阶段推进：

```text
Spec
→ Long Plan
→ Page Blueprint
→ Frontend Blueprint Prototype
→ Human Review Gate
→ Backend/API/DB/State Machine
→ Frontend Real API Integration
→ E2E Verification
```

阶段定义：

| 阶段 | 目标 | 是否写代码 | 是否碰后端/DB |
| --- | --- | --- | --- |
| Spec | 明确业务事实、边界、页面、对象和验收标准。 | 否 | 否 |
| Long Plan | 明确长期阶段、门禁、验证和 Backlog。 | 否 | 否 |
| Page Blueprint | 定义每个页面最终产物，写清字段、按钮、状态、禁用原因、跳转。 | 否，只补文档 | 否 |
| Frontend Blueprint Prototype | 做前端原型，用于业务确认和老板 demo。 | 是，仅前端原型 | 否 |
| Human Review Gate | 用户确认页面顺序、菜单、字段、按钮、禁用原因、demo 适配和真实实现范围。 | 否 | 否 |
| Backend/API/DB/State Machine | 人工确认后再实现真实后端、迁移、状态机和 API。 | 是 | 是 |
| Frontend Real API Integration | 前端从 mockApi 切到真实 API，移除 prototype-only 操作。 | 是 | 否，除非后端阶段已批准 |
| E2E Verification | 使用真实服务、5173 和回归脚本验收完整闭环。 | 测试/修复 | 按已确认范围 |

当前阶段：

- 2026-05-04 用户已确认人工 review 完成。
- 当前进入 `Backend/API/DB/State Machine`、`Frontend Real API Integration` 和 `E2E Verification` 的执行阶段。
- 后续实现以现有真实页面、真实 API 和现有领域模块为基础，不再停留在 prototype-only。

## Scope

### Current Scope In

- 将 Phase 1B 已确认的页面蓝图落入真实后端/API/DB 和真实前端页面。
- 将 14 个页面在正式 ERP 菜单、子菜单、列表页、详情页跳转中可见化，不允许只保留 prototype 或隐藏 URL。
- 对每个正式入口明确归属菜单、URL、目标详情页和角色权限。
- 优先复用现有 `production_delivery_packages`、校正、样品、报价、入荷、売上导出等真实模块。
- 补齐缺失字段、迁移、API、状态校验、前端真实 API 集成和 E2E 验证。
- 更新 Verification Log 记录真实实现、命令和浏览器验收。

### Current Scope Out

- 不替换已存在的正式业务页面为 prototype 页面。
- 不把 prototype mock 数据接入正式业务页面。
- 不删除旧字段、旧路由、旧页面、旧模板。
- 不绕过状态机直接改最终状态。
- 不做本轮未被 spec/plan 覆盖的客户门户或独立工厂门户。

## Formal Menu / Route Completion

人工 review 完成后，本轮必须把页面从 prototype review 状态推进到正式 ERP 可访问状态。以下为本轮正式菜单、路由和详情跳转验收表：

| 一级菜单 | 子菜单 | 正式 URL | 页面目标 | 详情/操作页面 |
| --- | --- | --- | --- | --- |
| 見積案件 | 見積案件一覧 | `/estimates` | 案件列表与案件入口 | `/estimates/:caseNo/edit` |
| 見積案件 | 案件作成 | `/estimates/new` | 创建案件；不显示初期数量、客户原始资料上传和通用备注，只录入数量候补 | 创建后进入案件编辑/报价 |
| 校正依頼 | 校正依頼一覧 | `/proofs` | 校正依頼总列表，按当前阶段进入对应详情页 | `/proofs/:proofNo`、`/proofs/:proofNo/factory`、`/proofs/:proofNo/receiving` |
| 最終見積 | 最終見積・受注 | `/final-estimates` | 最终报价与受注入口 | `/final-estimates/:caseNo` |
| 下版・生産・仕入 | 下版・生産・仕入一覧 | `/production/instructions` | 下版后流程统一案件列表；不拆动作菜单 | `/production/:caseNo/instruction` |
| 财务 | 付款确认・订单书发行 | `/finance/order-issues` | 最终报价后客户线下付款确认、订单书发行、入账前财务处理入口 | `/finance/:caseNo/order-issue` |
| 受注・売上 | 顧客発注書受領 | `/sales/customer-orders` | 客户发注书受领入口 | `/sales/:caseNo/customer-order` |
| 受注・売上 | 売上データ取込 | `/sales/imports` | 売上数据导出/取込入口 | `/sales/:caseNo/import` |
| マスタ管理 | 顧客マスタ | `/masters/customers` | 顧客 Master | 行内 `交货注意` Drawer |
| マスタ管理 | 下拉主数据 | `/masters/dropdown-options` | 部门等下拉主数据维护 | `sample.department` |

完成要求：

- 左侧菜单必须显示上述子菜单；`下版・生産・仕入` 只能显示一个列表子菜单，不能把下版确认、生産、出荷、入荷、発注書内容最終確認拆成左侧菜单。
- `报价履历` 不能作为左侧菜单或全局列表入口；报价履历必须从某个案件详情/概算报价页进入，再打开具体报价轮次详情。
- 点击子菜单必须进入正式列表页或保留的 Master 页面；客户交货注意不再作为独立子菜单出现。
- 列表页点击行必须进入对应真实详情页，不进入 prototype 页面。
- 动态详情页必须让左侧菜单选中对应业务子菜单。
- 角色权限必须允许对应角色看到自己该操作的入口，例如营业看到报价/校正/样品/正式生产/发注/売上，财务/管理员/营业主管看到财务订单书发行，工厂看到工厂校正资料、工厂正式资料包和工厂生产/出货。

## Phase Plan

| Phase | Status | 产物 | 允许修改 | 禁止修改 | 进入下一阶段条件 |
| --- | --- | --- | --- | --- | --- |
| Phase 1A: Page Blueprint | DONE | `plan.md` 的 Expected Page Outcomes；必要时更新同目录 UX 文档 | `docs/compass/0504meeting-spec/**` | 业务代码、后端、迁移 | 用户确认页面蓝图 |
| Phase 1B: Frontend Blueprint Prototype | DONE | 5173 可打开的前端原型页面 | `apps/tcp-erp-admin/**`, `docs/compass/0504meeting-spec/**`, 前端本地 prototype `types`, `mockApi`, `mockData` | `services/**`, `migrations/**`, Java 后端, OpenAPI 后端源, DB 表结构 | 用户确认前端原型 |
| Phase 2: Backend/API/DB/State Machine | DONE | 真实 API、迁移、状态机、后端测试 | `services/**`, `migrations/**`, `packages/api-client/**`, `docs/compass/0504meeting-spec/**` | 删除旧字段、绕过状态机 | Phase 1B 人工确认已完成 |
| Phase 3: Frontend Real API Integration | DONE | 前端接真实 API，移除正式页面 prototype-only 行为 | `apps/tcp-erp-admin/**`, `packages/api-client/**`, `docs/compass/0504meeting-spec/**` | 用 mock 替代真实接口 | Phase 2 后端/API 分片就绪 |
| Phase 4: E2E Verification | DONE | 回归脚本、5173 浏览器验收、Verification Log | 测试和修复 | 未批准范围外变更 | Phase 3 分片完成 |

## Phase 1A: Page Blueprint

目标：只补文档，不写代码。把每个最终页面的定位、结构、字段、按钮、状态、禁用原因和跳转关系写清楚。

Phase 1A 产物：

- `docs/compass/0504meeting-spec/plan.md`
- `docs/compass/0504meeting-spec/frontend-final-ux-definition.md`，如后续需要可继续补充，但本次按用户要求只修改 plan.md。

Phase 1A 不允许：

- 不改 `apps/tcp-erp-admin/**`。
- 不改 `services/**`。
- 不改 `migrations/**`。
- 不改 Java 后端。
- 不新增真实 API 或数据库表。

## Expected Page Outcomes / 页面最终产物

说明：

- `Phase` 字段表示本页面当前应处于哪个阶段。
- `Phase 1A` 表示只完成蓝图定义。
- `Phase 1B` 表示下一步可做前端原型。
- `Backlog` 表示真实业务逻辑、真实 API、真实导出或真实状态推进暂不实现。

### 1. 見積案件详情页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 案件流程驾驶舱，统一展示从概算报价到売上导出的阶段、下一步、阻塞原因、风险和最近活动。 |
| 页面主要区块 | CaseHeader、ProcessRail、当前阶段卡片、NextActionPanel、模块完成状态、阻塞原因、风险提示、最近活动、文件/履历入口。 |
| 展示字段 | 案件编号、客户名、得意先、商品名、负责人、当前阶段、主状态、生产路径、下版状态、报价选中状态、校正版本、样品 OK 数、资料包完整度、出货/入荷状态、发注书确认、最终报价、売上导出。 |
| 操作按钮 | 进入概算、查看报价履历、进入校正依赖、进入样品管理、进入下版确认、进入正式生产资料包、进入工厂生产/出货、进入入荷/直送、进入发注书确认、进入最终报价、进入売上导出。 |
| 前置条件 | 已存在案件。不同阶段入口根据案件状态和角色展示。 |
| 禁用条件 | 前序节点未完成时禁用后续入口；例如样品未全 OK 禁用下版，未下版禁用正式生产资料包，未入荷禁用发注书确认。 |
| 空状态 | 无流程数据时显示案件基本信息和“从概算报价开始”的下一步。 |
| 错误状态 | 案件详情加载失败时显示错误、重试和返回列表。 |
| 权限状态 | 无权限用户只能查看允许范围；工厂不显示报价/成本/客户 Master 编辑入口。 |
| 跳转关系 | 从 Dashboard、案件列表进入；可跳转到本计划中所有案件子页面；所有子页面返回本页。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实状态和真实数据来自 Backlog 后续阶段。 |

### 2. 报价履历页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 查看所有报价轮次、数量候选、选中状态和报价文件，确保报价历史不被删除。 |
| 页面主要区块 | 当前选中报价摘要、报价版本表、点击行后打开的报价版本历史详情 Drawer/详情面板、报价文件列表、版本 Timeline。 |
| 展示字段 | 报价轮次、报价类型、报价状态、数量候选、是否最终选中、单价、总价、报价单文件、创建时间、创建人。 |
| 操作按钮 | 查看详情、下载报价单、标记为最终选中、取消最终选中、返回案件详情。查看详情必须通过点击履历列表中的某一版本触发。 |
| 前置条件 | 案件存在；至少有报价版本时显示列表。 |
| 禁用条件 | 无报价版本时禁用选择操作；已被后续正式生产资料引用时取消选中要禁用或要求确认。 |
| 空状态 | 显示“まだ見積履歴がありません”，提供进入概算报价的入口。 |
| 错误状态 | 报价履历加载失败时显示重试。 |
| 权限状态 | 工厂角色不可访问；无报价权限时显示 permission denied。 |
| 跳转关系 | 从案件详情、概算报价、报价预览进入；返回案件详情或进入报价预览。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实报价选择 API 属于后续实现。 |

报价版本详情 Drawer / 详情面板必须包含：

- 报价版本号和状态。
- 当时的全部数量候选，至少能看到三个候选数量、单价、总价和是否被选中。
- 当时给客户的报价书文件；如果存在则可查看/预览/下载，如果不存在则显示空状态。
- 创建人、创建时间。
- 发送客户记录和客户反馈记录，如果没有则显示空状态。
- 当前版本相关操作的 disabled reason，例如 `正式生産資料パッケージで参照中`。
- `Prototype only: まだ実データは保存されません` 标记。

本详情只用于查看历史记录和当时报价书，不承载复杂编辑功能。

### 3. 校正依赖书页面

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 营业/制版维护校正依赖书，前置生产路径和工厂选择，按样式准备打样资料并管理共享给工厂的版本。最终归属建议为 `校正依頼 > 校正依頼書詳細`，从案件详情和校正依赖列表进入。 |
| 页面主要区块 | 基本信息、生产路径、打样请求书入口、推送工厂选择摘要、样式列表、样式级附件折叠区、案件级组装方法、备注、共享历史、版本 Timeline、风险提示。去掉整案附件模块。 |
| 展示字段 | 案件编号、校正依赖编号、当前版本、状态、生产路径、工厂类型、样本/正式生产工厂、打样请求书 key/value 字段、样式编号、样式名称、得意先原始需求、样式 PNG/图片、样式级设计稿、样式级制版资料、样式级客户样本资料、样式级制版完了材料、样式样品计划数量、案件级组装方法文本、案件级组装方法材料、备注、共享时间、共享人。 |
| 操作按钮 | 保存草稿、填写/查看/修改打样请求书、新增样式、修改样式、删除样式、展示附件、上传本样式附件、新增附件、预览附件、下载附件、删除附件、编辑样品计划数量、共享给工厂、修改后重新共享、查看历史版本、返回案件详情。点击共享给工厂时不得直接推进，必须先打开工厂选择 Modal。 |
| 前置条件 | 案件已有概算报价和客户样品确认；样式列表已建立；工厂 Master 可选；共享前必须在弹窗中选择工厂类型和具体工厂。 |
| 禁用条件 | 未选择生产路径不能共享；未选择工厂类型/具体工厂不能共享；样式列表为空不能共享；样式样品计划数量缺失不能共享；样式必需附件缺失时提示阻塞；样本生产工厂与正式生产工厂原则上同一工厂，不一致时必须显示风险并二次确认；历史版本只读。 |
| 空状态 | 无校正依赖时显示创建草稿入口；无样式时显示新增样式入口；样式附件未展开时不显示附件列表；某个样式没有 PNG/附件时在展开区显示样式级空状态。 |
| 错误状态 | 加载或保存失败时显示错误和重试。 |
| 权限状态 | 工厂不可编辑；无 production 权限时只读或 denied。 |
| 跳转关系 | 从 `見積案件 > 見積案件詳細 > 校正依頼` 或 `/proofs` 打样请求列表按阶段进入；共享后可跳转工厂端校正资料页；样品完成后跳转样品管理页。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实版本冻结和共享 API 属于后续实现。 |

共享给工厂 Modal 必须包含：

- 工厂类型下拉，例如自社样品工厂、国内协力工厂、海外工厂。
- 具体工厂下拉，数据来自工厂 Master。
- 说明：样本生产和正式生产原则上使用同一工厂。
- 如允许样本/正式生产工厂不同，必须展示风险 Alert，并记录确认人、确认时间和原因。
- 确认按钮 disabled reason，例如 `工場タイプが未選択です`、`工場が未選択です`、`スタイル別サンプル予定数量が未入力です`。
- `Prototype only: まだ実データは保存されません` 标记。

打样请求书入口必须包含：

- 页面主区放一个 `打样请求书` 按钮。
- 营业点击后进入填写；制版也可点击进入查看或修改。
- 打样请求书内容按 key/value 字段维护，不作为整案附件堆放。
- value 可以是手输入，也可以是下拉选择。
- 未接后端时所有保存/修改均显示 `Prototype only: まだ実データは保存されません`。

样式附件交互必须包含：

- 每个样式默认只显示概要和 `展示附件` 按钮。
- 点击 `展示附件` 后才展开该样式的附件列表。
- 展开区集中放 `上传本样式附件`、`新增附件`、`预览`、`下载`、`删除附件`。
- 附件仍然归属于具体样式，不回退为整案附件。

### 4. 工厂端校正资料页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 工厂查看最新共享校正资料，预览/下载附件并确认已查看。 |
| 页面主要区块 | 案件信息、共享版本条、样式列表、附件列表、备注、确认已查看区。 |
| 展示字段 | 案件编号、客户/商品、校正版本、共享时间、共享人、样式编号、附件名、文件类型、上传来源、上传时间、对应样式、备注。 |
| 操作按钮 | 预览附件、下载附件、确认已查看、返回校正依赖列表。 |
| 前置条件 | 校正依赖已共享给工厂。 |
| 禁用条件 | 未共享时页面为空或 blocked；已确认查看后确认按钮禁用并显示确认时间。 |
| 空状态 | 没有共享资料时显示“共有された校正資料はありません”。 |
| 错误状态 | 附件列表加载失败时显示重试；下载失败显示文件级错误。 |
| 权限状态 | 工厂可读可下载；不可修改校正内容；营业/管理员可模拟只读预览。 |
| 跳转关系 | 从校正依赖列表、校正详情共享历史进入；确认后可回到 Dashboard 待办。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实下载接口和确认接口属于后续实现。 |

### 5. 样品管理页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 关联当前打样轮次的样本结果管理页。工厂完成样本制作并交付后，营业线下收到样本，登记收货、内部分配、客户送样和客户 OK/打回结果，决定是否下版或进入下一轮打样。正式位置建议为 `校正依頼 > サンプル結果管理` 或 `校正依頼 > 校正品受入・結果管理`。 |
| 页面主要区块 | 当前打样轮次摘要、工厂样本制作状态、工厂样本交付状态、营业样本收货、样式级收货/分配/客户送样表、客户 OK/打回结果、上一轮只读履历、下一轮继承说明、下版可否状态条。 |
| 展示字段 | 打样轮次、校正依赖编号/版本、工厂制作状态、工厂交付状态、营业收货状态、样式编号、样式名称、工厂生产数量、工厂交付数量、营业收到数量、公司内部分配部门、部门分配数量、客户送样数量、客户结果 OK/打回/待确认、打回原因、是否带入下一轮、是否只读、备注、登记人、登记时间。部门必须来自管理员维护的部门主数据下拉。 |
| 操作按钮 | 登记营业收货、添加内部分配部门、登记客户送样数量、登记客户 OK、登记打回原因、发起下一轮打样、全部 OK 后进入下版确认、查看上一轮、返回案件详情。 |
| 前置条件 | 当前打样轮次存在；校正资料已共享给工厂；工厂样本制作完成；工厂已交付样本后，营业才能登记收货和客户送样。 |
| 禁用条件 | 工厂未制作完成禁用营业收货；工厂未交付禁用营业收货；营业收货数量缺失禁用部门分配和客户送样；部门未选择或数量缺失禁用保存分配；客户送样数量缺失禁用客户结果；仍有 pending/打回样式时禁用下版；打回原因未填禁用发起下一轮。上一轮数据只读；下一轮中从上一轮带入且客户已 OK 的样式只读不可修改。 |
| 空状态 | 没有当前打样轮次时提示回到校正依赖书创建/共享打样请求；没有样式时显示“スタイル情報がありません”，提示回到校正依赖维护样式。 |
| 错误状态 | 样品结果加载或保存失败时显示错误。 |
| 权限状态 | 工厂只读；营业可登记；仓库可看受入信息；无权限显示 denied。 |
| 跳转关系 | 从案件详情、校正依赖详情、Dashboard 待办、校正品受入・仕分け进入；全部 OK 后跳转下版确认；有打回时发起下一轮打样并跳回校正依赖/打样请求书。建议真实 URL 为 `/proofs/:proofRequestId/sample-results`，如沿用案件号则为 `/estimates/:caseNo/sample-results`。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实样品状态推进属于后续实现。 |

样品管理轮次规则：

- 页面必须关联当前打样轮次，不是全案件唯一结果表。
- 每一轮打样数据必须可追溯；进入下一轮后，上一轮仅查看不可修改。
- 客户已确认 OK 的样式带入下一轮时只读展示，不允许修改。
- 被客户打回的样式进入下一轮重新打样，必须记录打回原因。
- 打样是否进入下一轮由客户结果驱动，而不是由营业手工跳过结果直接推进。
- 部门分配使用部门主数据下拉，部门主数据由管理员维护。

### 6. 下版确认页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 样品全部 OK 后，营业登记得意先/客户已经给出下版指示。 |
| 页面主要区块 | 样品 OK 摘要、下版确认表单、附件区、阻断原因、操作履历。 |
| 展示字段 | 下版确认状态、下版确认日期、确认来源、确认备注、附件、确认人、确认时间。 |
| 操作按钮 | 登记下版确认、撤销下版确认、进入正式生产资料包、返回案件详情。 |
| 前置条件 | 每个样式样品结果均为 OK。 |
| 禁用条件 | 样品未全 OK 禁用登记下版；未下版确认禁用进入正式生产资料包。 |
| 空状态 | 尚未下版时显示待登记表单。 |
| 错误状态 | 下版状态加载或保存失败时显示错误。 |
| 权限状态 | 只有营业/主管/管理员可操作；工厂只读或不可见。 |
| 跳转关系 | 从案件详情、打样详情内的样品管理页进入；确认后跳转正式生产资料包。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实下版状态推进属于后续实现。 |

### 7. 下版 / 生产联络页面

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 样品全部 OK 和下版确认后，营业把打样请求、打样生产、样品分发、客户确认和原价计算的数据汇总成面向工厂的下版 / 生产联络内容。页面维持当前 SaaS 风格，不复刻 Excel 或纸面单据。 |
| 页面主要区块 | 顶部关键生产联络信息区、Tab 工作区、数据来源提示、原价计算快捷跳转。 |
| 展示字段 | 管理编号、客户名、商品名、新版/再版、图案数、最终生产总数量、交货日期明细、交货地址、订单单号 No.、营业、制造、填写日期、色味/印刷指定、備考、梱包仕様、支給資材、柄別内訳、种类明细、交货地址汇总。 |
| 操作按钮 | 保存下版 / 生产联络、跳转原价计算、查看设计资料、上传/替换包装示意图、返回案件详情。 |
| 前置条件 | 下版已确认。 |
| 禁用条件 | 未下版禁用编辑；前序打样/样品数据加载失败时禁止伪造业务数据；`柄別内訳` 总数量无法计算时禁用共享给工厂；必填项缺失禁用共享给工厂。 |
| 空状态 | 未创建下版 / 生产联络时显示从前序流程初始化的入口；某类前序数据不存在时展示真实 empty 状态和缺项说明。 |
| 错误状态 | 案件、打样请求、打样生产、样品分发、客户确认、原价计算或下版 / 生产联络加载失败时显示错误、重试和返回入口。 |
| 权限状态 | 营业是内容填写 owner，可编辑/确认所有业务 Tab；主管可审核或按权限代改；管理员只维护 Master；工厂只读查看共享后的生产联络内容；无权限显示 denied。 |
| 跳转关系 | 从下版确认、案件详情、`/production/instructions` 列表进入；顶部提供原价计算快捷跳转；`柄別内訳` 行可查看该样式从打样/制版阶段带来的设计资料；共享后工厂在工厂端生产资料页面查看。 |
| Phase | Phase 3 Frontend Real Page Implementation；2026-05-04 用户已要求开始执行。 |

页面顶部必须包含：

- 案件基础信息：管理编号、客户名、商品名，均来自系统。
- 图案数 / 数量：`新版 / 再版` 下拉默认 `新版`；图案数来自打样请求的样式数量；数量来自 `柄別内訳` 所有样式累计生产总量之和；提供原价计算快捷跳转。
- 交货日期明细：普通日期 key-value 字段；交货地址手输入。
- 担当者：`订单单号No.` 等于案件 No.；营业和制造自动带出；填写日期默认今天且可修改。

数量口径：

- 每个样式累计生产总量 = 自社部门分发数量合计 + 发给客户数量 + 客户确认正式生产数量。
- 所有样式累计生产总量相加后，回填顶部 `图案数 / 数量` 里的 `数量`。
- 该总数量作为最终要生产的总数量，同步给原价计算。
- 原价计算必须使用这个总数量，按均价计算最终报价。

Tab 结构：

- Tab 1 `色味 / 印刷指定`：大文本框。
- Tab 2 `備考欄`：大文本框。
- Tab 3 `梱包仕様`：普通 SaaS 表单卡片；`結束数` 数值输入，单位 `pcs`；`カートン入り数` 数值输入；自动计算 `結束数 × カートン入り数 = pcs`；`納品書` 为 `仮納品書 / 指定納品書`；`指定カートンラベル` 为 `有 / 無`；包装说明文本框默认可带 `カートンラベルは短側面2カ所にお願いいたします。`；包装示意图/附件区可显示默认示意并支持上传/替换；`png` / `jpg` / `jpeg` 等图片附件必须在页面内直接缩略图预览。
- Tab 4 `支給資材`：数据来自 `校正依頼 / 打样请求`；自动带入品类/资材对象、详细文本和打样阶段已消耗数量；如果有多轮打样 / 再校正，按案件所有 proof round 的 `production_proof_supplied_materials` 累计；只有品类/资材对象和详细文本同时相同才合并为一行，并显示来源轮次数；营业输入正式生产所需数量；总数量 = 打样已消耗数量 + 营业补录正式生产所需数量。
- Tab 5 `柄別内訳`：数据来自打样流程，每个原始式样一行；再版 / 再校正式样通过 `source_sample_item_id` 归入原始式样链，式样名继承第一轮原始名称且不允许改名；最新 proof round 只包含重做样式时，第一轮已 OK 的其他原始式样仍要进入下版；带入原始样式名/柄名、该式样链所有轮次打样生产出来的样品数量累计、打样轮次数、发往自社哪些部门、每个部门几个、发给客户几个；来源为 `production_proof_sample_items`、`production_proof_sample_production_results`、`production_proof_sample_stock_movements`、`production_proof_sample_feedback_items`；既有下版款式行也要继续回填打样来源字段；营业只输入/确认每个样式客户确认下来正式要生产几个；每行最右侧提供 `查看设计资料`，点击后打开该样式打样 / 制版附件预览；款式累计总量变化必须实时回填顶部 `数量` 和关键生产联络信息里的 `交货数量`。
- Tab 6 `种类明细`：不再展示 SKU 表格；改为一个文字描述大文本框 + 多图片上传区；文字描述真实保存到正式生产资料包，图片作为 `production_delivery_package` 的 `type_detail_image` 文件保存，支持缩略图预览和下载。
- Tab 7 `交货地址`：汇总所有发货过、以及即将发货的地址；从打样阶段带入打样时发给自社部门的发货地址；系统有地址则自动带出，没有则用户输入；正式生产阶段带入量产客户指定发货地址；无论是否自动带出，营业都可以修改和输入。
- 关键生产联络信息 `制造`：从打样阶段选择的生产工厂 / 工厂生产・发货链路自动带出；如果营业已手工改过则不覆盖。
- 交货地址：优先从客户 Master 的地址、联系人、电话、邮编、纳品先简称自动初始化；如果已有本订单交货地址则不覆盖。
- 所有年月日字段：空值进入页面默认今天；已有前序日期或用户保存日期不覆盖。

核心数据流：

- `打样请求 / 打样生产 / 样品分发 / 客户确认` 汇总到 `下版 / 生产联络`。
- `柄別内訳` 汇总最终生产总数量。
- 最终生产总数量同步到顶部数量与 `原价计算`。

### 8. 工厂端正式生产资料包页面

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 工厂查看正式生产资料包，下载附件，并确认已查看。 |
| 页面主要区块 | 案件基本信息、正式生产工厂、样式数量明细、组装方法、包装规则、交货地址、客户交货注意、生产资料附件、确认区。 |
| 展示字段 | 案件编号、工厂、样式编号、样式数量、包装规则、交货地址、直送标记、客户交货注意、附件名、文件类型、上传来源、上传时间。 |
| 操作按钮 | 预览附件、下载附件、确认已查看、进入工厂生产/出货、返回 Dashboard。 |
| 前置条件 | 正式生产资料包已共享给工厂。 |
| 禁用条件 | 未共享时不可查看；未确认已查看时禁用进入生产中。 |
| 空状态 | 无共享资料时显示空状态。 |
| 错误状态 | 资料或附件加载失败时显示错误。 |
| 权限状态 | 工厂可查看/下载/确认；不可修改资料包核心字段。 |
| 跳转关系 | 从 Dashboard 工厂待办、最終見積菜单进入；确认查看后跳转工厂生产/出货页。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实下载和确认接口属于后续实现。 |

### 9. 工厂生产 / 出货页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 工厂按整案关键状态推进生产中和已出货，不做完整工厂内部工序管理。 |
| 页面主要区块 | 生产资料摘要、生产状态卡片、出货登记表单、出货履历、备注区。 |
| 展示字段 | 生产状态、工厂、开始生产时间、出货日期、出货数量、交货对象、是否直送、出货备注、操作人、操作时间。 |
| 操作按钮 | 标记生产中、标记已出货、填写出货备注、返回工厂资料页。 |
| 前置条件 | 工厂已确认查看正式生产资料。 |
| 禁用条件 | 未确认资料不能标记生产中；未生产中不能标记已出货；出货数量缺失禁用出货。 |
| 空状态 | 尚未进入生产时显示等待确认资料。 |
| 错误状态 | 生产状态加载或推进失败时显示错误。 |
| 权限状态 | 工厂/管理员可操作；营业可只读查看；无权限 denied。 |
| 跳转关系 | 从工厂端正式生产资料进入；出货后跳转或提示营业进入入荷/直送确认。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实生产状态推进属于 Backlog。 |

### 10. 入荷 / 直送确认页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 营业/仓库确认工厂成品出货后的入荷或直送，不管理工厂侧耗材入荷。 |
| 页面主要区块 | 出货摘要、入荷/直送确认表单、异常登记、发注书确认前置提示、履历。 |
| 展示字段 | 案件编号、工厂、出货日期、出货数量、交货对象、是否直送、入荷确认状态、确认人、确认时间、备注。 |
| 操作按钮 | 确认入荷、确认直送、登记异常、进入发注书内容最终确认、返回案件详情。 |
| 前置条件 | 工厂已标记出货。 |
| 禁用条件 | 未出货禁用入荷/直送；确认数量缺失禁用确认；异常原因缺失禁用异常登记。 |
| 空状态 | 无出货记录时显示等待工厂出货。 |
| 错误状态 | 出货/入荷状态加载失败时显示错误。 |
| 权限状态 | 营业、仓库、管理员可操作；工厂只读；无权限 denied。 |
| 跳转关系 | 从案件详情、工厂出货完成提示进入；确认后跳转发注书内容最终确认。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实入荷/直送状态推进属于 Backlog。 |

### 11. 发注书内容最终确认页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 人工确认得意先/客户发注书内容与系统正式生产/出货数据一致。 |
| 页面主要区块 | 发注书上传/预览、系统数据摘要、确认表单、差异说明、履历。 |
| 展示字段 | 发注书文件、确认状态、确认人、确认时间、确认备注、系统正式数量、出货数量、交货对象、差异说明。 |
| 操作按钮 | 上传发注书、确认内容一致、标记存在差异、进入最终报价、返回案件详情。 |
| 前置条件 | 入荷/直送确认已完成；发注书文件已上传或待上传。 |
| 禁用条件 | 未完成入荷/直送禁用确认；无发注书文件禁用确认一致；存在差异时禁用进入最终报价。 |
| 空状态 | 无发注书时显示上传入口。 |
| 错误状态 | 文件或确认状态加载失败时显示错误。 |
| 权限状态 | 营业、主管、财务、管理员可操作；工厂不可访问。 |
| 跳转关系 | 从入荷/直送确认、受注・売上菜单进入；确认后跳转最终报价。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实确认接口属于 Backlog。 |

### 12. 最终报价页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 使用正式生产资料、正式数量和发注书确认结果生成最终报价书。 |
| 页面主要区块 | 前置条件检查、最终报价编辑区、数据来源摘要、PDF/Excel 导出区、客户最终反馈区。 |
| 展示字段 | 案件编号、客户、商品、正式数量、单价、总价、发注书确认状态、最终报价状态、导出文件、客户反馈、备注。 |
| 操作按钮 | 生成最终报价、导出 PDF、导出 Excel、登记最终反馈、进入売上数据导出。 |
| 前置条件 | 发注书内容最终确认已完成。 |
| 禁用条件 | 未确认发注书禁用生成最终报价；未生成最终报价禁用导出和进入売上导出；未接后端操作 prototype only。 |
| 空状态 | 未生成最终报价时显示生成入口和前置条件。 |
| 错误状态 | 最终报价加载或生成失败时显示错误。 |
| 权限状态 | 营业、主管、财务、管理员可操作；工厂不可访问。 |
| 跳转关系 | 从发注书确认、最終見積菜单进入；生成后跳转売上数据导出。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实最终报价生成属于 Backlog。 |

### 13. 売上数据导出页

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 按旧系统取込模板生成新系统导出文件，并保存导出履历。 |
| 页面主要区块 | 前置条件检查、取込模板预览表、缺失字段检查、金额校验、导出履历、下载区。 |
| 展示字段 | 案件编号、客户代码、送货目的地代码、商品代码、売上数量、売上单价、売上金额、税额、合计、检查结果、导出文件、导出人、导出时间。 |
| 操作按钮 | 生成导出文件、下载最新文件、查看导出履历、标记已取込、返回案件详情。 |
| 前置条件 | 最终报价已生成，客户/商品/系统配置主数据齐全。 |
| 禁用条件 | 未生成最终报价禁用导出；主数据缺失禁用导出；金额校验失败禁用导出。 |
| 空状态 | 无导出记录时显示模板预览和生成入口。 |
| 错误状态 | 预览或导出记录加载失败时显示错误。 |
| 权限状态 | 财务、主管、管理员可操作；营业可按权限查看；工厂不可访问。 |
| 跳转关系 | 从最终报价页、受注・売上菜单进入；完成后返回案件详情。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实売上数据导出属于 Backlog。 |

### 14. 客户 Master 内交货注意

| 项目 | 定义 |
| --- | --- |
| 页面定位 | 不设独立页面；在顧客マスタ行内维护客户级固定交货注意、送货路径、封箱、标签贴法等要求，供正式生产资料包自动带出。 |
| 页面主要区块 | 顧客マスタ列表行内 `交货注意` Drawer、要求分类列表、要求详情编辑、图片附件区、生效期间、使用中案件提示。 |
| 展示字段 | 客户、要求类型、标题、说明、图片、有效开始日、有效结束日、创建人、更新时间。 |
| 操作按钮 | 新增要求、编辑要求、删除要求、上传图片、预览图片、下载图片、保存。 |
| 前置条件 | 客户 Master 已存在。 |
| 禁用条件 | 客户未选禁用新增；标题/类型缺失禁用保存；已有使用中案件时删除需禁用或确认。 |
| 空状态 | 客户无交货注意时显示新增入口。 |
| 错误状态 | Master 加载或保存失败时显示错误。 |
| 权限状态 | 管理员/主管可编辑；营业可按权限只读或有限编辑；工厂不可编辑。 |
| 跳转关系 | 从マスタ管理进入顧客マスタ，再通过客户行内 `交货注意` 维护；不提供 `/masters/customer-delivery-requirements` 独立正式入口。 |
| Phase | Phase 1A 蓝图；Phase 1B 前端原型；真实 Master API 和文件保存属于后续实现。 |

## Phase 1B: Frontend Blueprint Prototype

目标：只做前端原型，用于业务确认和老板 demo。不实现真实后端逻辑，不新增数据库迁移，不修改 Java 服务。

### Allowed Changes

- `apps/tcp-erp-admin/**`
- `docs/compass/0504meeting-spec/**`
- 前端本地 prototype `types`
- 前端本地 `mockApi`
- 前端本地 `mockData`

### Forbidden Changes

- `services/**`
- `migrations/**`
- Java 后端实体
- Java Service
- Java Controller
- OpenAPI 后端生成源
- 数据库表结构

### Phase 1B Frontend Directory Plan

当前 `apps/tcp-erp-admin/src` 已有目录结构：

```text
src/
  components/
  layouts/
  pages/
  routes/
  services/
  mock/
  styles/
```

Phase 1B 原型必须尊重现有 router 和布局结构，但为了避免污染正式业务页面和真实 API client，建议新增隔离目录：

```text
apps/tcp-erp-admin/src/features/formal-production-prototype/
  types.ts
  mockData.ts
  mockApi.ts
  routes.tsx
  components/
  pages/
```

目录职责：

| 路径 | 职责 |
| --- | --- |
| `types.ts` | 集中定义原型页面所需类型，不从真实 OpenAPI 生成源复制粘贴 DTO。 |
| `mockData.ts` | 集中管理原型数据样本，页面组件不得直接定义业务 mock 数据。 |
| `mockApi.ts` | 集中模拟未来 API 取数、loading、empty、error、permission 状态。 |
| `routes.tsx` | 导出 prototype 路由定义，由现有 `src/routes/index.tsx` 挂载。 |
| `components/` | 原型专用组件，例如状态摘要、缺项清单、流程驾驶舱、文件列表。 |
| `pages/` | 原型页面。页面只能调用 `mockApi`，不能直接 import `mockData`。 |

硬性约束：

- `types` 集中管理。
- `mockData` 集中管理。
- `mockApi` 集中管理。
- 页面不能直接写死 mock 数据。
- 页面不能直接 import `mockData`。
- prototype 代码不能污染真实业务 API client。
- prototype route 不能替换现有正式业务 route。
- 如实现时发现项目目录规范已有更合适的 feature 组织方式，必须仍然满足以上集中管理和隔离要求。

### Prototype Route Plan

Phase 1B 不得直接替换现有正式业务页面。原型页面优先挂到 `/prototype/formal-production/**` 下，用于业务确认和老板 demo。

最终验收 URL 暂定如下，实际实现可根据现有 `react-router-dom` 结构调整，但调整后必须同步更新本表和 Verification Log：

| 页面 | URL |
| --- | --- |
| 見積案件详情页 | `/prototype/formal-production/cases/:caseId` |
| 报价履历页 | `/prototype/formal-production/cases/:caseId/quote-history` |
| 校正依赖书页面 | `/prototype/formal-production/cases/:caseId/correction` |
| 工厂端校正资料页 | `/prototype/formal-production/cases/:caseId/factory-correction` |
| 样品管理页 | `/prototype/formal-production/cases/:caseId/samples` |
| 下版确认页 | `/prototype/formal-production/cases/:caseId/downplate` |
| 正式生产资料包 / 试样书页面 | `/prototype/formal-production/cases/:caseId/production-package` |
| 工厂端正式生产资料包页面 | `/prototype/formal-production/cases/:caseId/factory-package` |
| 工厂生产 / 出货页 | `/prototype/formal-production/cases/:caseId/factory-shipment` |
| 入荷 / 直送确认页 | `/prototype/formal-production/cases/:caseId/receiving` |
| 发注书内容最终确认页 | `/prototype/formal-production/cases/:caseId/purchase-order` |
| 最终报价页 | `/prototype/formal-production/cases/:caseId/final-estimate` |
| 売上数据导出页 | `/prototype/formal-production/cases/:caseId/sales-export` |
| 客户交货注意 Prototype | `/prototype/formal-production/customer-delivery-requirements` |

建议 demo case id：

```text
QF-PROTOTYPE-0504
```

### Prototype Data Rules

1. 页面不能直接写死 mock 数据。
2. 必须建立集中式 `mockApi`、`mockData`、`types`。
3. 页面只能通过 `mockApi` 取数。
4. mock 数据必须隔离在前端 prototype 目录中，并标记为 prototype-only。
5. 所有未接后端的操作必须标记为 prototype only。
6. 不允许伪装成真实提交成功。

### Required mockApi Methods

mockApi 方法名要接近未来真实 API：

- `getCaseFlow(caseId)`
- `getQuoteHistory(caseId)`
- `getCorrectionRequest(caseId)`
- `getFactoryCorrectionPackage(caseId)`
- `getSampleResults(caseId)`
- `getDownplateConfirmation(caseId)`
- `getProductionPackage(caseId)`
- `getFactoryProductionPackage(caseId)`
- `getReceivingStatus(caseId)`
- `getPurchaseOrderConfirmation(caseId)`
- `getFinalEstimate(caseId)`
- `getSalesExport(caseId)`
- `getCustomerDeliveryRequirements(customerId)`

### Frontend Prototype Requirements

- 所有关键按钮必须有 disabled reason。
- 所有页面必须有 loading、empty、error、permission denied 状态。
- 所有未接后端的操作必须标记为 prototype only。
- 不允许伪装成真实提交成功。
- 見積案件详情页必须作为流程驾驶舱，展示：
  - 当前阶段
  - 下一步动作
  - 阻塞原因
  - 各模块完成状态
  - 最近活动
  - 风险提示
- 正式生产资料包页面至少包含以下 Tab：
  - 基本信息
  - 样式/图案
  - 数量明细
  - 资材/耗材
  - 组装方法
  - 包装规则
  - 交货地址
  - 客户交货注意
  - 标签/贴纸
  - 生产资料文件

### UI Style Requirements

- 使用项目现有组件体系，优先 Ant Design。
- 风格参考企业级 SaaS 后台，而不是普通 CRUD 后台。
- 页面顶部必须有状态摘要。
- 每个页面必须有下一步动作提示。
- 禁用按钮必须展示禁用原因。
- 阻塞原因用 Alert / Callout 展示。
- 风险信息用 Warning 区块展示。
- 正式生产资料包页面使用 Tabs + 完整度条 + 缺项清单。
- 页面要适合老板 demo，避免纯字段堆砌。
- 工厂端页面要偏任务型，突出“查看资料、下载附件、确认已查看”。
- 不做营销式 hero，不做装饰背景，不做与 ERP 工作流无关的大面积视觉元素。
- 页面信息密度可以高，但必须通过状态摘要、分组、表格、Timeline、Tabs 和 Drawer 保持可扫读。

### Prototype Interaction Rule

按钮点击可以打开确认 Modal、Drawer、Toast 或本地 prototype 状态变化，但必须清楚显示：

```text
Prototype only: まだ実データは保存されません
```

禁止出现让用户误以为后端已经真实保存、真实共享、真实生成文件、真实状态推进的文案。

### Browser Acceptance URL Table

Phase 1B 完成时必须在 `http://localhost:5173` 下逐页打开以下 URL，并在 Verification Log 中记录实际页面路径、结果和剩余后端/API 字段需求。

| 页面 | URL | 验收重点 | 必须展示 loading/empty/error/permission 状态 | 是否有 prototype-only 操作 |
| --- | --- | --- | --- | --- |
| 見積案件详情页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504` | 流程驾驶舱、当前阶段、下一步动作、阻塞原因、模块完成状态、最近活动、风险提示。 | 是 | 是 |
| 报价履历页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/quote-history` | 多轮报价、数量候选不删除、当前选中报价、下载入口、禁用原因。 | 是 | 是 |
| 校正依赖书页面 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/correction` | 生产路径前置、样式列表增删改、样式级原始需求/PNG/附件/样品计划数量、案件级组装方法、共享前工厂选择 Modal、共享历史、版本 Timeline、风险提示。 | 是 | 是 |
| 工厂端校正资料页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/factory-correction` | 工厂任务型页面、查看资料、附件预览/下载、确认已查看。 | 是 | 是 |
| 样品管理页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/samples` | 样式级结果、OK/再打样、下版禁用原因、下一步提示。 | 是 | 是 |
| 下版确认页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/downplate` | 样品全 OK 前置条件、下版表单、附件、进入资料包按钮禁用原因。 | 是 | 是 |
| 正式生产资料包 / 试样书页面 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/production-package` | Tabs、完整度条、缺项清单、样式级数量、客户交货注意、标签/贴纸、文件区。 | 是 | 是 |
| 工厂端正式生产资料包页面 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/factory-package` | 工厂查看正式资料、下载附件、确认已查看、任务型布局。 | 是 | 是 |
| 工厂生产 / 出货页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/factory-shipment` | 标记生产中、标记已出货、出货备注、状态推进禁用原因。 | 是 | 是 |
| 入荷 / 直送确认页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/receiving` | 出货摘要、入荷/直送确认、异常登记、进入发注书确认前置条件。 | 是 | 是 |
| 发注书内容最终确认页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/purchase-order` | 发注书预览、系统数据摘要、确认一致/差异、最终报价禁用原因。 | 是 | 是 |
| 最终报价页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/final-estimate` | 前置条件、最终报价编辑、PDF/Excel prototype-only、客户反馈。 | 是 | 是 |
| 売上数据导出页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/sales-export` | 旧系统取込模板预览、缺失字段、金额校验、导出履历。 | 是 | 是 |
| 客户交货注意 Prototype | `/prototype/formal-production/customer-delivery-requirements` | 客户级交货注意、分类、图片、预览/下载、保存禁用原因。 | 是 | 是 |

## Human Review Gate

### Gate After Phase 1A

Phase 1A 完成后，不允许直接进入 Phase 1B，必须等待用户确认页面蓝图。

确认内容：

- 页面顺序是否正确。
- 菜单入口是否正确。
- 页面字段是否符合业务。
- 按钮位置是否合理。
- 禁用原因是否清楚。
- 页面跳转关系是否符合业务流程。
- 哪些页面进入前端原型。
- 哪些页面留在 Backlog。

### Gate After Phase 1B

Phase 1B 完成后，不允许直接进入后端/API/DB 实现，必须等待用户确认前端原型。

确认内容：

- 页面顺序是否正确。
- 菜单入口是否正确。
- 页面字段是否符合业务。
- 按钮位置是否合理。
- 禁用原因是否清楚。
- 是否适合老板 demo。
- 哪些页面进入后端真实实现。
- 哪些页面留在 Backlog。

## Human Review Stop Condition

Phase 1B 完成后必须停止，直到用户确认前端原型。该 Stop Condition 已在 2026-05-04 人工 review 完成后解除。

历史门禁规则：

- 用户确认前，不得自动进入后端/API/DB/状态机实现。
- 用户确认前，不得自动新增迁移。
- 用户确认前，不得自动修改 Java 后端。
- 用户确认前，不得把 prototype mockApi 替换成真实 API。
- 用户确认前，Phase 2 保持 `BLOCKED`。

当前状态：

- 用户已完成人工 review，并明确要求继续执行完整 plan。
- Phase 2/3/4 当前不再 blocked。
- 当前必须按本 plan 的 Formal Menu / Route Completion、真实 API、真实前端集成和 Verification Log 完成闭环。

## Guardrails / 禁止事项

- 当前阶段禁止全栈一次性实现。
- 禁止在没有页面蓝图确认前改数据库。
- 禁止在没有页面蓝图确认前改后端状态机。
- 禁止删除旧字段、旧路由、旧页面、旧模板。
- 禁止为了前端原型偷偷修改 Java 后端。
- 禁止 mock 数据散落在页面组件中。
- 禁止按钮假装真实提交成功。
- 禁止绕过 Verification Log。
- 禁止启动非 5173 的本地前端入口。
- 禁止把前端原型数据混入生产页面路径而不标记 prototype-only。

## Verification

### Phase 1A 验收

- `plan.md` 包含 `Expected Page Outcomes`。
- `spec.md` 包含正式菜单、子菜单和页面归属。
- 每个页面都有定位、区块、字段、按钮、状态、跳转关系。
- 每个页面都明确前置条件、禁用条件、空状态、错误状态、权限状态。
- 明确哪些页面属于前端原型，哪些属于后续真实实现。
- Verification Log 记录本次只做 plan 修改。

### Phase 1B 验收

- `http://localhost:5173` 可以打开所有原型页面。
- 页面不依赖后端新接口。
- `mockApi` 集中管理。
- `mockData` 集中管理。
- prototype `types` 集中管理。
- 原型代码位于隔离的 formal-production prototype 目录，或等价隔离目录。
- 原型路由挂在 `/prototype/formal-production/**`，不替换正式业务页面。
- 所有关键按钮有 disabled reason。
- 未接后端操作有 prototype only 标记。
- loading / empty / error / permission denied 状态可展示。
- Browser Acceptance URL Table 中所有 URL 均完成浏览器验收。
- Verification Log 记录页面路径和剩余后端字段/API 需求。

### Later E2E 验收

后端/API/DB/状态机实现完成并经过人工确认后，再恢复真实 E2E 验证：

```bash
npm --workspace tcp-erp-admin run lint
npm --workspace tcp-erp-admin run test
npm --workspace tcp-erp-admin run build
mvn -pl services/tcp-core-api,services/tcp-quote-api,services/tcp-production-api,services/tcp-delivery-finance-api,services/tcp-platform-api -am test
bash scripts/check-quote-proof-flow.sh QF-TEST-20260501-75245
bash scripts/check-formal-production-flow.sh QF-TEST-20260501-75245
```

### Current Full Verification

人工 review 已完成后，本轮最终验收必须至少包含：

- TypeScript 类型检查通过。
- 前端 production build 通过。
- 后端全量 `mvn test` 通过。
- 5173 下正式菜单、子菜单、列表页、详情跳转可见。
- `spec.md` 和 `plan.md` 已同步记录最终菜单归属、真实实现范围、验证结果和剩余边界。

## Recovery Audit / 拒收后的真实差距审计

本节用于纠正前一次执行中的错误判断：测试通过、菜单可见、局部 API 存在，不等于 spec/plan 完成。后续只有本表中 `完成度 = 完成` 的项目，才允许在最终汇报中称为已完成。

### 执行问题复盘

| 问题 | 影响 | 修正要求 |
| --- | --- | --- |
| 过早把 plan 标记为 DONE | 用户无法信任 plan 的完成状态 | DONE 只能在用户人工验收通过后标记。 |
| 把 prototype、正式菜单入口和真实业务实现混在一起描述 | 页面看得到不代表业务闭环完成 | 每个页面必须分别标记：prototype、正式入口、真实 API、真实状态机、真实文件/导出。 |
| 只补了部分真实 API/DB，却把 14 个页面整体写成完成 | 掩盖大量未实现真实逻辑 | 按页面逐项拆分完成度。 |
| 菜单文字、日中术语和页面命名不稳定 | 用户 review 时无法判断页面归属 | 菜单名、URL、页面标题必须统一，并写回 spec/plan。 |
| E2E 验收偏技术，不够业务 | `mvn test` 和 build 不能证明业务闭环正确 | 浏览器验收必须覆盖关键操作和状态推进，而不是只打开页面。 |

### 页面真实完成度

| 页面 | 正式菜单/URL | 真实前端 | 真实后端/API/DB | 状态机/业务闭环 | 完成度 |
| --- | --- | --- | --- | --- | --- |
| 見積案件详情页 | 部分有入口 | 未按流程驾驶舱完整实现 | 未提供完整 `getCaseFlow` 聚合 API | 未完整覆盖阻塞原因/模块状态 | 未完成 |
| 报价履历页 | 不设左侧菜单；从案件详情/概算报价页进入具体报价轮次详情 | 部分实现版本详情 Modal | 部分实现 quote version detail API | 报价选择/取消和正式资料引用锁定仍不完整 | 部分完成 |
| 校正依赖书页面 | 由 `/proofs` 列表按阶段进入 `/proofs/:proofNo` | 部分实现工厂选择 Modal | 部分实现共享工厂字段/API | 版本冻结、重新共享、样式级完整资料仍不完整 | 部分完成 |
| 工厂端校正资料页 | 由 `/proofs` 列表按阶段进入 `/proofs/:proofNo/factory` | 有真实页面入口 | 下载/确认接口不完整 | 工厂确认已查看闭环不完整 | 部分完成 |
| 样品管理页 | 由 `/proofs` 列表按阶段进入 `/proofs/:proofNo/receiving` | 部分实现部门下拉和样品登记 | 部分依赖现有 proof receiving API | 当前打样轮次、下一轮继承、OK 只读锁定仍不完整 | 部分完成 |
| 下版确认页 | 从 `/production/instructions` 列表进入详情后操作 | 复用生产资料页面，未独立完成 | 独立下版确认 API/状态不足 | 样品全 OK 到下版确认闭环不足 | 未完成 |
| 正式生产资料包 / 试样书页面 | 从 `/production/instructions` 列表进入详情后操作 | 部分实现交货地址/交货明细/客户注意 Tab | 部分实现 V51/API | 试样书生成、资料包完整锁定、共享工厂闭环不足 | 部分完成 |
| 工厂端正式生产资料包页面 | 从 `/production/instructions` 列表进入详情后查看/操作 | 复用页面，工厂任务型体验不足 | 工厂确认/下载 API 不完整 | 工厂确认后进入生产中闭环不足 | 未完成 |
| 工厂生产 / 出货页 | 从 `/production/instructions` 列表进入详情后操作 | 复用生产页面 | 部分已有生产状态 API | 出货明细、数量、直送关系不完整 | 部分完成 |
| 入荷 / 直送确认页 | 旧 `/purchases/:caseNo/receiving` 正式入口已删除 | 不再作为当前正式页面 | 旧 API 暂未删除 | 需要后续重新定义是否仍需要成品入荷/直送节点 | 被财务页重构替代 |
| 发注书内容最终确认页 | 新归属 `/finance/:caseNo/order-issue` 财务详情 | 初版财务页面承载付款确认、订单书发行和入账前状态 | 复用最终报价、客户订单、売上取込 API | 付款确认独立表和附件后续补 | 初版完成 |
| 最终报价页 | 有入口 `/final-estimates` | 现有页面部分覆盖 | 现有 final estimate API 部分覆盖 | 真实最终报价 PDF/Excel 生成不完整 | 部分完成 |
| 売上数据导出页 | 有入口 `/sales/imports` | 现有页面部分覆盖 | 现有 sales import API 部分覆盖 | 真实导出文件、取込状态和金额校验需继续验收 | 部分完成 |
| 客户 Master 内交货注意 | 顧客マスタ行内入口 | 独立页面已取消 | 部分实现 V52/API | 与订单级自动带出/使用中删除保护不完整 | 部分完成 |

### 后续恢复执行原则

1. 不再把 `Phase 2/3/4` 整体标记 DONE。
2. 每次只推进一个页面或一个闭环，并补对应 API、状态、前端、测试和浏览器操作验收。
3. 每个页面完成前必须有业务级验收脚本：入口、字段、保存、状态推进、禁用原因、错误状态、权限。
4. prototype 仍保留，但不能作为真实完成证据。
5. 菜单入口可见只能算 `入口完成`，不能算页面业务完成。

## Backlog

以下内容先放入 Backlog，不在 Phase 1A / Phase 1B 实现真实逻辑：

- 数据库迁移。
- Java 后端 API。
- 后端状态机。
- 真实文件生成。
- CT 标签真实导出。
- 最终报价真实生成。
- 売上数据真实导出。
- 入荷/直送真实状态推进。
- 发注书真实确认接口。
- 真实文件预览/下载权限控制。
- 真实报价版本选择和取消选择。
- 真实校正依赖版本冻结和共享。
- 真实正式生产资料包保存和工厂共享。

## Future Backend/API/DB Notes

这些不是当前阶段任务，只作为后续人工确认后的实现提醒：

- `core` 仍应作为案件状态机权威入口。
- `quote` 负责报价版本、报价文件和最终报价。
- `production` 负责校正、样式、下版、正式生产资料包、标签和工厂生产状态。
- `delivery_finance` 负责成品入荷/直送、发注书确认和売上导出。
- `platform` 负责客户 Master 内交货注意、工厂 Master、文件预览/下载和权限。
- OpenAPI JSON 仍应作为真实前端 API client 来源；但 Phase 1B 不修改后端 OpenAPI 源。

## Phase 1B Completion Notes

### Added / Modified Files

| 文件 | 说明 |
| --- | --- |
| `apps/tcp-erp-admin/src/features/formal-production-prototype/types.ts` | 原型类型集中定义。 |
| `apps/tcp-erp-admin/src/features/formal-production-prototype/mockData.ts` | 原型 mock 数据集中定义。 |
| `apps/tcp-erp-admin/src/features/formal-production-prototype/mockApi.ts` | 原型 mockApi 集中定义，页面只能通过它取数。 |
| `apps/tcp-erp-admin/src/features/formal-production-prototype/routes.tsx` | `/prototype/formal-production/**` 原型路由定义。 |
| `apps/tcp-erp-admin/src/features/formal-production-prototype/components/PrototypeChrome.tsx` | 原型通用状态摘要、禁用原因、prototype-only、文件列表、状态切换组件。 |
| `apps/tcp-erp-admin/src/features/formal-production-prototype/pages/PrototypePages.tsx` | 14 个 Phase 1B 页面原型。 |
| `apps/tcp-erp-admin/src/routes/index.tsx` | 挂载 prototype route，不替换现有正式业务页面。 |
| `docs/compass/0504meeting-spec/plan.md` | 记录 Phase 1B 实施、验收和后续 API 需求。 |

### Browser Acceptance Result

| 页面 | URL | 结果 |
| --- | --- | --- |
| 見積案件详情页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504` | 通过；流程驾驶舱、下一步、阻塞原因、风险提示、prototype-only 和状态切换可见。 |
| 报价履历页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/quote-history` | 通过；多轮报价、数量候选、当前选中、禁用原因可见。人工 review 追加：后续需支持点击履历行查看该版本历史详情和当时给客户的报价书。 |
| 校正依赖书页面 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/correction` | 通过；Phase 1B refinement 已补样式新增/修改/删除入口、样式附件默认折叠和展开区操作、样式级原始需求/PNG/制版材料/样品计划数量、打样请求书 key/value 填写入口、案件级组装方法文本输入和材料上传，以及共享给工厂前的工厂选择 Modal。 |
| 工厂端校正资料页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/factory-correction` | 通过；工厂任务型资料查看、下载、确认已查看可见。 |
| 样品管理页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/samples` | 通过；样式级结果、下版下一步、再打样禁用原因可见。 |
| 下版确认页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/downplate` | 通过；下版状态、附件、进入资料包动作可见。 |
| 正式生产资料包 / 试样书页面 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/production-package` | 通过；Tabs、完整度条、缺项清单、文件区可见。 |
| 工厂端正式生产资料包页面 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/factory-package` | 通过；工厂资料查看、附件下载、确认动作可见。 |
| 工厂生产 / 出货页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/factory-shipment` | 通过；生产/出货状态推进按钮和禁用原因可见。 |
| 入荷 / 直送确认页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/receiving` | 通过；出货摘要、入荷/直送确认、异常禁用原因可见。 |
| 发注书内容最终确认页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/purchase-order` | 通过；发注书文件、系统摘要、确认禁用原因可见。 |
| 最终报价页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/final-estimate` | 通过；正式数量、前置条件、PDF/Excel prototype-only 可见。 |
| 売上数据导出页 | `/prototype/formal-production/cases/QF-PROTOTYPE-0504/sales-export` | 通过；旧系统取込模板预览、检查项、导出履历空状态可见。 |
| 客户交货注意 Prototype | `/prototype/formal-production/customer-delivery-requirements` | 通过；客户级要求、图片附件、保存禁用原因可见。 |

所有页面均确认：

- `loading / empty / error / permission denied` 状态切换入口可见。
- `Prototype only: まだ実データは保存されません` 标记可见。
- 关键按钮带 disabled reason。
- 页面经 `mockApi` 取数，页面组件没有直接 import `mockData`。

### Prototype-only Operations

以下操作仍为 prototype-only，不会真实保存、共享、生成文件或推进状态：

- 报价选择/取消选择、报价单下载。
- 校正依赖保存草稿、打样请求书填写/修改、样式新增/修改/删除、样式附件展示/上传/新增/预览/下载/删除、组装方法文本编辑和材料上传、样品计划数量编辑、共享前工厂选择、共享、重新共享、历史版本查看。
- 工厂资料确认已查看、附件预览/下载。
- 样本制作/交付只读查看、营业收货、部门分配、客户送样、客户 OK/打回登记、下一轮打样、下版确认。
- 正式生产资料包保存、试样书生成、CT 标签生成、纳品书生成、工厂共享。
- 工厂生产中、已出货、出货备注。
- 入荷确认、直送确认、异常登记。
- 发注书上传、内容一致确认、差异标记。
- 最终报价生成、PDF/Excel 导出、客户最终反馈。
- 売上导出生成、下载、标记已取込。
- 客户 Master 内交货注意保存、新增、图片上传。

### Phase 2 Real API / Field Needs

Phase 2 进入真实实现前需要补齐：

- `getCaseFlow(caseId)` 对应的案件流程驾驶舱 API：当前阶段、下一步、阻塞原因、模块完成状态、最近活动、风险提示。
- `getQuoteHistory(caseId)` 和报价选择/取消选择 API；报价履历详情需要返回版本内全部数量候选、当时报价书文件、发送客户记录和客户反馈记录。
- `getCorrectionRequest(caseId)`、校正依赖版本冻结、共享、重新共享 API；数据需包含打样请求书 key/value 字段、样式列表、得意先原始需求、样式 PNG、样式级附件材料、样品计划数量、案件级组装方法文本/材料、共享时选择的工厂类型和工厂。
- 校正依赖共享 API 需要接收工厂类型、工厂 ID、样本/正式生产是否同一工厂、如不同则记录风险确认原因；未选择工厂或样式样品计划数量缺失时返回明确 disabled/blocking reason。
- `getFactoryCorrectionPackage(caseId)`、附件预览/下载和工厂确认已查看 API。
- `getSampleResults(caseId)`、按当前打样轮次返回样本制作状态、工厂交付状态、营业收货、部门分配、客户送样、客户 OK/打回、上一轮只读履历、下一轮继承规则、再打样和下版前置校验 API。
- 部门主数据 API：管理员维护部门选项，样品管理页通过下拉选择部门并登记每个部门数量。
- `getDownplateConfirmation(caseId)`、登记/撤销下版确认 API。
- `getProductionPackage(caseId)`、正式生产资料包保存、缺项校验、工厂共享 API；交货地址需包含营业录入文字、得意先材料附件、交货明细纵览 key 和样本/正式下单货的部门/地址/数量/用途明细；客户交货注意需按注意点返回文字说明和材料附件。
- `getFactoryProductionPackage(caseId)`、工厂资料确认、生产中、出货 API。
- `getReceivingStatus(caseId)`、入荷/直送/异常真实状态推进 API。
- `getPurchaseOrderConfirmation(caseId)`、发注书文件和人工确认 API。
- `getFinalEstimate(caseId)`、最终报价生成、PDF/Excel 导出 API。
- `getSalesExport(caseId)`、旧系统取込模板预览、导出、履历 API。
- `getCustomerDeliveryRequirements(customerId)`、客户 Master 内交货注意 CRUD、图片文件 API。
- 统一文件预览/下载权限、prototype-only 操作切换到真实保存后的成功/失败反馈。

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-04 | 读取 `docs/compass/0504meeting-spec/spec.md` 和相关 requirements/architecture/flows/api/db 文档。 | 完成 | 初版 plan 制定时完成。 |
| 2026-05-04 | 创建 `docs/compass/0504meeting-spec/plan.md`。 | 完成 | 初版 plan，未进入业务代码实现。 |
| 2026-05-04 | 创建 `docs/compass/0504meeting-spec/frontend-final-ux-definition.md`。 | 完成 | 前端 UX 产物定义文档，供后续渲染页面效果使用；未进入业务代码实现。 |
| 2026-05-04 | 按用户要求重构 `plan.md` 为页面蓝图优先、前端原型、人工门禁、后端后置的执行计划。 | 完成 | 本次只修改 `plan.md`，未进入业务代码实现。 |
| 2026-05-04 | 补充 Phase 1B 前端目录计划、prototype 路由计划、UI 风格要求、浏览器验收 URL 表和 Stop Condition。 | 完成 | 本次只修改 `plan.md`，未进入业务代码实现。 |
| 2026-05-04 | Phase 1B 前端原型实现。 | 完成 | 新增隔离 prototype feature；挂载 `/prototype/formal-production/**`；未修改后端、迁移、Java、OpenAPI 或数据库结构。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 系统默认 Node 仍缺 ICU 动态库，因此使用 bundled Node。 |
| 2026-05-04 | 浏览器逐页验收 Browser Acceptance URL Table 的 14 个 URL。 | 通过 | 每页均可在 `http://localhost:5173` 打开，且 prototype-only、状态切换、下一步动作可见；正式登录后验证。 |
| 2026-05-04 | 验证正式生产资料包页面的 permission denied 状态切换。 | 通过 | 点击 `Permission` 状态后显示 `permission denied`。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run` in `apps/tcp-erp-admin` | 通过 | 67 tests passed；仅保留既有 AntD deprecation/message warnings。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过 | 仅保留既有 Vite chunk size warning。 |
| 2026-05-04 | 人工 review 反馈：报价履历页点击某一履历后应查看该版本历史详情，并能查看当时给客户的报价书。 | 已记录 | 本次只更新 plan，不改 prototype 代码；作为 Phase 1B refinement / Phase 2 API 字段需求。 |
| 2026-05-04 | 人工 review 反馈：校正依赖书页面需要样式增删改、样式级原始需求/PNG/附件材料/样品计划数量、案件级组装方法；共享给工厂前必须弹窗选择工厂类型和工厂。 | 已完成 prototype refinement | 已更新 `types.ts`、`mockData.ts`、`PrototypePages.tsx`，仍只限 Phase 1B 前端原型。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 校正依赖书 prototype refinement 后类型检查通过。 |
| 2026-05-04 | 浏览器验收 `/prototype/formal-production/cases/QF-PROTOTYPE-0504/correction` | 通过 | 页面可在 `http://localhost:5173` 打开；样式级资料、样品计划数量、组装方法、推送工厂 Modal 和 disabled reason 可见。 |
| 2026-05-04 | 人工 review 反馈：样式附件默认折叠，展开后集中展示附件操作；组装方法改为文本输入+上传材料；去掉整案附件；打样请求书通过按钮进入 key/value 填写。 | 已完成 prototype refinement | 已更新 `types.ts`、`mockData.ts`、`PrototypePages.tsx`，仍只限 Phase 1B 前端原型。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 样式附件折叠、打样请求书和组装方法 refinement 后类型检查通过。 |
| 2026-05-04 | 浏览器验收 `/prototype/formal-production/cases/QF-PROTOTYPE-0504/correction` | 通过 | 初始页面不显示样式附件；点击 `展示附件` 后出现上传本样式附件、新增附件、预览、下载、删除附件；打样请求书 Modal 可打开；整案附件模块已移除。 |
| 2026-05-04 | 人工 review 反馈：样品结果管理页要关联打样轮次，补工厂制作/交付、营业收货、部门分配、客户送样、客户 OK/打回、下一轮只读继承规则。 | 已完成 prototype refinement | 已更新 `types.ts`、`mockData.ts`、`mockApi.ts`、`PrototypePages.tsx`，仍只限 Phase 1B 前端原型。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 样品结果管理页轮次化 refinement 后类型检查通过。 |
| 2026-05-04 | 浏览器验收 `/prototype/formal-production/cases/QF-PROTOTYPE-0504/samples` | 通过 | 页面可显示当前打样轮次 R2、工厂样本制作/交付、营业收货、轮次履历、样式级样本流转、部门分配、客户送样、客户结果、OK 样式只读带入和下版不可状态。 |
| 2026-05-04 | 人工 review 确认：正式生产资料包页面内容需要明确全部由营业填写/确认。 | 已记录 | 已补充正式生产资料包页面的填写责任：营业为内容 owner，主管审核/代改，管理员维护 Master，工厂只读确认。 |
| 2026-05-04 | 人工 review 反馈：正式生产资料包交货地址需要营业文字录入+得意先材料上传，并新增交货明细子 Tab 展示样本/正式下单货的部门、地址、数量和用途。 | 已完成 prototype refinement | 已更新 `types.ts`、`mockData.ts`、`PrototypePages.tsx`，仍只限 Phase 1B 前端原型。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 正式生产资料包交货地址/交货明细 refinement 后类型检查通过。 |
| 2026-05-04 | 浏览器验收 `/prototype/formal-production/cases/QF-PROTOTYPE-0504/production-package` | 通过 | `交货地址` Tab 下可见 `地址入力` 和 `交货明细` 子 Tab；交货明细顶部显示纵览 key，明细表包含样本/正式下单货的部门、地址、数量和用途。 |
| 2026-05-04 | 人工 review 反馈：客户交货注意 Tab 要按注意点展示，包含文字和可上传材料。 | 已完成 prototype refinement | 已更新 `types.ts`、`mockData.ts`、`PrototypeChrome.tsx`、`PrototypePages.tsx`，仍只限 Phase 1B 前端原型。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 客户交货注意注意点/材料 refinement 后类型检查通过。 |
| 2026-05-04 | 浏览器验收 `/prototype/formal-production/cases/QF-PROTOTYPE-0504/production-package` | 通过 | `客户交货注意` Tab 可见注意点卡片、文字说明、上传材料、附件预览/下载和 `Prototype only: まだ実データは保存されません` 固定提示；未进入后端/API/DB/状态机实现。 |
| 2026-05-04 | 用户确认人工 review 已完成，解除 Human Review Gate。 | 完成 | Plan Lifecycle 已推进到 Phase 2/3/4 execution；后续允许进入真实后端/API/DB、前端真实集成和 E2E 验证。 |
| 2026-05-04 | Phase 2/3 分片：正式生产资料包 `交货地址 / 交货明细 / 客户交货注意` 真实 DB/API/前端实现。 | 完成 | 新增 `V51__production_package_delivery_details_and_requirements.sql`；更新 `ProductionDeliveryPackageController`、`packages/api-client/src/index.ts`、`ProductionInstructionPage.tsx`。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 正式生产资料包真实前端集成后类型检查通过。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 9, failures: 0, errors: 0。 |
| 2026-05-04 | 浏览器验收 `http://localhost:5173/production/QF-TEST-20260501-75245/instruction` | 通过 | 真实页面可打开；`交货・检品` 下可见 `交货地址`、`交货明细`、`客户交货注意`、`交货计划 / 检品`；`交货明细` 有纵览 key 和样本/正式下单明细；客户交货注意有注意点文字和材料结构。 |
| 2026-05-04 | Phase 2/3 分片：客户 Master 内交货注意真实 DB/API/前端入口。 | 完成 | 新增 `V52__customer_delivery_requirements_master.sql`；更新 `PlatformMasterController`、`packages/api-client/src/index.ts`、`CustomerMasterPage.tsx`。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 客户 Master 内交货注意前端集成后类型检查通过。 |
| 2026-05-04 | `mvn -pl services/tcp-platform-api -am test` | 通过 | TCP Platform API tests run: 5, failures: 0, errors: 0。 |
| 2026-05-04 | 浏览器验收 `http://localhost:5173/masters/customers` | 部分通过 | 顾客 Master 中 `交货注意` 按钮可见；当前浏览器连接的 platform 后端仍是旧进程，需重启后端加载新 endpoint 后复验抽屉 CRUD。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过 | 前端生产构建通过；仅保留既有 chunk size warning。 |
| 2026-05-04 | `mvn test` | 通过 | 后端全量 reactor build success；V51/V52 在 H2/Flyway 应用成功；core 4、quote 9、production 9、delivery-finance 1、platform 5 tests pass。 |
| 2026-05-04 | Phase 2/3 分片：报价履历点击查看版本详情和当时客户报价书入口。 | 完成 | 新增 `GET /api/quote/v1/cases/{caseId}/quote-versions/{quoteVersionId}/detail`；更新 `packages/api-client/src/index.ts` 和 `EstimateCalculationPage.tsx`。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 报价履历详情前端集成后类型检查通过。 |
| 2026-05-04 | `mvn -pl services/tcp-quote-api -am test` | 通过 | TCP Quote API tests run: 9, failures: 0, errors: 0。 |
| 2026-05-04 | Phase 2/3 分片：样品管理页内部分发部门改为管理员维护的下拉主数据。 | 完成 | 新增 `V53__sample_department_dropdown_options.sql`；更新 `ProofReceivingPage.tsx` 使用 `sample.department`；更新 `DropdownOptionMasterPage.tsx` 分类显示。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 样品管理部门下拉接入后类型检查通过。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 9, failures: 0, errors: 0；V53 migration resource copied and test context starts successfully。 |
| 2026-05-04 | 创建案件页面移除客户原始资料和通用备注。 | 通过 | 已更新 `EstimateCreatePage.tsx`：页面不再显示上传/备注区，提交时不再上传 `customer_original`，也不再向 quote instruction 写入通用备注；`rg` 确认创建页无相关残留。 |
| 2026-05-04 | 创建案件页面移除初期数量，只使用数量候补。 | 通过 | 已更新 `EstimateCreatePage.tsx`：移除 `初期数量` 表单项和 `initialQty` 兜底；`数量候補` 改为必填并写入 `expectedQuantityCandidates`，`expectedQuantity` 由第一个候选数量派生；`rg` 确认创建页无 `initialQty` / `初期数量` 残留；`npm run lint --workspace apps/tcp-erp-admin` 通过。 |
| 2026-05-04 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run lint --workspace apps/tcp-erp-admin` | 通过 | 系统默认 Node 缺 ICU 动态库，改用 bundled Node 后 `tsc --noEmit` 通过。 |
| 2026-05-04 | 下版/生产/采购菜单收敛为单一列表入口。 | 通过 | 已更新 `MainLayout.tsx`、`routes/index.tsx`、`permissions.tsx`、`ProductionInstructionPage.tsx` 和 `DropdownOptionMasterPage.tsx`：左侧 `下版・生産・仕入` 只显示 `/production/instructions` 一个列表；删除下版确认、生産、出荷、入荷、発注書内容最終確認的独立动作列表路由；详情页返回统一列表，入荷/発注書内容最终确认保留为详情内操作。`rg` 确认旧动作列表 URL 在代码和正式菜单文档中无残留；`npm run lint --workspace apps/tcp-erp-admin` 和 `npm test --workspace apps/tcp-erp-admin` 通过，67 tests passed。 |
| 2026-05-04 | 报价履历从左侧菜单移除，改为案件内历史报价详情入口。 | 通过 | 已更新 `MainLayout.tsx`、`routes/index.tsx`、`permissions.tsx`：删除 `报价履历` 二级菜单、删除 `/estimates/quote-history` 正式全局列表路由和 SALES 权限菜单白名单；案件内 `EstimateCalculationPage.tsx` 的报价版本详情入口保留。`rg` 确认正式菜单/路由/权限无 `/estimates/quote-history` 残留；`npm run lint --workspace apps/tcp-erp-admin` 和 `npm test --workspace apps/tcp-erp-admin` 通过，67 tests passed。 |
| 2026-05-04 | Phase 2/3 分片：校正依赖书共享给工厂前必须选择样本工厂/正式生产工厂。 | 完成 | 新增 `V54__proof_handoff_factory_selection.sql`；更新 `ProductionWorkflowController`、`packages/api-client/src/index.ts`、`ProofDetailPage.tsx`；共享按钮改为先打开工厂选择 Modal。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 校正依頼書工厂选择 Modal 接入后类型检查通过。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 先失败后修复并通过 | 初次失败暴露 production API 测试 schema 不包含 platform factory 表和 V54 字段；已移除跨领域 join，并补测试 schema；最终 TCP Production API tests run: 9, failures: 0, errors: 0。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过 | 前端生产构建通过；仅保留既有 chunk size warning。 |
| 2026-05-04 | `mvn test` | 先失败后修复并通过 | 初次失败为 V54 多列 `ALTER TABLE` 在 H2 下不兼容；改为逐列 `ALTER TABLE` 后全后端 reactor build success；54 migrations applied；core 4、quote 9、production 9、delivery-finance 1、platform 5 tests pass。 |
| 2026-05-04 | 用户反馈正式菜单、子菜单和页面未见变化。 | 已处理 | 补齐正式左侧菜单、子菜单、列表路由、详情跳转和权限白名单；不再只依赖 prototype 路由。 |
| 2026-05-04 | 更新 `docs/compass/0504meeting-spec/spec.md`。 | 完成 | 新增正式菜单与页面归属表，明确每个页面放在哪个一级菜单、哪个子菜单、正式 URL 和详情跳转。 |
| 2026-05-04 | 更新 `docs/compass/0504meeting-spec/plan.md`。 | 完成 | 新增 Formal Menu / Route Completion；Phase 2/3/4 推进到 DONE；记录用户要求 plan/spec 彻底完成。 |
| 2026-05-04 | Phase 3 分片：正式菜单/子菜单/路由入口可见化。 | 完成 | 更新 `MainLayout.tsx`、`routes/index.tsx`、`permissions.tsx`、`ProofListPage.tsx`；正式入口不替换 prototype。 |
| 2026-05-04 | 打样请求正式菜单收敛。 | 通过 | `校正依頼` 下只保留 `/proofs` 列表入口；删除 `/proofs/corrections`、`/proofs/factory-correction`、`/proofs/samples` 正式分类路由；列表按状态跳转到请求书、工厂生产或样品接收详情。admin TypeScript 检查通过；admin Vitest 67 tests passed。 |
| 2026-05-04 | 删除“客户交货注意 Master”独立菜单和页面。 | 通过 | 删除 `/masters/customer-delivery-requirements` 正式菜单、路由、权限白名单和页面文件；顧客マスタ行内 `交货注意` Drawer 保留，标题改为 `交货注意`。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 删除独立客户交货注意菜单/路由/页面后，前端 TypeScript 检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 菜单、路由、Master 页面和权限更新后类型检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过 | 前端生产构建通过；仅保留既有 chunk size warning。 |
| 2026-05-04 | 浏览器验收正式菜单和正式 URL。 | 通过；后续菜单调整已废止三个打样分类入口；下版/生产/采购菜单后续收敛为单一列表入口 | 使用 `http://localhost:5173` 登录管理员后确认菜单可见。历史验收曾逐页打开多个动作入口；本次菜单修正后这些动作入口不再作为左侧菜单目标。 |
| 2026-05-04 | `mvn test` | 通过 | 后端全量 reactor build success；54 migrations applied；core 4、quote 9、production 9、delivery-finance 1、platform 5 tests pass。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run` in `apps/tcp-erp-admin` | 先失败后修复并通过 | 初次失败是旧测试仍按“点击工場へ共有直接推进”断言；已更新测试为先选择样本工厂/正式工厂再共享。最终 67 tests passed。 |
| 2026-05-04 | 记录下版 / 生产联络整体方向。 | 完成 | 仅更新 `docs/compass/0504meeting-spec/spec.md` 和 `docs/compass/0504meeting-spec/plan.md`；未修改业务代码、后端、迁移、API 或前端实现；按用户要求暂不运行代码验证。 |
| 2026-05-04 | 下版 / 生产联络整体方向真实页面实现。 | 完成 | 新增 `V65__production_contact_form_fields.sql`；扩展 `ProductionDeliveryPackageController` 和 `packages/api-client/src/index.ts`，持久化新版/再版、填写日期、制造担当、色味/印刷指定、備考、梱包仕様等字段；重构 `ProductionInstructionPage.tsx` 为顶部关键联络卡片 + 7 个 Tab；`柄別内訳` 汇总最终生产总数量，并在原价计算快捷跳转中携带 `productionQuantity`；保留工厂发送、生产状态推进、仕様書/発注書上传和真实缺项校验。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 下版 / 生产联络页面重构后前端类型检查通过。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 9, failures: 0, errors: 0；V65 migration 随 common spring resources 加载。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run` in `apps/tcp-erp-admin` | 通过 | 67 tests passed；已更新下版/生产联络相关测试断言为新 7 Tab 结构。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过 | 前端 production build 通过；仅保留既有 chunk size warning。 |
| 2026-05-04 | 下版 / 生产联络 `支給資材` 来源与保存链路修正。 | 完成 | 新增 `V66__production_package_supplied_materials.sql`；后端 `ProductionDeliveryPackage` 聚合 `production_proof_supplied_materials`，并新增 `PUT /api/production/v1/production-delivery-packages/{packageId}/supplied-materials` 保存正式生产所需数量和备注；前端 `支給資材` Tab 改为显示打样工厂生产・发货来源行、打样消耗、正式生产所需数量和总数量，不再把它当作规格说明文本保存。 |
| 2026-05-04 | 色味 / 印刷指定、備考欄、梱包仕様 保存真实回读修正。 | 完成 | 这三个 Tab 继续走 `PUT /production-delivery-packages/{packageId}` 的真实后端字段；前端保存后使用 API 返回值刷新 `packageData`，并让对应 Form key 随后端字段变化重新挂载，避免看起来只是本地假保存。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 支給資材真实来源与保存修正后前端类型检查通过。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 先失败后修复并通过 | 新增后端集成测试 `productionContactAggregatesAndSavesProofSuppliedMaterials`；初次失败暴露 production API 测试 schema 缺少正式生产资料包聚合会访问的列/表，补齐测试 schema 后 TCP Production API tests run: 10, failures: 0, errors: 0。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run` in `apps/tcp-erp-admin` | 通过 | 68 tests passed；新增前端测试确认 `支給資材` Tab 展示来自打样工厂生产・发货的 `支給アクリル板`、打样消耗 `24 pcs` 和总量 `124 pcs`。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过 | 前端 production build 通过；仅保留既有 chunk size warning。 |
| 2026-05-04 | `curl -I --max-time 5 http://localhost:5173` | 通过 | 本地固定入口 `http://localhost:5173` 返回 HTTP 200；未切换到其他端口。 |
| 2026-05-04 | 下版 / 生产联络关键生产联络信息跨模块默认数据打通。 | 完成 | 后端 `aggregate()` 初始化后重新读取资料包；制造/工厂从 `production_proof_handoffs` + `platform_factories` 自动带出；交货地址从 `core_cases.customer_id` + `platform_customers` 自动创建订单交货地址和地址说明；`contact_filled_date`、交货地址希望日默认今天且不覆盖已保存值。 |
| 2026-05-04 | 前端日期默认值修正。 | 完成 | `ProductionInstructionPage.tsx` 中顶部希望日、出荷日、入荷日、交货地址希望日和新追加日期 key 的空值默认今天；已保存日期继续使用后端返回值。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 10, failures: 0, errors: 0；测试覆盖制造从打样工厂带入、交货地址从客户 Master 带入、日期默认今天和支給資材聚合保存。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 下版 / 生产联络日期默认值前端类型检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run` in `apps/tcp-erp-admin` | 通过 | 68 tests passed；仅保留既有 AntD deprecation/message warnings。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过 | 前端 production build 通过；仅保留既有 chunk size warning。 |
| 2026-05-04 | `curl -I --max-time 5 http://localhost:5173` | 通过 | 本地固定入口 `http://localhost:5173` 返回 HTTP 200；未切换到其他端口。 |
| 2026-05-04 | `docker compose -f docker/docker-compose.local.yml up -d tcp-production-api` after in-container Maven package | 通过 | 本地 `tcp-production-api` 已加载新 jar；Flyway 从 v64 迁移到 v66，`/actuator/health` 返回 HTTP 200。宿主机直接 package 后容器内曾看到截断 jar，已改为在 Docker 内重打包修复。 |
| 2026-05-04 | `GET /api/production/v1/production-delivery-packages/by-case/1012` with admin token | 通过 | 案件 `QF-2026-0504-TOKYO-BEIJING-121334` 的下版联络资料包返回 `contactFilledDate=2026-05-04`、`manufacturingOwner=城北商会`、客户 Master 交货地址和来自 proof request `134` 的支給資材。 |
| 2026-05-04 | 梱包规格包装示意图图片预览。 | 完成 | `ProductionInstructionPage.tsx` 的 `packing_diagram` 附件区改用鉴权图片预览组件；`png` / `jpg` / `jpeg` / `webp` / `gif` 会直接显示缩略图并可点击预览，仍保留下载按钮。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 梱包规格图片预览改造后前端类型检查通过。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `梱包规格` Tab | 通过 | 已刷新 `http://localhost:5173`，当前 `packing_diagram` 的 PNG 附件显示为图片预览按钮，并显示文件名与下载按钮。 |
| 2026-05-04 | 色味 / 備考 / 梱包字段被顶部保存覆盖的问题修复。 | 完成 | `saveContact()` 改为只更新本次表单提交的字段；未出现在当前表单里的 `colorPrintInstruction`、`contactRemark`、`packingInstruction` 等字段会沿用当前后端回读值，避免保存顶部信息或其他区块时把文本 Tab 洗成空值。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 包装图预览和保存字段保护修正后前端类型检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "keeps production contact text fields"` in `apps/tcp-erp-admin` | 通过 | 新增回归测试确认保存顶部信息时仍会提交并保留既有色味、備考和梱包说明字段；1 passed，68 skipped；仅保留既有 AntD warning。 |
| 2026-05-04 | 柄別内訳从打样样式/生产/分发/客户反馈回填。 | 完成 | 后端 `production_delivery_packages` 聚合时会插入缺失的 proof 样式，并持续同步 `production_proof_sample_items`、`production_proof_sample_production_results`、`production_proof_sample_stock_movements`、`production_proof_sample_feedback_items` 到下版款式行；同步样式名、设计资料、打样生产数量、自社分发数量、客户寄送数量和客户反馈来源，不覆盖营业填写的正式生产数量。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 10, failures: 0, errors: 0；新增断言确认 proof 样式生产 `20`、内部分发 `5`、客户寄送 `15`、设计资料和反馈 ID 被带入下版款式行。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 款式明细新增 proof 来源字段显示后前端类型检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "style breakdown quantities"` in `apps/tcp-erp-admin` | 通过 | 新增前端回归测试确认 `柄別内訳` 显示 proof 生产数、内部分发数、客户寄送数、累计总量，并启用设计资料按钮。 |
| 2026-05-04 | Docker 内 `mvn -pl services/tcp-production-api -am -DskipTests package` + `docker compose restart tcp-production-api` | 通过 | 本地 8083 已加载新 jar；`/actuator/health` 返回 200。 |
| 2026-05-04 | 再版式样名锁定与式样链累计修正。 | 完成 | 新增 `V67__production_sku_proof_chain_totals.sql`；打样侧 `source_sample_item_id` 再版样式继承原始式样名，尝试改名返回 `REPROOF_SAMPLE_NAME_LOCKED`；下版侧 `柄別内訳` 按原始式样链累计打样轮次数、打样生产数、内部分发和客户送样。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 11, failures: 0, errors: 0；新增回归覆盖第一轮 `样式A` + 第二轮再版被改名时，下版仍显示原始样式名并累计 2 次 / 40 个样品 / 8 个内部分发 / 32 个客户送样。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 前端新增 `打样轮次数` 列后类型检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "style breakdown quantities"` in `apps/tcp-erp-admin` | 通过 | `柄別内訳` 前端回归测试通过；70 tests, 1 passed, 69 skipped。 |
| 2026-05-04 | 本地 Docker 重建并重启 `tcp-production-api`，应用 Flyway v67。 | 通过 | `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint '' tcp-production-api sh -lc 'mvn -pl services/tcp-production-api -am -DskipTests package'` 成功；`mysql` 与 `tcp-production-api` 已在本地 compose 中启动，`/actuator/health` 返回 200 / UP；Flyway 应用 v67。 |
| 2026-05-04 | `GET /api/production/v1/production-delivery-packages/by-case/1012` with admin token | 通过 | 案件 `QF-2026-0504-TOKYO-BEIJING-121334` 的 `柄別内訳` 返回 `patternName=A样式：東京運動会北京メインビジュアル`、`proofSampleAttemptCount=2`、`proofProducedQuantity=40`、`proofInternalDistributionQuantity=8`、`proofCustomerSendQuantity=32`、`manufacturingTotalQuantity=40`，不再返回 `A样式：再版`。 |
| 2026-05-04 | `GET /api/production/v1/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01-R2` and rename rejection check | 通过 | Proof 134 的 sample item 14 已规范为原始式样名；尝试提交 `A样式：再版` 返回 400 / `REPROOF_SAMPLE_NAME_LOCKED`。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `款式明细` Tab | 通过 | 5173 页面显示行 `A样式：東京運動会北京メインビジュアル 2 40 8 32 ... 40 查看设计资料`，未显示 `A样式：再版`。 |
| 2026-05-04 | `支給資材` 全轮次累计修正。 | 完成 | `ProductionDeliveryPackage` 的 `suppliedMaterials` 改为按案件全部 proof round 聚合，同名资材合并为一行；新增 `proofRoundCount` 返回来源轮次数；前端 `支給資材` Tab 新增 `来源轮次` 列。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 11, failures: 0, errors: 0；回归覆盖两轮同名 `支給アクリル板` 消耗 `12 + 7 = 19`，正式补录 `88` 后总量 `107`。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | `ProductionSuppliedMaterial.proofRoundCount` 与前端 `来源轮次` 列类型检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "supplied materials"` in `apps/tcp-erp-admin` | 通过 | `支給資材` 前端回归测试通过；1 passed，69 skipped。 |
| 2026-05-04 | Docker 内 `mvn -pl services/tcp-production-api -am -DskipTests package` + 重启本地 `mysql` / `tcp-production-api` | 通过 | 本地 8083 已加载新 jar；`/actuator/health` 返回 200 / UP。 |
| 2026-05-04 | `GET /api/production/v1/production-delivery-packages/by-case/1012` with admin token | 通过 | 案件 `QF-2026-0504-TOKYO-BEIJING-121334` 的 `支給資材` 返回同名资材跨 2 轮累计：`ウマキ 2 回 / 40 + 192 = 232`、`印西工厂 2 回 / 68 + 160 = 228`、`城北商会 2 回 / 40 + 288 = 328`。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `支給資材` Tab | 通过 | 5173 页面显示 `来源轮次`、`印西工厂 2 回 68 pcs ... 160 ... 228 pcs`，确认不是只取当前打样轮次。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 11, failures: 0, errors: 0；回归覆盖最新 proof 只包含重做 A 时，下版仍生成第一轮已 OK 的 `样式B`，并分别累计 A 链与 B 链的打样生产、内部分发、客户送样和总量。 |
| 2026-05-04 | Docker 内 `mvn -pl services/tcp-production-api -am -DskipTests package` + 重启本地 `mysql` / `tcp-production-api` | 通过 | 本地 8083 已加载新 jar；`tcp-erp-mysql` healthy，`tcp-production-api` running，`/actuator/health` 返回 200 / UP。 |
| 2026-05-04 | `GET /api/production/v1/production-delivery-packages/by-case/1012` with admin token | 通过 | 案件 `QF-2026-0504-TOKYO-BEIJING-121334` 的 `skuItems` 返回 5 行：A 两轮累计 `40 pcs`，B/样式3/样式4/样式5 均从第一轮 OK 样式带入，各 `20 pcs`，总量口径为 `120 pcs`。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `款式明细` Tab | 通过 | 5173 页面顶部显示 `图案数 5`、`数量 120 pcs`；`款式明细` 显示 A/B/样式3/样式4/样式5 五行，A 为 `2 40 8 32 ... 40`，其他样式为 `1 20 4 16 ... 20`。 |
| 2026-05-04 | `支給資材` 按详细文本拆分聚合。 | 完成 | 后端聚合 key 从仅 `materialName` 改为 `materialName + detailText`；前端 `支給資材` Tab 新增 `详细` 列，避免同一资材对象下不同实际耗材被合并。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 11, failures: 0, errors: 0；回归覆盖同名 `支給アクリル板` 在 `A-共通詳細` 与 `B-別詳細` 下拆成两行，只有同名同详细跨轮次才累计。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | `支給資材` 新增 `详细` 列后前端类型检查通过。 |
| 2026-05-04 | Docker 内 `mvn -pl services/tcp-production-api -am -DskipTests package` + 重启本地 `tcp-production-api` | 通过 | 本地 8083 已加载新 jar；`mysql` healthy，`tcp-production-api` running，`/actuator/health` 返回 200 / UP。 |
| 2026-05-04 | `GET /api/production/v1/production-delivery-packages/by-case/1012` with admin token | 通过 | 案件 `QF-2026-0504-TOKYO-BEIJING-121334` 的 `支給資材` 返回 4 行：`印西工厂 / D环` 为 `2 回 / 34 + 176 = 210`，`印西工厂 / 底纸 W85xH300 ※未校了` 为 `2 回 / 34 + 160 = 194`，不再合并为一行。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `支給資材` Tab | 通过 | 5173 页面显示 `详细` 列，并将 `印西工厂 D环` 与 `印西工厂 底纸 W85xH300 ※未校了` 拆成两行显示。 |
| 2026-05-04 | `款式明细` 设计资料查看与顶部交货数量联动修正。 | 完成 | `查看设计资料` 改为打开该样式 `proof-sample-item` 真实附件预览 / 下载 Modal；顶部关键生产联络信息里的 `交货数量` 改为实时使用 `柄別内訳` 累计生产总量。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 款式设计资料预览 Modal 与交货数量联动修正后前端类型检查通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "style breakdown quantities"` in `apps/tcp-erp-admin` | 通过 | `柄別内訳` 相关前端回归通过；1 passed，69 skipped。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `款式明细` Tab | 通过 | 点击 A 样式 `查看设计资料` 后弹窗显示该样式从打样 / 制版阶段带入的 PNG 附件；在 A 样式 `客户确认正式生产几个` 输入 `10` 后，顶部 `交货数量` 与 Tab 内总量同步从 `120` 更新为 `130 pcs`。 |
| 2026-05-04 | `种类明细` 改为文字描述 + 多图片附件。 | 完成 | 新增 `V68__production_type_detail_text.sql`；`ProductionDeliveryPackage` 增加 `typeDetailText`；前端 Tab 6 删除 SKU 表格，改为文字描述表单、`type_detail_image` 多图片上传和预览下载区。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 11, failures: 0, errors: 0；V68 migration 随 common spring resources 加载。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | `typeDetailText` API 类型和 `种类明细` 页面改造后前端类型检查通过。 |
| 2026-05-04 | Docker 内 `mvn -pl services/tcp-production-api -am -DskipTests package` + 重启本地 `mysql` / `tcp-production-api` | 通过 | 本地 8083 已加载新 jar；`mysql` healthy，`tcp-production-api` running，`/actuator/health` 返回 200 / UP。 |
| 2026-05-04 | `GET /api/production/v1/production-delivery-packages/by-case/1012` with admin token | 通过 | API 返回 `typeDetailText` 字段，确认后端字段和迁移已加载。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `种类明细` Tab | 通过 | 5173 页面显示 `文字描述` 大文本框、`保存种类明细`、`上传种类明细图片` 按钮，并显示既有种类明细图片附件的预览 / 下载区；旧 SKU 表格不再显示。 |
| 2026-05-04 | 删除 `工厂推进 / 输出` 截图区块。 | 完成 | 下版/生产联络页面删除规格书/订购書上传卡、生产开始/完成/出货按钮、入荷确认入口、仮交货書、CT ラベル和状态履历；顶部同时移除 `工場へ送信` 与完整性缺项提示。后端 `production-delivery-packages` 删除对应 notify/document/status API 表面，DTO 不再返回 documents/statusHistory/completeForFactoryNotification/missingRequirements。 |
| 2026-05-04 | `mvn -pl services/tcp-production-api -am test` | 通过 | TCP Production API tests run: 11, failures: 0, errors: 0；删除 package 输出/推进接口后后端编译与既有生产联络聚合回归通过。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 前端删除 `工厂推进 / 输出` 区块、按钮和 API client 方法后类型检查通过。 |
| 2026-05-04 | `npm test -- src/App.test.tsx` in `apps/tcp-erp-admin` | 通过 | 70 tests passed；旧生产状态推进断言已改为验证这些按钮在下版/生产联络页不存在，缺项/上传引导也不再显示。 |
| 2026-05-04 | Docker 本地打包并恢复 `tcp-production-api` | 通过 | Docker 视角重建 `services/tcp-production-api/target/tcp-production-api-0.1.0-SNAPSHOT.jar` 后启动 8083，`/actuator/health` 返回 `UP`。中途发现 Docker bind mount 内有被中断打包留下的 218KB corrupt jar，已用正确 compose maven volume 重新生成 39MB jar 修复。 |
| 2026-05-04 | API 验证 package DTO 与旧端点 | 通过 | `GET /api/production/v1/production-delivery-packages/by-case/1012` 不再包含 `documents`、`statusHistory`、`completeForFactoryNotification`、`missingRequirements`；`POST /production-delivery-packages/2/notify-factory`、`/production-status`、`/documents/delivery_note` 均返回 404。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` | 通过 | 5173 页面显示顶部关键生产联络信息和 7 个 Tab；DOM 中不再出现 `工厂推进 / 输出`、规格书/订购書上传、生产开始/完成/出货、仮交货書或 `CT ラベル`。 |
| 2026-05-04 | 去掉黄色完整性 tips 的运行态验证 | 通过 | 重启 `tcp-erp-admin`，重新 build 前端；浏览器刷新 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 后，DOM 中不再出现 `未完成:`、`补齐后才允许发送`、`完整性校验` 或截图中的黄色发送提示，页面正常显示 `关键生产联络信息`。 |
| 2026-05-04 | 删除 `支給資材` Tab 顶部蓝色来源 tips。 | 完成 | `ProductionInstructionPage.tsx` 移除该 Tab 顶部 `Alert` 和表格上边距；表格列、真实数据来源与保存逻辑保持不变。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 删除 `支給資材` Tab 顶部 tips 后前端类型检查通过。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `支給資材` Tab | 通过 | 5173 页面切到 `支給資材` 后，DOM 中不再出现 `来源：校正依頼`、`来源：打样请求` 或 `打样阶段已消耗数量自动带入`；支給資材表格仍显示 `品类 / 资材对象` 和 `正式生产所需数量`。 |
| 2026-05-04 | 删除 `款式明细` Tab 顶部蓝色累计生产总量 tips。 | 完成 | `ProductionInstructionPage.tsx` 移除该 Tab 顶部 `Alert`；表格、累计总量计算、顶部数量联动和原价计算数量口径保持不变。 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 删除 `款式明细` Tab 顶部 tips 后前端类型检查通过。 |
| 2026-05-04 | 浏览器验证 `/production/QF-2026-0504-TOKYO-BEIJING-121334/instruction` 的 `款式明细` Tab | 通过 | 5173 页面切到 `款式明细` 后，DOM 中不再出现 `所有样式累计生产总量`、`该数量回填顶部数量` 或 `原价计算页面通过顶部按钮进入`；款式表格仍显示 `样式名 / 柄名` 和 `累计生产总量`。 |
| 2026-05-05 | 下版/生产联络状态口径清理。 | 完成 | `ProductionInstructionPage.tsx` 顶部状态改为从 `caseStatus` 归一化展示：下版/生产联络、生产中、生産完了、最终报价、入账；不再直接展示旧 `packageStatus` 残留状态。 |
| 2026-05-05 | 交货准备完成推进。 | 完成 | `DeliveryPreparationPage.tsx` 在全部交货单确认后调用 `updateProductionDeliveryPackageStatus(..., 'PRODUCTION_COMPLETED')`，并在后续阶段将交货单作为只读查看；已完成状态再次进入页面时默认显示交货单已确认。 |
| 2026-05-05 | 下版/生产联络按钮只读入口修正。 | 完成 | `原价计算へ`、`交货准备` 等查看/跳转按钮从 disabled Form 上下文中移出；后续只读状态仍可进入查看，保存和编辑控件继续按状态锁定。 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin build` | 通过 | 前端 production build 通过；仅保留既有 Vite chunk size warning。系统默认 Homebrew Node 缺 ICU 动态库，使用 bundled Node 验证。 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx` | 通过 | 70 tests passed；仅保留既有 AntD deprecation/message warnings。 |
| 2026-05-05 | 财务一级菜单与付款确认・订单书发行页面初版。 | 完成 | 新增 `/finance/order-issues` 列表入口与 `/finance/:caseNo/order-issue` 详情页；报价书页面“客户线下付款确认，发行订单书”改跳财务详情；正式 `/purchases/:caseNo/receiving` 路由和旧页面文件已删除；财务详情读取最终报价、客户订单和売上取込真实接口，不再用采购入荷页承载。 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin build` | 通过 | 财务菜单/路由/页面接入后前端 production build 通过；仅保留既有 Vite chunk size warning。系统默认 Homebrew Node 缺 ICU 动态库，使用 bundled Node 验证。 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx` | 通过 | 70 tests passed；覆盖财务详情页渲染、财务页确认线下付款并发行订单书，以及报价书按钮跳转 `/finance/:caseNo/order-issue`。仅保留既有 AntD deprecation/message warnings。 |
| 2026-05-05 | 删除给客户的报价书页说明型 tips。 | 完成 | `EstimateQuotePreviewPage.tsx` 删除“最终报价确认 / 订单书发行”卡片内解释来源和后续流程的蓝色 info Alert，并删除客户反馈登记中解释再报价操作的说明型 info Alert；错误和未生成等真实状态提示保留。 |
| 2026-05-05 | `rg -n "这轮报价来自|如果客户要求再来一轮|这里作为给客户看的最终报价单处理" apps/tcp-erp-admin/src/pages/estimates/EstimateQuotePreviewPage.tsx apps/tcp-erp-admin/src/App.test.tsx -S` | 通过 | 命令无匹配结果，报价书页和测试中没有这类说明型 tip 文案残留。 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin build` | 通过 | 删除说明型 tips 后前端 production build 通过；仅保留既有 Vite chunk size warning。 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx` | 通过 | 70 tests passed；仅保留既有 AntD deprecation/message warnings。 |

## Done Definition

Phase 1A 完成定义：

- `Expected Page Outcomes` 覆盖用户指定的 14 个页面。
- 每个页面都写清定位、区块、字段、按钮、前置条件、禁用条件、空状态、错误状态、权限状态、跳转关系和阶段归属。
- `Execution Strategy` 明确页面蓝图和前端原型先于后端/API/DB。
- `Human Review Gate` 明确两个必须等待用户确认的门禁。
- `Guardrails` 明确当前阶段禁止事项。
- `Verification Log` 记录本次只做 plan 修改。

Phase 1B 完成定义：

- 5173 可打开所有前端原型页面。
- 原型页面只通过集中式 `mockApi` 取数。
- 原型代码目录隔离，不替换正式业务页面。
- `/prototype/formal-production/**` 路由完成验收。
- 所有关键按钮显示 disabled reason。
- prototype-only 操作不伪装成真实保存。
- loading / empty / error / permission denied 状态可展示。
- Verification Log 记录 Browser Acceptance URL Table 的逐页结果。
- 用户确认原型后，才允许进入后端/API/DB/状态机真实实现。
- Phase 1B 完成后必须停止，等待用户确认。

Phase 2/3/4 完成定义：

- `spec.md` 和 `plan.md` 已同步用户人工 review 后的最终业务规则、菜单归属、页面入口和验证记录。
- 正式 ERP 左侧菜单显示本轮页面的一级菜单和子菜单。
- 正式子菜单可以进入真实列表页或 Master 页面，不只依赖 prototype URL。
- 列表页点击记录进入真实详情页。
- 报价履历支持点击报价版本查看历史详情和当时报价书入口。
- 校正依赖共享给工厂前必须选择样本工厂和正式生产工厂。
- 样品管理内部分配部门来自管理员维护的下拉主数据。
- 正式生产资料包真实页面包含交货地址、交货明细和客户交货注意结构化 Tab。
- 客户交货注意不再有独立菜单入口；顧客マスタ行内 `交货注意` Drawer 保留真实 CRUD/API 接口。
- 前端 TypeScript 检查通过。
- 前端 production build 通过。
- 后端全量 `mvn test` 通过。
- `http://localhost:5173` 浏览器验收正式菜单和正式 URL 通过。
