# Plan: 正式生产资料包・下版生产・交付闭环

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | `docs/compass/formal-production-current-state/spec.md` |
| Target File | `docs/compass/formal-production-current-state/plan.md` |
| Execution Rule | 后续开发必须先读取本 plan 和对应 spec；任何业务规则变化先更新 spec，再更新 plan，最后改代码 |
| Precondition | spec 已在 2026-05-03 按用户实现请求确认为 `ACTIVE` |

## Prompt Intake

| 日期 | Prompt | 处理 |
| --- | --- | --- |
| 2026-05-03 | 用户要求读取 `formal-production-current-state` 的 spec | 已补齐并确认 spec 是正式生产目标态规格 |
| 2026-05-03 | 用户要求继续生成 `plan.md` | 已生成覆盖完整闭环、分阶段落地的 engineering plan |
| 2026-05-03 | 用户要求 plan 也要落地成 `plan.md`，后续开发以 plan 为准 | 本 plan 已落地为后续开发罗盘文件 |
| 2026-05-03 | 用户要求实现本 plan | 已按 ACTIVE spec 推进实现，验证结果记录在本文件 |
| 2026-05-03 | 用户截图反馈 `/production/:caseNo/instruction` 出现 `TCP API request failed: 403` | 已修复本地 Docker 后端旧 jar/迁移加载问题；复验时又发现浏览器旧 token 会触发空体 403，已让 api-client 对认证态空体 403 清 session，并重新登录完成浏览器验收 |
| 2026-05-03 | 用户要求下版/生产联络 UI 拆分，左侧菜单把优先处理项放前 | 已更新 spec 的 Page Skeleton 和验收标准；本 plan 新增 UI 信息架构 slice |
| 2026-05-03 | 用户要求先回退上一版有问题的 UI/菜单修改，再重新调整并完成 plan 剩余内容 | S12 进入返工：撤掉 URL 子路由驱动的大页签方案，改为稳定详情入口 + 页面内阶段工作区；左侧菜单保留业务分组并前置待处理入口 |
| 2026-05-03 | 用户要求修复采购/入荷页刷新后录入数据回空，并询问最终报价单页面是否属于当前 spec/plan | S7 补充回读修复：页面改用列表过滤稳定解析 caseId，表单用已保存确认类型驱动回显；后端读取工厂名优先使用确认记录；最终报价节点仍在 S9 范围内 |
| 2026-05-03 | 用户确认采购/入荷页找不到进入最终报价的下一步，要求执行修复 | S8/S9 交接补强：仕入取込完成时推进案件到 `WAITING_FINAL_ESTIMATE`，采购/入荷详情显示进入最终报价/接单入口，最终报价列表验收该案件可见 |
| 2026-05-04 | 用户要求把最终报价下的下版/生产/出货/采购/発注書最终确认拆成新一级菜单，且只展示列表入口、详情从列表点击进入 | S13 新增菜单 IA 调整：更新左侧菜单、路由列表入口、权限、菜单文档和验证记录 |
| 2026-05-05 | 用户要求交货单导出只保留量产交货单，样本交货单前端先隐藏 | S14 新增交货单导出 UI 收敛：前端隐藏样本交货单入口，默认和下载均使用量产交货单 |
| 2026-05-05 | 用户要求交货地址也隐藏样本交货地址 | S15 新增交货地址 UI 收敛：前端只展示量产交货地址，样本交货地址数据保留但不展示 |
| 2026-05-05 | 用户要求量产交货地址的交货备注附件直接从客户主表获取 | S16 新增客户地址附件贯通：生产页交货地址附件展示合并客户主表收货地址附件和生产地址自身附件 |
| 2026-05-05 | 用户要求交货准备隐藏样本交货单，量产确认无误即可完成 | S17 新增交货准备 UI/完成判定收敛：页面只生成和展示量产交货单，完成判定只看量产交货单确认状态 |
| 2026-05-06 | 用户反馈下版・生産連絡进入最终原价计算并生成最终报价后，报价书页面没有跳转财务的按钮 | S18 新增最终报价到财务交接修复：确保生产最终报价轮次被创建/识别，报价书页显示 `売上計上・入金確認へ` |

## Scope

### Scope In

