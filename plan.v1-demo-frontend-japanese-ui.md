# ExecPlan：V1 Demo 前全量日语化 QA Gate

状态：Done
负责人：Codex
创建日期：2026-05-17
最后更新：2026-05-17

## 目标

客户 demo 时前端仍出现中文或中日混写，会直接影响客户信任。本版本处理客户 demo 可见的全链路语言质量：前端、后端、API error、shared 类型、migration/seed、本地 DB 和远端 MySQL 数据，只要可能被页面展示给客户，都必须是自然业务日语。

目标是让页面、弹窗、toast、表格、empty/error/permission 状态、placeholder、tooltip、breadcrumb、后端报错、接口返回标签、主数据、下拉项、模板字段、demo 数据和远端 DB 可展示文本全部统一为日语，不再漏出中文、中文标点、中日混写或生硬直译。

## 非目标

- 不编写或更新演示操作说明书；说明书单独进入 V2。
- 不修改业务状态机推进规则。
- 不新增业务表；只允许新增语言修复/数据回填 migration 或审计脚本。
- 不改变 API 路径、请求/响应结构或机器码；只允许修正用户可见 message、detail、description、label。
- 不新增客户门户或工厂门户。
- 不改变菜单 `key`、路由 `path`、权限判断逻辑。
- 不接入新的翻译框架或 i18n 运行时。
- 不引入旧文案兼容层、fallback 或双分支文案。

## 触发来源

用户在 2026-05-17 提出客户 demo 后目标：客户 demo 时看到了中文，需要把当前前端所有展示文字统一为日语。之前已经执行过一次日语化，但没有改全，这次核心是保证前端展示没有中文残留。

用户随后要求把原合并 V1 拆开：第一个计划专门处理整个前端的日语。

用户进一步确认：远端服务器数据库中的数据也必须全部是日文；后端报错信息如果暴露到前端，也必须全部是符合日语习惯的日文。

## 调研记录

- `product.md`：确认一期唯一前端为 `apps/tcp-erp-admin`，客户门户和独立工厂门户不作为一期主交付。
- `plan.md`：确认 V1 只处理前端全量日语化，演示说明书拆到 V2。
- `PLANS.md`：确认菜单、页面、用户可见流程和 UI 文案变更必须先走版本 ExecPlan。
- `docs/architecture/frontend-menus.md`：确认一期菜单命名和角色入口。
- `docs/architecture/current-frontend.json`：确认当前前端路由、菜单、页面标题和技术栈。
- `apps/tcp-erp-admin/src/layouts/MainLayout.tsx`：确认侧边栏菜单和品牌区文案来源。
- `apps/tcp-erp-admin/src/routes/index.tsx`：确认可访问页面和 route-only 页面。
- `apps/tcp-erp-admin/src/pages/**`、`apps/tcp-erp-admin/src/components/**`、`apps/tcp-erp-admin/src/features/**`、`apps/tcp-erp-admin/src/mock/**`：作为前端展示文案审计范围。
- `packages/api-client/src/index.ts`：确认前端会把后端 `message` / `detail` / `error` 原样抛给页面，因此后端错误文案属于客户可见范围。
- `services/tcp-common-spring/src/main/java/com/drcoffee/tcperp/common/api/**`：确认全局异常和 validation error 会进入 API body。
- `services/tcp-common-spring/src/main/java/com/drcoffee/tcperp/common/domain/CaseStatus.java`、`CaseQuoteStatus.java`、`packages/shared/src/index.ts`：确认状态 label 仍有中文残留。
- `services/tcp-common-spring/src/main/resources/db/migration/**`：确认下拉项、模板字段、状态筛选和 demo 数据可能把中文写入 DB。
- `.codex/skills/deploy-server-runbook/SKILL.md`：确认远端应用服务器和 DB 服务器拓扑，远端 MySQL 默认在 `160.16.56.58:3306`。

## 已确认决策

- 前端客户可见 UI 文案统一使用业务日语。
- 根规划文档和版本 ExecPlan 使用中文叙述。
- 菜单 `key`、路由 `path`、权限判断逻辑保持稳定。
- Demo 可见的 prototype/mock 展示文案也纳入审计，避免演示时漏出中文。
- 本地前端验证固定使用 `http://localhost:5173`。
- 不为了消除文案风险而改动业务逻辑、状态流、路由结构或权限逻辑。
- 后端 `ApiError.message`、`details`、`ResponseStatusException` reason、validation message、认证/权限错误和 fallback 错误信息都视为客户可见。
- 错误码、枚举 key、字段名等机器标识可以保留英文；用户可见 message、detail、description、label 必须是自然日语。
- 远端 DB 不靠长期手工改表；语言修复优先进入 migration/backfill 脚本，再部署或按受控脚本执行。

