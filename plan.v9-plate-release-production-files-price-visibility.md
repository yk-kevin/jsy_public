# ExecPlan：V9 下版・生産連絡、柄別上传、非本体印刷品确认与价格隐藏

状态：Done
负责人：Codex
创建日期：2026-05-19
最后更新：2026-05-19

## 目标

实现 CF-20260519-09 / 10：在下版・生産連絡阶段按最终 `柄別` 上传下版后生产资料，记录 BOX / 価格タグシール等非本体印刷品的客户下版确认和メール / FAX 下单结果，并在资料包输出面区分 `自社工場向け` 与 `第三方出力向け`，防止第三方出力泄露自社工厂制造单价。

## 非目标

- 不做 V10 的納品書 / ラベル分用途重构、分納和客户别納品先主数据。
- 不做 V11 的原価計算灵活化、公式维护或商品 / 客户别仕様テンプレート。
- 不同步修改全局 `core_cases.product_name`；V9 只新增下版资料包层面的 `ラベルタイトル`。
- 不重构全站角色权限；V9 只覆盖下版资料包输出面的价格隐藏。
- 不把 BOX / 価格タグシール下单改成系统内正式発注流程；本版只记录线下メール / FAX 下单状态和凭证。

## 触发来源

用户要求启动并实施 V9 ExecPlan。V9 来自 2026-05-19 客户反馈：

- CF-20260519-09：下版后才进行最终 `柄別` 生产资料上传；製版根据営業录入的柄名称上传不同文件；下版阶段允许更新ラベルタイトル；价格标签编码对应量産納品分ラベル第三行；自社工厂单价对自社工厂可见，第三方出力隐藏。
- CF-20260519-10：BOX、价格标签贴纸等非本体印刷品也需要客户下版确认；当前通过メール / FAX 下单，系统记录状态和资料。

## 调研记录

- `product.md`：客户反馈后产品原则要求下版・生産連絡承接校正结果、製版上传、仕様書、ラベル、納品書和分納信息。
- `plan.md`：V9 范围为下版・生産連絡、柄別上传、BOX / 价格标签贴纸确认和价格隐藏，领域为 `production / platform`。
- `PLANS.md`：本轮涉及页面、API、数据结构、文件和输出行为，必须使用 version ExecPlan。
- `docs/requirements/salesone-customer-feedback-20260519.md`：确认 V9 对应 CF-20260519-09 / 10。
- `docs/flows/quote-to-proof-spec.md`：校正阶段粒度为 `パタン`，下版后才转为最终 `柄別`。
- 当前代码：`ProductionInstructionPage.tsx` 已有 `柄別内訳`、`ラベル`、`梱包仕様`、`支給資材` 等 tab，但缺少每柄下版资料上传、非本体印刷品结构化确认和输出目标价格隐藏。
- 当前代码：`ProductionDeliveryPackageController` 已聚合正式生产资料包和 `business_files`，适合复用文件体系；V9 只需新增资料包字段、SKU 字段、非本体印刷品表和资料输出 API。

## 已确认决策

- `ラベルタイトル` 是下版资料包字段，默认回退到 `productName`，不修改全局案件商品名。
- `価格タグコード` 保存到每个 `production_sku_items`，用于ラベル第三行。
- 每个 `柄別` 的下版后生产资料使用 `business_files`：`biz_type = production_sku_item`，`file_type = plate_release_artwork`。
- 非本体印刷品默认支持 `BOX` 和 `PRICE_LABEL_STICKER`，允许追加 `OTHER`。
- 非本体印刷品支持上传送信控え或下版资料附件，但附件不是完成状态的强制前置。
- 资料包输出目标固定为 `自社工場向け` 和 `第三方出力向け`；第三方输出不返回也不渲染单价 / 金额字段。

## 需要用户确认的关键取舍

- 无。实施所需关键取舍已在 V9 启动前确认。

## 未决问题