- 打样全 OK 后创建正式生产资料包。
- 下版・生産連絡升级为正式生产资料包确认入口。
- SKU / 图案明细从打样最后一轮初始化。
- 商品规格、生产路径、交货地址、交货计划、检品设定结构化保存。
- 仕様書、工場発注書、仕入発注書真实保存。
- 工厂整案级生产、完工/质检、出荷、出荷完了。
- 入荷确认或直送・納品確認。
- 発注書内容最终确认。
- 仕入取込、最終見積、顧客発注書受领、売上取込、案件完结动态检查。
- 首页/工作台按阶段展示下一步动作。

### Scope Out

- 不做独立客户门户。
- 不做独立工厂门户。
- 不做完整仓库库存、库位、批次、盘点。
- 不做 SKU 级生产路径。
- 不做真实アラジン API。
- 不做复杂金额自动比对。
- 不保留旧字段、旧路由、旧模板、fallback 或双写兼容路径，除非用户另行明确同意。

## Implementation Slices

| Slice | Status | Modules | 内容 |
| --- | --- | --- | --- |
| S0 Spec/Plan Gate | DONE | docs | spec/plan 已落地，spec 为 `ACTIVE`，plan 进入实现与验证。 |
| S1 Data Model | DONE | `tcp-common-spring` migrations | 新增正式生产资料包、规格、SKU、路线、地址、计划、检品、文件、入荷确认、発注書最终确认等表。 |
| S2 Package Creation | DONE | `tcp-production-api` | 打样样式全部 OK 时创建资料包主记录，并幂等初始化 SKU。 |
| S3 Proof Lock | DONE | `tcp-production-api` | 正式生产资料包存在后，打样请求和反馈写操作返回锁定错误。 |
| S4 Package API | DONE | `tcp-production-api`, `api-client` | 提供资料包聚合查询/保存、文件输出、通知工厂、生产推进 API。 |
| S5 Production Page | DONE | `tcp-erp-admin` | 重构 `/production/:caseNo/instruction` 为资料包结构化确认入口。 |
| S6 Factory Flow | DONE | `tcp-production-api`, admin | 工厂整案推进生产、完工/质检、出荷，并写状态履历。 |
| S7 Receiving / Direct Confirmation | DONE | `tcp-delivery-finance-api`, admin | 入荷確認/直送・納品確認保存真实字段。 |
| S8 Purchase Confirmation / Import | DONE | `tcp-delivery-finance-api`, admin | 発注書最终确认独立保存，仕入取込增加阻断。 |
| S9 Final Quote / Customer Order / Sales | DONE | `tcp-quote-api`, `tcp-delivery-finance-api`, admin | 仕入取込完成后可从采购/入荷详情和最终报价列表进入；最終見積确认后创建顧客発注書/売上取込对象，顧客発注書和売上取込文件真实保存。 |
| S10 Completion / Workbench | DONE | `tcp-core-api`, admin | 案件完结动态检查；列表按阶段 statusGroup 过滤。 |
| S11 Verification | DONE | scripts/tests/browser | 后端 test、前端 typecheck/test/build、正式生产脚本和 5173 浏览器验收完成；全量脚本仅保留历史旧案数据残留风险记录。 |
| S12 UI Information Architecture | DONE | `tcp-erp-admin` | 已回退上一版 URL 子路由 + 大页签方案，重做为稳定详情入口 + 页面内阶段工作区；左侧菜单前置待处理入口，同时保留見積/校正/最終見積/受注・売上等业务分组。 |
| S13 Menu Split: Production / Purchase | DONE | docs, `tcp-erp-admin`, `tcp-core-api` | 将下版・生産連絡、下版確認、生産、出荷、仕入れ（入荷・到着）、発注書内容最終確認从 `最終見積`/`受注・売上` 拆到新一级菜单；详情页只从列表点击进入，并用来源参数维持列表选中态。 |
| S14 Delivery Note Export UI | DONE | `tcp-erp-admin` | 交货单导出页签只保留量产交货单；隐藏样本交货单切换、选择和下载入口。 |
| S15 Delivery Address UI | DONE | `tcp-erp-admin` | 交货地址页签只展示量产交货地址；隐藏样本交货地址卡片。 |
| S16 Customer Address Attachments | DONE | `tcp-erp-admin` | 量产交货地址的附件展示合并客户主表收货地址附件；客户主表新增附件能在下版/生产联络直接看到。 |
| S17 Delivery Preparation Mass Only | DONE | `tcp-erp-admin` | 交货准备页面只处理量产交货单；样本交货单前端隐藏，完成判定只基于量产交货单。 |
| S18 Final Quote Finance Handoff | DONE | `tcp-erp-admin`, `tcp-quote-api` | 下版・生産連絡进入最终原价计算时强制使用生产最终报价轮次；报价书页和后端统一识别生产最终报价并显示/执行売上計上・入金確認入口。 |

