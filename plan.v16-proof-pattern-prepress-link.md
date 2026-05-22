# ExecPlan：V16 校正パタン语义收束与制版登录直达

状态：Done
负责人：Codex
创建日期：2026-05-22
最后更新：2026-05-22

## 目标

把 V7 / V14 / V15 已实现但前端表达仍混乱的校正流程收束成用户确认后的清晰模型：

- 校正阶段只有一个业务对象：`校正パタン`。
- `柄` 在校正阶段只存在于图片、附件和文本说明中，不作为最终 `柄別` 结构化对象维护。
- 每一轮新校正都展示并锁定上一轮校正パタン，只允许本轮新增校正パタン。
- `部分OK / NG` 的文本说明要在切回历史轮次和新一轮锁定区中清楚展示，用来说明哪些图案 OK、哪些图案 NG、原因和改法。
- 営業点击 `制版へ送信` 后弹出内部系统链接，提示营业把该链接发送给制版；制版人员用自己的账号登录后，直接跳转到该校正轮次的制版处理页面。
- 系统内文件继续走 ERP / MinIO 文件体系，不默认引入外部网盘、外部 token、公开 MinIO URL 或客户门户。
- 校正依頼書模板按品类展示得更像真实业务，内置アクリル、缶バッジ、シール等多套示例模板；模板内容可用于演示，但不得作为生产页面 fallback 业务数据。

## 非目标

- 不新增客户门户、独立工厂门户或外部匿名访问链接。
- 不把 MinIO 原始访问 URL 直接暴露给制版或工厂。
- 不做外部邮件发送集成；本版只生成可复制的内部登录直达链接。
- 不把校正阶段的图案文本拆成最终 `柄別` 明细表。
- 不改变下版后 `production_sku_items` 作为正式 `柄別` / SKU 草稿的定位。
- 不做“成功缓存并跳过业务写入”的幂等逻辑。

## 触发来源

用户在 2026-05-22 对日文原文重新解释并确认：

- 校正阶段只有 `校正パタン` 一个业务概念。
- 校正パタン里可以通过图片、文件和文本看出 A柄、B柄、C柄等图案。
- 新一轮校正必须展示并锁定上一轮校正パタン，只能新增本轮校正パタン。
- `部分OK / NG` 的原因应该在切到上一轮时、以及第二轮页面中的锁定历史区清楚展现。
- 制版应使用自己的账号登录系统；営業送制版后前端弹出一个内部链接，由营业发送给制版，制版登录后直达该校正轮次页面。
- 暂不考虑外部网盘，系统文件使用现有 MinIO/ERP 文件能力。
- 现有第三步“制版确认资料”和第四步“制版共享工厂”的前端表达没有按该方案做好，需要记录并一起收束。
- 用户进一步追问工厂相关按钮边界：当前系统里既有选择工厂，也有工厂开始制造；需要明确工厂到底看到哪些资料、制版对校正パタン上传什么、客户原始需求和校正パタン分别由営業还是制版上传、工厂选择在再校正中是否要体现、由谁选择以及选择后如何展示。

## 调研记录

- 已读取 `product.md`、`plan.md`、`PLANS.md`，确认本次属于 ProductPlanGate 下的新 version ExecPlan。
- 已读取 `plan.v7-correction-pattern-handoff.md`，确认历史版本已把校正阶段从 `柄別` 改为 `パタン`，但前端仍把客户原稿、制版资料和パタン编辑混在同一块。
- 已读取 `plan.v14-proof-pattern-confirmation-gap-closure.md`，确认再校正应全量带入上一轮パタン并锁定，当前轮只通过新增パタン表达变化。
- 已读取 `plan.v15-proof-category-request-handoff.md`，确认商品タイプ模板和制版资料确认门槛已落地，但制版登录直达链接和第三/第四步页面表达仍不足。
- 已检查 `ProductionWorkflowController`：`send-prepress` 已推进到 `PLATEMAKING_IN_PROGRESS`，但返回值没有前端可展示的制版直达链接。
- 已检查 `ProofDetailPage`：`制版へ送信` 只提示成功，没有弹出可复制的内部链接；`顧客原稿・校正パタン` 区块把历史锁定、本轮新增、客户原稿、制版资料放在一起，语义不够清晰。
- 已检查 `ProofReceivingPage`：反馈文本已支持 `OK / 部分OK / NG`，但历史轮次和新一轮锁定区对“不过原因”的展示还不够作为业务证据。
- 已检查 `ProofFactoryPage`：工厂页已有制版资料确认状态显示，但制版确认资料和共享工厂这两步在前端体验上还不够像一个清楚的制版工作台。
- 已确认当前问题不是单纯按钮文案，而是角色责任边界不清：営業负责客户输入和校正依頼，制版负责把客户输入转成工厂可制作的校正资料，工厂只应看到制作校正サンプル所需资料和被选中的工厂信息。