- 后续如果客户要求 BOX / 価格タグシール进入系统内正式発注流程，应创建独立版本。
- 后续如果要求ラベル分用途、納品書分用途和分納联动，应进入 V10。

## 范围

### 范围内

- 新增 DB migration：资料包 `label_title`、SKU `price_label_code`、非本体印刷品结构化表。
- 更新 production API / API client：保存和读取 `labelTitle`、`priceLabelCode`、`plateReleasePrintItems`，并新增资料包输出目标 API。
- 更新 `下版・生産連絡` 前端：header、柄別内訳、非本体印刷品 tab、资料输出 tab、ラベル输出字段。
- 更新测试、API / DB 文档和 V9 进度记录。

### 范围外

- 不部署远端。
- 不修改客户说明书 DOCX。
- 不新增生产 mock / fallback 业务数据。
- 不改客户门户或独立工厂门户。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | ExecPlan 和 master plan 状态落地 | diff review | Done |
| M2 | DB migration、production API、API client | `mvn -pl services/tcp-production-api -am test` | Done |
| M3 | 下版前端页面和输出隐藏 | admin test/build + 浏览器验证 | Done |
| M4 | 文档、验证记录和 Diff Review | 命令记录 + diff review | Done |

## 进度记录

- 2026-05-19：创建 V9 ExecPlan，进入 `In Progress`。
- 2026-05-19：完成 DB migration、production API、API client、前端页面、测试与文档更新。
- 2026-05-19：本地 8083 production API 因既有 Flyway checksum drift 阻塞当前 jar 启动；已对本地 dev schema 执行 `flyway repair`，随后成功应用 V88 / V89 并恢复 health。
- 2026-05-19：浏览器在固定 `http://localhost:5173` 验证 `/production/DEMO-20260505-002-R2/instruction`，V9 页面和价格隐藏输出正常。

## 验证记录

- `mvn -pl services/tcp-production-api -am test`：通过。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace apps/tcp-erp-admin test`：通过，62 tests。
- `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace apps/tcp-erp-admin run build`：通过，仅保留既有 Vite chunk size warning。
- `mvn -pl services/tcp-production-api -am package -DskipTests`：通过，用于刷新本地 8083 运行 jar。
- `docker run --rm --network docker_default -v "$PWD/services/tcp-common-spring/src/main/resources/db/migration:/flyway/sql:ro" flyway/flyway:11 ... repair`：通过，用于修复本地 dev MySQL 已存在的 migration checksum drift。
- `docker compose -f docker/docker-compose.local.yml up -d tcp-production-api` + `curl http://localhost:8083/actuator/health`：通过，health `UP`。
- MySQL schema 检查：`flyway_schema_history` 中 V88 / V89 success = 1；`production_delivery_packages.label_title`、`production_sku_items.price_label_code`、`production_plate_release_print_items` 已存在。
- API 检查：`GET /api/production/v1/production-delivery-packages/6/outputs?target=THIRD_PARTY` 返回 `showManufacturingPrice=false`，items 不含制造单价 / 金额；`target=IN_HOUSE_FACTORY` 返回 `showManufacturingPrice=true`。
- 浏览器 QA：`http://localhost:5173/production/DEMO-20260505-002-R2/instruction` 下确认 `ラベルタイトル`、`柄別内訳` 的 `価格タグコード` / `下版後生産資料`、`本体以外印刷物` 默认 BOX / 価格タグシール、`ラベル` 第三行 `価格タグコード`、`資料包出力` 第三方隐藏价格列 / 自社工場显示价格列。
- `git diff --check`：通过。

## Diff Review 清单

- 范围符合 CF-20260519-09 / 10。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock / fallback 业务数据。
- 没有同步修改 `core_cases.product_name`。
- 第三方出力目标不返回也不渲染单价 / 金额。
- 没有绕过状态机。
- 测试、构建、迁移、API 或浏览器检查已记录。

## 结果

V9 范围内实现和验证完成。