## API / Type Changes

- 新增正式生产资料包聚合类型：`ProductionDeliveryPackage`。
- 新增结构化子对象类型：`ProductionSkuItem`、`ProductionProductSpecification`、`ProductionRoute`、`ProductionDeliveryAddress`、`ProductionDeliveryPlan`、`ProductionDeliveryPlanItem`、`ProductionInspectionPlan`、`ProductionDeliveryDocument`。
- 新增 production API：
  - `GET /api/production/v1/production-delivery-packages/by-case/{caseId}`
  - `POST /api/production/v1/production-delivery-packages/{packageId}/initialize-skus`
  - `PUT /api/production/v1/production-delivery-packages/{packageId}`
  - `PUT /api/production/v1/production-delivery-packages/{packageId}/specification`
  - `PUT /api/production/v1/production-delivery-packages/{packageId}/route`
  - `PUT /api/production/v1/production-delivery-packages/{packageId}/sku-items`
  - `PUT /api/production/v1/production-delivery-packages/{packageId}/addresses`
  - `PUT /api/production/v1/production-delivery-packages/{packageId}/delivery-plans`
  - `PUT /api/production/v1/production-delivery-packages/{packageId}/inspection`
  - `POST /api/production/v1/production-delivery-packages/{packageId}/documents/{documentType}`
  - `POST /api/production/v1/production-delivery-packages/{packageId}/notify-factory`
  - `POST /api/production/v1/production-delivery-packages/{packageId}/production-status`
- 调整 delivery-finance API：
  - 入荷确认/直送确认保存真实字段。
  - 発注書内容最终确认保存数量/金额一致、差异说明、确认人、确认时间。
  - 仕入取込检查最终确认，完成后推进案件到待最終見積。
  - 売上取込文件由后端生成。

## Verification Log