## 已确认决策

- 校正阶段 UI 只使用 `校正パタン` 作为业务对象名称；避免在校正阶段把 `柄別` 当作结构化入口。
- `柄` 只在校正反馈文本中出现，例如“ A柄 OK、B柄 NG、B柄青味が強いので再校正”。
- 再校正页面必须分成“前回までの校正パタン（ロック済み）”和“今回追加する校正パタン”。
- 锁定历史パタン要展示文件、判定、通過図案 / 未通過理由 / 変更点、补足说明，不能只显示一个锁定提示。
- 営業送制版后弹出内部系统链接，不生成外部公开链接。
- 制版用户点击链接后，如果未登录，先走系统登录；登录成功后回到该校正轮次的制版处理页面。
- 制版处理使用独立视图，例如 `/proofs/:proofNo/prepress`，不让制版进入営業完整大页面后自行找按钮。
- 工厂处理使用独立视图，例如 `/proofs/:proofNo/factory`，制版点击 `工場へ共有` 后弹出工厂内部链接，工厂登录后直接进入工厂处理页。
- 两次交接模式保持一致：営業点击 `制版へ送信` 弹制版内部链接；制版点击 `工場へ共有` 弹工厂内部链接；链接都要求对应账号登录后访问。
- 本版先不接外部网盘；校正资料上传走当前 ERP 文件接口和 MinIO 存储。
- 品类模板可以是演示级真实感内容，但必须作为模板主数据/seed 管理，不在生产页面硬编码 mock。
- 営業上传的是客户原始资料和校正目的说明：客户原稿、客户需求、参考图、校正依頼書字段、各校正パタン的客户侧说明。
- 制版上传的是制版处理后的校正パタン资料：工厂可用于制作样品的 PDF/AI/画像等设计资料，以及必要的制版备注。
- 工厂看到的是已共享给工厂的校正轮次资料：校正依頼書、被选中的工厂、当前轮需要制作的校正パタン、制版上传的样品制作资料、数量/発送指示；不应看到未共享、未确认或与当前工厂无关的资料。
- 工厂独立页只表达“校正サンプル制作”，不得回到旧的 `工場生産・発送` 概念；校正工厂页也不维护 `支給資材`，支給資材继续属于正式生产指示 / 原価計算来源链路。
- 校正样品阶段不记录“制作/生产了多少”的 production result；不得保留 `production-result` API、`productionResult` DTO、`proof_produced_quantity` 正式生产字段、校正生产样品数列或对应测试 fixture。工厂只登记校正サンプル送付记录，営業侧登记受入/配布/客户反馈。
- `校正依頼書` 営業页不得再混入制版资料、工厂共享、制版资料确认、サンプル受領・仕分け、通用校正资料或案件级原稿桶等跨角色 / 跨对象旧块；営業页只保留依頼書、前回までの锁定パタン、今回の可编辑パタン和送制版动作。顾客原稿资料只能通过依頼書字段附件或具体校正パタン资料维护。
- 再校正新增的校正パタン是本轮的新容器，不会把上一轮的 `顧客原稿 / 依頼内容` 和 `制版デザイン / 工場制作資料` 复制成可编辑内容；它应引用一个或多个前回パタン作为改版元，并在本轮重新维护差分说明和本轮资料。
- 前回パタン的两个资料区在再校正页面中作为只读参考展示；本轮新增パタン的 `顧客原稿 / 依頼内容` 由営業维护，`制版デザイン / 工場制作資料` 由制版维护。
- 工厂选择责任：営業在校正依頼阶段初选或沿用案件默认工厂；制版在资料确认阶段最终确认样品制作工厂和量产工厂，必要时可以调整，但必须记录理由并展示给営業。
- 再校正的工厂选择默认继承上一轮样品工厂和量产工厂，并在本轮制版处理区显式展示继承来源；如果本轮换工厂，由制版或管理者修改并填写变更理由。
- `选择工厂` 与 `工厂开始制造` 是两个不同动作：前者发生在工厂共享前，用于确定样品/量产工厂；后者发生在工厂共享后，由工厂用户进入页面登记制作结果和発送结果。
- `校正パタン` 的新增责任：営業可新增客户侧パタン草稿，制版在制版处理阶段补充/上传对应的制版资料；制版不得悄悄改写営業填写的客户需求文本。
- 再校正新增パタン的资料处理：前端提供 `前回パタンを参照して追加`；新增行显示“改版元”。客户没有新文件时，営業只填写本轮変更点并引用前回資料；制版仍需要上传或确认本轮用于工厂制作的资料。
- `サンプル提出不要` 的再校正パタン仍作为本轮记录存在，但不进入工厂制作对象；制版资料区可只保留差分说明或修正版文件。
- 一个校正パタン允许多个制版上传文件版本，页面必须标出最新 / 使用中版本，避免工厂误拿旧文件。
- 再校正新增パタン不强制绑定前回パタン作为改版元，但强提示；如果是全新案，则允许不绑定并要求填写理由 / 変更点。