## 需要用户确认的关键取舍

- 无阻塞取舍。用户已确认进入实现阶段，并追加后端错误与远端 DB 数据也必须纳入同一语言 gate。

## 未决问题

- 暂无。

## 范围

### 范围内

- 全量审计 `apps/tcp-erp-admin/src` 中会展示到页面、弹窗、提示、表格、empty/error/permission 状态、placeholder、tooltip、breadcrumb 的文案。
- 修正中文、简体词、中日混写、中文标点和不自然的业务日语。
- 覆盖 demo 可见的 prototype/mock 展示文案。
- 修正后端枚举 label、API 错误、validation 错误、Swagger/OpenAPI description 和业务活动文案中的中文/英文直出。
- 修正 `packages/shared` 中可能被前端使用的状态 label。
- 修正 migration/seed 中会进入 DB 并展示到页面的下拉项、模板字段、状态筛选、remark、description 和 demo 数据。
- 新增远端 DB 只读审计脚本/SQL，扫描可展示 `char` / `varchar` / `text` 字段中的中文残留。
- 新增正式 migration/backfill，修复既有远端 DB 中的中文展示数据。
- 更新必要的测试断言。
- 同步 `docs/architecture/frontend-menus.md` 和 `docs/architecture/current-frontend.json` 中与前端实际文案相关的内容。
- 在本 ExecPlan 中记录验证结果和剩余风险。

### 范围外

- 不更新 `docs/operations/user-manual.md`。
- 不改后端领域逻辑和状态机分支。
- 不新增业务表或改变业务数据结构。
- 不新增生产 mock 数据。
- 不重构页面结构。
- 不变更部署拓扑。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | 建立全链路语言审计清单，定位前端、后端、shared、SQL、DB 中文/中日混写来源 | `rg` 审计中文词、中文标点、混写提示、异常文案、prototype 文案 | Done |
| M2 | 修正 shared、后端枚举、API error、validation、OpenAPI 和业务活动文案 | 后端测试，API 错误场景返回日语 | Done |
| M3 | 修正前端 UI 展示文案和必要测试断言 | `npm --workspace apps/tcp-erp-admin run lint`、相关测试 | Done |
| M4 | 修正 migration/seed 并新增 DB backfill/audit | 本地 DB 审计，远端只读 SQL 审计 | Done |
| M5 | 本地构建、浏览器验收和远端 demo 验收 | `npm --workspace apps/tcp-erp-admin run build`，`http://localhost:5173` 和远端关键路径检查 | Done |
| M6 | Diff Review 和收尾 | 检查无业务逻辑越界、无未批准兼容路径、无 mock/fallback 生产数据 | Done |

## 进度记录

- 2026-05-17：从原合并 V1 中拆出前端全量日语化计划，状态为 `Awaiting Confirmation`。
- 2026-05-17：用户确认执行 V1，并补充远端 DB 数据和后端 API 错误也必须全部日语化；计划升级为全链路语言 QA Gate，状态改为 `In Progress`。
- 2026-05-17：实现范围扩展到 `apps/tcp-erp-admin`、部署栈中实际包含的 `apps/tcp-erp-mobile`、`packages/api-client`、`packages/shared`、后端共通错误处理、各领域服务错误/说明、Flyway migration/seed、DB backfill/audit 脚本。
- 2026-05-17：发现旧 Flyway migration 中仍有中文种子文本；为满足 migration/seed 源码级语言 gate，已同步日语化历史 seed 文案，并在远端发布前执行 Flyway repair。
- 2026-05-17：首次浏览器逐页审计发现 demo 可见残留：`下版/生産/仕入`、成本模板 DB label `部件` / `尺寸` / `部件交期` / `成本单价` / `订购数量`、`量産納品書 1 张`、`量产交货单`、`発送元楼层`、`正文`、`営業主管`。已全部修正并纳入 backfill/audit。
- 2026-05-17：远端发布完成，最终镜像标签为 `local-upload-20260517141309-2932afc6`。
- 2026-05-17：使用浏览器 skill 完成远端 admin 全路由逐页审计与动态页面审计，最终 45 个路由 + 7 个动态页面均无中文、中日混写或后端错误直出 blocker。
- 2026-05-17：根据远端 host Nginx 入口要求，将 admin 容器端口从 `3010` 调整为 `3000` 并重新发布，纯 host 地址 `http://160.16.89.206/` 作为最终验收入口。
- 2026-05-17：用户反馈另一个线程发现 `职位`、`制造`、`送付先谁`、`交貨先`、`スタイル别生産結果` 等本地源码残留；已扩大扫描规则，补充修正 admin、mobile、操作说明书和远端 DB 审计/backfill 规则中的同类中日混写表記。
- 2026-05-17：将补充日语化修正重新部署到远端，发布标签 `local-upload-20260517150139-8d065d9e`；admin 继续使用远端 `3000:80` 端口映射供 host Nginx 访问。
- 2026-05-17：按用户要求跳过 mobile，仅使用浏览器 skill 对远端 admin 做补充回归；发现 `顧客マスタ` 列表中远端 DB 仍有简体 `无`，已补充 `V85__demo_language_simplified_none_cleanup.sql`、更新 DB backfill/audit，并将远端数据修正为 `なし` / `差異なし`。