| 时间 | 命令/验收 | 结果 |
| --- | --- | --- |
| 2026-05-03 | `mvn -q -pl services/tcp-production-api,services/tcp-delivery-finance-api,services/tcp-core-api,services/tcp-quote-api -am test` | 通过；覆盖 core/quote/production/delivery-finance 和 H2 迁移兼容 |
| 2026-05-03 | `node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 |
| 2026-05-03 | `node ../../node_modules/vitest/vitest.mjs run` in `apps/tcp-erp-admin` | 通过，63 tests passed；仅保留既有 AntD deprecation/message context warnings |
| 2026-05-03 | `node ../../node_modules/vite/bin/vite.js build` in `apps/tcp-erp-admin` | 通过；仅保留 Vite chunk size warning |
| 2026-05-03 | Docker 容器视角内 package 并重启 `tcp-core-api`、`tcp-quote-api`、`tcp-production-api`、`tcp-delivery-finance-api`，再检查 health | 通过；本地 MySQL Flyway repair 后迁移到 V49，8081/8082/8083/8084 health 均为 UP |
| 2026-05-03 | `curl` 验证 `http://localhost:5173/api/production/v1/production-delivery-packages/by-case/1010`、`/api/files`、`/api/platform/v1/masters/factories` | 通过；资料包、业务文件、工厂主数据经 5173 代理均返回 200 |
| 2026-05-03 | `bash scripts/check-formal-production-flow.sh QF-TEST-20260501-75245` | 通过；`errors=0 warnings=0` |
| 2026-05-03 | `bash scripts/check-formal-production-flow.sh` | 当前迭代样例已通过；全量扫描仍检出历史旧案 `QF-2025-00568` 有 2 条非本轮数据残留错误：未最终确认発注書前已仕入取込、売上取込缺后端生成文件 |
| 2026-05-03 | `bash scripts/check-quote-proof-flow.sh QF-TEST-20260501-75245` | 通过；`errors=0 warnings=1`，仅剩既有样品库存移动 warning |
| 2026-05-03 | 浏览器验收 `http://localhost:5173/production/QF-TEST-20260501-75245/instruction` | 通过；刷新旧登录态后无 403，正式生产资料包真实加载，URL 保持稳定；左侧 `処理待ち` 前置且原业务分组保留，页面内阶段工作区和 SKU 明细可切换 |
| 2026-05-03 | `node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过；采购/入荷页回读修复后类型检查通过 |
| 2026-05-03 | `node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "purchase receiving"` in `apps/tcp-erp-admin` | 通过；覆盖入荷保存和返回页面后已保存值仍可见 |
| 2026-05-03 | `mvn -q -pl services/tcp-delivery-finance-api -am test` | 通过；delivery-finance 后端基础测试通过 |
| 2026-05-03 | 浏览器验收 `http://localhost:5173/purchases/QF-TEST-20260501-75245/receiving` | 通过；重新登录后页面回读工厂、出荷日、入荷日、数量 999、OK、备注、入荷済み、発注書 CONFIRMED |
| 2026-05-03 | `node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过；采购/入荷到最终报价入口和 core 完结 API 路径调整后类型检查通过 |
| 2026-05-03 | `node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "purchase\\|final estimate\\|completes the case"` in `apps/tcp-erp-admin` | 采购入口跳转、最终报价列表等 5 条通过；`completes the case` 在默认 5 秒超时 |
| 2026-05-03 | `node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "completes the case" --testTimeout=15000` in `apps/tcp-erp-admin` | 通过；单测耗时约 4.6 秒，默认 5 秒超时在本机有抖动 |
| 2026-05-03 | `node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx` in `apps/tcp-erp-admin` | 通过，67 tests passed；仅保留既有 AntD warnings |
| 2026-05-03 | `mvn -q -pl services/tcp-core-api,services/tcp-quote-api -am test` | 通过；core 完结检查路径和 quote 最终报价工作台补位逻辑通过 |
| 2026-05-03 | `mvn -q -pl services/tcp-delivery-finance-api -am test` | 通过；customer order / sales import 补位逻辑通过 |
| 2026-05-03 | Docker 容器视角内 package 并重启 `tcp-delivery-finance-api`，再检查 `http://localhost:8084/actuator/health` | 通过；8084 health 为 UP，Flyway 当前版本 V50 |
| 2026-05-03 | `curl` 验证 `QF-TEST-20260501-75245` 对应 case 1010 的 `customer-orders`、`sales-imports`、`final-estimate`、`completion-checks` | 通过；缺失的顧客発注書/売上取込占位对象已自动创建，最终报价返回数量 999，案件状态为 `WAITING_FINAL_ESTIMATE` |
| 2026-05-03 | 浏览器验收 `http://localhost:5173/purchases/QF-TEST-20260501-75245/receiving` -> `最終見積・受注へ進む` | 通过；采购/入荷页回读已保存数据和仕入伝票，按钮启用，点击后进入 `/final-estimates/QF-TEST-20260501-75245`，无 JSON 解析错误 |
| 2026-05-03 | 浏览器验收 `http://localhost:5173/final-estimates` 和 `/final-estimates/QF-TEST-20260501-75245` | 通过；列表显示该案件为待最终报价，详情显示案件号、客户、商品、最终数量 999、采购已导入、销售未导入，页面无 JSON 解析错误 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过；本机默认 Node 缺失 ICU 动态库，因此使用 Codex bundled Node 验证 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx -t "renders route\|production packages visible\|final estimate\|purchase"` in `apps/tcp-erp-admin` | 通过；22 passed / 45 skipped，仅保留既有 AntD warning |
| 2026-05-04 | `mvn -q -pl services/tcp-core-api -am test` | 通过；覆盖新增 `productionPending` 和 `shipmentPending` statusGroup 所在 core 查询层 |
| 2026-05-05 | `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` | 通过；交货单导出 UI 收敛后前端类型检查通过 |
| 2026-05-05 | 浏览器验证 `http://localhost:5173/production/DEMO-20260505-002/instruction` 的 `交货单导出` 页签 | 通过；样本交货单切换、样本交货单数量、下载全部/当前样本交货单入口均不可见，只保留 `下载量产交货单` |
| 2026-05-05 | `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` | 通过；交货地址 UI 收敛后前端检查通过 |
| 2026-05-05 | 浏览器验证 `http://localhost:5173/production/DEMO-20260505-002/instruction` 的 `交货地址` 页签 | 通过；只显示 `量产部分：客户的交货地址`，不显示 `样本交货：` 卡片，地址类型也不暴露样本交货选项 |
| 2026-05-05 | `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` | 通过；客户主表收货地址附件合并展示后前端检查通过 |
| 2026-05-05 | 浏览器验证 `http://localhost:5173/production/DEMO-20260505-002/instruction` 的 `交货地址` 页签 | 通过；量产地址显示 `交货备注附件 1 件`，附件来自客户主表收货地址；样本交货地址仍未显示 |
| 2026-05-05 | `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` | 通过；交货准备量产-only 调整后前端检查通过 |
| 2026-05-05 | 浏览器验证 `http://localhost:5173/production/DEMO-20260505-002/delivery-preparation` | 通过；页面不显示样品/样本交货单入口，只显示 `量产交货单 1 张` 和 `量产交货单确认时间`，下载全部按钮为 `下载全部量产交货单` |
| 2026-05-06 | `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` | 通过；最终报价到财务交接前端类型检查通过 |
| 2026-05-06 | `mvn -q -pl services/tcp-quote-api -am test` | 通过；修复 V59/V60/V62/V63/V78/V80/V81 迁移的 H2 兼容 SQL 后 quote-api 测试通过 |
| 2026-05-06 | `mvn -q -pl services/tcp-quote-api -am package -DskipTests` in Docker workspace + restart `docker-tcp-quote-api-1` | 通过；quote-api 本地容器重启后 `http://localhost:8082/actuator/health` 返回 UP；本地 MySQL 仅 repair 已应用迁移的 checksum 元数据以匹配等价 SQL |

