# V30 柄別内訳行削除

状态：Done
最后更新：2026-05-24

## 目标

在下版・生産連絡的 `柄別内訳` 表格中，为每个可编辑 `柄` 行提供删除按钮。删除已保存行时，页面立即移除该行，并同步清理相关納品计划明细和该 SKU 的下版後生産資料文件记录；删除未保存新增行时只从当前表格移除。

## 非目标

- 不新增生产状态、审批或单据。
- 不改变再版锁定规则；再版行仍不可编辑和删除。
- 不改变下版後生産資料上传/预览规则。

## 触发来源

用户指出当前 `柄別内訳` 页面每个 `柄` 后面需要一个删除按钮。

## 开发前判断

1. 业务环节：下版・生産連絡。
2. 领域模块：`production`，前端为 `apps/tcp-erp-admin`。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否，仅补充既有页面行操作。
5. 是否新增单据：否。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：否；删除时清理已关联的下版後生産資料文件记录。
8. 是否会影响一期范围：否。

## 已确认决策

- 行删除使用确认弹窗，避免误删结构化生产 SKU 数据。
- 已保存行通过专用 `DELETE /sku-items/{skuItemId}` 持久化删除；不依赖保存按钮的增量保存。
- 因下版 SKU 会从校正结果自动补齐，已保存行删除使用既有 `excluded_from_production` 作为删除标记并从 API 结果隐藏，避免后续聚合重新生成。
- 再版案件不显示删除入口，保持复制来的 SKU 行锁定。

## 范围内

- 前端 `柄別内訳` 第一列在 `柄名` 输入框后追加删除按钮。
- API client 增加删除 SKU 行方法。
- production API 增加删除 SKU 行 endpoint，并同步删除相关納品计划明细和文件记录。
- 补充前端和后端测试。

## 验证记录

- `mvn -pl services/tcp-production-api test -Dtest=TcpProductionApiApplicationTests` 通过。
- `npm --workspace tcp-erp-admin run lint` 通过。
- `npm --workspace @tcp/api-client run lint --if-present` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- App.test.tsx -t "deletes a saved style row"` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- App.test.tsx` 仍有既存失败：`opens factory view immediately after sharing proof handoff` 找不到 `工場校正サンプル制作`。本次新增删除用例已单独通过。
- 浏览器打开 `http://localhost:5173/production/DEMO-20260524-110119/instruction`，进入 `柄別内訳` 后确认每行 `柄` 输入框右侧显示 `柄1を削除` / `柄2を削除` 删除按钮。

## Diff Review

- `ProductionInstructionPage.tsx`：在 `柄名` 输入框右侧追加危险色删除图标按钮和确认弹窗；删除已保存行时调用 API，删除未保存行时本地移除。
- `packages/api-client`：新增 `deleteProductionSkuItem`。
- `ProductionDeliveryPackageController`：新增删除 endpoint；删除时清理納品计划明细和 `production_sku_item` 文件记录，SKU 本体标记 `excluded_from_production = true` 并从查询结果隐藏。
- 测试覆盖前端按钮交互和后端清理链路。

## 结果

`柄別内訳` 每行可编辑 `柄` 后面已有删除按钮；再版行保持锁定不显示删除入口。