## 需要用户确认的关键取舍

- 是否批准 V16 从 `Awaiting Confirmation` 进入 `In Progress` 开始实施。
- 无。

## 未决问题

- 如果后续要自动发邮件给制版，需新建版本确认 SMTP、模板、发送记录和重发规则。
- 如果后续要外部协力制版无账号访问，需新建版本确认临时链接、有效期、权限、审计和文件访问边界。

## 范围

### 范围内

- 新增或调整校正依頼書品类模板种子，使アクリル、缶バッジ、シール模板在前端看起来像不同品类的实际依頼書。
- 重排 `ProofDetailPage` 的校正パタン区域：
  - 历史轮次 / 前回パタン锁定区。
  - 本轮新增パタン编辑区。
  - 顧客原稿资料只在依頼書字段附件或本轮校正パタン资料内出现，不再保留案件级原稿上传卡片。
  - 制版资料不在営業校正依頼書页展示，统一进入制版独立视图。
  - 新增パタン的改版元引用和本轮差分说明。
- 在锁定历史パタン中展示上一轮的判定、部分OK/NG文本、补足说明和附件。
- 営業点击 `制版へ送信` 后弹出内部链接，可一键复制。
- 前端新增 / 调整制版独立视图路由，支持登录后回到该校正轮次的制版处理页。
- 制版点击 `工場へ共有` 后弹出工厂内部链接，可一键复制。
- 前端工厂独立视图支持登录后回到该校正轮次的工厂处理页。
- 制版处理区明确展示：
  - 校正依頼書。
  - 本轮校正パタン资料。
  - ERP/MinIO 中的客户原稿附件。
  - 営業上传的客户原始需求与制版上传的工厂制作资料分区。
  - 样品工厂 / 量产工厂选择、继承来源和变更理由。
  - `資料確認済みにする`。
  - `工場へ共有`。
- 工厂页面明确展示：
  - 当前轮次与被共享状态。
  - 样品制作工厂 / 量产工厂信息。
  - 当前轮需要制作的校正パタン，不包含历史锁定パタン作为生产对象。
  - 制版上传给工厂制作校正サンプル的资料。
  - 営業填写的校正依頼書中与制作有关的字段。
  - 工厂校正サンプル制作完了、送付记录和差戻し入口；不维护“制作数 / 废弃数 / 制作日”旧 production result。
