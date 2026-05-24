# V28 柄別共用资料与量産数量收束

状态：Done
负责人：Codex
创建日期：2026-05-24

## 目标

- 下版・生産連絡的 `柄別内訳` 中，校正 / 制版资料按案件下版上下文共用查看，不再每个柄一颗阅览按钮。
- 下版后生产资料按资料包共用上传，一个上传按钮允许多份资料，不再按每个柄拆上传入口。
- 数量规则收束为：`量産数量合計` 只统计各柄 `顧客確認量産数量`，校正阶段内部配布和客户送付数量只作为新版参考，不进入正式量産数量。
- 再版案件隐藏 `自社部門配布数量合計` 和 `顧客送付数量` 两列。
- 调查并保留 `価格タグコード` 的当前业务用途：量産ラベル第三行和価格タグシール输出。

## 非目标

- 不新增状态机、菜单、审批、单据或独立页面。
- 不引入客户门户或工厂门户。
- 不重做ラベル / 価格タグシール整体模板，只澄清现有字段用途。

## 触发来源

用户指出：多个柄实际共用一套校正资料和一套下版后生产资料；当前每柄一个资料按钮会误导。用户同时要求解释 `価格タグコード` 的用途，并修正再版列显示与量産数量计算。

## 开发前判断

1. 业务环节：下版・生産連絡 / 柄別内訳。
2. 领域模块：`production`，涉及 `platform` 业务文件归属和 `apps/tcp-erp-admin` 页面。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否。
5. 是否新增单据：否。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：需要影响业务文件上传与资料包输出。
8. 是否影响一期范围：不扩大一期范围，仍是内部 ERP。

## 已确认决策

- 校正 / 制版资料只保留一个共用阅览按钮，汇总当前资料包关联的校正来源文件。
- 下版后生产资料使用 `business_files.biz_type = production_delivery_package`、`file_type = plate_release_artwork` 归属到资料包。
- `production_sku_items.manufacturing_total_quantity` 默认等于 `mass_production_quantity`，不再自动加校正配布 / 送付数量。
- `価格タグコード` 不删除；它用于量産ラベル第三行，并被価格タグシール输出沿用。

## 范围内

- `ProductionInstructionPage.tsx` 的柄別内訳按钮、列、上传和数量展示。
- `ProductionDeliveryPackageController` 的生产资料文件读取归属和量産数量计算。
- API / DB 文档中 V9 旧的每柄生产资料归属说明。
- 相关前后端测试 fixture / 断言。

## 范围外

- 历史已上传到 `production_sku_item` 的旧文件迁移。
- 价格标签贴纸的新字段设计。
- 下版状态机重排。

## 里程碑

- [x] M1 前端共用按钮和列显示调整。
- [x] M2 后端生产资料归属和量産数量计算调整。
- [x] M3 文档与测试更新。
- [x] M4 本地验证与 diff review。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "style breakdown|reprint pattern|plate release"`：通过。覆盖柄別内訳、再版隐藏列、印刷物発注 / 出力可见性。
- `mvn -q -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test`：通过。覆盖 production API 现有全量测试。
- `npm --workspace apps/tcp-erp-admin run lint`：通过。执行前在本 worktree 内 `npm install --ignore-scripts --prefer-offline` 创建本地 workspace 依赖，避免复用主 worktree 的 `node_modules` 造成 API client 类型串线。

## Diff Review

- 旧的行级 `閲覧デザイン資料` 和行级下版后生产资料上传入口已从 `ProductionInstructionPage.tsx` 删除。
- 前端上传新生产资料时写入 `production_delivery_package + plate_release_artwork`，不再写入 `production_sku_item`。
- 后端 SKU DTO 为资料包输出复用同一套 package-level `plate_release_artwork` 文件。
- `manufacturing_total_quantity` 默认只跟随 `mass_production_quantity`；校正配布 / 送付数量保留为新版参考列。
- 文档已同步 `docs/api/contracts.md` 和 `docs/db/core-entities.md`。

## 结果

- V28 范围完成。`価格タグコード` 结论：该字段用于量産ラベル第三行，并被価格タグシール输出沿用，所以本次不删除，只在柄別内訳列名中标明 `ラベル3行目`。