## Acceptance Mapping

- A-001 至 A-003：由 S1/S2 验证资料包创建、case 关联、幂等唯一。
- A-004 至 A-020：由 S4/S5 验证下版・生産連絡页面和资料包结构化保存/输出。
- A-008 至 A-013：由 S6/S7/S8 验证工厂推进、入荷/直送确认、発注書最终确认和仕入取込限制。
- A-028：由 S9 验证顧客発注書和売上取込。
- A-029：由 S14 前端 lint 和 5173 浏览器页签验收确认。
- A-030：由 S15 前端 lint 和 5173 浏览器页签验收确认。
- A-031：由 S16 前端 lint 和 5173 浏览器页签验收确认。
- A-032：由 S17 前端 lint 和 5173 浏览器页签验收确认。
- A-033：由 S18 前端 lint、quote-api 测试和本地 quote-api 容器重启确认；从生产联络入口进入时会创建/复用带生产最终报价标识的报价轮次，报价书页按该标识显示 `売上計上・入金確認へ`。
- A-016：由 S10 验证案件完结动态检查。
- A-020：由 S1-S10 代码审查确认页面、接口、表名、流程节点不以线下资料页作为命名边界。
- A-021 至 A-022：由 S12 验证下版・生産連絡分阶段布局和左侧菜单优先级。
- A-023：由 S12 前端测试/浏览器验收确认菜单保留业务分组且无重复 key 警告。
- A-024 至 A-025：由 S8/S9 修复和浏览器验收确认采购/入荷详情可进入最终报价，最终报价列表可见待最終見積案件。
- A-026 至 A-028：由 S13 菜单拆分、列表路由来源参数、前端 typecheck 和 route/purchase/final-estimate 相关测试确认。

## Assumptions

- 后续开发以 `docs/compass/formal-production-current-state/spec.md` 和本 `plan.md` 为唯一业务罗盘。
- 本 plan 覆盖完整闭环，但实现按 slices 分阶段推进。
- 本地前端验收固定使用 `http://localhost:5173`。
- 一期只使用 `apps/tcp-erp-admin`。
- 箱贴标签一期先输出表格文件；固定打印尺寸仍保留在 spec Open Questions。
- 直送最终客户页面文案默认采用 `直送・納品確認`。