- 保留现有状态机：営業送制版 -> 制版处理 -> 制版资料确认 -> 工厂共享 -> 工厂制作校正サンプル。
- 更新相关前端测试、必要的后端 DTO/API 返回字段、文档和验证记录。

### 范围外

- 外部网盘 URL、密码、有效期和文件清单结构化。
- 公开文件访问链接。
- 客户在线确认。
- 下版后正式 `柄別` 生产资料页面重构。
- 远端部署。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 与 master plan 更新 | 文件 diff review | Done |
| M2 | 校正パタン前端语义重排与历史原因展示 | `npm --workspace apps/tcp-erp-admin test -- --run` | Done |
| M3 | 制版直达链接、登录回跳和制版处理区 | 前端测试 + 浏览器验证固定 `http://localhost:5173` | Done |
| M4 | 品类模板种子补强与页面验收 | 后端测试 / 迁移 diff review | Done |
| M5 | 构建、diff review、验证记录回填 | build、`git diff --check` | Done |

## 进度记录

- 2026-05-22：创建 V16 ExecPlan，记录用户对 `校正パタン`、历史锁定、制版登录直达链接和 MinIO/ERP 文件边界的确认；状态为 `Awaiting Confirmation`，等待用户批准进入实现。
- 2026-05-22：补充并确认角色边界：営業上传客户原始需求，制版上传工厂可制作的校正パタン资料；工厂看到共享后的校正依頼書、当前轮校正パタン、制版资料和工厂选择；再校正默认继承工厂选择但需支持展示和记录变更理由。
- 2026-05-22：补充并确认再校正新增パタン规则：前回パタン的客户资料区和制版资料区均只读展示；本轮新增パタン引用改版元并维护本轮差分，営業维护客户侧说明/文件，制版维护本轮工厂制作资料；若 `サンプル提出不要`，该パタン不进入工厂制作对象。
- 2026-05-22：用户确认采用独立视图：営業送制版后弹制版内部链接，制版登录后进入制版处理页；制版共享工厂后弹工厂内部链接，工厂登录后进入工厂处理页。
- 2026-05-22：用户批准执行 V16，状态进入 `In Progress`；开始实现 revision source 字段、制版独立页、工厂独立页整理和登录 next 回跳。
- 2026-05-22：完成实现：新增 `revision_source_sample_item_id`、制版独立视图 `/proofs/:id/prepress`、登录 `next` 回跳、営業送制版/制版送工厂内部链接弹窗、工厂页制作对象过滤与最新制版资料标记；状态进入 `Done`。
- 2026-05-22：本地验收时用户指出校正工厂页仍残留旧的 `工場生産・発送`、`支給資材` 和“パタン別サンプル制作結果 / 制作数”表达；已按 V16 语义删除営業/受入页旧工厂入口，工厂独立页改为 `工場校正サンプル制作`，移除校正工厂页支給資材编辑块，并全链路删除校正样品 production result 旧逻辑。
- 2026-05-22：将“已确认的新逻辑必须删除旧逻辑，不允许改名/隐藏/保留存量能力”的长期规则写入根目录 `AGENTS.md`，覆盖前端、API client、后端 endpoint/DTO/service、状态门槛、数据库迁移、测试 fixture 和计划文档。
- 2026-05-22：按用户继续指出的 `校正依頼書` 页新旧逻辑融合问题，重排営業校正依頼書页：移除制版资料展示、工厂共享提示、制版资料确认、サンプル受領・仕分け入口和通用 `校正資料` 卡片；历史パタン与本轮パタン分卡展示，本轮 Form 只保存当前可编辑パタン。
- 2026-05-22：用户指出管理员操作校正时仍需要看到所有角色视图和按钮；已补充管理员专用校正视图切换器，在 `校正依頼書`、`制版処理`、`工場校正サンプル制作`、`サンプル受入・仕分け` 四个页面间直达切换，同时保留各业务动作的状态机 disabled 判定，不把旧生产逻辑重新引入。
- 2026-05-22：用户在制版处理页指出按钮过多导致“上传完资料后不知道点哪一个”；已将管理员四视图入口从横排按钮改为 `管理者ページ切替` 下拉，并把制版页上传资料后的主动作 `資料確認済みにする` 设为当前可执行时的主按钮，下一步仍是确认后启用 `工場へ共有`。
- 2026-05-22：用户进一步确认管理员也不应一次性看到所有流程按钮；已把管理员入口定位为“查看页面切换”，未到达的 `制版処理` / `工場校正サンプル制作` / `サンプル受入・仕分け` 在下拉里置灰。制版页流程动作改为串行：资料未确认时只显示 `資料確認済みにする`，确认后才显示 `工場へ共有`，工厂共享后才显示工厂制作页入口。
- 2026-05-22：用户指出 `工場へ共有` 和 `工場校正サンプル制作ページ` 不应拆成两个按钮；已合并为一个动作：制版点击 `工場へ共有` 选择工厂并确认后，系统直接进入该校正轮次的工厂制作视图，不再弹复制链接窗口，也不再在制版页头保留第二个跳转按钮。