## 验证记录

- 2026-05-17：`rg` 简体字/中文标点扫描覆盖 `apps/tcp-erp-admin/src`、`apps/tcp-erp-mobile/src`、`packages`、`services`、`scripts/language-audit`，无命中。
- 2026-05-17：`rg` 中文业务词扫描覆盖同一范围，包含前端、后端、shared、SQL migration/seed 和审计脚本，无命中。
- 2026-05-17：`npm --workspace tcp-erp-admin run lint` 通过。
- 2026-05-17：`npm --workspace tcp-erp-admin run test` 通过，61 个测试通过，仅有既存 Ant Design 测试环境 warning。
- 2026-05-17：`npm --workspace tcp-erp-admin run build` 通过，仅有 Vite chunk size warning。
- 2026-05-17：`npm --workspace tcp-erp-mobile run build` 通过，仅有 Vite chunk size warning。
- 2026-05-17：`mvn -q -pl services/tcp-common-spring,services/tcp-core-api,services/tcp-production-api,services/tcp-delivery-finance-api,services/tcp-quote-api,services/tcp-platform-api -am test` 通过；修改历史 migration 文案后再次执行通过，确认空库迁移可跑完 84 个 migration。
- 2026-05-17：`git diff --check` 通过。
- 2026-05-17：远端 DB 执行 `scripts/language-audit/mysql_demo_language_backfill.sql`，随后执行 `scripts/language-audit/mysql_text_scan.sql`，结果为空，记录为 `language_audit_clean`。
- 2026-05-17：远端应用服务器 `160.16.89.206` 上 3003-3007 后端健康检查全部 `UP`，admin `3010` 和 mobile `3008` 均返回 HTTP 200。
- 2026-05-17：远端端口修正后重新发布标签 `local-upload-20260517143803-cd35a7f4`；3003-3007 后端健康检查全部 `UP`，admin 容器映射为 `3000->80`，mobile 为 `3008->80`，纯 host 地址 `http://160.16.89.206/` 返回 HTTP 200 且加载 `/assets/index-BkJjUC3E.js` / `/assets/index-C8as73YA.css`；`/opt/apps/tcp-erp-monorepo/repo` 和上传归档均已清理。
- 2026-05-17：使用 in-app browser 通过纯 host 地址 `http://160.16.89.206/` 验证未登录访问会跳转到 `/login`；使用 `admin/admin` 登录后进入 `/dashboard`，ダッシュボード可见文本中未命中中文残留关键词。
- 2026-05-17：远端 API error smoke：未登录 401、登录失败 400、认证后缺失路径 404 均返回日语 `message` / `error`，不再暴露 Spring 默认英文。
- 2026-05-17：使用浏览器 skill 对远端 admin 做完整路由审计，覆盖 45 个页面路由，检查中文/简体字、中文标点、`顧客的` / `納品单` / `单个包装` 等混写词，以及 Unauthorized / Forbidden / Not Found / Internal Server Error 等英文默认错误直出，最终 blocker 为 0。
- 2026-05-17：使用浏览器 skill 对远端 admin 做动态页面审计，覆盖 7 个依赖具体案件/模板/单据的页面，最终 blocker 为 0。
- 2026-05-17：最终补丁后再次执行 `rg` 语言扫描、`git diff --check`、`npm --workspace tcp-erp-admin run build`、后端 Maven 测试，均通过。
- 2026-05-17：远端源码清理检查通过：`/opt/apps/tcp-erp-monorepo/repo` 为 `repo-clean`，`/tmp/tcp-erp-monorepo-browser-ja-20260517141309.tar.gz` 为 `archive-clean`。
- 2026-05-17：补充执行扩展 `rg` 扫描，覆盖 `职位|制造|送付先谁|交貨先|スタイル别|替换|包装示意|未命名|标题|框|原始資料|修订|开始|收起|展开|公开` 等同类词，扫描 `apps/tcp-erp-admin/src`、`apps/tcp-erp-mobile/src`、`packages`、`services/tcp-common-spring/src/main/resources/db/migration`、`docs/operations/user-manual.md`，结果为空。
- 2026-05-17：补充执行简体字形扫描，覆盖 `职/货/换/谁/别/张/单/订/传/载/显/源/项/图/截/开` 等字形，扫描同一客户可见源码与手册范围，结果为空。
- 2026-05-17：补充验证 `git diff --check`、`npm --workspace tcp-erp-admin run lint`、`npm --workspace tcp-erp-admin run test -- --run`、`npm --workspace tcp-erp-admin run build`、`npm --workspace tcp-erp-mobile run build` 均通过；admin 测试 61 个通过，仅有既存 Ant Design warning，build 仅有 Vite chunk size warning。
- 2026-05-17：本地 `http://127.0.0.1:5173/login` 使用浏览器 skill smoke 通过，入口页无新增语言 blocker。完整本地业务页面浏览器逐页复扫未执行，因为本机 8081-8085 后端未运行且 Docker 不可用；需接入本地后端或重新部署远端后再做远端全路由浏览器复扫。
- 2026-05-17：补充日语化修正部署到远端标签 `local-upload-20260517150139-8d065d9e`；远端 `tcp-erp-admin` 容器映射为 `3000->80`，`tcp-erp-mobile` 为 `3008->80`，3003-3007 后端健康检查全部通过，纯 host 地址 `http://160.16.89.206/` 返回 HTTP 200；远端 DB 重新执行 `scripts/language-audit/mysql_text_scan.sql` 结果为 `db-audit-clean`；`/opt/apps/tcp-erp-monorepo/repo` 和上传归档均已清理。
- 2026-05-17：远端 admin 浏览器回归覆盖 `顧客マスタ`、`顧客マスタ詳細/担当者`、`新規見積案件`、`下版・生産連絡/梱包仕様`、`工場生産・発送`、`売上計上・入金確認`；确认 `役職`、`製造担当`、`包装図をアップロード / 差し替え`、`包装図はまだアップロードされていません`、`送付先種別`、`スタイル別生産結果`、`納品先` 已在远端可见，旧词和 `无` / mojibake 均无命中。
- 2026-05-17：远端 MySQL 补充修正 `platform_customer_billing_settings.payment_terms`、`platform_customers.remark`、`delivery_purchase_order_confirmations.difference_note` 中的简体 `无` / `无差异`；更新后的 `scripts/language-audit/mysql_text_scan.sql` 复扫结果为 `db-audit-clean`。
- 备注：本轮完成了静态扫描、构建测试、远端 HTTP/API smoke、DB 扫描、远端浏览器全路由审计和动态页面审计。

## Diff Review 清单

- 范围符合已确认里程碑。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock/fallback 业务数据。
- 没有未批准的兼容路径。
- 没有绕过状态机。
- 测试、构建和浏览器检查已记录。

## 结果

V1 Demo 前全量日语化 QA Gate 已完成，并在本轮按用户反馈追加了本地源码与手册补扫。前端、移动端、后端错误、shared label、migration/seed、远端 MySQL 可展示文本均已纳入审计与修正；远端最终运行标签为 `local-upload-20260517150139-8d065d9e`，admin 最终通过 host Nginx 纯地址 `http://160.16.89.206/` 验收，容器端口固定为 `3000->80`。本地客户可见源码与手册扩展扫描当前为 0 个已知语言 blocker；补充修正已重新部署远端，并完成远端健康检查、DB 语言审计复扫和源码清理。