## 验证记录

- 2026-05-22：`mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` 通过，26 tests。
- 2026-05-22：`npm --workspace apps/tcp-erp-admin test -- --run` 通过，69 tests。
- 2026-05-22：`npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：`git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：浏览器固定入口 `http://localhost:5173` 验证了未登录访问 `/proofs/PR-2025-00128/prepress` 会跳到 `/login?next=...`；当前本机 8085 platform API 未响应，登录后的真实 API 页面流转由前端集成测试覆盖。
- 2026-05-22：针对验收反馈最终重新执行 `npm --workspace apps/tcp-erp-admin test -- --run`，通过 69 tests。
- 2026-05-22：针对验收反馈最终重新执行 `npm --workspace apps/tcp-erp-admin run build`，通过；保留既有 Vite chunk size warning。
- 2026-05-22：浏览器固定入口 `http://localhost:5173/proofs/PR-2025-00128/factory` 验证：页面显示 `工場校正サンプル制作`，且 DOM 不再包含 `工場生産`、`工場生産・発送`、`生産・発送`、`支給資材`、`工場処理ページ`。
- 2026-05-22：`git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：`mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` 重新通过，26 tests；后端已删除校正样品 production result 写入 API 和 DTO。
- 2026-05-22：`rg` 验证业务代码、测试代码和 API client 不再包含 `proof_produced_quantity`、`proofProducedQuantity`、`productionResult`、`production-result`、`ProofSampleProductionResult`、`SaveSampleProductionResult`、`校正生産サンプル数`、`パタン別サンプル制作結果`、`保存制作数` 等旧逻辑关键词；仅历史 migration V41/V67 记录曾创建过旧表/旧列，V97 负责从最终 schema 删除。
- 2026-05-22：浏览器固定入口 `http://localhost:5173/proofs/PR-2025-00128/factory` 验证：页面不再包含 `パタン別サンプル制作結果`、`保存制作数`、`制作数`、`廃棄数`、`制作日`、`支給資材`。
- 2026-05-22：`npm --workspace apps/tcp-erp-admin test -- --run` 重新通过，69 tests；测试同步改为确认再校正详情页显示锁定历史和本轮パタン区，且不再在営業页显示复制来的制版 / 校正 PDF 文件。
- 2026-05-22：`npm --workspace apps/tcp-erp-admin run build` 重新通过；保留既有 Vite chunk size warning。
- 2026-05-22：`git diff --check` 重新通过；仅输出 Windows CRLF 提示。
- 2026-05-22：`rg` 验证 `ProofDetailPage` 不再包含 `工場共有前`、`制版デザイン資料`、`未アップロード制版`、`サンプル受領・仕分け`、`工場共有`、`制版資料確認`、`prepressDesignFiles`、`proof-sample-prepress-assets`、`校正資料`；仅送制版弹窗说明保留 `制版処理ページ` 链接描述。
- 2026-05-22：浏览器固定入口 `http://localhost:5173/proofs/PR-2025-00128` 验证：页面包含 `校正依頼書`、`今回の校正パタン（顧客原稿 / 依頼内容）`、`制版へ送信`，且不包含 `制版デザイン資料`、`工場共有`、`制版資料確認`、`サンプル受領・仕分け`、`校正資料`。
- 2026-05-22：最终关键字复查发现后端状态履历仍残留 `工場生産・発送完了`；已改为 `校正サンプル制作完了`，并将 API client / 工厂页内部方法名从 `Production` 语义改为 `ProofFactorySampleWork`。用户进一步确认工厂是否登记送付不应阻止制作完了；`factory-complete` 不再检查 sample shipment。
- 2026-05-22：最终重新执行 `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test`，通过 26 tests。
- 2026-05-22：最终重新执行 `npm --workspace apps/tcp-erp-admin test -- --run`，通过 69 tests。
- 2026-05-22：最终重新执行 `npm --workspace apps/tcp-erp-admin run build`，通过；保留既有 Vite chunk size warning。
- 2026-05-22：最终 `rg` 验证业务代码、测试代码、API client、proof 前端和正式生产页中不再包含 `proof_produced_quantity`、`proofProducedQuantity`、`productionResult`、`production-result`、`ProofSampleProductionResult`、`SaveSampleProductionResult`、`パタン別サンプル制作結果`、`保存制作数`、`工場生産・発送`、`completeProofFactoryProduction`、`completeFactoryProduction`。
- 2026-05-22：最终 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：按用户截图确认并删除 `校正依頼書` 営業页的案件级 `顧客原稿 / 入稿資料` 卡片；同步删除该页对 `case` `customer_original` 文件的读取、上传函数和空状态文案。
- 2026-05-22：按 browser skill 复测继续清理制版独立页残留的案件级 `案件顧客原稿資料` 区域；制版页不再读取 `case` 文件桶，只显示校正依頼書、本轮校正パタン和制版/工厂制作资料。`sampleDesign` 依頼書字段统一显示为 `顧客原稿添付`，并通过 V96/V98 迁移强制清理模板字段和已保存依頼書字段标签。
- 2026-05-22：修复営業页当前校正パタン的 `アップロード PNG/PDF` 静默失败问题：文件选择后同步拦截 Ant Design Upload 默认流程，由页面显式执行“必要时先保存当前パタン -> 上传顧客原稿資料 -> 回写 customerFileId -> 刷新预览”，并补充失败提示；新增前端回归测试覆盖该上传链路。
- 2026-05-22：针对本地验收仍出现 `Failed to fetch`，确认 `/api/files/upload` 带 token 直连可 200，问题来自本地 Vite dev server host/HMR 与 API proxy 不稳定；已将 `apps/tcp-erp-admin/vite.config.ts` 默认 API host 改为 `http://127.0.0.1`，并固定 dev server / HMR host 为 `localhost`，同时重启 5173。
- 2026-05-22：针对继续上传时报 `HTTP 413`，确认后端平台文件服务 multipart 默认限制过小；已将 `tcp-platform-api` 默认 `spring.servlet.multipart.max-file-size` / `max-request-size` 提高到 100MB，并在 API client 中把 413 显示为明确的“ファイルサイズが大きすぎます”提示。
- 2026-05-22：重新执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，69 tests；`npm --workspace apps/tcp-erp-admin run build` 通过，保留既有 Vite chunk size warning。
- 2026-05-22：`rg` 验证 `ProofDetailPage` 不再包含 `caseFiles`、`customerOriginalFiles`、`uploadProofFile`、`顧客原稿 / 入稿資料`、`アップロード原稿資料`、`listBusinessFiles('case')` 等案件级原稿桶入口；`customer_original` 只保留在パタン附件兼容识别中。
- 2026-05-22：浏览器固定入口 `http://localhost:5173/proofs/PR-2025-00128` 验证：`顧客原稿 / 入稿資料`、`アップロード原稿資料` 和案件级空状态文案均不再显示。
- 2026-05-22：browser skill 固定入口复测 `http://localhost:5173/proofs/PR-2025-00128`、`/proofs/PR-2025-00128/prepress`、`/proofs/PR-2025-00128/factory`：営業页显示 `校正依頼書`、`今回の校正パタン（顧客原稿 / 依頼内容）`、`制版へ送信`；制版页显示 `営業依頼内容（顧客原稿 / 依頼内容）` 和 `今回の校正パタン / 制版デザイン・工場制作資料`；工厂页显示 `工場校正サンプル制作`、`校正依頼書`、`工場制作資料`、`校正サンプル送付登録`。三页均不再显示 `顧客原稿 / 入稿資料`、`案件顧客原稿資料`、`アップロード原稿資料`、`顧客原稿 / 校正資料`、`工場生産・発送`、`支給資材`、`パタン別サンプル制作結果`、`制作数`、`廃棄数`、`制作日`。
- 2026-05-22：browser skill 复测已截图留存；浏览器控制台仅见既有 Ant Design static message warning 与 Vite HMR localhost/127.0.0.1 websocket warning。
- 2026-05-22：再次执行 `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` 通过，26 tests。
- 2026-05-22：再次执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，69 tests。
- 2026-05-22：再次执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：再次执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：修复 `アップロード PNG/PDF` 后重新执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，70 tests；新增 `uploads customer artwork from the current proof pattern`。
- 2026-05-22：修复 `アップロード PNG/PDF` 后重新执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：修复 `アップロード PNG/PDF` 后重新执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：重启并修复 Vite 本地代理后，以登录 token 通过 `http://localhost:5173/api/files/upload` 上传 probe 文件返回 200；随后删除 probe 文件记录。
- 2026-05-22：Vite host/proxy 修复后再次执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，70 tests。
- 2026-05-22：Vite host/proxy 修复后再次执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：Vite host/proxy 修复后再次执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：multipart 限制修复后重新打包 `mvn -pl services/tcp-platform-api -DskipTests package` 通过；本地 8085 已使用新 jar 启动。
- 2026-05-22：multipart 限制修复后，以登录 token 通过 `http://localhost:5173/api/files/upload` 上传 2MB PNG probe 返回 200；随后删除 probe 文件记录。
- 2026-05-22：multipart 限制修复后再次执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，70 tests。
- 2026-05-22：multipart 限制修复后再次执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：multipart 限制修复后再次执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：管理员校正视图切换器修复后执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，72 tests；新增覆盖管理员可见四个校正角色视图、普通营业不可见管理员切换器。
- 2026-05-22：管理员校正视图切换器修复后执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：管理员校正视图切换器修复后执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：browser skill 固定入口 `http://localhost:5173/proofs/PR-TC002TE-01` 验证：管理员在 `校正依頼書` 页可见 `校正依頼書`、`制版処理`、`工場校正サンプル制作`、`サンプル受入・仕分け` 四个切换按钮；点击可进入 `/prepress`、`/factory`、`/receiving`，对应页面仍显示同一组管理员入口。
- 2026-05-22：按钮整理后重新执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，72 tests。
- 2026-05-22：按钮整理后重新执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：按钮整理后重新执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：browser skill 固定入口 `http://localhost:5173/proofs/PR-TC002TE-01/prepress` 验证：制版页头部不再横向显示四个管理员页面按钮，而是显示单个 `管理者ページ切替: 制版処理` 下拉；制版主动作区保留 `資料確認済みにする` 与 `工場へ共有` 的先后关系。
- 2026-05-22：串行动作与未到达页面置灰修复后重新执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，72 tests；测试覆盖未到达的工厂页/受入页在管理员下拉中置灰。
- 2026-05-22：串行动作与未到达页面置灰修复后重新执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：串行动作与未到达页面置灰修复后重新执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：合并 `工場へ共有` 与工厂页跳转后重新执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，72 tests；测试覆盖选择工厂并共享后直接进入 `/proofs/:id/factory`。
- 2026-05-22：合并 `工場へ共有` 与工厂页跳转后重新执行 `npm --workspace apps/tcp-erp-admin run build` 通过；保留既有 Vite chunk size warning。
- 2026-05-22：合并 `工場へ共有` 与工厂页跳转后重新执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：browser skill 固定入口 `http://localhost:5173/proofs/PR-TC002TE-01/prepress` 验证：页面保留 `管理者ページ切替`，不再显示 `工場校正サンプル制作ページ` 第二按钮。
- 2026-05-22：用户确认工厂未登记送付也应允许点击 `校正サンプル制作完了`；后端删除 `FACTORY_COMPLETION_NOT_READY` / `factoryCompletionNotReady`，`factory-complete` 只要求当前状态为 `PROOF_SAMPLE_IN_PROGRESS`，不再检查 sample shipment。
- 2026-05-22：针对工厂制作完了门槛重新执行 `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` 通过，26 tests。
- 2026-05-22：重新打包并重启本地 `tcp-production-api` 8083；本地 Docker MySQL schema 补齐 V96/V97/V98 并修正 Flyway 本地历史后，正常启动显示 `Successfully validated 98 migrations`。
- 2026-05-22：browser skill 固定入口 `http://localhost:5173/proofs/PR-TC002TE-01/factory` 验证：点击 `校正サンプル制作完了` 后不再出现“工場での校正品制作または発送が未完了です。”错误，后端状态推进为 `PROOF_SAMPLE_RECEIVING`，页面进入样品反馈/受入阶段。
- 2026-05-22：重新执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：用户指出 `登録営業有効サンプル` 中 `パタンA / 可分配 0 件` 与上方 `工場→営業 5` 打架；确认这是文案/计算语义混用。已把该受领登记下拉改为 `工場→営業 5 件 / 未登録 5 件`，默认数量只填未登记受领数量；`可分配` 继续只表示受领后可用于客户/内部配布的残数。
- 2026-05-22：同步收紧后端 `SALES_EFFECTIVE_RECEIVE` 校验：若存在工厂→営業送付记录，营业有效样品登记不可超过未登记送付数量；若工厂完全没有登记送付，仍允许营业手工登记实际受领，不把送付记录变成完了/受领硬门槛。
- 2026-05-22：针对 `登録営業有効サンプル` 修复重新执行 `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` 通过，27 tests。
- 2026-05-22：针对 `登録営業有効サンプル` 修复重新执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，72 tests；`npm --workspace apps/tcp-erp-admin run build` 通过，保留既有 Vite chunk size warning。
- 2026-05-22：重新打包并重启本地 `tcp-production-api` 8083；browser skill 固定入口 `http://localhost:5173/proofs/PR-TC002TE-01/receiving` 验证 `登録営業有効サンプル` 下拉显示 `パタンA / 工場→営業 5 件 / 未登録 5 件`，不再显示 `可分配 0 件`。
- 2026-05-22：重新执行 `git diff --check` 通过；仅输出 Windows CRLF 提示。
- 2026-05-22：用户指出 `サンプル配布 / 発送` 中输入 6 件后点击 `配布記録を保存` 没有反应，且数量不应大于已登记的営業有效样品/営業配布可能残数；前端补充提交前校验和 API 错误提示，超过残数时显示 `営業配布可能残数 X 件以内で入力してください`，不再静默失败。
- 2026-05-22：针对配布数量校验重新执行 `npm --workspace apps/tcp-erp-admin test -- --run` 通过，72 tests；`npm --workspace apps/tcp-erp-admin run build` 通过，保留既有 Vite chunk size warning；`git diff --check` 通过，仅输出 Windows CRLF 提示。
- 2026-05-22：browser skill 固定入口 `http://localhost:5173/proofs/PR-TC002TE-01/receiving` 验证：在 `サンプル配布 / 発送` 的 `パタンごと数量` 输入 `6` 并点击 `配布記録を保存` 后，页面显示 `営業配布可能残数 5 件以内で入力してください`。

## Diff Review 清单

- 范围符合用户 2026-05-22 确认的业务解释。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock/fallback 业务数据。
- 没有未批准的兼容路径。
- 没有绕过状态机。
- 没有直接暴露 MinIO 原始访问 URL。

## 结果

已实施。V16 已把现有校正实现从“字段已具备但前端认知混乱”收束为清晰的 `校正パタン` 工作台、制版登录直达交接流程和工厂制作独立视图。
